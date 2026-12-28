/// <reference path="../page/css.d.ts" />
/** The page in the pet's window (window.ts): lets the pets live, draws them, and carries news between them and their app. */
import "../page/page.css";

import { PetPainter } from "../draw/painter";
import { Drawing } from "../drawing/drawing";
import { bodyOf } from "../engine/animals";
import type { Pet } from "../engine/pet";
import { HEAD } from "../engine/skeleton";
import { clamp } from "../engine/vectors";
import { type LifeOptions, PetLife } from "../life/life";
import type { PetRoom, PetScreen } from "../life/room";
import { marksIn } from "../page/surfaceMarks";
import { type At, Touch } from "../page/touch";
import { Pacing } from "../page/pace";
import { PageSpeaker } from "../voice/speaker";
import { Voices } from "../voice/voices";
import { kindsOf } from "./choosing";
import type { PetBridge, PetMessage, PetSettings } from "./protocol";
import { ScreenViews } from "./screenViews";

/** Something of the app's own on the page, beside the pets: what one of them says, for one. */
export interface PageExtra {
  /** It is kept on the screen that the first pet is on, and is placed in points from the page's top left. */
  readonly element: HTMLElement;
  /** What the app told with `DesktopPet.tell({ kind: "app", message })`. */
  hear(message: unknown, life: PetLife | null): void;
  /** Before every frame. `screen`: the one that the first pet is on. `isAsked`: the pointer is on a pet, or on this. */
  update(life: PetLife, screen: PetScreen, isAsked: boolean): void;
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

/** A room of one screen need not say so. */
const screensOf = ({ screens, left: x = 0, top: y = 0, width, height }: PetRoom): readonly PetScreen[] => screens ?? [{ id: 0, x, y, width, height }];

/** Milliseconds between two looks while there is nobody to draw. */
const NOBODY = 100;

class PetPage {
  readonly #app: PetBridge;
  readonly #views = new ScreenViews(new PetPainter(), { down: (at) => this.#press(at), up: () => this.#release() });
  readonly #extra: PageExtra | undefined;
  readonly #touch: Touch;
  readonly #drawing: Drawing;
  /** Where the pointer is. */
  #at: At = [-1, -1];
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
    this.#drawing = new Drawing({ shelf: localStorage, changed: () => this.#enter(), toggled: () => this.#toggleDrawing() });
    this.#touch = new Touch({
      life: () => this.#life,
      catchMouse: (on) => void app.catchMouse(on),
      showCursor: (cursor) => this.#views.showCursor(cursor),
      isOnExtra: (at) => extra?.isAt(at) ?? false,
      wantsAll: () => this.#drawing.isDrawing,
      onClick: (pet) => this.#click(pet),
      onUnlock: () => void app.save({ inCage: false }),
    });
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
    if (this.#drawing.isDrawing) this.#pacing.hurry();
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
        this.#stopDrawing(message.settings);
        this.#hurry();
        // The mouse may lie still, and a pet that begins to follow it comes running at once.
        return this.#touch.moveAgain();
      case "room":
        this.#room = message.room;
        this.#views.show(screensOf(message.room));
        this.#toggleDrawing();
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
        this.#drawing.toggle();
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

  /** Nobody stands on floors while they follow the pointer or sit in the cage. */
  #stopDrawing({ followsCursor, inCage }: PetSettings): void {
    if (this.#drawing.isDrawing && (followsCursor || inCage)) this.#drawing.toggle();
  }

  /** What there is to stand on: what the app has found, and what you have drawn. */
  #enter(): void {
    if (!this.#settings || !this.#room) return;
    const room = this.#drawing.with(this.#room);
    this.#life = this.#life?.enter(room) ?? new PetLife(room, optionsOf(this.#settings), Date.now() % 1e6);
    this.#hurry();
  }

  #point(at: At): void {
    this.#at = at;
    this.#touch.move(at);
    if (this.#drawing.isDrawing && this.#room) this.#drawing.move(at, this.#room);
  }

  #press(at: At): void {
    this.#touch.down();
    // You can still pick them up, and put them into what you have drawn.
    if (!this.#touch.isPressing) this.#drawing.down(at, this.#views.own.screen?.width ?? 0);
  }

  #toggleDrawing(): void {
    this.#views.isDrawnOn = this.#drawing.isDrawing;
    this.#touch.look();
  }

  #release(): void {
    this.#touch.up();
    if (this.#drawing.isDrawing && this.#room) this.#drawing.up(this.#at, this.#room);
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
    this.#draw(life, this.#pacing.due(life, now));
    this.#updateExtra(life);
    // It may have walked under a pointer that stands still, or away from it.
    this.#touch.look();
  }

  #draw(life: PetLife, due: ReadonlySet<Pet>): void {
    const { showsSkeleton = false, showsSurfaces = false } = this.#settings ?? {};
    const marks = showsSurfaces ? marksIn(life) : null;
    const { grips, things } = this.#drawing;
    // Nobody stands on anything while they follow the pointer.
    const drawn = { grips, things: life.world.depth ? [] : things, bar: this.#drawing.bar(this.#views.own.screen?.width ?? 0) };
    for (const view of this.#views.all) {
      // Only the page's own window is zoomed with the app.
      const zoom = view === this.#views.own ? this.#zoom : 1;
      const density = view.window.devicePixelRatio / zoom;
      view.stage.draw(life, density, showsSkeleton, due);
      view.marks.draw(marks);
      view.showDrawn(density, drawn);
    }
  }

  #updateExtra(life: PetLife): void {
    const extra = this.#extra;
    if (!extra) return;
    const view = this.#views.at(life.onPage(life.pet.joints[HEAD]!));
    if (!view.screen) return;
    view.take(extra.element);
    extra.update(life, view.screen, this.#touch.isOverPet);
  }

  /** You have just allowed it: then you want to know how that sounds. */
  #answer(): void {
    const pet = this.#life?.pet;
    if (pet) pet.said = bodyOf(pet).voice;
  }

  #letThemSpeak(life: PetLife, now: number): void {
    const { left = 0, width: wide = 1 } = this.#room ?? {};
    const sideOf = (pet: Pet): number => clamp(((life.onPage([pet.x, pet.floor, pet.z])[0] - left) / wide) * 2 - 1, -1, 1);
    const seconds = this.#voices.hear(life.pets, now / 1000, this.#settings?.speaks ?? false, sideOf);
    if (seconds) void this.#app.speaking(seconds);
  }
}

export const startPetPage = (app: PetBridge, options: PetPageOptions = {}): void => new PetPage(app, options).start();
