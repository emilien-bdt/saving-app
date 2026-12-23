import { ShoppingBasket, UtensilsCrossed } from "lucide-react";
import type { AppModule } from "@/modules/types";
import { CoursesQuickAdd, RepasQuickAdd } from "./components/home-quick-add";
import { CoursesHomeWidget, RepasHomeWidget } from "./components/home-widget";

export const repasModule: AppModule = {
  id: "repas",
  name: "Repas",
  href: "/repas",
  description: "Menus de la semaine et courses",
  icon: UtensilsCrossed,
  tileClass: "bg-app-repas",
  widgets: [
    { id: "repas", title: "Au menu", href: "/repas", object: "slate", order: 10, component: RepasHomeWidget },
    { id: "courses", title: "Courses", href: "/repas#courses", object: "ticket", order: 40, component: CoursesHomeWidget },
  ],
  quickAdds: [
    { id: "repas", label: "Repas", icon: UtensilsCrossed, order: 30, color: "#c23c28", component: RepasQuickAdd },
    { id: "article", label: "Article", icon: ShoppingBasket, order: 40, color: "#2f6fb5", component: CoursesQuickAdd },
  ],
};
