/**
 * The windows the pets live in, one for every screen: see-through, as large as
 * the screen, above everything, and not there for the mouse. Only while the
 * pointer is on a pet do they take clicks. They never take the keyboard, so
 * whatever the person types goes on going where it went.
 *
 * All of them belong to one page. It is in the first, and opens the others
 * itself (screenViews.ts), because only then can it draw in them.
 */
import { BrowserWindow, type BrowserWindowConstructorOptions } from "electron";

import type { PetMessage } from "./protocol";
import { PET_CHANNELS, SCREEN_WINDOW } from "./channels";
import type { Desktop } from "./desktop";
import type { Area } from "./screens";
import type { Box } from "./surfaces";

/** The page that calls `startPetPage` (page.ts), as the app serves it. */
export interface PetPage {
  readonly url: string;
  /** Has to give it a `PetBridge` (bridge.ts). */
  readonly preloadPath: string;
  /** For the preload, on its command line. */
  readonly preloadArguments?: string[];
}

/** One screen. */
export interface Shown extends Area {
  /** Something fills this screen that no pet may be in front of. */
  readonly isTaken: boolean;
}

const isMac = process.platform === "darwin";

const boundsOf = ({ x, y, width, height }: Box): Box => ({ x, y, width, height });

const optionsFor = ({ preloadPath, preloadArguments = [] }: PetPage, area: Box): BrowserWindowConstructorOptions => ({
  ...boundsOf(area),
  show: false,
  transparent: true,
  frame: false,
  hasShadow: false,
  resizable: false,
  movable: false,
  minimizable: false,
  fullscreenable: false,
  focusable: false,
  skipTaskbar: true,
  // The first click on it is already one for the pet, though its app is behind.
  acceptFirstMouse: true,
  // A panel takes clicks without bringing the app forward.
  ...(isMac ? { type: "panel" } : {}),
  webPreferences: {
    preload: preloadPath,
    additionalArguments: preloadArguments,
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: false,
    // It is never in front, and still has to move.
    backgroundThrottling: false,
    // Nobody has to click on a pet before it may meow.
    autoplayPolicy: "no-user-gesture-required",
  },
});

export class PetWindows {
  readonly #page: PetPage;
  readonly #desktop: Pick<Desktop, "stayShown">;
  /** By the number of their screen. The first one is the page's own, whatever screen that is on. */
  readonly #others = new Map<number, BrowserWindow>();
  #own: BrowserWindow | null = null;
  #screens: readonly Shown[] = [];
  /** The page has something to show. */
  #isReady = false;
  #isOverFullScreen = false;
  #isCatching = false;
  /** Its page crashed. Opened again it would most likely do so again, for ever: it stays away until it is closed on purpose. */
  #isBroken = false;

  constructor(page: PetPage, desktop: Pick<Desktop, "stayShown">) {
    this.#page = page;
    this.#desktop = desktop;
  }

  get isBroken(): boolean {
    return this.#isBroken;
  }

  /** On these screens, and no others. The page's own window is on the first. */
  show(screens: readonly Shown[]): void {
    this.#screens = screens;
    const [first, ...others] = screens;
    if (!first) return;
    if (!this.#own) this.#open(first);
    else if (this.#isReady) place(this.#own, first);
    for (const screen of others) {
      const window = this.#others.get(screen.id);
      if (window) place(window, screen);
    }
  }

  #open(area: Shown): void {
    const window = new BrowserWindow(optionsFor(this.#page, area));
    this.#own = window;
    this.#isReady = false;
    window.on("closed", () => {
      if (this.#own === window) this.#own = null;
    });
    this.#settle(window);
    window.once("ready-to-show", () => {
      this.#isReady = true;
      place(window, this.#screens[0] ?? area);
    });
    const { webContents } = window;
    webContents.on("render-process-gone", () => {
      this.close();
      this.#isBroken = true;
    });
    webContents.setWindowOpenHandler(({ frameName }) => {
      const screen = this.#screenNamed(frameName);
      return screen ? { action: "allow", overrideBrowserWindowOptions: optionsFor(this.#page, screen) } : { action: "deny" };
    });
    webContents.on("did-create-window", (opened, { frameName }) => this.#keep(opened, this.#screenNamed(frameName)));
    webContents.on("will-navigate", (event) => event.preventDefault());
    void window.loadURL(this.#page.url);
  }

  /** Never the first one: the page is on that. */
  #screenNamed(name: string): Shown | undefined {
    return this.#screens.slice(1).find(({ id }) => name === `${SCREEN_WINDOW}${id}`);
  }

  /** The page has opened it, and closes it when its screen is gone. */
  #keep(window: BrowserWindow, screen: Shown | undefined): void {
    if (!screen) return window.destroy();
    const { id } = screen;
    this.#others.set(id, window);
    window.on("closed", () => {
      if (this.#others.get(id) === window) this.#others.delete(id);
    });
    window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    window.webContents.on("will-navigate", (event) => event.preventDefault());
    this.#settle(window);
    place(window, screen);
  }

  #settle(window: BrowserWindow): void {
    // Above the Dock, which it walks in front of.
    window.setAlwaysOnTop(true, "status");
    this.#showOnAllSpaces(window);
    this.#desktop.stayShown(window.getNativeWindowHandle());
    window.setIgnoreMouseEvents(!this.#isCatching);
  }

  get #all(): readonly BrowserWindow[] {
    return [...(this.#own ? [this.#own] : []), ...this.#others.values()].filter((window) => !window.isDestroyed());
  }

  /** Over its own full-screen app it belongs there; over somebody's full-screen film it does not. */
  showOverFullScreen(on: boolean): void {
    if (on === this.#isOverFullScreen) return;
    this.#isOverFullScreen = on;
    for (const window of this.#all) this.#showOnAllSpaces(window);
  }

  #showOnAllSpaces(window: BrowserWindow): void {
    window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: this.#isOverFullScreen, skipTransformProcessType: true });
  }

  /** The pointer is on one of them only. */
  catchMouse(on: boolean): void {
    this.#isCatching = on;
    for (const window of this.#all) window.setIgnoreMouseEvents(!on);
  }

  send(message: PetMessage): void {
    if (this.#own && !this.#own.isDestroyed()) this.#own.webContents.send(PET_CHANNELS.tell, message);
  }

  close(): void {
    this.#isBroken = this.#isCatching = false;
    for (const window of this.#all) window.destroy();
    this.#others.clear();
    this.#own = null;
  }
}

/** Where its screen is, and only while nothing else has that to itself. */
function place(window: BrowserWindow, screen: Shown): void {
  if (window.isDestroyed()) return;
  const [now, wanted] = [window.getBounds(), boundsOf(screen)];
  if (JSON.stringify(boundsOf(now)) !== JSON.stringify(wanted)) window.setBounds(wanted);
  if (screen.isTaken === !window.isVisible()) return;
  if (screen.isTaken) window.hide();
  else window.showInactive();
}
