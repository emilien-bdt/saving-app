import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * What a widget looks like on the fridge door (Accueil, fridge.css): blackboard, post-its,
 * kitchen timer screen or shopping receipt. "slate" and "notes" are full width on a phone,
 * "screen" and "ticket" half.
 */
export type HomeObject = "slate" | "notes" | "screen" | "ticket";

/**
 * A home dashboard object provided by a module (async Server Component): the home page
 * renders every module's widgets, sorted by `order`, without knowing any module.
 */
export type HomeWidget = {
  id: string;
  title: string;
  href: string;
  object: HomeObject;
  /** Position on the home page, smallest first, across all modules. */
  order: number;
  component: () => Promise<ReactNode>;
};

/** An entry of the « + » of the Accueil: the component mounts the module's own form in a QuickAddForm of the same id. */
export type HomeQuickAdd = {
  id: string;
  label: string;
  icon: LucideIcon;
  order: number;
  /** Colour of the magnet (CSS), dark enough for a white icon. */
  color: string;
  component: () => Promise<ReactNode>;
};

/** Describes an application module (Finances, To do, ...) for the home page and navigation. */
export type AppModule = {
  id: string;
  name: string;
  href: string;
  description: string;
  icon: LucideIcon;
  /** Background class of the app's icon tile (literal, e.g. "bg-app-finances"). */
  tileClass: string;
  widgets?: readonly HomeWidget[];
  quickAdds?: readonly HomeQuickAdd[];
  /** Prepares a new account (default data), called once after it is created. */
  setupUser?: (userId: string) => Promise<void>;
};

/** Serializable app entry for the (client) navigation: the icon is already rendered. */
export type NavApp = { id: string; name: string; href: string; icon: ReactNode };
