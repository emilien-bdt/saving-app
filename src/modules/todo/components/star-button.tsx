"use client";

import { Star } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { updateTask } from "../actions/tasks";

/** Important (star) toggle, optimistic. */
export function StarButton({ id, important, title }: { id: string; important: boolean; title: string }) {
  const [optimistic, setOptimistic] = useOptimistic(important);
  const [, startTransition] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={optimistic}
      aria-label={optimistic ? `« ${title} » : retirer des importantes` : `« ${title} » : marquer comme importante`}
      onClick={() =>
        startTransition(async () => {
          setOptimistic(!optimistic);
          await updateTask(id, { important: !optimistic });
        })
      }
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-transform active:scale-90 aria-pressed:text-primary"
    >
      <Star className={`size-[20px] ${optimistic ? "fill-current" : ""}`} strokeWidth={1.8} aria-hidden />
    </button>
  );
}
