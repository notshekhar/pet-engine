/** What a pet's app (desktop/) and its page (life/, page/) say to each other. Everything is in points from the page's top left. */
import type { PetKind } from "../engine/animals";
import type { SurpriseName } from "../engine/surprises";
import type { PetSound } from "../life/life";
import type { PetRoom, PetSize } from "../life/room";

export interface PetSettings {
  readonly on: boolean;
  readonly kind: PetKind;
  /** Others on the screen with it (desktop/choosing.ts). */
  readonly friends: readonly PetKind[];
  readonly size: PetSize;
  readonly followsCursor: boolean;
  /** They are locked in a cage (engine/cage.ts). Then they follow nobody. */
  readonly inCage: boolean;
  /** They hear what the computer plays (desktop/hearing.ts). Only after the person said so. */
  readonly hears: boolean;
  /** Some of what they say is to be heard too, softly (voice/voices.ts). */
  readonly speaks: boolean;
  /** Marks every edge they can stand on (page/surfaceMarks.ts). */
  readonly showsSurfaces: boolean;
  /** Draws its bones too: for whoever works on it. A released app never does. */
  readonly showsSkeleton: boolean;
}

export type PetMessage =
  | { readonly kind: "settings"; readonly settings: PetSettings }
  | { readonly kind: "room"; readonly room: PetRoom }
  | { readonly kind: "pointer"; readonly x: number; readonly y: number }
  /** A mouse button went down anywhere: 0 left, 1 right, 2 middle. */
  | { readonly kind: "tap"; readonly button: number }
  /** The wheel was turned anywhere, by this many points. */
  | { readonly kind: "wheel"; readonly by: number }
  | { readonly kind: "sound"; readonly sound: PetSound }
  /** The person wants something to happen: this, or anything. */
  | { readonly kind: "surprise"; readonly name?: SurpriseName }
  /** The person wants to draw floors and boxes of their own (page/drawingBoard.ts), or is done with it. */
  | { readonly kind: "draw" }
  /** The app's own, for what it added to the page (`PageExtra`). */
  | { readonly kind: "app"; readonly message: unknown }
  /** Nobody can see it: the screen is locked or the computer sleeps. */
  | { readonly kind: "rest"; readonly isResting: boolean };

/** What the pages of a pet's app can ask of it (desktop/bridge.ts). */
export interface PetBridge {
  /** The app runs from source: whoever works on the pet can see its bones. */
  readonly isDevBuild: boolean;
  /** Null where a computer cannot have one. */
  settings(): Promise<PetSettings | null>;
  /** Whether this computer can tell what it plays. */
  canHear(): Promise<boolean>;
  save(changes: Partial<PetSettings>): Promise<PetSettings>;
  onSettings(listener: (settings: PetSettings) => void): () => void;
  /** Lets something happen to them now. */
  surprise(): Promise<void>;
  /** Lets the person draw floors and boxes for them on the screen, until they say that they are done. */
  drawSurfaces(): Promise<void>;
  /** For the pet's own page, once it listens. */
  ready(): Promise<void>;
  onMessage(listener: (message: PetMessage) => void): () => void;
  /** One of them is heard for so many seconds: whoever listens to the computer is not to take that for something else. */
  speaking(seconds: number): Promise<void>;
  /** Clicks go to the pet's window; otherwise they go to what is behind it. */
  catchMouse(on: boolean): Promise<void>;
}
