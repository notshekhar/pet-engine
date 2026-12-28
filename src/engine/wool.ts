/** The ball of wool, or a dog's ball, in somebody's hand, mouth or paws. By itself: ./rolling.ts. The thread: ./thread.ts. */
import { bodyOf } from "./animals";
import { headFrame } from "./headFrame";
import { type Hold, type Pet, type Wool, pickBetween } from "./pet";
import { rollFreely, turnWool } from "./rolling";
import { HEAD, STEP } from "./skeleton";
import { bottomAt } from "./screens";
import { type World, surfaceUnder } from "./surfaces";
import { LOOSE_LINKS, THREAD_LIES, THREAD_LINK, moveThread, unwind, woolSize } from "./thread";
import type { Toy } from "./toys";
import { type Vec, add, between, clamp, hypot } from "./vectors";

export function newWool(is: Toy | null, x: number, floor: number, z: number): Wool {
  const thread = is === "wool" ? looseEnd(x, floor, z) : [];
  const wool: Wool = { is, scale: 1, ink: null, x, y: floor, z, vx: 0, vy: 0, vz: 0, spin: [0, 0], out: [1, -0.5, 0], turned: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], floor, thread, threadBefore: thread.map((point): Vec => [...point]), still: 0 };
  wool.y += woolSize(wool);
  return wool;
}

/** It lies in curls, as wool does. */
function looseEnd(x: number, floor: number, z: number): Vec[] {
  const thread: Vec[] = [];
  let [px, pz] = [x + 5, z + 1];
  for (let i = 0; i < LOOSE_LINKS; i++) {
    const way = Math.sin(i * 0.62) * 1.5;
    px += Math.cos(way) * THREAD_LINK * 0.96;
    pz += Math.sin(way) * THREAD_LINK * 0.96;
    thread.push([px, floor + THREAD_LIES, pz]);
  }
  return thread;
}

/** Wool that has lain still this long, in seconds, needs no more working out until something touches it. */
const RESTS_AFTER = 0.5;

export function moveWool(pet: Pet, world: World): void {
  const { wool, hold, carry } = pet;
  if (!wool.is) {
    // Nothing to wait for.
    wool.still = Infinity;
    return;
  }
  if (pet.loose) pet.hasWool = false;
  const isHeld = hold?.what === "wool";
  const isTouched = isHeld || carry || pet.hasWool || wool.vx || wool.vy || hypot(pet.vx, pet.vz) > 1;
  if (!isTouched && wool.still > RESTS_AFTER) return;
  const { x, y } = hold && isHeld ? hold.to : wool;
  const lowest = bottomAt(world, x, y);
  wool.floor = surfaceUnder(world.surfaces, clamp(wool.x, world.left, world.right), wool.y + 4)?.y ?? lowest;
  // In your hand it goes through everything, down to the bottom.
  const floor = isHeld ? lowest : wool.floor;
  if (hold && isHeld) holdWool(wool, hold, floor);
  else if (pet.hasWool) biteWool(pet, floor);
  else if (carry) pullWool(pet, floor);
  else rollFreely(wool, world);
  turnWool(wool);
  if (wool.is === "ball") {
    wool.still = hypot(wool.vx, wool.vy, wool.vz) < 1 ? wool.still + STEP : 0;
    return;
  }
  unwind(wool, floor);
  moveThread(pet, floor, world.surfaces);
}

/** In its mouth: the ball hangs under its nose, and goes where the head goes. */
function biteWool(pet: Pet, floor: number): void {
  const { wool } = pet;
  const { snout } = bodyOf(pet);
  const { ahead, up } = headFrame(pet);
  const mouth = add(add(pet.joints[HEAD]!, ahead, snout.to[0] + woolSize(wool) * 0.75), up, snout.to[1] - 2.2);
  mouth[1] = Math.max(mouth[1], floor + woolSize(wool));
  const [x, y, z] = between([wool.x, wool.y, wool.z], mouth, 0.2);
  Object.assign(wool, { x, y, z, vx: (x - wool.x) / STEP, vy: (y - wool.y) / STEP, vz: (z - wool.z) / STEP, spin: [0, 0] });
}

/** Critically damped, and so quick that you see no delay. */
const PULL = 60;

/** Dragged along the floor it is at the pointer at once, and keeps that speed when you let go. */
function pullWool({ wool, point, carry }: Pet, floor: number): void {
  if (!carry) return;
  wool.vx += ((point.x + carry.dx - wool.x) * PULL ** 2 - wool.vx * 2 * PULL) * STEP;
  wool.vz += ((point.z + carry.dz - wool.z) * PULL ** 2 - wool.vz * 2 * PULL) * STEP;
  wool.x += wool.vx * STEP;
  wool.z += wool.vz * STEP;
  wool.y = floor + woolSize(wool);
  wool.vy = 0;
  wool.spin = [wool.vx, wool.vz];
}

function holdWool(wool: Wool, hold: Hold, floor: number): void {
  const y = Math.max(hold.y, floor + woolSize(wool));
  Object.assign(wool, { x: hold.x, y, vx: hold.vx, vy: hold.vy, vz: 0 });
}

/** How much of its speed a paw sets it spinning with. */
const PAWS_SPIN = 0.6;

/** Near a wall the wool is pulled back out, or the game would end in the corner. */
export function hitWool(pet: Pet, way: number, world: World): void {
  const room = way > 0 ? world.right - pet.wool.x : pet.wool.x - world.left;
  pet.wool.vx = (room < 25 ? -way : way) * pickBetween(pet, 70, 170);
  pet.wool.vz = pickBetween(pet, -8, 8);
  pet.wool.vy = pickBetween(pet, 40, 150);
  // A paw comes down over it.
  pet.wool.spin = [pet.wool.vx * PAWS_SPIN, 0];
}

/** A tap beside the wool knocks it away from the paw. */
export function knockWool({ wool, point }: Pet): void {
  const [dx, dz] = [wool.x - point.x, wool.z - point.z];
  const far = hypot(dx, dz) || 1;
  if (far < 13) Object.assign(wool, { vx: (dx / far) * 150, vz: (dz / far) * 150, vy: 70 });
}
