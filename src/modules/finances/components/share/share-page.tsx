import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { requireSession } from "@/shared/auth/server";
import { formatCents } from "@/shared/lib/money";
import { todayIso } from "@/shared/lib/today";
import { ios } from "@/shared/ui/ios";
import { getShare, getShareBalance, getShareGroups, suggestPartnerName } from "../../data/share";
import { sharedNames } from "../../domain/share";
import { Card } from "../analysis/card";
import { formatDateFr, formatDayShort } from "../format";
import { RepaymentButton, RepaymentList } from "./repayments";
import { ShareForm } from "./share-form";
import { SHARE_CHOICES_PATH } from "./share-link";

export function BackLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className="-ml-1.5 inline-flex h-11 items-center gap-0.5 font-semibold text-primary active:opacity-60">
      <ChevronLeft className="size-5" aria-hidden />
      {children}
    </Link>
  );
}

/** « Partagé avec … »: the other person's half since the last repayment. */
export async function SharePage() {
  await requireSession();
  const share = await getShare();

  if (!share) {
    return (
      <main className={`${ios.page} space-y-3`}>
        <BackLink href="/finances/analyse">Analyse</BackLink>
        <h1 className={ios.sectionTitle}>Dépenses partagées</h1>
        <section className={`${ios.cardPad} max-w-xl space-y-4`}>
          <p className="text-[15px] text-muted-foreground">
            Tu paies des dépenses communes ? Save calcule la moitié de l&apos;autre personne. Tu coches ce qui est partagé juste après.
          </p>
          <ShareForm
            partnerName={await suggestPartnerName()}
            startIso={`${todayIso().slice(0, 7)}-01`}
            submitLabel="Continuer"
            nextHref={SHARE_CHOICES_PATH}
          />
        </section>
      </main>
    );
  }

  const [balance, groups] = await Promise.all([getShareBalance(share), getShareGroups()]);
  const names = sharedNames(share.rules, groups);
  const last = share.repayments[0];
  const owes = balance.balanceCents >= 0;

  return (
    <main className={`${ios.page} space-y-3`}>
      <BackLink href="/finances/analyse">Analyse</BackLink>
      <h1 className={ios.sectionTitle}>Partagé avec {share.partnerName}</h1>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <div className="min-w-0 space-y-4">
          <section className={ios.cardPad}>
            <h2 className="cockpit-caption">{owes ? "Sa part à rembourser" : `Versé en trop par ${share.partnerName}`}</h2>
            <p className="text-[28px] leading-10 font-bold tabular-nums">{formatCents(Math.abs(balance.balanceCents))}</p>
            <p className={ios.hint}>
              {last ? `Dernier remboursement le ${formatDateFr(last.dateIso)}` : `Dépenses pointées depuis le ${formatDateFr(share.startIso)}`}
            </p>
            {balance.balanceCents > 0 ? (
              <div className="mt-3">
                <RepaymentButton partnerName={share.partnerName} balanceCents={balance.balanceCents} />
              </div>
            ) : null}
          </section>

          <Link href={SHARE_CHOICES_PATH} className={`${ios.cardPad} flex min-h-14 items-center gap-3 active:opacity-70`}>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Ce que {share.partnerName} partage</span>
              <span className="block truncate text-[13px] text-muted-foreground">{names.join(", ") || "Rien de coché pour l'instant"}</span>
            </span>
            <span className="font-semibold text-primary">Modifier</span>
          </Link>
        </div>

        <div className="min-w-0 space-y-4">
          <Card title="Détail" aside="sa moitié">
            {balance.lines.length === 0 && balance.carryCents === 0 ? (
              <p className="text-[15px] text-muted-foreground">
                {names.length === 0 ? "Coche d'abord ce qui est partagé." : "Aucune dépense partagée à rembourser."}
              </p>
            ) : (
              <ul className="divide-y divide-border text-[15px]">
                {balance.lines.map((line) => (
                  <li key={line.key}>
                    <details className="group">
                      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" aria-hidden />
                        <span className="min-w-0 flex-1 truncate">
                          {line.label}
                          {line.expenses.length > 1 ? <span className="text-muted-foreground"> · {line.expenses.length} achats</span> : null}
                        </span>
                        <span className="tabular-nums">{formatCents(line.cents)}</span>
                      </summary>
                      <ul className="pb-2 pl-6 text-[13px] text-muted-foreground">
                        {line.expenses.map((expense) => (
                          <li key={expense.id} className="flex min-h-7 items-center justify-between gap-2">
                            <span className="min-w-0 truncate">
                              {formatDayShort(expense.dateIso)} · {expense.label}
                            </span>
                            <span className="tabular-nums">{formatCents(expense.cents)}</span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </li>
                ))}
                {balance.carryCents !== 0 ? (
                  <li className="flex min-h-11 items-center gap-2 pl-6">
                    <span className="min-w-0 flex-1">{balance.carryCents > 0 ? "Reste des remboursements précédents" : "Déjà versé en plus"}</span>
                    <span className="tabular-nums">{formatCents(balance.carryCents)}</span>
                  </li>
                ) : null}
              </ul>
            )}
          </Card>
          {share.repayments.length > 0 ? (
            <Card title="Remboursements">
              <RepaymentList repayments={share.repayments} />
            </Card>
          ) : null}
        </div>
      </div>
    </main>
  );
}
