import { BanknoteArrowDown, TrendingUp } from "lucide-react";
import type { AppModule } from "@/modules/types";
import { FinancesQuickAdd } from "./components/home-quick-add";
import { FinancesHomeWidget } from "./components/home-widget";
import { setupFinancesForUser } from "./data/setup";

export const financesModule: AppModule = {
  id: "finances",
  name: "Finances",
  href: "/finances",
  description: "Comptes, transactions et tableau de bord",
  icon: TrendingUp,
  tileClass: "bg-app-finances",
  widgets: [{ id: "finances", title: "Finances", href: "/finances", object: "screen", order: 30, component: FinancesHomeWidget }],
  quickAdds: [{ id: "depense", label: "Dépense", icon: BanknoteArrowDown, order: 10, color: "#0f8a65", component: FinancesQuickAdd }],
  setupUser: setupFinancesForUser,
};
