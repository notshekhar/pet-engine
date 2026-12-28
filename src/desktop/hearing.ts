/**
 * Listens along with the person, and tells the pets what they would hear. It only has the sound while some app plays
 * something, and keeps none of it: a moment is looked at once and is gone.
 */
import { Listener } from "../hearing/listener";
import type { PetSound } from "../life/life";
import type { Ears, OnHeard } from "./ears";
import { type PlayingWindow, soundPlace } from "./soundPlace";
import type { Box } from "./surfaces";

export interface HearingDeps {
  readonly ears: Ears;
  /** The screens the pets are on, once there are any. The page counts from the corner of the first. */
  readonly areas: () => readonly Box[];
  readonly windows: () => readonly PlayingWindow[];
  readonly tell: (sound: PetSound) => void;
}

/** Milliseconds between two looks at who plays something. */
const LOOKS_EVERY = 500;
/** After so many looks without anybody it stops listening. An app that pauses for a moment goes on. */
const STAYS_FOR = 8;
/** It could not listen. After so many looks it tries once more. */
const TRIES_AGAIN = 60;
/** What a pet calls is still in the computer's sound for this long, in milliseconds, and in what is made of it (native/ears/understanding.zig). */
const ECHOES = { inSound: 400, inLabels: 2000 } as const;
/** How much of the side it comes from is new with each moment. */
const SIDE_FOLLOWS = 0.05;

export class Hearing {
  readonly #deps: HearingDeps;
  readonly #listener: Listener;
  #timer: ReturnType<typeof setInterval> | null = null;
  #isListening = false;
  /** Looks since somebody played something, and until it may try again. */
  #quietFor = 0;
  #waits = 0;
  #players: readonly number[] = [];
  #side = 0;
  /** Until when one of the pets is to be heard itself. */
  #coveredUntil = 0;

  constructor(deps: HearingDeps) {
    this.#deps = deps;
    this.#listener = new Listener((heard) => {
      const areas = deps.areas();
      if (areas.length) deps.tell({ ...heard, ...soundPlace(areas, deps.windows(), this.#players, this.#side) });
    });
  }

  set isOn(isOn: boolean) {
    if (isOn === (this.#timer !== null)) return;
    if (isOn) this.#start();
    else this.#stop();
  }

  /** For so many seconds one of the pets calls. The computer plays that too, and none of them is to jump at it. */
  coverFor(seconds: number): void {
    this.#coveredUntil = Math.max(this.#coveredUntil, Date.now() + seconds * 1000);
  }

  #isCovered(echo: number): boolean {
    return Date.now() < this.#coveredUntil + echo;
  }

  #start(): void {
    this.#timer = setInterval(() => this.#look(), LOOKS_EVERY);
    // At once, whoever plays: that is when macOS asks, and the person has just switched it on.
    this.#quietFor = this.#waits = 0;
    this.#listen();
  }

  #stop(): void {
    clearInterval(this.#timer ?? undefined);
    this.#timer = null;
    this.#unlisten();
  }

  #look(): void {
    if (this.#isCovered(ECHOES.inLabels)) return;
    const players = this.#deps.ears.players();
    this.#quietFor = players.length ? 0 : this.#quietFor + 1;
    if (players.length) this.#players = players;
    if (this.#waits > 0) this.#waits--;
    if (players.length && !this.#isListening && !this.#waits) this.#listen();
    else if (this.#isListening && this.#quietFor > STAYS_FOR) this.#unlisten();
  }

  #listen(): void {
    this.#isListening = this.#deps.ears.listen(this.#hear);
    if (!this.#isListening) this.#waits = TRIES_AGAIN;
  }

  #fail(): void {
    this.#unlisten();
    this.#waits = TRIES_AGAIN;
  }

  #unlisten(): void {
    if (!this.#isListening) return;
    this.#isListening = false;
    this.#deps.ears.unlisten();
    this.#listener.forget();
  }

  readonly #hear: OnHeard = (what, value) => {
    if (what === "failed") return this.#fail();
    if (this.#isCovered(what === "labels" ? ECHOES.inLabels : ECHOES.inSound)) return;
    if (what === "labels") return this.#listener.understand(value);
    const [loud, side, low, bands] = value;
    this.#side += (side - this.#side) * SIDE_FOLLOWS;
    this.#listener.hear({ loud, low, bands });
  };
}
