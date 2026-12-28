/**
 * Several pets in one room. Each lives its own life (step.ts). This notices when some of them could do
 * something together, gives each its part of it, and lets go of them when it is over or when something
 * comes in between. Now and then something happens to all of them (surprises/), and to one that is alone too.
 */
import { type Alarm, type Held, heldNow, lookThere, stepAlarm, thrownNow } from "./alarm";
import { bodyOf } from "./animals";
import { type Cage, lower, newCage, release, roomOfWool, roomWith, stepCage } from "./cage";
import { type Crowding, goOwnWay, makeRoom } from "./crowding";
import { isItself, setPlan } from "./ideas";
import { moveToys } from "./kicks";
import { type Mate, type Pet, chance, pickBetween } from "./pet";
import { roomOfPet, roomRoundWool } from "./pens";
import { type Perch, endPerch, findPerch, nextRide, roomWithSeat, stepPerch } from "./perching";
import { movePoint } from "./pointer";
import { canVisit } from "./places";
import { isReady, stageOf, surfaceOf } from "./ready";
import { type Cast, GROUP_SCENES, type GroupScene, HELLO, type PairScene, SCENES, type Scene, averageSize } from "./scenes";
import { borrowToy, wantsOthersIn } from "./sharing";
import { HEAD, STEP } from "./skeleton";
import { beScared } from "./sounds/horror";
import { type Heard, type Hearing, newHearing } from "./sounds/listeners";
import { react } from "./sounds/react";
import { stepPet } from "./step";
import { type Surprise, type SurpriseName, newSurprise, pickSurprise, stepSurprise } from "./surprises";
import { type Place, castAt, pickPlace, worldAt } from "./surprises/place";
import type { Surface, World } from "./surfaces";
import { apart } from "./together";
import { hypot } from "./vectors";

interface Meeting {
  /** Each is with the one before it, and the first with the second. */
  readonly cast: Cast;
  readonly scene: Scene;
  /** Which part they are in, and for how long. */
  part: number;
  t: number;
}

/** What two pets have been through. */
interface Bond extends Crowding {
  hasMet: boolean;
  /** They leave each other alone until then. */
  nextAt: number;
  last: string;
}

export interface Company {
  pets: Pet[];
  t: number;
  meetings: Meeting[];
  readonly bonds: Map<string, Bond>;
  /** Whoever wants to be left alone, and until when. */
  readonly aloneUntil: Map<Pet, number>;
  /** From then on all of them do something together, as soon as they can. */
  groupAt: number;
  /** From then on one of them plays with a toy of another one, as soon as it can. */
  borrowAt: number;
  /** Something that happens to all of them right now. */
  surprise: Surprise | null;
  /** Where that is, when there are several screens. */
  place: Place | null;
  surpriseAt: number;
  /** The ones there have been, the newest first. */
  seen: readonly SurpriseName[];
  /** One of them that sits on another one (perching.ts), and from when on there may be the next. */
  perch: Perch | null;
  rideAt: number;
  /** What they are locked in, or about to be (cage.ts). */
  cage: Cage | null;
  /** Something sudden that they look at. */
  alarm: Alarm | null;
  alarmAt: number;
  readonly hearing: Hearing;
  /** What you held a step ago. */
  held: Held;
  /** For what no single one of them decides. */
  seed: number;
}

export function newCompany(pets: Pet[]): Company {
  const by = { seed: pets[0]?.seed ?? 0 };
  return { pets, t: 0, meetings: [], bonds: new Map(), aloneUntil: new Map(), groupAt: FIRST_GROUP_AFTER, borrowAt: wantsOthersIn(by), surprise: null, place: null, surpriseAt: pickBetween(by, FIRST_SURPRISE.least, FIRST_SURPRISE.most), seen: [], perch: null, rideAt: FIRST_RIDE_AFTER, cage: null, alarm: null, alarmAt: -Infinity, hearing: newHearing(), held: [], seed: by.seed };
}

/** Seconds between two looks at who is near whom. */
const LOOKS_EVERY = 0.5;
/** They need a moment to arrive before they say hello. */
const FIRST_MEETS_AFTER = 1.5;
/** Seconds that two of them go their own ways after a scene. */
const LEAST_APART = 9;
const MOST_APART = 24;
/** And that each of them wants to be left alone by everybody, for each of the others there are: ten pets are 45 pairs, and somebody would always be calling. */
const LEAST_ALONE = 5;
const MOST_ALONE = 12;
/** Seconds until all of them do something together, the first time and after that. They say hello to each other first. */
const FIRST_GROUP_AFTER = 45;
const LEAST_BETWEEN_GROUPS = 170;
const MOST_BETWEEN_GROUPS = 340;
/** They have to know each other before one sits on the other. */
const FIRST_RIDE_AFTER = 40;
/** This long nothing else begins, so that everybody is free; then it was not to be. */
const GATHERS_FOR = 25;
/** From this many on they are a group. */
const GROUP = 3;

/** A tornado does not come in the middle of a song. It does not wait for the end of the whole playlist either, in seconds. */
const WAITS_FOR_MUSIC = 600;
const hasMusic = ({ pets }: Company): boolean => pets.some(({ music }) => music?.isLively);

/** Seconds until something happens to them, the first time and after that. */
const FIRST_SURPRISE = { least: 150, most: 300 } as const;
const TRIES_AGAIN_IN = 8;
const BETWEEN_SURPRISES = { least: 420, most: 960 } as const;

/** Something went wrong with a part that is not over by now. */
const LONGEST_PART = 18;

/** Moves all of them on by STEP seconds. */
export function stepCompany(company: Company, outside: World): void {
  const { pets } = company;
  if (company.cage && stepCage(company.cage, pets, outside)) loseCage(company);
  const world = roomWith(company.cage, outside);
  if (world.depth) {
    endSurprise(company);
    company.alarm = null;
    if (pets.length > 1) walkInLine(company);
  }
  const isCalm = !world.depth && !isCatching(company.cage) && !beSurprised(company, world) && !beAlarmed(company, world) && !beScared(company, world);
  if (isCalm && pets.length > 1) liveTogether(company, world);
  ride(company, world, !isCalm);
  for (const pet of pets) stepPet(pet, roomWithSeat(company.perch, pet, roomOfPet(pet, world)), roomRoundWool(pet, roomOfWool(pet, company.cage, outside)));
  if (!world.depth) moveToys(pets);
  company.t += STEP;
}

/** One of them on the back of another one, if it has wings and there is nothing better to do. */
function ride(company: Company, world: World, isDisturbed: boolean): void {
  const { perch, pets } = company;
  if (perch) {
    if (pets.includes(perch.rider) && pets.includes(perch.host)) {
      if (stepPerch(perch, world, isDisturbed)) return;
    } else endPerch(perch);
    company.perch = null;
    company.rideAt = company.t + nextRide(company);
  } else if (!isDisturbed && company.t > company.rideAt) {
    company.rideAt = company.t + TRIES_AGAIN_IN;
    company.perch = findPerch(pets, world);
  }
}

/** While it comes down for them there is nothing else. */
const isCatching = (cage: Cage | null): boolean => cage?.part === "comes" || cage?.part === "falls";

/** A cage comes down for them. */
export function lockIn(company: Company, world: World): void {
  endSurprise(company);
  company.alarm = null;
  endMeetings(company);
  if (company.cage) lower(company.cage);
  else company.cage = newCage(company.pets.map(({ size }) => size), world, false);
}

export function letOut(company: Company): void {
  if (company.cage) release(company.cage, company.pets);
}

/** They have earned a quiet moment before a tornado comes. */
export function loseCage(company: Company): void {
  company.cage = null;
  company.surpriseAt = Math.max(company.surpriseAt, company.t + FIRST_SURPRISE.least);
}

/** True while they look at something sudden, or run after it. */
function beAlarmed(company: Company, world: World): boolean {
  const thrown = thrownNow(company.held, company.pets);
  company.held = heldNow(company.pets);
  if (thrown) raise(company, thrown);
  if (company.alarm && stepAlarm(company.alarm, company.pets, world)) company.alarm = null;
  return company.alarm !== null;
}

function raise(company: Company, alarm: Alarm): void {
  company.alarm = alarm;
  company.alarmAt = company.t;
  endMeetings(company);
}

/** Something moved over there all of a sudden. They look, unless they have just looked. */
export function notice(company: Company, x: number, y: number): void {
  if (company.alarm || company.surprise || company.t < company.alarmAt + CALMS_DOWN) return;
  raise(company, lookThere(x, y));
}

/** The computer plays something, and they hear it (sounds/). A tornado is louder. */
export function hear(company: Company, heard: Heard, world: World): void {
  if (world.depth || company.surprise || isCatching(company.cage)) return;
  react(company, heard, roomWith(company.cage, world), () => {
    company.alarm = null;
    endMeetings(company);
  });
}

/** In seconds: whoever is alarmed all the time soon looks at nothing any more. */
const CALMS_DOWN = 14;

function endMeetings(company: Company): void {
  for (const { cast } of company.meetings) cast.forEach(leave);
  company.meetings = [];
}

/** True while something happens that is more interesting than anything else. */
function beSurprised(company: Company, world: World): boolean {
  // Nothing large enough to surprise all of them fits through the bars, and one horror at a time is enough.
  if (company.cage || (company.hearing.horror && !company.surprise)) return false;
  if (!company.surprise && company.t >= company.surpriseAt + (hasMusic(company) ? WAITS_FOR_MUSIC : 0)) surprise(company, world);
  if (company.surprise && stepSurprise(company.surprise, castAt(company.place, company.pets), worldAt(company.place, world), company)) endSurprise(company);
  return company.surprise !== null;
}

/** Lets something happen now: this, or whatever has not been there for the longest time. Not while one of them calls you. */
export function surprise(company: Company, world: World, name?: SurpriseName): void {
  if (world.depth || company.surprise || company.cage) return;
  company.surpriseAt = company.t + pickBetween(company, BETWEEN_SURPRISES.least, BETWEEN_SURPRISES.most);
  if (company.pets.some(({ mood }) => mood === "calling")) return;
  const next = name ?? pickSurprise(company.seen, company);
  const place = (company.place = pickPlace(company.pets, world));
  company.surprise = newSurprise(next, castAt(place, company.pets), worldAt(place, world), company);
  if (!company.surprise) {
    // Nobody is free for it: soon, then.
    company.surpriseAt = company.t + TRIES_AGAIN_IN;
    return;
  }
  company.seen = [next, ...company.seen];
  company.alarm = null;
  endMeetings(company);
}

function endSurprise(company: Company): void {
  if (!company.surprise) return;
  company.surprise = company.place = null;
  for (const pet of company.pets) pet.goal = null;
}

function liveTogether(company: Company, world: World): void {
  company.meetings = company.meetings.filter((meeting) => goOn(company, meeting, world));
  if (Math.floor(company.t / LOOKS_EVERY) === Math.floor((company.t - STEP) / LOOKS_EVERY)) return;
  for (const pet of company.pets) pet.others = company.pets.filter((other) => other !== pet).map(({ x, floor }) => ({ x, floor }));
  // To music they do things together too, and that is not decided here (sounds/numbers.ts).
  const isPlaying = !company.pets.some(({ music }) => music);
  if (isPlaying && company.t > company.borrowAt && borrowToy(company.pets.filter(isReady), company, world)) company.borrowAt = company.t + wantsOthersIn(company);
  const isGathering = isPlaying && company.pets.length >= GROUP && company.t > company.groupAt;
  if (isGathering && gather(company, world)) return;
  pairUp(company, world, isPlaying && !isGathering);
}

/** Two that have not seen each other for a while do something together, if there is time for that now. The others get out of each other's way. */
function pairUp(company: Company, world: World, hasTime: boolean): void {
  company.pets.forEach((one, i) => company.pets.slice(i + 1).forEach((other) => {
    const bond = bondOf(company, one, other);
    if (hasTime && isSociable(company, one) && isSociable(company, other) && company.t >= bond.nextAt) bringTogether(company, one, other, bond, world);
    else if (!company.meetings.some(({ cast }) => cast.includes(one) && cast.includes(other))) makeRoom(one, other, bond, LOOKS_EVERY, world);
  }));
}

const isSociable = ({ aloneUntil, t }: Company, pet: Pet): boolean => isReady(pet) && t >= (aloneUntil.get(pet) ?? 0);

/** Everybody who is free and in the same place, when that is enough of them. True when something came of it. */
function gather(company: Company, world: World): boolean {
  const [first] = company.pets;
  const nextGroup = (): number => company.t + pickBetween(first!, LEAST_BETWEEN_GROUPS, MOST_BETWEEN_GROUPS);
  const ready = company.pets.filter(isReady);
  const cast = largest(ready.map((pet) => ready.filter((one) => surfaceOf(one, world) === surfaceOf(pet, world))));
  const scene = cast.length >= GROUP ? pickGroupScene(cast, world) : undefined;
  if (scene) {
    company.groupAt = nextGroup();
    begin(company, scene, inOrder(cast, world), world);
    return true;
  }
  if (cast.length) callOver(ready, surfaceOf(cast[0]!, world), world);
  if (company.t > company.groupAt + GATHERS_FOR) company.groupAt = nextGroup();
  return false;
}

const largest = (casts: readonly Pet[][]): Pet[] => casts.reduce((most, cast) => (cast.length > most.length ? cast : most), []);

/** Those who are somewhere else come to where most of them are, and wait there for the others. */
function callOver(ready: readonly Pet[], place: Surface | undefined, world: World): void {
  if (!place) return;
  for (const pet of ready) {
    if (surfaceOf(pet, world) !== place && canVisit(pet, world, place)) setPlan(pet, [{ do: "travel", to: place.id }, { do: "rest", for: 6 }]);
  }
}

/** The one nearest to an end comes last: the first has the longest way in front of it, and the others behind it. */
function inOrder(cast: Cast, world: World): Cast {
  const { from, to } = stageOf(cast[0]!, world);
  const middle = cast.reduce((sum, { x }) => sum + x, 0) / cast.length;
  const way = middle < (from + to) / 2 ? 1 : -1;
  return [...cast].sort((one, other) => (other.x - one.x) * way);
}

function pickGroupScene(cast: Cast, world: World): GroupScene | undefined {
  const { from, to } = stageOf(cast[0]!, world);
  const possible = GROUP_SCENES.filter(({ each }) => to - from >= each * averageSize(cast) * cast.length);
  return possible[Math.floor(chance(cast[0]!) * possible.length)];
}

function begin(company: Company, scene: Scene, cast: Cast, world: World): void {
  const meeting: Meeting = { cast, scene, part: -1, t: 0 };
  company.meetings.push(meeting);
  beginNextPart(meeting, world);
}

function bondOf({ bonds, t }: Company, one: Pet, other: Pet): Bond {
  const name = [one.kind, other.kind].sort().join("+");
  let bond = bonds.get(name);
  if (!bond) bonds.set(name, (bond = { hasMet: false, nextAt: t + FIRST_MEETS_AFTER, last: "", crowded: 0 }));
  return bond;
}

function bringTogether(company: Company, first: Pet, second: Pet, bond: Bond, world: World): void {
  const [one, other] = chance(first) < 0.5 ? [first, second] : [second, first];
  const [here, there] = [surfaceOf(one, world), surfaceOf(other, world)];
  if (!here || !there) return;
  if (here !== there) {
    bond.nextAt = company.t + LOOKS_EVERY * 8;
    // Goes to see the other one. What they do is decided when it is there.
    if (canVisit(one, world, there)) setPlan(one, [{ do: "travel", to: there.id }, { do: "rest", for: 2 }]);
    return;
  }
  const scene = pickScene(one, other, bond, world);
  if (!scene) return;
  Object.assign(bond, { hasMet: true, last: scene.name, crowded: 0 });
  begin(company, scene, [one, other], world);
}

function pickScene(one: Pet, other: Pet, { hasMet, last }: Bond, world: World): PairScene | undefined {
  const possible = (hasMet ? SCENES.filter(({ name }) => name !== last) : [HELLO]).filter((scene) => hasRoom(one, other, scene, world));
  const weights = possible.map((scene) => scene.weight(one, other));
  let left = chance(one) * weights.reduce((sum, weight) => sum + weight, 0);
  return possible.find((_, i) => weights[i]! > 0 && (left -= weights[i]!) <= 0);
}

/** Two bodies fit on this side of the other one, and whatever the scene needs behind it. */
function hasRoom(one: Pet, other: Pet, { beyond = 0 }: PairScene, world: World): boolean {
  const { from, to } = stageOf(one, world);
  const side = other.x >= one.x ? 1 : -1;
  const [near, far] = [other.x - side * apart(one, bodyOf(other), 14), other.x + side * beyond];
  return Math.min(near, far) >= from && Math.max(near, far) <= to;
}

const mateOf = (pet: Pet): Mate => ({ kind: pet.kind, x: pet.x, vx: pet.vx, reach: bodyOf(pet).reach, head: pet.joints[HEAD]! });

const mateIn = (cast: Cast, i: number): Mate => mateOf(cast[i ? i - 1 : 1]!);

/** False when there is no next one. */
function beginNextPart(meeting: Meeting, world: World): boolean {
  const { cast, scene } = meeting;
  const part = scene.parts[++meeting.part]?.(cast, stageOf(cast[0]!, world));
  if (!part) return false;
  meeting.t = 0;
  cast.forEach((pet, i) => {
    const plan = part[i];
    if (!plan) return;
    pet.mate = mateIn(cast, i);
    setPlan(pet, plan);
  });
  return true;
}

/** Has done its part, and waits. One that does not know yet has nothing to do. */
const isWaiting = ({ mate, plan }: Pet): boolean => !mate || !plan.length || plan[0]!.do === "waitFor";

/** Moves a meeting on. False when it is over, one way or the other. */
function goOn(company: Company, meeting: Meeting, world: World): boolean {
  const { cast } = meeting;
  meeting.t += STEP;
  const isCutShort = isDisturbed(company, meeting);
  if (isCutShort || (cast.every(isWaiting) && !beginNextPart(meeting, world))) {
    cast.forEach(leave);
    partWays(company, cast);
    if (!isCutShort) for (const pet of cast) goOwnWay(pet, world);
    return false;
  }
  cast.forEach((pet, i) => {
    if (pet.mate) pet.mate = mateIn(cast, i);
  });
  return true;
}

/** Whoever was in it together has seen enough of each other for a while. */
function partWays(company: Company, cast: Cast): void {
  const others = company.pets.length - 1;
  for (const pet of cast) company.aloneUntil.set(pet, company.t + others * pickBetween(pet, LEAST_ALONE, MOST_ALONE));
  cast.forEach((one, i) => cast.slice(i + 1).forEach((other) => {
    bondOf(company, one, other).nextAt = company.t + pickBetween(one, LEAST_APART, MOST_APART);
  }));
}

/** You took one of them, one fell off, or something matters more. */
function isDisturbed({ pets }: Company, { cast, t }: Meeting): boolean {
  const standing = cast.filter(({ inAir }) => !inAir);
  const areApart = standing.some(({ floor }) => Math.abs(floor - standing[0]!.floor) > 1);
  return areApart || t > LONGEST_PART || cast.some((pet) => !pets.includes(pet) || !isItself(pet) || pet.news !== null || pet.mood === "calling" || pet.plan[0]?.do === "land");
}

/** Back to its own life. What is not about the other one it finishes: a jump, or getting up after a fall. */
function leave(pet: Pet): void {
  if (!pet.mate) return;
  pet.mate = null;
  if (!pet.inAir && !pet.loose && pet.plan[0]?.do !== "land") pet.plan = [];
}

/** From one to the next, in cm, when they follow your pointer. */
const IN_LINE = 36;

/** The first follows your pointer, and each of the others the one before it. */
function walkInLine(company: Company): void {
  endMeetings(company);
  company.pets.slice(1).forEach((pet, i) => {
    const ahead = company.pets[i]!;
    const [dx, dz] = [pet.point.x - ahead.x, pet.point.z - ahead.z];
    const far = hypot(dx, dz) || 1;
    const gap = (IN_LINE * (pet.size + ahead.size)) / 2;
    if (far > gap) movePoint(pet, { x: ahead.x + (dx / far) * gap, z: ahead.z + (dz / far) * gap });
  });
}
