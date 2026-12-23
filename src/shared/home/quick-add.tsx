"use client";

import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from "react";

type QuickAddState = { active: { id: string; key: number } | null; open: (id: string) => void; close: () => void };

const QuickAddContext = createContext<QuickAddState | null>(null);

/**
 * « + » of the Accueil: remembers which form is open. The Accueil does not know the forms: each
 * module mounts its own (AppModule.quickAdds) and shows it when its id is the active one.
 */
export function QuickAddProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<QuickAddState["active"]>(null);
  const open = useCallback((id: string) => setActive((current) => ({ id, key: (current?.key ?? 0) + 1 })), []);
  const close = useCallback(() => setActive(null), []);
  const value = useMemo(() => ({ active, open, close }), [active, open, close]);
  return <QuickAddContext.Provider value={value}>{children}</QuickAddContext.Provider>;
}

export function useQuickAdd(): QuickAddState {
  const state = useContext(QuickAddContext);
  if (!state) throw new Error("useQuickAdd must be used inside QuickAddProvider");
  return state;
}

/** Shows a module's form while its « + » entry is active. */
export function QuickAddForm({ id, children }: { id: string; children: (close: () => void) => ReactNode }) {
  const { active, close } = useQuickAdd();
  return active?.id === id ? children(close) : null;
}

/** Button that opens a form directly, without the « + » menu (e.g. on the Finances screen). */
export function QuickAddButton({ id, label, className, children }: { id: string; label: string; className?: string; children: ReactNode }) {
  const { open } = useQuickAdd();
  return (
    <button type="button" aria-label={label} onClick={() => open(id)} className={className}>
      {children}
    </button>
  );
}
