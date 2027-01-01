import { ChevronRight, FileUp } from "lucide-react";
import Link from "next/link";
import { LogoutButton } from "@/shared/auth/components/logout-button";
import { requireSession } from "@/shared/auth/server";
import { ios } from "@/shared/ui/ios";
import { getAccountsForSettings } from "../data/accounts";
import { getCategoriesForSettings } from "../data/category-settings";
import { AccountsSettings } from "./settings/accounts-settings";
import { CategoriesSettings } from "./settings/categories-settings";

export async function SettingsPage() {
  await requireSession();
  const [categories, accounts] = await Promise.all([getCategoriesForSettings(), getAccountsForSettings()]);

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-12">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold tracking-tight">Paramètres</h2>
        <LogoutButton />
      </div>
      <p className="text-sm text-muted-foreground">
        Les budgets et les récurrences arrivent dans les prochaines étapes.
      </p>

      <AccountsSettings accounts={accounts} />

      <div className={ios.group}>
        <Link href="/finances/import" className={ios.rowButton}>
          <FileUp className="size-5 text-primary" aria-hidden />
          <span className="flex-1">Importer un relevé bancaire</span>
          <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
        </Link>
      </div>

      <CategoriesSettings categories={categories} />
    </main>
  );
}
