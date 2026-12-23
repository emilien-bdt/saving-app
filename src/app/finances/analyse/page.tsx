import type { Metadata } from "next";
import { AnalysisPage } from "@/modules/finances/components/analysis/analysis-page";

export const metadata: Metadata = { title: "Analyse – Save" };

export default function Page({ searchParams }: PageProps<"/finances/analyse">) {
  return <AnalysisPage searchParams={searchParams} />;
}
