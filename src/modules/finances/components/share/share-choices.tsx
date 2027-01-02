"use client";

import { Check, ChevronDown, Minus, Search } from "lucide-react";
import { useState, useTransition } from "react";
import { ios } from "@/shared/ui/ios";
import { setShareChoice } from "../../actions/share";
import { normalizeLabel } from "../../domain/labels";
import {
  type GroupState,
  groupState,
  isMerchantShared,
  type ShareGroup,
  type ShareRule,
  setGroupShared,
  setMerchantShared,
} from "../../domain/share";

function Box({ state }: { state: GroupState }) {
  return (
    <span
      aria-hidden
      className={`inline-flex size-6.5 shrink-0 items-center justify-center rounded-lg border-2 ${
        state === "all" ? "border-primary bg-primary text-primary-foreground" : state === "some" ? "border-primary text-primary" : "border-input"
      }`}
    >
      {state === "all" ? <Check className="size-4" strokeWidth={3} /> : state === "some" ? <Minus className="size-4" strokeWidth={3} /> : null}
    </span>
  );
}

/** Categories and merchants to tick; every tap is saved at once. */
export function ShareChoices({ groups, initialRules, sinceIso }: { groups: ShareGroup[]; initialRules: ShareRule[]; sinceIso: string | null }) {
  const [rules, setRules] = useState(initialRules);
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(
    () => new Set(groups.filter((group) => groupState(initialRules, group) === "some").map((group) => group.categoryId)),
  );
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const choose = (group: ShareGroup, labelKey: string | null, shared: boolean) => {
    const apply = (current: readonly ShareRule[], value: boolean) =>
      labelKey === null ? setGroupShared(current, group, value, sinceIso) : setMerchantShared(current, group.categoryId, labelKey, value, sinceIso);
    const before = rules;
    setRules((current) => apply(current, shared));
    startTransition(async () => {
      const result = await setShareChoice({ categoryId: group.categoryId, labelKey, shared }).catch(() => null);
      if (result?.ok) return setError(null);
      setRules(before);
      setError(result?.error ?? "Non enregistré : vérifie ta connexion puis réessaie");
    });
  };

  const key = normalizeLabel(query);
  const shown = groups.flatMap((group) => {
    if (!key) return [{ group, merchants: group.merchants }];
    const merchants = group.merchants.filter((merchant) => merchant.labelKey.includes(key));
    return merchants.length > 0 || normalizeLabel(group.name).includes(key) ? [{ group, merchants }] : [];
  });

  return (
    <div className="space-y-3">
      <label className="flex h-11 items-center gap-2 rounded-xl bg-card px-3.5">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Spotify, EDF…"
          aria-label="Chercher une dépense à partager"
          className="h-full min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-muted-foreground"
        />
      </label>
      {error ? (
        <p role="alert" className={ios.alertError}>
          {error}
        </p>
      ) : null}
      {shown.length === 0 ? <p className={ios.empty}>Aucune dépense de ce nom sur les 12 derniers mois.</p> : null}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:items-start">
        {shown.map(({ group, merchants }) => {
          const state = groupState(rules, group);
          const open = key !== "" || openIds.has(group.categoryId);
          const count = group.merchants.filter((merchant) => isMerchantShared(rules, group.categoryId, merchant.labelKey)).length;
          return (
            <section key={group.categoryId} className="min-w-0 overflow-hidden rounded-2xl bg-card">
              <div className="flex items-center">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={state === "some" ? "mixed" : state === "all"}
                  onClick={() => choose(group, null, state !== "all")}
                  className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2.5 pl-4 text-left active:bg-muted"
                >
                  <Box state={state} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{group.name}</span>
                    <span className="block text-[13px] text-muted-foreground">
                      {state === "all"
                        ? "Toute la catégorie"
                        : state === "none"
                          ? "Non partagé"
                          : rules.some((rule) => rule.categoryId === group.categoryId)
                            ? `Toute la catégorie, sauf ${group.merchants.length - count}`
                            : `${count} sur ${group.merchants.length}`}
                    </span>
                  </span>
                </button>
                {merchants.length > 0 && key === "" ? (
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-label={`Voir le détail de ${group.name}`}
                    onClick={() =>
                      setOpenIds((current) => {
                        const next = new Set(current);
                        if (!next.delete(group.categoryId)) next.add(group.categoryId);
                        return next;
                      })
                    }
                    className="flex h-14 w-14 shrink-0 items-center justify-center text-muted-foreground active:opacity-60"
                  >
                    <ChevronDown className={`size-5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
                  </button>
                ) : null}
              </div>
              {open && merchants.length > 0 ? (
                <ul className="divide-y divide-border border-t border-border">
                  {merchants.map((merchant) => {
                    const shared = isMerchantShared(rules, group.categoryId, merchant.labelKey);
                    return (
                      <li key={merchant.labelKey}>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={shared}
                          onClick={() => choose(group, merchant.labelKey, !shared)}
                          className="flex min-h-12 w-full items-center gap-3 py-2 pr-4 pl-10 text-left active:bg-muted"
                        >
                          <Box state={shared ? "all" : "none"} />
                          <span className="min-w-0 flex-1 truncate">{merchant.label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
