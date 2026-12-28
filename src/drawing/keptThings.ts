/** What you have drawn is there again the next time. */
import { type Kind, KINDS, type Look, LOOKS, type Thing } from "./things";

/** Where it is kept: the page's own storage, or a stand-in. */
export type Shelf = Pick<Storage, "getItem" | "setItem">;
const KEPT_AS = "pet-engine.drawn";
/** Floors and boxes from before there was anything else, up to v0.2.1. */
const KEPT_BEFORE = "pet-engine.surfaces";

function listIn(shelf: Shelf, name: string): readonly unknown[] | null {
  try {
    const kept: unknown = JSON.parse(shelf.getItem(name) ?? "null");
    return Array.isArray(kept) ? kept : null;
  } catch {
    return null;
  }
}

function isThing(one: unknown): one is Thing {
  const { id, kind, look, x, y, wide, high } = (one ?? {}) as Partial<Thing>;
  return [id, x, y, wide, high].every(Number.isFinite) && KINDS.includes(kind as Kind) && LOOKS.includes(look as Look);
}

function fromBefore(one: unknown, i: number): Thing[] {
  const { from, to, top, walls = 0 } = (one ?? {}) as { readonly from?: number; readonly to?: number; readonly top?: number; readonly walls?: number };
  const thing = { id: i + 1, kind: walls ? "box" : "floor", look: "wood", x: from, y: top! - walls, wide: to! - from!, high: walls };
  return isThing(thing) ? [thing] : [];
}

export const keptIn = (shelf: Shelf): readonly Thing[] => listIn(shelf, KEPT_AS)?.filter(isThing) ?? listIn(shelf, KEPT_BEFORE)?.flatMap(fromBefore) ?? [];

export const keepIn = (shelf: Shelf, all: readonly Thing[]): void => shelf.setItem(KEPT_AS, JSON.stringify(all));
