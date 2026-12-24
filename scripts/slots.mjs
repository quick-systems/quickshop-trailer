import { existsSync, mkdirSync, rmSync, statSync } from "fs";

// At most two browsers for stills and checks at a time: the machine has 8 GB.
const SLOTS = [0, 1].map((i) => `/tmp/quickshop-stills-${i}`);

export const takeSlot = async () => {
  let slot;
  while (!slot) {
    for (const dir of SLOTS) {
      if (existsSync(dir) && Date.now() - statSync(dir).mtimeMs > 10 * 60e3) rmSync(dir, { recursive: true, force: true });
      try {
        mkdirSync(dir);
        slot = dir;
        break;
      } catch {
        // Taken.
      }
    }
    if (!slot) await new Promise((r) => setTimeout(r, 1500));
  }
  process.on("exit", () => rmSync(slot, { recursive: true, force: true }));
  for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit(1));
};
