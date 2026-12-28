/** What is painted on the fur. Each coat lists its marks in the head's and the body's own directions; those you cannot see are left out. */
import { type Coat, DARK, LIGHT, type Mark, bodyOf } from "../engine/animals";
import { forwardOf, neckWays, sideOf } from "../engine/frame";
import { headFrame } from "../engine/headFrame";
import type { Pet } from "../engine/pet";
import { CHEST, HEAD, HIP, LEG, MIDDLE } from "../engine/skeleton";
import { UP, type Vec, add, between, cross, dot, minus, scaled, unit } from "../engine/vectors";
import { type Camera, facingUs } from "./camera";

export interface PlacedMark {
  /** The group of shapes it is painted on. */
  readonly group: "head" | "body" | "shell" | `leg${number}`;
  readonly from: Vec;
  readonly to: Vec;
  readonly wide: number;
  readonly narrow: number;
  readonly ink: number;
  readonly soft: number;
}

/** Turns a mark's own directions into ones in the room, on the side `way`. */
type Turn = (spot: Vec, way: 1 | -1) => Vec;

export function marksOf(pet: Pet, coat: Coat, camera: Camera): PlacedMark[] {
  return [...(coat.onHead ?? []).flatMap((mark) => headMarks(pet, mark, camera)), ...(coat.onBody ?? []).flatMap((mark) => bodyMarks(pet, mark, camera)), ...(coat.onNeck ?? []).flatMap((mark) => neckMarks(pet, mark, camera)), ...(coat.bands ?? []).flatMap((part) => legBands(pet, part)), ...(coat.nails ? nailMarks(pet, camera) : [])];
}

/** The mark on each side it is on, as far as we can see it: where it is from the middle of what it is painted on. */
function seenEnds({ from, to, both, isAlways }: Mark, turn: Turn, camera: Camera): [from: Vec, to: Vec][] {
  return (both ? [1, -1] as const : [1] as const)
    .map((way): [Vec, Vec] => [turn(from, way), turn(to, way)])
    .filter(([a, b]) => isAlways || facingUs(camera, unit(between(a, b, 0.5))) > -0.12);
}

const paintOf = ({ wide, narrow = wide, ink = DARK, soft = 0 }: Mark): Pick<PlacedMark, "wide" | "narrow" | "ink" | "soft"> => ({ wide, narrow, ink, soft });

function headMarks(pet: Pet, mark: Mark, camera: Camera): PlacedMark[] {
  const head = pet.joints[HEAD]!;
  const { up, side, ahead } = headFrame(pet);
  const turn: Turn = ([out, high, across], way) => add(add(scaled(ahead, out), up, high), side, across * way);
  return seenEnds(mark, turn, camera).map(([a, b]) => ({ group: "head", from: add(head, a), to: add(head, b), ...paintOf(mark) }));
}

function bodyMarks(pet: Pet, mark: Mark, camera: Camera): PlacedMark[] {
  const [hips, middle, chest] = [pet.joints[HIP]!, pet.joints[MIDDLE]!, pet.joints[CHEST]!];
  const { girth, spine, shell } = bodyOf(pet);
  const along = unit(minus(chest, hips));
  const side = sideOf(pet);
  const back = unit(cross(cross(along, UP), along));
  const turn: Turn = ([part, high, across], way) => add(add(scaled(along, Math.max(0, part - 1) * spine), back, high * girth), side, across * way * girth);
  const onSpine = (part: number): Vec => (part < 0.5 ? between(hips, middle, part * 2) : between(middle, chest, Math.min(1, part * 2 - 1)));
  return seenEnds(mark, turn, camera).map(([a, b]) => ({ group: shell ? "shell" : "body", from: add(onSpine(mark.from[0]), a), to: add(onSpine(mark.to[0]), b), ...paintOf(mark) }));
}

function neckMarks(pet: Pet, mark: Mark, camera: Camera): PlacedMark[] {
  const [chest, head] = [pet.joints[CHEST]!, pet.joints[HEAD]!];
  const { back } = neckWays(pet);
  const side = sideOf(pet);
  const turn: Turn = ([, behind, across], way) => add(scaled(back, behind), side, across * way);
  return seenEnds(mark, turn, camera).map(([a, b]) => ({ group: "body", from: add(between(chest, head, mark.from[0]), a), to: add(between(chest, head, mark.to[0]), b), ...paintOf(mark) }));
}

/** Wider than any leg, in cm: it is only painted where the leg is. */
const BAND = 4.5;
const ACROSS: Vec = [1, 0, 0];

/** One ring round each leg, `part` of the way from the knee down to the heel. From here it is a stripe straight across. */
const legBands = ({ joints }: Pet, part: number): PlacedMark[] => LEG.map(({ first }, i) => {
  const [knee, heel] = [joints[first + 1]!, joints[first + 2]!];
  const along = unit(minus(heel, knee));
  const across = unit(add(ACROSS, along, -dot(ACROSS, along)));
  const at = between(knee, heel, part);
  return { group: `leg${i}`, from: add(at, across, -BAND), to: add(at, across, BAND), wide: 0.5, narrow: 0.5, ink: DARK, soft: 0 };
});

/** Three nails round the front of each foot: how far round from its middle, in radians. */
const NAILS = [-0.75, 0, 0.75];

const nailMarks = (pet: Pet, camera: Camera): PlacedMark[] => LEG.flatMap(({ first }, i) => {
  const { paw } = bodyOf(pet);
  const foot = add(pet.joints[first + 3]!, UP, -paw * 0.55);
  return NAILS.map((round) => add(scaled(forwardOf(pet), Math.cos(round)), sideOf(pet), Math.sin(round)))
    .filter((way) => facingUs(camera, way) > -0.2)
    .map((way): PlacedMark => ({ group: `leg${i}`, from: add(foot, way, paw * 1.15), to: add(add(foot, way, paw * 1.15), UP, 0.35), wide: 0.55, narrow: 0.5, ink: LIGHT, soft: 0 }));
});
