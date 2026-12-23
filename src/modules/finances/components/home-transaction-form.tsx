"use client";

import { QuickAddForm } from "@/shared/home/quick-add";
import { todayIso } from "@/shared/lib/today";
import type { TransactionFormOptions } from "../view-models";
import { TransactionEditor } from "./transaction-editor";

export function HomeTransactionForm({ options }: { options: TransactionFormOptions }) {
  return (
    <QuickAddForm id="depense">
      {(close) => <TransactionEditor transaction={null} options={options} defaultDate={todayIso()} onClose={close} />}
    </QuickAddForm>
  );
}
