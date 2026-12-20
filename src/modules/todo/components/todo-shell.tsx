import type { ReactNode } from "react";
import { getNavApps } from "@/modules/navigation";
import { requireModule } from "@/shared/auth/server";
import { AppTabBar } from "@/shared/navigation/app-tab-bar";
import { todayIso } from "@/shared/lib/today";
import { vapidFromEnv } from "@/shared/push/web-push";
import { getGroups, getLists, getMembers } from "../data/lists";
import { getOpenTasks } from "../data/tasks";
import { inSmartList, SMART_LISTS, type SmartListId } from "../domain/views";
import { TodoFrame } from "./todo-frame";
import { TodoSidebar } from "./todo-sidebar";
import "./postit.css";

/** Module frame: lists on the left (on a phone, the module's first screen), the open list on the right. */
export async function TodoShell({ children }: { children: ReactNode }) {
  const scope = await requireModule("todo");
  const [lists, groups, open, members] = await Promise.all([getLists(), getGroups(), getOpenTasks(), getMembers()]);
  const ctx = { todayIso: todayIso(), userId: scope.userId };
  const counts = Object.fromEntries(SMART_LISTS.map((list) => [list.id, open.filter((task) => inSmartList(task, list.id, ctx)).length])) as Record<SmartListId, number>;
  const hidden: SmartListId[] = members.length > 1 || open.some((task) => task.assigneeId === scope.userId) ? [] : ["assigned"];

  return (
    <>
      {/* Marker read by postit.css (:root:has([data-postit])): Post-it palette on the whole page, sheets included. */}
      <span data-postit hidden />
      <AppTabBar apps={getNavApps(scope.disabledModules)} />
      <TodoFrame sidebar={<TodoSidebar lists={lists} groups={groups} counts={counts} hidden={hidden} pushKey={vapidFromEnv()?.publicKey ?? null} />}>{children}</TodoFrame>
    </>
  );
}
