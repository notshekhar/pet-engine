/** For whoever wonders why a pet stands where it stands: a line along every edge that there is for it, with its name and width. */
import type { Surface } from "../engine/surfaces";
import type { PetLife } from "../life/life";
import { TOES } from "../life/room";

/** One edge on the page, in points. */
export interface Mark {
  readonly id: string;
  /** What it is to the pets, for page.css. */
  readonly kind: "home" | "ground" | "other";
  readonly left: number;
  readonly top: number;
  readonly width: number;
}

const markOf = (life: PetLife, { id, from, to, y, isHome }: Surface, i: number): Mark => {
  const [left, top] = life.onPage([from, y, 0]);
  const [right] = life.onPage([to, y, 0]);
  return { id, kind: isHome ? "home" : i ? "other" : "ground", left: Math.round(left), top: Math.round(top + TOES), width: Math.round(right - left) };
};

/** What the pets themselves go by, not what the app told: in the cage that is only its floor. A pet that follows the pointer has the whole screen, and no edges. */
export const marksIn = (life: PetLife): readonly Mark[] =>
  life.world.depth ? [] : life.world.surfaces.map((surface, i) => markOf(life, surface, i));

export class SurfaceMarks {
  readonly #parent: HTMLElement;
  #lines: readonly HTMLElement[] = [];
  /** What was drawn last: windows lie still most of the time. */
  #drawn = "";

  constructor(parent: HTMLElement) {
    this.#parent = parent;
  }

  /** `null`: nobody wants to see any. */
  draw(marks: readonly Mark[] | null): void {
    const now = marks ? JSON.stringify(marks) : "";
    if (now === this.#drawn) return;
    this.#drawn = now;
    for (const line of this.#lines) line.remove();
    this.#lines = (marks ?? []).map(lineFor);
    this.#parent.append(...this.#lines);
  }
}

function lineFor({ id, kind, left, top, width }: Mark): HTMLElement {
  const line = document.createElement("div");
  line.className = "surface";
  line.dataset.kind = kind;
  Object.assign(line.style, { left: `${left}px`, top: `${top}px`, width: `${width}px` });
  const label = document.createElement("span");
  label.textContent = `${id} · ${width} wide`;
  line.append(label);
  return line;
}
