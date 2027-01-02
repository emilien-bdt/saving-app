"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import type { NavApp } from "@/modules/types";
import { todayIso } from "@/shared/lib/today";
import { ModuleNav, type ModuleNavLink } from "@/shared/navigation/module-nav";
import type { DishOption, SideOption } from "../view-models";
import { MealEditor } from "./meal-editor";
import { RecipeEditor } from "./recipe-editor";

const LINKS: ModuleNavLink[] = [
  { href: "/repas", label: "Semaine", exact: true },
  { href: "/repas/plats", label: "Plats" },
  { href: "/repas/recettes", label: "Recettes" },
];

/** Module frame (large title, Semaine · Plats · Recettes, ⚙︎). « + » adds a meal (any day, any slot), or a recipe from
 * Recettes. On a phone a recipe takes the whole screen (it has its own back and action buttons). */
export function RepasNav({ apps, dishes, sides }: { apps: readonly NavApp[]; dishes: readonly DishOption[]; sides: readonly SideOption[] }) {
  const [editorKey, setEditorKey] = useState<number | null>(null);
  const pathname = usePathname();
  const onRecipes = pathname.startsWith("/repas/recettes");
  const onRecipe = pathname.startsWith("/repas/recettes/");
  const close = () => setEditorKey(null);
  return (
    <>
      <div className={onRecipe ? "hidden sm:contents" : "contents"}>
        <ModuleNav
          moduleName="Repas"
          apps={apps}
          links={LINKS}
          settingsHref="/repas/parametres"
          addLabel={onRecipes ? "Recette" : "Repas"}
          wide
          onAdd={() => setEditorKey((key) => (key ?? 0) + 1)}
        />
      </div>
      {editorKey !== null && onRecipes ? <RecipeEditor key={editorKey} recipe={null} onClose={close} /> : null}
      {editorKey !== null && !onRecipes ? (
        <MealEditor
          key={editorKey}
          dateIso={todayIso()}
          slot="DINNER"
          pickSlot
          meal={null}
          dishes={dishes}
          sideOptions={sides}
          previousDish={null}
          onClose={close}
        />
      ) : null}
    </>
  );
}
