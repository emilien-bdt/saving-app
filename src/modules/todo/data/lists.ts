import { db } from "@/shared/lib/db";
import type { SortMode } from "../domain/views";
import type { GroupItem, ListItem, MemberItem } from "../view-models";
import { todoScope } from "./scope";

export async function getLists(): Promise<ListItem[]> {
  const scope = await todoScope();
  const [lists, counts] = await Promise.all([
    db.todoList.findMany({ where: scope.lists, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.todoTask.groupBy({ by: ["listId"], where: { AND: [scope.tasks, { completedAt: null }] }, _count: { _all: true } }),
  ]);
  const openByList = new Map(counts.map((row) => [row.listId, row._count._all]));
  return lists.map((list) => ({
    id: list.id,
    name: list.name,
    color: list.color,
    emoji: list.emoji,
    openCount: openByList.get(list.id) ?? 0,
    shared: list.householdId !== null,
    mine: list.userId === scope.userId,
    // Folders are personal: someone else's folder of a shared list is not shown.
    groupId: list.userId === scope.userId ? list.groupId : null,
    sortMode: list.sortMode,
    sortReversed: list.sortReversed,
  }));
}

export async function listExists(id: string): Promise<boolean> {
  const scope = await todoScope();
  return (await db.todoList.count({ where: { AND: [scope.lists, { id }] } })) > 0;
}

/** Case-insensitive, among the lists this person sees: "Maison" and "maison" are the same list. */
export async function isListNameTaken(name: string, exceptId: string | null): Promise<boolean> {
  const scope = await todoScope();
  const found = await db.todoList.findFirst({
    where: { AND: [scope.lists, { name: { equals: name, mode: "insensitive" } }, ...(exceptId ? [{ NOT: { id: exceptId } }] : [])] },
    select: { id: true },
  });
  return found !== null;
}

type ListData = { name: string; color: string; emoji: string | null; shared: boolean; groupId: string | null };

/** The folder, if it is one of the person's own. */
async function ownGroupId(groupId: string | null, userId: string): Promise<string | null> {
  if (!groupId) return null;
  return (await db.todoListGroup.count({ where: { id: groupId, userId } })) > 0 ? groupId : null;
}

export async function createList(data: ListData): Promise<string> {
  const scope = await todoScope();
  const last = await db.todoList.aggregate({ where: scope.lists, _max: { sortOrder: true } });
  const list = await db.todoList.create({
    data: {
      name: data.name,
      color: data.color,
      emoji: data.emoji,
      groupId: await ownGroupId(data.groupId, scope.userId),
      userId: scope.userId,
      householdId: data.shared ? scope.householdId : null,
      sortOrder: (last._max.sortOrder ?? -1) + 1,
    },
  });
  return list.id;
}

/** Only its creator can share a list with the household or make it personal again. */
export async function updateList(id: string, data: ListData): Promise<boolean> {
  const scope = await todoScope();
  const list = await db.todoList.findFirst({ where: { AND: [scope.lists, { id }] }, select: { userId: true } });
  if (!list) return false;
  const sharing =
    list.userId === scope.userId ? { householdId: data.shared ? scope.householdId : null, groupId: await ownGroupId(data.groupId, scope.userId) } : {};
  await db.todoList.update({ where: { id }, data: { name: data.name, color: data.color, emoji: data.emoji, ...sharing } });
  // A personal list has no assignees.
  if (!data.shared && list.userId === scope.userId) await db.todoTask.updateMany({ where: { listId: id }, data: { assigneeId: null } });
  return true;
}

/** The list's tasks are kept, without a list (ON DELETE SET NULL). */
export async function deleteList(id: string): Promise<boolean> {
  const scope = await todoScope();
  const { count } = await db.todoList.deleteMany({ where: { AND: [scope.lists, { id }] } });
  return count > 0;
}

export async function setListSort(id: string, mode: SortMode, reversed: boolean): Promise<boolean> {
  const scope = await todoScope();
  const { count } = await db.todoList.updateMany({ where: { AND: [scope.lists, { id }] }, data: { sortMode: mode, sortReversed: reversed } });
  return count > 0;
}

/** New order of the lists (ids as shown), and the folder of the moved list. */
export async function saveListOrder(orderedIds: readonly string[], moved: { id: string; groupId: string | null } | null): Promise<boolean> {
  const scope = await todoScope();
  const visible = await db.todoList.findMany({ where: { AND: [scope.lists, { id: { in: [...orderedIds] } }] }, select: { id: true, userId: true } });
  const byId = new Map(visible.map((list) => [list.id, list]));
  if (moved?.groupId && !(await db.todoListGroup.count({ where: { id: moved.groupId, userId: scope.userId } }))) return false;
  await db.$transaction([
    ...orderedIds.filter((id) => byId.has(id)).map((id, sortOrder) => db.todoList.update({ where: { id }, data: { sortOrder } })),
    ...(moved && byId.get(moved.id)?.userId === scope.userId ? [db.todoList.update({ where: { id: moved.id }, data: { groupId: moved.groupId } })] : []),
  ]);
  return true;
}

export async function getGroups(): Promise<GroupItem[]> {
  const scope = await todoScope();
  return db.todoListGroup.findMany({ where: { userId: scope.userId }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true, name: true } });
}

export async function saveGroup(id: string | null, name: string): Promise<string | null> {
  const scope = await todoScope();
  if (id === null) {
    const last = await db.todoListGroup.aggregate({ where: { userId: scope.userId }, _max: { sortOrder: true } });
    const group = await db.todoListGroup.create({ data: { userId: scope.userId, name, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
    return group.id;
  }
  const { count } = await db.todoListGroup.updateMany({ where: { id, userId: scope.userId }, data: { name } });
  return count > 0 ? id : null;
}

/** Ungroups: the folder's lists stay (ON DELETE SET NULL). */
export async function deleteGroup(id: string): Promise<boolean> {
  const scope = await todoScope();
  const { count } = await db.todoListGroup.deleteMany({ where: { id, userId: scope.userId } });
  return count > 0;
}

/** Other active members of the person's household (to assign tasks of shared lists). */
export async function getMembers(): Promise<MemberItem[]> {
  const scope = await todoScope();
  const members = await db.user.findMany({ where: { householdId: scope.householdId, active: true }, orderBy: { createdAt: "asc" }, select: { id: true, name: true } });
  return members.map((member) => ({ id: member.id, name: member.id === scope.userId ? `${member.name} (moi)` : member.name }));
}

/** Whether `assigneeId` can be given tasks of `listId`: a shared list of the household, and a member of it. */
export async function canAssign(listId: string | null, assigneeId: string): Promise<boolean> {
  if (!listId) return false;
  const scope = await todoScope();
  const [list, member] = await Promise.all([
    db.todoList.count({ where: { id: listId, householdId: scope.householdId } }),
    db.user.count({ where: { id: assigneeId, householdId: scope.householdId, active: true } }),
  ]);
  return list > 0 && member > 0;
}
