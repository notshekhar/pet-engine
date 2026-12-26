/** What the shader has to know to paint one pet, as plain numbers. Painter.ts sends them, for many pets at once. */
import { animalOf } from "../engine/animals";
import type { Pet } from "../engine/pet";
import { type Vec, clamp } from "../engine/vectors";
import { type Camera, look } from "./camera";
import { type PlacedMark, marksOf } from "./marks";
import { type Group, shapesOf } from "./shapes";

export const OUTLINE_INK = "#f3f2ec";

export interface Sheet {
  /** The point of the room, in cm on the glass, that is in its middle. */
  readonly middle: readonly [number, number];
  /** How wide it is, in cm and in pixels. */
  readonly wide: number;
  readonly pixels: number;
  /** How wide the light line round it is, in cm: it keeps a black cat visible on a black desktop. */
  readonly outline: number;
}

/** In pixels, from the top left. */
export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface Picture {
  readonly sheet: Sheet;
  /** Where on its sheet there is something. The rest is air. */
  readonly box: Box;
  readonly shapes: number;
  readonly marks: number;
  /** By the shader's own names, and how many numbers belong together. */
  readonly numbers: readonly { readonly name: string; readonly by: 3 | 4; readonly values: readonly number[] }[];
}

/** Tones that differ by more than this meet at an edge, like a sock. Others run into each other along the bone. */
const CLEARLY = 0.5;
/** So much more than its outline is painted round it, in cm: where two shapes meet, the fur between them stands out a little. */
const SPARE = 1.5;

export function pictureOf(pet: Pet, camera: Camera, sheet: Sheet): Picture {
  const { coat } = animalOf(pet.kind);
  const groups = shapesOf(pet, coat, camera).sort((a, b) => look(camera, a.at)[2] - look(camera, b.at)[2]);
  const marks = marksOf(pet, coat, camera);
  const { base, dark, light = base, extra = base, crease } = coat;
  return {
    sheet,
    box: boxOf(groups, camera, sheet),
    shapes: groups.reduce((sum, { shapes }) => sum + shapes.length, 0),
    marks: marks.length,
    numbers: [...shapeNumbers(groups, camera), ...markNumbers(marks, groups, camera), { name: "inks", by: 3, values: [dark, light, extra].flatMap(rgb) }, { name: "base", by: 3, values: rgb(base) }, { name: "creaseInk", by: 3, values: rgb(crease) }],
  };
}

export const rgb = (hex: string): number[] => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

function shapeNumbers(groups: readonly Group[], camera: Camera): Picture["numbers"] {
  const shapes = groups.flatMap((group, order) => group.shapes.map((shape) => ({ ...shape, order })));
  return [
    { name: "from", by: 4, values: shapes.flatMap(({ from, wide, order }) => end(camera, from, wide, order)) },
    { name: "to", by: 4, values: shapes.flatMap(({ to, narrow, blend }) => end(camera, to, narrow, blend)) },
    { name: "fur", by: 4, values: shapes.flatMap(({ tone, toneTo = tone, turns = 0.5 }) => [tone, toneTo, turns, Math.abs(toneTo - tone) > CLEARLY ? 0 : 0.5]) },
    { name: "look", by: 3, values: shapes.flatMap(({ crease, shade, marksOf: group, order }) => [crease, shade, group ? orderOf(groups, group) : order]) },
  ];
}

function markNumbers(marks: readonly PlacedMark[], groups: readonly Group[], camera: Camera): Picture["numbers"] {
  if (!marks.length) return [];
  return [
    { name: "markFrom", by: 4, values: marks.flatMap(({ from, wide, group }) => end(camera, from, wide, orderOf(groups, group))) },
    // An ink's fraction is how soft the mark's edge is.
    { name: "markTo", by: 4, values: marks.flatMap(({ to, narrow, ink, soft }) => end(camera, to, narrow, ink + soft / 4)) },
  ];
}

const orderOf = (groups: readonly Group[], name: string): number => groups.findIndex((group) => group.name === name);

function boxOf(groups: readonly Group[], camera: Camera, { middle, wide, pixels, outline }: Sheet): Box {
  const ends = groups.flatMap(({ shapes }) => shapes.flatMap(({ from, to, wide: thick, narrow }) => [end(camera, from, thick, 0), end(camera, to, narrow, 0)])) as [number, number, number, number][];
  const spare = outline + SPARE;
  const edge = (axis: 0 | 1, way: 1 | -1): number => {
    const farthest = ends.reduce((far, one) => Math.max(far, one[axis] * way + one[2]), -Infinity) + spare;
    return clamp(Math.round((((farthest * way - middle[axis]) / wide) + 0.5) * pixels), 0, pixels);
  };
  return { left: edge(0, -1), right: edge(0, 1), top: edge(1, -1), bottom: edge(1, 1) };
}

/** One end of a cone as the shader wants it: where on the glass, how thick, and one more number. */
function end(camera: Camera, point: Vec, radius: number, last: number): number[] {
  const [x, y] = look(camera, point);
  return [x, y, radius, last];
}
