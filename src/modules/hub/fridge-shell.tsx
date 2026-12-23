import type { Viewport } from "next";
import type { ReactNode } from "react";
import { getNavApps } from "@/modules/navigation";
import { AppTabBar } from "@/shared/navigation/app-tab-bar";
import { PageHeader } from "@/shared/ui/page-header";
import "./fridge.css";

/** Status bar and browser chrome in the colours of the door (fridge.css); exported by the pages using FridgeShell. */
export const fridgeViewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#dfe4e3" },
    { media: "(prefers-color-scheme: dark)", color: "#24282a" },
  ],
};

type Props = {
  title: string;
  eyebrow?: ReactNode;
  actions?: ReactNode;
  wide?: boolean;
  disabledModules: readonly string[];
  children: ReactNode;
};

/** Frame of the pages that belong to no module (Accueil, Réglages, Nouveautés, Administration): the fridge door. */
export function FridgeShell({ title, eyebrow, actions, wide, disabledModules, children }: Props) {
  return (
    <div className="fridge flex-1">
      {/* Marker read by fridge.css: sheets, rendered outside of this frame, follow too. */}
      <span data-fridge hidden />
      <div className="fridge-door" aria-hidden />
      <AppTabBar apps={getNavApps(disabledModules)} />
      <PageHeader title={title} titleClassName="fridge-title" eyebrow={eyebrow} actions={actions} wide={wide} />
      {children}
    </div>
  );
}
