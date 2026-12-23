import { CircleCheck } from "lucide-react";
import type { AppModule } from "@/modules/types";
import { TodoQuickAdd } from "./components/home-quick-add";
import { TodoHomeWidget } from "./components/home-widget";

export const todoModule: AppModule = {
  id: "todo",
  name: "To do",
  href: "/todo",
  description: "Tâches, échéances et listes",
  icon: CircleCheck,
  tileClass: "bg-app-todo",
  widgets: [{ id: "todo", title: "To do", href: "/todo", object: "notes", order: 20, component: TodoHomeWidget }],
  quickAdds: [{ id: "tache", label: "Tâche", icon: CircleCheck, order: 20, color: "#b45f0c", component: TodoQuickAdd }],
};
