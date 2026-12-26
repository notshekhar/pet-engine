/** Reads the numbers out of a .tflite file: only what pack-recogniser.ts needs of the format (tensorflow/lite/schema/schema.fbs). */

/** A table of a FlatBuffer. Its fields are found by their number in the schema. */
class Table {
  constructor(readonly view: DataView, readonly at: number) {}

  /** Where a field is, or null when it was left out. */
  #field(number: number): number | null {
    const list = this.at - this.view.getInt32(this.at, true);
    const place = 4 + number * 2;
    const by = place < this.view.getUint16(list, true) ? this.view.getUint16(list + place, true) : 0;
    return by ? this.at + by : null;
  }

  #follow = (at: number): number => at + this.view.getUint32(at, true);

  number(field: number): number {
    const at = this.#field(field);
    return at === null ? 0 : this.view.getUint32(at, true);
  }

  table(field: number): Table | null {
    const at = this.#field(field);
    return at === null ? null : new Table(this.view, this.#follow(at));
  }

  /** `size`: bytes from one to the next. */
  list<T>(field: number, size: number, read: (view: DataView, at: number) => T): T[] {
    const at = this.#field(field);
    if (at === null) return [];
    const start = this.#follow(at);
    return Array.from({ length: this.view.getUint32(start, true) }, (_, i) => read(this.view, start + 4 + i * size));
  }

  tables(field: number): Table[] {
    return this.list(field, 4, (view, at) => new Table(view, this.#follow(at)));
  }
}

export interface Tensor {
  readonly shape: readonly number[];
  readonly values: Float32Array;
}

/** The numbers that belong to one step of the network. */
export interface Weights {
  readonly counts: Tensor;
  readonly begins: Tensor;
}

const wholeAt = (view: DataView, at: number): number => view.getInt32(at, true);
const INT32 = 2;
/** Convolution, convolution of each thing by itself, and everything with everything. */
const HAVE_WEIGHTS: ReadonlySet<number> = new Set([3, 4, 9]);

/** They are kept as whole numbers, with a scale and a nought: one for all of them, or one for each part of one of the dimensions. */
function tensorOf(tensor: Table, buffers: readonly Table[]): Tensor {
  const shape = tensor.list(0, 4, wholeAt);
  const isWhole = (tensor.number(1) & 0xff) === INT32;
  const how = tensor.table(4);
  const scales = how?.list(2, 4, (view, at) => view.getFloat32(at, true)) ?? [];
  const [nought = 0] = how?.list(3, 8, wholeAt) ?? [];
  // So many numbers with the same scale follow each other.
  const alike = shape.slice((how?.number(6) ?? 0) + 1).reduce((all, size) => all * size, 1);
  const scaleOf = (i: number): number => scales[Math.floor(i / alike) % scales.length]!;
  const values = buffers[tensor.number(2)]!.list(0, 1, (view, at) => at).filter((_, i) => i % (isWhole ? 4 : 1) === 0);
  return { shape, values: Float32Array.from(values, (at, i) => ((isWhole ? wholeAt(tensor.view, at) : tensor.view.getInt8(at)) - nought) * scaleOf(i)) };
}

/** Of all steps that have weights of their own, in their order. */
export function weightsOf(file: ArrayBuffer): Weights[] {
  const view = new DataView(file);
  const model = new Table(view, view.getUint32(0, true));
  const [codes, buffers] = [model.tables(1).map((code) => code.number(0) & 0xff), model.tables(4)];
  const [graph] = model.tables(2);
  const tensors = graph!.tables(0);
  return graph!.tables(3).flatMap((step) => {
    const [, counts, begins] = step.list(1, 4, wholeAt).map((i) => tensors[i]);
    // The first of these only sorts waves by height, and is not kept as whole numbers.
    const isQuantized = counts?.table(4)?.list(2, 4, (_, at) => at).length;
    return HAVE_WEIGHTS.has(codes[step.number(0)]!) && isQuantized ? [{ counts: tensorOf(counts, buffers), begins: tensorOf(begins!, buffers) }] : [];
  });
}
