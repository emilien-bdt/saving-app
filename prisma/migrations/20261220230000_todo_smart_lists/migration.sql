-- To do façon Microsoft To Do : Ma journée (personnelle), étapes, rappels (+ appareils notifiés), répétitions, dossiers de listes, tri, attribution.
-- Purely additive: no existing row is changed except the new sortOrder column, filled to keep today's order.
-- CreateEnum
CREATE TYPE "TodoRepeatUnit" AS ENUM ('DAY', 'WEEK', 'MONTH', 'YEAR');

-- CreateEnum
CREATE TYPE "TodoSortMode" AS ENUM ('MANUAL', 'IMPORTANCE', 'DUE_DATE', 'ALPHABETICAL', 'CREATED');

-- AlterTable
ALTER TABLE "todo_list" ADD COLUMN     "emoji" TEXT,
ADD COLUMN     "groupId" TEXT,
ADD COLUMN     "sortMode" "TodoSortMode" NOT NULL DEFAULT 'MANUAL',
ADD COLUMN     "sortReversed" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "todo_task" ADD COLUMN     "assigneeId" TEXT,
ADD COLUMN     "reminderAt" TIMESTAMP(3),
ADD COLUMN     "reminderSentAt" TIMESTAMP(3),
ADD COLUMN     "repeatInterval" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "repeatUnit" "TodoRepeatUnit",
ADD COLUMN     "repeatWeekdays" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
ADD COLUMN     "sortOrder" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "todo_list_group" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "todo_list_group_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "todo_step" (
    "id" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "todo_step_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "todo_my_day" (
    "taskId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "todo_my_day_pkey" PRIMARY KEY ("taskId","userId")
);

-- CreateIndex
CREATE INDEX "todo_list_group_userId_idx" ON "todo_list_group"("userId");

-- CreateIndex
CREATE INDEX "todo_step_taskId_idx" ON "todo_step"("taskId");

-- CreateIndex
CREATE INDEX "todo_my_day_userId_day_idx" ON "todo_my_day"("userId", "day");

-- CreateIndex
CREATE INDEX "todo_list_groupId_idx" ON "todo_list"("groupId");

-- CreateIndex
CREATE INDEX "todo_task_assigneeId_idx" ON "todo_task"("assigneeId");

-- CreateIndex
CREATE INDEX "todo_task_reminderAt_idx" ON "todo_task"("reminderAt");

-- AddForeignKey
ALTER TABLE "todo_list_group" ADD CONSTRAINT "todo_list_group_userId_fkey" FOREIGN KEY ("userId") REFERENCES "account_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "todo_list" ADD CONSTRAINT "todo_list_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "todo_list_group"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "todo_task" ADD CONSTRAINT "todo_task_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "account_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "todo_step" ADD CONSTRAINT "todo_step_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "todo_task"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "todo_my_day" ADD CONSTRAINT "todo_my_day_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "todo_task"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "todo_my_day" ADD CONSTRAINT "todo_my_day_userId_fkey" FOREIGN KEY ("userId") REFERENCES "account_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Reminders sent as notifications (Web Push).
-- CreateTable
CREATE TABLE "todo_push_subscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "todo_push_subscription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "todo_push_subscription_endpoint_key" ON "todo_push_subscription"("endpoint");

-- CreateIndex
CREATE INDEX "todo_push_subscription_userId_idx" ON "todo_push_subscription"("userId");

-- AddForeignKey
ALTER TABLE "todo_push_subscription" ADD CONSTRAINT "todo_push_subscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "account_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Keep today's display order as the initial manual order (important first, then due date, then oldest).
UPDATE "todo_task" AS t SET "sortOrder" = o.rank
FROM (
  SELECT "id", (row_number() OVER (PARTITION BY "listId" ORDER BY ("priority" = 'HIGH') DESC, "dueDate" ASC NULLS LAST, "createdAt" ASC, "id" ASC) - 1)::int AS rank
  FROM "todo_task"
) AS o
WHERE t."id" = o."id";

-- Business rules Prisma cannot express (hand-written CHECK constraints).
ALTER TABLE "todo_list_group" ADD CONSTRAINT "todo_list_group_name_check" CHECK (char_length(btrim("name")) BETWEEN 1 AND 60);
ALTER TABLE "todo_list" ADD CONSTRAINT "todo_list_emoji_check" CHECK ("emoji" IS NULL OR char_length("emoji") BETWEEN 1 AND 16);
ALTER TABLE "todo_step" ADD CONSTRAINT "todo_step_title_check" CHECK (char_length(btrim("title")) BETWEEN 1 AND 200);
ALTER TABLE "todo_task" ADD CONSTRAINT "todo_task_repeat_interval_check" CHECK ("repeatInterval" BETWEEN 1 AND 999);
ALTER TABLE "todo_task" ADD CONSTRAINT "todo_task_repeat_weekdays_check" CHECK (
  "repeatWeekdays" IS NULL OR "repeatWeekdays" <@ ARRAY[0, 1, 2, 3, 4, 5, 6]
);
-- Weekdays only make sense for a weekly rule.
ALTER TABLE "todo_task" ADD CONSTRAINT "todo_task_repeat_weekdays_unit_check" CHECK (
  "repeatUnit" = 'WEEK' OR "repeatWeekdays" IS NULL OR cardinality("repeatWeekdays") = 0
);
