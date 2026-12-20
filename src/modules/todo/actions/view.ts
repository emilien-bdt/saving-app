import { z } from "zod";
import { SMART_LISTS, type SmartListId } from "../domain/views";
import type { TodoView } from "../domain/view-route";

const smartIds = SMART_LISTS.map((list) => list.id) as [SmartListId, ...SmartListId[]];

/** A view sent by the client ({ kind, id }). */
export const viewSchema: z.ZodType<TodoView> = z.union([
  z.object({ kind: z.literal("smart"), id: z.enum(smartIds) }),
  z.object({ kind: z.literal("list"), id: z.string().regex(/^[a-z0-9]{1,64}$/i) }),
]);
