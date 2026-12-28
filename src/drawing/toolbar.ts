/** The bar with everything that you can draw, in the colours of oren's own. */
import { type Painted, paintThing } from "./pictures";
import { type Box, paintBoxes } from "./looks";
import { KINDS, type Kind, LOOKS, type Look, type Thing } from "./things";

type Ink = CanvasRenderingContext2D;
export type Tool = { readonly kind: Kind } | { readonly look: Look } | { readonly does: "back" | "clear" | "done" };

export interface BarState {
  readonly kind: Kind;
  readonly look: Look;
  readonly canGoBack: boolean;
  readonly hasAny: boolean;
}

const PAPER = "#212121";
const INK = "#e6e6e6";
const FAINT = "#a8a8a8";
const EDGE = "#3a3a3a";
const PICKED = "#4f8ff7";
const FROM_TOP = 18;
const PAD = 6;
const HIGH = 64;
const HINT = { gap: 6, high: 24, wide: 380 } as const;
const KIND_WIDE = 62;
const LOOK_WIDE = 34;
const GAP = 13;

interface Place {
  readonly tool: Tool;
  readonly x: number;
  readonly wide: number;
}

/** One after another, with a gap between the groups. */
function placesOf(groups: readonly (readonly (readonly [Tool, number])[])[]): readonly Place[] {
  let x = PAD;
  return groups.flatMap((group, i) => {
    if (i) x += GAP;
    return group.map(([tool, wide]): Place => {
      const place = { tool, x, wide };
      x += wide;
      return place;
    });
  });
}

const PLACES = placesOf([
  KINDS.map((kind) => [{ kind }, KIND_WIDE] as const),
  LOOKS.map((look) => [{ look }, LOOK_WIDE] as const),
  [[{ does: "back" }, 52], [{ does: "clear" }, 78], [{ does: "done" }, 62]],
]);
const last = PLACES.at(-1)!;
const WIDE = last.x + last.wide + PAD;

const leftIn = (pageWide: number): number => Math.round((pageWide - WIDE) / 2);

/** What was clicked. `null`: the bar itself. Not on the bar: undefined. */
export function toolAt([x, y]: readonly [number, number], pageWide: number): Tool | null | undefined {
  const across = x - leftIn(pageWide);
  if (y < FROM_TOP || y >= FROM_TOP + HIGH || across < 0 || across >= WIDE) return undefined;
  return PLACES.find((place) => across >= place.x && across < place.x + place.wide)?.tool ?? null;
}

function block(ink: Ink, color: string, { x, y, wide, high }: Box, round: number): void {
  ink.fillStyle = color;
  ink.beginPath();
  ink.roundRect(x, y, wide, high, round);
  ink.fill();
}

function write(ink: Ink, words: string, color: string, size: number, x: number, y: number): void {
  ink.font = `600 ${size}px sans-serif`;
  ink.textAlign = "center";
  ink.fillStyle = color;
  ink.fillText(words, x, y);
}

/** Large enough to be a real one, and drawn small. */
const SAMPLES: Readonly<Record<Kind, Omit<Thing, "id" | "look" | "kind">>> = {
  floor: { x: 0, y: 0, wide: 150, high: 0 },
  stairs: { x: 0, y: 0, wide: 390, high: 190 },
  tower: { x: 0, y: 0, wide: 210, high: 190 },
  box: { x: 0, y: 0, wide: 180, high: 90 },
};
const SAMPLE = { wide: 38, high: 25 } as const;

function paintKind(ink: Ink, { x, wide }: Place, kind: Kind, look: Look): void {
  const sample: Thing = { id: 0, kind, look, ...SAMPLES[kind] };
  const by = Math.min(SAMPLE.wide / sample.wide, SAMPLE.high / (sample.high + 13));
  ink.save();
  ink.translate(x + (wide - sample.wide * by) / 2, PAD + 6 + (SAMPLE.high - (sample.high + 13) * by) / 2);
  ink.scale(by, by);
  paintThing(ink, sample);
  ink.restore();
  write(ink, kind[0]!.toUpperCase() + kind.slice(1), INK, 11, x + wide / 2, HIGH - PAD - 6);
}

function paintLook(ink: Ink, { x, wide }: Place, look: Look): void {
  // Its puffs go far over the edge.
  const [long, thick] = look === "cloud" ? [22, 9] : [22, 18];
  paintBoxes(ink, look, [{ x: x + (wide - long) / 2, y: (HIGH - thick) / 2, wide: long, high: thick }]);
}

const DOES = { back: "Undo", clear: "Clear all", done: "Done" } as const;

function paintButton(ink: Ink, { x, wide }: Place, does: keyof typeof DOES, isOff: boolean): void {
  if (does === "done") block(ink, PICKED, { x: x + 3, y: (HIGH - 28) / 2, wide: wide - 6, high: 28 }, 7);
  write(ink, DOES[does], does === "done" ? "#ffffff" : isOff ? "#5c5c5c" : INK, 12.5, x + wide / 2, HIGH / 2 + 4.5);
}

function paintPlace(ink: Ink, place: Place, state: BarState): void {
  const { tool, x, wide } = place;
  const isPicked = ("kind" in tool && tool.kind === state.kind) || ("look" in tool && tool.look === state.look);
  if (isPicked) {
    block(ink, PICKED, { x: x + 1, y: PAD, wide: wide - 2, high: HIGH - PAD * 2 }, 9);
    block(ink, "#2a3240", { x: x + 2.5, y: PAD + 1.5, wide: wide - 5, high: HIGH - PAD * 2 - 3 }, 7.5);
  }
  if ("kind" in tool) paintKind(ink, place, tool.kind, state.look);
  else if ("look" in tool) paintLook(ink, place, tool.look);
  else paintButton(ink, place, tool.does, tool.does === "back" ? !state.canGoBack : tool.does === "clear" && !state.hasAny);
}

function paintBar(ink: Ink, state: BarState): void {
  block(ink, EDGE, { x: 0, y: 0, wide: WIDE, high: HIGH }, 14);
  block(ink, PAPER, { x: 1, y: 1, wide: WIDE - 2, high: HIGH - 2 }, 13);
  for (const place of PLACES) paintPlace(ink, place, state);
  block(ink, "rgb(33 33 33 / 0.9)", { x: (WIDE - HINT.wide) / 2, y: HIGH + HINT.gap, wide: HINT.wide, high: HINT.high }, 12);
  write(ink, "Drag to draw one. Click one to move, resize or recolour it.", FAINT, 11.5, WIDE / 2, HIGH + HINT.gap + 16);
}

export const pictureOfBar = (state: BarState, pageWide: number): Painted => ({
  x: leftIn(pageWide), y: FROM_TOP, wide: WIDE, high: HIGH + HINT.gap + HINT.high, look: JSON.stringify(state), draw: (ink) => paintBar(ink, state),
});
