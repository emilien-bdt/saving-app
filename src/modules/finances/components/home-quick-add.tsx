import type { ReactNode } from "react";
import { getTransactionFormOptions } from "../data/form-options";
import { HomeTransactionForm } from "./home-transaction-form";
import "./cockpit.css";

/** « Dépense » in the « + » of the Accueil: the usual quick transaction sheet. */
export async function FinancesQuickAdd(): Promise<ReactNode> {
  return <HomeTransactionForm options={await getTransactionFormOptions()} />;
}
