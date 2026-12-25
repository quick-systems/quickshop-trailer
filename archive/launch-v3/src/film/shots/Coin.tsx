import { useCurrentFrame } from "remotion";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faBuildingColumns } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { faStripe } from "@/../node_modules/@fortawesome/free-brands-svg-icons";
import { sans } from "../core/fonts";
import { pick, useLayout } from "../core/layout";
import { Logo, PURPLE, type Tint } from "../core/ui";
import { MEADOW } from "../island/voxel";
import { Camera, modelOf, see, useCamera, type Pose } from "../kit/camera";
import { clamp01, decay, go, mix, pop, RELEASE, SETTLE, SWING, track } from "../kit/ease";
import { LightSweep, Plane3D } from "../kit/plane";
import { Headline, type Shot } from "../kit/reel";
import { Impact, Island3D, Stage } from "../kit/stage";
import { KineticText, type Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import type { Cue } from "../Sound";

type Built = Pick<Shot, "View" | "cues">;
type Lines = readonly (readonly Word[])[];

// ---------- The coin ----------

const R = 200;
const RIM = 9;
const THICK = 5;
const Face: React.FC<{ text: string; back?: boolean; shine: number }> = ({ text, back, shine }) => (
  <div style={{ position: "absolute", inset: 0, borderRadius: "50%", transform: back ? "scaleX(-1)" : undefined, background: "radial-gradient(circle at 36% 28%, #fff3c4, #f6c453 34%, #c98a1c 78%, #8a5a10)", boxShadow: "inset 0 0 0 10px #ffe39a, inset 0 0 0 16px #a56d14" }}>
    <div style={{ position: "absolute", inset: 34, borderRadius: "50%", boxShadow: "inset 0 5px 10px rgba(90,52,0,0.55), inset 0 -4px 8px rgba(255,244,200,0.7)", background: "radial-gradient(circle at 40% 30%, #ffdf86, #d99a26 80%)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: sans, fontWeight: 750, fontSize: text.length > 2 ? 92 : 210, letterSpacing: "-0.05em", color: "#6d4206", textShadow: "0 3px 0 rgba(255,240,190,0.75)" }}>{text}</div>
    <div style={{ position: "absolute", inset: 0, borderRadius: "50%", overflow: "hidden" }}>
      <LightSweep at={shine} strength={0.75} />
    </div>
  </div>
);
// A coin with a real edge: discs one behind the other along its own axis.
export const Coin: React.FC<{ pose: Pose; text: string; shine?: number; track?: string; opacity?: number; glow?: number; tint?: Tint; over?: number }> = ({ pose, text, shine = -1, track: name = "coin", opacity = 1, glow = 0, tint = PURPLE, over = 0 }) => {
  const { m } = useCamera();
  const model = modelOf(pose);
  const s = pose.scale ?? 1;
  const axis = [model[2] / s, model[6] / s, model[10] / s];
  const at = (d: number) => ({ x: (pose.x ?? 0) + axis[0] * d * s, y: (pose.y ?? 0) + axis[1] * d * s, z: (pose.z ?? 0) + axis[2] * d * s });
  const reach = ((RIM - 1) / 2) * THICK;
  const [a, b] = [at(reach), at(-reach)].map((p) => see(m, p.x, p.y, p.z).w);
  const c = see(m, pose.x ?? 0, pose.y ?? 0, pose.z ?? 0);
  return (
    <>
      {glow > 0 ? <div style={{ position: "absolute", left: c.x - R * s * c.k * 2.2, top: c.y - R * s * c.k * 2.2, width: R * s * c.k * 4.4, height: R * s * c.k * 4.4, background: `radial-gradient(closest-side, ${tint.b}, transparent)`, opacity: glow * opacity, zIndex: 3000 + over }} /> : null}
      {Array.from({ length: RIM }, (_, i) => {
        // Drawn from the far side to the near one.
        const k = a < b ? i : RIM - 1 - i;
        const near = i === RIM - 1;
        return (
          <Plane3D key={i} {...pose} {...at((k - (RIM - 1) / 2) * THICK)} w={R * 2} h={R * 2} radius={R} opacity={opacity} over={over + 200 + i} track={near ? name : undefined}>
            {near ? <Face text={text} back={a >= b} shine={shine} /> : <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: i % 2 ? "#b87a18" : "#8f5c10" }} />}
          </Plane3D>
        );
      })}
    </>
  );
};

// ---------- Hook: the coin over the whole frame ----------

export const coinHookShot = ({ lines, text, size, beats }: { lines: Lines; text: string; size?: number; beats: number }): Built => ({
  View: ({ tint }) => {
    const t = useCurrentFrame();
    const L = useLayout();
    const end = Math.round(beat(beats));
    const fall = go(t, end - 16, 18, RELEASE);
    return (
      <Camera lens={{ zoom: 1 + 0.0014 * t, yaw: track(t, 12, [[0, -8, 70, SETTLE]]), pitch: track(t, -6, [[0, 4, 70, SETTLE]]) }}>
        <Stage tint={tint} glow={1.15}>
          <Coin pose={{ x: pick(L, 420, -35), y: pick(L, 0, 230) + 14 * Math.sin(t * 0.1) + 900 * fall, z: 0, ry: -38 + 3.1 * t + 220 * go(t, hit(2) - 2, 24, SWING), rx: 10, rz: -8, scale: pick(L, 1.55, 1.95) }} text={text} shine={((t + 6) % 44) / 30} glow={0.5} tint={tint} />
          <Headline lines={lines} size={size} tint={tint} />
        </Stage>
      </Camera>
    );
  },
  cues: [
    { at: 0, to: 22, sound: "sweep", event: "light runs over the coin", gain: 3 },
    { at: 1, sound: "chime", event: "coin", gain: -7 },
    { at: hit(2) - 2, to: hit(2) + 20, sound: "whoosh", event: "coin spins", pan: "coin", gain: -2 },
    { at: Math.round(beat(beats)) - 16, to: Math.round(beat(beats)), sound: "swell", event: "coin falls out of the frame", gain: -4 },
  ],
});

// ---------- From the player ----------

export const payShot = ({ lines, text, leaves, size }: { lines: Lines; text: string; leaves: number; size?: number }): Built => ({
  View: ({ tint }) => {
    const t = useCurrentFrame();
    const L = useLayout();
    const at = Math.round(beat(leaves));
    const up = go(t, at - 12, 16, SETTLE);
    const off = go(t, at + 4, 14, RELEASE);
    const x = pick(L, 420, -35);
    const from = { x: x + 40, y: pick(L, 130, 215), z: 190 };
    return (
      <Camera lens={{ zoom: track(t, 0.92, [[-6, 1, 24], [at - 12, 1.1, 30, SETTLE]]) + 0.0006 * t, yaw: track(t, -22, [[-6, -6, 40, SETTLE], [at, 8, 40, SETTLE]]), pitch: track(t, 9, [[-6, 2, 40, SETTLE]]) }}>
        <Stage tint={tint}>
          <Island3D at={{ x, y: pick(L, 270, 350), z: 0, size: pick(L, 1.7, 1.85), yaw: 14 + 0.5 * t, pitch: 18 }} spec={MEADOW} track="island" tint={tint} light={0.85} beacon={0.35 * up} reach={260} tag={{ name: "Steve", size: 46 }} />
          <Coin pose={{ x: mix(from.x, x + pick(L, 260, 215), up) + 1100 * off, y: mix(from.y, pick(L, -190, -150), up) - 60 * off, z: mix(from.z, 420, up), ry: 420 * up + 500 * off + 1.5 * t, rx: 8, scale: mix(0.12, pick(L, 0.62, 0.8), up) }} text={text} opacity={clamp01((t - at + 13) / 3)} glow={0.6 * up} tint={tint} over={1500} shine={(t - at) / 24} />
          <Headline lines={lines} size={size} tint={tint} />
        </Stage>
      </Camera>
    );
  },
  cues: [
    { at: Math.round(beat(leaves)) - 12, to: Math.round(beat(leaves)) + 4, sound: "whoosh", event: "coin leaves the player", pan: "coin", gain: -2 },
    { at: Math.round(beat(leaves)), sound: "chime", event: "player pays", gain: -5 },
    { at: Math.round(beat(leaves)) + 4, to: Math.round(beat(leaves)) + 18, sound: "whoosh", event: "coin flies on", pan: "coin", gain: 0 },
  ],
});

// ---------- Past quickshop ----------

const NODE = { w: 330, h: 116 };
const Node: React.FC<{ children: React.ReactNode; lit?: number; tint: Tint }> = ({ children, lit = 0, tint }) => (
  <div style={{ width: NODE.w, height: NODE.h, borderRadius: 24, display: "flex", alignItems: "center", justifyContent: "center", gap: 16, background: "linear-gradient(180deg, #191926, #0d0d14)", boxShadow: `inset 0 0 0 ${2 + lit * 2}px color-mix(in srgb, ${tint.b} ${20 + 80 * lit}%, rgba(255,255,255,0.14)), 0 0 ${80 * lit}px ${tint.b}`, fontFamily: sans, fontWeight: 650, fontSize: 38, letterSpacing: "-0.03em", color: "#fff", whiteSpace: "nowrap" }}>{children}</div>
);
// Three stations of the money's way; the coin only touches the ones that hold it.
type Station = "quickshop" | "stripe" | "bank";
const STATION: Record<Station, React.ReactNode> = {
  quickshop: <Logo height={62} />,
  stripe: (
    <>
      <FontAwesomeIcon icon={faStripe} style={{ fontSize: 74 }} color="#a5a0ff" />
      <span style={{ fontSize: 30 }}>Your account</span>
    </>
  ),
  bank: (
    <>
      <FontAwesomeIcon icon={faBuildingColumns} style={{ fontSize: 44 }} color="#cfcaff" />
      Your bank
    </>
  ),
};
export const routeShot = ({ lines, sub, text, at, pass, land, size }: { lines: Lines; sub?: readonly Word[]; text: string; at: readonly [Station, Station]; pass: number; land: number; size?: number }): Built => ({
  View: ({ tint = PURPLE }) => {
    const t = useCurrentFrame();
    const L = useLayout();
    const LAND = Math.round(beat(land));
    const PASS = Math.round(beat(pass));
    const x = pick(L, 400, -35);
    const [y1, y2] = pick(L, [-190, 250], [-110, 420]);
    const hold = at[0] !== "quickshop";
    // The coin comes in from the side, either rests at the corner of the first station or only passes it, and lands at the corner of the second. No name is ever covered.
    const a = go(t, PASS - 15, 15, SWING);
    const corner = (y: number) => ({ x: x + pick(L, 215, 340), y: y - pick(L, 80, 135) });
    const b = go(t, hold ? LAND - 17 : PASS, LAND - (hold ? LAND - 17 : PASS), hold ? SWING : (v) => v * v);
    const spot = hold ? { ...corner(y1), z: 120 } : { x: x + pick(L, 330, 290), y: y1 + 40, z: 200 };
    const start = { x: x + 900, y: y1 - 330, z: 420 };
    const end = { ...corner(y2), z: 120 };
    const p1 = { x: mix(start.x, spot.x, a), y: mix(start.y, spot.y, a), z: mix(start.z, spot.z, a) };
    const coin = { x: mix(p1.x, end.x, b) + (hold ? 60 : 30) * Math.sin(Math.PI * b), y: mix(p1.y, end.y, b), z: mix(p1.z, end.z, b) + 100 * Math.sin(Math.PI * b) };
    const hitA = hold ? decay(t, PASS, 12) : 0;
    const hitB = decay(t, LAND, 14);
    const s = pick(L, 1.55, 2.55);
    // The line starts at the lower edge of the first station: that one fades, and nothing may show through its logo.
    const top = y1 + (NODE.h * s) / 2 - 4;
    return (
      <Camera lens={{ zoom: track(t, 0.94, [[-6, 1, 24], [LAND - 10, 1.07, 30, SETTLE]]) + 0.0006 * t, yaw: track(t, 20, [[-6, 6, 40, SETTLE], [LAND - 14, -8, 50, SETTLE]]), pitch: track(t, 8, [[-6, 2, 40, SETTLE]]), roll: -1 }}>
        <Stage tint={tint} glow={1 + 0.4 * hitB}>
          <Plane3D x={x} y={(top + y2) / 2} z={-40} w={6} h={y2 - top}>
            <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, rgba(255,255,255,0.12), ${tint.b})`, clipPath: `inset(0 0 ${100 - 100 * go(t, 2, 26, SETTLE)}% 0)` }} />
          </Plane3D>
          {at.map((name, i) => (
            <Plane3D key={name} x={x} y={(i ? y2 : y1) + 14 * (i ? hitB : hitA)} z={-50 * (i ? hitB : hitA)} ry={-12} rx={8 - 6 * (i ? hitB : hitA)} scale={s * (0.7 + 0.3 * pop(t, -4 + i * 5, 18))} opacity={clamp01((t + 5 - i * 5) / 4) * (i === 0 && !hold ? mix(1, 0.5, go(t, PASS + 2, 14)) : 1)} w={NODE.w} h={NODE.h} crisp={3} radius={24} track={name} card>
              <Node tint={tint} lit={i ? go(t, LAND, 8) : hold ? go(t, PASS, 8) * (1 - 0.6 * b) : 0}>
                {STATION[name]}
              </Node>
            </Plane3D>
          ))}
          {t >= PASS - 15 && t <= LAND + 9 ? <Coin pose={{ ...coin, ry: 40 + 9 * (t - PASS), rx: 12, scale: pick(L, 0.4, 0.5) * (1 - 0.6 * go(t, LAND, 9)) }} text={text} opacity={1 - go(t, LAND + 4, 5)} glow={0.5} tint={tint} over={1500} shine={(t - PASS) / 20} /> : null}
          <Impact at={LAND} {...corner(y2)} z={120} size={300} flat={0} tint={tint} over={-300} />
          <Headline lines={lines} sub={sub} size={size} tint={tint} />
        </Stage>
      </Camera>
    );
  },
  cues: [
    { at: Math.round(beat(pass)) - 15, to: Math.round(beat(pass)) + 2, sound: "whoosh", event: at[0] === "quickshop" ? "coin flies past quickshop" : "coin reaches the Stripe account", pan: "coin" },
    ...(at[0] === "quickshop" ? [] : [{ at: Math.round(beat(pass)), sound: "thud", event: "coin rests in the Stripe account", gain: -5 } as Cue]),
    { at: Math.round(beat(land)) - 14, to: Math.round(beat(land)), sound: "whoosh", event: `coin falls to ${at[1]}`, pan: "coin", gain: -1 },
    { at: Math.round(beat(land)), sound: "impact", event: `coin lands: ${at[1]}`, gain: -7, duck: 2 },
    { at: Math.round(beat(land)), sound: "chime", event: "money arrived", gain: -3 },
  ],
});

// ---------- What quickshop takes ----------

// The platform fee of every plan. Each comes on its beat and stays, so all of them can be read together.
export const feeShot = ({ stops, sub, subAt }: { stops: readonly (readonly [at: number, value: number, plan: string])[]; sub: string; subAt: number }): Built => ({
  View: ({ tint = PURPLE }) => {
    const t = useCurrentFrame();
    const L = useLayout();
    const now = Math.max(0, stops.filter(([at]) => t >= hit(at)).length - 1);
    const kick = stops.reduce((v, [at], i) => v + (i ? decay(t, Math.round(beat(at)), 10) : 0), 0);
    const row = pick(L, 210, 262);
    const lens = {
      y: track(t, -90, stops.map(([at], i) => [hit(at) - 3, (i - 1) * 46, 22, SETTLE] as const)),
      zoom: track(t, 0.86, [[-6, 1.02, 26], [hit(stops[stops.length - 1][0]), 0.96, 30, SETTLE]]) + 0.0022 * t + 0.014 * kick,
      yaw: track(t, -18, stops.map(([at], i) => [hit(at) - 4, i % 2 ? -5 : 6, 30, SETTLE] as const)) - 0.36 * t,
      pitch: track(t, 8, [[-6, -2, 50, SETTLE]]) + 0.05 * t,
    };
    return (
      <Camera lens={lens}>
        <Stage tint={tint} glow={1 + 0.3 * kick}>
          {stops.map(([at, value, plan], i) => {
            const from = i ? hit(at) - 4 : -9;
            const p = go(t, from, 14, SETTLE);
            if (p <= 0) return null;
            const past = i < now ? go(t, hit(stops[i + 1][0]), 12) : 0;
            const last = i === stops.length - 1;
            return (
              <Plane3D key={plan} x={pick(L, 0, -35) + (i % 2 ? 1 : -1) * 300 * (1 - p)} y={pick(L, 40, 10) + (i - 1) * row} z={-1100 * (1 - p) + 50 * decay(t, hit(at) + 2, 10) - 40 * past} ry={(i % 2 ? 24 : -24) * (1 - p)} w={880} h={200} opacity={clamp01(p * 2) * (1 - 0.3 * past)} track={`fee${i}`}>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "baseline", justifyContent: "space-between", fontFamily: sans, lineHeight: 1, whiteSpace: "nowrap", color: last ? `color-mix(in srgb, ${tint.b} 45%, #fff)` : "#fff" }}>
                  <span style={{ fontWeight: 750, fontSize: 208, letterSpacing: "-0.055em" }}>{value}%</span>
                  <span style={{ fontWeight: 650, fontSize: 76, letterSpacing: "-0.04em", color: `color-mix(in srgb, ${tint.b} 55%, #fff)` }}>on {plan}</span>
                </div>
              </Plane3D>
            );
          })}
          <Headline lines={[[["Platform", 1], ["fee.", 3, "accent"]]]} size={pick(L, 118, 132)} y={pick(L, 110, undefined)} tint={tint} />
          <div style={{ position: "absolute", left: L.left, width: L.w, top: pick(L, 920, 1400), textAlign: "center", zIndex: 8000 }}>
            <KineticText align="center" size={pick(L, 42, 44)} lines={[sub.split(" ").map((w, i): Word => [w, hit(subAt) + i])]} style={{ fontWeight: 500, letterSpacing: "-0.02em", color: "rgba(255,255,255,0.82)" }} />
          </div>
        </Stage>
      </Camera>
    );
  },
  cues: stops.flatMap(([at, v, plan], i): Cue[] => [
    ...(i ? [{ at: hit(at) - 4, to: hit(at) + 6, sound: "whoosh", event: `${v}% flies in`, pan: `fee${i}`, gain: -3 } as Cue] : []),
    { at: Math.round(beat(at)), sound: "thud", event: `${v}% on ${plan}`, gain: -3 },
  ]),
});
