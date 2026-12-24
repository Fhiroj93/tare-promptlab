import { KIND, type Weighing } from "@/lib/tokens/types";

/** A place in the text that has a note, for example a vague word. */
export interface Mark {
  id: string;
  start: number;
  end: number;
  isOpen: boolean;
}

/** Texts longer than this are shown without tiles. The hidden copy would make typing slow, and nobody looks at 2,000 tiles. */
export const TILED_LENGTH = 6000;

interface Parts {
  field: HTMLElement;
  canvas: HTMLCanvasElement;
  /** The same text once more, invisible, in the same type. It tells where every token stands. */
  mirror: HTMLElement;
}

interface Sheet {
  weighing: Weighing;
  /** False while the tiles belong to an older text. */
  isFresh: boolean;
  marks: readonly Mark[];
}

/** Paints the tiles behind the words, and knows where each word is. */
export class PaperView {
  private readonly brush: CanvasRenderingContext2D;
  private readonly range = document.createRange();
  private readonly stop = new AbortController();
  private readonly sizes = new ResizeObserver(() => this.later());
  private readonly theme = new MutationObserver(() => this.later());
  private sheet: Sheet | null = null;
  private frame = 0;

  constructor(private readonly parts: Parts) {
    this.brush = parts.canvas.getContext("2d") as CanvasRenderingContext2D;
    parts.field.addEventListener("scroll", () => this.later(), { passive: true, signal: this.stop.signal });
    this.sizes.observe(parts.field);
    this.sizes.observe(parts.mirror);
    this.theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    document.fonts.ready.then(() => this.later());
  }

  destroy() {
    this.stop.abort();
    this.sizes.disconnect();
    this.theme.disconnect();
    cancelAnimationFrame(this.frame);
  }

  show(sheet: Sheet) {
    this.sheet = sheet;
    this.later();
  }

  /** Where a part of the text stands in the window. Null when it is scrolled out of sight. */
  readonly locate = (start: number, end: number): DOMRect | null => {
    const found = this.boxes(start, end).at(-1);
    if (!found) return null;
    const field = this.parts.field.getBoundingClientRect();
    return found.bottom < field.top || found.top > field.bottom ? null : found;
  };

  /** One box per line that the part touches. */
  boxes(start: number, end: number): DOMRect[] {
    const node = this.parts.mirror.firstChild;
    const length = node?.nodeValue?.length ?? 0;
    if (!node || start >= length) return [];
    this.range.setStart(node, start);
    this.range.setEnd(node, Math.min(end, length));
    return [...this.range.getClientRects()].filter((box) => box.width > 1.5);
  }

  private later() {
    if (this.frame || this.stop.signal.aborted) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.paint();
    });
  }

  private paint() {
    const { field, canvas, mirror } = this.parts;
    const { brush, sheet } = this;
    const sharp = Math.min(2, devicePixelRatio || 1);
    const area = canvas.getBoundingClientRect();
    const [width, height] = [Math.round(area.width * sharp), Math.round(area.height * sharp)];
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    } else {
      brush.clearRect(0, 0, width, height);
    }
    const length = mirror.firstChild?.nodeValue?.length ?? 0;
    if (!sheet || length < 2) return;
    const style = getComputedStyle(field);
    const size = Number.parseFloat(style.fontSize);
    const colour = (name: string) => style.getPropertyValue(name).trim();
    brush.setTransform(sharp, 0, 0, sharp, -area.x * sharp, -area.y * sharp);
    if (sheet.isFresh) this.paintTiles(sheet.weighing, area, size, { word: colour("--tile"), cut: colour("--tile-cut"), line: colour("--tile-line") });
    this.paintMarks(sheet.marks, area, size, colour("--ink"));
    brush.setTransform(1, 0, 0, 1, 0, 0);
  }

  private paintTiles({ count, starts, ends, kinds }: Weighing, area: DOMRect, size: number, colours: { word: string; cut: string; line: string }) {
    const { brush } = this;
    // Only what can be seen is painted. The first visible token is found by halving.
    let first = 0;
    let last = count;
    while (first < last) {
      const half = (first + last) >> 1;
      const box = this.boxes(starts[half], ends[half]).at(-1);
      if (!box || box.bottom < area.top) first = half + 1;
      else last = half;
    }
    first = Math.max(0, first - 8);
    const [tall, radius] = [size * 1.3, Math.max(3, size * 0.2)];
    for (let i = first; i < count; i++) {
      if (i > first && starts[i] === starts[i - 1] && ends[i] === ends[i - 1]) continue;
      const boxes = this.boxes(starts[i], ends[i]);
      if (boxes.length && boxes[0].top > area.bottom) break;
      for (const box of boxes) {
        // When a line breaks before a word, its space stays behind at the end of the line. That is not a tile.
        if (boxes.length > 1 && box === boxes[0] && box.width < size * 0.7) continue;
        const x = box.left + 0.75;
        const y = (box.top + box.bottom - tall) / 2;
        const width = box.width - 1.5;
        brush.beginPath();
        brush.roundRect(x, y, width, tall, Math.min(radius, width / 2));
        if (kinds[i] === KIND.sign) {
          brush.strokeStyle = colours.line;
          brush.lineWidth = 1.2;
          brush.stroke();
          continue;
        }
        brush.fillStyle = kinds[i] === KIND.cut || kinds[i] === KIND.part ? colours.cut : colours.word;
        brush.fill();
      }
    }
  }

  /** A line under every place that has a note. The open one gets a box. */
  private paintMarks(marks: readonly Mark[], area: DOMRect, size: number, ink: string) {
    const { brush } = this;
    for (const { start, end, isOpen } of marks) {
      for (const box of this.boxes(start, end)) {
        if (box.bottom < area.top || box.top > area.bottom) continue;
        const middle = (box.top + box.bottom) / 2;
        if (isOpen) {
          brush.beginPath();
          brush.roundRect(box.left - 2, middle - size * 0.68, box.width + 4, size * 1.36, 5);
          brush.strokeStyle = ink;
          brush.lineWidth = 2.4;
          brush.stroke();
        } else {
          brush.fillStyle = ink;
          brush.fillRect(box.left, middle + size * 0.62, box.width, 2.5);
        }
      }
    }
  }
}
