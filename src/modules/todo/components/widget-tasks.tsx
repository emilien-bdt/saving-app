"use client";

import { useRouter } from "next/navigation";
import type { ListItem, TaskItem } from "../view-models";
import { TaskRow } from "./task-row";

/** Home widget rows: tick and star in place, tap to open the task in To do. */
export function WidgetTasks({ tasks, lists, today }: { tasks: TaskItem[]; lists: ListItem[]; today: string }) {
  const router = useRouter();
  const ctx = { today, listById: new Map(lists.map((list) => [list.id, list])), memberById: new Map(), showList: true, showMyDay: true };
  return (
    <ul className="-mx-2 mt-1 divide-y divide-border">
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} ctx={ctx} onOpen={() => router.push(`/todo/toutes?tache=${task.id}`)} />
      ))}
    </ul>
  );
}
