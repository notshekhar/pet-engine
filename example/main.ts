/** The smallest app there is: three animals on a floor and two shelves. `bun example/index.html` */
import { PetLife, type PetRoom, type PetSurface, Stage, Touch } from "../src/index";

const [width, height] = [innerWidth, innerHeight];
const SHELVES: readonly PetSurface[] = [
  { id: "low", from: width * 0.15, to: width * 0.5, top: height - 140, isHome: true },
  { id: "high", from: width * 0.45, to: width * 0.8, top: height - 300 },
];
const room: PetRoom = { width, height, surfaces: [{ id: "floor", from: 0, to: width, top: height }, ...SHELVES] };

for (const { from, to, top } of SHELVES) {
  const shelf = document.createElement("div");
  shelf.className = "shelf";
  Object.assign(shelf.style, { left: `${from}px`, width: `${to - from}px`, top: `${top}px` });
  document.body.append(shelf);
}

const life = new PetLife(room, { kinds: ["ginger", "corgi", "rabbit"], size: "large", follows: false, inCage: false }, Date.now() % 1e6);
const stage = new Stage(document.body);
const touch = new Touch({ life: () => life, catchMouse: () => {}, isOnExtra: () => false, onClick: (pet) => life.tell({ kind: "stroke", far: 50 }, pet ?? undefined), onUnlock: () => {} });
window.addEventListener("pointermove", ({ clientX, clientY }) => touch.move([clientX, clientY]));
window.addEventListener("pointerdown", () => touch.down());
window.addEventListener("pointerup", () => touch.up());
window.addEventListener("keydown", () => life.surpriseThem());

let before = performance.now();
const next = (now: number): void => {
  life.advance(Math.max(0, now - before) / 1000);
  before = now;
  stage.draw(life, devicePixelRatio, false);
  requestAnimationFrame(next);
};
requestAnimationFrame(next);
