import { useCurrentFrame } from "remotion";
import Studio from "@/components/home/Studio";
import { en } from "@/content/home/copy";
import { asset } from "../core/asset";
import { pick, useLayout } from "../core/layout";
import { Storefront } from "../core/store";
import { Viewport } from "../core/viewport";
import { Camera } from "../kit/camera";
import { decay, go, mix, SETTLE, track } from "../kit/ease";
import { onPlane, Plane3D } from "../kit/plane";
import { Headline, type Shot } from "../kit/reel";
import { Cursor3D, Stage } from "../kit/stage";
import type { Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import { STORE } from "../parts/demo";
import { EMERALD } from "../parts/emerald";
import { THEME_LIST } from "../parts/Screens";
import type { Cue } from "../Sound";
import { Film } from "../state";
import { typing } from "./Delivered";

// The homepage's live editor next to the store it changes: the name is typed, the logo and the palette are picked, and the store follows at once.
const PANEL = { w: 324, h: 176 };
const PAGE = { w: 390, h: 440 };
const CSS = `
.film-editor{background:#101016;height:100%;box-sizing:border-box}
.film-editor #customize{margin:0!important;padding:0!important;max-width:none}
.film-editor #customize>div:first-child,.film-editor .qs-studio>div.sticky,.film-editor label:has(input[type=file]){display:none!important}
.film-editor #customize>div{margin:0!important}
.film-editor .qs-studio{border:0!important;background:none!important;box-shadow:none!important}
.film-editor .qs-studio>div>div:not([role=tabpanel]){display:none!important}
.film-editor [role=tabpanel]{display:flex!important;flex-direction:column;gap:12px;padding:18px!important}
.film-editor [role=tabpanel]>div{margin:0!important;display:flex!important;align-items:center;justify-content:space-between;gap:14px!important;height:40px}
.film-editor [role=tabpanel]>div:nth-child(1){order:3}
.film-editor [role=tabpanel]>div:nth-child(1)>div:first-child,.film-editor [role=tabpanel]>div:nth-child(n+4){display:none!important}
.film-editor [role=tabpanel] label,.film-editor [role=tabpanel] p{font-size:15px;letter-spacing:.03em;white-space:nowrap;color:rgba(255,255,255,.66)}
.film-editor [role=tabpanel] :is(input,select){font-size:18px;min-width:0}
.film-editor [role=tabpanel] select{width:126px;flex:none}
.film-editor [role=tabpanel] .flex-wrap{flex-wrap:nowrap;flex:none}
.film-editor [role=tabpanel] [role=group]{zoom:1.2}
.film-editor-store .qs-sub,.film-editor-store .qs-net,.film-editor-store .qs-redeem,.film-editor-store .qs-toolbar{display:none!important}
.film-editor-store .qs-header{padding-top:32px!important}
`;

type Plan = { name: number; logo: number; palettes: readonly (readonly [at: number, id: string])[]; lines: readonly (readonly Word[])[]; size?: number };
export const editorShot = ({ name, logo, palettes, lines, size }: Plan): Pick<Shot, "View" | "cues"> => {
  const keys = typing(STORE, hit(name) + 2, hit(name) + 16);
  const LOGO = Math.round(beat(logo));
  const picks = palettes.map(([at, id]) => ({ at: Math.round(beat(at)), id }));
  // The pointer stays on one swatch until it is pressed, however soon the next one follows.
  const travel = Math.min(12, ...picks.slice(1).map((p, i) => p.at - picks[i].at - 4));
  const order = ["default", "borealis", "glacier", "midnight-sun"];
  return {
    View: ({ tint }) => {
      const t = useCurrentFrame();
      const L = useLayout();
      const typed = STORE.slice(0, keys.filter((k) => k <= t).length);
      const shown = t < hit(name) + 1 ? "My server" : typed || " ";
      const mark = t >= LOGO ? EMERALD : "/logo.png";
      const palette = [...picks].reverse().find((p) => t >= p.at)?.id ?? "default";
      const kick = [LOGO, ...picks.map((p) => p.at)].reduce((v, at) => v + decay(t, at, 10), 0);
      const store = { x: pick(L, 536, -35), y: pick(L, 0, 142) - 6 * kick, z: -260, ry: pick(L, -17, -12), rx: 4, rz: 1, scale: pick(L, 1.96, 2.3) * (1 + 0.012 * kick) };
      // It covers the store's products and leaves its header in sight.
      const panel = { x: pick(L, 310, -24), y: pick(L, 186, 270), z: 150, ry: pick(L, 14, 9), rx: 6, rz: -1, scale: pick(L, 2.05, 2.36) };
      const at = (x: number, y: number) => onPlane(panel, PANEL.w, PANEL.h, x, y);
      const swatch = (id: string) => at(175 + 38.4 * order.indexOf(id), 142);
      return (
        <Camera lens={{ zoom: track(t, 0.92, [[-6, 1, 24], [picks[0].at - 6, pick(L, 0.98, 1.05), 40, SETTLE]]) + 0.0007 * t, yaw: track(t, 17, [[-6, 4, 40, SETTLE], [LOGO, -7, 60, SETTLE]]), pitch: track(t, 8, [[-6, 1, 40, SETTLE]]), roll: -0.6 }}>
          <Stage tint={tint} glow={1 + 0.3 * kick}>
            <style>{CSS}</style>
            <Plane3D {...store} w={PAGE.w} h={PAGE.h} crisp={3} radius={26} shadow card track="store" sweep={go(t, picks[0].at, 24, SETTLE)}>
              <Viewport className="film-editor-store" width={PAGE.w} height={PAGE.h} style={{ borderRadius: 26 }}>
                <Storefront theme="aurora" palette={palette === "default" ? undefined : palette} name={shown} logo={mark} hide={["motd", "buyers"]} />
              </Viewport>
            </Plane3D>
            <Plane3D {...panel} y={mix(panel.y + 260, panel.y, go(t, -5, 24))} w={PANEL.w} h={PANEL.h} crisp={3} radius={20} shadow card track="editor">
              <Viewport className="qs-home film-editor" width={PANEL.w} height={PANEL.h} style={{ borderRadius: 20 }}>
                <Film state={{ "Studio.themeId": "aurora", "Studio.palette": palette, "Studio.settings": { ...en.studio.defaults, name: shown.trim(), logo: mark === EMERALD ? EMERALD : asset(mark), accent: "#a855f7", cards: "solid", buttons: "rounded", header: "gradient", columns: "3", radius: 14, domainOn: false, domain: "" } }}>
                  <Studio themes={THEME_LIST} locale="en" siteHost="quickshop.kotelek.dev" t={en.studio} />
                </Film>
              </Viewport>
            </Plane3D>
            <Cursor3D from={2} to={picks[picks.length - 1].at + 12} travel={travel} size={pick(L, 64, 86)} clicks={[hit(name), LOGO, ...picks.map((p) => p.at)]} stops={[{ at: 0, ...at(300, 250) }, { at: hit(name) - 1, ...at(262, 40) }, { at: LOGO - 3, ...at(204, 90) }, ...picks.map((p) => ({ at: p.at - 3, ...swatch(p.id) }))]} />
            <Headline lines={lines} size={size} tint={tint} />
          </Stage>
        </Camera>
      );
    },
    cues: [
      { at: hit(name), sound: "click", event: "name field is picked", gain: -3 },
      ...[0, 2, 4, 6, 8].map((i): Cue => ({ at: keys[i], sound: "key", event: "types the store's name", gain: -5, pan: 0.15 * Math.sin(i) })),
      { at: LOGO, sound: "click", event: "logo is picked" },
      { at: LOGO + 1, sound: "pop", event: "store wears the new logo", gain: -2 },
      ...picks.flatMap((p, i): Cue[] => [{ at: p.at, sound: "click", event: "palette is picked", gain: -1 }, { at: p.at, to: p.at + 14, sound: "sweep", event: "store changes its colours", gain: 3, pan: i % 2 ? 0.2 : -0.2 }]),
    ],
  };
};
