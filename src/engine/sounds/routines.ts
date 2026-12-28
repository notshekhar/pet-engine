/** What there is to do to music besides dancing on the spot. All of it is on the beat, and all of it on four paws. */
import { isTurned } from "../actions";
import { YOU, facing, nearPaw, puff, wayOf } from "../expressions";
import { type Family, familyOf } from "../families";
import { homeOf } from "../frame";
import { type PetKind, bodyOf } from "../animals";
import type { Pet, Want } from "../pet";
import { somewhere } from "../places";
import { roomOf } from "../surfaces";
import { mix } from "../vectors";
import { type Now, hop, toMusic } from "./dance";
import { lifted, pulse, sideOn } from "./moves";

/** In cm a second: to a soft song, and to a loud one. */
const STRUTS = { soft: 18, loud: 34 } as const;

/** Three beats it walks, and on the fourth it stops to be looked at. Its head goes with every step. */
const strut = toMusic(10, (pet, want, { beat, part, count, energy }, action, world) => {
  action.x ??= somewhere(pet, world, 45, 130);
  const far = action.x - pet.x;
  if (Math.abs(far) < 4) return true;
  pet.yawGoal = facing(Math.sign(far), 0.4);
  Object.assign(want, { isHappy: true, nod: -pulse(part) * 0.2 });
  if (count % 4 === 3) Object.assign(want, { look: YOU, dip: 0.7 + pulse(part) * 0.7, tilt: sideOn(Math.floor(beat / 4)) * 0.26 });
  else if (isTurned(pet)) want.speed = mix(STRUTS.soft, STRUTS.loud, energy);
});

/** It walks forwards, and gets there backwards. */
const BACKS_AT = 24;
const NEAR_THE_END = 8;

const moonwalk = toMusic(7, (pet, want, { part, count }, action, world) => {
  const [from, to] = roomOf(pet, world);
  // Its back is where there is more room.
  action.way ??= pet.x > (from + to) / 2 ? 1 : -1;
  pet.yawGoal = facing(action.way, 0.2);
  const left = action.way > 0 ? pet.x - from : to - pet.x;
  Object.assign(want, { isHappy: true, nod: -pulse(part) * 0.22, eyes: 0.5 });
  if (left < NEAR_THE_END || count >= 12) {
    // And? Did you see that?
    action.hitAt ??= action.t;
    pet.yawGoal = facing(action.way, 0.9);
    Object.assign(want, { look: YOU, tilt: 0.3, eyes: 1 });
    return action.t > action.hitAt + 1.4;
  }
  if (isTurned(pet)) want.speed = -BACKS_AT;
});

/** Once round in so many beats, one to stand, and all the way back. On long or heavy legs that takes twice as long. */
const TURNS_IN = 4;

const whirl = toMusic(20, (pet, want, { part, count, beat }, action) => {
  if (action.t === 0) pet.yawGoal = facing(wayOf(pet), 0.8);
  action.yaw ??= pet.yawGoal;
  action.way ??= wayOf(pet);
  const turnsIn = TURNS_IN * (bodyOf(pet).rests === "sitting" ? 1 : 2);
  const beats = count + part;
  const there = Math.min(1, beats / turnsIn);
  const back = Math.min(1, Math.max(0, (beats - turnsIn - 1) / turnsIn));
  pet.yawGoal = action.yaw + action.way * Math.PI * 2 * (there - back);
  Object.assign(want, { isHappy: true, dip: 0.5 + pulse(part) * 0.7, nod: 0.1, tilt: sideOn(beat) * 0.12 });
  if (there === 1 && back === 0) want.look = YOU;
  return back === 1;
});

/** All four off the floor on every other beat, and it comes down looking the other way. A rabbit twists in the air. */
const pogo = toMusic(7, (pet, want, { beat, part, isNew, energy }, action) => {
  if (action.t === 0) pet.yawGoal = facing(wayOf(pet), 0.95);
  Object.assign(want, { look: YOU, isHappy: true });
  const isUp = beat % 2 === 0;
  if (isUp && isNew) {
    hop(pet, energy);
    pet.yawGoal = facing(wayOf(pet), 0.95 + sideOn(beat / 2) * 0.45);
  }
  if (pet.inAir && familyOf(pet) === "nibbler") Object.assign(want, { wiggle: Math.sin(part * Math.PI * 2) * 3.4, shake: Math.sin(part * Math.PI * 2) * -0.6 });
  if (!isUp) Object.assign(want, { pose: "crouch", dip: 0.6 });
});

/** What comes out when they sing along. Not one of them hits the note. */
const SINGS: Record<Family, readonly string[]> = {
  cat: ["mrraaaow", "meeeow", "mraaa-ow"],
  bigCat: ["rooaaar", "rrraaaow", "grraaa"],
  dog: ["awoooo", "aroooo", "wooo-oof"],
  fox: ["yip-yip-yip", "aaaooow", "yaaap"],
  nibbler: ["squeeeak", "eek-eek-eeek"],
  bear: ["mmmrooh", "aaarrm", "hoooom"],
  horse: ["neeeigh", "hiii-hihi", "brrr-rrr"],
  herd: ["mmmmmm", "hoooo", "laaa"],
  pig: ["oiiiink", "wheee-eek", "snrk-snrk"],
  elephant: ["toooot", "PRAAAH", "toot-toot"],
  capybara: ["wheeep", "wheep-wheep", "mmmmm"],
  reptile: ["chik-chik-chik", "chiiik", "hfff"],
};
const SINGS_ITSELF: Partial<Record<PetKind, readonly string[]>> = {
  cow: ["moooooo", "muuuh", "moo-moo"], sheep: ["baaaaa", "meeeh", "baa-baa"], zebra: ["kwa-haaa", "kwa-kwa-kwa"], giraffe: ["hummmm", "hmmm-hmm"], koala: ["groooonk", "gronk-gronk", "hmmmm"], strider: ["hoooooom", "ooooom"],
};
/** One line is so many beats long, and in the last one it breathes. Without a beat to go by they are long ones. */
const LINE = { lively: 4, calm: 2 } as const;

/** Its nose up, its eyes closed, and with all its heart. */
const sing = toMusic(9, (pet, want, { beat, part, count, isNew, isLively }, action) => {
  if (action.t === 0) pet.yawGoal = facing(wayOf(pet), 0.6);
  const line = isLively ? LINE.lively : LINE.calm;
  const inLine = (count % line) + part;
  const isBreathing = inLine > line - (isLively ? 1 : 0.4);
  want.pose = "sit";
  if (isBreathing) return void Object.assign(want, { look: YOU, isHappy: true, nod: 0.05 });
  Object.assign(want, { nod: 0.5 + pulse(part) * 0.1, eyes: 0, mouth: 0.6 + pulse(part) * 0.2, ears: 0.4, lean: sideOn(beat) * Math.sin(part * Math.PI) * 0.7 });
  if (!isNew || count % line) return;
  const words = SINGS_ITSELF[pet.kind] ?? SINGS[familyOf(pet)];
  puff(pet, words[Math.floor(count / line) % words.length]!);
});

/** How high it lifts the foot, in cm. */
const STAMPS_FROM = 6;
function stampingFoot(pet: Pet, { beat, part, isNew }: Now): NonNullable<Want["paws"]>[number] {
  const isThumper = familyOf(pet) === "nibbler";
  const leg = isThumper ? nearPaw(pet) + 2 : beat % 2;
  if (isNew) hits(pet, isThumper ? leg : 1 - leg);
  return lifted(pet, leg, part, STAMPS_FROM);
}
function hits(pet: Pet, leg: number): void {
  const [x, , z] = homeOf(pet, leg);
  pet.puffs.push({ says: "hit", x, y: pet.floor, z, t: 1.2, way: 0 });
}

/** One foot after the other, and the floor should feel it. A rabbit has one foot for that. */
const stomp = toMusic(8, (pet, want, now, action) => {
  if (action.t === 0) pet.yawGoal = facing(wayOf(pet), 0.8);
  Object.assign(want, { look: YOU, lean: sideOn(now.beat) * -0.9, nod: -pulse(now.part) * 0.2, dip: 0.3 + pulse(now.part) * 0.6, paws: [stampingFoot(pet, now)] });
  if (familyOf(pet) === "nibbler") want.pose = "sit";
});

/** The floor is a drum: both front paws, one after the other, twice on every beat, and a roll at the end of the line. */
const drum = toMusic(8, (pet, want, { beat, part }, action) => {
  if (action.t === 0) pet.yawGoal = facing(wayOf(pet), 0.95);
  const strokes = beat % 4 === 3 ? 3 : 2;
  const stroke = (beat + part) * strokes;
  const leg = Math.floor(stroke) % 2;
  Object.assign(want, { pose: "sit", isHappy: true, eyes: beat % 8 < 5 ? 0.35 : 1, look: YOU, nod: -0.12 - pulse(part) * 0.14, tilt: sideOn(Math.floor(beat / 4)) * 0.22 });
  if (action.t > 0.5) want.paws = [lifted(pet, leg, stroke % 1, 3.6)];
});

/** Lies down for this one. Only its ears are still dancing, and a toe. */
const listenIn = toMusic(9, (pet, want, { beat, part }, action) => {
  if (action.t === 0) pet.yawGoal = facing(wayOf(pet), 0.7);
  Object.assign(want, { pose: "loaf", isHappy: true, eyes: 0, ears: Math.max(0, pulse(part)) * 0.4, tilt: sideOn(Math.floor(beat / 2)) * 0.2, nod: -Math.max(0, pulse(part)) * 0.08 });
  if (bodyOf(pet).rests === "standing") want.pose = "droop";
});

export const ROUTINES = { strut, moonwalk, whirl, pogo, sing, stomp, drum, listenIn };
