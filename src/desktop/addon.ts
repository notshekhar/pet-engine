/** For an app's build: what the pet sees and hears of the computer. `openDesktop` and `openEars` load what comes of it. */
import { join } from "node:path";

/** A native source to compile to `<name>.node`: `<name>.mm` on a Mac, `<name>.cpp` on Windows. */
export interface NodeAddon {
  readonly name: string;
  /** The folder its sources are in. */
  readonly folder: string;
  /** What it uses of macOS. */
  readonly frameworks: readonly string[];
  /** What it uses of Windows. Without them it is for a Mac only. */
  readonly libraries?: readonly string[];
}

export const DESKTOP_ADDON: NodeAddon = { name: "desktop", folder: join(import.meta.dir, "..", "..", "native"), frameworks: ["Cocoa"], libraries: ["user32", "dwmapi"] };

/** Only a Mac tells what it plays. */
export const EARS_ADDON: NodeAddon = { name: "ears", folder: DESKTOP_ADDON.folder, frameworks: ["Foundation", "CoreAudio", "CoreMedia", "AVFAudio", "SoundAnalysis"] };

/** What the system running this build can compile. */
export const petAddons = (): readonly NodeAddon[] => [DESKTOP_ADDON, EARS_ADDON].filter(({ libraries }) => process.platform === "darwin" || (process.platform === "win32" && libraries));

/** For a Mac app's Info.plist: what macOS says when it asks whether the pets may hear. */
export const HEARING_INFO = { NSAudioCaptureUsageDescription: "Your pets hear what your Mac plays, and react to it: they dance, look up, or hide. Nothing is recorded or sent anywhere." };
