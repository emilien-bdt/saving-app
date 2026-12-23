"use client";

import { useRef, useState } from "react";
import { QuickAddForm } from "@/shared/home/quick-add";
import { Sheet } from "@/shared/ui/sheet";
import { QuickAdd } from "./quick-add";

function TaskSheet({ today, userId, onClose }: { today: string; userId: string; onClose: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [added, setAdded] = useState(0);
  return (
    <Sheet title="Nouvelle tâche" onClose={onClose} initialFocus={input}>
      {/* Marker read by postit.css: Post-it palette while the sheet is open. */}
      <span data-postit hidden />
      <div className="[--card:var(--background)]">
        <QuickAdd
          ref={input}
          view={{ kind: "smart", id: "my-day" }}
          today={today}
          userId={userId}
          onAdded={() => {
            setAdded((count) => count + 1);
            input.current?.focus();
          }}
        />
      </div>
      <p role="status" className="px-1 pt-3 text-[13px] text-muted-foreground">
        {added > 0 ? `${added} tâche${added > 1 ? "s" : ""} ajoutée${added > 1 ? "s" : ""} à Ma journée ✓` : "Elle ira dans Ma journée."}
      </p>
    </Sheet>
  );
}

export function HomeTaskForm({ today, userId }: { today: string; userId: string }) {
  return <QuickAddForm id="tache">{(close) => <TaskSheet today={today} userId={userId} onClose={close} />}</QuickAddForm>;
}
