/** What the animals from other planets do, and nobody from here would: put up a neck like a periscope, taste a friend, knock on the ground. */
import { type Act, isTurned } from "./actions";
import { bodyOf } from "./animals";
import { YOU, facing, nearPaw, puff, wayOf } from "./expressions";
import { homeOf } from "./frame";
import type { Action, Look, Pet, Want } from "./pet";
import { roomOf } from "./surfaces";
import { UP, add, during } from "./vectors";

/** Says something once, `at` so many seconds. */
function saysAt(pet: Pet, action: Action, at: number, word: string): void {
  if (action.isDone || action.t < at) return;
  action.isDone = true;
  puff(pet, word);
}
const farOff = (pet: Pet, side: number, up = 26): Look => ({ x: pet.x + side * 90, y: pet.floor + up, z: pet.z + 40 });

/** In and out, so many times a second. */
const FLICKS = 2.6;
/** Its tongue: out quickly, a moment in the air, and in again. Then there is something to think about. */
export const flicksTongue = (t: number): number => (t % 1.5 < 2 / FLICKS ? Math.max(0, Math.sin(t % 1.5 * FLICKS * Math.PI * 2)) : 0);

/** Nothing has happened. Up goes its neck all the same: this way, that way, you, and down again as if nobody had seen it. */
const crane: Act = (pet, action, want) => {
  const { t } = action;
  const way = wayOf(pet);
  if (t === 0) pet.yawGoal = facing(way, 0.5);
  want.pose = t < 4.6 ? "crane" : "stand";
  want.look = t < 1.6 ? farOff(pet, way) : t < 3.2 ? farOff(pet, -way) : YOU;
  want.eyes = 1.25;
  if (t > 1 && t < 4) want.mouth = flicksTongue(t);
  saysAt(pet, action, 0.5, "?");
  return t > 5.4;
};

/** What does the air taste of today? */
const tasteAir: Act = (pet, action, want) => {
  const { t } = action;
  if (t === 0) pet.yawGoal = facing(wayOf(pet), 0.45);
  Object.assign(want, { look: farOff(pet, wayOf(pet), 14), mouth: t < 3.6 ? flicksTongue(t) : 0, nod: 0.1 + Math.sin(t * 2) * 0.05, tilt: Math.sin(t * 1.4) * 0.2 });
  if (t > 3.6) Object.assign(want, { look: YOU, eyes: 0.6 });
  saysAt(pet, action, 3.8, "hm. rain.");
  return t > 5.2;
};

/** That is how it finds out who somebody is. It does not ask first. */
const tasteFriend: Act = (pet, action, want) => {
  const { mate } = pet;
  if (!mate) return true;
  const { t } = action;
  const [x, y, z] = mate.head;
  pet.yawGoal = facing(mate.x - pet.x);
  want.look = { x, y, z };
  // As high as that one's face is, if its neck gets there.
  want.pose = y - pet.floor > 9 ? "crane" : "stand";
  want.mouth = t > 0.7 && t < 3.4 ? flicksTongue(t) : 0;
  if (t > 3.4) Object.assign(want, { eyes: 0.5, tilt: 0.24 });
  saysAt(pet, action, 3.5, "salty.");
  return t > 4.6;
};

/** They have been folded for hours. Out, a shiver from the shoulders to the tips, and back they go. */
const airWings: Act = (pet, action, want) => {
  const { t } = action;
  if (t === 0) pet.yawGoal = facing(wayOf(pet), 0.7);
  const open = during(t, 0.4, 1) * (1 - during(t, 3.8, 4.5));
  const shivers = during(t, 1.8, 2.1) * (1 - during(t, 3.1, 3.5));
  Object.assign(want, { look: YOU, isHappy: open > 0.5, wings: open * (1 + Math.sin(t * 30) * 0.09 * shivers), wiggle: Math.sin(t * 22) * 0.9 * shivers, nod: open * 0.2, eyes: 1 - shivers * 0.8 });
  saysAt(pet, action, 1.9, "frrrt");
  return t > 5;
};

/** How long it looks one way from up there, in seconds. */
const LOOKS_FOR = 3.4;
/** On somebody's back: the best place there is. It looks over its land, and airs its wings now and then. */
const perch: Act = (pet, action, want) => {
  const { t } = action;
  const turn = Math.floor(t / LOOKS_FOR);
  if (turn !== action.tries) {
    action.tries = turn;
    pet.yawGoal = facing(turn % 3 === 2 ? -wayOf(pet) : wayOf(pet), 0.6);
  }
  const airs = turn % 4 === 1 ? during(t % LOOKS_FOR, 0.3, 0.9) * (1 - during(t % LOOKS_FOR, 2.3, 3)) : 0;
  Object.assign(want, { pose: turn % 4 > 1 ? "loaf" : "stand", look: turn % 2 ? YOU : farOff(pet, wayOf(pet), 8), wings: airs, isHappy: airs > 0.5, eyes: turn % 4 === 3 ? 0.35 : 1 });
  return t > (action.for ?? 14);
};

const KNOCKS = 3;
const KNOCKS_EVERY = 0.75;
/** Knocks on the ground, and then stands there for as long as it takes for somebody to knock back. */
const knockGround: Act = (pet, action, want) => {
  const { t } = action;
  if (t === 0) {
    pet.yawGoal = facing(wayOf(pet), 0.4);
    action.way = nearPaw(pet);
  }
  const listens = KNOCKS * KNOCKS_EVERY + 0.4;
  want.look = null;
  if (t < listens) {
    const up = t < KNOCKS * KNOCKS_EVERY ? Math.max(0, Math.sin((t / KNOCKS_EVERY) * Math.PI * 2)) : 0;
    want.paws = [{ leg: action.way!, quick: up ? 0.12 : 0.4, to: add(homeOf(pet, action.way!), UP, up * 4.5) }];
    return false;
  }
  Object.assign(want, { pose: "droop", tilt: Math.sin((t - listens) * 1.1) * 0.3, nod: -0.2 });
  if (t > listens + 3) Object.assign(want, { pose: "alert", look: YOU });
  saysAt(pet, action, listens + 3.1, "ooom!");
  return t > listens + 4.6;
};

/** On its way it lifts a foot, thinks of something, and there it stands. */
const forgetFoot: Act = (pet, action, want) => {
  const { t } = action;
  if (t === 0) {
    pet.yawGoal = facing(wayOf(pet), 0.3);
    action.way = nearPaw(pet);
  }
  const isUp = t > 0.3 && t < 5.2;
  want.look = t > 4.6 ? YOU : farOff(pet, wayOf(pet), 30);
  want.tilt = Math.sin(t * 0.8) * 0.2;
  if (isUp) want.paws = [{ leg: action.way!, quick: 0.07, to: add(homeOf(pet, action.way!), UP, 6 + Math.sin(t * 1.7) * 0.8) }];
  saysAt(pet, action, 4.7, "oom.");
  return t > 6.2;
};

/** How fast it goes backwards, in cm a second. */
const STEPS_BACK = 15;
/** Back in its own footprints, one after the other: whoever follows them ends at nothing. */
const backtrack: Act = (pet, action, want, world) => {
  const { t } = action;
  const way = wayOf(pet);
  if (t === 0) pet.yawGoal = facing(way);
  const [from, to] = roomOf(pet, world);
  const hasRoom = way > 0 ? pet.x > from + 2 : pet.x < to - 2;
  const isBack = t > 3.4 || !hasRoom;
  if (isBack) action.next ??= t;
  if (action.next === undefined) {
    want.look = { x: pet.x + way * 26, y: pet.floor, z: pet.z + 4 };
    if (isTurned(pet)) want.speed = -STEPS_BACK;
    want.ears = 0.3;
    return false;
  }
  const since = t - action.next;
  Object.assign(want, { pose: "alert", look: YOU, tilt: during(since, 0.5, 0.8) * 0.26 });
  if (since > 0.6 && !action.isDone) {
    action.isDone = true;
    puff(pet, "krr krr");
  }
  return since > 2.4;
};

/** Whoever sees nobody is seen by nobody. Now and then it checks. */
const notHere: Act = (pet, action, want) => {
  const { t } = action;
  if (t === 0) pet.yawGoal = facing(wayOf(pet), 0.8);
  const checks = t > 2 && t < 5.4 && t % 1.8 < 0.6;
  Object.assign(want, { pose: t < 5.4 ? "crouch" : "stand", look: checks || t > 5.4 ? YOU : null, eyes: checks ? 0.45 : t > 5.4 ? 1.2 : 0, ears: t < 5.4 ? 0.9 : 0 });
  saysAt(pet, action, 0.7, "nobody here");
  return t > 6.8;
};

/** Face to face, and quite still. What they tell each other that way nobody else knows. */
const feelFriend: Act = (pet, action, want) => {
  const { mate } = pet;
  if (!mate) return true;
  const { t } = action;
  const [x, y, z] = mate.head;
  pet.yawGoal = facing(mate.x - pet.x);
  const touches = during(t, 0.5, 1.4) * (1 - during(t, 6.4, 7.2));
  Object.assign(want, { look: { x, y, z }, eyes: 1 - touches, isHappy: touches > 0.5 });
  // Only one of the two has something to reach out with.
  if (bodyOf(pet).tendrils) want.mouth = touches;
  if (bodyOf(pet).tendrils) saysAt(pet, action, 7.3, "hooom.");
  return t > 8.6;
};

/** The light goes up and down what is in front of it, and then it knows. */
function lightsUp(want: Want, t: number, lasts: number): void {
  want.mouth = during(t, 0.3, 0.6) * (1 - during(t, lasts - 1.2, lasts - 0.8));
  want.nod = Math.sin(t * 2.2) * 0.3 * want.mouth;
}
const scan: Act = (pet, action, want) => {
  const { t } = action;
  if (t === 0) pet.yawGoal = facing(wayOf(pet), 0.3);
  want.look = farOff(pet, wayOf(pet), 10);
  lightsUp(want, t, 5);
  saysAt(pet, action, 4.4, "mm.");
  return t > 5.6;
};
const scanFriend: Act = (pet, action, want) => {
  const { mate } = pet;
  if (!mate) return true;
  const { t } = action;
  const [x, y, z] = mate.head;
  pet.yawGoal = facing(mate.x - pet.x);
  want.look = { x, y, z };
  lightsUp(want, t, 4.6);
  saysAt(pet, action, 4, "mm. soft.");
  return t > 5.4;
};

/** Up and down, a little to one side and to the other. When somebody is there it turns to them. */
const float: Act = (pet, action, want) => {
  const { t } = action;
  if (t === 0) pet.yawGoal = facing(wayOf(pet), 0.9);
  const [near] = [...pet.others].sort((one, other) => Math.abs(one.x - pet.x) - Math.abs(other.x - pet.x));
  want.look = near ? { x: near.x, y: near.floor + 12, z: pet.z + 6 } : YOU;
  Object.assign(want, { nod: Math.sin(t * 2.4) * 0.2, tilt: Math.sin(t * 1.5) * 0.3, lean: Math.sin(t * 1.5) * 0.5, dip: 0.5 + Math.sin(t * 2.4) * 0.6, eyes: t % 4 > 3 ? 0.3 : 1, isHappy: true });
  return t > 6;
};

export const PLANET_TRICKS = { feelFriend, scan, scanFriend, float, crane, tasteAir, tasteFriend, airWings, perch, knockGround, forgetFoot, backtrack, notHere };
