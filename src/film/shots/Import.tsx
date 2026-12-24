import { useCurrentFrame } from "remotion";
import { pick, useLayout } from "../core/layout";
import { Camera } from "../kit/camera";
import { clamp01, decay, go, mix, pop, RELEASE, SETTLE, SWING, track } from "../kit/ease";
import { onPlane, Plane3D } from "../kit/plane";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Cursor3D, Flyer, Stage } from "../kit/stage";
import { beat, hit } from "../kit/time";
import { product } from "../parts/demo";
import { BAR, DONE, IDS, ImportBar, PackageCard, ResultPanel, ROW } from "../parts/Import";
import type { Cue } from "../Sound";

// The catalog comes in out of the depth, row by row, locks into a list, and lands with one press.
const LANDS = IDS.map((_, i) => hit(0.55 + i * 0.42));
const PRESS = Math.round(beat(4));
const CLOSE = PRESS + 5;
const FLIGHT = 15;

const View: React.FC<ShotProps> = ({ tint, len }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const S = pick(L, 1.84, 2.03);
  const centre = pick(L, { x: 400, y: 0 }, { x: -35, y: 114 });
  const pitch = ROW.h * S + 8;
  const top = centre.y - (IDS.length * pitch + BAR.h * S) / 2;
  const turn = { ry: pick(L, -13, -9), rx: 6 };
  const close = go(t, CLOSE, 9, RELEASE);
  const landed = LANDS.filter((at) => t >= at + FLIGHT - 3).length;
  const bar = { ...turn, x: centre.x, y: top + IDS.length * pitch + (BAR.h * S) / 2 + 4, z: 50, scale: S };
  const button = onPlane(bar, BAR.w, BAR.h, 250, 78);
  const done = pop(t, CLOSE + 7, 18);
  const lens = {
    zoom: track(t, 1.18, [[-6, 1, 40, SETTLE], [CLOSE, 1.05, 26, SWING]]) + 0.0009 * t,
    yaw: track(t, 24, [[-6, 4, 44, SETTLE], [CLOSE, -6, 40, SETTLE]]) - 0.04 * t,
    pitch: track(t, -7, [[-6, 2, 40, SETTLE]]),
    roll: track(t, 3, [[-6, 0, 36, SETTLE]]),
  };
  return (
    <Camera lens={lens}>
      <Stage tint={tint} glow={1 + 0.7 * decay(t, CLOSE + 8, 26)}>
        {IDS.map((id, i) => {
          const from = LANDS[i] - 3;
          if (t < from || close >= 1) return null;
          const p = go(t, from, FLIGHT + 3);
          const home = { x: centre.x, y: top + (i + 0.5) * pitch, z: 0 };
          // In 16:9 the headline stands on the left, so everything comes from the right.
          const side = i % 2 || !L.tall ? 1 : -1;
          const fall = close * (1 - i * 0.04);
          return (
            <Plane3D
              key={id}
              x={mix(home.x + side * 900, home.x, p)}
              y={mix(mix(home.y + 260, home.y, p), centre.y, fall)}
              z={mix(-2600, home.z, p) - 300 * fall}
              ry={mix(side * -70, turn.ry, p)}
              rx={mix(turn.rx, 80, fall)}
              rz={side * 12 * (1 - p)}
              scale={S * mix(1, 0.6, fall)}
              w={ROW.w}
              h={ROW.h}
              crisp={3}
              radius={14}
              shadow
              card
              fast={p < 1 || close > 0}
              track={`row${i}`}
              opacity={clamp01(p * 3) * (1 - close)}
              sweep={go(t, from + 10, 18, SETTLE)}
            >
              <PackageCard id={id} ticked={t >= from + FLIGHT} />
            </Plane3D>
          );
        })}
        {close < 1 ? (
          <Plane3D {...bar} y={bar.y + 420 * (1 - go(t, hit(2.6), 18))} scale={S * mix(1, 0.7, close)} opacity={go(t, hit(2.6), 6) * (1 - close)} w={BAR.w} h={BAR.h} crisp={3} radius={20} shadow card fast={t < hit(2.6) + 14 || close > 0} track="bar">
            <ImportBar t={t} count={Math.max(1, landed)} press={PRESS} />
          </Plane3D>
        ) : null}
        <Cursor3D from={PRESS - 18} to={PRESS + 9} clicks={[PRESS]} travel={13} stops={[{ at: 0, x: button.x + 260, y: button.y + 460, z: 140 }, { at: PRESS - 3, ...button, z: button.z + 20 }]} />
        {t >= CLOSE + 7 ? (
          <Plane3D x={centre.x} y={centre.y - pick(L, 130, 150) * done} z={40} ry={mix(50, pick(L, -14, -10), done)} rx={6} scale={pick(L, 1.86, 2.36) * (0.6 + 0.4 * done)} opacity={clamp01(done * 2)} w={DONE.w} h={DONE.h} crisp={3} radius={22} shadow card fast={t < CLOSE + 18} track="done" sweep={go(t, CLOSE + 12, 28, SETTLE)} style={{ background: "#110d18" }}>
            <ResultPanel t={t} at={CLOSE + 7} />
          </Plane3D>
        ) : null}
        {IDS.map((id, i) => {
          const out = pop(t, CLOSE + 9 + i * 1.5, 16);
          return out > 0 ? <Flyer key={id} track={`item${i}`} src={product(id as Parameters<typeof product>[0]).icon} at={{ x: centre.x + ((i % 3) - 1) * pick(L, 230, 285) * out, y: centre.y + mix(-60, i < 3 ? pick(L, 95, 170) : pick(L, 270, 390), out), z: mix(-160, 30, out) }} size={pick(L, 105, 130) * out} spin={-28 + 1.3 * (t - CLOSE - 9)} glow={0.4} tint={tint} /> : null;
        })}
        <Headline lines={[[["Switching?", 0]], [["Bring", hit(1.5)], ["it", hit(1.5) + 2], ["over.", hit(1.5) + 4, "accent"]]]} sub={[["From", hit(2.5)], ["Tebex", hit(2.5) + 2], ["or", hit(2.5) + 4], ["CraftingStore", hit(2.5) + 6]]} size={pick(L, 128, 122)} out={len + 9} tint={tint} />
      </Stage>
    </Camera>
  );
};

const cues: Cue[] = [
  { at: 2, sound: "thud", event: "\"Switching?\" lands", gain: -5 },
  ...IDS.flatMap((_, i): Cue[] => [
    { at: LANDS[i] - 3, to: LANDS[i] + 9, sound: "whoosh", event: `package ${i + 1} flies in`, pan: `row${i}`, gain: -5 },
    { at: LANDS[i] + FLIGHT - 3, sound: "tick", event: `package ${i + 1} is ticked`, gain: i * 0.4, pan: i % 2 ? 0.25 : -0.15 },
  ]),
  { at: hit(2.6) + 3, sound: "pop", event: "import bar comes up", gain: -4, pan: 0.1 },
  { at: PRESS, sound: "click", event: "Import 6 as hidden is pressed", gain: 1, pan: 0.15 },
  { at: CLOSE, to: CLOSE + 10, sound: "whoosh", event: "rows fold into one", pan: "row0", gain: 1 },
  { at: CLOSE + 8, sound: "chime", event: "6 products imported", gain: -1, duck: 2 },
  { at: CLOSE + 8, sound: "thud", event: "result stands", gain: -5 },
  ...IDS.map((_, i): Cue => ({ at: Math.round(CLOSE + 11 + i * 1.5), sound: "tick", event: "a product comes out", gain: -4 + i * 0.4, pan: ((i % 3) - 1) * 0.3 })),
];

// 7 beats.
export const IMPORT: Shot[] = [{ id: "import", at: 0, join: "left", View, cues }];
