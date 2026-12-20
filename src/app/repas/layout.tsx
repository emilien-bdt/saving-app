import type { Viewport } from "next";
import { RepasShell } from "@/modules/repas/components/repas-shell";

// Status bar and browser chrome follow the chalkboard palette (components/kitchen.css).
export const viewport: Viewport = {
  themeColor: "#222927",
  colorScheme: "dark",
};

export default function RepasLayout({ children }: LayoutProps<"/repas">) {
  return <RepasShell>{children}</RepasShell>;
}
