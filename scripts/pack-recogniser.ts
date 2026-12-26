/**
 * Makes native/ears/recogniser.bin of what YAMNet has learned: `bun scripts/pack-recogniser.ts <yamnet.tflite> <yamnet_class_map.csv>`.
 * Only what the pets care about is kept of its 521 names. native/ears/recogniser.zig reads it. Both files are Google's, under the
 * Apache License 2.0:
 * - https://storage.googleapis.com/mediapipe-models/audio_classifier/yamnet/float32/1/yamnet.tflite. It was trained once more
 *   than the yamnet.h5 of the TensorFlow models, and is far better: of 24 kinds of sounds in ESC-50 it finds 0.87 (mean
 *   average precision), like macOS does, and the other one 0.68.
 * - https://github.com/tensorflow/models/blob/master/research/audioset/yamnet/yamnet_class_map.csv
 */
import { join } from "node:path";

import { NAMES_HEARD } from "../src/hearing/labels";
import { NAMES_OF_STYLES } from "../src/hearing/tune";
import { type Weights, weightsOf } from "./tflite";

/** What YAMNet calls something, where that is not simply the name that macOS has for it. */
const OTHER_NAMES: Readonly<Record<string, string>> = {
  "Bark": "dog_bark", "Yip": "dog_bow_wow", "Bow-wow": "dog_bow_wow", "Howl": "dog_howl", "Canidae, dogs, wolves": "coyote_howl", "Growling": "dog_growl", "Whimper (dog)": "dog_whimper",
  "Meow": "cat_meow", "Caterwaul": "cat_meow", "Purr": "cat_purr", "Roaring cats (lions, tigers)": "lion_roar", "Roar": "lion_roar",
  "Bird vocalization, bird call, bird song": "bird_vocalization", "Chirp, tweet": "bird_chirp_tweet", "Squawk": "bird_squawk", "Coo": "pigeon_dove_coo", "Caw": "crow_caw", "Cluck": "chicken_cluck",
  "Crowing, cock-a-doodle-doo": "rooster_crow", "Quack": "duck_quack", "Honk": "goose_honk", "Hoot": "owl_hoot", "Snake": "snake_hiss", "Rattle": "snake_rattle",
  "Baby cry, infant cry": "baby_crying", "Giggle": "giggling", "Choir": "choir_singing", "Chewing, mastication": "chewing", "Frying (food)": "frying_food", "Chopping (food)": "chopping_food",
  "Doorbell": "door_bell", "Slam": "door_slam", "Shatter": "glass_breaking", "Splinter": "wood_cracking", "Smoke detector, smoke alarm": "smoke_detector", "Civil defense siren": "civil_defense_siren",
  "Police car (siren)": "police_siren", "Ambulance (siren)": "ambulance_siren", "Fire engine, fire truck (siren)": "fire_engine_siren", "Vehicle horn, car horn, honking": "car_horn",
  "Accelerating, revving, vroom": "engine_accelerating_revving", "Skidding": "vehicle_skidding", "Tire squeal": "vehicle_skidding", "Race car, auto racing": "race_car",
  "Waves, surf": "sea_waves", "Stream": "stream_burbling", "Splash, splatter": "liquid_splashing", "Pour": "liquid_pouring", "Bathtub (filling or washing)": "bathtub_filling_washing",
  "Scratching (performance technique)": "disc_scratching", "Wind instrument, woodwind instrument": "wind_instrument",
};
/** Nobody has taught YAMNet these. */
const UNKNOWN: readonly string[] = ["battle_cry", "slurp"];

const [weightsPath, namesPath] = process.argv.slice(2);
if (!weightsPath || !namesPath) throw new Error("Say where yamnet.tflite and yamnet_class_map.csv are");

const simplified = (name: string): string => name.toLowerCase().replace(/[^a-z]+/g, "_").replace(/^_|_$/g, "");

/** Which of its names matter, and what they are called here. */
async function namesToKeep(): Promise<readonly { readonly at: number; readonly name: string }[]> {
  const lines = (await Bun.file(namesPath!).text()).trim().split("\n").slice(1);
  const wanted = new Set([...NAMES_HEARD, ...NAMES_OF_STYLES]);
  const kept = lines.map((line, at) => {
    const name = /^\d+,[^,]+,"?(.*?)"?\r?$/.exec(line)![1]!;
    return { at, name: OTHER_NAMES[name] ?? simplified(name) };
  }).filter(({ name }) => wanted.has(name));
  const missing = [...wanted].filter((name) => !UNKNOWN.includes(name) && !kept.some((one) => one.name === name));
  if (missing.length) throw new Error(`YAMNet has no name for ${missing.join(", ")}`);
  return kept;
}

/** One step of the network. Everything that one input counts for is together. */
interface Step {
  readonly counts: Float32Array;
  readonly begins: Float32Array;
}

/** In a .tflite everything that counts for one output is together. */
function stepOf({ counts: { shape, values }, begins }: Weights): Step {
  const finds = begins.values.length;
  // One that looks at each thing by itself is the right way round already.
  if (shape[0] !== finds) return { counts: values, begins: begins.values };
  const from = values.length / finds;
  return { counts: Float32Array.from(values, (_, i) => values[(i % finds) * from + Math.floor(i / finds)]!), begins: begins.values };
}

/** Its last step, for only some of the names. */
function onlyFor(kept: readonly { readonly at: number }[], { counts, begins }: Step): Step {
  const from = counts.length / begins.length;
  return {
    counts: Float32Array.from({ length: from * kept.length }, (_, i) => counts[Math.floor(i / kept.length) * begins.length + kept[i % kept.length]!.at]!),
    begins: Float32Array.from(kept, ({ at }) => begins[at]!),
  };
}

const bytesOf = (numbers: Float32Array): Buffer => Buffer.from(numbers.buffer, numbers.byteOffset, numbers.byteLength);
const upToFour = (bytes: Buffer): Buffer => Buffer.concat([bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4)]);

function packed({ counts, begins }: Step): Buffer {
  const scales = new Float32Array(begins.length);
  counts.forEach((one, i) => (scales[i % scales.length] = Math.max(scales[i % scales.length]!, Math.abs(one) / 127)));
  const rounded = Int8Array.from(counts, (one, i) => Math.round(one / (scales[i % scales.length]! || 1)));
  return Buffer.concat([bytesOf(scales), bytesOf(begins), upToFour(Buffer.from(rounded.buffer))]);
}

const kept = await namesToKeep();
const names = kept.map(({ name }) => `${name} `).join("");
const text = Buffer.from(names.padEnd(Math.ceil(names.length / 4) * 4));
const length = Buffer.alloc(4);
length.writeUInt32LE(text.length);
const steps = weightsOf(await Bun.file(weightsPath).arrayBuffer()).map(stepOf);
const all = Buffer.concat([length, text, ...[...steps.slice(0, -1), onlyFor(kept, steps.at(-1)!)].map(packed)]);
const out = join(import.meta.dir, "..", "native", "ears", "recogniser.bin");
await Bun.write(out, all);
console.log(`${out}: ${(all.length / 1e6).toFixed(1)} MB, ${kept.length} names`);
