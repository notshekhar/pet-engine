/** Where the tornado's body is. */
import { type Tornado, middleAt } from "../../engine/surprises/tornado";
import { type Camera, look } from "../camera";

/** Half as wide as it is at a height, in cm: a thin foot, and a wide mouth under the cloud. */
export const wideAt = (up: number): number => 5.5 + up * 0.075 + (up / 88) ** 2 * 6.5;
/** We look at it a little from above. */
export const FLAT = 0.2;

export type Spot = (up: number) => readonly [x: number, y: number];
export const spotOf = (tornado: Tornado, camera: Camera): Spot => (up) => {
  const [x, y] = look(camera, [middleAt(tornado, up), tornado.floor + up, 0]);
  return [x, y];
};
