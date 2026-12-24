import { useMemo } from "react";
import { Img, useCurrentFrame } from "remotion";
import { sans } from "../core/fonts";
import type { Tint } from "../core/ui";
import { Viewport } from "../core/viewport";
import { Camera } from "../kit/camera";
import { clamp01, decay, go, mix, pop, RELEASE, SETTLE, SWING, track } from "../kit/ease";
import { onPlane, Plane3D } from "../kit/plane";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Cursor3D, Flyer, Impact, Stage } from "../kit/stage";
import type { Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import { COMMAND_PANEL, CommandPanel } from "../parts/Command";
import { product, PRODUCTS } from "../parts/demo";
import { BAR, CONNECT, ConnectPanel, DONE, IDS, ImportBar, KEY_H, LIST, PackageCard, ResultPanel, ROW, ShelfPanel } from "../parts/Import";
import { LiveStore, useStoreMarks } from "../parts/LiveStore";
import type { Cue } from "../Sound";
import { keyCues, typing } from "./Delivered";

// The shots of the short about switching stores, all of it 9:16. What ties them together is the seam: an upright line of light that products cross.
type Built = Pick<Shot, "View" | "cues">;
type Lines = readonly (readonly Word[])[];
export const TEAL: Tint = { a: "#0b5a50", b: "#2dd4bf" };
const CX = -35;

const Seam: React.FC<{ x?: number; y?: number; z?: number; h?: number; power?: number; tint: Tint; over?: number }> = ({ x = CX, y = 80, z = 40, h = 1240, power = 1, tint, over = 0 }) => (
  <Plane3D x={x} y={y} z={z} w={320} h={h} opacity={clamp01(power)} over={over} track="seam">
    <div style={{ position: "absolute", inset: 0, maskImage: "linear-gradient(transparent, #000 14%, #000 86%, transparent)", background: `linear-gradient(90deg, transparent, color-mix(in srgb, ${tint.b} 26%, transparent) 44%, ${tint.b} 49%, #fff 49.6%, #fff 50.4%, ${tint.b} 51%, color-mix(in srgb, ${tint.b} 26%, transparent) 56%, transparent)` }} />
  </Plane3D>
);

// ---------- Two stores side by side ----------

const TILE = { w: 184, h: 258 };
const Tile: React.FC<{ id: string; lit: number; tint: Tint }> = ({ id, lit, tint }) => {
  const p = PRODUCTS.find((q) => q.id === id)!;
  return (
    <div style={{ width: TILE.w, height: TILE.h, boxSizing: "border-box", borderRadius: 26, background: `color-mix(in srgb, ${tint.a} ${50 * lit}%, #17191e)`, boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.13)", fontFamily: sans, color: "#fff", textAlign: "center", overflow: "hidden" }}>
      <Img src={p.icon} style={{ display: "block", maxWidth: "none", width: 232, height: 150, margin: "10px -24px 0", objectFit: "cover" }} />
      <div style={{ fontSize: 27, fontWeight: 650, letterSpacing: "-0.03em", whiteSpace: "nowrap" }}>{p.name}</div>
      <div style={{ fontSize: 27, fontWeight: 500, letterSpacing: "-0.02em", marginTop: 3, color: lit > 0.5 ? tint.b : "rgba(255,255,255,0.66)" }}>{p.priceLabel}</div>
    </div>
  );
};
const PANE = { w: 420, h: 924 };
const Pane: React.FC<{ label: string; lit: number; tint: Tint }> = ({ label, lit, tint }) => (
  <div style={{ position: "absolute", inset: 0, borderRadius: 36, background: `linear-gradient(170deg, color-mix(in srgb, ${tint.a} ${44 * lit}%, #101116), #0a0b0e)`, boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.1)", fontFamily: sans }}>
    <div style={{ padding: "22px 28px 0", fontSize: 34, fontWeight: 650, letterSpacing: "-0.03em", color: "#fff" }}>{label}</div>
    {IDS.map((id, i) => (
      <div key={id} style={{ position: "absolute", left: cell(i).x - TILE.w / 2, top: cell(i).y - TILE.h / 2, width: TILE.w, height: TILE.h, boxSizing: "border-box", borderRadius: 26, border: "2px dashed rgba(255,255,255,0.12)" }} />
    ))}
  </div>
);
const cell = (i: number) => ({ x: PANE.w / 2 + ((i % 2) - 0.5) * 197, y: 86 + TILE.h / 2 + Math.floor(i / 2) * 274 });

export const splitShot = ({ lines, size, from = 0.25, every = 0.5 }: { lines: Lines; size: number; from?: number; every?: number }): Built => {
  // The column next to the seam goes first.
  const ORDER = [1, 0, 3, 2, 5, 4];
  const FLY = 13;
  const at = (i: number) => hit(from + ORDER.indexOf(i) * every);
  const sides = [-1, 1].map((s) => ({ x: CX + s * 219, y: 82, z: 0, ry: s * -9 }));
  return {
    View: ({ tint = TEAL }) => {
      const t = useCurrentFrame();
      const lens = { zoom: track(t, 1.09, [[-5, 1, 34, SETTLE]]) + 0.0007 * t, yaw: track(t, -15, [[-5, 3, 46, SETTLE]]) + 0.05 * t, pitch: track(t, 7, [[-5, 0, 40, SETTLE]]) };
      const cross = IDS.reduce((v, _, i) => v + decay(t, at(i) + FLY * 0.5, 10), 0);
      return (
        <Camera lens={lens}>
          <Stage tint={tint} glow={1 + 0.25 * Math.min(1, cross)}>
            {sides.map((pose, s) => (
              <Plane3D key={s} {...pose} w={PANE.w} h={PANE.h} radius={36} shadow card track={`side${s}`}>
                <Pane label={s ? "quickshop" : "Your store now"} lit={s ? 1 : 0} tint={tint} />
              </Plane3D>
            ))}
            {IDS.map((id, i) => {
              const p = go(t, at(i), FLY, SWING);
              const a = onPlane(sides[0], PANE.w, PANE.h, cell(i).x, cell(i).y);
              const b = onPlane(sides[1], PANE.w, PANE.h, cell(i).x, cell(i).y);
              const up = Math.sin(Math.PI * p);
              const land = decay(t, at(i) + FLY - 2, 9);
              return (
                <Plane3D key={id} x={mix(a.x, b.x, p)} y={mix(a.y, b.y, p) - 50 * up} z={mix(a.z, b.z, p) + 24 + 300 * up - 14 * land} ry={mix(9, -9, p) - 46 * up} rz={8 * up} scale={1 + 0.05 * land} w={TILE.w} h={TILE.h} crisp={2} radius={26} shadow card fast={p > 0 && p < 1} track={`tile${i}`} over={300} sweep={go(t, at(i) + FLY - 2, 18)}>
                  <Tile id={id} lit={p} tint={tint} />
                </Plane3D>
              );
            })}
            <Seam tint={tint} power={0.6 + 0.4 * cross} h={1040} z={60} over={200} />
            <Headline lines={lines} size={size} tint={tint} />
          </Stage>
        </Camera>
      );
    },
    cues: [
      { at: 0, sound: "thud", event: "the hook stands", gain: -4 },
      ...IDS.flatMap((_, i): Cue[] => [
        { at: at(i), to: at(i) + FLY, sound: "whoosh", event: "a product crosses the seam", pan: `tile${i}`, gain: -5 },
        { at: at(i) + FLY - 2, sound: "pop", event: "it lands in the new store", gain: -4 + ORDER.indexOf(i) * 0.5, pan: 0.25 },
      ]),
    ],
  };
};

// ---------- Along the seam ----------

const LANES = [[-190, 120], [180, -220], [-40, 260], [300, -40], [60, 160], [-120, -120]] as const;
export const crossShot = ({ lines, size, every = 6 }: { lines: Lines; size: number; every?: number }): Built => {
  const at = (i: number) => 3 + i * every;
  return {
    View: ({ tint = TEAL }) => {
      const t = useCurrentFrame();
      const flare = IDS.reduce((v, _, i) => v + decay(t, at(i), 9), 0);
      return (
        <Camera lens={{ zoom: track(t, 0.94, [[-6, 1.02, 26]]) + 0.0015 * t, yaw: track(t, 34, [[-6, 16, 50, SETTLE]]) - 0.35 * t, pitch: track(t, -6, [[-6, 3, 40, SETTLE]]), roll: -2 }}>
          <Stage tint={tint} glow={1 + 0.3 * Math.min(1, flare)}>
            <Seam tint={tint} power={0.6 + 0.4 * flare} y={190} h={1300} z={0} />
            {IDS.map((id, i) => {
              const u = (t - at(i)) / 15;
              if (Math.abs(u) > 1.5) return null;
              const [y, z] = LANES[i];
              return <Flyer key={id} track={`item${i}`} src={product(id as Parameters<typeof product>[0]).icon} at={{ x: CX + Math.sign(u) * Math.abs(u) ** 1.5 * 950, y: 200 + y, z }} size={240} spin={-150 * u + 20} tilt={8 * u} glow={u > 0 ? 0.6 : 0.08} tint={tint} />;
            })}
            <Headline lines={lines} size={size} tint={tint} />
          </Stage>
        </Camera>
      );
    },
    cues: IDS.flatMap((_, i): Cue[] => [
      { at: at(i) - 6, to: at(i) + 7, sound: "whoosh", event: "product passes the seam", pan: `item${i}`, gain: -4 },
      { at: at(i), sound: "tick", event: "the seam lights up", gain: 1 + i * 0.4, pan: 0 },
    ]),
  };
};

// ---------- The import page ----------

const SOURCE_Y = [57, 141];
export const sourceShot = ({ pickAt, lines, size }: { pickAt: number; lines: Lines; size: number }): Built => {
  const PICK = Math.round(beat(pickAt));
  return {
    View: ({ tint = TEAL }) => {
      const t = useCurrentFrame();
      const pose = { x: CX, y: 140, z: 0, ry: 13, rx: 6, rz: -0.8, scale: 2.45 };
      const spot = (y: number) => onPlane(pose, CONNECT.w, CONNECT.h, 262, y);
      return (
        <Camera lens={{ zoom: track(t, 0.94, [[-6, 1, 26]]) + 0.0009 * t, yaw: track(t, -20, [[-6, -2, 40, SETTLE], [PICK, 6, 40, SETTLE]]), pitch: track(t, 7, [[-6, 0, 34, SETTLE]]) }}>
          <Stage tint={tint}>
            <Plane3D {...pose} w={CONNECT.w} h={CONNECT.h} crisp={3} radius={18} shadow card track="panel" sweep={go(t, 3, 26, SETTLE)}>
              <ConnectPanel t={t} source={t >= PICK ? "craftingstore" : "tebex"} token="" />
            </Plane3D>
            <Cursor3D from={4} to={PICK + 60} travel={14} clicks={[PICK]} stops={[{ at: 0, ...spot(330) }, { at: PICK - 3, ...spot(SOURCE_Y[1]) }]} />
            <Headline lines={lines} size={size} tint={tint} />
          </Stage>
        </Camera>
      );
    },
    cues: [
      { at: PICK, sound: "click", event: "CraftingStore is picked", gain: 1, pan: 0.1 },
      { at: PICK + 1, sound: "toggle", event: "the choice moves over", gain: -3, pan: -0.1 },
    ],
  };
};

const TOKEN = "4f9a2c71e8b35d0619";
export const keyShot = ({ start, end, press, lines, size }: { start: number; end: number; press: number; lines: Lines; size: number }): Built => {
  const keys = TOKEN.split("").map((_, i) => Math.round(mix(hit(start), hit(end), i / (TOKEN.length - 1))));
  const PRESS = Math.round(beat(press));
  return {
    View: ({ tint = TEAL }) => {
      const t = useCurrentFrame();
      const pose = { x: CX, y: 140, z: 0, ry: -17, rx: 10, rz: 1.2, scale: 2.52 };
      const button = onPlane(pose, CONNECT.w, KEY_H, 236, KEY_H - 44);
      const near = go(t, hit(start) - 4, 22, SETTLE) - go(t, PRESS - 12, 16, SETTLE);
      return (
        <Camera lens={{ y: 30 * near, zoom: track(t, 0.92, [[-6, 1, 26]]) + 0.1 * near + 0.0008 * t, yaw: track(t, 24, [[-6, 5, 44, SETTLE], [PRESS - 12, -5, 36, SETTLE]]), pitch: track(t, -7, [[-6, 3, 40, SETTLE]]) }}>
          <Stage tint={tint} glow={1 + 0.4 * decay(t, PRESS, 20)}>
            <Plane3D {...pose} w={CONNECT.w} h={KEY_H} crisp={3.4} radius={18} shadow card track="panel" sweep={go(t, hit(end), 22, SETTLE)}>
              <ConnectPanel t={t} h={KEY_H} source="craftingstore" token={TOKEN.slice(0, keys.filter((k) => k <= t).length)} press={PRESS} css=".imp [role=radiogroup]{display:none}.imp [role=radiogroup]+div{margin-top:0!important}" />
            </Plane3D>
            <Cursor3D from={PRESS - 18} to={PRESS + 60} travel={13} clicks={[PRESS]} stops={[{ at: 0, x: button.x + 170, y: button.y + 420, z: 60 }, { at: PRESS - 3, ...button }]} />
            <Headline lines={lines} size={size} tint={tint} />
          </Stage>
        </Camera>
      );
    },
    cues: [
      ...keys.flatMap((at, i): Cue[] => (i % 4 ? [] : [{ at, sound: "key", event: "the key goes in", gain: -5, pan: -0.2 + i * 0.03 }])),
      { at: PRESS, sound: "click", event: "Load packages is pressed", gain: 1, pan: 0.15 },
      { at: PRESS + 2, to: PRESS + 14, sound: "riser", event: "the catalog is being read", gain: -6 },
    ],
  };
};

// The catalog opens out of the seam: every package swings round on it like a page.
const LIT = ["name", "price", "image"] as const;
const LIT_CSS = { name: ".imp li label{color:#5eead4!important}", price: ".imp li label+span{color:#5eead4!important}", image: ".imp li img{scale:2.3!important}" };
export const rowsShot = ({ from, every, lit, lines, size }: { from: number; every: number; lit: readonly [number, number, number]; lines: Lines; size: number }): Built => {
  const S = 2.05;
  const pitch = ROW.h * S + 14;
  const at = (i: number) => hit(from + i * every);
  const left = CX - (ROW.w * S) / 2;
  return {
    View: ({ tint = TEAL }) => {
      const t = useCurrentFrame();
      const now = lit.reduce((n, b, i) => (t >= hit(b) ? i : n), -1);
      return (
        <Camera lens={{ zoom: track(t, 0.95, [[-6, 1, 26]]) + 0.0006 * t, yaw: track(t, -16, [[-6, 6, 46, SETTLE], [hit(lit[2]), -3, 50, SETTLE]]), pitch: track(t, 6, [[-6, 0, 40, SETTLE]]) }}>
          <Stage tint={tint}>
            <Seam tint={tint} x={left - 8} y={205} z={-10} h={1000 * go(t, -4, 14)} power={1.1 - 0.5 * go(t, at(5), 30)} />
            {IDS.map((id, i) => {
              if (t < at(i) - 1) return null;
              const p = go(t, at(i), 15);
              const a = -88 * (1 - p);
              const c = Math.cos((a * Math.PI) / 180);
              const s = Math.sin((a * Math.PI) / 180);
              const bump = now < 0 ? 0 : decay(t, hit(lit[now]) + i * 1.5, 12);
              const half = (ROW.w * S) / 2;
              return (
                <Plane3D key={id} x={left + half * c} y={205 + (i - 2.5) * pitch} z={-half * s + 40 * bump} ry={a} scale={S} w={ROW.w} h={ROW.h} crisp={3} radius={14} shadow card fast={p < 1} track={`row${i}`} sweep={go(t, at(i) + 5, 18, SETTLE)}>
                  <PackageCard id={id} ticked={false} css={now < 0 ? "" : LIT_CSS[LIT[now]]} />
                </Plane3D>
              );
            })}
            <Headline lines={lines} size={size} tint={tint} />
          </Stage>
        </Camera>
      );
    },
    cues: [
      ...IDS.map((_, i): Cue => ({ at: at(i), to: at(i) + 12, sound: "whoosh", event: "a package swings out of the seam", pan: `row${i}`, gain: -6 })),
      ...IDS.map((_, i): Cue => ({ at: at(i) + 8, sound: "tick", event: "it stands", gain: i * 0.4, pan: 0.1 })),
      ...lit.map((b, i): Cue => ({ at: hit(b) + 1, sound: "pop", event: `every ${LIT[i]} lights up`, gain: -3 + i, pan: [-0.1, 0.3, -0.3][i] })),
    ],
  };
};

// The rows lie on a slope and rise as they are ticked; the lens runs along with the ticks.
export const ticksShot = ({ from, every, lines, size }: { from: number; every: number; lines: Lines; size: number }): Built => {
  const S = 1.92;
  const pitch = ROW.h * S + 34;
  const at = (i: number) => hit(from + i * every);
  const SLOPE = 40;
  return {
    View: ({ tint = TEAL }) => {
      const t = useCurrentFrame();
      const run = go(t, at(0) - 6, at(5) - at(0) + 16, SETTLE);
      const down = { y: Math.cos((SLOPE * Math.PI) / 180), z: Math.sin((SLOPE * Math.PI) / 180) };
      return (
        <Camera lens={{ y: mix(-60, 20, run), zoom: track(t, 0.96, [[-6, 1.02, 26]]) + 0.0006 * t, yaw: track(t, 20, [[-6, -9, 60, SETTLE]]), pitch: mix(3, -3, run), roll: mix(-2.5, 1, run) }}>
          <Stage tint={tint}>
            {IDS.map((id, i) => {
              const on = t >= at(i);
              const lift = pop(t, at(i), 16);
              const d = (i - 2.5) * pitch;
              return (
                <Plane3D key={id} x={CX + 26} y={215 + d * down.y - 34 * lift} z={d * down.z + 50 * lift - 60} rx={-SLOPE + 26 * lift} scale={S} w={ROW.w} h={ROW.h} crisp={3} radius={14} shadow card track={`row${i}`} sweep={go(t, at(i), 16)}>
                  <PackageCard id={id} ticked={on} />
                </Plane3D>
              );
            })}
            <Headline lines={lines} size={size} tint={tint} />
          </Stage>
        </Camera>
      );
    },
    cues: IDS.map((_, i): Cue => ({ at: at(i), sound: "toggle", event: `package ${i + 1} is ticked`, gain: -2 + i * 0.5, pan: -0.25 })),
  };
};

// Everything that was picked hangs over the button and goes in with the press.
export const pressShot = ({ press, lines, size }: { press: number; lines: Lines; size: number }): Built => {
  const PRESS = Math.round(beat(press));
  const into = (i: number) => PRESS + 2 + i * 1.2;
  return {
    View: ({ tint = TEAL }) => {
      const t = useCurrentFrame();
      const pose = { x: CX, y: 330, z: 0, ry: -12, rx: 14, rz: 1, scale: 2.06 * (1 + 0.03 * decay(t, PRESS + 12, 10)) };
      const button = onPlane(pose, BAR.w, BAR.h, 210, 78);
      return (
        <Camera lens={{ zoom: track(t, 0.92, [[-6, 1, 26], [PRESS + 2, 1.06, 24, SETTLE]]) + 0.0008 * t, yaw: track(t, 22, [[-6, 4, 40, SETTLE], [PRESS, -6, 36, SETTLE]]), pitch: track(t, 8, [[-6, 1, 40, SETTLE]]) }}>
          <Stage tint={tint} glow={1 + 0.6 * decay(t, PRESS + 10, 24)}>
            <Plane3D {...pose} w={BAR.w} h={BAR.h} crisp={3} radius={20} shadow card track="bar" sweep={go(t, PRESS + 2, 20)}>
              <ImportBar t={t} count={6} press={PRESS} />
            </Plane3D>
            {IDS.map((id, i) => {
              const show = pop(t, 1 + i * 1.5, 15);
              const p = go(t, into(i), 9, RELEASE);
              if (show <= 0 || p >= 1) return null;
              const home = { x: CX + ((i % 3) - 1) * 280, y: (i < 3 ? -210 : 40) + 12 * Math.sin(t * 0.13 + i * 1.7), z: 140 - (i % 3 === 1 ? 0 : 90) };
              return <Flyer key={id} track={`item${i}`} src={product(id as Parameters<typeof product>[0]).icon} at={{ x: mix(home.x, button.x, p), y: mix(home.y, button.y, p), z: mix(home.z, button.z + 30, p) }} size={130 * show * mix(1, 0.3, p)} spin={-24 + 1.5 * t + 200 * p} glow={0.35} tint={tint} over={p > 0 ? 1500 : 0} />;
            })}
            <Impact at={PRESS + 13} {...button} size={330} flat={14} tint={tint} />
            <Cursor3D from={PRESS - 18} to={PRESS + 9} travel={13} clicks={[PRESS]} stops={[{ at: 0, x: button.x + 220, y: button.y + 330, z: 60 }, { at: PRESS - 3, ...button }]} />
            <Headline lines={lines} size={size} tint={tint} />
          </Stage>
        </Camera>
      );
    },
    cues: [
      ...IDS.map((_, i): Cue => ({ at: Math.round(2 + i * 1.5), sound: "tick", event: "a product comes up", gain: -3 + i * 0.4, pan: ((i % 3) - 1) * 0.3 })),
      { at: PRESS, sound: "click", event: "Import 6 as hidden is pressed", gain: 2, duck: 1 },
      { at: PRESS + 3, to: PRESS + 16, sound: "whoosh", event: "the products go into the button", pan: "item2", gain: 0 },
      { at: PRESS + 13, sound: "impact", event: "the last one is in", gain: -8, duck: 2 },
    ],
  };
};

export const doneShot = ({ dim, lines, size }: { dim: number; lines: Lines; size: number }): Built => ({
  View: ({ tint = TEAL }) => {
    const t = useCurrentFrame();
    const p = pop(t, -3, 18);
    const low = go(t, hit(dim), 16, SETTLE);
    return (
      <Camera lens={{ zoom: track(t, 0.93, [[-6, 1, 26]]) + 0.0007 * t, yaw: track(t, -22, [[-6, 5, 50, SETTLE]]) - 0.05 * t, pitch: track(t, 8, [[-6, 0, 44, SETTLE]]) }}>
        <Stage tint={tint} glow={1.25 - 0.45 * low}>
          <Plane3D x={CX} y={-70} z={0} ry={11} rx={5} rz={-0.8} scale={2.56 * (0.7 + 0.3 * p)} w={DONE.w} h={DONE.h} crisp={3} radius={22} shadow card track="done" sweep={go(t, 3, 26, SETTLE)} style={{ background: "#110d18" }}>
            <ResultPanel t={t} at={0} />
          </Plane3D>
          {IDS.map((id, i) => {
            const out = pop(t, 3 + i * 2, 18);
            if (out <= 0) return null;
            return <Flyer key={id} track={`item${i}`} src={product(id as Parameters<typeof product>[0]).icon} at={{ x: CX + ((i % 3) - 1) * 285 * out, y: mix(30, i < 3 ? 260 : 490, out) + 8 * Math.sin(t * 0.12 + i), z: mix(-160, 60, out) }} size={140 * out} spin={-22 + 1.3 * t} glow={0.45 * (1 - low)} opacity={mix(1, 0.3, low)} tint={tint} />;
          })}
          <Headline lines={lines} size={size} tint={tint} />
        </Stage>
      </Camera>
    );
  },
  cues: [
    { at: 1, sound: "chime", event: "6 products imported as hidden", duck: 2 },
    ...IDS.map((_, i): Cue => ({ at: 4 + i * 2, sound: "pop", event: "a product comes out", gain: -6 + i * 0.4, pan: ((i % 3) - 1) * 0.3 })),
    { at: hit(dim), sound: "thud", event: "the lights go down on them", gain: -3 },
  ],
});

export const shelfShot = ({ tick, press, lines, size }: { tick: number; press: number; lines: Lines; size: number }): Built => {
  const TICK = hit(tick);
  const PRESS = Math.round(beat(press));
  const shown = (i: number) => PRESS + 4 + i * 6;
  return {
    View: ({ tint = TEAL }) => {
      const t = useCurrentFrame();
      const pose = { x: CX, y: 132, z: 0, ry: -14, rx: 7, rz: 0.8, scale: 2.5 };
      const show = onPlane(pose, LIST.w, LIST.h, 182, 52);
      const lit = [0, 1, 2].reduce((v, i) => v + decay(t, shown(i), 14), 0);
      return (
        <Camera lens={{ zoom: track(t, 0.93, [[-6, 1, 26]]) + 0.0008 * t, yaw: track(t, 20, [[-6, 3, 44, SETTLE], [PRESS, -6, 44, SETTLE]]), pitch: track(t, -6, [[-6, 2, 40, SETTLE]]) }}>
          <Stage tint={tint} glow={0.8 + 0.3 * lit + 0.35 * go(t, PRESS, 30)}>
            <Plane3D {...pose} w={LIST.w} h={LIST.h} crisp={3} radius={18} shadow card track="panel" sweep={go(t, shown(2) + 6, 26, SETTLE)} style={{ background: "#0b0a10" }}>
              <ShelfPanel t={t} selected={t >= TICK} press={PRESS} shown={shown} />
            </Plane3D>
            <Cursor3D from={PRESS - 18} to={PRESS + 16} travel={13} clicks={[PRESS]} stops={[{ at: 0, x: show.x + 160, y: show.y + 560, z: 60 }, { at: PRESS - 3, ...show }]} />
            <Headline lines={lines} size={size} tint={tint} />
          </Stage>
        </Camera>
      );
    },
    cues: [
      { at: TICK, sound: "toggle", event: "all of them are selected", gain: -2, pan: -0.2 },
      { at: PRESS, sound: "click", event: "Show is pressed", gain: 1, pan: 0.15 },
      ...[0, 1, 2].map((i): Cue => ({ at: shown(i), sound: i === 2 ? "chime" : "pop", event: "a product is visible", gain: i === 2 ? -5 : -1, pan: 0.1 })),
    ],
  };
};

export const writeShot = ({ text, start, end, lines, sub, size }: { text: string; start: number; end: number; lines: Lines; sub?: readonly Word[]; size: number }): Built => {
  const keys = typing(text, hit(start), hit(end));
  return {
    View: ({ tint = TEAL }) => {
      const t = useCurrentFrame();
      const run = go(t, hit(start), hit(end) - hit(start), SETTLE);
      return (
        <Camera lens={{ x: mix(-24, 14, run), zoom: track(t, 0.94, [[-6, 1.02, 26]]) + 0.0009 * t, yaw: track(t, -22, [[-6, -4, 44, SETTLE], [hit(end), 7, 40, SETTLE]]), pitch: track(t, 8, [[-6, 1, 40, SETTLE]]) }}>
          <Stage tint={tint}>
            <Plane3D x={CX} y={184} z={0} ry={14} rx={8} rz={-1} scale={2.5} w={COMMAND_PANEL.w} h={COMMAND_PANEL.h + 72} crisp={3.4} radius={18} shadow card track="command" sweep={go(t, hit(end), 24, SETTLE)} style={{ background: "#0b0b0e" }}>
              <Viewport width={COMMAND_PANEL.w} height={COMMAND_PANEL.h + 72} style={{ borderRadius: 18 }}>
                <CommandPanel text={text.slice(0, keys.filter((k) => k <= t).length)} />
              </Viewport>
            </Plane3D>
            <Headline lines={lines} sub={sub} size={size} tint={tint} />
          </Stage>
        </Camera>
      );
    },
    cues: [...keyCues(text, keys), { at: hit(end) + 1, sound: "pop", event: "the command is complete", gain: -3 }],
  };
};

// ---------- The new store ----------

const PAGE = { w: 390, h: 404 };
export const shelvesShot = ({ theme, lines, size }: { theme: string; lines: Lines; size: number }): Built => ({
  View: function Shelves({ tint = TEAL }: ShotProps) {
    const t = useCurrentFrame();
    const { ref, marks } = useStoreMarks();
    const store = useMemo(() => ({ theme, hide: ["motd", "buyers"] as ("motd" | "buyers")[] }), []);
    const centred = (b: { y: number; h: number }) => Math.max(0, b.y + b.h / 2 - PAGE.h / 2);
    const to = centred(marks.card0);
    const further = Math.max(to, centred(marks.card1));
    const scroll = mix(mix(Math.max(0, to - 320), to, go(t, -6, 24, SETTLE)), further, go(t, hit(1.5), 26, SETTLE));
    return (
      <Camera lens={{ zoom: track(t, 0.9, [[-6, 1, 26]]) + 0.0009 * t, yaw: track(t, 24, [[-6, 4, 44, SETTLE], [hit(1.75), -6, 50, SETTLE]]), pitch: track(t, 9, [[-6, 1, 40, SETTLE]]) }}>
        <Stage tint={tint} glow={1.2}>
          <LiveStore name="store" page={PAGE} inner={ref} scroll={scroll} store={store} x={CX} y={130} z={0} ry={-13} rx={6} rz={0.8} scale={2.2} radius={20} sweep={go(t, 6, 28, SETTLE)} />
          <Headline lines={lines} size={size} tint={tint} />
        </Stage>
      </Camera>
    );
  },
  cues: [
    { at: 1, sound: "thud", event: "the store stands", gain: -3 },
    { at: hit(1.5), to: hit(1.5) + 22, sound: "whoosh", event: "the page runs on to the next product", pan: "store-scroll", gain: -2 },
  ],
});
