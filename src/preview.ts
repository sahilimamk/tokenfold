import { encode } from "fast-png";
// A tiny bitmap face keeps social cards independent of network fonts and native modules.
const glyphs: Record<string, string> = {
  A: "0e11111f111111",
  B: "1e11111e11111e",
  C: "0f10101010100f",
  D: "1e11111111111e",
  E: "1f10101e10101f",
  F: "1f10101e101010",
  G: "0f10101711110f",
  H: "1111111f111111",
  I: "1f04040404041f",
  J: "0702020212120c",
  K: "11121418141211",
  L: "1010101010101f",
  M: "111b1515111111",
  N: "11191513111111",
  O: "0e11111111110e",
  P: "1e11111e101010",
  Q: "0e11111115120d",
  R: "1e11111e141211",
  S: "0f10100e01011e",
  T: "1f040404040404",
  U: "1111111111110e",
  V: "11111111110a04",
  W: "11111115151b11",
  X: "11110a040a1111",
  Y: "11110a04040404",
  Z: "1f01020408101f",
  "0": "0e11131519110e",
  "1": "040c040404040e",
  "2": "0e11010204081f",
  "3": "1e01010e01011e",
  "4": "02060a121f0202",
  "5": "1f10101e01011e",
  "6": "0e10101e11110e",
  "7": "1f010204080808",
  "8": "0e11110e11110e",
  "9": "0e11110f01010e",
  $: "040f140e051e04",
  ",": "00000000040408",
  ".": "00000000000606",
  "/": "01010204081010",
};
export function png(saving?: number) {
  const width = 1200,
    height = 630,
    data = new Uint8Array(width * height * 3);
  function rect(x: number, y: number, w: number, h: number, rgb: number[]) {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) {
        const n = (j * width + i) * 3;
        data[n] = rgb[0];
        data[n + 1] = rgb[1];
        data[n + 2] = rgb[2];
      }
  }
  const white = [255, 255, 255],
    mint = [205, 240, 167];
  function label(str: string, y: number, size: number, color = white) {
    let x = 78;
    for (const c of str) {
      const rows = glyphs[c]?.match(/../g) ?? [];
      rows.forEach((bits, j) => {
        for (let i = 0; i < 5; i++)
          if (parseInt(bits, 16) & (16 >> i))
            rect(x + i * size, y + j * size, size, size, color);
      });
      x += size * 6;
    }
  }
  rect(0, 0, width, height, [21, 63, 53]);
  for (let i = 0; i < 12; i++)
    rect(800 + i * 32, 60, 18, 12 + i * 8, [90, 153, 112]);
  label("TOKENFOLD", 68, 8);
  if (saving === undefined) {
    label("COMPARE MODELS AND DISCOUNTS", 214, 5, mint);
    label("YOUR API BILL", 302, 13);
  } else {
    label("ESTIMATED MONTHLY SAVINGS", 214, 5, mint);
    const amount =
      "$" +
      saving.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    label(amount, 302, Math.min(22, Math.floor(1044 / amount.length / 6)));
  }
  label("LLM COST AUDIT  /  METERLINE", 538, 5);
  return encode({ width, height, data, channels: 3 });
}
