/** Toys get in the way: of paws, of whoever is thrown at them, and of each other. */
import { bodyOf } from "./animals";
import { speedOf } from "./momentum";
import type { ActionName, Pet, Wool } from "./pet";
import { CHEST, HIP, LEG, LEGS, STEP } from "./skeleton";
import { woolSize } from "./thread";
import { hypot } from "./vectors";

/** Slower than this, in cm a second, it is stepped over. */
const KICKS_FROM = 45;
/** How much of the speed between them is given back: paws and wool are soft. */
const SPRINGS = 0.35;
/** A paw comes from a little below, and lifts it by this much of what it is kicked away with. */
const LIFTS = 0.3;
const KEEPS_SPIN = 0.2;
/** As fast as a kick makes it, in cm a second. */
const HARDEST_KICK = 420;

/** Whoever plays with a toy of its own does not stumble over it. */
const PLAYS: ReadonlySet<ActionName> = new Set<ActionName>(["play", "stalk", "take", "putDown", "juggle"]);

interface Toy {
  readonly wool: Wool;
  readonly owner: Pet;
  readonly radius: number;
}

/** The room a pet takes up for a toy: from its hindmost paw to its foremost one, and as high as its back. */
interface Obstacle {
  readonly from: number;
  readonly to: number;
  readonly low: number;
  readonly high: number;
  readonly vx: number;
}

function obstacleOf(pet: Pet): Obstacle {
  const { paw, lowest } = bodyOf(pet);
  // Thrown, all of it hits. On its feet, the ones that it stands and walks on.
  const parts = pet.loose ? pet.joints.filter((_, i) => i <= CHEST || i >= LEGS) : LEG.flatMap(({ first }, i) => (pet.legs[i]!.mode === "free" ? [] : [pet.joints[first + 3]!]));
  const across = parts.map(([x]) => x);
  return {
    from: Math.min(...across) - paw, to: Math.max(...across) + paw,
    low: Math.min(...parts.map(([, y]) => y)) - paw, high: Math.max(pet.joints[HIP]![1], pet.joints[CHEST]![1]) + lowest,
    vx: pet.loose ? speedOf(pet)[0] : pet.vx,
  };
}

/** Only from outside: what lies under its belly already stays there. */
function kick({ wool, radius }: Toy, { from, to, low, high, vx }: Obstacle): void {
  const closing = wool.vx - vx;
  if (Math.abs(closing) < KICKS_FROM || wool.y - radius > high || wool.y + radius < low) return;
  const way = closing > 0 ? -1 : 1;
  const deep = way < 0 ? wool.x + radius - from : to - (wool.x - radius);
  // It was not in there a step ago.
  if (deep <= 0 || deep > Math.abs(closing) * STEP + SKIN) return;
  wool.x += way * deep;
  const speed = Math.min(HARDEST_KICK, Math.abs(closing) * (1 + SPRINGS));
  wool.vx += way * speed;
  // Fur stops its spin, which would drive it right back in.
  wool.spin = [wool.spin[0] * KEEPS_SPIN, wool.spin[1]];
  if (Math.abs(vx) > KICKS_FROM) wool.vy = Math.max(wool.vy, speed * LIFTS);
  wool.still = 0;
}
/** A paw can move a little by itself between two steps, in cm. */
const SKIN = 2.5;

/** Two that meet share their speed along the line between them. */
function bump(one: Toy, two: Toy): void {
  const [dx, dy] = [two.wool.x - one.wool.x, two.wool.y - one.wool.y];
  const far = hypot(dx, dy);
  const deep = one.radius + two.radius - far;
  if (deep <= 0 || !far) return;
  const [x, y] = [dx / far, dy / far];
  const closing = (one.wool.vx - two.wool.vx) * x + (one.wool.vy - two.wool.vy) * y;
  if (closing <= 0) return;
  // As heavy as they are large.
  const share = two.radius ** 3 / (one.radius ** 3 + two.radius ** 3);
  for (const [{ wool }, part] of [[one, -share], [two, 1 - share]] as const) {
    wool.vx += x * closing * (1 + SPRINGS) * part;
    wool.vy += y * closing * (1 + SPRINGS) * part;
    wool.x += x * deep * part;
    wool.y += y * deep * part;
    wool.still = 0;
  }
}

/** Lies or flies about by itself: nobody has it in a hand or a mouth. */
const isFree = ({ wool, hold, hasWool, carry }: Pet): boolean => wool.is !== null && hold?.what !== "wool" && !hasWool && !carry;
const isKicking = (pet: Pet, { wool, owner }: Toy): boolean => pet.hold === null && !(pet === owner && PLAYS.has(pet.plan[0]?.do ?? "rest")) && (pet.loose !== null || Math.abs(wool.vx - pet.vx) >= KICKS_FROM);

/** In a room seen from the side. All of it is in the room's cm. */
export function moveToys(pets: readonly Pet[]): void {
  const toys = pets.filter(isFree).map((owner): Toy => ({ wool: owner.wool, owner, radius: woolSize(owner.wool) * owner.size }));
  for (const toy of toys) for (const pet of pets) if (isKicking(pet, toy)) kick(toy, obstacleOf(pet));
  toys.forEach((one, i) => { for (const two of toys.slice(i + 1)) if (one.wool.still === 0 || two.wool.still === 0) bump(one, two); });
}
