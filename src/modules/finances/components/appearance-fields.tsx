import { ICON_LABELS, type IconName, PRESET_COLORS } from "../domain/icons";
import { CategoryIcon } from "./category-icon";

type Props = {
  color: string;
  onColor: (color: string) => void;
  icon: string | null;
  onIcon: (icon: IconName | null) => void;
  icons: readonly IconName[];
  errors: Record<string, string>;
};

/** Colour and icon pickers shared by the account, category and project sheets. */
export function AppearanceFields({ color, onColor, icon, onIcon, icons, errors }: Props) {
  return (
    <>
      <fieldset>
        <legend className="mb-1.5 px-1 text-[13px] font-medium text-muted-foreground">Couleur</legend>
        <div className="flex flex-wrap gap-2">
          {PRESET_COLORS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-label={preset}
              aria-pressed={color === preset}
              onClick={() => onColor(preset)}
              className="size-8 rounded-full ring-offset-2 ring-offset-background aria-pressed:ring-2 aria-pressed:ring-foreground"
              style={{ backgroundColor: preset }}
            />
          ))}
          <input
            type="color"
            aria-label="Autre couleur"
            value={color}
            onChange={(event) => onColor(event.target.value)}
            className="size-8 cursor-pointer rounded-full border bg-transparent"
          />
        </div>
        {errors.color ? <p className="text-sm text-destructive">{errors.color}</p> : null}
      </fieldset>

      <fieldset>
        <legend className="mb-1.5 px-1 text-[13px] font-medium text-muted-foreground">Icône</legend>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-2">
          {icons.map((name) => (
            <button
              key={name}
              type="button"
              aria-label={ICON_LABELS[name]}
              title={ICON_LABELS[name]}
              aria-pressed={icon === name}
              onClick={() => onIcon(icon === name ? null : name)}
              className="inline-flex size-10 items-center justify-center rounded-full bg-muted aria-pressed:text-white"
              style={icon === name ? { backgroundColor: color } : undefined}
            >
              <CategoryIcon icon={name} className="size-4" />
            </button>
          ))}
        </div>
        {errors.icon ? <p className="text-sm text-destructive">{errors.icon}</p> : null}
      </fieldset>
    </>
  );
}
