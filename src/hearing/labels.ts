/** From the names that native/ears/recogniser.zig has for sounds to the few that mean something to a pet. They are the ones that macOS uses. */
import type { SoundName } from "../engine/sounds/heard";

/** What it is, and how sure the computer is of it, from 0 to 1. The surest first. */
export type Labels = readonly (readonly [name: string, sure: number])[];

/** Sounds that are over again soon. The first ones matter more than the ones after them. */
const MEANINGS: readonly (readonly [SoundName, least: number, names: readonly string[]])[] = [
  ["fright", 0.5, ["screaming", "gunshot_gunfire", "artillery_fire", "glass_breaking", "boom", "eruption", "lion_roar", "battle_cry", "firecracker", "smoke_detector"]],
  ["storm", 0.5, ["thunderstorm", "thunder"]],
  ["howl", 0.5, ["dog_howl", "coyote_howl", "siren", "police_siren", "ambulance_siren", "fire_engine_siren", "civil_defense_siren"]],
  ["dog", 0.55, ["dog", "dog_bark", "dog_bow_wow", "dog_growl", "dog_whimper"]],
  ["cat", 0.5, ["cat", "cat_meow", "cat_purr"]],
  ["whistle", 0.6, ["whistling", "finger_snapping"]],
  ["sneeze", 0.6, ["sneeze"]],
  ["bird", 0.6, ["bird", "bird_vocalization", "bird_chirp_tweet", "bird_squawk", "pigeon_dove_coo", "crow_caw", "chicken_cluck", "rooster_crow", "duck_quack", "goose_honk"]],
  ["crying", 0.55, ["crying_sobbing", "baby_crying"]],
  ["laughter", 0.6, ["laughter", "baby_laughter", "giggling", "belly_laugh", "chuckle_chortle", "snicker"]],
  ["applause", 0.6, ["applause", "cheering", "clapping"]],
  ["ring", 0.6, ["knock", "door_bell", "telephone", "telephone_bell_ringing", "ringtone", "alarm_clock"]],
  ["snore", 0.6, ["snoring"]],
  ["food", 0.6, ["chewing", "frying_food", "slurp", "biting", "cutlery_silverware", "chopping_food", "microwave_oven"]],
  ["water", 0.65, ["water", "ocean", "sea_waves", "rain", "waterfall", "stream_burbling", "liquid_splashing", "liquid_pouring", "bathtub_filling_washing"]],
  ["car", 0.65, ["race_car", "engine_accelerating_revving", "vehicle_skidding", "motorcycle", "car_horn", "train_horn", "helicopter"]],
];
/** While there is music, only this much surer counts. */
const OVER_MUSIC = 0.2;
/** And these do not count at all then: they are what drums, bells and pipes are taken for. A kick drum is no gunshot, and a vibraphone no telephone. */
const SOUNDS_LIKE_MUSIC: ReadonlySet<string> = new Set([
  "gunshot_gunfire", "artillery_fire", "boom", "eruption", "firecracker", "smoke_detector", "siren", "civil_defense_siren", "whistling", "finger_snapping", "clapping",
  "knock", "door_bell", "telephone", "telephone_bell_ringing", "ringtone", "alarm_clock", "chopping_food", "cutlery_silverware", "microwave_oven",
  "bird", "bird_vocalization", "bird_chirp_tweet", "bird_squawk", "pigeon_dove_coo", "goose_honk", "duck_quack", "race_car", "engine_accelerating_revving", "motorcycle", "car_horn", "train_horn", "helicopter",
]);

export const sureOf = (labels: Labels, names: readonly string[]): number => labels.reduce((most, [name, sure]) => (names.includes(name) ? Math.max(most, sure) : most), 0);

const MUSIC = ["music", "singing", "choir_singing"];
const TALK = ["speech"];
export const musicIn = (labels: Labels): number => sureOf(labels, MUSIC);
export const talkIn = (labels: Labels): number => sureOf(labels, TALK);

/** `isSong`: there has been music for a while. */
export function meaningOf(labels: Labels, isSong: boolean): SoundName | null {
  const heard = isSong ? labels.filter(([name]) => !SOUNDS_LIKE_MUSIC.has(name)) : labels;
  return MEANINGS.find(([, least, names]) => sureOf(heard, names) >= least + (isSong || musicIn(labels) > 0.5 ? OVER_MUSIC : 0))?.[0] ?? null;
}

/** How eerie each of these is, in a second of it. None of them alone makes a horror film. */
const EERIE: readonly (readonly [each: number, names: readonly string[]])[] = [
  [0.7, ["screaming"]],
  [0.45, ["theremin", "gasp", "dog_growl", "lion_roar"]],
  [0.35, ["coyote_howl", "dog_howl", "owl_hoot", "snake_hiss", "snake_rattle", "glass_breaking"]],
  [0.28, ["whispering", "thunder", "thunderstorm", "crying_sobbing", "door_slam", "squeak"]],
  [0.15, ["breathing", "knock", "church_bell", "wind", "wood_cracking", "crow_caw", "boom", "eruption", "chainsaw"]],
];
/** Nobody laughs or claps in the middle of it. */
const FUNNY: readonly string[] = ["laughter", "giggling", "belly_laugh", "chuckle_chortle", "applause", "cheering", "children_shouting"];
const FUNNY_COUNTS = 0.6;
/** Nor does anybody play the harp. A flute sounds much like a theremin, and only one of them is for ghosts. */
const SWEET: readonly string[] = ["flute", "harp", "singing_bowl", "acoustic_guitar", "ukulele", "marimba_xylophone", "glockenspiel"];
const SWEET_COUNTS = 0.7;

/** How much more, or less, afraid a second of this makes. */
export const eerinessOf = (labels: Labels): number =>
  EERIE.reduce((sum, [each, names]) => sum + each * sureOf(labels, names), 0) - FUNNY_COUNTS * sureOf(labels, FUNNY) - SWEET_COUNTS * sureOf(labels, SWEET);

/** All that has to be told apart for this. */
export const NAMES_HEARD: readonly string[] = [...new Set([...MUSIC, ...TALK, ...MEANINGS.flatMap(([, , names]) => names), ...EERIE.flatMap(([, names]) => names), ...FUNNY, ...SWEET])];
