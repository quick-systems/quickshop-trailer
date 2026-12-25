import type { Shot } from "../kit/reel";
import { hit } from "../kit/time";
import { editorShot } from "../shots/Editor";
import { endShot } from "../shots/End";
import { themesShot } from "../shots/Themes";
import { fanShot, matchShot, screensShot } from "../shots/ThemesShort";

const TINT = { a: "#7a1450", b: "#f472b6" };

// 35 beats, 15 seconds.
const shots: Shot[] = [
  {
    id: "match",
    at: 0,
    ...matchShot({
      looks: [[0, "sakura"], [1, "deco"], [2, "cyber"], [3, "daylight"], [4, "midnight"], [5, "ink"], [6, "blocky"]],
      fits: 6,
      size: 106,
      lines: [[["Does", -1], ["your", -1], ["store", -1]], [["look", -1], ["like", -1]], [["your", -1], ["server?", -1, "accent"]]],
      answer: [[["Now", hit(6)], ["it", hit(6)]], [["does.", hit(6) + 2, "accent"]]],
    }),
  },
  { id: "editor", at: 8.5, join: "in", ...editorShot({ size: 96, lines: [[["Your", 1], ["name.", 3]], [["Your", hit(1.5)], ["logo.", hit(1.5) + 2]], [["Your", hit(2.5)], ["colors.", hit(2.5) + 2, "accent"]]], name: 0.5, logo: 1.5, palettes: [[2.5, "borealis"], [3.5, "midnight-sun"]] }) },
  { id: "wall", at: 14, join: "left", ...themesShot({ lit: [[1, "neon"], [2.5, "lagoon"], [4, "forge"]], pace: 1.4, lines: [[["23", 1], ["themes.", 3, "accent"]]], size: [128, 176] }) },
  { id: "palettes", at: 20, join: "up", ...fanShot({ plates: ["grove", "grove@harvest", "grove@lantern", "grove@lavender"], open: 1, lines: [[["104", 1], ["palettes.", 3, "accent"]]], sub: [["One", hit(1.5)], ["click", hit(1.5) + 2], ["each.", hit(1.5) + 4]], size: 140 }) },
  { id: "screens", at: 24, join: "right", ...screensShot({ theme: "holo", phoneAt: 1, lines: [[["Desktop.", 1]], [["Phone.", hit(1), "accent"]]], size: 150 }) },
  { id: "pick", at: 27, join: "in", ...themesShot({ lit: [[1, "blocky"]], lines: [[["Pick", 1], ["yours.", hit(0.75), "accent"]]], size: [128, 176] }) },
  { id: "end", at: 30, join: "in", ...endShot({ click: 3, quick: true }) },
];
export const themes: Shot[] = shots.map((s) => ({ tint: TINT, ...s }));
