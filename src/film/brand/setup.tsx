import { clamp01, decay, go, pop } from "../kit/ease";
import { f, type Scene } from "./kit";
import { stageOf, type StagePlan } from "./stage";
import { Folder, Mark, Mono, Panel, Stripe, TEAL, Tick } from "./ui";

// How a store is set up, told three ways: the file goes into plugins/, the two keys go into its config.yml, and the account at Stripe is connected.
const T = { jar: 1.3, id: 3.6, key: 5.6, stripe: 8.6 };
const ID = "'shop_5e1c9a2b7d40'";
const KEY = "'9f27c1d4e0b86a53'";

// What a part is good for, in a few words at its right.
const Does: React.FC<{ children?: string }> = ({ children }) => (children ? <span data-read="ui" style={{ marginLeft: "auto", fontSize: 46, fontWeight: 590, letterSpacing: "-0.035em", whiteSpace: "nowrap" }}>{children}</span> : null);
export const Plugins: React.FC<{ on: boolean; hot: number; does?: string }> = ({ on, hot, does }) => (
  <Panel hot={hot} r={38}>
    <div style={{ position: "absolute", left: 38, right: 44, top: 32, display: "flex", alignItems: "center", gap: 20 }}>
      <Folder size={62} />
      <Mono size={50} style={{ fontWeight: 600 }}><span data-read="ui">plugins/</span></Mono>
      <Does>{does}</Does>
    </div>
    <div style={{ position: "absolute", left: 38, right: 38, bottom: 32, height: 98, borderRadius: 24, boxSizing: "border-box", border: on ? "none" : "3px dashed rgba(192,132,252,.4)", background: on ? "rgba(168,85,247,.16)" : "transparent" }}>{on ? <File /> : null}</div>
  </Panel>
);
export const File: React.FC<{ read?: boolean }> = ({ read = true }) => (
  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 24, padding: "0 28px" }}>
    <Mark size={100} />
    <Mono size={48} style={{ fontWeight: 600 }}><span data-read={read ? "ui" : undefined}>quickshop.jar</span></Mono>
  </div>
);
export const Config: React.FC<{ id: number; api: number; hot: number; size?: number; shell?: boolean; from?: string }> = ({ id, api, hot, size = 47, shell = true, from }) => {
  const inside = (
    <>
      <div style={{ position: "absolute", left: 38, right: 44, top: 30, display: "flex", alignItems: "center", fontSize: size - 2 }}>
        <Mono size={size - 1} style={{ fontWeight: 600 }}><span data-read="ui">config.yml</span></Mono>
        <Does>{from}</Does>
      </div>
      {([["shopId:", ID, id], ["apiKey:", KEY, api]] as const).map(([name, value, p], i) => (
        <div key={name} style={{ position: "absolute", left: 38, right: 38, top: 106 + i * 82, height: 70, display: "flex", alignItems: "center", gap: 22, padding: "0 22px", borderRadius: 18, background: p > 0 ? "rgba(168,85,247,.14)" : "rgba(255,255,255,.045)" }}>
          <Mono size={size} colour="#d8b4fe"><span data-read="ui">{name}</span></Mono>
          <Mono size={size} colour={TEAL}>{value.slice(0, Math.round(value.length * p))}</Mono>
        </div>
      ))}
    </>
  );
  return shell ? <Panel hot={hot} r={38}>{inside}</Panel> : inside;
};
export const Connect: React.FC<{ p: number; hot: number }> = ({ p, hot }) => (
  <Panel hot={hot} r={38}>
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 30, padding: "0 42px 0 40px" }}>
      <Stripe size={148} colour={p > 0.5 ? "#b9b5ff" : "#8f8ac9"} />
      <Does>Pays you directly</Does>
      <Tick size={104} p={p} />
    </div>
  </Panel>
);

const faces = { folder: { w: 868, h: 246, r: 38 }, config: { w: 868, h: 290, r: 38 }, stripe: { w: 868, h: 176, r: 38 }, jar: { w: 792, h: 98, r: 24, d: 0.1 } };
const draw: StagePlan["draw"] = (t) => {
  const near = (b: number) => clamp01(1.1 * decay(t, f(b), 40) + (t >= f(b) ? 0.35 : 0));
  return {
    folder: <Plugins on={t >= f(T.jar)} hot={near(T.jar)} does="Runs rank commands" />,
    jar: <Panel r={24} bg="#2a1548" hot={1}><File read={false} /></Panel>,
    config: <Config id={go(t, f(T.id), 16, (x) => x)} api={go(t, f(T.key), 16, (x) => x)} hot={Math.max(near(T.id), near(T.key))} from="From your dashboard" />,
    stripe: <Connect p={pop(t, f(T.stripe), 14)} hot={near(T.stripe)} />,
  };
};
const cues: StagePlan["cues"] = [
  { at: T.jar, sound: "thud", event: "the file lies in plugins/", gain: -4 },
  { at: T.id, to: T.id + 1.2, sound: "key", event: "the shop ID", gain: -6 },
  { at: T.key, to: T.key + 1.2, sound: "key", event: "the API key", gain: -6 },
  { at: T.stripe, sound: "chime", event: "Stripe is connected", gain: -4 },
];
const hits = [T.jar, T.id, T.key, T.stripe];
const lit = (b: number) => [0.6, b, 16] as const;

// One over the other, straight on, and the file falls in from above the lens.
const stack = stageOf({
  faces, draw, cues, hits,
  things: {
    folder: { keys: [[0, { x: 506, y: 855 }]], shine: lit(T.jar) },
    config: { keys: [[0, { x: 506, y: 1141 }]], shine: lit(T.id) },
    stripe: { keys: [[0, { x: 506, y: 1392 }]], shine: lit(T.stripe) },
    jar: { on: [0, T.jar], keys: [[0, { x: 760, y: 1060, z: 9, ry: -50, rz: 18, s: 0.9 }], [0, { x: 506, y: 897, z: 0.12, ry: 0, rz: 0, s: 1 }, { long: 17 }]] },
  },
  camera: [[0, { ax: 506, ay: 1100, yaw: -7, pitch: 4, y: 140, x: -34 }, { yaw: 0.07 }]],
});
// Steps that go down towards the lens, seen from the side.
const steps = stageOf({
  faces, draw, cues, hits,
  things: {
    folder: { keys: [[0, { x: 506, y: 858, z: -0.5, ry: 13, s: 0.97 }]], shine: lit(T.jar), sway: 0.5 },
    config: { keys: [[0, { x: 506, y: 1146, z: 0, ry: 13, s: 0.97 }]], shine: lit(T.id), sway: 0.5 },
    stripe: { keys: [[0, { x: 506, y: 1398, z: 0.5, ry: 13, s: 0.97 }]], shine: lit(T.stripe), sway: 0.5 },
    jar: { on: [0, T.jar], keys: [[0, { x: 1500, y: 760, z: 3, ry: 70, s: 0.97 }], [0, { x: 506, y: 899, z: -0.36, ry: 13 }, { long: 17, arc: 1.4 }]] },
  },
  camera: [[0, { ax: 506, ay: 1110, yaw: 12, pitch: 8, y: 150, x: -34, dist: 17.6 }, { yaw: -0.06 }]],
});
// The two files lie on a desk, and the account stands up behind them once it is needed.
const desk = stageOf({
  faces, draw, cues, hits,
  things: {
    stripe: { keys: [[0, { x: 506, y: 818, z: 0, rx: 0 }]], shine: lit(T.stripe) },
    folder: { keys: [[0, { x: 506, y: 1062, z: 0.2, rx: -9 }]], shine: lit(T.jar) },
    config: { keys: [[0, { x: 506, y: 1362, z: 0.7, rx: -15 }]], shine: lit(T.id) },
    jar: { on: [0, T.jar], keys: [[0, { x: 180, y: 1900, z: 5, rx: -60, rz: -20 }], [0, { x: 506, y: 1104, z: 0.4, rx: -9, rz: 0 }, { long: 17, lift: 0.8 }]] },
  },
  camera: [[0, { ax: 506, ay: 1100, yaw: -4, pitch: 9, y: 140, x: -34, dist: 17.4 }, { yaw: 0.07 }]],
});
export const SETUPS: Record<1 | 2 | 3, Scene> = { 1: stack, 2: steps, 3: desk };
