/**
 * A small animal that lives on the desktop. The page in its window simulates
 * and draws it (page.ts); this side tells it what the page cannot see: where
 * the Dock and the windows are, and where the pointer is.
 */
import { ipcMain, powerMonitor, screen } from "electron";

import type { PetRoom } from "../life/room";
import type { PetMessage, PetSettings } from "./protocol";
import { PET_CHANNELS } from "./channels";
import type { Desktop } from "./desktop";
import type { Ears } from "./ears";
import { Hearing } from "./hearing";
import type { PetSettingsStore } from "./settings";
import { type Area, areaOf, isAt, roomOn } from "./screens";
import { surfacesOf } from "./surfaces";
import { Watch } from "./watch";
import { type PetPage, PetWindows } from "./window";

/** The app the pet belongs to. */
export interface PetOwner {
  mayBeSeen(): boolean;
  /** Where the app's own window is: on that screen the pets stay, unless there is a Dock. Null when nobody sees one. */
  bounds(): Electron.Rectangle | null;
  isFullScreen(): boolean;
  /** For the pages that show the settings. */
  settingsChanged(settings: PetSettings): void;
  /** The pet's page has just loaded, and knows nothing yet. */
  pageReady?(): void;
}

export interface DesktopPetDeps {
  readonly settings: PetSettingsStore;
  readonly desktop: Desktop;
  readonly ears: Ears;
  readonly page: PetPage;
  readonly owner: PetOwner;
}

/** Milliseconds between two looks at the desktop, and at the pointer. Most of the day neither moves, and every look costs battery. */
const DESK = { every: 250, everyWhileMoving: 33 } as const;
const POINTER = { every: 60, everyWhileMoving: 16 } as const;

/** Wayland lets no window follow the pointer, or let clicks through. A see-through one over everything would only be in the way. */
export const canHavePet = process.platform !== "linux" || process.env["XDG_SESSION_TYPE"] !== "wayland";

export class DesktopPet {
  readonly #deps: DesktopPetDeps;
  readonly #windows: PetWindows;
  readonly #room: Watch<PetRoom | null>;
  readonly #pointer: Watch<Electron.Point>;
  readonly #hearing: Hearing;
  #settings: PetSettings;
  /** The screens they are on. The page is on the first, and counts from its corner. */
  #areas: readonly Area[] = [];
  #isListening = false;
  /** The screen is locked, or the computer sleeps. */
  #isResting = false;

  constructor(deps: DesktopPetDeps) {
    this.#deps = deps;
    this.#settings = deps.settings.current;
    this.#windows = new PetWindows(deps.page, deps.desktop);
    this.#room = new Watch({ read: () => this.#look(), onChange: (room) => room && this.tell({ kind: "room", room }), ...DESK });
    this.#pointer = new Watch({ read: () => this.#pointerOnPage(), onChange: (at) => this.tell({ kind: "pointer", ...at }), ...POINTER });
    this.#hearing = new Hearing({ ears: deps.ears, areas: () => this.#areas, windows: () => deps.desktop.windows() ?? [], tell: (sound) => this.tell({ kind: "sound", sound }) });
  }

  start(): void {
    this.#answerPages();
    this.#deps.settings.onChange((settings) => this.#change(settings));
    for (const [event, isResting] of [["lock-screen", true], ["suspend", true], ["unlock-screen", false], ["resume", false]] as const) {
      powerMonitor.on(event as "suspend", () => this.#rest(isResting));
    }
    this.#change(this.#settings);
  }

  #rest(isResting: boolean): void {
    this.#isResting = isResting;
    this.tell({ kind: "rest", isResting });
    this.#hear();
  }

  /** One that runs after the pointer has no ears for anything else. */
  #hear(): void {
    const { on, hears, followsCursor } = this.#settings;
    this.#hearing.isOn = on && hears && !followsCursor && !this.#isResting;
  }

  stop(): void {
    this.#hearing.isOn = false;
    this.#room.stop();
    this.#pointer.stop();
    this.#listen(false);
    this.#windows.close();
  }

  tell(message: PetMessage): void {
    this.#windows.send(message);
  }

  #change(settings: PetSettings): void {
    this.#settings = settings;
    this.#deps.owner.settingsChanged(settings);
    if (!settings.on || !canHavePet) return this.stop();
    // The room first: a pet that no longer follows the pointer falls onto what is in it.
    this.#room.start();
    this.#room.look();
    this.tell({ kind: "settings", settings });
    this.#pointer.start();
    this.#listen(settings.followsCursor);
    this.#hear();
  }

  #listen(on: boolean): void {
    if (on === this.#isListening) return;
    this.#isListening = on;
    if (!on) return this.#deps.desktop.unlisten();
    this.#deps.desktop.listen((kind, value) => this.tell(kind === "tap" ? { kind, button: value } : { kind, by: value }));
  }

  /** Opens and moves the windows along with the screens they are on, and says what is there. */
  #look(): PetRoom | null {
    const { owner, desktop } = this.#deps;
    this.#areas = this.#areasNow();
    const film = desktop.fullScreen?.() ?? null;
    // Somebody watches a film or plays a game on that screen.
    const screens = this.#areas.map((area) => ({ ...area, isTaken: film !== null && isAt(film, area) }));
    if (!owner.mayBeSeen() || screens.every(({ isTaken }) => isTaken)) {
      this.#windows.close();
      return null;
    }
    if (this.#windows.isBroken) return null;
    this.#windows.show(screens);
    this.#windows.showOverFullScreen(owner.isFullScreen());
    return { ...roomOn(this.#areas), surfaces: this.#surfaces() };
  }

  /** All the screens there are, the main one first. When they follow the pointer, only the one that it is on. */
  #areasNow(): readonly Area[] {
    if (this.#settings.followsCursor) return [areaOf(screen.getDisplayNearestPoint(screen.getCursorScreenPoint()))];
    const main = screen.getPrimaryDisplay();
    return [main, ...screen.getAllDisplays().filter(({ id }) => id !== main.id)].map((display) => areaOf(display));
  }

  #surfaces(): PetRoom["surfaces"] {
    const { desktop, owner } = this.#deps;
    const bounds = owner.bounds();
    const stay = bounds && this.#areas.find(({ id }) => id === screen.getDisplayMatching(bounds).id);
    return surfacesOf({ screens: this.#areas, ...(stay && { stay }), dock: desktop.dock(), windows: desktop.windows() ?? [], size: this.#settings.size });
  }

  #pointerOnPage(): Electron.Point {
    const { x, y } = screen.getCursorScreenPoint();
    const [own] = this.#areas;
    return { x: x - (own?.x ?? 0), y: y - (own?.y ?? 0) };
  }

  #answerPages(): void {
    const { settings, owner } = this.#deps;
    // The pet's own page.
    ipcMain.handle(PET_CHANNELS.ready, () => {
      this.tell({ kind: "settings", settings: this.#settings });
      // Neither has told this page anything yet.
      for (const watch of [this.#room, this.#pointer]) {
        watch.stop();
        watch.start();
      }
      owner.pageReady?.();
    });
    ipcMain.handle(PET_CHANNELS.speaking, (_event, seconds: number) => this.#hearing.coverFor(seconds));
    ipcMain.handle(PET_CHANNELS.catchMouse, (_event, on: boolean) => this.#windows.catchMouse(on));
    // The one that shows the settings.
    ipcMain.handle(PET_CHANNELS.settings, () => (canHavePet ? settings.current : null));
    ipcMain.handle(PET_CHANNELS.canHear, () => this.#deps.ears.canHear());
    ipcMain.handle(PET_CHANNELS.surprise, () => this.tell({ kind: "surprise" }));
    ipcMain.handle(PET_CHANNELS.drawSurfaces, () => this.tell({ kind: "draw" }));
    ipcMain.handle(PET_CHANNELS.save, (_event, changes: Parameters<PetSettingsStore["save"]>[0]) => settings.save(changes));
  }
}
