import { requireSession } from "@/shared/auth/server";
import { db } from "@/shared/lib/db";
import { type ProjectState, type ProjectSummary, summarizeProject } from "../domain/projects";
import type { ProjectData } from "../schemas/appearance";
import type { ProjectOption, TransactionItem } from "../view-models";
import { toTransactionItem, transactionSelect } from "./transactions";

export type ProjectWithSummary = ProjectOption & { summary: ProjectSummary };

const optionSelect = { id: true, name: true, color: true, icon: true, archivedAt: true } as const;

const toOption = ({ archivedAt, ...project }: { id: string; name: string; color: string; icon: string | null; archivedAt: Date | null }): ProjectOption => ({
  ...project,
  archived: archivedAt !== null,
});

/** Latest project first. */
export async function getProjectOptions(): Promise<ProjectOption[]> {
  const { userId } = await requireSession();
  const projects = await db.project.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, select: optionSelect });
  return projects.map(toOption);
}

/** Every project with its cost, the one used most recently first (new, still empty ones on top). */
export async function listProjects(): Promise<ProjectWithSummary[]> {
  const { userId } = await requireSession();
  const projects = await db.project.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      ...optionSelect,
      transactions: { select: { date: true, type: true, status: true, amountCents: true, categoryId: true } },
    },
  });
  const lastDate = (project: ProjectWithSummary) => project.summary.lastDateIso ?? "9999";
  return projects
    .map(({ transactions, ...project }) => ({
      ...toOption(project),
      summary: summarizeProject(transactions.map(({ date, ...transaction }) => ({ ...transaction, dateIso: date.toISOString().slice(0, 10) }))),
    }))
    .sort((a, b) => lastDate(b).localeCompare(lastDate(a)));
}

/** A project and all its operations, whatever the month, latest first. */
export async function getProject(id: string): Promise<{ project: ProjectOption; transactions: TransactionItem[] } | null> {
  const { userId } = await requireSession();
  const project = await db.project.findUnique({ where: { id, userId }, select: optionSelect });
  if (!project) return null;
  const rows = await db.transaction.findMany({
    where: { userId, projectId: id },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    select: transactionSelect,
  });
  return { project: toOption(project), transactions: rows.map(toTransactionItem) };
}

export async function getProjectStates(): Promise<ProjectState[]> {
  return getProjectOptions();
}

/** Returns the id of the new project. */
export async function createProject(data: ProjectData): Promise<string> {
  const { userId } = await requireSession();
  const { id } = await db.project.create({ data: { ...data, userId }, select: { id: true } });
  return id;
}

/** These three return false when the project no longer exists. */
export async function updateProject(id: string, data: ProjectData): Promise<boolean> {
  const { userId } = await requireSession();
  return (await db.project.updateMany({ where: { id, userId }, data })).count > 0;
}

export async function setProjectArchived(id: string, archived: boolean): Promise<boolean> {
  const { userId } = await requireSession();
  return (await db.project.updateMany({ where: { id, userId }, data: { archivedAt: archived ? new Date() : null } })).count > 0;
}

/** The operations stay, without project (ON DELETE SET NULL). */
export async function deleteProject(id: string): Promise<boolean> {
  const { userId } = await requireSession();
  return (await db.project.deleteMany({ where: { id, userId } })).count > 0;
}
