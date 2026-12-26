/** The pets' settings, kept wherever their app keeps things. The pet belongs to the computer it is seen on. */
import { ANIMALS, DEFAULT_PET } from "../engine/animals";
import { PET_SIZES } from "../life/room";
import type { PetSettings } from "./protocol";

export interface PetSetting {
  readonly key: string;
  readonly default: boolean | string | readonly string[];
  /** What it can be, or be a list of, when it is not a switch. */
  readonly options?: readonly string[];
}

export const PET_SETTINGS: Record<keyof PetSettings, PetSetting> = {
  on: { key: "pet.on", default: false },
  kind: { key: "pet.kind", default: DEFAULT_PET, options: ANIMALS.map(({ id }) => id) },
  friends: { key: "pet.friends", default: [], options: ANIMALS.map(({ id }) => id) },
  size: { key: "pet.size", default: "medium", options: PET_SIZES },
  followsCursor: { key: "pet.followsCursor", default: false },
  inCage: { key: "pet.inCage", default: false },
  hears: { key: "pet.hears", default: false },
  speaks: { key: "pet.speaks", default: false },
  showsSurfaces: { key: "pet.showsSurfaces", default: false },
  showsSkeleton: { key: "pet.showsSkeleton", default: false },
};
const NAMES = Object.keys(PET_SETTINGS) as (keyof PetSettings)[];

/** Where they are kept: a database, or a file. */
export interface Keep {
  get(key: string): unknown;
  set(key: string, value: unknown): void;
}

export interface PetSettingsOptions {
  readonly isDevBuild: boolean;
  /** What is so in this app before anybody has said anything. */
  readonly atFirst?: Partial<PetSettings>;
}

function fits({ default: usual, options }: PetSetting, value: unknown): boolean {
  if (!options) return typeof value === typeof usual;
  const isOption = (one: unknown): boolean => typeof one === "string" && options.includes(one);
  return Array.isArray(usual) ? Array.isArray(value) && value.every(isOption) : isOption(value);
}

export class PetSettingsStore {
  readonly #keep: Keep;
  readonly #options: PetSettingsOptions;
  readonly #listeners = new Set<(settings: PetSettings) => void>();

  constructor(keep: Keep, options: PetSettingsOptions) {
    this.#keep = keep;
    this.#options = options;
  }

  get current(): PetSettings {
    const { isDevBuild, atFirst } = this.#options;
    const read = (name: keyof PetSettings): unknown => {
      const setting = PET_SETTINGS[name];
      const saved = this.#keep.get(setting.key);
      return fits(setting, saved) ? saved : (atFirst?.[name] ?? setting.default);
    };
    const settings = Object.fromEntries(NAMES.map((name) => [name, read(name)])) as unknown as PetSettings;
    return { ...settings, showsSkeleton: isDevBuild && settings.showsSkeleton };
  }

  /** Saves what changed; anything that is no pet setting, or cannot be one's value, is left out. */
  save(changes: Partial<Record<keyof PetSettings, unknown>>): PetSettings {
    for (const name of NAMES) {
      if (fits(PET_SETTINGS[name], changes[name])) this.#keep.set(PET_SETTINGS[name].key, changes[name]);
    }
    // One or the other: whoever is locked in cannot come after your mouse.
    if (changes.inCage === true) this.#keep.set(PET_SETTINGS.followsCursor.key, false);
    else if (changes.followsCursor === true) this.#keep.set(PET_SETTINGS.inCage.key, false);
    const { current } = this;
    for (const listener of this.#listeners) listener(current);
    return current;
  }

  onChange(listener: (settings: PetSettings) => void): void {
    this.#listeners.add(listener);
  }
}
