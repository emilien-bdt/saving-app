"use client";

import { type ReactNode, useEffect, useState } from "react";

type Props = {
  /** id of the element (the account cards) whose disappearance reveals `compact`. */
  watchId: string;
  /** Shown on a phone only, once the watched element has scrolled away. */
  compact: ReactNode;
  children: ReactNode;
};

/**
 * Search and filters of the journal, stuck under the compact title while the list scrolls.
 * On a phone it also brings back the accounts, reduced, when their cards are out of sight.
 */
export function JournalBar({ watchId, compact, children }: Props) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const element = document.getElementById(watchId);
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setHidden(entry ? !entry.isIntersecting : false), {
      rootMargin: "-56px 0px 0px 0px",
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [watchId]);

  return (
    <div className="sticky top-11 z-10 -mx-4 space-y-2 bg-bar px-4 py-2 backdrop-blur-xl sm:top-[6.25rem] sm:-mx-6 sm:px-6 lg:mx-0 lg:rounded-2xl lg:px-2">
      {hidden ? <div className="lg:hidden">{compact}</div> : null}
      {children}
    </div>
  );
}
