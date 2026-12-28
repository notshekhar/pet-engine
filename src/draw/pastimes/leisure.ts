import { clamp, fraction } from "../../engine/vectors";
import { glow, lines, oval, plate, shade } from "../sticker";
import type { Parts } from "../sticker";
import type { Drawing } from ".";

/** Where the water stands, and the middle of the bath: a head is in front of a body. */
const WATER = -8.2;
const MIDDLE = 3;
const HALF = 22;

/** A yuzu with its leaf. */
function yuzu({ fill, detail }: Parts, ink: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  fill(shade(ink, [x, y - size, x, y + size], "#ffd84a", "#f2a324"), oval(x, y, size, size * 0.9));
  fill("#5f9e4a", oval(x + size * 0.55, y - size * 0.95, size * 0.62, size * 0.3, -0.45));
  detail(() => {
    ink.fillStyle = "rgb(255 255 255 / 0.55)";
    ink.beginPath();
    oval(x - size * 0.35, y - size * 0.35, size * 0.24, size * 0.16, -0.5)(ink);
    ink.fill();
  });
}

const STONES = [[-20, 4, 3.4], [-13, 4.6, 3.7], [-5, 4.2, 3.3], [3, 4.9, 3.8], [11.5, 4.3, 3.4], [19, 4.4, 3.7], [25.5, 3.7, 3.3]] as const;
/** They stand a little nearer to you than the one in the water. */
const NEARER = 2.4;

/** Stones, warm water, steam, and what belongs on the head of whoever sits in it. */
export const HOT_SPRING: Drawing = {
  behind({ fill }, { ink }) {
    for (const [x, wide] of [[-15, 4.4], [-6, 4.8], [4, 4.4], [13, 4.8], [21, 4.2]] as const) fill("#7d8490", oval(x, WATER - 1.6, wide, 2.4));
    fill(shade(ink, [0, WATER - 3, 0, 0], "#a9e2e6", "#63bcc9"), oval(MIDDLE, WATER, HALF, 3.2));
  },
  before(parts, { ink, t, head }) {
    const { fill, detail } = parts;
    detail(() => {
      ink.fillStyle = shade(ink, [0, WATER, 0, 0], "rgb(130 210 220 / 0.82)", "rgb(70 160 180 / 0.96)");
      ink.beginPath();
      ink.moveTo(MIDDLE - HALF, WATER);
      ink.quadraticCurveTo(MIDDLE, WATER + 5 + Math.sin(t * 1.4) * 0.3, MIDDLE + HALF, WATER);
      ink.lineTo(MIDDLE + HALF - 1, NEARER - 1);
      ink.lineTo(MIDDLE - HALF + 1, NEARER - 1);
      ink.fill();
      // Rings go out from it with every breath.
      ink.strokeStyle = "rgb(255 255 255 / 0.55)";
      ink.lineWidth = 0.45;
      for (const part of [0, 0.5]) {
        const out = fraction(t * 0.22 + part);
        ink.globalAlpha = 1 - out;
        ink.beginPath();
        ink.ellipse(MIDDLE, WATER + 1.6, 8 + out * 10, 0.7 + out * 0.9, 0, 0.2, Math.PI - 0.2);
        ink.stroke();
      }
    });
    yuzu(parts, ink, -11 + Math.sin(t * 0.5) * 1.2, WATER + 1.2 + Math.sin(t * 1.7) * 0.3, 1.9);
    STONES.forEach(([x, wide, tall], i) => fill(shade(ink, [0, NEARER - tall * 1.5, 0, NEARER], i % 2 ? "#a3aab5" : "#949ba7", "#666d79"), oval(x, NEARER - tall * 0.65, wide, tall * 0.85)));
    yuzu(parts, ink, head[0] - 0.6, head[1] - 7.2, 2.5);
    detail(() => {
      for (let i = 0; i < 6; i++) {
        const up = fraction(t * 0.16 + i * 0.618);
        glow(ink, MIDDLE - 15 + i * 6 + Math.sin(t * 0.8 + i * 2) * 2, WATER - 4 - up * 22, 4.5 + up * 4, "255 255 255", Math.sin(up * Math.PI) * 0.6);
      }
    });
  },
};

/** One long leaf that hangs from its end. */
const leaf = ({ fill }: Parts, x: number, y: number, long: number, turn: number, color: string): void => fill(color, (ink) => {
  const [dx, dy] = [Math.cos(turn) * long, Math.sin(turn) * long];
  const [sx, sy] = [-dy * 0.24, dx * 0.24];
  ink.moveTo(x, y);
  ink.quadraticCurveTo(x + dx * 0.4 + sx, y + dy * 0.4 + sy, x + dx, y + dy);
  ink.quadraticCurveTo(x + dx * 0.4 - sx, y + dy * 0.4 - sy, x, y);
});

const LEAVES = [[-9, -39, 1.9], [-5, -41, 1.3], [-12, -37, 2.3], [2, -43, 1.6], [6, -42, 1], [10, -39, 1.2], [13, -36, 0.8], [0, -44, 2.2], [8, -31, 0.9], [11, -30, 1.5]] as const;
const GREENS = ["#7fae8c", "#5f9878", "#96bf98"] as const;

/** A gum tree, or as much of one as fits. It loses a leaf for every few bites. */
export const EUCALYPTUS: Drawing = {
  behind(parts, { ink, t, prop: { done } }) {
    const { fill, line, detail } = parts;
    line("#b7a893", 1.5, lines([0.4, -31], [-10, -38]));
    line("#b7a893", 1.4, lines([0.6, -24], [10, -31]));
    line("#b7a893", 1.6, lines([0.4, -34], [9, -41]));
    fill(shade(ink, [-2.6, 0, 3, 0], "#e6dccb", "#b3a48e"), (one) => { one.moveTo(-3.4, 0); one.quadraticCurveTo(-1.8, -4, -1.9, -20); one.lineTo(-1.1, -43); one.lineTo(1.3, -43); one.lineTo(2.2, -20); one.quadraticCurveTo(2.3, -4, 4, 0); one.closePath(); });
    detail(() => {
      ink.fillStyle = "#c08f6a";
      for (const [x, y, tall] of [[-0.9, -34, 5], [0.7, -18, 6], [-1, -8, 4]] as const) {
        ink.beginPath();
        plate(x, y, 0.9, tall, 0.45)(ink);
        ink.fill();
      }
    });
    const left = LEAVES.length - Math.floor(clamp(done, 0, 1) * 4);
    LEAVES.slice(0, left).forEach(([x, y, turn], i) => leaf(parts, x, y, 7.6, turn + Math.sin(t * 1.2 + i) * 0.09, GREENS[i % GREENS.length]!));
  },
  before(parts, { paw, prop: { done } }) {
    if (done < 1) leaf(parts, paw[0] - 0.4, paw[1] + 0.6, 5.6 - fraction(done * 4) * 2.4, -0.9, GREENS[0]);
  },
};
