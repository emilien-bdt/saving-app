import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import type { HomeObject, HomeWidget } from "../types";
import { Magnet } from "./magnet";

/** Columns of the door on a computer; on a phone the objects follow the widgets' order. */
export const DOOR_COLUMNS: readonly { objects: readonly HomeObject[]; className: string }[] = [
  { objects: ["slate", "screen"], className: "lg:flex-[1.2]" },
  { objects: ["notes"], className: "lg:flex-[1.15]" },
  { objects: ["ticket"], className: "lg:flex-[0.85]" },
];

const isHalf = (object: HomeObject) => object === "screen" || object === "ticket";

const FRAMES: Record<Exclude<HomeObject, "notes">, { magnet: string | null; frame: string; tilt: string; title: string }> = {
  slate: { magnet: "#d6452f", frame: "fridge-slate", tilt: "fridge-tilt-l", title: "fridge-hand" },
  screen: { magnet: null, frame: "fridge-screen", tilt: "", title: "font-semibold" },
  ticket: { magnet: "#2f6fb5", frame: "fridge-ticket", tilt: "fridge-tilt-r", title: "fridge-hand" },
};

/** One widget as an object held on the door. Post-its have no frame: the widget draws its own notes. */
function FridgeObject({ widget, alone }: { widget: HomeWidget; alone: boolean }) {
  const { object, title, href, order } = widget;
  const Content = widget.component;
  const titleId = `widget-${widget.id}`;
  const span = isHalf(object) && !alone ? "col-span-1" : "col-span-2";
  const content = (
    <Suspense fallback={<div className="h-24 animate-pulse rounded-lg bg-current/10" />}>
      <Content />
    </Suspense>
  );

  if (object === "notes") {
    return (
      <section aria-labelledby={titleId} className={`${span} min-w-0`} style={{ order }}>
        <h2 id={titleId} className="sr-only">
          {title}
        </h2>
        {content}
      </section>
    );
  }

  const look = FRAMES[object];
  return (
    <section aria-labelledby={titleId} className={`fridge-object ${span} ${look.tilt} self-start lg:self-stretch`} style={{ order }}>
      {look.magnet ? <Magnet color={look.magnet} /> : null}
      <div className={look.frame}>
        {/* The whole object opens its page; what can be tapped inside sits above (z-10). */}
        <Link href={href} className="mb-1.5 flex items-center gap-2 after:absolute after:inset-0 active:opacity-60">
          <h2 id={titleId} className={`min-w-0 flex-1 truncate ${look.title}`}>
            {title}
          </h2>
          <ChevronRight className="size-[18px] shrink-0" aria-hidden />
        </Link>
        {content}
      </div>
    </section>
  );
}

export function FridgeDoor({ widgets, children }: { widgets: readonly HomeWidget[]; children?: ReactNode }) {
  // A half object whose neighbour is missing (module turned off) takes the full width.
  const alone = widgets.filter((widget) => isHalf(widget.object)).length % 2 === 1;
  return (
    <div className="grid grid-cols-2 gap-x-3.5 gap-y-5 lg:flex lg:flex-wrap lg:items-start lg:gap-x-10 lg:gap-y-8">
      {children}
      {DOOR_COLUMNS.map((column) => {
        const inColumn = widgets.filter((widget) => column.objects.includes(widget.object));
        if (inColumn.length === 0) return null;
        return (
          <div key={column.objects.join()} className={`contents min-w-0 lg:flex lg:flex-col lg:gap-9 ${column.className}`}>
            {inColumn.map((widget) => (
              <FridgeObject key={widget.id} widget={widget} alone={alone} />
            ))}
          </div>
        );
      })}
    </div>
  );
}
