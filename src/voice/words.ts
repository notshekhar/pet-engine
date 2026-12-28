/** Which call goes with a word. Only what an animal would really utter is heard: nobody reads "good day" aloud. */
import type { PetKind } from "../engine/animals";
import type { CallName } from "./calls";

/** What a word begins with, in small letters, and how it sounds. The first one that fits counts. */
const SOUNDS: readonly (readonly [begins: RegExp, call: CallName])[] = [
  [/^(m[ei]+a*o+w|mrr?[ao]+w)/, "meow"],
  [/^(pr+t|mrr+p)/, "trill"],
  [/^prr/, "purr"],
  [/^(hss|kh+$)/, "hiss"],
  [/^ek-ek/, "chatter"],
  [/^(wo+f|wuf|bark)/, "bark"],
  [/^yip/, "yip"],
  [/^(aw+o|aro+)/, "howl"],
  [/^(ro+a+r|r+a+w)/, "roar"],
  [/^(g?rr)/, "growl"],
  [/^chuf/, "chuff"],
  [/^nei+gh/, "neigh"],
  [/^(pf+|br+$|h[uf]*f+$|snr|hmpf)/, "snort"],
  [/^mo+$/, "moo"],
  [/^muh/, "moo"],
  [/^(hum+|m+$)/, "hum"],
  [/^(to+t|pra+h)/, "trumpet"],
  [/^oi+n/, "oink"],
  [/^(squee|whee)/, "squeal"],
  [/^(ba+$|meh)/, "bleat"],
  [/^chr/, "chitter"],
  [/^(squeak|e+k|ee)/, "squeak"],
  [/^snif/, "sniff"],
  [/^achoo/, "sneeze"],
  [/^(chomp|munch|nom)/, "crunch"],
];

/** Words that sound like nobody else when one of these says them. They come before the others. */
const ITS_OWN: Partial<Record<PetKind, typeof SOUNDS>> = {
  capybara: [[/^whee/, "whistle"], [/^prr/, "cluck"], [/^wuf/, "boof"], [/^aah/, "sigh"]],
  koala: [[/^grr+[ko]?$/, "grunt"], [/^grr+o+nk/, "bellow"], [/^mm+$/, "coo"], [/^eek/, "peep"], [/^zzz/, "snore"]],
};

/** Higher or lower than the others that call like it. */
const PITCH: Partial<Record<PetKind, number>> = {
  ginger: 0.95, siamese: 0.86, tuxedo: 1.04, calico: 1.1, british: 0.84, persian: 0.92, munchkin: 1.2,
  shiba: 1.12, dachshund: 1.05, corgi: 0.94, wolf: 0.8, "red-panda": 1.15, panda: 0.85, tiger: 0.92, panther: 1.08, zebra: 1.2, giraffe: 0.85, rat: 1.1,
};

export interface Utterance {
  readonly call: CallName;
  /** 1 is as it is. */
  readonly pitch: number;
  /** Capital letters and exclamation marks are loud. From 0 to 1. */
  readonly loud: number;
}

/** Null: this is only to be read. */
export function utteranceFor(kind: PetKind, word: string): Utterance | null {
  // "tk tk!" and "YIP YIP!" are what their first word is.
  const said = word.toLowerCase().replace(/[^a-z\- ].*$/, "").split(" ")[0]!;
  const call = [...(ITS_OWN[kind] ?? []), ...SOUNDS].find(([begins]) => begins.test(said))?.[1];
  if (!call) return null;
  const isShouted = word === word.toUpperCase();
  return { call, pitch: PITCH[kind] ?? 1, loud: isShouted ? 1 : word.endsWith("!") ? 0.8 : 0.55 };
}
