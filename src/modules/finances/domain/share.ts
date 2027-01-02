/**
 * « Partagé avec … »: expenses shared half and half with one person.
 * What is shared is a list of rules: a whole category or one merchant (labelKey);
 * a merchant rule wins over the rule of its category.
 */

export type ShareRule = {
  categoryId: string | null;
  labelKey: string | null;
  /** false: merchant left out of a shared category. */
  shared: boolean;
  /** Counts from this day ("AAAA-MM-JJ"); null = from the start date of the share. */
  sinceIso: string | null;
};

export type ShareExpense = {
  id: string;
  dateIso: string;
  label: string;
  labelKey: string;
  categoryId: string | null;
  amountCents: number;
};

export type ShareLine = {
  key: string;
  label: string;
  cents: number;
  expenses: { id: string; dateIso: string; label: string; cents: number }[];
};

export type ShareBalance = {
  /** What the other person owes (negative: paid too much). */
  balanceCents: number;
  /** Left over from the repayments already made. */
  carryCents: number;
  /** Half of the expenses not settled yet. */
  openCents: number;
  lines: ShareLine[];
};

/** Half of an expense, in cents (an odd cent is rounded up). */
export const halfOf = (amountCents: number): number => Math.round(amountCents / 2);

/** The rule that makes an expense shared, or null. */
export function matchingRule(
  expense: Pick<ShareExpense, "labelKey" | "categoryId" | "dateIso">,
  rules: readonly ShareRule[],
): ShareRule | null {
  const rule =
    rules.find((candidate) => candidate.labelKey !== null && candidate.labelKey === expense.labelKey) ??
    rules.find((candidate) => candidate.categoryId !== null && candidate.categoryId === expense.categoryId);
  if (!rule?.shared) return null;
  return rule.sinceIso === null || expense.dateIso >= rule.sinceIso ? rule : null;
}

/**
 * `expenses`: cleared expenses since the start date that no repayment has settled.
 * One line per shared category or merchant, the biggest first.
 */
export function computeShare(
  expenses: readonly ShareExpense[],
  rules: readonly ShareRule[],
  repayments: readonly { amountCents: number; dueCents: number }[],
  categoryNames: ReadonlyMap<string, string>,
): ShareBalance {
  const lines = new Map<string, ShareLine>();
  for (const expense of expenses) {
    const rule = matchingRule(expense, rules);
    if (!rule) continue;
    const key = rule.labelKey !== null ? `label:${rule.labelKey}` : `category:${rule.categoryId}`;
    const label = rule.categoryId !== null ? (categoryNames.get(rule.categoryId) ?? expense.label) : expense.label;
    const line = lines.get(key) ?? { key, label, cents: 0, expenses: [] };
    const cents = halfOf(expense.amountCents);
    line.cents += cents;
    line.expenses.push({ id: expense.id, dateIso: expense.dateIso, label: expense.label, cents });
    lines.set(key, line);
  }
  const sorted = [...lines.values()].sort((a, b) => b.cents - a.cents || a.label.localeCompare(b.label, "fr"));
  for (const line of sorted) line.expenses.sort((a, b) => b.dateIso.localeCompare(a.dateIso));
  const openCents = sorted.reduce((sum, line) => sum + line.cents, 0);
  const carryCents = repayments.reduce((sum, repayment) => sum + repayment.dueCents - repayment.amountCents, 0);
  return { balanceCents: carryCents + openCents, carryCents, openCents, lines: sorted };
}

export type ShareMerchant = { labelKey: string; label: string };
export type ShareGroup = { categoryId: string; name: string; color: string; icon: string | null; merchants: ShareMerchant[] };
export type GroupState = "all" | "some" | "none";

const categoryRule = (rules: readonly ShareRule[], categoryId: string) => rules.find((rule) => rule.categoryId === categoryId);
const labelRule = (rules: readonly ShareRule[], labelKey: string) => rules.find((rule) => rule.labelKey === labelKey);

export function isMerchantShared(rules: readonly ShareRule[], categoryId: string, labelKey: string): boolean {
  return labelRule(rules, labelKey)?.shared ?? categoryRule(rules, categoryId) !== undefined;
}

export function groupState(rules: readonly ShareRule[], group: ShareGroup): GroupState {
  const whole = categoryRule(rules, group.categoryId) !== undefined;
  const count = group.merchants.filter((merchant) => isMerchantShared(rules, group.categoryId, merchant.labelKey)).length;
  if (whole) return count === group.merchants.length ? "all" : "some";
  return count > 0 ? "some" : "none";
}

/** Ticks or unticks a whole category: the choices made on its merchants are dropped. */
export function setGroupShared(rules: readonly ShareRule[], group: ShareGroup, shared: boolean, sinceIso: string | null): ShareRule[] {
  const keys = new Set(group.merchants.map((merchant) => merchant.labelKey));
  const kept = rules.filter((rule) => !(rule.labelKey !== null && keys.has(rule.labelKey)));
  if (!shared) return kept.filter((rule) => rule.categoryId !== group.categoryId);
  if (categoryRule(kept, group.categoryId)) return kept;
  return [...kept, { categoryId: group.categoryId, labelKey: null, shared: true, sinceIso }];
}

/** Ticks or unticks one merchant; a rule is only kept when it differs from the category. */
export function setMerchantShared(
  rules: readonly ShareRule[],
  categoryId: string,
  labelKey: string,
  shared: boolean,
  sinceIso: string | null,
): ShareRule[] {
  const kept = rules.filter((rule) => rule.labelKey !== labelKey);
  const whole = categoryRule(rules, categoryId) !== undefined;
  return whole === shared ? kept : [...kept, { categoryId: null, labelKey, shared, sinceIso: shared ? sinceIso : null }];
}

/** What is shared, in words: whole categories then merchants. */
export function sharedNames(rules: readonly ShareRule[], groups: readonly ShareGroup[]): string[] {
  const categories = groups.filter((group) => categoryRule(rules, group.categoryId)).map((group) => group.name);
  const merchants = groups.flatMap((group) => group.merchants).filter((merchant) => labelRule(rules, merchant.labelKey)?.shared);
  return [...categories, ...merchants.map((merchant) => merchant.label)];
}

/** Ticked after a repayment: counts from the day after it, so that a settled period is not reopened. */
export function sinceAfter(lastRepaymentIso: string | null): string | null {
  if (!lastRepaymentIso) return null;
  const date = new Date(`${lastRepaymentIso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}
