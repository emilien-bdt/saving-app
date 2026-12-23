import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { requireSession } from "@/shared/auth/server";
import { QuickAddProvider } from "@/shared/home/quick-add";
import { todayIso } from "@/shared/lib/today";
import { ios } from "@/shared/ui/ios";
import { appModules } from "../registry";
import { FridgeDoor } from "./fridge-objects";
import { FridgeShell } from "./fridge-shell";
import { ProfileMenu } from "./profile-menu";
import { QuickAddMenu } from "./quick-add-menu";
import { latestVersion, releasesFor, WHATS_NEW_COOKIE } from "./whats-new";
import { WhatsNewBanner } from "./whats-new-seen";

function todayHeading(): string {
  return format(new Date(`${todayIso()}T12:00:00`), "EEEE d MMMM", { locale: fr });
}

/**
 * Home: a fridge door where every module's widgets are held as objects (blackboard, post-its,
 * screen, receipt), plus one « + » for every module's forms.
 * Not a module itself: it only reads the registry.
 */
export async function HomePage() {
  const scope = await requireSession();
  const modules = appModules.filter((module) => !scope.disabledModules.includes(module.id));
  const widgets = modules.flatMap((module) => module.widgets ?? []).sort((a, b) => a.order - b.order);
  const quickAdds = modules.flatMap((module) => module.quickAdds ?? []).sort((a, b) => a.order - b.order);
  const seenVersion = (await cookies()).get(WHATS_NEW_COOKIE)?.value;
  const news = seenVersion === latestVersion ? undefined : releasesFor(scope.disabledModules).find((release) => release.version === latestVersion);

  return (
    <QuickAddProvider>
      <FridgeShell
        title="Sur le frigo"
        eyebrow={todayHeading()}
        wide
        disabledModules={scope.disabledModules}
        actions={
          <>
            {quickAdds.length > 0 ? (
              <QuickAddMenu entries={quickAdds.map(({ id, label, color, icon: Icon }) => ({ id, label, color, icon: <Icon aria-hidden /> }))} />
            ) : null}
            <ProfileMenu name={scope.name} />
          </>
        }
      >
        <main className={`${ios.pageWide} pt-2`}>
          <FridgeDoor widgets={widgets}>
            {news ? <WhatsNewBanner version={news.version} cookie={WHATS_NEW_COOKIE} headline={news.headline} /> : null}
          </FridgeDoor>
        </main>
      </FridgeShell>
      {/* Outside of the door: each form brings its module's own look. */}
      {quickAdds.map(({ id, component: Form }) => (
        <Suspense key={id} fallback={null}>
          <Form />
        </Suspense>
      ))}
    </QuickAddProvider>
  );
}
