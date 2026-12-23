"use client";

import { Check } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { setItemChecked } from "../actions/shopping";
import { ticketLines } from "../domain/ticket";

export type TicketItem = { ingredientId: string; name: string; quantity: string; checked: boolean };

const ON_PHONE = 4;
const ON_COMPUTER = 9;

/** Receipt on the fridge: this week's list, tickable in place. */
export function HomeTicket({ week, items }: { week: string; items: readonly TicketItem[] }) {
  const [optimistic, setChecked] = useOptimistic(items, (current, change: { id: string; checked: boolean }) =>
    current.map((item) => (item.ingredientId === change.id ? { ...item, checked: change.checked } : item)),
  );
  const [justTicked, setJustTicked] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const done = optimistic.filter((item) => item.checked).length;
  const toBuy = optimistic.length - done;
  // The server moves ticked lines to the end of their aisle: keep the order of the first display.
  const [order] = useState(() => new Map(items.map((item, index) => [item.ingredientId, index])));
  const sorted = [...optimistic].sort((a, b) => (order.get(a.ingredientId) ?? order.size) - (order.get(b.ingredientId) ?? order.size));

  const toggle = (item: TicketItem) => {
    const checked = !item.checked;
    setJustTicked((current) => new Set(current).add(item.ingredientId));
    startTransition(async () => {
      setChecked({ id: item.ingredientId, checked });
      const result = await setItemChecked(week, item.ingredientId, checked);
      setError(result.ok ? null : result.error);
    });
  };

  return (
    <>
      <p className="text-[13px] text-muted-foreground">{toBuy === 0 ? "Rien à acheter" : `${toBuy} à acheter`}</p>
      <ul className="mt-0.5 -ml-1.5">
        {ticketLines(sorted, justTicked, ON_COMPUTER).map(({ line, rank }) => (
          <li key={line.ingredientId} className={rank >= ON_PHONE ? "hidden lg:block" : ""}>
            <button
              type="button"
              role="checkbox"
              aria-checked={line.checked}
              onClick={() => toggle(line)}
              className="relative z-10 flex min-h-9 w-full items-center gap-2 px-1.5 py-1 text-left text-[14px] leading-tight active:opacity-60 lg:text-[15px]"
            >
              <span className={`inline-flex size-[17px] shrink-0 items-center justify-center rounded border-[1.6px] border-current ${line.checked ? "bg-primary text-primary-foreground" : ""}`} aria-hidden>
                {line.checked ? <Check className="size-3" strokeWidth={3.5} /> : null}
              </span>
              <span className={`line-clamp-2 min-w-0 break-words ${line.checked ? "text-muted-foreground line-through" : ""}`}>
                {line.name}
                {line.quantity ? <span className="text-muted-foreground"> {line.quantity}</span> : null}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {error ? (
        <p role="alert" className="text-[13px] text-destructive">
          {error}
        </p>
      ) : done > 0 ? (
        <p className="mt-1 text-[12px] text-muted-foreground">
          {done} sur {optimistic.length} au panier
        </p>
      ) : null}
    </>
  );
}
