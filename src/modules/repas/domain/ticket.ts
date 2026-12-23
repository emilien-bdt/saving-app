import type { ShoppingLine } from "./shopping";

/**
 * Lines of the receipt on the Accueil: what is left to buy, plus the lines ticked since the page was
 * opened (kept in place, so that a mistake is undone in one tap). `rank` counts only what is left to
 * buy: the receipt shows more or fewer lines depending on the screen.
 */
export function ticketLines<T extends Pick<ShoppingLine, "ingredientId" | "checked">>(
  lines: readonly T[],
  justTicked: ReadonlySet<string>,
  limit: number,
): { line: T; rank: number }[] {
  const result: { line: T; rank: number }[] = [];
  let rank = 0;
  for (const line of lines) {
    if (line.checked) {
      if (justTicked.has(line.ingredientId)) result.push({ line, rank });
      continue;
    }
    if (rank < limit) result.push({ line, rank });
    rank += 1;
  }
  return result;
}
