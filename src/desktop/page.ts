/// <reference path="../page/css.d.ts" />
/** The page in the pet's window (window.ts): lets the pets live, draws them, and carries news between them and their app. */
import "../page/page.css";

import type { Pet } from "../engine/pet";
import { type LifeOptions, PetLife } from "../life/life";
import type { PetRoom } from "../life/room";
import { Stage } from "../page/stage";
import { SurfaceMarks, marksIn } from "../page/surfaceMarks";
import { type At, Touch } from "../page/touch";
import { kindsOf } from "./choosing";
import type { PetBridge, PetMessage, PetSettings } from "./protocol";

/** Something of the app's own on the page, beside the pets: what one of them says, for one. */
export interface PageExtra {
  /** What the app told with `DesktopPet.tell({ kind: "app", message })`. */
  hear(message: unknown, life: PetLife | null): void;
  /** Before every frame. `isAsked`: the pointer is on a pet, or on this. */
  update(life: PetLife, pageWidth: number, isAsked: boolean): void;
  /** Whether a point of the page is on it. */
  isAt(at: At): boolean;
  /** A pet was clicked, or this: then it is null. True when the click was meant for this, and the pet need not hear of it. */
  click(pet: Pet | null, life: PetLife): boolean;
}

export interface PetPageOptions {
  /** How much the app zooms its pages. This one is as large as the screen, and undoes it. */
  readonly zoomFactor?: () => number;
  readonly extra?: PageExtra;
}

const optionsOf = (settings: PetSettings): LifeOptions => ({ kinds: kindsOf(settings), size: settings.size, follows: settings.followsCursor, inCage: settings.inCage });

/** Milliseconds between two frames: when it moves, when it only breathes, and when it sleeps. Screens can do 120 a second; a pet need not. */
const FRAME = { moving: 16, resting: 33, asleep: 100 } as const;

/** Eyes this far closed are asleep, not in the middle of a blink that is soon over. */
const CLOSED = 0.05;

function paceOf(pet: Pet): keyof typeof FRAME {
  const isStill = !pet.hold && !pet.loose && !pet.inAir && !pet.spell && !pet.butterfly && pet.flop.at < 0.02 && pet.curl.at < 0.02 && pet.wool.still > 0.5 && Math.hypot(pet.vx, pet.vz) < 1;
  if (!isStill || pet.puffs.some(({ says }) => says !== "z")) return "moving";
  if (pet.plan[0]?.do === "follow" ? pet.point.still < 2 : pet.plan[0]?.do !== "rest") return "moving";
  return pet.eyes.at < CLOSED && pet.wag.at < CLOSED ? "asleep" : "resting";
}

class PetPage {
  readonly #app: PetBridge;
  readonly #stage = new Stage(document.body);
  readonly #surfaces = new SurfaceMarks(document.body);
  readonly #extra: PageExtra | undefined;
  readonly #touch: Touch;
  #settings: PetSettings | null = null;
  #life: PetLife | null = null;
  #width = 0;
  #drawnAt = 0;
  #frame: ReturnType<typeof setTimeout> | undefined;
  readonly #zoomFactor: () => number;
  #zoom = 1;

  constructor(app: PetBridge, { zoomFactor = () => 1, extra }: PetPageOptions) {
    this.#app = app;
    this.#extra = extra;
    this.#zoomFactor = zoomFactor;
    this.#touch = new Touch({
      life: () => this.#life,
      catchMouse: (on) => void app.catchMouse(on),
      isOnExtra: (at) => extra?.isAt(at) ?? false,
      onClick: (pet) => this.#click(pet),
      onUnlock: () => void app.save({ inCage: false }),
    });
    window.addEventListener("pointerdown", ({ pointerId }) => {
      // A hard throw ends anywhere on the screen, and the page still has to hear of it.
      document.documentElement.setPointerCapture(pointerId);
      this.#touch.down();
    });
    for (const end of ["pointerup", "pointercancel"] as const) window.addEventListener(end, () => this.#touch.up());
    window.addEventListener("contextmenu", (event) => event.preventDefault());
    window.addEventListener("resize", () => this.#undoZoom());
    this.#undoZoom();
  }

  start(): void {
    this.#app.onMessage((message) => this.#hear(message));
    void this.#app.ready();
    this.#run();
  }

  #run(): void {
    this.#stop();
    this.#drawnAt = performance.now();
    this.#next(0);
  }

  #stop(): void {
    clearTimeout(this.#frame);
    this.#frame = undefined;
  }

  /** The wait is a timer's, not the screen's: asking the screen for frames that are then left out costs nearly as much as drawing them. */
  #next(wait: number): void {
    this.#frame = setTimeout(() => {
      const now = performance.now();
      this.#show(now);
      const every = this.#life && !this.#life.isAstir ? Math.min(...this.#life.pets.map((pet) => FRAME[paceOf(pet)])) : this.#life ? FRAME.moving : FRAME.resting;
      this.#next(Math.max(1, every - (performance.now() - now)));
    }, wait);
  }

  #undoZoom(): void {
    this.#zoom = this.#zoomFactor();
    document.documentElement.style.zoom = String(1 / this.#zoom);
  }

  #hear(message: PetMessage): void {
    switch (message.kind) {
      case "settings":
        this.#settings = message.settings;
        this.#life = this.#life?.become(optionsOf(message.settings)) ?? null;
        // The mouse may lie still, and a pet that begins to follow it comes running at once.
        return this.#touch.moveAgain();
      case "room":
        return this.#enter(message.room);
      case "pointer":
        return this.#touch.move([message.x, message.y]);
      case "tap":
        return this.#touch.tap(message.button);
      case "wheel":
        return this.#touch.wheel(message.by);
      case "app":
        return this.#extra?.hear(message.message, this.#life);
      case "surprise":
        return this.#life?.surpriseThem(message.name);
      case "sound":
        return this.#life?.hear(message.sound);
      case "rest":
        return message.isResting ? this.#stop() : this.#run();
    }
  }

  #enter(room: PetRoom): void {
    if (!this.#settings) return;
    this.#width = room.width;
    this.#life = this.#life?.enter(room) ?? new PetLife(room, optionsOf(this.#settings), Date.now() % 1e6);
  }

  /** They are just glad that you are there. */
  #click(pet: Pet | null): void {
    const life = this.#life;
    if (life && !this.#extra?.click(pet, life)) life.tell({ kind: "stroke", far: 50 }, pet ?? undefined);
  }

  #show(now: number): void {
    const life = this.#life;
    if (!life) return;
    life.tellHour(new Date().getHours());
    life.advance((now - this.#drawnAt) / 1000);
    this.#drawnAt = now;
    this.#stage.draw(life, devicePixelRatio / this.#zoom, this.#settings?.showsSkeleton ?? false);
    this.#surfaces.draw(this.#settings?.showsSurfaces ? marksIn(life) : null);
    this.#extra?.update(life, this.#width, this.#touch.isOverPet);
    // It may have walked under a pointer that stands still, or away from it.
    this.#touch.look();
  }
}

export const startPetPage = (app: PetBridge, options: PetPageOptions = {}): void => new PetPage(app, options).start();
