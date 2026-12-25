import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

/** Removes the test pictures from Cloudinary again (only the "sword-e2e-test" folder). */
export default async function globalTeardown() {
  const root = resolve(__dirname, "../..");
  const r = spawnSync(`${root}/backend/venv/bin/python`, [`${root}/e2e/scripts/cleanup_cloudinary.py`], { encoding: "utf8" });
  console.log((r.stdout || r.stderr || "").trim());
}
