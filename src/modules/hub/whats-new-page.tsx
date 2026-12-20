import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Sparkles } from "lucide-react";
import { requireSession } from "@/shared/auth/server";
import { AppTabBar } from "@/shared/navigation/app-tab-bar";
import { ios } from "@/shared/ui/ios";
import { PageHeader } from "@/shared/ui/page-header";
import { getNavApps } from "../navigation";
import { appModules } from "../registry";
import { latestVersion, releasesFor, WHATS_NEW_COOKIE } from "./whats-new";
import { MarkWhatsNewSeen } from "./whats-new-seen";

/** /nouveautes: what changed in each version, grouped by app. */
export async function WhatsNewPage() {
  const scope = await requireSession();
  const releases = releasesFor(scope.disabledModules);

  return (
    <>
      <AppTabBar apps={getNavApps(scope.disabledModules)} />
      <MarkWhatsNewSeen version={latestVersion} cookie={WHATS_NEW_COOKIE} />
      <PageHeader title="Nouveautés" />
      <main className={`${ios.page} space-y-7`}>
        {releases.map((release) => (
          <section key={release.version} aria-labelledby={`version-${release.version}`}>
            <h2 id={`version-${release.version}`} className={ios.sectionLabel}>
              Version {release.version} · {format(new Date(`${release.date}T12:00:00`), "d MMMM yyyy", { locale: fr })}
            </h2>
            <ul className={ios.group}>
              {release.notes.map((note) => {
                const app = appModules.find((candidate) => candidate.id === note.moduleId);
                const Icon = app?.icon ?? Sparkles;
                return (
                  <li key={note.title} className="flex gap-3 px-4 py-3">
                    <span className={`mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md text-white ${app?.tileClass ?? "bg-primary"} [&_svg]:size-4`}>
                      <Icon aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[17px] font-semibold">
                        {app ? <span className="text-muted-foreground">{app.name} · </span> : null}
                        {note.title}
                      </h3>
                      <p className="mt-0.5 text-[15px] text-muted-foreground">{note.text}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </main>
    </>
  );
}
