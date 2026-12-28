/**
 * The page's own window is as large as one screen, and there can be more of them. For each of the others the page opens a
 * window of its own (window.ts lets it) and draws in that one too. It stays one page, and one life: no pet notices.
 */
import type { PetPainter } from "../draw/painter";
import type { Painted } from "../drawing/pictures";
import type { PetScreen } from "../life/room";
import { SheetPile } from "../page/sheetPile";
import { Stage } from "../page/stage";
import { SurfaceMarks } from "../page/surfaceMarks";
import type { At } from "../page/touch";
import { SCREEN_WINDOW } from "./channels";

/** What you have drawn is behind everything that belongs to the pets, and what holds the one you have picked is in front, under the bar. */
const LAYERS = { things: -2, grips: 1600, bar: 2000 } as const;

/** What you draw with, and what you have drawn. */
export interface Drawn {
  readonly things: readonly Painted[];
  readonly grips: readonly Painted[];
  readonly bar: readonly Painted[];
}

export interface Pressed {
  readonly down: (at: At) => void;
  readonly up: () => void;
}

/** One screen: its window, and what is drawn in it. All of it is where it is in the room, and the window shows its part. */
export class ScreenView {
  readonly stage: Stage;
  readonly marks: SurfaceMarks;
  readonly window: Window;
  readonly #things: SheetPile;
  readonly #grips: SheetPile;
  readonly #bar: SheetPile;
  readonly #room: HTMLElement;
  #screen: PetScreen | null = null;

  constructor(window: Window, painter: PetPainter, pressed: Pressed) {
    this.window = window;
    this.#room = window.document.createElement("div");
    window.document.body.append(this.#room);
    this.stage = new Stage(this.#room, painter);
    this.marks = new SurfaceMarks(this.#room);
    this.#things = new SheetPile("thing", this.#room, LAYERS.things);
    this.#grips = new SheetPile("grips", this.#room, LAYERS.grips);
    this.#bar = new SheetPile("bar", this.#room, LAYERS.bar);
    this.#listen(pressed);
  }

  /** Something of the app's own that goes where the pets go. */
  take(element: HTMLElement): void {
    if (element.parentNode !== this.#room) this.#room.append(element);
  }

  get screen(): PetScreen | null {
    return this.#screen;
  }

  /** `index`: which of the room's screens it is. */
  show(screen: PetScreen, index: number): void {
    this.#screen = screen;
    this.stage.screen = { index, box: screen };
    // What is fixed in here is fixed to this then, and not to the window.
    this.#room.style.transform = screen.x || screen.y ? `translate(${-screen.x}px, ${-screen.y}px)` : "";
  }

  showDrawn(density: number, { things, grips, bar }: Drawn): void {
    this.#things.draw(density, things.filter(this.#isHere));
    this.#grips.draw(density, grips.filter(this.#isHere));
    this.#bar.draw(density, bar.filter(this.#isHere));
  }

  readonly #isHere = ({ x, y, wide, high }: Painted): boolean => {
    if (!this.#screen) return false;
    const { x: left, y: top, width, height } = this.#screen;
    return x < left + width && x + wide > left && y < top + height && y + high > top;
  };

  #listen({ down, up }: Pressed): void {
    const { window } = this;
    const { documentElement } = window.document;
    window.addEventListener("pointerdown", ({ pointerId, clientX, clientY }) => {
      // A hard throw ends anywhere, also on another screen, and the page still has to hear of it.
      documentElement.setPointerCapture(pointerId);
      down([clientX + (this.#screen?.x ?? 0), clientY + (this.#screen?.y ?? 0)]);
    });
    for (const end of ["pointerup", "pointercancel"] as const) window.addEventListener(end, up);
    window.addEventListener("contextmenu", (event) => event.preventDefault());
  }
}

/** The new window is an empty page. It is to look like this one. */
function copyStyles(from: Document, to: Document): void {
  for (const sheet of from.querySelectorAll<HTMLLinkElement | HTMLStyleElement>('link[rel="stylesheet"], style')) {
    const copy = to.importNode(sheet, true);
    // An empty page has no address that a relative one could begin from.
    if ("href" in sheet && "href" in copy) copy.href = sheet.href;
    to.head.append(copy);
  }
}

export class ScreenViews {
  readonly #painter: PetPainter;
  readonly #pressed: Pressed;
  /** The page's own window. */
  readonly own: ScreenView;
  readonly #others = new Map<number, ScreenView>();

  constructor(painter: PetPainter, pressed: Pressed) {
    this.#painter = painter;
    this.#pressed = pressed;
    this.own = new ScreenView(window, painter, pressed);
  }

  get all(): readonly ScreenView[] {
    return [this.own, ...this.#others.values()];
  }

  /** The page's own comes first. */
  show([own, ...others]: readonly PetScreen[]): void {
    if (own) this.own.show(own, 0);
    for (const [id, view] of this.#others) {
      if (others.some((screen) => screen.id === id) && !view.window.closed) continue;
      view.window.close();
      this.#others.delete(id);
    }
    others.forEach((screen, i) => (this.#others.get(screen.id) ?? this.#open(screen.id))?.show(screen, i + 1));
  }

  /** The one that a point of the room is on, or the page's own. */
  at([x, y]: At): ScreenView {
    return this.all.find(({ screen }) => screen && x >= screen.x && x < screen.x + screen.width && y >= screen.y && y < screen.y + screen.height) ?? this.own;
  }

  showCursor(cursor: string): void {
    for (const { window } of this.all) window.document.documentElement.style.cursor = cursor;
  }

  /** Every one of them is something to draw on. */
  set isDrawnOn(isDrawnOn: boolean) {
    for (const { window } of this.all) window.document.documentElement.classList.toggle("is-drawing", isDrawnOn);
  }

  /** Null when the app does not know this screen any more. It tells which ones there are soon. */
  #open(id: number): ScreenView | null {
    const opened = window.open("about:blank", `${SCREEN_WINDOW}${id}`);
    if (!opened) return null;
    copyStyles(document, opened.document);
    const view = new ScreenView(opened, this.#painter, this.#pressed);
    this.#others.set(id, view);
    return view;
  }
}
