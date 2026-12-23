import type { Viewport } from "next";
import { FinancesShell } from "@/modules/finances/components/finances-shell";

// Status bar and browser chrome follow the cockpit palette (components/cockpit.css).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e9ecef" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0d10" },
  ],
};

export default function FinancesLayout({ children }: LayoutProps<"/finances">) {
  return <FinancesShell>{children}</FinancesShell>;
}
