import type { WineMove } from "./types";

export type HistoryFilter = "all" | "in" | "out";
export type HistoryMonth = { key: string; moves: WineMove[]; added: number; removed: number };

/** The cellar book, newest first, grouped by month ("2026-11"). */
export function cellarHistory(moves: WineMove[], filter: HistoryFilter = "all"): HistoryMonth[] {
  const kept = moves
    .filter((move) => move.delta !== 0 && (filter === "all" || (filter === "in" ? move.delta > 0 : move.delta < 0)))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const months: HistoryMonth[] = [];
  for (const move of kept) {
    const key = move.date.slice(0, 7);
    let month = months[months.length - 1];
    if (!month || month.key !== key) {
      month = { key, moves: [], added: 0, removed: 0 };
      months.push(month);
    }
    month.moves.push(move);
    if (move.delta > 0) month.added += move.delta;
    else month.removed -= move.delta;
  }
  return months;
}

/** Bottles in and out over a year, for the top of the history. */
export function yearTotals(moves: WineMove[], year: number): { added: number; removed: number } {
  let added = 0;
  let removed = 0;
  for (const move of moves) {
    if (!move.date.startsWith(`${year}-`)) continue;
    if (move.delta > 0) added += move.delta;
    else removed -= move.delta;
  }
  return { added, removed };
}
