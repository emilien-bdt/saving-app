// « Cuisine / pâte à modeler » look of the Repas module (20/12/2026): theme tokens (warm palette
// of kitchen.css) + clay shapes ("kitchen-" classes, same file).
// Modifier classes (btnPlain, danger, locked…) override the base one with "!".

export const look = {
  page: "",
  day: "kitchen-slab min-w-0 rounded-2xl bg-card p-3 text-card-foreground",
  dayTight: "p-2.5!",
  today: "kitchen-today",
  dayTitle: "text-[17px] font-bold",
  meal: "kitchen-blob kitchen-blob-lift p-3",
  /** Phone: the large card of a meal. */
  mealCard: "kitchen-blob relative overflow-hidden p-4",
  mealTight: "p-2.5!",
  mealTitle: "text-[17px] leading-snug font-bold",
  proposed: "kitchen-proposed",
  out: "kitchen-out",
  empty: "kitchen-dent text-muted-foreground",
  over: "kitchen-over",
  dragging: "opacity-40",
  ghost: "kitchen-slab rotate-2 bg-card px-3.5 py-2 text-[15px] font-bold",
  slotLabel: "inline-flex items-center gap-1 text-[13px] font-medium tracking-wide text-muted-foreground uppercase",
  iconBtn:
    "kitchen-pebble relative inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-card text-primary after:absolute after:-inset-1 disabled:opacity-40",
  iconBtnSm: "size-8!",
  danger: "bg-destructive/12! text-destructive!",
  locked: "kitchen-pebble-on bg-primary! text-primary-foreground!",
  btn: "kitchen-btn inline-flex h-10 items-center justify-center gap-2 bg-primary px-4 text-[15px] font-bold text-primary-foreground disabled:pointer-events-none disabled:opacity-40",
  btnPlain: "kitchen-btn-plain bg-card! text-primary!",
  btnGreen: "kitchen-btn-green bg-positive! text-card!",
  btnRed: "kitchen-btn-plain bg-card! text-destructive!",
  btnSm: "h-8! gap-1.5! px-3! text-[13px]!",
  chip: "kitchen-pebble inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-card px-3.5 text-[15px] font-medium disabled:opacity-50 aria-pressed:bg-primary aria-pressed:text-primary-foreground",
  chipSm: "h-7! px-2.5! text-[13px]!",
  field:
    "kitchen-field h-11 w-full rounded-2xl px-3.5 text-[17px] text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/60 aria-invalid:ring-2 aria-invalid:ring-destructive",
  sheet: "",
  tint: "kitchen-tint",
  tintTitle:
    "inline-flex items-center gap-1.5 px-1 text-[13px] font-semibold tracking-wide uppercase text-[oklch(0.5_0.15_var(--hue))] dark:text-[oklch(0.8_0.12_var(--hue))]",
} as const;
