/** The soft body of a cloud: puffs of one colour, with one light over all of them. */
import { type Parts, oval } from "../sticker";

export type Puff = readonly [x: number, y: number, wide: number];

export function drawPuffs({ fill, detail }: Parts, puffs: readonly Puff[], body: string, light: string): void {
  for (const [x, y, wide] of puffs) fill(body, oval(x, y, wide, wide * 0.86));
  detail((ink) => {
    ink.fillStyle = light;
    // All in one go and one colour, so that no puff has an edge of its own.
    ink.beginPath();
    for (const [x, y, wide] of puffs) {
      const [across, high] = [wide * 0.93, wide * 0.76];
      ink.moveTo(x + across, y - wide * 0.1);
      oval(x, y - wide * 0.1, across, high)(ink);
    }
    ink.fill();
  });
}
