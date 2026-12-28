/**
 * Riding on somebody's back. For the one up there the back is one more thing to stand on, that moves: it jumps onto it as
 * onto a window, and falls when it is gone. The one below goes on with its life.
 */
import { bodyOf } from "./animals";
import { isItself, setPlan } from "./ideas";
import { inOwnUnits } from "./ownUnits";
import { type Pet, chance, pickBetween } from "./pet";
import { isReady, stageOf, surfaceOf } from "./ready";
import { CHEST, HEAD, HIP, STEP } from "./skeleton";
import { type Surface, type World, movePet } from "./surfaces";
import { type Vec, add, between, clamp, minus, size } from "./vectors";

export interface Perch {
  readonly rider: Pet;
  readonly host: Pet;
  /** Where the rider's feet go: the middle of the back, in the room. Null: there is none any more. */
  seat: Vec | null;
  part: "comes" | "sits" | "leaves";
  t: number;
  /** How long it wants to stay, in seconds. */
  readonly stays: number;
}

/** Seconds until the next ride. */
const NEXT = { least: 50, most: 110 } as const;
export const nextRide = (by: { seed: number }): number => pickBetween(by, NEXT.least, NEXT.most);
const STAYS = { least: 16, most: 34 } as const;

const canRide = (pet: Pet): boolean => bodyOf(pet).wings !== null;
/** A strider is a hill that walks. Whoever is much smaller than the rider would be sat on. */
const LEAST_BACK = 1.1;
const isSeat = (rider: Pet, host: Pet): boolean => host !== rider && !canRide(host) && !bodyOf(host).shell && bodyOf(host).spine >= bodyOf(rider).spine * LEAST_BACK;
const isBest = (host: Pet): boolean => bodyOf(host).disc !== null;

/** How thick its back is over its bones, for a body as round as a cat's, in its own cm. */
const BACK = 4.1;
/** A disc is higher where it is farther from the ground: so much more, as a part of how wide it is. */
const SLOPES = 0.25;
/** The rider stands this far on our side of the middle of the back, in cm. */
const ON_OUR_SIDE = 2;

/** Where one sits on it, in the room's cm. */
function seatOn(host: Pet): Vec {
  const { disc, girth } = bodyOf(host);
  const { joints } = host;
  const [middle, thick] = disc ? [joints[HEAD]!, (disc.thick + disc.wide * SLOPES) * host.size] : [between(joints[HIP]!, joints[CHEST]!, 0.5), BACK * girth];
  return add(middle, [0, thick, ON_OUR_SIDE]);
}

const idOf = (host: Pet): string => `back:${host.kind}`;
/** From the middle of it to each end, for the rider, in its own cm. */
const HALF = 16;
const surfaceOn = ({ host, rider }: Perch, [x, y]: Vec): Surface => ({ id: idOf(host), from: x - HALF * rider.size, to: x + HALF * rider.size, y });

/** The room as this pet has it: for the one that rides there is a back in it. */
export const roomWithSeat = (perch: Perch | null, pet: Pet, world: World): World =>
  perch?.rider === pet && perch.seat ? { ...world, surfaces: [...world.surfaces, surfaceOn(perch, perch.seat)] } : world;

/** So far beside the seat it jumps off the floor, in cm. */
const JUMPS_FROM = 34;
/** Over the edge of it, in the rider's cm. */
const HIGH = 16;
/** The other one waits this long, in seconds. After that it was not to be. */
const WAITS = 9;

/** Somebody with wings and somebody with a back, both with time for it. */
export function findPerch(pets: readonly Pet[], world: World): Perch | null {
  const rider = pets.find((pet) => canRide(pet) && isReady(pet));
  if (!rider) return null;
  const here = surfaceOf(rider, world);
  const seats = pets.filter((host) => isSeat(rider, host) && isReady(host) && here && surfaceOf(host, world) === here);
  const host = seats.find(isBest) ?? seats[Math.floor(chance(rider) * seats.length)];
  if (!host) return null;
  const seat = seatOn(host);
  const { from, to } = stageOf(rider, world);
  const [x] = seat;
  const sides = [x - JUMPS_FROM, x + JUMPS_FROM].filter((place) => place >= from && place <= to);
  if (!sides.length) return null;
  const start = sides.sort((one, other) => Math.abs(one - rider.x) - Math.abs(other - rider.x))[0]!;
  // The rest of it is decided when it is there: by then the back may be somewhere else.
  inOwnUnits(rider, ({ cm }) => setPlan(rider, [{ do: "go", x: cm(start), pace: "trot" }]));
  setPlan(host, [{ do: "rest", for: WAITS }]);
  rider.isPerched = host.isPerched = true;
  return { rider, host, seat, part: "comes", t: 0, stays: pickBetween(rider, STAYS.least, STAYS.most) };
}

const jumpOn = ({ rider, host }: Perch, [x]: Vec): void => inOwnUnits(rider, ({ cm }) => setPlan(rider, [{ do: "jump", to: idOf(host), x: cm(x), high: HIGH }]));

/** Off the front or the back of it, wherever there is more room, and down on its wings. */
function hopOff({ rider, host }: Perch, world: World): void {
  const floor = surfaceOf(host, world);
  if (!floor) return;
  const { from, to } = stageOf(host, world);
  const way = to - rider.x > rider.x - from ? 1 : -1;
  const x = clamp(rider.x + way * SAILS, from, to);
  inOwnUnits(rider, ({ cm }) => setPlan(rider, [{ do: "jump", to: floor.id, x: cm(x), high: HIGH }, { do: "airWings" }]));
}
/** How far it sails, in cm. */
const SAILS = 75;

/** A back that jumps away under it faster than this, in cm a step, is not one to sit on. */
const TOO_FAST = 1.1;
/** How fast it moves over to our side of the back, and back into its own line again, in cm a step. */
const SIDEWAYS = 0.08;

const isStill = (host: Pet): boolean => isItself(host) && !host.inAir && host.flop.at < 0.2 && host.curl.at < 0.2;

/** The back moves, and takes along what stands on it. */
function carry(perch: Perch): void {
  const { rider, host } = perch;
  if (!perch.seat) return;
  if (!isStill(host)) return void (perch.seat = null);
  // It aims for where the back was when it jumped.
  if (rider.inAir) return;
  const seat = seatOn(host);
  const [x, y, z] = minus(seat, perch.seat);
  if (size([x, y, 0]) > TOO_FAST) return void (perch.seat = null);
  perch.seat = seat;
  if (perch.part === "sits") movePet(rider, [x, y, clamp(z + seat[2] - rider.z, -SIDEWAYS, SIDEWAYS)]);
}

const isUp = ({ rider, seat }: Perch): boolean => seat !== null && !rider.inAir && Math.abs(rider.floor - seat[1]) < 1;

/** Back into its own line. True when it is there. */
function comesHome({ rider }: Perch): boolean {
  if (rider.loose) return true;
  const left = rider.lane - rider.z;
  movePet(rider, [0, 0, clamp(left, -SIDEWAYS, SIDEWAYS)]);
  return !rider.inAir && Math.abs(left) <= SIDEWAYS;
}

const NEXT_PART: Readonly<Record<Perch["part"], (perch: Perch, world: World) => boolean>> = {
  comes(perch) {
    const { rider, t, seat } = perch;
    if (isUp(perch) && !rider.plan.some(({ do: doing }) => doing === "jump")) {
      Object.assign(perch, { part: "sits", t: 0 });
      setPlan(rider, [{ do: "perch", for: perch.stays }]);
    } else if (!seat || t > WAITS || !isItself(rider)) perch.part = "leaves";
    else if (!rider.inAir && !rider.plan.some(({ do: doing }) => doing === "go" || doing === "jump")) jumpOn(perch, seat);
    return false;
  },
  sits(perch, world) {
    const { rider } = perch;
    if (perch.seat && isUp(perch) && rider.plan.some(({ do: doing }) => doing === "perch" || doing === "purr")) return false;
    if (perch.seat && isItself(rider) && !rider.inAir) hopOff(perch, world);
    perch.part = "leaves";
    return false;
  },
  leaves(perch) {
    // Down there it is not to land on the back again.
    if (perch.rider.inAir || perch.rider.loose || !isUp(perch)) perch.seat = null;
    return !perch.seat && comesHome(perch);
  },
};

export function endPerch({ rider, host }: Perch): void {
  rider.isPerched = host.isPerched = false;
}

/** One step of it, before the pets move. `isOver`: something else matters more. False when it is over. */
export function stepPerch(perch: Perch, world: World, isOver: boolean): boolean {
  perch.t += STEP;
  carry(perch);
  if (isOver) {
    perch.seat = null;
    perch.part = "leaves";
  }
  if (!NEXT_PART[perch.part](perch, world)) return true;
  endPerch(perch);
  return false;
}
