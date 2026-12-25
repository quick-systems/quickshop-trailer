import { useCurrentFrame } from "remotion";
import { pick, useLayout } from "../core/layout";
import { MEADOW, type IslandSpec } from "../island/voxel";
import { useTrack } from "../kit/blur";
import { Camera } from "../kit/camera";
import { decay, go, pop, SETTLE, SWING, track } from "../kit/ease";
import { pulse, Shards, Streak, thump } from "../kit/energy";
import { between, Gem, lensOf, useSpot } from "../kit/gem";
import { Brand, Line } from "../kit/line";
import type { Shot, ShotProps } from "../kit/reel";
import { Island3D, Stage, type IslandPose } from "../kit/stage";
import { beat, hit } from "../kit/time";
import { SALE } from "../parts/demo";
import type { Cue } from "../Sound";

// The first three seconds: a player on a Minecraft server and the rank he will buy. The rank fills the frame when they end;
// the next shot starts with it at the same place.
const AWAY = 7;
// The rank comes round the player and hangs still from here on.
const IN = 16;

// `way` is the side the camera comes from. `brand` puts the name of the product over the headline, with what it is when it is a text.
type Plan = { rows: readonly string[]; size: readonly [wide: number, tall: number]; way?: 1 | -1; spec?: IslandSpec; brand?: boolean | string; low?: number };

const makeView = ({ rows, size, way = 1, spec = MEADOW, brand, low = 0 }: Plan): React.FC<ShotProps> => {
  return function Hook({ len, tint }) {
    const t = useCurrentFrame();
    const L = useLayout();
    const gone = go(t, len - AWAY, AWAY, (x) => x ** 1.35);
    const kick = pulse(t, 2, 2, 5);
    const lens = {
      zoom: track(t, 1.2, [[-4, 1.01, 18], [10, 1.07, 90, SETTLE]]) * (1 + 0.5 * gone) + 0.03 * kick,
      yaw: way * track(t, -34, [[-4, -9, 20], [12, 14, 90, SETTLE]]),
      pitch: track(t, 12, [[-4, 1, 22]]) + 1.6 * Math.sin(t * 0.05),
      roll: way * (track(t, 5, [[-4, 0, 20]]) - 0.6 * kick),
    };
    const hop = 20 * thump(t, IN, 12);
    const isle: IslandPose = { x: pick(L, 420, way > 0 ? -50 : -22), y: pick(L, 270, 560) + low + hop, z: 0, size: pick(L, 1.55, 1.9), yaw: way * (-46 + 26 * go(t, -4, 30) + 0.16 * t), pitch: 15 };
    return (
      <Camera lens={lens}>
        <Stage tint={tint} glow={1.05 + 0.6 * decay(t, 0, 30) + 0.35 * kick} rush={gone}>
          <Island3D at={isle} spec={spec} track="island" light={0.85} tag={{ name: SALE.player, size: pick(L, 44, 52) }} opacity={1 - go(t, len - 3, 3)} />
          <Rank isle={isle} way={way} gone={gone} label={go(t, IN - 5, 6) * (1 - go(t, len - AWAY - 2, 4))} />
          <Line rows={rows} size={pick(L, ...size)} at={-5} out={len - 8} tint={tint}>
            {brand ? <Brand says={typeof brand === "string" ? brand : undefined} /> : null}
          </Line>
        </Stage>
      </Camera>
    );
  };
};

// The rank on offer. It rounds the player once, then hangs next to him with its price.
const Rank: React.FC<{ isle: IslandPose; way: 1 | -1; gone: number; label: number }> = ({ isle, way, gone, label }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const spot = useSpot();
  const tracked = useTrack();
  const k = isle.size / 1.9;
  const side = { x: isle.x + (way > 0 ? 286 : -304) * k, y: isle.y - (way > 0 ? 540 : 590) * k + 14 * Math.sin(t * 0.09), z: 120 };
  const round = 1 - go(t, -6, IN + 6);
  const a = way * round * 4.6;
  const lead = { x: isle.x + way * Math.cos(a) * 286 * k * (1 + 0.5 * round), y: side.y + 260 * round, z: 120 * Math.cos(a) + Math.sin(a) * 700 };
  const home = spot(lead, 270 * k);
  const flick = go(t, hit(4), 14, SWING);
  const at = between(home, lensOf(L), gone);
  const land = pop(t, IN - 5, 14);
  return (
    <>
      <Streak a={home} b={lensOf(L)} p={gone} />
      <Gem at={at} spin={(26 * Math.sin(t * 0.07 - 0.6) + 260 * round * way + 360 * flick) * (1 - gone) - (gone > 0 ? 360 * (1 - gone) : 0)} glow={0.5 + 0.4 * pulse(t, 2, 2, 5)} z={lead.z < 0 && !gone ? 50 : 7000} />
      <Shards at={IN} {...side} count={16} power={34} size={20} seed="hook" />
      <div {...tracked("price", home.x, home.y, 1)} style={{ position: "absolute", left: Math.max(L.left + 178, Math.min(home.x, L.right - 175)), top: home.y + home.s * 0.52, zIndex: 7100, opacity: label, transform: `translateX(-50%) scale(${0.7 + 0.3 * land})`, padding: "6px 18px 8px", background: "rgba(0,0,0,0.66)", fontFamily: '"QS Pixelify Sans", monospace', fontSize: 46, lineHeight: 1.12, textAlign: "center", color: "#fff", whiteSpace: "nowrap" }}>
        <span style={{ color: "#55ffff" }}>MVP rank</span> <span style={{ color: "#55ff55" }}>${SALE.price}</span>
      </div>
    </>
  );
};

const cues: Cue[] = [
  { at: 0, sound: "impact", event: "headline stands", gain: -5, duck: 2 },
  { at: 0, to: IN, sound: "whoosh", event: "rank comes round the player", gain: -1, pan: "gem" },
  { at: IN, sound: "pop", event: "price opens", gain: -2, pan: 0.15 },
  { at: Math.round(beat(4)) - 4, to: Math.round(beat(4)) + 14, sound: "sweep", event: "rank turns in the light", gain: -2, pan: "gem" },
];
export const hookShot = (plan: Plan): Pick<Shot, "View" | "cues"> => ({
  View: makeView(plan),
  cues: (len) => [...cues, { at: len - 24, to: len, sound: "swell", event: "rank is drawn to the lens", gain: -3, pan: "gem" }, { at: len - AWAY, to: len + 8, sound: "whoosh", event: "rank fills the frame", pan: 0.1, gain: 2 }],
});
