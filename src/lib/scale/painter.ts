import { KIND, type Kind } from "@/lib/tokens/types";

/** What a thing in the bowl looks like. */
export type Look =
  | { type: "tile"; text: string; id: number; kind: Kind; part: { part: number; parts: number } | null }
  | { type: "pack"; size: number }
  /** A bag that is still open, with an odd number of tokens in it. */
  | { type: "open"; count: number };

interface Colours {
  sky: string;
  chocolate: string;
  white: string;
}

const TILE_HEIGHT = 34;
const TEXT = 17;
const NUMBER = new Intl.NumberFormat("en-US");
const PACKS: Record<number, [number, number]> = { 100: [70, 62], 1000: [92, 70], 10_000: [114, 80], 100_000: [144, 96] };

type Brush = CanvasRenderingContext2D;

function plate(brush: Brush, x: number, y: number, width: number, height: number, radius: number, fill: string) {
  brush.beginPath();
  brush.roundRect(x, y, width, height, radius);
  brush.fillStyle = fill;
  brush.fill();
}

/** The thin line that runs along the edge of old enamel signs. */
function contour(brush: Brush, x: number, y: number, width: number, height: number, radius: number, colour: string, line = 1.3) {
  brush.beginPath();
  brush.roundRect(x, y, width, height, radius);
  brush.strokeStyle = colour;
  brush.lineWidth = line;
  brush.stroke();
}

/** Paints tiles, bags and boxes. Each one is painted once and then moved around as a picture, which is cheap. */
export class Painter {
  private readonly ruler = document.createElement("canvas").getContext("2d") as Brush;

  constructor(
    private readonly fonts: { mono: string; shop: string },
    readonly colours: Colours,
  ) {}

  /** Width and height in units of the drawing. */
  sizeOf(look: Look): [number, number] {
    if (look.type === "pack") return PACKS[look.size];
    if (look.type === "open") return look.count > 999 ? [74, 56] : [58, 52];
    this.ruler.font = `500 ${TEXT}px ${this.fonts.mono}`;
    return [Math.max(32, Math.ceil(this.ruler.measureText(look.text).width) + 19), TILE_HEIGHT];
  }

  /** `scale` is pixels per unit. */
  paint(look: Look, scale: number): HTMLCanvasElement {
    const [width, height] = this.sizeOf(look);
    const picture = document.createElement("canvas");
    picture.width = Math.ceil(width * scale);
    picture.height = Math.ceil(height * scale);
    const brush = picture.getContext("2d") as Brush;
    brush.scale(picture.width / width, picture.height / height);
    brush.textAlign = "center";
    brush.textBaseline = "alphabetic";
    if (look.type === "tile") this.tile(brush, look, width, height, scale);
    else if (look.type === "open") this.bag(brush, width, height, NUMBER.format(look.count), true);
    else this.pack(brush, look.size, width, height);
    return picture;
  }

  private tile(brush: Brush, { text, id, kind, part }: Extract<Look, { type: "tile" }>, width: number, height: number, scale: number) {
    const { sky, chocolate, white } = this.colours;
    const isDark = kind === KIND.sign;
    plate(brush, 0, 0, width, height, 8, isDark ? chocolate : kind === KIND.cut ? sky : white);
    if (part) {
      // The tile is filled as far as the character is: one third for "1 of 3".
      brush.save();
      brush.beginPath();
      brush.roundRect(0, 0, width, height, 8);
      brush.clip();
      brush.fillStyle = sky;
      brush.fillRect((width * (part.part - 1)) / part.parts, 0, width / part.parts, height);
      brush.restore();
    }
    contour(brush, 2.6, 2.6, width - 5.2, height - 5.2, 5.6, isDark ? sky : chocolate);
    brush.fillStyle = isDark ? white : chocolate;
    brush.font = `500 ${TEXT}px ${this.fonts.mono}`;
    // Numbers that are too small to read would only look like dirt.
    const hasId = scale > 0.95;
    brush.fillText(text, width / 2, hasId ? 26 : 23.5);
    if (!hasId) return;
    brush.font = `500 7.6px ${this.fonts.mono}`;
    brush.textAlign = "right";
    brush.fillText(String(id), width - 6, 11);
  }

  /** The striped paper bag of every sweet shop. */
  private bag(brush: Brush, width: number, height: number, label: string, isOpen: boolean) {
    const { sky, chocolate, white } = this.colours;
    const teeth = Math.round(width / 8);
    const step = width / teeth;
    brush.beginPath();
    brush.moveTo(1, height - 4);
    brush.lineTo(1, 5);
    for (let i = 0; i < teeth; i++) {
      brush.lineTo(1 + ((i + 0.5) * step * (width - 2)) / width, 1);
      brush.lineTo(1 + ((i + 1) * step * (width - 2)) / width, 5);
    }
    brush.lineTo(width - 1, height - 4);
    brush.quadraticCurveTo(width - 1, height - 1, width - 4, height - 1);
    brush.lineTo(4, height - 1);
    brush.quadraticCurveTo(1, height - 1, 1, height - 4);
    brush.save();
    brush.clip();
    brush.fillStyle = white;
    brush.fillRect(0, 0, width, height);
    brush.fillStyle = sky;
    for (let x = 0; x < width; x += 14) brush.fillRect(x + 3.5, 0, 7, height);
    if (!isOpen) {
      brush.fillStyle = chocolate;
      brush.fillRect(0, 11, width, 3);
    }
    brush.restore();
    brush.strokeStyle = chocolate;
    brush.lineWidth = 2;
    brush.lineJoin = "round";
    brush.stroke();
    this.sign(brush, label, width / 2, height * 0.6, 21, white, chocolate);
  }

  private pack(brush: Brush, size: number, width: number, height: number) {
    const { sky, chocolate, white } = this.colours;
    const label = NUMBER.format(size);
    if (size === 100) return this.bag(brush, width, height, label, false);
    if (size === 1000) {
      plate(brush, 0, 0, width, height, 7, sky);
      brush.fillStyle = white;
      brush.fillRect(0, 0, width, 14);
      contour(brush, 1, 1, width - 2, height - 2, 6.5, chocolate, 2);
      brush.fillStyle = chocolate;
      brush.fillRect(1, 13, width - 2, 2);
      return this.sign(brush, label, width / 2, height * 0.6, 25, white, chocolate);
    }
    if (size === 10_000) {
      plate(brush, 0, 0, width, height, 9, chocolate);
      contour(brush, 4.5, 4.5, width - 9, height - 9, 5.5, sky, 1.6);
      brush.fillStyle = sky;
      brush.font = `28px ${this.fonts.shop}`;
      return brush.fillText(label, width / 2, height / 2 + 10);
    }
    plate(brush, 0, 0, width, height, 5, white);
    brush.fillStyle = chocolate;
    for (const y of [height * 0.27, height * 0.73]) brush.fillRect(0, y - 1, width, 2);
    for (const x of [9, width - 9]) for (const y of [height * 0.14, height * 0.86]) brush.fillRect(x - 1.5, y - 1.5, 3, 3);
    contour(brush, 1.2, 1.2, width - 2.4, height - 2.4, 4.5, chocolate, 2.4);
    brush.font = `30px ${this.fonts.shop}`;
    brush.fillText(label, width / 2, height / 2 + 10.5);
  }

  private sign(brush: Brush, label: string, x: number, y: number, size: number, fill: string, ink: string) {
    brush.font = `${size}px ${this.fonts.shop}`;
    const width = brush.measureText(label).width + 12;
    plate(brush, x - width / 2, y - size * 0.62, width, size * 1.24, 5, fill);
    contour(brush, x - width / 2, y - size * 0.62, width, size * 1.24, 5, ink, 1.4);
    brush.fillStyle = ink;
    brush.fillText(label, x, y + size * 0.34);
  }
}

/** A painter with the fonts and colours that the page gives to an element. */
export function painterFor(element: HTMLElement): Painter {
  const style = getComputedStyle(element);
  const read = (name: string) => style.getPropertyValue(name).trim();
  return new Painter({ mono: `${read("--font-mono")}, monospace`, shop: `${read("--font-shop")}, serif` }, { sky: read("--sky"), chocolate: read("--chocolate"), white: read("--white") });
}
