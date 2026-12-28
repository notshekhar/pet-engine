/** Their hobbies by name. */
export const PASTIMES = ["skateboard", "fishing", "campfire", "telescope", "sunbathe", "guitar", "book", "plant", "painting", "coffee", "bath", "tree", "blueFlower", "wetFire"] as const;
export type PastimeName = (typeof PASTIMES)[number];
