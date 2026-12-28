/** The arc of a jump, from gravity alone. */
import { GRAVITY } from "./skeleton";

/** How far over the highest point of its way a jump goes, in cm. */
export const JUMPS_OVER = 13;
/** How hard paws hold on to what they land on: after 1 / GRIPS seconds of its speed it stands. Without it, it would slide on like on ice. */
export const GRIPS = 14;

export interface Arc {
  /** How fast it leaves the floor. */
  readonly up: number;
  /** Seconds until it is as high again as where it left. */
  readonly over: number;
  /** Its way divided by its speed: the flight, and the little that its legs need to stop it. */
  readonly lasts: number;
}

/** Seconds to come down `height` cm from the highest point of the way. `sinks`: with wings it never gets faster than this, in cm a second. */
export function fallTime(height: number, sinks = Infinity): number {
  const free = Math.max(0, height);
  const untilItSails = sinks ** 2 / (2 * GRAVITY);
  return free <= untilItSails ? Math.sqrt((2 * free) / GRAVITY) : sinks / GRAVITY + (free - untilItSails) / sinks;
}

/** A jump to something `rise` cm higher, or lower, that goes `high` cm over the higher of the two. */
export function arcOf(rise: number, high = JUMPS_OVER, sinks?: number): Arc {
  const top = Math.max(0, rise) + high;
  const up = Math.sqrt(2 * GRAVITY * top);
  return { up, over: up / GRAVITY + fallTime(top, sinks), lasts: up / GRAVITY + fallTime(top - rise, sinks) + 1 / GRIPS };
}
