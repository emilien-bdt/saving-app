"use client";

import { ListChecks, Pencil, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { formatCents } from "@/shared/lib/money";
import { Button } from "@/shared/ui/button";
import { ios } from "@/shared/ui/ios";
import { summarizeProject } from "../../domain/projects";
import { signedAmountCents } from "../../domain/transaction-list";
import type { ProjectOption, TransactionFormOptions, TransactionItem } from "../../view-models";
import { CategoryIcon } from "../category-icon";
import { formatMonthHeading, formatPeriod, formatSignedCents } from "../format";
import { TransactionEditor } from "../transaction-editor";
import { TransactionRow } from "../transaction-row";
import { ProjectEditor } from "./project-editor";

type Props = { project: ProjectOption; transactions: TransactionItem[]; options: TransactionFormOptions; today: string };

export function ProjectView({ project, transactions, options, today }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [editor, setEditor] = useState<{ key: number; transaction: TransactionItem | null } | null>(null);
  // Category touched in the breakdown: the list below keeps only its expenses.
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const open = (transaction: TransactionItem | null) => setEditor((current) => ({ key: (current?.key ?? 0) + 1, transaction }));

  const accounts = useMemo(() => new Map(options.accounts.map((account) => [account.id, account])), [options.accounts]);
  const categories = useMemo(() => new Map(options.categories.map((category) => [category.id, category])), [options.categories]);
  const summary = useMemo(() => summarizeProject(transactions), [transactions]);
  const listRef = useRef<HTMLElement>(null);
  const choose = (id: string) => {
    if (chosen === id) return setCategoryId(null);
    setCategoryId(id);
    // On a phone the list is under the breakdown: bring it into view.
    if (window.matchMedia("(max-width: 1023px)").matches) listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  // The last expense of the category may just have been edited away.
  const chosen = summary.categories.some((line) => line.categoryId === categoryId) ? categoryId : null;
  const listed = chosen ? transactions.filter((transaction) => transaction.type === "EXPENSE" && transaction.categoryId === chosen) : transactions;
  const months = [...new Set(listed.map((transaction) => transaction.dateIso.slice(0, 7)))].map((month) => ({
    month,
    items: listed.filter((transaction) => transaction.dateIso.startsWith(month)),
  }));
  const max = Math.max(...summary.categories.map((line) => line.cents), 1);

  const actions = (
    <div className="grid grid-cols-2 gap-2 sm:flex">
      <Button type="button" size="lg" className="text-[15px]" onClick={() => open(null)}>
        <Plus aria-hidden />
        Dépense
      </Button>
      <Link
        href={`/finances?ranger=${project.id}`}
        className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl bg-muted px-2 sm:px-4 text-[15px] font-semibold text-primary active:opacity-70"
      >
        <ListChecks className="size-4 shrink-0" aria-hidden />
        <span className="truncate">Depuis le journal</span>
      </Link>
    </div>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start">
      <div className="min-w-0 space-y-4 lg:sticky lg:top-28">
        <section className="rounded-2xl bg-card p-4" aria-label="Total du projet">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-white" style={{ backgroundColor: project.color }}>
              <CategoryIcon icon={project.icon} className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[20px] font-bold">{project.name}</h1>
              <p className="truncate text-xs text-muted-foreground">
                {project.archived ? "Terminé · " : ""}
                {summary.firstDateIso && summary.lastDateIso ? formatPeriod(summary.firstDateIso, summary.lastDateIso) : "Aucune opération"}
              </p>
            </div>
            <button type="button" aria-label="Modifier le projet" onClick={() => setEditing(true)} className={ios.iconButton}>
              <Pencil className="size-4" aria-hidden />
            </button>
          </div>
          <p className="mt-3 truncate text-[34px] leading-10 font-bold tabular-nums">{formatCents(summary.costCents)}</p>
          {summary.receivedCents > 0 || summary.plannedCents > 0 ? (
            <p className="mt-0.5 text-[13px] text-muted-foreground">
              {[
                ...(summary.receivedCents > 0 ? [`${formatCents(summary.spentCents)} dépensés, ${formatCents(summary.receivedCents)} reçus`] : []),
                ...(summary.plannedCents > 0 ? [`dont ${formatCents(summary.plannedCents)} prévus`] : []),
              ].join(" · ")}
            </p>
          ) : null}
          <div className="mt-4">{actions}</div>
        </section>

        {summary.categories.length > 0 ? (
          <section className="rounded-2xl bg-card p-4">
            <h2 className="cockpit-caption mb-3">Par catégorie</h2>
            <ul className="space-y-1">
              {summary.categories.map((line) => {
                const category = categories.get(line.categoryId);
                return (
                  <li key={line.categoryId}>
                    <button
                      type="button"
                      aria-pressed={chosen === line.categoryId}
                      onClick={() => choose(line.categoryId)}
                      className="-mx-2 block w-[calc(100%+1rem)] rounded-lg px-2 py-2 text-left hover:bg-muted/60 active:bg-muted aria-pressed:bg-muted"
                    >
                      <span className="flex items-baseline gap-2 text-sm">
                        <span className="min-w-0 flex-1 truncate font-medium">{category?.name.split(",")[0] ?? "Sans catégorie"}</span>
                        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{Math.round(line.share * 100)} %</span>
                        <span className="shrink-0 font-bold tabular-nums">{formatCents(line.cents)}</span>
                      </span>
                      <span className="mt-1.5 block h-2.5 overflow-hidden rounded-[3px] bg-input/50">
                        <span className="block h-full rounded-[3px]" style={{ width: `${(line.cents / max) * 100}%`, backgroundColor: category?.color }} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </div>

      <section ref={listRef} className="min-h-[60dvh] min-w-0 scroll-mt-16 space-y-4 lg:min-h-0" aria-label="Opérations du projet">
        {chosen ? (
          <button
            type="button"
            onClick={() => setCategoryId(null)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold text-white active:opacity-70"
            style={{ backgroundColor: categories.get(chosen)?.color }}
          >
            {categories.get(chosen)?.name.split(",")[0]}
            <X className="size-4" aria-label="Retirer le filtre" />
          </button>
        ) : null}
        {transactions.length === 0 ? (
          <p className={ios.empty}>Ajoute une dépense, ou choisis dans le journal celles que tu as déjà saisies.</p>
        ) : null}
        {months.map(({ month, items }) => (
          <div key={month}>
            <div className="flex items-center justify-between gap-2 px-3 pb-1.5">
              <h3 className="cockpit-caption">{formatMonthHeading(month)}</h3>
              <span className="cockpit-caption tabular-nums">{formatSignedCents(items.reduce((sum, item) => sum + signedAmountCents(item), 0))}</span>
            </div>
            <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-card">
              {items.map((transaction) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  account={accounts.get(transaction.accountId)}
                  toAccount={undefined}
                  category={transaction.categoryId ? categories.get(transaction.categoryId) : undefined}
                  showAccount={transaction.accountId !== options.defaultAccountId}
                  showDate
                  onOpen={() => open(transaction)}
                />
              ))}
            </ul>
          </div>
        ))}
      </section>

      {editing ? <ProjectEditor project={project} onClose={() => setEditing(false)} onDeleted={() => router.replace("/finances/projets")} /> : null}
      {editor ? (
        <TransactionEditor
          key={editor.key}
          transaction={editor.transaction}
          options={options}
          defaultDate={today}
          initialValues={{ projectId: project.id }}
          onClose={() => setEditor(null)}
        />
      ) : null}
    </div>
  );
}
