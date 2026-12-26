/** The names `PetBridge`'s calls go by between an app and its pages. */
export const PET_CHANNELS = {
  tell: "pet.tell",
  settingsChanged: "pet.settingsChanged",
  settings: "pet.settings",
  canHear: "pet.canHear",
  save: "pet.save",
  ready: "pet.ready",
  surprise: "pet.surprise",
  drawSurfaces: "pet.drawSurfaces",
  speaking: "pet.speaking",
  catchMouse: "pet.catchMouse",
} as const;
