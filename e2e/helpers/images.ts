import QRCode from "qrcode";
import { PNG } from "pngjs";
import jsQR from "jsqr";

/** A real, scannable QR code as a PNG file. */
export const makeQrPng = (text: string, width = 600) => QRCode.toBuffer(text, { width, margin: 4, errorCorrectionLevel: "M" });

/** A plain coloured picture (used as a product / banner photo). */
export function makeColourPng(w = 800, h = 800, rgb: [number, number, number] = [60, 90, 160]): Buffer {
  const png = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (w * y + x) << 2;
      png.data[i] = Math.min(255, rgb[0] + (x * 80) / w);
      png.data[i + 1] = Math.min(255, rgb[1] + (y * 80) / h);
      png.data[i + 2] = rgb[2];
      png.data[i + 3] = 255;
    }
  return PNG.sync.write(png);
}

/** Reads a QR code out of a screenshot, like a phone camera would. Returns the text, or null if it cannot be read. */
export function scanQr(screenshotPng: Buffer): string | null {
  const png = PNG.sync.read(screenshotPng);
  return jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data ?? null;
}
