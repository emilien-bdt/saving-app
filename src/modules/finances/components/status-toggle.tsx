"use client";

import { Check } from "lucide-react";

/** One tap to clear / un-clear a transaction (the row applies it optimistically). */
export function StatusToggle({ cleared, onToggle }: { cleared: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={cleared}
      aria-label={cleared ? "Pointée — marquer comme prévue" : "Prévue — marquer comme pointée"}
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full active:opacity-60"
    >
      {cleared ? (
        <span className="inline-flex size-6 items-center justify-center rounded-full bg-positive/20 text-positive">
          <Check className="size-3.5" strokeWidth={3} aria-hidden />
        </span>
      ) : (
        <span className="size-6 rounded-full border-2 border-dashed border-warning" />
      )}
    </button>
  );
}
