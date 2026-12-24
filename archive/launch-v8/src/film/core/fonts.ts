import { loadFont as loadGeist } from "@remotion/google-fonts/Geist";
import { loadFont as loadGeistMono } from "@remotion/google-fonts/GeistMono";
import { continueRender, delayRender } from "remotion";

export const { fontFamily: sans } = loadGeist("normal", { weights: ["400", "500", "600", "700", "800"], subsets: ["latin", "latin-ext"] });
export const { fontFamily: mono } = loadGeistMono("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin"] });

// The theme fonts come with the site's own stylesheet; the first frame waits for them.
const THEME_FONTS = ["QS Fraunces", "QS Space Grotesk", "QS Oswald", "QS Roboto Slab", "QS JetBrains Mono", "QS Pixelify Sans"];
if (typeof document !== "undefined") {
  const handle = delayRender("Theme fonts");
  Promise.all(THEME_FONTS.flatMap((f) => ["400", "700"].map((w) => document.fonts.load(`${w} 40px "${f}"`))))
    .then(() => continueRender(handle))
    .catch(() => continueRender(handle));
}
