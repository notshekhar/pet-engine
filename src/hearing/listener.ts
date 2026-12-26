/**
 * Makes sense of what the ears tell (native/ears/understanding.zig): when something begins, when it goes bang, when there is music, and
 * when it gets eerie. Nobody can hear that a film is a horror film. But screams, whispers, thunder and a low drone add up,
 * and a bang out of the quiet counts for much. The numbers come from real talking and real songs.
 */
import { type Beat, REMINDS, type SoundName, type Tune } from "../engine/sounds/heard";
import { BeatFinder } from "./beat";
import { type Labels, eerinessOf, meaningOf, musicIn, talkIn } from "./labels";
import { Loudness } from "./loudness";
import { Onsets } from "./onsets";
import { TuneReader } from "./tune";

/** Loudness in dB, from -90 to 0. `low`: only the low notes. `bands`: each of them, from the lowest notes to the highest. */
export interface Moment {
  readonly loud: number;
  readonly low: number;
  readonly bands: readonly number[];
}

/** As native/ears/moments.zig counts them. */
export const MOMENTS_PER_SECOND = 50;

export interface HeardSound {
  readonly what: SoundName;
  readonly beat: Beat | null;
  /** What the music is like right now. */
  readonly tune: Tune | null;
}

/** Quieter than this is silence. */
const FAINT = -55;
/** After so many seconds of silence whatever comes is something new. */
const NEW_AFTER = 1.5;
/** A bang: so much louder than the loudest there has been lately, and so loud, in dB. Nobody who talks or sings gets over 9. */
const BANG = { over: 10, least: -20 } as const;
/** In a song a drum is no bang, unless it is this much louder than all of the others. */
const BANG_IN_SONG = 16;
/** Out of silence everything is louder, for this long, in seconds. Then only this is loud enough to jump: a song begins at less. */
const SETTLES_IN = 1;
const BLAST = -3;
/** Seconds that nothing is a bang after one. */
const BANGS_APART = 4;

/** Seconds until the same sound is told again. */
const TELLS_AGAIN = 4;
/** Seconds between two looks at the beat. */
const LABELS_EVERY = 0.75;

/** How sure it has to be of music, also when there is a beat, and when it is over. Shorter than `least` seconds it was only a jingle. */
const MUSIC = { begins: 0.55, onBeat: 0.4, ends: 0.25, least: 1.4 } as const;

/** With so much energy it is music to dance to: when there is a beat, and also when that is too fast or too wild to follow. */
const LIVELY = { onBeat: 0.2, anyway: 0.55 } as const;

/** After a quiet part all of it is there again: so much more of the low notes, in dB. For that there has to have been some music. */
const DROP = { over: 8, after: 6, apart: 12 } as const;

/** Somebody talks: how sure it has to be, and for how many seconds. More than of music, or it is a song. */
const TALK = { sure: 0.6, overMusic: 0.1, least: 2.2 } as const;
/** They stop for breath: so much quieter, in dB, for so many seconds. That often it is told, at most. */
const PAUSE = { under: 16, least: 0.45, apart: 7 } as const;

/** From here on it is a horror film, and until it has sunk to there. */
const HORROR = { begins: 1, ends: 0.35, most: 2 } as const;
/** Seconds after which fear is down to a third. */
const FORGETS_IN = 14;
/** A bang when it is eerie already. */
const JUMP_SCARE = 0.5;
/** A second of a low drone without a beat. It makes them uneasy, and never more than that by itself. */
const DRONE = { each: 0.08, most: 0.6 } as const;

export class Listener {
  readonly #tell: (sound: HeardSound) => void;
  readonly #onsets = new Onsets(MOMENTS_PER_SECOND);
  readonly #beat = new BeatFinder(MOMENTS_PER_SECOND);
  readonly #tune = new TuneReader(MOMENTS_PER_SECOND);
  #t = 0;
  readonly #loudness = new Loudness(FAINT, MOMENTS_PER_SECOND);
  #silentFor = NEW_AFTER;
  #soundFor = 0;
  #bangedAt = -Infinity;
  readonly #toldAt = new Map<SoundName, number>();
  /** Seconds of music so far. */
  #music = 0;
  #droppedAt = 0;
  /** And of talking, and since somebody stopped for breath. */
  #talk = 0;
  #breath = 0;
  #pausedAt = 0;
  #hasBeat = false;
  #isDroning = false;
  #fear = 0;
  #isHorror = false;

  constructor(tell: (sound: HeardSound) => void) {
    this.#tell = tell;
  }

  hear({ loud, low, bands }: Moment): void {
    this.#t += 1 / MOMENTS_PER_SECOND;
    this.#beat.hear(this.#onsets.hear(bands));
    if (loud > FAINT) this.#tune.hear(bands);
    this.#isDroning = loud > FAINT && loud - low < 4;
    this.#listenForBangs(loud);
    this.#loudness.hear(loud, low);
    this.#listenForDrops();
    this.#listenForPauses(loud);
    this.#fear *= Math.exp(-1 / (FORGETS_IN * MOMENTS_PER_SECOND));
    if (this.#isHorror && this.#fear < HORROR.ends) this.#isHorror = false;
    if (this.#isHorror) this.#remind("horror");
  }

  understand(labels: Labels): void {
    this.#tune.understand(labels);
    // Whoever raps talks, and on the beat.
    const beat = musicIn(labels) > MUSIC.onBeat ? this.#beat.find() : null;
    this.#followTalk(labels, beat !== null);
    this.#followMusic(labels, beat);
    this.#feel(eerinessOf(labels) * LABELS_EVERY);
    const hasDrone = this.#isDroning && musicIn(labels) > MUSIC.ends && !this.#hasBeat;
    if (hasDrone && this.#fear < DRONE.most) this.#feel(DRONE.each * LABELS_EVERY);
    const what = meaningOf(labels, this.#music >= MUSIC.least);
    if (what) this.#tellOnce(what);
  }

  /** What was played is over. What there was of music and fear goes with it. */
  forget(): void {
    this.#music = this.#talk = this.#fear = 0;
    this.#hasBeat = false;
    this.#onsets.forget();
    this.#beat.forget();
    this.#tune.forget();
    this.#loudness.forget();
    this.#silentFor = NEW_AFTER;
    this.#isHorror = false;
  }

  #listenForBangs(loud: number): void {
    const isSilent = loud < FAINT;
    if (!isSilent && this.#silentFor >= NEW_AFTER) {
      this.#soundFor = 0;
      this.#tellOnce("start");
    }
    this.#silentFor = isSilent ? this.#silentFor + 1 / MOMENTS_PER_SECOND : 0;
    this.#soundFor += 1 / MOMENTS_PER_SECOND;
    const isSettling = this.#soundFor < SETTLES_IN;
    if (isSettling ? loud > BLAST : loud > BANG.least && loud - this.#loudness.peak > (this.#music >= MUSIC.least ? BANG_IN_SONG : BANG.over)) this.#bang();
  }

  #bang(): void {
    if (this.#t < this.#bangedAt + BANGS_APART) return;
    this.#bangedAt = this.#t;
    if (this.#fear > 0.2) this.#feel(JUMP_SCARE);
    this.#tellOnce("fright");
  }

  #listenForDrops(): void {
    if (!this.#hasBeat || this.#music < DROP.after || this.#loudness.lowRise < DROP.over || this.#t < this.#droppedAt + DROP.apart) return;
    this.#droppedAt = this.#t;
    this.#tell({ what: "drop", beat: null, tune: this.#tune.tune });
  }

  #listenForPauses(loud: number): void {
    const isPausing = this.#talk >= TALK.least && loud < this.#loudness.peak - PAUSE.under;
    this.#breath = isPausing ? this.#breath + 1 / MOMENTS_PER_SECOND : 0;
    if (this.#breath < PAUSE.least || this.#t < this.#pausedAt + PAUSE.apart) return;
    this.#pausedAt = this.#t;
    this.#tell({ what: "pause", beat: null, tune: null });
  }

  #feel(more: number): void {
    this.#fear = Math.max(0, Math.min(HORROR.most, this.#fear + more));
    if (this.#fear >= HORROR.begins) this.#isHorror = true;
  }

  #followTalk(labels: Labels, isOnBeat: boolean): void {
    const sure = talkIn(labels);
    this.#talk = !isOnBeat && sure > TALK.sure && sure > musicIn(labels) + TALK.overMusic ? this.#talk + LABELS_EVERY : 0;
    if (this.#talk >= TALK.least && !this.#isHorror) this.#remind("talk");
  }

  #followMusic(labels: Labels, beat: Beat | null): void {
    const sure = musicIn(labels);
    if (sure >= (beat ? MUSIC.onBeat : MUSIC.begins)) this.#music += LABELS_EVERY;
    else if (sure < MUSIC.ends) this.#music = 0;
    // Nobody dances to a horror film.
    if (this.#music < MUSIC.least || this.#isHorror || this.#talk) return void (this.#hasBeat = false);
    this.#hasBeat = beat !== null;
    const { tune } = this.#tune;
    const isLively = tune.energy > (beat ? LIVELY.onBeat : LIVELY.anyway);
    this.#remind(isLively ? "music" : "calmMusic", isLively ? beat : null, tune);
  }

  #remind(what: SoundName, beat: Beat | null = null, tune: Tune | null = null): void {
    if (this.#t < (this.#toldAt.get(what) ?? -Infinity) + REMINDS) return;
    this.#toldAt.set(what, this.#t);
    this.#tell({ what, beat, tune });
  }

  #tellOnce(what: SoundName): void {
    if (this.#t < (this.#toldAt.get(what) ?? -Infinity) + TELLS_AGAIN) return;
    this.#toldAt.set(what, this.#t);
    this.#tell({ what, beat: null, tune: null });
  }
}
