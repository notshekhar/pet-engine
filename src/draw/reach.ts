/** How much room a picture of a pet needs: all of its body, and the things that are drawn with it. */
import type { PastimeName } from "../engine/pastimes";
import type { Pet } from "../engine/pet";
import type { Vec } from "../engine/vectors";
import { type Camera, look } from "./camera";

/** How far something is drawn round a point of the room, in cm on the glass. */
interface Spread {
  readonly across: number;
  readonly up: number;
  readonly down: number;
}

const round = (cm: number): Spread => ({ across: cm, up: cm, down: cm });

/** Fur, ears and the light line round them, from the nearest joint. */
const BODY = round(14);
const BUTTERFLY = round(5);
const BUBBLE = round(6);
/** With its flaps hanging out, and a little too large while it pops up. */
const BOX: Spread = { across: 24, up: 16, down: 6 };
const PROP: Spread = { across: 28, up: 42, down: 8 };
/** These need more room than the others. */
const LARGE_PROPS: Partial<Record<PastimeName, Spread>> = {
  // The line hangs down over the edge, and what has bitten hangs from it.
  fishing: { across: 28, up: 42, down: 42 },
  // The sky over it, and a star that falls through it.
  telescope: { across: 46, up: 58, down: 8 },
  // The crab beside the towel.
  sunbathe: { across: 42, up: 46, down: 8 },
  // Its top, and for a moment more, while it pops up.
  tree: { across: 28, up: 64, down: 8 },
};

type Part = readonly [at: Vec, spread: Spread];

function partsOf({ joints, butterfly, bubbles, box, prop }: Pet): readonly Part[] {
  return [
    ...joints.map((joint): Part => [joint, BODY]),
    ...(butterfly ? [[butterfly.at, BUTTERFLY] satisfies Part] : []),
    ...bubbles.map(({ at }): Part => [at, BUBBLE]),
    ...(box ? [[[box.x, box.floor, box.z], BOX] satisfies Part] : []),
    ...(prop ? [[[prop.x, prop.floor, prop.z], LARGE_PROPS[prop.kind] ?? PROP] satisfies Part] : []),
  ];
}

/** From a point on the glass to the farthest of it, sideways or up and down. */
export function reachFrom([x, y]: readonly [number, number], pet: Pet, camera: Camera): number {
  return Math.max(...partsOf(pet).map(([at, { across, up, down }]) => {
    const [partX, partY] = look(camera, at);
    return Math.max(Math.abs(partX - x) + across, y - partY + up, partY - y + down);
  }));
}
