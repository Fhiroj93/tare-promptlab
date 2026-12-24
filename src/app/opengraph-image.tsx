import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { weighNow } from "@/lib/tokens/at-build";
import { onTile } from "@/lib/tokens/show";

export const alt = "A chocolate brown counter scale on a sky blue wall. Words lie on it as tiles. The sign says: Weigh your prompt before you pay for it.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const SKY = "#bfe3ff";
const CHOCOLATE = "#3b2015";
const TEXT = "Explain black holes to my grandmother in three sentences.";
/** Middle of each tile in units of the drawing (600 wide), and its turn. The tiles fell like this in our own physics. */
const PLACES = [
  [410, 170, -24],
  [158, 121, 7],
  [426, 222, -24],
  [274, 135, 7],
  [308, 253, -1],
  [283, 74, 3],
  [214, 242, 15],
  [495, 91, 11],
  [221, 183, 7],
  [349, 138, -24],
] as const;

// Read when the file loads, so that the picture is made once during the build and not for every visitor.
const font = (name: string) => readFileSync(join(process.cwd(), "src/assets/fonts", name));
const [shop, mono] = [font("caprasimo.ttf"), font("dm-mono.ttf")];

export default function OpengraphImage() {
  const { ids, starts, ends, count } = weighNow(TEXT);
  const pieces = Array.from(ids, (_, i) => TEXT.slice(starts[i], ends[i]));
  const scale = { width: 404, left: 742, top: 6 };
  const unit = scale.width / 600;
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: SKY, color: CHOCOLATE, fontFamily: "Caprasimo" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 16, background: CHOCOLATE }} />
      <div style={{ position: "absolute", left: 48, top: 44, fontSize: 62 }}>Tare</div>
      <div style={{ position: "absolute", left: 48, top: 176, width: 650, display: "flex", flexWrap: "wrap", fontFamily: "DM Mono", fontSize: 40 }}>
        {pieces.map((piece, i) => (
          <div key={i} style={{ display: "flex", margin: "0 4px 10px 0", padding: "4px 6px 6px", borderRadius: 8, background: "#fff", whiteSpace: "pre" }}>
            {piece.trimStart()}
          </div>
        ))}
      </div>
      <svg width={scale.width} height={640 * unit} viewBox="0 0 600 640" style={{ position: "absolute", left: scale.left, top: scale.top }}>
        <path fill={CHOCOLATE} d="M274 296h52v64h-52z M4 92A296 220 0 0 0 596 92Z M238 306h124l-12 14H250Z" />
        <path fill="#22110a" d="M26 92A274 198 0 0 0 574 92Z" />
        <rect fill={CHOCOLATE} x="0" y="80" width="31" height="20" rx="10" />
        <rect fill={CHOCOLATE} x="569" y="80" width="31" height="20" rx="10" />
        <path fill={CHOCOLATE} d="M72 560V556A228 228 0 0 1 528 556V560Z M256 340h88l8 18H248Z" />
        <path fill="#fff" d="M98 560V556A202 202 0 0 1 502 556V560Z" />
        {Array.from({ length: 21 }, (_, i) => (
          <path key={i} stroke={CHOCOLATE} strokeWidth={i % 5 ? 3 : 6} d={`M300 ${365}V${i % 5 ? 380 : 392}`} transform={`rotate(${-78 + i * 7.8} 300 556)`} />
        ))}
        <path fill={CHOCOLATE} d="M293 556L298.500 384H301.500L307 556Z" transform="rotate(-46 300 556)" />
        <path fill={CHOCOLATE} d="M273 556A27 27 0 0 1 327 556Z M50 552H550L573 640H27Z" />
      </svg>
      {pieces.map((piece, i) => {
        const [x, y, turn] = PLACES[i % PLACES.length];
        const text = onTile(piece);
        const width = (text.length * 15.6 + 20) * unit * 1.18;
        const isSign = /^\W$/.test(piece);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: scale.left + x * unit - width / 2,
              top: scale.top + y * unit - 17,
              width,
              height: 34,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 7,
              border: `2px solid ${isSign ? SKY : CHOCOLATE}`,
              background: isSign ? CHOCOLATE : "#fff",
              color: isSign ? SKY : CHOCOLATE,
              fontFamily: "DM Mono",
              fontSize: 20,
              transform: `rotate(${turn}deg)`,
            }}
          >
            {text}
          </div>
        );
      })}
      <div style={{ position: "absolute", left: scale.left, top: scale.top + 566 * unit, width: scale.width, display: "flex", justifyContent: "center", color: SKY, fontSize: 38 }}>{`${count} tokens`}</div>
      <div style={{ position: "absolute", left: 0, top: 436, width: 1200, height: 12, background: "#fff" }} />
      <div style={{ position: "absolute", left: 0, top: 448, width: 1200, height: 182, display: "flex", alignItems: "center", paddingLeft: 48, background: CHOCOLATE, color: SKY, fontSize: 54, letterSpacing: "-0.01em" }}>Weigh your prompt before you pay for it.</div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Caprasimo", data: shop, weight: 400 },
        { name: "DM Mono", data: mono, weight: 400 },
      ],
    },
  );
}
