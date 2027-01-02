"use client";

import { ArrowDown, ArrowUp, Camera, LoaderCircle, Plus, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ClipboardEvent, type KeyboardEvent, useEffect, useRef, useState, useTransition } from "react";
import { resizeImage } from "@/shared/lib/resize-image";
import { Sheet } from "@/shared/ui/sheet";
import { removeRecipePhoto, saveRecipe, uploadRecipePhoto } from "../actions/recipes";
import { type Diet, type Difficulty, DIETS, DIFFICULTIES, formatRecipeAmount, parseRecipeIngredient, RECIPE_TYPES, recipeIngredientText, type RecipeType } from "../domain/recipes";
import type { RecipeDetail } from "../view-models";
import { DishPhoto } from "./dish-photo";
import { look } from "./look";

type Line = { uid: number; text: string };
type Form = {
  title: string;
  type: RecipeType;
  difficulty: Difficulty;
  servings: string;
  prep: string;
  cook: string;
  diets: Diet[];
  ingredients: string[];
  steps: string[];
  shared: boolean;
};

const EMPTY: Form = { title: "", type: "MAIN", difficulty: "EASY", servings: "4", prep: "", cook: "", diets: [], ingredients: [], steps: [], shared: false };

const fromRecipe = (recipe: RecipeDetail): Form => ({
  title: recipe.title,
  type: recipe.type,
  difficulty: recipe.difficulty,
  servings: String(recipe.servings),
  prep: recipe.prepMinutes === null ? "" : String(recipe.prepMinutes),
  cook: recipe.cookMinutes === null ? "" : String(recipe.cookMinutes),
  diets: recipe.diets,
  ingredients: recipe.ingredients.map(recipeIngredientText),
  steps: recipe.steps,
  shared: recipe.shared,
});

/* A recipe is long to type and a sheet closes with one swipe: what is typed is kept on the device until it is saved. */
const draftKey = (recipeId: string | null) => `save_recette_${recipeId ?? "nouvelle"}`;
function readDraft(recipeId: string | null): Form | null {
  try {
    const raw = window.localStorage.getItem(draftKey(recipeId));
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Form>) } : null;
  } catch {
    return null;
  }
}
function writeDraft(recipeId: string | null, form: Form | null): void {
  try {
    if (form) window.localStorage.setItem(draftKey(recipeId), JSON.stringify(form));
    else window.localStorage.removeItem(draftKey(recipeId));
  } catch {
    // Private browsing: no draft.
  }
}

let nextUid = 1;
const line = (text = ""): Line => ({ uid: nextUid++, text });
/** One empty line is always there to type in. */
const toLines = (texts: readonly string[]): Line[] => (texts.length > 0 ? texts.map(line) : [line()]);
const filled = (lines: readonly Line[]) => lines.map((item) => item.text).filter((text) => text.trim() !== "");
const toNumber = (text: string) => (text.trim() === "" ? null : Number(text));

/** Create (recipe = null) or edit a recipe. */
export function RecipeEditor({ recipe, onClose }: { recipe: RecipeDetail | null; onClose: () => void }) {
  const router = useRouter();
  const recipeId = recipe?.id ?? null;
  const [initial] = useState(() => (recipe ? fromRecipe(recipe) : EMPTY));
  const [draft] = useState(() => readDraft(recipeId));
  const [restored, setRestored] = useState(draft !== null);
  const [form, setForm] = useState<Form>(draft ?? initial);
  const [ingredients, setIngredients] = useState(() => toLines((draft ?? initial).ingredients));
  const [steps, setSteps] = useState(() => toLines((draft ?? initial).steps));
  const [photo, setPhoto] = useState<{ url: string | null; blob: Blob | null }>({ url: recipe?.photoUrl ?? null, blob: null });
  /** Set once saved: a retry (photo refused…) updates the recipe instead of creating a second one. */
  const savedId = useRef(recipeId);
  const done = useRef(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const set = (changes: Partial<Form>) => setForm((current) => ({ ...current, ...changes }));

  const current: Form = { ...form, ingredients: filled(ingredients), steps: filled(steps) };
  const serialized = JSON.stringify(current);
  const changed = serialized !== JSON.stringify(initial);
  useEffect(() => {
    if (!done.current) writeDraft(recipeId, changed ? (JSON.parse(serialized) as Form) : null);
  }, [recipeId, changed, serialized]);

  const discardDraft = () => {
    setForm(initial);
    setIngredients(toLines(initial.ingredients));
    setSteps(toLines(initial.steps));
    setRestored(false);
  };

  const pickPhoto = async (file: File) => {
    setError(null);
    try {
      const blob = await resizeImage(file);
      setPhoto({ url: URL.createObjectURL(blob), blob });
    } catch {
      setError("Impossible de lire cette photo");
    }
  };

  const submit = () =>
    startTransition(async () => {
      setError(null);
      try {
        const has = (diet: Diet) => current.diets.includes(diet);
        const result = await saveRecipe(savedId.current, {
          title: current.title,
          type: current.type,
          difficulty: current.difficulty,
          servings: Number(current.servings),
          prepMinutes: toNumber(current.prep),
          cookMinutes: toNumber(current.cook),
          vegetarian: has("vegetarian"),
          glutenFree: has("glutenFree"),
          lactoseFree: has("lactoseFree"),
          ingredients: current.ingredients,
          steps: current.steps,
          shared: current.shared,
        });
        if (!result.ok) return setError(result.error);
        savedId.current = result.id;
        if (photo.blob) {
          const formData = new FormData();
          formData.set("photo", new File([photo.blob], "photo.jpg", { type: "image/jpeg" }));
          const sent = await uploadRecipePhoto(result.id, formData);
          if (!sent.ok) return setError(`Recette enregistrée, mais pas la photo : ${sent.error}`);
        } else if (recipe?.photoUrl && photo.url === null) {
          await removeRecipePhoto(result.id);
        }
        done.current = true;
        writeDraft(recipeId, null);
        if (recipeId === null) router.push(`/repas/recettes/${result.id}`);
        onClose();
      } catch {
        setError("Pas de connexion : ta recette est gardée sur cet appareil, réessaie");
      }
    });

  const chips = <T extends string>(items: readonly { id: T; label: string }[], isOn: (id: T) => boolean, onPick: (id: T) => void) =>
    items.map((item) => (
      <button key={item.id} type="button" aria-pressed={isOn(item.id)} onClick={() => onPick(item.id)} className={look.chip}>
        {item.label}
      </button>
    ));
  const number = (id: "servings" | "prep" | "cook", label: string, unit: string) => (
    <label className="grid gap-1">
      <span className="truncate px-1 text-[13px] font-medium text-muted-foreground">{label}</span>
      <span className="relative block">
        <input
          value={form[id]}
          onChange={(event) => set({ [id]: event.target.value.replace(/\D/g, "").slice(0, 4) })}
          inputMode="numeric"
          className={`${look.field} pr-12!`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[13px] text-muted-foreground">{unit}</span>
      </span>
    </label>
  );

  return (
    <Sheet title={recipe ? "Modifier la recette" : "Nouvelle recette"} onClose={onClose} initialFocus={recipe ? undefined : titleInput} wide>
      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {restored ? (
          <p className="flex items-center justify-between gap-3 rounded-xl bg-muted px-3.5 py-2 text-[15px]">
            Brouillon repris
            <button type="button" onClick={discardDraft} className="h-8 shrink-0 font-medium text-primary active:opacity-60">
              {recipe ? "Revenir à la recette" : "Repartir de zéro"}
            </button>
          </p>
        ) : null}

        <div className="grid gap-1">
          <label htmlFor="recipe-title" className="px-1 text-[13px] font-medium text-muted-foreground">
            Nom
          </label>
          <input id="recipe-title" ref={titleInput} value={form.title} onChange={(event) => set({ title: event.target.value })} maxLength={120} placeholder="Tarte aux poireaux" autoComplete="off" className={look.field} />
        </div>

        {photo.url ? (
          <div className="relative overflow-hidden rounded-xl">
            <DishPhoto src={photo.url} alt="Photo de la recette" className="aspect-[16/9] w-full" />
            <div className="absolute top-2 right-2 flex gap-2">
              <button type="button" onClick={() => photoInput.current?.click()} aria-label="Changer la photo" className="kitchen-on-photo">
                <Camera className="size-[18px]" aria-hidden />
              </button>
              <button type="button" onClick={() => setPhoto({ url: null, blob: null })} aria-label="Retirer la photo" className="kitchen-on-photo text-destructive!">
                <Trash2 className="size-[18px]" aria-hidden />
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => photoInput.current?.click()} className={`${look.empty} flex h-20 items-center justify-center gap-2 text-[17px] font-medium text-foreground! active:opacity-60`}>
            <Camera className="size-5" aria-hidden />
            Ajouter une photo
          </button>
        )}
        <input
          ref={photoInput}
          type="file"
          accept="image/*"
          tabIndex={-1}
          aria-label="Photo de la recette"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void pickPhoto(file);
          }}
        />

        <div className="flex flex-wrap gap-2" role="group" aria-label="Type">
          {chips(RECIPE_TYPES, (id) => form.type === id, (type) => set({ type }))}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {number("servings", "Pour", "pers.")}
          {number("prep", "Préparation", "min")}
          {number("cook", "Cuisson", "min")}
        </div>

        <section className="grid gap-2" aria-labelledby="recipe-ingredients">
          <h3 id="recipe-ingredients">Ingrédients</h3>
          <p className="text-[13px] text-muted-foreground">Un par ligne, avec sa quantité. Tu peux coller toute une liste.</p>
          <LineList lines={ingredients} setLines={setIngredients} kind="ingredient" />
        </section>

        <section className="grid gap-2" aria-labelledby="recipe-steps">
          <h3 id="recipe-steps">Étapes</h3>
          <LineList lines={steps} setLines={setSteps} kind="step" />
        </section>

        <section className="grid gap-2">
          <h3>Difficulté et régime</h3>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Difficulté">
            {chips(DIFFICULTIES, (id) => form.difficulty === id, (difficulty) => set({ difficulty }))}
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Régime">
            {chips(DIETS, (id) => form.diets.includes(id), (id) => set({ diets: form.diets.includes(id) ? form.diets.filter((diet) => diet !== id) : [...form.diets, id] }))}
          </div>
        </section>

        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block text-[17px] font-medium">Partager avec tout le monde</span>
            <span className="block text-[13px] text-muted-foreground">
              {form.shared ? "Tous les membres de Save peuvent la voir, avec ton prénom." : "Pour l'instant, seul ton foyer peut la voir."}
            </span>
          </span>
          <input type="checkbox" role="switch" checked={form.shared} onChange={(event) => set({ shared: event.target.checked })} className="ios-switch" />
        </label>

        <div className="kitchen-sheet-bar grid gap-2">
          {error ? (
            <p role="alert" className="text-[15px] text-destructive">
              {error}
            </p>
          ) : null}
          <button type="submit" disabled={pending} className={`${look.btn} h-12! w-full`}>
            {pending ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : null}
            {pending ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </form>
    </Sheet>
  );
}

type LineListProps = { lines: readonly Line[]; setLines: (update: (current: Line[]) => Line[]) => void; kind: "ingredient" | "step" };

/** Ingredients or steps: one field per line, Enter for the next one, a pasted list is split. */
function LineList({ lines, setLines, kind }: LineListProps) {
  const isStep = kind === "step";
  const list = useRef<HTMLOListElement>(null);
  /** Wrapped in an object: asking twice for the same line focuses it twice. */
  const [focused, setFocused] = useState<{ uid: number } | null>(null);
  const focus = (item: Line | undefined) => setFocused(item ? { uid: item.uid } : null);

  useEffect(() => {
    if (!focused) return;
    list.current?.querySelector<HTMLElement>(`[data-uid="${focused.uid}"]`)?.focus();
  }, [focused]);

  const change = (uid: number, text: string) => setLines((current) => current.map((item) => (item.uid === uid ? { ...item, text } : item)));
  const insertAfter = (index: number, texts: readonly string[] = [""]) => {
    const added = texts.map(line);
    setLines((current) => [...current.slice(0, index + 1), ...added, ...current.slice(index + 1)]);
    focus(added.at(-1));
  };
  const remove = (index: number) => setLines((current) => (current.length === 1 ? [line()] : current.filter((_, other) => other !== index)));
  const move = (index: number, by: -1 | 1) =>
    setLines((current) => {
      const next = [...current];
      const [item] = next.splice(index, 1);
      if (item) next.splice(index + by, 0, item);
      return next;
    });

  const onKeyDown = (event: KeyboardEvent, index: number, text: string) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (text.trim()) insertAfter(index);
    } else if (event.key === "Backspace" && text === "" && index > 0) {
      event.preventDefault();
      focus(lines[index - 1]);
      remove(index);
    }
  };
  const onPaste = (event: ClipboardEvent, index: number, text: string) => {
    const pasted = event.clipboardData
      .getData("text")
      .split(/\r?\n/)
      .map((row) => row.replace(isStep ? /^\s*(?:étape\s*)?\d+\s*[.):-]\s*/i : /^\s*[-•*·]\s*/, "").trim())
      .filter(Boolean);
    if (pasted.length < 2) return;
    event.preventDefault();
    if (text.trim()) return insertAfter(index, pasted);
    const added = pasted.map(line);
    setLines((current) => [...current.slice(0, index), ...added, ...current.slice(index + 1)]);
    focus(added.at(-1));
  };

  return (
    <>
      <ol ref={list} className="grid gap-2">
        {lines.map((item, index) => {
          const common = {
            "data-uid": item.uid,
            value: item.text,
            onKeyDown: (event: KeyboardEvent) => onKeyDown(event, index, item.text),
            onPaste: (event: ClipboardEvent) => onPaste(event, index, item.text),
            enterKeyHint: "next" as const,
            "aria-label": isStep ? `Étape ${index + 1}` : `Ingrédient ${index + 1}`,
          };
          const parsed = isStep ? null : parseRecipeIngredient(item.text);
          const amount = parsed ? formatRecipeAmount(parsed.amount, parsed.unit) : "";
          const removeButton = (
            <button type="button" onClick={() => remove(index)} aria-label={`Retirer ${common["aria-label"].toLowerCase()}`} className={`${look.iconBtn} ${look.iconBtnSm}`}>
              <X className="size-4" aria-hidden />
            </button>
          );
          return isStep ? (
            <li key={item.uid} className="grid gap-1">
              <div className="flex items-center gap-2">
                <span className="kitchen-hand flex-1 px-1">{index + 1}</span>
                <button type="button" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Monter l'étape ${index + 1}`} className={`${look.iconBtn} ${look.iconBtnSm}`}>
                  <ArrowUp className="size-4" aria-hidden />
                </button>
                <button type="button" disabled={index === lines.length - 1} onClick={() => move(index, 1)} aria-label={`Descendre l'étape ${index + 1}`} className={`${look.iconBtn} ${look.iconBtnSm}`}>
                  <ArrowDown className="size-4" aria-hidden />
                </button>
                {removeButton}
              </div>
              <textarea
                {...common}
                rows={2}
                maxLength={2000}
                onChange={(event) => change(item.uid, event.target.value)}
                placeholder={index === 0 ? "Émincer les poireaux, les faire fondre 15 min" : "Étape suivante"}
                className={`${look.field} h-auto! min-h-[4.5rem] py-2.5 [field-sizing:content]`}
              />
            </li>
          ) : (
            <li key={item.uid} className="flex items-center gap-2">
              <span className="relative block min-w-0 flex-1">
                <input
                  {...common}
                  maxLength={200}
                  onChange={(event) => change(item.uid, event.target.value)}
                  placeholder={index === 0 ? "200 g de comté râpé" : "Ingrédient suivant"}
                  autoComplete="off"
                  className={`${look.field} ${amount ? "pr-28!" : ""}`}
                />
                {amount ? <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[13px] font-semibold text-positive">{amount}</span> : null}
              </span>
              {removeButton}
            </li>
          );
        })}
      </ol>
      <button type="button" onClick={() => insertAfter(lines.length - 1)} className={`${look.btn} ${look.btnPlain} justify-self-start`}>
        <Plus className="size-4" aria-hidden />
        {isStep ? "Ajouter une étape" : "Ajouter un ingrédient"}
      </button>
    </>
  );
}
