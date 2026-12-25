import { random, useCurrentFrame } from "remotion";
import { pick, useLayout } from "../core/layout";
import { Viewport } from "../core/viewport";
import { ChatBox } from "../island/chat";
import { Camera } from "../kit/camera";
import { clamp01, decay, go, mix, SETTLE, track } from "../kit/ease";
import { onPlane, Plane3D } from "../kit/plane";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Impact, shake, Stage } from "../kit/stage";
import { KineticText, type Word } from "../kit/text";
import { beat } from "../kit/time";
import type { Cue } from "../Sound";

type Built = Pick<Shot, "View" | "cues">;
const ASKS: [who: string, says: string][] = [
  ["Alex", "I paid. where is my rank?"],
  ["Kai", "same, still no VIP"],
  ["Zuri", "hello? is anyone there?"],
  ["Herobrine", "5 vote keys, got 0"],
  ["Alex", "can an admin help please"],
  ["Kai", "bought it yesterday"],
  ["Zuri", "owner is offline again"],
  ["Herobrine", "/msg admin my rank???"],
  ["Alex", "still waiting"],
  ["Kai", "is the shop broken"],
  ["Zuri", "anyone??"],
  ["Herobrine", "where are my keys"],
];
const BOX = { w: 270, h: 42 };

const Line: React.FC<{ who: string; says: string }> = ({ who, says }) => (
  <ChatBox w={BOX.w} h={BOX.h} scale={1}>
    <p style={{ alignSelf: "stretch", margin: "auto 0", whiteSpace: "nowrap" }}>
      <span style={{ color: "#ffff55" }}>{who}:</span> <span style={{ color: "#fff" }}>{says}</span>
    </p>
  </ChatBox>
);

// Messages drop on a pile that grows towards the lens. `standing` of them are there on the first frame.
export const pileShot = ({ lines, standing, every, smash, word, size }: { lines?: readonly (readonly Word[])[]; standing: number; every: number; smash?: number; word?: string; size?: number }): Built => {
  const landing = (i: number) => (i < standing ? -99 : Math.round(beat((i - standing + 0.5) * every)));
  const SMASH = smash === undefined ? 1e6 : Math.round(beat(smash));
  const count = ASKS.filter((_, i) => landing(i) < Math.min(SMASH, 1e5)).length;
  const View: React.FC<ShotProps> = ({ tint, len }) => {
    const t = useCurrentFrame();
    const L = useLayout();
    const kick = ASKS.reduce((v, _, i) => v + (i < standing ? 0 : decay(t, landing(i), 7)), 0);
    const s = shake(t, SMASH, 26);
    const boom = go(t, SMASH, 26);
    const lens = {
      x: s.x,
      y: s.y + 6 * kick,
      zoom: track(t, 1.1, [[0, 1, Math.max(24, len), SETTLE], [SMASH, 1.12, 18]]) - 0.0004 * t,
      yaw: track(t, 13, [[0, -8, Math.max(50, len + 10), SETTLE]]),
      pitch: track(t, -5, [[0, 5, Math.max(50, len + 10), SETTLE]]),
      roll: track(t, 2.5, [[0, -1.5, Math.max(50, len + 10), SETTLE]]),
    };
    return (
      <Camera lens={lens}>
        <Stage tint={tint} glow={1 + 0.12 * kick + 1.2 * decay(t, SMASH, 26)}>
          {word && t >= SMASH - 1 ? (
            <Plane3D x={pick(L, 0, -35)} y={pick(L, 0, -60)} z={-200} w={1100} h={250} track="word">
              <KineticText align="center" mode="slam" size={250} lines={[[[word, SMASH, "accent"]]]} tint={tint} />
            </Plane3D>
          ) : null}
          {ASKS.map(([who, says], i) => {
            const at = landing(i);
            const from = at - 9;
            if (i >= count || t < from) return null;
            const p = i < standing ? 1 : go(t, from, 9, (x) => x * x * x);
            const r = (k: string) => random(`pile${k}${i}`) - 0.5;
            const rest = { x: pick(L, 380, -35) + r("x") * pick(L, 90, lines ? 90 : 50), y: pick(L, 330, 560) - i * pick(L, 66, lines ? 107 : 112), z: i * (lines ? 6 : 14) };
            // Blown apart, every message goes its own way past the lens.
            const out = { x: rest.x + (r("a") * 2600 || 900), y: rest.y + r("b") * 2600, z: rest.z + 500 + 900 * (r("c") + 0.5) };
            const scale = pick(L, 2.9, 2.75);
            return (
              <Plane3D key={i} x={mix(rest.x, out.x, boom)} y={mix(rest.y, out.y, boom) + 420 * (1 - p)} z={mix(rest.z, out.z, boom) + 620 * (1 - p)} rx={mix(40, 0, p) + 220 * r("d") * boom} ry={r("e") * 16 + 200 * r("f") * boom} rz={r("g") * 6 + 160 * r("h") * boom} scale={scale} opacity={clamp01(i < standing ? 1 : (t - from) / 4) * (1 - clamp01((t - SMASH - 9) / 9))} w={BOX.w} h={BOX.h} crisp={3} radius={11} shadow card={boom === 0 && p === 1} track={`line${i}`} fast over={i}>
                <Line who={who} says={says} />
              </Plane3D>
            );
          })}
          <Impact at={SMASH} x={pick(L, 380, -35)} y={pick(L, 40, 60)} z={500} size={460} flat={0} tint={tint} over={3000} />
          {lines ? <Headline lines={lines} size={size} out={smash === undefined ? undefined : SMASH - 7} tint={tint} /> : null}
        </Stage>
      </Camera>
    );
  };
  return {
    View,
    cues: [
      ...ASKS.flatMap(([who], i): Cue[] => (i < standing || i >= count ? [] : [{ at: landing(i), sound: "thud", event: `message from ${who} lands on the pile`, gain: -6 + (i % 2), pan: random(`pilex${i}`) - 0.5 }, { at: landing(i), sound: "pop", event: "chat message", gain: -7, pan: random(`pilex${i}`) - 0.5 }])),
      ...(smash === undefined ? [] : [{ at: Math.max(0, SMASH - 22), to: SMASH, sound: "riser", event: "tension before the pile breaks" }, { at: SMASH, sound: "impact", event: "pile is smashed away", gain: 0, duck: 3.5 }, { at: SMASH, to: SMASH + 18, sound: "whoosh", event: "messages fly past the lens", pan: "camera", gain: 2 }] as Cue[]),
    ],
  };
};

// The owner at the keyboard: a command by hand, a typo, back, and again.
const START = "/lp user Alex ";
const WRONG = "praent";
const REST = "parent add vip";
const KEYS = [
  ...[...WRONG].map((_, i) => START + WRONG.slice(0, i + 1)),
  ...Array<string>(3).fill(START + WRONG),
  ...[...WRONG].map((_, i) => START + WRONG.slice(0, WRONG.length - 1 - i)),
  ...[...REST].map((_, i) => START + REST.slice(0, i + 1)),
];
const INPUT = { w: 250, h: 104 };
export const byHandShot = ({ beats, lines, size }: { beats: number; lines: readonly (readonly Word[])[]; size?: number }): Built => {
  const end = Math.round(beat(beats)) - 14;
  const keyAt = (i: number) => Math.round((i / KEYS.length) * end);
  return {
    View: ({ tint }) => {
      const t = useCurrentFrame();
      const L = useLayout();
      const key = Math.max(0, Math.min(KEYS.length - 1, Math.floor((t / end) * KEYS.length)));
      const bad = KEYS[key].includes("praent");
      const pose = { x: pick(L, 380, -35), y: pick(L, 40, 130), ry: 20, rx: 10, rz: -1.5, scale: pick(L, 3.4, 3.3) };
      const spot = onPlane(pose, INPUT.w, INPUT.h, mix(120, 150, go(t, 0, end, SETTLE)), 78);
      const lens = { x: spot.x * 0.1, y: 0, zoom: track(t, 0.94, [[-6, 1, 24], [6, 1.04, end, SETTLE]]) + 0.0022 * t, yaw: track(t, -14, [[-6, 3, 44, SETTLE]]) + 0.5 * t, pitch: track(t, 8, [[-6, 0, 40, SETTLE]]) + 0.2 * t, roll: 1 };
      return (
        <Camera lens={lens}>
          <Stage tint={tint}>
            <Plane3D {...pose} w={INPUT.w} h={INPUT.h} crisp={4} radius={12} shadow card track="input">
              <Viewport width={INPUT.w}>
                <ChatBox w={INPUT.w} h={INPUT.h} scale={1}>
                  <p style={{ color: "#aaa" }}>Alex: where is my rank?</p>
                  <p style={{ color: "#fff", whiteSpace: "pre-wrap", marginTop: 8 }}>
                    {START}
                    <span style={{ color: bad ? "#ff5555" : "#fff" }}>{KEYS[key].slice(START.length)}</span>
                    <span style={{ opacity: Math.floor(t / 7) % 2 ? 0.2 : 1 }}>_</span>
                  </p>
                </ChatBox>
              </Viewport>
            </Plane3D>
            <Headline lines={lines} size={size} tint={tint} />
          </Stage>
        </Camera>
      );
    },
    cues: [0, 4, 9, 13, 18, 22, 26].map((i): Cue => ({ at: keyAt(i), sound: "key", event: i === 9 || i === 13 ? "deletes the typo" : "types by hand", gain: -4, pan: 0.2 * Math.sin(i) })),
  };
};
