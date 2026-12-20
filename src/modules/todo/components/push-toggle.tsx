"use client";

import { Bell, BellOff } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { isSubscribed, subscribeToReminders, unsubscribeFromReminders } from "../actions/push";

type State = "loading" | "unsupported" | "install" | "denied" | "off" | "on";

const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(base64url.length / 4) * 4, "=");
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  return bytes;
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration("/");
  return registration ? registration.pushManager.getSubscription() : null;
}

function initialState(): State {
  if (typeof window === "undefined") return "loading";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return isIos() && !standalone() ? "install" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  return "loading";
}

/** "Notifications des rappels" on this device: subscribe / unsubscribe (Web Push). */
export function PushToggle({ publicKey }: { publicKey: string }) {
  const [state, setState] = useState<State>("loading");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    const first = initialState();
    const check = async (): Promise<State> => {
      if (first !== "loading") return first;
      const subscription = await currentSubscription();
      return subscription && Notification.permission === "granted" && (await isSubscribed(subscription.endpoint)) ? "on" : "off";
    };
    check()
      .then((next) => {
        if (!cancelled) setState(next);
      })
      .catch(() => {
        if (!cancelled) setState("off");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const enable = () => {
    // Asked first, inside the tap (iOS only shows the prompt for a direct user action).
    const permission = Notification.requestPermission();
    startTransition(async () => {
      try {
        if ((await permission) !== "granted") {
          setState(Notification.permission === "denied" ? "denied" : "off");
          return;
        }
        await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        const registration = await navigator.serviceWorker.ready;
        const subscription =
          (await registration.pushManager.getSubscription()) ?? (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) }));
        const json = subscription.toJSON();
        const result = await subscribeToReminders({ endpoint: subscription.endpoint, p256dh: json.keys?.["p256dh"], auth: json.keys?.["auth"] });
        if (!result.ok) throw new Error(result.error);
        setError(null);
        setState("on");
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Activation impossible");
      }
    });
  };

  const disable = () =>
    startTransition(async () => {
      const subscription = await currentSubscription();
      if (subscription) {
        await unsubscribeFromReminders(subscription.endpoint);
        await subscription.unsubscribe();
      }
      setState("off");
    });

  if (state === "loading" || state === "unsupported") return null;
  return (
    <div className="mx-4 mt-6 rounded-2xl bg-card p-4 md:mx-1 md:mt-4 md:bg-muted/60 md:p-3">
      <div className="flex items-start gap-3">
        {state === "on" ? <Bell className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden /> : <BellOff className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />}
        <div className="min-w-0 flex-1 text-[15px] md:text-[13px]">
          <p className="font-semibold">Notifications des rappels</p>
          {state === "install" ? (
            <p className="text-muted-foreground">Sur iPhone, ajoute d&apos;abord Save à l&apos;écran d&apos;accueil (Partager › Sur l&apos;écran d&apos;accueil), puis ouvre-la depuis l&apos;icône.</p>
          ) : state === "denied" ? (
            <p className="text-muted-foreground">Refusées pour cet appareil : autorise-les dans les réglages (Notifications › Save).</p>
          ) : state === "on" ? (
            <p className="text-muted-foreground">Activées sur cet appareil.</p>
          ) : (
            <p className="text-muted-foreground">Reçois une notification à l&apos;heure de tes rappels, même app fermée.</p>
          )}
          {error ? <p className="text-destructive">{error}</p> : null}
        </div>
      </div>
      {state === "off" || state === "on" ? (
        <button
          type="button"
          disabled={pending}
          onClick={state === "on" ? disable : enable}
          className={`mt-3 h-9 w-full rounded-xl text-[15px] font-semibold disabled:opacity-50 ${state === "on" ? "bg-muted text-foreground md:bg-card" : "bg-primary text-primary-foreground"}`}
        >
          {state === "on" ? "Désactiver sur cet appareil" : "Activer sur cet appareil"}
        </button>
      ) : null}
    </div>
  );
}
