"use client";

import { QuickAddForm } from "@/shared/home/quick-add";
import { todayIso } from "@/shared/lib/today";
import type { TransactionFormOptions } from "../view-models";
import { TransactionEditor } from "./transaction-editor";

export function HomeTransactionForm({ options }: { options: TransactionFormOptions }) {
  return (
    <QuickAddForm id="depense">
      {(close) => (
        <>
          {/* Marker read by cockpit.css: Cockpit palette while this sheet is open. */}
          <span data-cockpit hidden />
          <TransactionEditor transaction={null} options={options} defaultDate={todayIso()} onClose={close} />
        </>
      )}
    </QuickAddForm>
  );
}
