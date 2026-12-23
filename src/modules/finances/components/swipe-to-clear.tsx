"use client";

import { Check } from "lucide-react";
import { type PointerEvent, type ReactNode, useRef } from "react";

const TRIGGER = 76;
const MAX = 128;

type Props = {
  /** false = a plain row (already cleared, computed…). */
  enabled: boolean;
  onClear: () => void;
  children: ReactNode;
};

/**
 * Swipe a row to the right to clear it (phone gesture; the button on the row does the same
 * everywhere). Vertical scrolling keeps working: the gesture only starts on a horizontal move.
 */
export function SwipeToClear({ enabled, onClear, children }: Props) {
  const row = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ id: number; x: number; y: number; active: boolean; dx: number } | null>(null);
  const swiped = useRef(false);

  if (!enabled) return <>{children}</>;

  const move = (dx: number, settle: boolean) => {
    const element = row.current;
    if (!element) return;
    if (settle) element.dataset.settling = "";
    else delete element.dataset.settling;
    element.style.transform = dx === 0 ? "" : `translateX(${dx}px)`;
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") return;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, active: false, dx: 0 };
    swiped.current = false;
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (!current.active) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        gesture.current = null;
        return;
      }
      if (dx < 10 || Math.abs(dx) < Math.abs(dy)) return;
      current.active = true;
      swiped.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    current.dx = Math.max(0, Math.min(dx, MAX));
    move(current.dx, false);
  };

  const finish = (event: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    gesture.current = null;
    if (!current.active) return;
    move(0, true);
    if (!cancelled && current.dx >= TRIGGER) onClear();
  };

  return (
    <div className="cockpit-swipe">
      <span className="absolute inset-y-0 left-0 flex w-24 items-center justify-center gap-1 text-[13px] font-bold text-primary-foreground" aria-hidden>
        <Check className="size-4" strokeWidth={3} />
        Pointer
      </span>
      <div
        ref={row}
        className="cockpit-swipe-row"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => finish(event, false)}
        onPointerCancel={(event) => finish(event, true)}
        onClickCapture={(event) => {
          // The tap that ends a swipe must not open the editor.
          if (!swiped.current) return;
          swiped.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {children}
      </div>
    </div>
  );
}
