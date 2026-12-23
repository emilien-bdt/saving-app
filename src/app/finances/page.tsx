import type { Metadata } from "next";
import { AccountsPage } from "@/modules/finances/components/accounts/accounts-page";

export const metadata: Metadata = { title: "Mes comptes – Save" };

export default function Page({ searchParams }: PageProps<"/finances">) {
  return <AccountsPage searchParams={searchParams} />;
}
