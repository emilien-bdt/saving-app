"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { formatCents } from "@/shared/lib/money";
import { todayIso } from "@/shared/lib/today";
import { Button } from "@/shared/ui/button";
import { ios } from "@/shared/ui/ios";
import { Sheet } from "@/shared/ui/sheet";
import { deleteRepayment, saveRepayment } from "../../actions/share";
import { formatDateFr } from "../format";

/** « Zoë a remboursé »: the whole balance by default, or part of it. */
export function RepaymentButton({ partnerName, balanceCents }: { partnerName: string; balanceCents: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => setOpen(true)}>
        {partnerName} a remboursé
      </Button>
      {open ? <RepaymentSheet partnerName={partnerName} balanceCents={balanceCents} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function RepaymentSheet({ partnerName, balanceCents, onClose }: { partnerName: string; balanceCents: number; onClose: () => void }) {
  const [amount, setAmount] = useState(() => (balanceCents / 100).toFixed(2).replace(".", ","));
  const [date, setDate] = useState(() => todayIso());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <Sheet title={`${partnerName} a remboursé`} onClose={onClose}>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          startTransition(async () => {
            const result = await saveRepayment({ amount, date });
            if (result.ok) return onClose();
            setErrors(result.fieldErrors);
            setError(result.error);
          });
        }}
      >
        <label className="grid gap-1.5">
          <span className={ios.label}>Montant (€)</span>
          <input
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            aria-invalid={errors.amount ? true : undefined}
            className={`${ios.field} tabular-nums`}
          />
          {errors.amount ? <span className="text-sm text-destructive">{errors.amount}</span> : null}
        </label>
        <label className="grid gap-1.5">
          <span className={ios.label}>Date</span>
          <input
            type="date"
            value={date}
            max={todayIso()}
            onChange={(event) => setDate(event.target.value)}
            aria-invalid={errors.date ? true : undefined}
            className={ios.field}
          />
          {errors.date ? <span className="text-sm text-destructive">{errors.date}</span> : null}
        </label>
        <p className={ios.hint}>
          Si le montant est partiel, le reste est gardé. Tes comptes ne bougent pas : le virement reçu se saisit ou s&apos;importe dans le
          journal, comme d&apos;habitude.
        </p>
        {error ? (
          <p role="alert" className={ios.alertError}>
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" disabled={pending}>
          Enregistrer
        </Button>
      </form>
    </Sheet>
  );
}

export function RepaymentList({ repayments }: { repayments: { id: string; dateIso: string; amountCents: number }[] }) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <>
      <ul className="divide-y divide-border">
        {repayments.map((repayment) => (
          <li key={repayment.id} className="flex min-h-11 items-center gap-2 py-1 text-[15px]">
            <span className="min-w-0 flex-1">{formatDateFr(repayment.dateIso)}</span>
            <span className="text-positive tabular-nums">{formatCents(repayment.amountCents)}</span>
            {confirmId === repayment.id ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    const result = await deleteRepayment(repayment.id);
                    setError(result.ok ? null : result.error);
                    setConfirmId(null);
                  })
                }
              >
                Supprimer
              </Button>
            ) : (
              <button
                type="button"
                className={ios.iconButtonPlain}
                aria-label={`Supprimer le remboursement du ${formatDateFr(repayment.dateIso)}`}
                onClick={() => setConfirmId(repayment.id)}
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ul>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </>
  );
}
