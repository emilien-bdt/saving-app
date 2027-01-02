"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import type { NavApp } from "@/modules/types";
import { todayIso } from "@/shared/lib/today";
import { ModuleNav, type ModuleNavLink } from "@/shared/navigation/module-nav";
import type { TransactionFormOptions } from "../view-models";
import { TransactionEditor } from "./transaction-editor";

const LINKS: ModuleNavLink[] = [
  { href: "/finances", label: "Mes comptes", exact: true },
  { href: "/finances/analyse", label: "Analyse" },
  { href: "/finances/projets", label: "Projets" },
];

/** Module frame (large title, Mes comptes · Analyse · Projets, ⚙︎) + « Saisir » (quick transaction sheet) on every page. */
export function FinancesNav({ apps, options }: { apps: readonly NavApp[]; options: TransactionFormOptions }) {
  const [editorKey, setEditorKey] = useState<number | null>(null);
  // Mes comptes and Analyse use the whole width of a computer screen; shared expenses, settings and import stay narrow.
  const pathname = usePathname();
  const wide = pathname === "/finances" || pathname === "/finances/analyse";
  return (
    <>
      <ModuleNav
        moduleName="Finances"
        apps={apps}
        links={LINKS}
        wide={wide}
        settingsHref="/finances/parametres"
        addLabel="Saisir"
        onAdd={() => setEditorKey((key) => (key ?? 0) + 1)}
      />
      {editorKey !== null ? (
        <TransactionEditor key={editorKey} transaction={null} options={options} defaultDate={todayIso()} onClose={() => setEditorKey(null)} />
      ) : null}
    </>
  );
}
