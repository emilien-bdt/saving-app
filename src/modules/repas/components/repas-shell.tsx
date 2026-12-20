import type { ReactNode } from "react";
import { getNavApps } from "@/modules/navigation";
import { requireModule } from "@/shared/auth/server";
import { getDishOptions, getSideOptions } from "../data/dishes";
import { RepasNav } from "./repas-nav";
import "./kitchen.css";

export async function RepasShell({ children }: { children: ReactNode }) {
  const scope = await requireModule("repas");
  const [dishes, sides] = await Promise.all([getDishOptions(), getSideOptions()]);
  return (
    <>
      {/* Marker read by kitchen.css (:root:has([data-kitchen])): kitchen palette on the whole page, sheets included. */}
      <span data-kitchen hidden />
      <RepasNav apps={getNavApps(scope.disabledModules)} dishes={dishes} sides={sides} />
      {children}
    </>
  );
}
