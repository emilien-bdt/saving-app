"use client";

import { Menu } from "@base-ui/react/menu";
import { Plus } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { useQuickAdd } from "@/shared/home/quick-add";

export type QuickAddEntry = { id: string; label: string; color: string; icon: ReactNode };

/** « + » of the Accueil: a column of magnets, one per thing that can be added. */
export function QuickAddMenu({ entries }: { entries: readonly QuickAddEntry[] }) {
  const { open } = useQuickAdd();
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label="Ajouter"
        className="relative inline-flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform after:absolute after:-inset-1 active:opacity-70 data-popup-open:rotate-45"
      >
        <Plus className="size-5" strokeWidth={2.6} aria-hidden />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Backdrop className="fixed inset-0 z-40 bg-black/45 transition-opacity duration-200 data-starting-style:opacity-0 data-ending-style:opacity-0 dark:bg-black/60" />
        <Menu.Positioner side="bottom" align="end" sideOffset={14} collisionPadding={12} className="z-50 outline-none">
          <Menu.Popup className="fridge-add grid justify-items-end gap-1.5 outline-none">
            {entries.map((entry) => (
              <Menu.Item
                key={entry.id}
                onClick={() => open(entry.id)}
                className="flex cursor-pointer items-center gap-3 rounded-full py-1 pl-2 outline-none select-none data-highlighted:[&>span:last-child]:scale-110 active:opacity-80"
              >
                <span className="fridge-add-label px-3.5 py-2 text-[17px] font-semibold">{entry.label}</span>
                <span
                  style={{ "--magnet": entry.color } as CSSProperties}
                  className="fridge-magnet inline-flex size-14 items-center justify-center text-white transition-transform [&_svg]:size-6"
                >
                  {entry.icon}
                </span>
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
