/** What a pet does on its hind legs. It sits, pushes itself up, and from then on its weight has to stay over its feet. */
import type { Act } from "./actions";
import { bodyOf } from "./animals";
import { standsUp } from "./bodies";
import { YOU, facing, wayOf } from "./expressions";
import { forwardOf, sideOf } from "./frame";
import type { Action, Pet, Want } from "./pet";
import { CHEST, LEG } from "./skeleton";
import { UP, type Vec, add, during } from "./vectors";

/** It gathers its hind feet under it before it goes up. */
const GATHERS = 0.55;
const RISES = 0.5;
/** And it is down again on all four this long after it lets go. */
const COMES_DOWN = 0.75;

/** A front paw, counted from the chest: forward, up, and out to its own side. */
export function pawAt(pet: Pet, leg: number, [ahead, up, out]: Vec): Vec {
  const across = add(add(pet.joints[CHEST]!, forwardOf(pet), ahead), sideOf(pet), LEG[leg]!.side * out * bodyOf(pet).girth);
  return add(across, UP, up - bodyOf(pet).paw);
}

/** Forepaws that nobody needs hang down in front of the chest, bent at the wrist. */
const HANGING: Vec = [4.2, -4.4, 2];

/**
 * Up, upright until `until`, and down again on its front paws. While it is up `act` gets the seconds since then.
 * True when it is back on all four.
 */
export function onHindLegs(pet: Pet, action: Action, want: Want, until: number, act: (up: number) => void): boolean {
  const { t } = action;
  if (!standsUp(bodyOf(pet))) {
    // As tall as it gets on all four. That is further than most of them see from two.
    want.pose = "alert";
    return t > until;
  }
  const top = GATHERS + RISES;
  want.pose = "sit";
  if (t < GATHERS) {
    // Down into the haunches first: that is where the push comes from.
    want.dip = during(t, 0.3, GATHERS) * 1.4;
    return false;
  }
  if (t > top + until) return t > top + until + COMES_DOWN;
  want.pose = "rear";
  want.paws = [0, 1].map((leg) => ({ leg, quick: 0.05, to: pawAt(pet, leg, HANGING) }));
  // Nobody stands still on two legs.
  want.lean = Math.sin(t * 2.1) * 0.5;
  if (t > top) act(t - top);
  return false;
}

/** To see further: one way, the other way, and then you. */
export const lookOut: Act = (pet, action, want) => {
  const way = wayOf(pet);
  if (action.t === 0) pet.yawGoal = facing(way, 0.6);
  want.eyes = 1.12;
  const far = (side: number) => ({ x: pet.x + side * 80, y: pet.floor + 22, z: pet.z + 35 });
  want.look = far(way);
  return onHindLegs(pet, action, want, 4, (up) => {
    if (up < 1.3) return;
    want.look = up < 2.8 ? far(-way) : YOU;
    // The body turns a little after the head.
    want.lean = (want.lean ?? 0) - during(up, 1.3, 1.9) * way * 0.7;
    if (up > 2.8) want.tilt = 0.26;
  });
};

export const UPRIGHT_TRICKS = { lookOut };
