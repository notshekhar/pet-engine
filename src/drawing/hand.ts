/** Your hand while you draw: it makes things, takes hold of them, and can take back what it did. */
import { type Shelf, keepIn, keptIn } from "./keptThings";
import { type Corner, type Kind, type Look, type Room, type Thing, cornerAt, cornersOf, isOn, placed, plainAt, resized, shapeFrom } from "./things";

type At = readonly [x: number, y: number];

/** Moved less than this it is a click. */
const CLICK = 4;
/** So near to a corner is on it. */
const GRIP = 12;
/** So many things you did can be taken back. */
const MOST_BACK = 60;

interface Stroke {
  readonly from: At;
  isDrag: boolean;
  /** What was there before it. */
  readonly before: readonly Thing[];
  /** What it holds. Nothing: it draws a new one. */
  readonly holds: Thing | null;
  readonly corner: Corner | null;
  /** Something was picked, and a click beside it only lets go of that. */
  readonly letsGo: boolean;
}

export class Hand {
  kind: Kind = "floor";
  #look: Look = "wood";
  readonly #shelf: Shelf;
  readonly #changed: () => void;
  readonly #back: (readonly Thing[])[] = [];
  #all: readonly Thing[];
  #picked: number | null = null;
  #stroke: Stroke | null = null;
  #next: number;

  /** `changed`: there is something else to stand on now. */
  constructor(shelf: Shelf, changed: () => void) {
    this.#shelf = shelf;
    this.#changed = changed;
    this.#all = keptIn(shelf);
    this.#next = Math.max(0, ...this.#all.map(({ id }) => id)) + 1;
  }

  get all(): readonly Thing[] {
    return this.#all;
  }
  get picked(): Thing | null {
    return this.#all.find(({ id }) => id === this.#picked) ?? null;
  }
  get canGoBack(): boolean {
    return this.#back.length > 0;
  }
  get look(): Look {
    return this.picked?.look ?? this.#look;
  }

  /** What is picked gets it, and what you draw next. */
  wear(look: Look): void {
    this.#look = look;
    const { picked } = this;
    if (picked && picked.look !== look) this.#do(this.#with({ ...picked, look }));
  }

  letGo(): void {
    this.#picked = null;
    this.#stroke = null;
  }

  remove(): void {
    if (!this.picked) return;
    this.#do(this.#all.filter(({ id }) => id !== this.#picked));
    this.letGo();
  }

  clear(): void {
    this.letGo();
    if (this.#all.length) this.#do([]);
  }

  goBack(): void {
    this.letGo();
    const before = this.#back.pop();
    if (before) this.#keep(before);
  }

  down(at: At): void {
    const { picked } = this;
    const corner = picked ? cornersOf(picked).find((one) => far(cornerAt(picked, one), at) < GRIP) : undefined;
    const holds = corner ? picked : (this.#all.findLast((one) => isOn(one, at)) ?? null);
    this.#picked = holds?.id ?? null;
    this.#stroke = { from: at, isDrag: false, before: this.#all, holds, corner: corner ?? null, letsGo: picked !== null };
  }

  move(at: At, room: Room): void {
    const stroke = this.#stroke;
    if (!stroke) return;
    stroke.isDrag ||= far(stroke.from, at) >= CLICK;
    if (!stroke.isDrag) return;
    const thing = placed(this.#after(stroke, at), withoutOwn(room));
    this.#picked = thing.id;
    this.#put(this.#with(thing));
  }

  up(at: At, room: Room): void {
    const stroke = this.#stroke;
    this.#stroke = null;
    if (!stroke) return;
    const isPlaced = !stroke.isDrag && !stroke.holds && !stroke.letsGo;
    if (isPlaced) {
      const thing = placed({ id: this.#next, kind: this.kind, look: this.#look, ...plainAt(this.kind, at) }, withoutOwn(room));
      this.#picked = thing.id;
      this.#put(this.#with(thing));
    }
    if (!stroke.isDrag && !isPlaced) return;
    if (!stroke.holds) this.#next++;
    this.#remember(stroke.before);
    this.#keep(this.#all);
  }

  #after({ from, holds, corner }: Stroke, at: At): Thing {
    if (!holds) return { id: this.#next, kind: this.kind, look: this.#look, ...shapeFrom(this.kind, from, at) };
    return corner ? resized(holds, corner, at) : { ...holds, x: holds.x + at[0] - from[0], y: holds.y + at[1] - from[1] };
  }

  #with(thing: Thing): readonly Thing[] {
    const isNew = this.#all.every(({ id }) => id !== thing.id);
    return isNew ? [...this.#all, thing] : this.#all.map((one) => (one.id === thing.id ? thing : one));
  }

  #do(all: readonly Thing[]): void {
    this.#remember(this.#all);
    this.#keep(all);
  }

  #remember(before: readonly Thing[]): void {
    this.#back.push(before);
    if (this.#back.length > MOST_BACK) this.#back.shift();
  }

  #put(all: readonly Thing[]): void {
    this.#all = all;
    this.#changed();
  }

  #keep(all: readonly Thing[]): void {
    keepIn(this.#shelf, all);
    this.#put(all);
  }
}

const far = (a: At, b: At): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** What you hold does not cling to itself. */
const withoutOwn = (room: Room): Room => ({ ...room, surfaces: room.surfaces.filter(({ id }) => !id.startsWith("own:")) });
