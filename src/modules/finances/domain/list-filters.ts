import { type AccountGroup, accountGroupOf } from "./accounts";
import { normalizeLabel } from "./labels";
import { type AccountType, TRANSACTION_STATUSES, type TransactionStatus } from "./types";

export type TransactionFilters = {
  /** A whole block of accounts (card chosen on « Mes comptes »); ignored when one account is chosen. */
  group: AccountGroup | null;
  accountId: string | null;
  categoryId: string | null;
  projectId: string | null;
  status: TransactionStatus | null;
  query: string | null;
};

export type TransactionView = "detailed" | "grouped";

type Params = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value);

function id(value: string | string[] | undefined): string | null {
  const raw = first(value)?.trim();
  return raw && /^[\w-]{1,64}$/.test(raw) ? raw : null;
}

const GROUP_PARAMS: Record<string, AccountGroup> = { courant: "CHECKING", epargne: "SAVINGS", pockets: "POCKETS" };

export function groupParam(group: AccountGroup): string {
  return Object.entries(GROUP_PARAMS).find(([, value]) => value === group)?.[0] ?? "";
}

/** Accounts of a block, to filter the list (pockets = accounts with a parent). */
export function accountIdsOfGroup(
  group: AccountGroup,
  accounts: readonly { id: string; type: AccountType; parentId: string | null }[],
): string[] {
  return accounts.filter((account) => accountGroupOf(account) === group).map((account) => account.id);
}

/** Reads the list filters from the URL (?bloc=courant|epargne|pockets&compte=…&categorie=…&projet=…&statut=prevue|pointee&q=…). */
export function parseTransactionFilters(params: Params): TransactionFilters {
  const status = first(params.statut);
  const query = first(params.q)?.trim().slice(0, 100);
  const accountId = id(params.compte);
  return {
    group: accountId ? null : (GROUP_PARAMS[first(params.bloc) ?? ""] ?? null),
    accountId,
    categoryId: id(params.categorie),
    projectId: id(params.projet),
    status: status === "prevue" ? "PLANNED" : status === "pointee" ? "CLEARED" : null,
    query: query ? query : null,
  };
}

export function statusParam(status: TransactionStatus): string {
  return status === "PLANNED" ? "prevue" : "pointee";
}

/** ?vue=groupee|detaillee, else the remembered choice (cookie), else detailed. */
export function parseView(param: string | string[] | undefined, remembered: string | undefined): TransactionView {
  const value = first(param) ?? remembered;
  return value === "groupee" ? "grouped" : "detailed";
}

export const VIEW_COOKIE = "finances_vue";

export const isTransactionStatus = (value: string): value is TransactionStatus =>
  (TRANSACTION_STATUSES as readonly string[]).includes(value);

/** Same filters as the database query, for rows computed by the app (interest). */
export function matchesListFilters(
  item: { accountId: string; toAccountId: string | null; categoryId: string | null; projectId?: string | null; status: TransactionStatus; label: string; note: string | null },
  filters: TransactionFilters,
  /** Accounts of `filters.group` (see accountIdsOfGroup). */
  groupAccountIds: readonly string[] = [],
): boolean {
  if (filters.group && !groupAccountIds.includes(item.accountId) && !(item.toAccountId && groupAccountIds.includes(item.toAccountId))) {
    return false;
  }
  if (filters.accountId && item.accountId !== filters.accountId && item.toAccountId !== filters.accountId) return false;
  if (filters.categoryId && item.categoryId !== filters.categoryId) return false;
  if (filters.projectId && item.projectId !== filters.projectId) return false;
  if (filters.status && item.status !== filters.status) return false;
  if (filters.query) {
    const query = normalizeLabel(filters.query);
    if (![item.label, item.note ?? ""].some((text) => normalizeLabel(text).includes(query))) return false;
  }
  return true;
}
