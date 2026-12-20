"use client";

import { Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ios } from "@/shared/ui/ios";

function markSeen(cookie: string, version: string) {
  document.cookie = `${cookie}=${encodeURIComponent(version)}; path=/; max-age=${60 * 60 * 24 * 400}; samesite=lax`;
}

/** Accueil card announcing a new version, until it is opened or closed. */
export function WhatsNewBanner({ version, cookie, headline }: { version: string; cookie: string; headline: string }) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <section aria-label="Nouveautés" className={`${ios.card} relative col-span-2 flex items-center gap-3 py-3 pr-2 pl-4 lg:col-span-4`}>
      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Sparkles className="size-5" aria-hidden />
      </span>
      <Link href="/nouveautes" onClick={() => markSeen(cookie, version)} className="min-w-0 flex-1 py-1 after:absolute after:inset-0 after:rounded-2xl active:opacity-60">
        <span className="block text-[15px] font-semibold">Nouveau dans Save {version}</span>
        <span className="block text-[13px] text-muted-foreground">{headline}</span>
      </Link>
      <button
        type="button"
        onClick={() => {
          markSeen(cookie, version);
          setHidden(true);
        }}
        className={`${ios.iconButtonPlain} z-10`}
        aria-label="Masquer les nouveautés"
      >
        <X className="size-5" aria-hidden />
      </button>
    </section>
  );
}

/** Marks the latest version as seen when /nouveautes is opened (e.g. from Réglages). */
export function MarkWhatsNewSeen({ version, cookie }: { version: string; cookie: string }) {
  useEffect(() => markSeen(cookie, version), [cookie, version]);
  return null;
}
