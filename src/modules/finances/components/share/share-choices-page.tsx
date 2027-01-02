import { redirect } from "next/navigation";
import { requireSession } from "@/shared/auth/server";
import { ios } from "@/shared/ui/ios";
import { getShare, getShareGroups } from "../../data/share";
import { sinceAfter } from "../../domain/share";
import { formatDateFr } from "../format";
import { ShareChoices } from "./share-choices";
import { SHARE_PATH } from "./share-link";
import { BackLink } from "./share-page";
import { ShareSettings } from "./share-settings";

/** « À partager »: what the other person takes part in. */
export async function ShareChoicesPage() {
  await requireSession();
  const share = await getShare();
  if (!share) redirect(SHARE_PATH);
  const sinceIso = sinceAfter(share.repayments[0]?.dateIso ?? null);
  return (
    <main className={`${ios.page} space-y-3`}>
      <BackLink href={SHARE_PATH}>{`Partagé avec ${share.partnerName}`}</BackLink>
      <h1 className={ios.sectionTitle}>À partager</h1>
      <p className={ios.hint}>
        Coche une catégorie entière ou ouvre-la pour choisir. C&apos;est enregistré tout de suite, et les prochaines dépenses suivent.
        {sinceIso ? ` Ce que tu coches maintenant compte à partir du ${formatDateFr(sinceIso)}, après le dernier remboursement.` : ""}
      </p>
      <ShareChoices groups={await getShareGroups()} initialRules={share.rules} sinceIso={sinceIso} />
      <ShareSettings partnerName={share.partnerName} startIso={share.startIso} />
    </main>
  );
}
