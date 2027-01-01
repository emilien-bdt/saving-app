"use client";

import { saveCategory } from "../actions/categories";
import { saveProject } from "../actions/projects";
import { PRESET_COLORS } from "../domain/icons";
import type { CategoryKind } from "../domain/types";
import type { CategoryOption, ProjectOption } from "../view-models";
import { CategoryIcon } from "./category-icon";
import { QuickCreate } from "./quick-create";

const nextColor = (count: number) => PRESET_COLORS[count % PRESET_COLORS.length] ?? PRESET_COLORS[0];

const chipClass =
  "inline-flex h-9 max-w-full items-center gap-1.5 rounded-full bg-muted px-3.5 text-[15px] text-foreground active:opacity-70 aria-pressed:font-semibold aria-pressed:text-white";

/** Categories offered for an entry, the most used first (the one already chosen is always there). */
export function categoryChoices(categories: readonly CategoryOption[], kind: string, chosenId: string | null): CategoryOption[] {
  return categories
    .filter((category) => category.kind === kind && (category.selectable || category.id === chosenId))
    .sort((a, b) => b.usageCount - a.usageCount || a.name.localeCompare(b.name, "fr"));
}

type CategoryProps = {
  categories: readonly CategoryOption[];
  kind: CategoryKind;
  value: string | null;
  onChange: (id: string) => void;
  onTyping?: (typing: boolean) => void;
};

export function CategoryChips({ categories, kind, value, onChange, onTyping }: CategoryProps) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Catégorie">
      {categoryChoices(categories, kind, value).map((category) => (
        <button
          key={category.id}
          type="button"
          aria-pressed={value === category.id}
          onClick={() => onChange(category.id)}
          className={chipClass}
          style={value === category.id ? { backgroundColor: category.color } : undefined}
        >
          <CategoryIcon icon={category.icon} className="size-4 shrink-0" />
          {/* « Courses, alimentation, repas travail » → « Courses »: the chips must fit a phone. */}
          <span className="truncate" title={category.name}>
            {category.name.split(",")[0]}
          </span>
        </button>
      ))}
      <QuickCreate
        label="Nouvelle"
        placeholder="Nom de la catégorie"
        create={(name) => saveCategory(null, { name, kind, parentId: null, color: nextColor(categories.length), icon: "shapes" })}
        onCreated={onChange}
        onTyping={onTyping}
      />
    </div>
  );
}

type ProjectProps = {
  projects: readonly ProjectOption[];
  value: string | null;
  onChange: (id: string | null) => void;
  onTyping?: (typing: boolean) => void;
};

/** Optional occasion: touching the chosen one again takes it off. Finished projects are not offered. */
export function ProjectChips({ projects, value, onChange, onTyping }: ProjectProps) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Projet">
      {projects
        .filter((project) => !project.archived || project.id === value)
        .map((project) => (
          <button
            key={project.id}
            type="button"
            aria-pressed={value === project.id}
            onClick={() => onChange(value === project.id ? null : project.id)}
            className={chipClass}
            style={value === project.id ? { backgroundColor: project.color } : undefined}
          >
            <CategoryIcon icon={project.icon} className="size-4 shrink-0" />
            <span className="truncate">{project.name}</span>
          </button>
        ))}
      <QuickCreate
        label="Nouveau"
        placeholder="Nom du projet (ex. Noël 2026)"
        create={(name) => saveProject(null, { name, color: nextColor(projects.length + 5), icon: "folder" })}
        onCreated={onChange}
        onTyping={onTyping}
      />
    </div>
  );
}
