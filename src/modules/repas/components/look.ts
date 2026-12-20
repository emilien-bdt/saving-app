// « Ardoise de bistrot » look of the Repas module (20/12/2026): theme tokens (chalkboard palette
// of kitchen.css) + chalk shapes ("kitchen-" classes, same file).
// Modifier classes (btnPlain, danger, locked…) override the base one with "!".

export const look = {
  page: "",
  day: "kitchen-slab min-w-0 rounded-2xl bg-card p-3 text-card-foreground",
  dayTight: "p-2.5!",
  today: "kitchen-today",
  dayTitle: "",
  meal: "kitchen-blob p-3",
  /** Phone: the large card of a meal. */
  mealCard: "kitchen-blob relative overflow-hidden p-4",
  mealTight: "p-2.5!",
  mealTitle: "kitchen-hand",
  mealTitleLarge: "kitchen-hand kitchen-hand-lg",
  proposed: "kitchen-proposed",
  out: "kitchen-out",
  empty: "kitchen-dent text-muted-foreground",
  over: "kitchen-over",
  dragging: "opacity-40",
  ghost: "kitchen-hand rounded-lg border-2 border-primary bg-card px-3.5 py-2 shadow-xl",
  slotLabel: "inline-flex items-center gap-1 text-[13px] font-medium tracking-wide text-muted-foreground uppercase",
  iconBtn:
    "kitchen-pebble relative inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-transparent text-foreground after:absolute after:-inset-1 disabled:opacity-40",
  iconBtnSm: "size-8!",
  danger: "border-destructive/60! text-destructive!",
  locked: "kitchen-pebble-on bg-primary! text-primary-foreground!",
  btn: "kitchen-btn inline-flex h-10 items-center justify-center gap-2 bg-primary px-4 text-[15px] font-semibold text-primary-foreground disabled:pointer-events-none disabled:opacity-40",
  btnPlain: "kitchen-btn-plain bg-transparent! text-foreground!",
  btnGreen: "bg-positive! text-card!",
  btnRed: "kitchen-btn-plain border-destructive/60! bg-transparent! text-destructive!",
  btnSm: "h-8! gap-1.5! px-3! text-[13px]!",
  chip: "kitchen-pebble inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-transparent px-3.5 text-[15px] font-medium disabled:opacity-50 aria-pressed:bg-primary aria-pressed:text-primary-foreground",
  chipSm: "h-7! px-2.5! text-[13px]!",
  field:
    "kitchen-field h-11 w-full rounded-xl px-3.5 text-[17px] text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/60 aria-invalid:ring-2 aria-invalid:ring-destructive",
  sheet: "",
  tint: "kitchen-tint",
  tintTitle:
    "kitchen-tint-title inline-flex items-center gap-1.5 px-1",
} as const;
