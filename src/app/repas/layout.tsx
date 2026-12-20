import type { Viewport } from "next";
import { RepasShell } from "@/modules/repas/components/repas-shell";

// Status bar and browser chrome follow the chalkboard palette (components/kitchen.css).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f1e6" },
    { media: "(prefers-color-scheme: dark)", color: "#222927" },
  ],
};

export default function RepasLayout({ children }: LayoutProps<"/repas">) {
  return <RepasShell>{children}</RepasShell>;
}
