import { redirect } from "next/navigation";

/** The journal now lives on « Mes comptes »: old links and bookmarks keep working, filters included. */
export default async function Page({ searchParams }: PageProps<"/finances/transactions">) {
  const params = await searchParams;
  const query = new URLSearchParams(
    Object.entries(params).flatMap(([key, value]) => (typeof value === "string" ? [[key, value]] : [])),
  ).toString();
  redirect(query ? `/finances?${query}` : "/finances");
}
