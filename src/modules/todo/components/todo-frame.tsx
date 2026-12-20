"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Phone: /todo shows the lists (the open list is one tap away, with a back button);
 * computer and tablet: lists always on the left, the open list beside them.
 */
export function TodoFrame({ sidebar, children }: { sidebar: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  const home = pathname === "/todo";
  return (
    <div className="mx-auto w-full max-w-[1600px] md:grid md:grid-cols-[17.5rem_minmax(0,1fr)]">
      <aside
        aria-label="Listes"
        className={`${home ? "block" : "hidden"} md:sticky md:top-14 md:block md:h-[calc(100dvh-3.5rem)] md:overflow-y-auto md:border-r md:border-border`}
      >
        {sidebar}
      </aside>
      <div className={`${home ? "hidden md:block" : "block"} min-w-0`}>{children}</div>
    </div>
  );
}
