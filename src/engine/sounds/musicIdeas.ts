/** What a pet does by itself for as long as there is music. Everything else can wait for the last note. */
import type { IdeaName } from "../habits";
import { type Pet, type Plan, pickBetween } from "../pet";
import { mix } from "../vectors";

type MusicIdea = readonly [name: IdeaName, weight: number, plan: () => readonly Plan[]];

/** The more energy the song has, the more they jump, and the less they lie about. */
export function musicIdeas(pet: Pet, energy: number): MusicIdea[] {
  return [
    ["groove", 5, () => [{ do: "dance", for: pickBetween(pet, 7, 12) }]],
    ["strut", 3, () => [{ do: "strut" }]],
    ["whirl", 2, () => [{ do: "whirl" }]],
    ["pogo", mix(0.8, 3.4, energy), () => [{ do: "pogo", for: pickBetween(pet, 4, 7) }]],
    ["sing", 2.4, () => [{ do: "sing", for: pickBetween(pet, 6, 10) }]],
    ["stomp", mix(1.4, 3, energy), () => [{ do: "stomp", for: pickBetween(pet, 5, 8) }]],
    ["drum", 2.4, () => [{ do: "drum", for: pickBetween(pet, 5, 9) }]],
    ["statue", 1.6, () => [{ do: "statue" }]],
    ["moonwalk", 2, () => [{ do: "moonwalk" }]],
    ["rollOver", 1, () => [{ do: "rollOver", for: 3.5 }]],
    ["tumble", energy, () => [{ do: "tumble" }]],
    ["listenIn", mix(2.6, 0.6, energy), () => [{ do: "listenIn", for: pickBetween(pet, 5, 9) }]],
  ];
}

/** To a quiet song they rock, hum, and lie there with their eyes closed. */
export function calmMusicIdeas(pet: Pet): MusicIdea[] {
  return [
    ["groove", 5, () => [{ do: "dance", for: pickBetween(pet, 9, 15) }]],
    ["listenIn", 5, () => [{ do: "listenIn", for: pickBetween(pet, 8, 14) }]],
    ["sing", 2, () => [{ do: "sing", for: pickBetween(pet, 7, 10) }]],
    ["strut", 1.6, () => [{ do: "strut" }]],
    ["whirl", 1, () => [{ do: "whirl" }]],
    ["rollOver", 1, () => [{ do: "rollOver", for: 4.5 }]],
    ["moonwalk", 0.7, () => [{ do: "moonwalk" }]],
  ];
}
