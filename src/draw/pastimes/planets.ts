/** From other planets: a blue flower out of nothing but earth, and a fire that does not want to. */
import { FIRE, fireAt } from "../../engine/pastimes/planets";
import { clamp, during, fraction } from "../../engine/vectors";
import { type Parts, glow, lines, oval, shade } from "../sticker";
import { drawThingFace } from "../thingFace";
import type { Drawing } from ".";

type Ink = CanvasRenderingContext2D;

/** How high it gets, in cm. */
const TALL = 15;
const PETALS = [-1, -0.5, 0, 0.5, 1] as const;

/** Five long petals that open to one side, like a bell somebody has blown into. */
function drawBell({ fill, line, detail }: Parts, ink: Ink, [x, y]: readonly [number, number], open: number, t: number): void {
  ink.save();
  ink.translate(x, y);
  ink.rotate(0.25 + Math.sin(t * 1.3) * 0.05);
  const long = 8.4 * open;
  for (const way of PETALS) {
    const [out, up] = [way * long * 0.72, -long * (1 - Math.abs(way) * 0.32)];
    fill(shade(ink, [0, 0, out, up], "#eaf2ff", "#8fb4ff", "#4f78e6"), (one) => {
      one.moveTo(-0.5, 0);
      one.bezierCurveTo(out * 0.2 - 2.4, up * 0.45, out * 0.75 - 2, up * 0.75, out, up);
      one.bezierCurveTo(out * 0.75 + 2, up * 0.75, out * 0.2 + 2.4, up * 0.45, 0.5, 0);
      one.closePath();
    });
  }
  line("#ffe9a8", 0.45, (one) => { one.moveTo(0, -1); one.quadraticCurveTo(0.4, -long * 0.4, 0.2, -long * 0.72); });
  if (open > 0.6) detail(() => drawThingFace(ink, { x: 0, y: -2.6, size: 0.95 * open, mood: "glad", t }));
  ink.restore();
}

export const BLUE_FLOWER: Drawing = {
  before(parts, { ink, prop: { done }, t }) {
    const { fill, line } = parts;
    const high = TALL * during(done, 0, 0.8);
    const sway = Math.sin(t * 1.3) * 0.8;
    const top = [1.2 + sway, -2 - high] as const;
    if (done > 0.02) line("#4c8f7d", 0.9, (one) => { one.moveTo(0, -1); one.quadraticCurveTo(-1.6, -high * 0.5, ...top); });
    for (const [at, side] of [[0.12, 1], [0.3, -1]] as const) {
      const grown = during(done, at, at + 0.35);
      if (grown > 0.05) fill("#5fae98", oval(side * 2.8 * grown - 0.6, -2 - high * at * 1.5, 3.4 * grown, 0.8 * grown, side * -0.7));
    }
    // Until it opens, it is a bud.
    if (done > 0.45 && done < 0.8) fill("#6d92ee", oval(top[0], top[1] - 1.4, 1.2, 2.4, 0.2));
    const open = during(done, 0.78, 1);
    if (open > 0.02) drawBell(parts, ink, top, open, t);
    fill(shade(ink, [0, -3, 0, 1], "#7a5744", "#553a2e"), (one) => { one.moveTo(-6, 0.7); one.bezierCurveTo(-4.4, -3.4, 4.4, -3.4, 6, 0.7); one.closePath(); });
  },
};

/** Dry grass, as red as everything there. */
function drawTinder({ line }: Parts): void {
  for (const [from, to, up, color] of [[-5.4, -6.6, 3.4, "#b9562e"], [-3.2, -2.6, 5, "#d8703a"], [-0.8, 0.4, 5.8, "#b9562e"], [1.6, 3.6, 5, "#d8703a"], [3.8, 6.8, 3.6, "#a94a2a"], [-4.4, 4.6, 2, "#c9633a"], [4.4, -5, 1.8, "#a94a2a"]] as const) line(color, 0.8, lines([from, 0.4], [to, -up]));
}

function drawFlame({ fill, detail }: Parts, ink: Ink, large: number, t: number): void {
  const [wide, tall] = [6 * large, 17 * large];
  const lick = Math.sin(t * 9) * wide * 0.2;
  const shapeOf = (part: number) => (one: Ink): void => {
    one.moveTo(-wide * part * 0.8, -1.6);
    one.bezierCurveTo(-wide * part * 1.2, -tall * part * 0.5, lick * part, -tall * part * 0.6, lick * part, -tall * part - 1.6);
    one.bezierCurveTo(wide * part * 0.6, -tall * part * 0.6, wide * part * 1.2, -tall * part * 0.4, wide * part * 0.8, -1.6);
    one.closePath();
  };
  fill("#ff8a3a", shapeOf(1));
  detail(() => {
    ink.fillStyle = "#ffd257";
    ink.beginPath();
    shapeOf(0.62)(ink);
    ink.fill();
    if (large > 0.3) drawThingFace(ink, { x: 0, y: -1.8 - tall * 0.26, size: 1.7 * large, mood: "amazed", t });
  });
}

function drawSparks(ink: Ink, t: number): void {
  ink.fillStyle = "#ffc65c";
  for (let i = 0; i < 6; i++) {
    const age = fraction(t * 2.3 + i / 6);
    const way = -Math.PI / 2 + (i - 2.5) * 0.42;
    ink.globalAlpha = 1 - age;
    ink.beginPath();
    ink.arc(Math.cos(way) * age * 9, -3 + Math.sin(way) * age * 9, 0.55, 0, Math.PI * 2);
    ink.fill();
  }
  ink.globalAlpha = 1;
}

/** Seconds that the smoke of it is there. */
const SMOKES = 1.5;
function drawSmoke({ fill }: Parts, ink: Ink, age: number): void {
  const part = clamp(age / SMOKES, 0, 1);
  ink.save();
  ink.globalAlpha = 0.85 * (1 - part);
  for (const [x, up, wide] of [[0, 5, 2.4], [1.8, 9, 2], [-1.2, 12.5, 1.5]] as const) fill("#c9cbd3", oval(x + part * 2, -up - part * 7, wide * (0.6 + part), wide * (0.55 + part * 0.9)));
  ink.restore();
}

export const WET_FIRE: Drawing = {
  behind({ detail }, { ink, t }) {
    const large = fireAt(t);
    if (large > 0.05) detail(() => glow(ink, 0, -6, 23, "255 160 70", large * 0.8));
  },
  before(parts, { ink, t }) {
    const large = fireAt(t);
    const part = t % FIRE.try;
    const isTrying = t < FIRE.try * FIRE.tries;
    if (isTrying && part > FIRE.out && part < FIRE.out + SMOKES) drawSmoke(parts, ink, part - FIRE.out);
    if (large > 0.04) drawFlame(parts, ink, large, t);
    drawTinder(parts);
    if (isTrying && part > FIRE.sparks && part < FIRE.burns + 0.3) parts.detail(() => drawSparks(ink, t));
  },
};
