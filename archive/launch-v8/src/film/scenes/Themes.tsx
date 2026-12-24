import { AbsoluteFill, Easing, staticFile, useCurrentFrame } from "remotion";
import Studio from "@/components/home/Studio";
import { en } from "@/content/home/copy";
import { paletteSummary, themeFromData } from "@/lib/theme-schema";
import themes from "../generated/themes.json";
import { pick, useLayout, type Layout } from "../core/layout";
import { OUT, enter, leave, mix, ramp, typed } from "../core/motion";
import { Storefront } from "../core/store";
import { Copy, Cursor, Step, copyBox, type Lines, type Tint } from "../core/ui";
import { Place, Viewport } from "../core/viewport";
import type { Cues, Previews, Scene } from "../scene";
import { Film } from "../state";

export const previews: Previews = {
  main: { dur: 244 },
  short: { dur: 321, hook: true, tint: { a: "#7a1450", b: "#f472b6" }, lines: ["Does your store", "look like", "your server?"] },
};

// Each preview counts in the music's beats, so its steps stay on them if the cut moves by a few frames.
const grid = (dur: number, beats: number) => (n: number) => Math.round((n * dur) / beats);
const MAIN = { beats: 19, name: 1.5, logo: 5.5, palette: 7.75, grow: 9.2, switches: [10, 12, 14, 16] };
const SHORT_BEATS = 25;

const LINES = ["23 themes.", "Make it yours."] as const;
const PICK = ["23 themes.", "Pick yours."] as const;
const SUB = ["Premium themes and custom", "domains on Pro and Network."] as const;

// The premium ones, from quickshop-themes/THEMES.md.
const PREMIUM = new Set(["forge", "prism", "realm", "nebula", "obsidian"]);
export const LIST = Object.entries(themes as Record<string, { meta: { name: string } }>).map(([id, definition]) => ({
  id,
  name: definition.meta.name,
  author: null,
  proOnly: PREMIUM.has(id),
  palettes: paletteSummary(themeFromData({ schemaVersion: 2, definition })).slice(0, 5),
  shots: {},
  covers: {},
}));

// The editor's own example logo "emerald" (Studio.js keeps the list private).
export const EMERALD = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="#064e3b"/><path d="M32 10 50 26 32 54 14 26Z" fill="#34d399"/><path d="M32 10 40 26 32 54 24 26Z" fill="#6ee7b7"/></svg>')}`;
const PLAIN = "/logo.png";
const NAME = "Blockhaven";

const HIDE: ("motd" | "buyers")[] = ["motd", "buyers"];

// The store without its small print: name, logo, the first filters and the products stay.
export const STORE_CSS = `
.themes-store .qs-sub,.themes-store .qs-net,.themes-store .qs-toolbar,.themes-store .qs-redeem,.themes-store .qs-tab:nth-child(n+4){display:none!important}
`;

// ---------- The store window ----------

export type Look = { at: number; theme: string; palette?: string };
// Themes with wide names or filters get a slightly wider phone, so nothing breaks or runs out of it.
const WIDTH: Record<string, number> = { concrete: 420, forge: 420, midnight: 420, neon: 420, grove: 410, lagoon: 390, realm: 380, prism: 380, nebula: 390 };
// Empty space a theme leaves above its logo.
const TOP: Record<string, number> = { aurora: 42, sakura: 40, deco: 34, grove: 12, holo: 20, nebula: 24, prism: 24, realm: 10, daylight: 0 };

type Box = { x: number; y: number; w: number; h: number };

const Store: React.FC<{ look: Look; box: Box; tall: boolean; name: string; logo: string; children?: never }> = ({ look, box, tall, name, logo }) => {
  const width = tall ? (WIDTH[look.theme] ?? 360) : 420;
  const scale = box.w / width;
  return (
    <Viewport className="themes-store" width={width} height={box.h / scale} scale={scale} scroll={TOP[look.theme] ?? 0}>
      <Storefront theme={look.theme} palette={look.palette} name={name} logo={logo} hide={HIDE} />
    </Viewport>
  );
};

// One window, one store. A new theme slides over the old one as a solid page; a new palette recolours it in place.
export const Window: React.FC<{ box: Box; fade: [number, number]; looks: Look[]; name: string; logo: string; tall: boolean }> = ({ box, fade, looks, name, logo, tall }) => {
  const t = useCurrentFrame();
  const i = Math.max(0, looks.filter((l) => t >= l.at).length - 1);
  const now = looks[i];
  const before = i ? looks[i - 1] : null;
  const recolour = before?.theme === now.theme;
  const p = before ? (recolour ? ramp(t, now.at, now.at + 9) : ramp(t, now.at, now.at + 13, 0, 1, OUT)) : 1;
  const mask = `linear-gradient(#000 ${fade[0] - box.y}px, transparent ${fade[1] - box.y}px)`;
  return (
    <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: 40, overflow: "hidden", boxShadow: "0 40px 90px rgba(0,0,0,0.5)", WebkitMaskImage: mask, maskImage: mask }}>
      {[before && p < 1 ? before : null, now].map((look, k) => {
        if (!look) return null;
        const top = k === 1;
        const x = recolour ? 0 : top ? (1 - p) * 100 : p * -24;
        return (
          <div key={`${look.theme}-${look.palette ?? ""}`} style={{ position: "absolute", inset: 0, transform: `translateX(${x}%)`, opacity: top && recolour ? p : 1, boxShadow: top && p < 1 && !recolour ? `-30px 0 60px rgba(0,0,0,${0.45 * Math.min(1, p * 4)})` : undefined }}>
            <Store look={look} box={box} tall={tall} name={name} logo={logo} />
          </div>
        );
      })}
      <div style={{ position: "absolute", inset: 0, borderRadius: 40, boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.14)" }} />
    </div>
  );
};

// ---------- One group of the editor's controls ----------

type Group = "theme" | "name" | "logo";
const ORDER: Record<Group, number> = { theme: 1, name: 2, logo: 3 };

const controlCss = (group: Group, lit: number) => `
.themes-control{background:none!important}
.themes-control #customize{margin:0!important;padding:0!important;max-width:none}
.themes-control #customize>div:first-child,.themes-control .qs-studio>div.sticky{display:none!important}
.themes-control #customize>div{margin:0!important}
.themes-control .qs-studio>div>div:not([role=tabpanel]){display:none!important}
.themes-control [role=tabpanel]>div:not(:nth-child(${ORDER[group]})){display:none!important}
.themes-control label:has(input[type=file]){display:none!important}
.themes-control img[src="/logo.png"]{content:url(${staticFile("site/logo.png")})}
.themes-control [role=tabpanel] label,.themes-control [role=tabpanel] p{font-size:15px;letter-spacing:.04em;color:rgba(255,255,255,.6)}
.themes-control [role=tabpanel] input,.themes-control [role=tabpanel] select{font-size:16px;border-color:color-mix(in srgb,rgb(192 132 252 / .8) ${lit * 100}%,rgb(255 255 255 / .1))}
`;

export const Control: React.FC<{ group: Group; name: string; logo: string; palette: string; lit?: number; width: number; theme?: string }> = ({ group, name, logo, palette, lit = 0, width, theme = "aurora" }) => (
  <Film state={{ "Studio.themeId": theme, "Studio.palette": palette, "Studio.settings": { ...en.studio.defaults, name, logo, accent: "#a855f7", cards: "solid", buttons: "rounded", header: "gradient", columns: "3", radius: 14, domainOn: false, domain: "" } }}>
    <style>{controlCss(group, lit)}</style>
    <Viewport className="qs-home themes-control" width={width}>
      <Studio themes={LIST} locale="en" siteHost="quickshop.kotelek.dev" t={en.studio} />
    </Viewport>
  </Film>
);

// ---------- main ----------

const Main: React.FC<{ dur: number; lines: Lines; sub: Lines; tint?: Tint }> = ({ dur, lines, sub, tint }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const at = grid(dur, MAIN.beats);
  const click = { name: at(MAIN.name), logo: at(MAIN.logo), palette: at(MAIN.palette) };
  const groups: { group: Group; from: number; to: number }[] = [
    { group: "name", from: 4, to: at(3.9) },
    { group: "logo", from: at(3.9), to: at(6.2) },
    { group: "theme", from: at(6.2), to: at(MAIN.grow) },
  ];
  const grow = ramp(t, at(MAIN.grow), at(MAIN.grow) + 14, 0, 1, Easing.bezier(0.5, 0, 0.2, 1));

  const typedAt = click.name + 4;
  const name = t < click.name + 2 ? "My server" : t < typedAt ? " " : typed(NAME, t, typedAt, 2);
  const logo = t < click.logo ? PLAIN : EMERALD;
  const palette = t < click.palette ? "default" : "borealis";
  const looks: Look[] = [
    { at: 0, theme: "aurora", palette: "default" },
    { at: click.palette, theme: "aurora", palette: "borealis" },
    { at: at(MAIN.switches[0]), theme: "concrete" },
    { at: at(MAIN.switches[1]), theme: "sakura" },
    { at: at(MAIN.switches[2]), theme: "neon" },
    { at: at(MAIN.switches[3]), theme: "blocky" },
  ];

  const p = enter(t, 0, 16);
  const box = pick<Box>(L, { x: 900, y: 90, w: 910, h: 990 }, { x: 70, y: 620, w: 940, h: mix(500, 1300, grow) });
  const control = pick(L, { x: L.left, y: 640, s: 2.4, width: 300 }, { x: 70, y: 1152, s: 2.9, width: 324 });
  const c = copyBox(L);
  const copy = pick(L, { ...c, ay: 0, y: mix(236, 378, grow) }, { ...c, size: 92 });
  const spot = (x: number, y: number) => ({ x: control.x + x * control.s, y: control.y + y * control.s });
  const lit = ramp(t, click.name, click.name + 3) * (1 - ramp(t, typedAt + 24, typedAt + 28));
  return (
    <AbsoluteFill style={{ opacity: 1 - leave(t, dur - 7) }}>
      <style>{STORE_CSS}</style>
      <AbsoluteFill style={{ opacity: p, translate: `0 ${(1 - p) * 40}px` }}>
        <Window box={box} fade={pick(L, [900, 1070], [1680, 1900])} looks={looks} name={name} logo={logo} tall={L.tall} />
      </AbsoluteFill>
      {groups.map((g) => (
        <Step key={g.group} from={g.from} to={g.to}>
          <Place x={control.x} y={control.y} scale={control.s} ax={0} ay={0}>
            <Control group={g.group} name={name.trim()} logo={logo} palette={palette} lit={lit} width={control.width} />
          </Place>
        </Step>
      ))}
      <Copy {...copy} lines={lines} sub={sub} tint={tint} />
      <Cursor
        from={click.name - 15}
        to={click.palette + 16}
        size={pick(L, 54, 72)}
        stops={[
          { ...spot(120, 64), at: click.name },
          { ...spot(20 + 42 * 2 + 24, 70), at: click.logo },
          { ...spot(20 + 32 + 20, 112), at: click.palette },
        ]}
      />
    </AbsoluteFill>
  );
};

// ---------- short ----------

const SHORT: [number, string][] = [
  [0, "grove"],
  [3, "midnight"],
  [4.5, "kingdom"],
  [6, "cyber"],
  [7.5, "lagoon"],
  [9, "holo"],
  [10.5, "raster"],
  [12, "deco"],
  [13.5, "daylight"],
  [15, "forge"],
  [16.5, "ink"],
  [18, "realm"],
  [20, "nebula"],
  [22, "prism"],
];

const TURN = 10;
const PREMIUM_FROM = 18;

const Short: React.FC<{ dur: number; lines: Lines; sub: Lines; tint?: Tint; hook?: boolean }> = ({ dur, lines, sub, tint, hook }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const at = grid(dur, SHORT_BEATS);
  const looks = SHORT.map(([n, theme]) => ({ at: at(n), theme }));
  const turn = at(TURN);
  const c = copyBox(L);
  const p = hook ? 1 : enter(t, 0, 16);
  const box = pick<Box>(L, { x: 900, y: 90, w: 910, h: 990 }, { x: 70, y: 620, w: 940, h: 1300 });
  return (
    <AbsoluteFill style={{ opacity: 1 - leave(t, dur - 7) }}>
      <style>{STORE_CSS}</style>
      <AbsoluteFill style={{ opacity: p, translate: `0 ${(1 - p) * 40}px` }}>
        <Window box={box} fade={pick(L, [900, 1070], [1680, 1900])} looks={looks} name={NAME} logo={EMERALD} tall={L.tall} />
      </AbsoluteFill>
      <Copy {...c} lines={lines} tint={tint} at={hook ? -1 : 0} out={turn} />
      {t >= turn + 8 ? <Copy {...c} lines={PICK} tint={tint} at={turn + 8} out={dur} /> : null}
      <SubLine L={L} sub={sub} at={at(PREMIUM_FROM)} />
    </AbsoluteFill>
  );
};

// The line about premium themes comes in under a headline that already stands.
const SubLine: React.FC<{ L: Layout; sub: Lines; at: number }> = ({ L, sub, at }) => {
  const t = useCurrentFrame();
  if (t < at) return null;
  return <Copy x={L.left} y={pick(L, L.H / 2 + 98, L.top + 196)} size={92} subSize={pick(L, 40, 44)} lines={[]} sub={sub} at={at} />;
};

export const Themes: Scene = ({ dur, lines = LINES, sub = SUB, tint, hook }) =>
  hook ? <Short dur={dur} lines={lines} sub={sub} tint={tint} hook /> : <Main dur={dur} lines={lines} sub={sub} tint={tint} />;

const m = grid(previews.main.dur, MAIN.beats);
const s = grid(previews.short.dur, SHORT_BEATS);
export const cues: Cues = {
  main: [
    [m(MAIN.name), "click"],
    ...[0, 4, 8, 12, 16].map((k) => [m(MAIN.name) + 4 + k, "key", 0.6] as const),
    [m(MAIN.logo), "click"],
    [m(MAIN.palette), "click"],
    ...MAIN.switches.map((n, i) => [m(n), i ? "tick" : "whoosh", i ? 1 : 0.7] as const),
  ],
  short: SHORT.slice(1).map(([n], i) => [s(n), i === 11 ? "whoosh" : "tick", i === 11 ? 0.7 : 0.8] as const),
};
