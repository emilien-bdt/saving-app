import type { Metadata } from "next";
import { fridgeViewport } from "@/modules/hub/fridge-shell";
import { HomePage } from "@/modules/hub/home-page";

export const metadata: Metadata = { title: "Accueil – Save" };

export const viewport = fridgeViewport;

export default function Page() {
  return <HomePage />;
}
