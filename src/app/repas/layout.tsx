import type { Viewport } from "next";
import { RepasShell } from "@/modules/repas/components/repas-shell";

// Status bar and browser chrome follow the kitchen palette (components/kitchen.css).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6ecdb" },
    { media: "(prefers-color-scheme: dark)", color: "#1c1511" },
  ],
};

export default function RepasLayout({ children }: LayoutProps<"/repas">) {
  return <RepasShell>{children}</RepasShell>;
}
