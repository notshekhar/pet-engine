/**
 * Plays a tune and listens to it with a compiled native/ears/ears.zig: `node scripts/try-ears.cjs <ears.node>`. It fails
 * when that hears no music. For the check on Windows, whose sound nothing else here can try. On a Mac it asks the person.
 */
const { spawn } = require("node:child_process");
const { mkdtempSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join, resolve } = require("node:path");

const RATE = 44_100;
const PLAYS_FOR = 12;
/** The first program that plays something takes a while to start. */
const LISTENS_FOR = 15_000;

/** Plucked strings, three notes at once. */
function strings(t) {
  const root = 220 * 2 ** ([0, 5, 7, 3][Math.floor(t * 2) % 4] / 12);
  const note = (hz) => [1, 2, 3, 4].reduce((sum, over) => sum + Math.sin(2 * Math.PI * hz * over * t) / over ** 1.5, 0);
  return (note(root) + note(root * 1.26) + note(root * 1.5)) * Math.exp(-(t % 0.5) * 5) * 0.12;
}

/** One channel of 16 bits. */
function wavOf(sound) {
  const samples = Int16Array.from({ length: RATE * PLAYS_FOR }, (_, i) => Math.max(-1, Math.min(1, sound(i / RATE))) * 32_767);
  const head = Buffer.alloc(44);
  head.write("RIFF", 0);
  head.writeUInt32LE(36 + samples.byteLength, 4);
  head.write("WAVEfmt ", 8);
  for (const [at, value] of [[16, 16], [24, RATE], [28, RATE * 2], [40, samples.byteLength]]) head.writeUInt32LE(value, at);
  for (const [at, value] of [[20, 1], [22, 1], [32, 2], [34, 16]]) head.writeUInt16LE(value, at);
  head.write("data", 36);
  return Buffer.concat([head, Buffer.from(samples.buffer)]);
}

const play = (file) => (process.platform === "win32" ? spawn("powershell", ["-NoProfile", "-Command", `(New-Object System.Media.SoundPlayer '${file}').PlaySync()`]) : spawn("afplay", [file]));

const ears = require(resolve(process.argv[2]));
const folder = mkdtempSync(join(tmpdir(), "try-ears-"));
const heard = { moments: 0, loudest: -90, music: 0, names: new Set(), players: new Set() };

function finish() {
  ears.unlisten();
  rmSync(folder, { recursive: true, force: true });
  console.log({ ...heard, names: [...heard.names].join(" "), players: [...heard.players].join(" ") });
  const hears = heard.moments > 40 * (LISTENS_FOR / 1000) && heard.loudest > -40 && heard.music > 0.6 && heard.players.size > 0;
  if (!hears) throw new Error("it does not hear the music");
  console.log("it hears the music");
}

if (!ears.canHear()) throw new Error("it says that it cannot hear");
const isListening = ears.listen((what, value) => {
  if (what === "moment") {
    heard.moments++;
    heard.loudest = Math.max(heard.loudest, value[0]);
    return;
  }
  if (what === "failed") throw new Error("it could not listen after all");
  for (const [name, sure] of value) {
    heard.names.add(name);
    if (name === "music") heard.music = Math.max(heard.music, sure);
  }
});
if (!isListening) throw new Error("it could not listen");

const file = join(folder, "tune.wav");
writeFileSync(file, wavOf(strings));
const player = play(file);
const looks = setInterval(() => ears.players().forEach((process) => heard.players.add(process)), 500);
setTimeout(() => {
  clearInterval(looks);
  player.kill();
  finish();
}, LISTENS_FOR);
