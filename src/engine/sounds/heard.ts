/** What pets can make of a sound (hearing/ finds out which one it is, react.ts says what they do about it). */
export const SOUNDS = ["start", "fright", "horror", "music", "calmMusic", "drop", "talk", "pause", "cat", "dog", "bird", "howl", "laughter", "applause", "crying", "ring", "food", "storm", "car", "snore", "whistle", "sneeze", "water"] as const;
export type SoundName = (typeof SOUNDS)[number];

/** Seconds from one beat to the next, and until the next one. */
export interface Beat {
  readonly every: number;
  readonly next: number;
}

/** What a song is like. `plain`: nothing in particular. */
export type Style = "rock" | "club" | "soft" | "plain";
export interface Tune {
  /** From 0, a lonely piano, to 1, all that a band has. It goes up and down within a song. */
  readonly energy: number;
  readonly style: Style;
}
/** For whoever says that there is music, and not what it is like. */
export const SOME_TUNE: Tune = { energy: 0.5, style: "plain" };

/** These go on, and are told again every REMINDS seconds for as long as they do. */
export const LASTING = { horror: true, music: true, calmMusic: true, talk: true } as const satisfies Partial<Record<SoundName, true>>;
export const REMINDS = 1;
/** Seconds without a word of it until it is over. */
export const OVER_AFTER = 2.5;
