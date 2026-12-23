"use client";

import { Plus } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { QuickAddForm } from "@/shared/home/quick-add";
import { todayIso } from "@/shared/lib/today";
import { Sheet } from "@/shared/ui/sheet";
import { addShoppingItem, toggleStaple } from "../actions/shopping";
import type { DishOption, SideOption } from "../view-models";
import { look } from "./look";
import { MealEditor } from "./meal-editor";

// Marker read by kitchen.css: kitchen palette while one of these sheets is open.
const KitchenMarker = () => <span data-kitchen hidden />;

export function HomeMealForm({ dishes, sides }: { dishes: readonly DishOption[]; sides: readonly SideOption[] }) {
  return (
    <QuickAddForm id="repas">
      {(close) => (
        <>
          <KitchenMarker />
          <MealEditor dateIso={todayIso()} slot="DINNER" pickSlot meal={null} dishes={dishes} sideOptions={sides} previousDish={null} onClose={close} />
        </>
      )}
    </QuickAddForm>
  );
}

type ItemProps = { week: string; names: readonly SideOption[]; staples: readonly SideOption[] };

function ItemSheet({ week, names, staples, onClose }: ItemProps & { onClose: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [added, setAdded] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (label: string, action: () => Promise<{ ok: true } | { ok: false; error: string }>) =>
    startTransition(async () => {
      const result = await action();
      setError(result.ok ? null : result.error);
      if (result.ok) setAdded((current) => [...current.filter((item) => item !== label), label]);
      else setName((current) => current || label);
    });

  return (
    <Sheet title="Ajouter aux courses" onClose={onClose} initialFocus={input}>
      <KitchenMarker />
      <div className="grid gap-4">
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const value = name.trim();
            if (!value) return;
            setName("");
            input.current?.focus();
            run(value, () => addShoppingItem(week, value));
          }}
        >
          <label htmlFor="home-item" className="sr-only">
            Article
          </label>
          <input
            id="home-item"
            ref={input}
            value={name}
            onChange={(event) => setName(event.target.value)}
            list="home-item-names"
            placeholder="Sopalin, yaourts…"
            maxLength={80}
            autoComplete="off"
            enterKeyHint="done"
            className={look.field}
          />
          <datalist id="home-item-names">
            {names.map((item) => (
              <option key={item.id} value={item.name} />
            ))}
          </datalist>
          <button type="submit" disabled={!name.trim()} className={`${look.btn} h-11! shrink-0`}>
            <Plus className="size-4" aria-hidden />
            Ajouter
          </button>
        </form>
        {staples.length > 0 ? (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Basiques">
            {staples.map((staple) => (
              <button
                key={staple.id}
                type="button"
                aria-pressed={added.includes(staple.name)}
                disabled={pending || added.includes(staple.name)}
                onClick={() => run(staple.name, () => toggleStaple(week, staple.id, true))}
                className={look.chip}
              >
                {staple.name}
              </button>
            ))}
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="text-[15px] text-destructive">
            {error}
          </p>
        ) : (
          <p role="status" className="text-[15px] text-muted-foreground">
            {added.length > 0 ? `Ajouté : ${added.join(", ")} ✓` : "Pour la liste de cette semaine."}
          </p>
        )}
      </div>
    </Sheet>
  );
}

export function HomeItemForm(props: ItemProps) {
  return <QuickAddForm id="article">{(close) => <ItemSheet {...props} onClose={close} />}</QuickAddForm>;
}
