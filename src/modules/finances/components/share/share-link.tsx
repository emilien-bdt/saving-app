import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { getShare, getShareGroups } from "../../data/share";
import { sharedNames } from "../../domain/share";

export const SHARE_PATH = "/finances/analyse/partage";
export const SHARE_CHOICES_PATH = `${SHARE_PATH}/choix`;

/** Last line of Analyse: opens the shared expenses, without any amount (rarely looked at). */
export async function ShareLink() {
  const share = await getShare();
  const names = share ? sharedNames(share.rules, await getShareGroups()) : [];
  return (
    <Link href={SHARE_PATH} className="flex min-h-14 items-center gap-3 rounded-2xl bg-card p-4 active:opacity-70">
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{share ? `Partagé avec ${share.partnerName}` : "Dépenses partagées"}</span>
        <span className="block truncate text-[13px] text-muted-foreground">
          {share ? names.join(", ") || "Rien de coché pour l'instant" : "Suivre la moitié de quelqu'un sur les dépenses communes"}
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}
