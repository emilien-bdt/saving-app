"use client";

import { Clock, X } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ingredientsOfStep, stepTimerSeconds } from "../domain/recipes";
import { look } from "./look";

type Props = { title: string; steps: readonly string[]; ingredients: readonly { name: string; amount: string }[]; onClose: () => void };
type Timer = { step: number; endAt: number };

const clock = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${hours > 0 ? `${hours}:${pad(Math.floor((seconds % 3600) / 60))}` : Math.floor(seconds / 60)}:${pad(seconds % 60)}`;
};

/** Keeps the screen on while mounted; true once the browser agreed. */
function useScreenAwake(): boolean {
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let stopped = false;
    const request = async () => {
      if (!("wakeLock" in navigator) || document.visibilityState !== "visible") return;
      try {
        const granted = await navigator.wakeLock.request("screen");
        if (stopped) return void granted.release();
        lock = granted;
        setAwake(true);
      } catch {
        setAwake(false);
      }
    };
    void request();
    // The system drops the lock when the app goes to the background.
    document.addEventListener("visibilitychange", request);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
    };
  }, []);
  return awake;
}

/** Full screen, one step at a time, large text, a timer when the step gives a duration. */
export function CookingMode({ title, steps, ingredients, onClose }: Props) {
  const [index, setIndex] = useState(0);
  const [timer, setTimer] = useState<Timer | null>(null);
  const [now, setNow] = useState(0);
  const audio = useRef<AudioContext | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const awake = useScreenAwake();

  const step = steps[index] ?? "";
  const duration = stepTimerSeconds(step);
  const used = ingredientsOfStep(step, ingredients);
  const left = timer ? Math.max(0, Math.ceil((timer.endAt - now) / 1000)) : null;
  const ringing = left === 0;
  const last = index === steps.length - 1;

  const go = (to: number) => {
    if (to < 0 || to >= steps.length) return;
    setIndex(to);
    dialog.current?.querySelector("[data-scroll]")?.scrollTo({ top: 0 });
  };
  const startTimer = (seconds: number) => {
    // Sound must be unlocked by a tap on iPhone: prepared here, used when the time is up.
    audio.current ??= typeof AudioContext === "undefined" ? null : new AudioContext();
    void audio.current?.resume();
    setNow(Date.now());
    setTimer({ step: index, endAt: Date.now() + seconds * 1000 });
  };
  const ring = useEffectEvent(() => {
    navigator.vibrate?.([300, 150, 300]);
    const context = audio.current;
    if (!context) return;
    for (const at of [0, 0.3, 0.6]) {
      const beep = context.createOscillator();
      const volume = context.createGain();
      beep.frequency.value = 880;
      volume.gain.value = 0.25;
      beep.connect(volume).connect(context.destination);
      beep.start(context.currentTime + at);
      beep.stop(context.currentTime + at + 0.18);
    }
  });

  useEffect(() => {
    if (!timer || ringing) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [timer, ringing]);

  useEffect(() => {
    if (!ringing) return;
    ring();
    const id = window.setInterval(ring, 2500);
    return () => window.clearInterval(id);
  }, [ringing]);

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape") onClose();
    if (event.key === "ArrowRight") go(index + 1);
    if (event.key === "ArrowLeft") go(index - 1);
    if (event.key === "Tab") {
      // Keep the focus inside the full-screen view.
      const buttons = [...(dialog.current?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? [])];
      const edge = event.shiftKey ? buttons[0] : buttons.at(-1);
      if (document.activeElement === edge || !dialog.current?.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
      }
    }
  });
  useEffect(() => {
    const previousFocus = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.focus();
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listener);
    return () => {
      window.removeEventListener("keydown", listener);
      document.body.style.overflow = overflow;
      void audio.current?.close();
      audio.current = null;
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, []);

  const timerRow = (where: string) =>
    timer && left !== null ? (
      <div role={ringing ? "alert" : "timer"} className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-2.5 ${ringing ? "border-warning bg-warning/15" : "border-primary"}`}>
        <Clock className="size-5 shrink-0" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-2xl font-bold tabular-nums">{ringing ? "C'est prêt !" : clock(left)}</span>
          {where ? <span className="block text-[13px] text-muted-foreground">{where}</span> : null}
        </span>
        <button type="button" onClick={() => setTimer(null)} className={`${look.btn} ${ringing ? "" : look.btnPlain}`}>
          {ringing ? "OK" : "Arrêter"}
        </button>
      </div>
    ) : null;

  return createPortal(
    <div ref={dialog} role="dialog" aria-modal="true" aria-label={`Cuisiner : ${title}`} tabIndex={-1} className="fixed inset-0 z-50 flex flex-col bg-background text-foreground outline-none">
      <header className="mx-auto w-full max-w-3xl px-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onClose} aria-label="Quitter le mode cuisine" className={look.iconBtn}>
            <X className="size-5" aria-hidden />
          </button>
          <p className="min-w-0 flex-1 truncate text-center text-[15px] text-muted-foreground">{title}</p>
          <span className="w-9" />
        </div>
        <div className="mt-4 flex gap-1.5" aria-hidden>
          {steps.map((_, other) => (
            <span key={other} className={`h-1.5 flex-1 rounded-full ${other <= index ? "bg-primary" : "bg-muted"}`} />
          ))}
        </div>
      </header>

      <div data-scroll className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto grid w-full max-w-3xl gap-5 px-4 py-5">
          {timer && timer.step !== index ? timerRow(`Étape ${timer.step + 1}`) : null}
          <div aria-live="polite" className="grid gap-2">
            <p className="text-[15px] text-muted-foreground">
              Étape {index + 1} sur {steps.length}
            </p>
            <p className="text-[27px] leading-snug font-medium [overflow-wrap:anywhere] whitespace-pre-line sm:text-4xl sm:leading-snug">{step}</p>
          </div>
          {timer?.step === index ? timerRow("") : null}
          {duration !== null && timer === null ? (
            <div className="flex items-center gap-3 rounded-2xl bg-card px-4 py-2.5">
              <Clock className="size-5 shrink-0" aria-hidden />
              <span className="flex-1 text-2xl font-bold tabular-nums">{clock(duration)}</span>
              <button type="button" onClick={() => startTimer(duration)} className={look.btn}>
                Lancer
              </button>
            </div>
          ) : null}
          {used.length > 0 ? (
            <section className="grid gap-2">
              <h2>Pour cette étape</h2>
              <ul className="divide-y divide-border rounded-2xl bg-card px-3.5">
                {used.map((item) => (
                  <li key={item.name} className="flex min-h-11 items-center justify-between gap-4 text-[17px]">
                    <span>{item.name}</span>
                    <span className="shrink-0 font-semibold">{item.amount}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {awake ? <p className="text-center text-[13px] text-muted-foreground">L&apos;écran reste allumé pendant que tu cuisines.</p> : null}
        </div>
      </div>

      <footer className="border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-3xl gap-2">
          <button type="button" disabled={index === 0} onClick={() => go(index - 1)} className={`${look.btn} ${look.btnPlain} h-14! flex-1`}>
            Précédente
          </button>
          <button type="button" onClick={() => (last ? onClose() : go(index + 1))} className={`${look.btn} h-14! flex-1`}>
            {last ? "Terminer" : "Suivante"}
          </button>
        </div>
      </footer>
    </div>,
    document.body,
  );
}
