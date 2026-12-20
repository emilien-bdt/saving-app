"use client";

import { GripVertical, Sun, Trash2 } from "lucide-react";
import {
  type PointerEvent as ReactPointerEvent,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import { ios } from "@/shared/ui/ios";
import { deleteTask, moveTaskInView, updateTask } from "../actions/tasks";
import type { TodoView } from "../domain/view-route";
import type { TaskItem } from "../view-models";
import { type RowContext, TaskRow } from "./task-row";

type Props = {
  view: TodoView;
  tasks: TaskItem[];
  ctx: RowContext;
  /** Manual order: rows get a drag handle. */
  enabled: boolean;
  selectedId: string | null;
  onOpen: (task: TaskItem) => void;
};

const REVEAL = 88;
const SWIPE_DONE = 90;

/**
 * Swipe a row (phone and trackpad alike): right = add to / remove from Ma journée, left = reveal "Supprimer".
 * Its own pointer handling, so vertical scrolling stays native (touch-action: pan-y).
 */
function SwipeRow({
  task,
  ctx,
  children,
}: {
  task: TaskItem;
  ctx: RowContext;
  children: React.ReactNode;
}) {
  const [dx, setDx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [hidden, setHidden] = useState(false);
  const start = useRef<{
    x: number;
    y: number;
    base: number;
    horizontal: boolean | null;
  } | null>(null);
  const [, startTransition] = useTransition();
  const inMyDay = task.myDayIso === ctx.today;

  const onPointerDown = (event: ReactPointerEvent) => {
    if (
      event.pointerType === "mouse" ||
      (event.target as HTMLElement).closest("[data-drag-handle]")
    )
      return;
    start.current = {
      x: event.clientX,
      y: event.clientY,
      base: revealed ? -REVEAL : 0,
      horizontal: null,
    };
  };
  const onPointerMove = (event: ReactPointerEvent) => {
    const s = start.current;
    if (!s) return;
    const moveX = event.clientX - s.x;
    const moveY = event.clientY - s.y;
    if (s.horizontal === null && Math.abs(moveX) + Math.abs(moveY) > 8)
      s.horizontal = Math.abs(moveX) > Math.abs(moveY) * 1.2;
    if (!s.horizontal) return;
    setDx(Math.max(-REVEAL * 1.6, Math.min(SWIPE_DONE * 1.4, s.base + moveX)));
  };
  const onPointerEnd = () => {
    const s = start.current;
    start.current = null;
    if (!s?.horizontal) return;
    if (dx >= SWIPE_DONE && task.completedAtIso === null) {
      startTransition(
        async () => void (await updateTask(task.id, { myDay: !inMyDay })),
      );
      setRevealed(false);
    } else setRevealed(dx <= -REVEAL / 2);
    setDx(0);
  };
  const offset = dx !== 0 ? dx : revealed ? -REVEAL : 0;

  if (hidden) return null;
  return (
    <div className="relative overflow-hidden">
      {offset > 0 ? (
        <div className="absolute inset-y-0 left-0 flex items-center bg-primary pl-5 text-primary-foreground" style={{ width: offset }} aria-hidden>
          <Sun className="size-5 shrink-0" />
          <span className="ml-2 text-[13px] font-semibold whitespace-nowrap">{inMyDay ? "Retirer" : "Ma journée"}</span>
        </div>
      ) : null}
      {offset < 0 ? (
        <button
          type="button"
          onClick={() => {
            setHidden(true);
            startTransition(async () => void (await deleteTask(task.id)));
          }}
          className="absolute inset-y-0 right-0 flex w-[88px] flex-col items-center justify-center gap-0.5 bg-destructive text-[12px] font-semibold text-white"
        >
          <Trash2 className="size-5" aria-hidden />
          Supprimer
        </button>
      ) : null}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={(event) => {
          if (revealed) {
            event.stopPropagation();
            event.preventDefault();
            setRevealed(false);
          }
        }}
        className={`relative touch-pan-y bg-card ${dx === 0 ? "transition-transform duration-200" : ""}`}
        style={{ transform: `translateX(${offset}px)` }}
      >
        {children}
      </div>
    </div>
  );
}

/** Open tasks of a group; drag by the handle to reorder (manual order), swipe for quick actions. */
export function SortableTasks({
  view,
  tasks,
  ctx,
  enabled,
  selectedId,
  onOpen,
}: Props) {
  const [ordered, setOrdered] = useOptimistic(tasks);
  const [, startTransition] = useTransition();
  const listRef = useRef<HTMLUListElement>(null);
  const [drag, setDrag] = useState<{
    id: string;
    from: number;
    to: number;
    dy: number;
    height: number;
  } | null>(null);
  const dragStart = useRef<{ y: number; rects: DOMRect[] } | null>(null);

  const onHandleDown = (
    event: ReactPointerEvent,
    index: number,
    id: string,
  ) => {
    const rows = Array.from(listRef.current?.children ?? []) as HTMLElement[];
    const rects = rows.map((row) => row.getBoundingClientRect());
    const rect = rects[index];
    if (!rect) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = { y: event.clientY, rects };
    setDrag({ id, from: index, to: index, dy: 0, height: rect.height });
    navigator.vibrate?.(8);
  };
  const onHandleMove = (event: ReactPointerEvent) => {
    const s = dragStart.current;
    if (!s || !drag) return;
    const dy = event.clientY - s.y;
    const fromRect = s.rects[drag.from];
    if (!fromRect) return;
    const center = fromRect.top + fromRect.height / 2 + dy;
    let to = s.rects.findIndex((rect) => center < rect.top + rect.height / 2);
    if (to === -1) to = s.rects.length - 1;
    else if (to > drag.from) to -= 1;
    setDrag({ ...drag, dy, to });
  };
  const onHandleUp = () => {
    const current = drag;
    dragStart.current = null;
    setDrag(null);
    if (!current || current.to === current.from) return;
    const ids = ordered.map((task) => task.id);
    startTransition(async () => {
      const next = [...ordered];
      const [moved] = next.splice(current.from, 1);
      if (moved) next.splice(current.to, 0, moved);
      setOrdered(next);
      await moveTaskInView(view, ids, current.id, current.to);
    });
  };

  const shiftOf = (index: number) => {
    if (!drag || index === drag.from) return 0;
    if (drag.from < drag.to && index > drag.from && index <= drag.to)
      return -drag.height;
    if (drag.from > drag.to && index < drag.from && index >= drag.to)
      return drag.height;
    return 0;
  };

  return (
    <ul ref={listRef} className={`${ios.group} postit-stack ${drag ? "select-none" : ""}`}>
      {ordered.map((task, index) => {
        const dragging = drag?.id === task.id;
        return (
          <li
            key={task.id}
            className={`relative list-none ${dragging ? "z-10 shadow-lg" : "transition-transform duration-150"}`}
            style={{
              transform: `translateY(${dragging ? drag.dy : shiftOf(index)}px)`,
            }}
          >
            <SwipeRow task={task} ctx={ctx}>
              <ul>
                <TaskRow
                  task={task}
                  ctx={ctx}
                  selected={selectedId === task.id}
                  onOpen={onOpen}
                  handle={
                    enabled ? (
                      <span
                        data-drag-handle
                        role="button"
                        tabIndex={-1}
                        aria-label={`Déplacer « ${task.title} »`}
                        onPointerDown={(event) =>
                          onHandleDown(event, index, task.id)
                        }
                        onPointerMove={onHandleMove}
                        onPointerUp={onHandleUp}
                        onPointerCancel={onHandleUp}
                        className="-mr-2 inline-flex h-11 w-7 shrink-0 cursor-grab touch-none items-center justify-center text-muted-foreground/50 active:cursor-grabbing"
                      >
                        <GripVertical className="size-4" aria-hidden />
                      </span>
                    ) : null
                  }
                />
              </ul>
            </SwipeRow>
          </li>
        );
      })}
    </ul>
  );
}
