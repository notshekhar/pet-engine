/** What the ears make of a sound (native/ears/understanding.zig), tried without any loudspeaker. */
import { beforeAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { type Labels, musicIn } from "./labels";
import { MOMENTS_PER_SECOND } from "./listener";

const EARS = join(import.meta.dir, "..", "..", "native", "ears");
const OPTIONS = ["-target", "wasm32-freestanding", "-mcpu", "baseline+simd128", "-O", "ReleaseFast", "-fno-entry", "-rdynamic"];

interface Told {
  readonly loud: readonly number[];
  readonly labels: readonly Labels[];
}

/** What understanding.test.zig exports. */
interface Exports {
  readonly memory: WebAssembly.Memory;
  keep(length: number): number;
  begin(rate: number, learned: number, length: number): void;
  hear(sample: number): void;
}

const samples = (rate: number, seconds: number, at: (t: number) => number): Float32Array => Float32Array.from({ length: rate * seconds }, (_, i) => at(i / rate));
const wave = (hz: number, t: number): number => Math.sin(2 * Math.PI * hz * t);

/** A slow tune of plucked strings, three notes at once. */
function strings(t: number): number {
  const since = t % 0.5;
  const root = 220 * 2 ** ([0, 5, 7, 3][Math.floor(t / 0.5) % 4]! / 12);
  return [1, 1.26, 1.5].reduce((sum, note) => sum + [1, 2, 3, 4].reduce((all, over) => all + wave(root * note * over, t) / over ** 1.5, 0), 0) * Math.exp(-since * 5) * 0.12;
}
/** Up and down, like the one on a police car. */
const siren = (t: number): number => wave(900, t + 0.12 * wave(0.25, t)) * 0.4;

async function compiled(): Promise<WebAssembly.Module> {
  const folder = await mkdtemp(join(tmpdir(), "understanding-"));
  try {
    const out = join(folder, "understanding.wasm");
    const modules = ["--dep", "understanding", `-Mroot=${join(import.meta.dir, "understanding.test.zig")}`, `-Munderstanding=${join(EARS, "understanding.zig")}`];
    const code = await Bun.spawn(["zig", "build-exe", ...OPTIONS, ...modules, `-femit-bin=${out}`, "--cache-dir", folder], { stdout: "inherit", stderr: "inherit" }).exited;
    if (code !== 0) throw new Error(`zig exited ${code}`);
    return await WebAssembly.compile(await Bun.file(out).arrayBuffer());
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

describe.skipIf(!Bun.which("zig"))("what a sound is", () => {
  let module: WebAssembly.Module;
  let learned: Uint8Array;
  beforeAll(async () => {
    module = await compiled();
    learned = await Bun.file(join(EARS, "recogniser.bin")).bytes();
  }, 60_000);

  function understand(rate: number, sound: Float32Array): Told {
    const loud: number[] = [];
    const labels: [string, number][][] = [];
    const onLabel = (at: number, length: number, sure: number): void => void labels.at(-1)!.push([new TextDecoder().decode(new Uint8Array(ears.memory.buffer, at, length)), sure]);
    const instance = new WebAssembly.Instance(module, { env: { onMoment: (one: number) => void loud.push(one), onLabels: () => void labels.push([]), onLabel } });
    const ears = instance.exports as unknown as Exports;
    const at = ears.keep(learned.length);
    new Uint8Array(ears.memory.buffer).set(learned, at);
    ears.begin(rate, at, learned.length);
    for (const sample of sound) ears.hear(sample);
    return { loud, labels };
  }

  const RATES = [44_100, 48_000];

  test("music is music, however many samples a second the loudspeaker takes", () => {
    for (const rate of RATES) {
      const heard = understand(rate, samples(rate, 4, strings)).labels;
      expect(heard.length).toBe(5);
      for (const labels of heard) expect(musicIn(labels)).toBeGreaterThan(0.8);
    }
  });

  test("a siren is something else", () => {
    for (const labels of understand(48_000, samples(48_000, 4, siren)).labels) expect(musicIn(labels)).toBeLessThan(0.55);
  });

  test("it tells how loud every moment is, and does not think about silence", () => {
    const { loud, labels } = understand(48_000, samples(48_000, 6, (t) => (t < 1 ? strings(t) : 0)));
    expect(loud.length).toBe(6 * MOMENTS_PER_SECOND);
    expect(Math.max(...loud)).toBeGreaterThan(-20);
    expect(loud.at(-1)).toBe(-90);
    // The second of music, and what still follows it.
    expect(labels.length).toBe(3);
  });
});
