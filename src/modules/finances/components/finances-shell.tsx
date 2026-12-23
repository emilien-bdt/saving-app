import type { ReactNode } from "react";
import { getNavApps } from "@/modules/navigation";
import { requireModule } from "@/shared/auth/server";
import { getTransactionFormOptions } from "../data/form-options";
import { FinancesNav } from "./finances-nav";
import "./cockpit.css";

export async function FinancesShell({ children }: { children: ReactNode }) {
  const scope = await requireModule("finances");
  const options = await getTransactionFormOptions();
  return (
    <>
      {/* Marker read by cockpit.css (:root:has([data-cockpit])): cockpit palette on the whole page, sheets included. */}
      <span data-cockpit hidden />
      <FinancesNav apps={getNavApps(scope.disabledModules)} options={options} />
      {children}
    </>
  );
}
