/** What an animal is built like. One simulator for all of them: a body says how long the bones are and how thick. */
import { LIMBS, type LimbKind, SPRINGS, isStiff } from "./limbs";
import { POSES, type Pose, type PoseName } from "./gaits";
import { CHEST, GRAVITY, HEAD, HIP, JOINTS, LEG, LEGS, TAIL, TAIL_BONES, middleOfWeight } from "./skeleton";
import type { StrideName } from "./strides";
import { type Vec, add, cross, hypot, minus, mix, scaled, smooth } from "./vectors";

export interface Ear {
  /** Both `[ahead, up, side]`: its root from the middle of the skull, and its tip from there. */
  readonly base: Vec;
  readonly tip: Vec;
  readonly wide: number;
  readonly narrow: number;
  readonly blend: number;
  /** Hangs over the face, and is drawn on it. */
  readonly folds?: boolean;
}

export interface Snout {
  /** `[ahead, up]` of its two ends. */
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
  readonly wide: number;
  readonly narrow: number;
  /** It goes on from there to `[ahead, up]`, as thick as this at the end: a trunk. */
  readonly trunk?: { readonly to: readonly [number, number]; readonly narrow: number };
  /** Its tongue has two tips, and comes this far out of it, in cm. */
  readonly forked?: number;
}

export interface Eye {
  readonly wide: number;
  readonly tall: number;
  readonly apart: number;
  readonly down: number;
  /** Pupils that are slits when all is calm. */
  readonly slit: boolean;
}

export interface TailBuild {
  readonly bone: number;
  /** Thickness, from the root to the tip. */
  readonly size: readonly number[];
  /** The lift of its root, middle and tip, and `keeps` how much it holds that in every pose. */
  readonly shape: Vec;
  readonly keeps: number;
  /** How much thicker a fright makes it. */
  readonly fluffs: number;
  readonly wags: boolean;
  /** One that hangs and swings (hangingTail.ts): the lift of its root, middle and tip when it runs. */
  readonly hangs: Vec | null;
  /** Lies in a ring on the back, so its edge has to be drawn. */
  readonly curls: boolean;
  /** Where it grows, `[ahead, up]` from the hips. */
  readonly root: readonly [number, number];
}
export interface Tail extends TailBuild {
  /** Thickness at every joint. */
  readonly sizes: readonly number[];
}

/** A pair of them, or tusks. Both `[ahead, up, side]`: the root from the middle of the skull, and the tip from there. */
export interface Horns {
  readonly base: Vec;
  readonly tip: Vec;
  readonly wide: number;
  readonly narrow: number;
}

/** Hair in locks, or wool in puffs: so many all round something, so far out of it, in cm. */
export interface Tufts {
  readonly count: number;
  readonly long: number;
  readonly wide: number;
  readonly narrow: number;
}

/** A dome over its back, in cm: how thick, how far over the spine its middle is, and how thick its rim, if it has one. */
export interface Shell {
  /** It pulls its head and legs in under it. */
  readonly hides: boolean;
  readonly dome: number;
  readonly high: number;
  readonly rim: number;
}

/** Thin ones that lie folded on its back, in cm: how long each is when it is open, and how fast it sinks on them, in cm a second. */
export interface Wings {
  readonly long: number;
  readonly sinks: number;
}

/** A glass box that it carries on its back, with its head floating in it, in cm: from the middle to each side, half as high as it is, and how high over its back that middle is. */
export interface Tank {
  readonly wide: number;
  readonly high: number;
  readonly over: number;
}

/** What it has in place of a face, in cm: how wide it is across, how thick, and how far it is tilted to the front, in radians. */
export interface Disc {
  readonly wide: number;
  readonly thick: number;
  readonly tilt: number;
}

/** Long hair, in cm: all `round` the face, or as a `crest` along the back of the neck. */
export interface Mane {
  readonly round?: number;
  readonly tufts?: Tufts;
  readonly crest?: number;
}

/** From the body down, in cm. */
export interface LegBones {
  readonly thigh: number;
  readonly shin: number;
  readonly foot: number;
}
/** One for the front legs, and one for the hind ones. */
export interface Pair<Thing> {
  readonly front: Thing;
  readonly hind: Thing;
}

/**
 * How it takes a rest. Cats and dogs sit down on their haunches. A cow stands, or lies down, and nothing in between. A horse
 * even sleeps on its feet.
 */
export type Rest = "sitting" | "lying" | "standing";

/** The sizes somebody chose. */
export interface Build extends LegBones {
  readonly spine: number;
  /** Its front legs, where they are not like the hind ones. */
  readonly fore: Partial<LegBones>;
  readonly paw: number;
  readonly thickLegs: number;
  readonly limbs: LimbKind;
  readonly rests: Rest;
  readonly girth: number;
  /** The fur round the neck. */
  readonly ruff: number;
  /** How long the neck is, as a part of the plain cat's. */
  readonly neck: number;
  /** A long neck goes up more than it goes out: this much of what it is longer goes out too. Less than 0: a low one goes out instead of up. */
  readonly neckLeans: number;
  /** How much higher its head goes when it puts up its neck like a periscope, in cm. */
  readonly cranes: number;
  /** How steep its back ever gets, in radians: a cat stands up on its hind legs, and a giraffe would fall over. */
  readonly steepest: number;
  readonly mane: Mane | null;
  readonly horns: Horns | null;
  readonly tusks: Horns | null;
  readonly fleece: Tufts | null;
  readonly shell: Shell | null;
  /** Then it has no eyes, no nose and no skull, and its ears are only there to say which way is up. */
  readonly disc: Disc | null;
  readonly wings: Wings | null;
  readonly tank: Tank | null;
  /** How long the tendrils are that hang from its face, in cm. */
  readonly tendrils: number;
  readonly skull: number;
  /** How wide the face is. */
  readonly cheeks: number;
  readonly ear: Ear;
  readonly snout: Snout;
  readonly eye: Eye;
  readonly tail: TailBuild;
  /** What it says. */
  readonly voice: string;
  /** How it walks. */
  readonly stride: StrideName;
  /** Smiles with its mouth open. */
  readonly pants: boolean;
}
type Part = "ear" | "snout" | "eye" | "tail";
export type BuildChanges = Partial<Omit<Build, Part>> & { readonly [K in Part]?: Partial<Build[K]> };

/** Two joints and how far apart they always are. */
export type Chain = readonly [from: number, to: number, length: number];
/** By the scruff like a kitten, by the neck like something that never stands up, and through the air. */
export type LooseName = "hang" | "dangle" | "fall";

/** The sizes and everything that follows from them. */
export interface Body extends Build {
  readonly tail: Tail;
  readonly bones: Pair<readonly number[]>;
  /** Leg length, as a part of the plain cat's. */
  readonly legs: number;
  readonly lowest: number;
  /** A leg this long is straight: past it, a foot has to leave the floor. */
  readonly fullLeg: Pair<number>;
  /** From the middle of the body to a front paw stretched out: how far behind the pointer it stays. */
  readonly reach: number;
  /** How high its middle is when, nose down, the front paws reach the floor. */
  readonly landsAt: number;
  /** How round the body is at each joint: the floor stops it there. */
  readonly thick: readonly number[];
  readonly poses: Readonly<Record<PoseName, Pose>>;
  readonly shapes: Readonly<Record<LooseName, readonly Vec[]>>;
  readonly chains: readonly Chain[];
}

/** Angles and places of a pet that nothing holds up. */
interface LooseShape {
  readonly spine: readonly (readonly [number, number])[];
  readonly neck: readonly [number, number];
  readonly head: readonly [number, number];
  readonly front: readonly number[];
  readonly hind: readonly number[];
  readonly tail: readonly [number, number];
}

export const CAT: Build = {
  spine: 11.4, thigh: 3.9, shin: 3.8, foot: 1.5, paw: 1.8, fore: {}, thickLegs: 1, limbs: "paws", rests: "sitting",
  girth: 1, ruff: 1, neck: 1, neckLeans: 0.45, cranes: 0, steepest: 1.25, mane: null, horns: null, tusks: null, fleece: null, shell: null, disc: null, wings: null, tank: null, tendrils: 0, skull: 6, cheeks: 1,
  ear: { base: [-0.4, 3.4, 3.7], tip: [-0.6, 6.4, 1.1], wide: 3, narrow: 0.55, blend: 1.6 },
  snout: { from: [3.7, -1.7], to: [3.9, -1.9], wide: 2.5, narrow: 2.5 },
  eye: { wide: 1.95, tall: 2.2, apart: 0.5, down: 0.1, slit: true },
  tail: { bone: 1.5, size: [1.6, 1.5, 1.3, 0.95], shape: [0, 0, 0], keeps: 0, fluffs: 1, wags: false, hangs: null, curls: false, root: [-3.6, 1.7] },
  voice: "meow", stride: "cat", pants: false,
};

export const DOG: Build = {
  ...CAT, thigh: 4.2, shin: 4.1, skull: 5.7, voice: "woof", stride: "dog", pants: true,
  eye: { wide: 1.45, tall: 1.6, apart: 0.5, down: -0.05, slit: false },
  snout: { from: [3.4, -1.7], to: [6.7, -2.2], wide: 2.9, narrow: 1.8 },
};

/** Smoothly from one thickness to the next, along the tail. */
const along = (sizes: readonly number[]): number[] => Array.from({ length: TAIL_BONES }, (_, i) => {
  const at = (i / (TAIL_BONES - 1)) * (sizes.length - 1);
  const from = Math.min(sizes.length - 2, Math.floor(at));
  return mix(sizes[from]!, sizes[from + 1]!, smooth(at - from));
});

/** Ears that are spread, and not laid back, go this much further to the side for every cm forward. */
const SPREADS = 0.8;

/** Two joints for each ear: where it grows and its tip. `lies` is how far they are laid back. */
export function earJoints({ base, tip }: Pick<Ear, "base" | "tip">, head: Vec, ahead: Vec, side: Vec, lies = 0): Vec[] {
  const up = cross(side, ahead);
  const ear = (way: number): Vec[] => {
    const root = add(add(add(head, ahead, base[0]), up, base[1]), side, way * base[2]);
    return [root, add(add(add(root, ahead, tip[0] - lies), up, tip[1] - lies * 0.4 * Math.sign(tip[1])), side, way * (tip[2] + Math.max(0, -lies) * SPREADS))];
  };
  return [...ear(-1), ...ear(1)];
}

/** Bones one after another, each by its own angle: 0 hangs down, more points forward. */
export const limb = (top: Vec, lengths: readonly number[], angles: readonly number[]): Vec[] => lengths.reduce((joints, length, i) => [...joints, add(joints.at(-1)!, [Math.sin(angles[i]!), -Math.cos(angles[i]!), 0], length)], [top]);

/** The bends of a loose pet, by its own bones: hanging by the scruff, hanging with its hips behind it, and coming down with the front legs reaching for the floor. */
export const LOOSE: Record<LooseName, LooseShape> = {
  hang: { spine: [[-0.4, -13.6], [-1.8, -8.6], [-1, -3.4]], neck: [1, 3.4], head: [2.6, 4.4], front: [0.55, 1.1, 0.5], hind: [1.15, 0.05, 0.9], tail: [-0.7, 0.9] },
  dangle: { spine: [[-6.4, -7], [-2.7, -2.7], [2.6, -1]], neck: [1.2, 3], head: [2.6, 3.4], front: [0.3, -0.1, 0.2], hind: [0.25, -0.35, 0.1], tail: [-0.7, -0.1] },
  fall: { spine: [[-5.6, 0], [0, 0.8], [5.6, 0]], neck: [1.6, 2.9], head: [2.4, 3.7], front: [0.65, 0.35, 1.1], hind: [0.35, -0.75, 0.1], tail: [-1.9, -2.6] },
};

export const pairOf = (front: boolean): keyof Pair<unknown> => (front ? "front" : "hind");

/** The angles of a leg that nothing holds up. They are a cat's: a joint that bends the other way than hers has them the other way round. */
export function looseLeg(shape: LooseName, front: boolean, limbs: LimbKind): readonly number[] {
  const pair = pairOf(front);
  const angles = LOOSE[shape][pair];
  const [upper, lower, foot] = angles as [number, number, number];
  return LIMBS[limbs][pair].bends === LIMBS.paws[pair].bends ? angles : [lower, upper, foot];
}

/** One of them for one body, looking along x, with the middle of its weight at 0. */
function restingShape(body: Pick<Body, "spine" | "girth" | "bones" | "limbs" | "neck" | "ear" | "tail">, name: LooseName): Vec[] {
  const { spine, neck, head, tail } = LOOSE[name];
  const flat = ([x, y]: readonly [number, number], from: Vec = [0, 0, 0]): Vec => add(from, [x, y, 0]);
  const longer = body.spine / 11.4;
  const back = spine.map(([x, y]) => flat([x * longer, y * longer]));
  const nape = flat([neck[0] * body.neck, neck[1] * body.neck], back[CHEST]!);
  const skull = flat([head[0] * body.neck, head[1] * body.neck], nape);
  const legs = LEG.flatMap((leg) => limb(add(leg.front ? back[CHEST]! : back[HIP]!, [leg.front ? 0.5 : -0.5, -0.7, leg.side * 2.2 * body.girth]), body.bones[pairOf(leg.front)], looseLeg(name, leg.front, body.limbs)));
  const tailAngles = Array.from({ length: TAIL_BONES - 1 }, (_, i) => mix(...tail, i / (TAIL_BONES - 2)));
  const joints = [...back, nape, skull, ...earJoints(body.ear, skull, [1, 0, 0], [0, 0, 1]), ...limb(add(back[HIP]!, [-2.6, 0.6, 0]), tailAngles.map(() => body.tail.bone), tailAngles), ...legs];
  const middle = middleOfWeight(joints);
  return joints.map((joint) => minus(joint, middle));
}

/** Tail and legs are chains of bones, and bones do not stretch. */
const chainsOf = ({ tail, bones }: Pick<Body, "tail" | "bones">): Chain[] => [...Array.from({ length: TAIL_BONES - 1 }, (_, i): Chain => [TAIL + i, TAIL + i + 1, tail.bone]), ...LEG.flatMap(({ first, front }) => bones[pairOf(front)].map((length, i): Chain => [first + i, first + i + 1, length]))];

/** The legs the poses were made for, all bones together. */
const PLAIN_LEG = 9.2;
/** How high the middle of a plain cat's body is when it lies on its belly. */
const BELLY = 4.2;
/** How much of its length the back stands up when the pet is on its hind legs. All of it would be a pole. */
const UPRIGHT = 0.93;

/** From the middle of the hips or the chest down to where the leg is hung on, in cm. */
export const HANGS_UNDER = 0.7;
/** In these its feet are where such legs stand (limbs.ts). */
const STANDS: ReadonlySet<string> = new Set<PoseName>(["stand", "run", "sniff", "graze", "alert", "crane", "droop", "doze"]);

/** How high a pose holds the hips or the chest of this body. The poses were made for a plain cat. */
function heightsFor({ paw, limbs }: Build, [thigh, shin, foot]: readonly number[], pair: keyof Pair<unknown>, lowest: number, legs: number): (height: number) => number {
  const { straight, leans, rises } = LIMBS[limbs][pair];
  if (!isStiff(limbs)) return (height) => lowest + (height - BELLY) * legs * rises;
  // Its own weight presses it down a little. Paws that are bent anyway do not show it.
  const sinks = GRAVITY / SPRINGS[limbs].push;
  const standing = HANGS_UNDER + paw + foot! / hypot(1, leans) + (thigh! + shin!) * straight + sinks;
  return (height) => Math.min(standing, lowest + ((height - BELLY) / (POSES.stand.hip - BELLY)) * (standing - lowest));
}

/** So far down its chest gets while its hips are up, as a part of its back: on long legs it would hang there upside down. */
const STEEPEST = 0.75;
/** What it does instead of a pose that legs like these cannot take. */
const CANNOT_SIT: Partial<Record<PoseName, PoseName>> = { sit: "stand", wash: "stand", scratch: "stand", knead: "stand", crouch: "brace", carry: "brace", arch: "brace" };
const INSTEAD: Readonly<Record<Rest, Partial<Record<PoseName, PoseName>>>> = { sitting: {}, lying: CANNOT_SIT, standing: { ...CANNOT_SIT, loaf: "stand", sleep: "doze", sploot: "stand" } };

/** In these its nose is on the floor, however tall it is: so high is its head then, in cm. */
const NOSE_DOWN: Readonly<Record<string, number>> = { sniff: 8.6, graze: 10 };

/** Where the head is from the chest. */
function headFor(name: string, { headOut, headUp }: Pose, chest: number, { neck, neckLeans, cranes, tank, spine }: Build): Pick<Pose, "headOut" | "headUp"> {
  // Whatever the rest of it does: the glass is over the middle of its back.
  if (tank) return { headOut: -spine / 2, headUp: tank.over };
  if (name === "crane" && cranes) return { headOut, headUp: headUp * neck + cranes };
  const down = NOSE_DOWN[name];
  if (neck === 1 && name !== "graze") return { headOut, headUp };
  if (down === undefined) return { headOut: headOut * (1 + (neck - 1) * neckLeans), headUp: headUp * neck };
  const long = hypot(headOut, headUp) * Math.max(1, neck);
  const drop = Math.max(-long * 0.9, down - chest);
  return { headOut: Math.sqrt(long ** 2 - drop ** 2), headUp: drop };
}

const fullLegOf = ({ limbs, paw }: Build, bones: readonly number[], legs: number): number =>
  isStiff(limbs) ? bones.reduce((sum, length) => sum + length, HANGS_UNDER + paw) : 10.9 * legs;

/** Works out everything that follows from the sizes. */
export function bodyWith(kind: Build, changes: BuildChanges = {}): Body {
  const tail = { ...kind.tail, ...changes.tail };
  const build = { ...kind, ...changes, ear: { ...kind.ear, ...changes.ear }, snout: { ...kind.snout, ...changes.snout }, eye: { ...kind.eye, ...changes.eye }, tail: { ...tail, sizes: along(tail.size) } };
  const { thigh, shin, foot, fore, girth, spine, paw, neck, neckLeans, limbs } = build;
  const bones = { front: [fore.thigh ?? thigh, fore.shin ?? shin, fore.foot ?? foot], hind: [thigh, shin, foot] };
  const legs = (thigh + shin + foot) / PLAIN_LEG;
  const lowest = BELLY * girth;
  const hipAt = heightsFor(build, bones.hind, "hind", lowest, legs);
  const chestAt = heightsFor(build, bones.front, "front", lowest, legs);
  // On its hind legs it is the back that makes it tall, whatever the legs are like.
  const chestOf = (name: string, pose: Pose): number => {
    if (name === "rear") return hipAt(pose.hip) + spine * UPRIGHT;
    return isStiff(limbs) ? Math.max(chestAt(pose.chest), hipAt(pose.hip) - spine * STEEPEST) : chestAt(pose.chest);
  };
  const poseOf = (wanted: PoseName): Pose => {
    const name = INSTEAD[build.rests][wanted] ?? wanted;
    const pose = POSES[name];
    const chest = chestOf(name, pose);
    const under = STANDS.has(name) ? { front: LIMBS[limbs].front.under, hind: LIMBS[limbs].hind.under } : { front: 1, hind: 1 };
    return { ...pose, hip: hipAt(pose.hip), chest, front: pose.front * under.front, hind: pose.hind * under.hind, ...headFor(name, pose, chest, build) };
  };
  const built = { ...build, bones };
  return {
    ...built,
    legs,
    lowest,
    fullLeg: { front: fullLegOf(build, bones.front, legs), hind: fullLegOf(build, bones.hind, legs) },
    reach: spine / 2 + 7.3 + (neck - 1) * neckLeans * 4,
    landsAt: lowest + 6.8 * legs,
    thick: Array.from({ length: JOINTS }, (_, i) => (i <= CHEST ? lowest : i <= HEAD ? 5 : i < TAIL ? 1 : i < LEGS ? build.tail.sizes[i - TAIL]! : paw)),
    poses: Object.fromEntries(Object.keys(POSES).map((name) => [name, poseOf(name as PoseName)])) as Record<PoseName, Pose>,
    shapes: { hang: restingShape(built, "hang"), dangle: restingShape(built, "dangle"), fall: restingShape(built, "fall") },
    chains: chainsOf(built),
  };
}

/** Steeper than this it stands on two legs. */
const UPRIGHT_FROM = 1;
export const standsUp = ({ steepest }: Pick<Build, "steepest">): boolean => steepest > UPRIGHT_FROM;

/** The same body for whoever looks at it from the room, where it is `by` times as large. Its poses, its tail and its hair are its own affair, and stay as they are. */
export function enlarged(body: Body, by: number): Body {
  const { ear, snout, horns, wings } = body;
  const lengths = ["spine", "thigh", "shin", "foot", "paw", "girth", "skull", "lowest", "reach", "landsAt"] as const;
  const flat = ([ahead, up]: readonly [number, number]): readonly [number, number] => [ahead * by, up * by];
  return {
    ...body,
    ...(Object.fromEntries(lengths.map((name) => [name, body[name] * by])) as Pick<Body, (typeof lengths)[number]>),
    bones: { front: body.bones.front.map((length) => length * by), hind: body.bones.hind.map((length) => length * by) },
    fullLeg: { front: body.fullLeg.front * by, hind: body.fullLeg.hind * by },
    thick: body.thick.map((radius) => radius * by),
    chains: body.chains.map(([from, to, length]) => [from, to, length * by]),
    ear: { ...ear, base: scaled(ear.base, by), tip: scaled(ear.tip, by), wide: ear.wide * by, narrow: ear.narrow * by },
    snout: { from: flat(snout.from), to: flat(snout.to), wide: snout.wide * by, narrow: snout.narrow * by, ...(snout.trunk && { trunk: { to: flat(snout.trunk.to), narrow: snout.trunk.narrow * by } }), ...(snout.forked && { forked: snout.forked * by }) },
    wings: wings && { long: wings.long * by, sinks: wings.sinks * by },
    horns: horns && { base: scaled(horns.base, by), tip: scaled(horns.tip, by), wide: horns.wide * by, narrow: horns.narrow * by },
  };
}
