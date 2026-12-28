/** A rod in its paw, and a line that hangs down over the edge. */
import { during, mix } from "../../engine/vectors";
import { type Parts, oval, plate, shade } from "../sticker";
import { drawThingFace, star } from "../thingFace";
import type { Drawing } from ".";

type Ink = CanvasRenderingContext2D;
type Catch = "fish" | "boot" | "star";
const catchOf = (pick: number): Catch => (pick < 0.55 ? "fish" : pick < 0.82 ? "boot" : "star");

export const FISHING: Drawing = {
  before(parts, { ink, paw, prop: { done, pick }, t }) {
    // Something bites: the rod bends. Then it is out.
    const pulls = done > 0 && done < 1 ? 1 : 0;
    const lands = during(done, 0.98, 1);
    const tip = [6 - pulls * 2.5 - lands * 7, -30 + pulls * 7 - lands * 3] as const;
    parts.line("#b07a45", 1.3, (one) => { one.moveTo(paw[0] - 3.5, paw[1] + 3); one.quadraticCurveTo((paw[0] + tip[0]) / 2 - 2, (paw[1] + tip[1]) / 2 - 5, ...tip); });
    parts.fill("#ff6f7d", oval(paw[0] - 0.6, paw[1] + 1.6, 1.9));
    parts.fill("#ffe3c2", oval(paw[0] - 0.6, paw[1] + 1.6, 0.7));
    const end = [tip[0] + Math.sin(t * (pulls ? 13 : 1.3)) * (pulls ? 2.4 : 1.6), mix(24, -14, lands)] as const;
    parts.line("#8d93a3", 0.35, (one) => { one.moveTo(...tip); one.quadraticCurveTo(tip[0] + 1, (tip[1] + end[1]) / 2, ...end); });
    if (!lands) return drawFloat(parts, end);
    ink.save();
    ink.translate(end[0], end[1] + 5);
    ink.rotate(Math.sin(t * 9) * 0.25);
    CATCHES[catchOf(pick)](parts, ink, t);
    ink.restore();
  },
};

function drawFloat({ fill, detail }: Parts, [x, y]: readonly [number, number]): void {
  fill("#fffaf0", oval(x, y, 2.3));
  fill("#ff5a5f", (one) => { one.arc(x, y, 2.3, Math.PI, 0); one.closePath(); });
  detail((ink) => {
    ink.fillStyle = "rgb(255 255 255 / 0.7)";
    ink.beginPath();
    oval(x - 0.9, y - 1.1, 0.5)(ink);
    ink.fill();
  });
}

/** Each hangs by its top, and has its own opinion about that. */
const CATCHES: Record<Catch, (parts: Parts, ink: Ink, t: number) => void> = {
  fish({ fill, detail }, ink, t) {
    const flaps = Math.sin(t * 17) * 1.3;
    fill("#4ea3d6", (one) => { one.moveTo(0, 4.4); one.quadraticCurveTo(-4.6 + flaps, 6.4, -3.6 + flaps, 9.6); one.quadraticCurveTo(flaps, 8, 3.6 + flaps, 9.6); one.quadraticCurveTo(4.6 + flaps, 6.4, 0, 4.4); });
    for (const side of [-1, 1]) fill("#4ea3d6", oval(side * 4.6, 1.6, 2, 1.1, side * (0.5 + flaps * 0.2)));
    fill(shade(ink, [0, -6, 0, 6], "#9be0fb", "#5fb4e6"), oval(0, 0, 4.5, 6));
    detail(() => {
      ink.fillStyle = "rgb(255 255 255 / 0.55)";
      ink.beginPath();
      oval(0, 3.4, 2.7, 2)(ink);
      ink.fill();
      drawThingFace(ink, { x: 0, y: -1.9, size: 1.8, mood: "amazed", t });
    });
  },
  boot({ fill, detail }, ink, t) {
    fill("#7a4b30", plate(-3.6, 4.6, 12, 2, 1));
    fill(shade(ink, [0, -5, 0, 5], "#b87a50", "#935b39"), (one) => { one.moveTo(-3.2, -5); one.lineTo(3, -5); one.lineTo(3.1, 0); one.bezierCurveTo(8.4, -0.4, 8.6, 3, 8, 5); one.lineTo(-3.2, 5); one.closePath(); });
    fill("#f2d6a8", plate(-3.9, -6.2, 7.6, 2.2, 1));
    detail(() => drawThingFace(ink, { x: 0.8, y: 0.6, size: 1.6, mood: "grumpy", t }));
  },
  star({ line, detail }, ink, t) {
    // A round line in its own colour takes the points off.
    line("#ffd23f", 2, star(0, 0, 5.4));
    detail(() => {
      ink.fillStyle = "#ffd23f";
      ink.beginPath();
      star(0, 0, 5.6)(ink);
      ink.fill();
      drawThingFace(ink, { x: 0, y: -0.5, size: 1.6, mood: "glad", t });
    });
  },
};
