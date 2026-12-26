/// <reference path="../page/css.d.ts" />
/** The page in the pet's window (window.ts): lets the pets live, draws them, and carries news between them and their app. */
import "../page/page.css";

import { bodyOf } from "../engine/animals";
import type { Pet } from "../engine/pet";
import { clamp } from "../engine/vectors";
import { type LifeOptions, PetLife } from "../life/life";
import type { PetRoom } from "../life/room";
import { DrawingBoard } from "../page/drawingBoard";
import { Stage } from "../page/stage";
import { SurfaceMarks, marksIn } from "../page/surfaceMarks";
import { type At, Touch } from "../page/touch";
import { Pacing } from "../page/pace";
import { PageSpeaker } from "../voice/speaker";
import { Voices } from "../voice/voices";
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

/** Milliseconds between two looks while there is nobody to draw. */
const NOBODY = 100;

class PetPage {
  readonly #app: PetBridge;
  readonly #stage = new Stage(document.body);
  readonly #surfaces = new SurfaceMarks(document.body);
  readonly #extra: PageExtra | undefined;
  readonly #touch: Touch;
  readonly #board: DrawingBoard;
  #settings: PetSettings | null = null;
  #life: PetLife | null = null;
  /** As the app tells it. */
  #room: PetRoom | null = null;
  readonly #pacing = new Pacing();
  readonly #voices = new Voices(new PageSpeaker(), Date.now() % 1e6);
  #shownAt = 0;
  #frame: ReturnType<typeof setTimeout> | undefined;
  readonly #zoomFactor: () => number;
  #zoom = 1;

  constructor(app: PetBridge, { zoomFactor = () => 1, extra }: PetPageOptions) {
    this.#app = app;
    this.#extra = extra;
    this.#zoomFactor = zoomFactor;
    this.#board = new DrawingBoard({ parent: document.body, shelf: localStorage, changed: () => this.#enter(), toggled: () => this.#touch.look() });
    this.#touch = new Touch({
      life: () => this.#life,
      catchMouse: (on) => void app.catchMouse(on),
      isOnExtra: (at) => extra?.isAt(at) ?? false,
      wantsAll: () => this.#board.isDrawing,
      onClick: (pet) => this.#click(pet),
      onUnlock: () => void app.save({ inCage: false }),
    });
    window.addEventListener("pointerdown", ({ pointerId, clientX, clientY }) => {
      // A hard throw ends anywhere on the screen, and the page still has to hear of it.
      document.documentElement.setPointerCapture(pointerId);
      this.#touch.down();
      // You can still pick them up, and put them into what you have drawn.
      if (!this.#touch.isPressing) this.#board.down([clientX, clientY]);
    });
    for (const end of ["pointerup", "pointercancel"] as const) window.addEventListener(end, () => this.#release());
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
    this.#shownAt = performance.now();
    this.#next(0);
  }

  #stop(): void {
    clearTimeout(this.#frame);
    this.#frame = undefined;
  }

  /** The wait is a timer's, not the screen's: asking the screen for frames that are then left out costs nearly as much as drawing them. */
  #next(wait = this.#wait()): void {
    this.#frame = setTimeout(() => {
      this.#show(performance.now());
      this.#next();
    }, wait);
  }

  #wait(): number {
    if (!this.#life) return NOBODY;
    // What you draw follows the pointer, also while all of them sleep.
    if (this.#board.isDrawing) this.#pacing.hurry();
    return this.#pacing.wait(this.#life, performance.now());
  }

  /** What the app tells is to be seen at once, also on those that sleep. */
  #hurry(): void {
    if (this.#frame === undefined) return;
    clearTimeout(this.#frame);
    this.#pacing.hurry();
    this.#next();
  }

  #undoZoom(): void {
    this.#zoom = this.#zoomFactor();
    document.documentElement.style.zoom = String(1 / this.#zoom);
  }

  #hear(message: PetMessage): void {
    switch (message.kind) {
      case "settings":
        if (message.settings.speaks && this.#settings?.speaks === false) this.#answer();
        this.#settings = message.settings;
        this.#life = this.#life?.become(optionsOf(message.settings)) ?? null;
        this.#hurry();
        // The mouse may lie still, and a pet that begins to follow it comes running at once.
        return this.#touch.moveAgain();
      case "room":
        this.#room = message.room;
        return this.#enter();
      case "pointer":
        return this.#point([message.x, message.y]);
      case "tap":
        this.#touch.tap(message.button);
        return this.#hurry();
      case "wheel":
        this.#touch.wheel(message.by);
        return this.#hurry();
      case "app":
        this.#extra?.hear(message.message, this.#life);
        return this.#hurry();
      case "draw":
        this.#board.toggle();
        return this.#hurry();
      case "surprise":
        this.#life?.surpriseThem(message.name);
        return this.#hurry();
      case "sound":
        return this.#life?.hear(message.sound);
      case "rest":
        return message.isResting ? this.#stop() : this.#run();
    }
  }

  /** What there is to stand on: what the app has found, and what you have drawn. */
  #enter(): void {
    if (!this.#settings || !this.#room) return;
    const room = this.#board.with(this.#room);
    this.#life = this.#life?.enter(room) ?? new PetLife(room, optionsOf(this.#settings), Date.now() % 1e6);
    this.#hurry();
  }

  #point(at: At): void {
    this.#touch.move(at);
    if (this.#room) this.#board.move(at, this.#room);
  }

  #release(): void {
    this.#touch.up();
    if (this.#room) this.#board.up(this.#room);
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
    life.advance((now - this.#shownAt) / 1000);
    this.#shownAt = now;
    this.#letThemSpeak(life, now);
    this.#stage.draw(life, devicePixelRatio / this.#zoom, this.#settings?.showsSkeleton ?? false, this.#pacing.due(life, now));
    if (this.#room) this.#board.draw(this.#room, life.world.depth === 0);
    this.#surfaces.draw(this.#settings?.showsSurfaces ? marksIn(life) : null);
    this.#extra?.update(life, this.#room?.width ?? 0, this.#touch.isOverPet);
    // It may have walked under a pointer that stands still, or away from it.
    this.#touch.look();
  }

  /** You have just allowed it: then you want to know how that sounds. */
  #answer(): void {
    const pet = this.#life?.pet;
    if (pet) pet.said = bodyOf(pet).voice;
  }

  #letThemSpeak(life: PetLife, now: number): void {
    const wide = this.#room?.width ?? 1;
    const sideOf = (pet: Pet): number => clamp((life.onPage([pet.x, pet.floor, pet.z])[0] / wide) * 2 - 1, -1, 1);
    const seconds = this.#voices.hear(life.pets, now / 1000, this.#settings?.speaks ?? false, sideOf);
    if (seconds) void this.#app.speaking(seconds);
  }
}

export const startPetPage = (app: PetBridge, options: PetPageOptions = {}): void => new PetPage(app, options).start();
