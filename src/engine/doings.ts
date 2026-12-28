/** What an animal never does, because nothing like it would: a horse does not sit in a box, and an elephant does not jump for joy. */
import type { PetKind } from "./animals";
import { type Family, familyOf } from "./families";
import type { IdeaName } from "./habits";
import { PASTIMES, type PastimeName } from "./pastimes/names";
import { toyOf } from "./toys";

/** These need a toy (toys.ts). */
const WITH_TOY: readonly IdeaName[] = ["play", "stalk", "fetch", "juggle", "visitWool", "bringBall"];

/** Nothing for paws that end in a hoof. */
const NOT_ON_HOOVES: readonly IdeaName[] = ["knead", "box", "chaseTail", "hunt", "pushUps", "tumble", "peek", "bubbles", "rollOver", "dig", "drum"];

const NOT_FOR: Record<Family, readonly IdeaName[]> = {
  cat: ["bringBall"],
  bigCat: ["bringBall", "knead", "pushUps", "bubbles", "hello", "tumble", "chaseTail"],
  dog: ["play", "knead", "groom", "meow", "stalk", "box", "hunt", "peek", "juggle", "bubbles", "pushUps"],
  fox: ["knead", "pushUps", "bubbles", "box"],
  nibbler: ["knead", "chaseTail", "hunt", "pushUps", "bubbles", "tumble"],
  bear: ["knead", "hunt", "pushUps", "chaseTail", "peek"],
  horse: NOT_ON_HOOVES,
  herd: NOT_ON_HOOVES,
  pig: NOT_ON_HOOVES.filter((idea) => idea !== "dig" && idea !== "rollOver"),
  elephant: [...NOT_ON_HOOVES.filter((idea) => idea !== "bubbles"), "jump", "hops", "zoomies", "pogo"],
};
/** And what only one of them leaves out. */
const NOT_FOR_KIND: Partial<Record<PetKind, readonly IdeaName[]>> = {
  rabbit: ["trot", "sing"], wolf: ["hello", "chaseTail"], giraffe: ["trot", "hops", "jump", "pogo"], cow: ["hops", "jump", "pogo"], panda: ["groom", "jump", "hops", "zoomies", "pogo"],
  capybara: ["hops", "pogo", "peek", "box"], koala: ["hops", "zoomies", "pogo", "tumble", "dig", "box", "trot"],
};

/** Their hobbies: some take fingers, and some take patience. */
/** Only for those that have them as their own, below. */
const OF_THEIR_OWN: readonly PastimeName[] = ["hotSpring", "eucalyptus"];
const HOBBIES: Record<Family, readonly PastimeName[]> = {
  cat: PASTIMES.filter((hobby) => !OF_THEIR_OWN.includes(hobby)),
  bigCat: ["sunbathe", "fishing", "campfire"],
  dog: ["skateboard", "campfire", "sunbathe"],
  fox: ["campfire", "guitar", "telescope", "fishing"],
  nibbler: ["plant", "book", "coffee", "painting", "telescope"],
  bear: ["fishing", "plant", "coffee", "book", "guitar", "sunbathe", "painting"],
  horse: ["campfire"],
  herd: ["campfire"],
  pig: ["coffee", "sunbathe", "campfire"],
  elephant: ["painting", "plant"],
};
const HOBBIES_OF_KIND: Partial<Record<PetKind, readonly PastimeName[]>> = { giraffe: ["telescope", "campfire"], rat: ["book", "coffee", "telescope", "skateboard"], capybara: ["hotSpring", "sunbathe", "book"], koala: ["eucalyptus", "sunbathe"] };

const isHobby = (idea: string): idea is PastimeName => (PASTIMES as readonly string[]).includes(idea);

/** Whether an animal like this would ever think of it. */
export function doesEver(who: { readonly kind: PetKind }, idea: IdeaName): boolean {
  const family = familyOf(who);
  if (isHobby(idea)) return (HOBBIES_OF_KIND[who.kind] ?? HOBBIES[family]).includes(idea);
  if (WITH_TOY.includes(idea) && !toyOf(who)) return false;
  return !NOT_FOR[family].includes(idea) && !NOT_FOR_KIND[who.kind]?.includes(idea);
}
