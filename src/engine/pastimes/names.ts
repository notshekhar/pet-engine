/** Their hobbies by name. */
export const PASTIMES = ["skateboard", "fishing", "campfire", "telescope", "sunbathe", "guitar", "book", "plant", "painting", "coffee"] as const;
export type PastimeName = (typeof PASTIMES)[number];
