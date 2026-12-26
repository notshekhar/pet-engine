/** `PetBridge`, for the preload of an app with a pet. */
import { ipcRenderer } from "electron";

import type { PetBridge, PetMessage, PetSettings } from "./protocol";
import { PET_CHANNELS } from "./channels";

function listen<T>(channel: string, listener: (value: T) => void): () => void {
  const hear = (_event: unknown, value: T): void => listener(value);
  ipcRenderer.on(channel, hear);
  return () => void ipcRenderer.off(channel, hear);
}

export const petBridge = (isDevBuild: boolean): PetBridge => ({
  isDevBuild,
  settings: () => ipcRenderer.invoke(PET_CHANNELS.settings),
  canHear: () => ipcRenderer.invoke(PET_CHANNELS.canHear),
  save: (changes) => ipcRenderer.invoke(PET_CHANNELS.save, changes),
  onSettings: (listener) => listen<PetSettings>(PET_CHANNELS.settingsChanged, listener),
  surprise: () => ipcRenderer.invoke(PET_CHANNELS.surprise),
  drawSurfaces: () => ipcRenderer.invoke(PET_CHANNELS.drawSurfaces),
  ready: () => ipcRenderer.invoke(PET_CHANNELS.ready),
  onMessage: (listener) => listen<PetMessage>(PET_CHANNELS.tell, listener),
  speaking: (seconds) => ipcRenderer.invoke(PET_CHANNELS.speaking, seconds),
  catchMouse: (on) => ipcRenderer.invoke(PET_CHANNELS.catchMouse, on),
});
