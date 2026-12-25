import { useCurrentFrame } from "remotion";
import { pick, useLayout } from "../core/layout";
import { Viewport } from "../core/viewport";
import { Camera } from "../kit/camera";
import { decay, go, mix, SETTLE, track, type Stop } from "../kit/ease";
import { onPlane, Plane3D } from "../kit/plane";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Cursor3D, Stage } from "../kit/stage";
import type { Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import type { Cue } from "../Sound";

// One live panel in the room: it swings in, the camera circles it and may lean in on a part of it.
type Look = { at: number; x: number; y: number; zoom: number };
export type PanelPlan = {
  lines?: readonly (readonly Word[])[];
  sub?: readonly Word[];
  // Beat the headline leaves on, before the camera leans in.
  linesOut?: number;
  size?: number;
  w: number;
  h: number;
  // Scale of the panel in 16:9 and 9:16.
  scale: readonly [number, number];
  // Middle of the panel in the world, per format.
  place?: readonly [{ x: number; y: number }, { x: number; y: number }];
  // The side it leans to.
  lean?: number;
  // Beats the camera leans in on a point of the panel, given in the panel's own pixels.
  looks?: readonly Look[];
  // Beats something hits the panel on.
  hits?: readonly number[];
  clicks?: readonly { at: number; x: number; y: number }[];
  Panel: React.FC;
  Extra?: React.FC;
  className?: string;
  radius?: number;
  cues?: Cue[];
};

// The command field in a card of its own: only the presets, the command and what it runs as, so every row of it is whole.
const COMMAND_CSS = `
.film-panel .film-command ol+div,.film-panel .film-command li button,.film-panel .film-command li>div>span:first-child,.film-panel .film-command p+p,.film-panel .film-command>div>div:first-child>div:last-child>*:first-child{display:none!important}
.film-panel .film-command>div>div:first-child{align-items:center}
.film-panel .film-command ol{margin-top:16px}
`;

const makeView = (plan: PanelPlan): React.FC<ShotProps> => {
  const { lines, sub, linesOut, size, w, h, scale, place = [{ x: 400, y: 0 }, { x: -35, y: 170 }], lean = 1, looks = [], hits = [], clicks = [], Panel, Extra, className, radius = 18 } = plan;
  return function PanelShot({ tint, len }) {
    const t = useCurrentFrame();
    const L = useLayout();
    const kick = hits.reduce((v, k) => v + decay(t, Math.round(beat(k)), 10), 0);
    const s = pick(L, ...scale);
    const home = pick(L, ...place);
    const rest = { x: home.x, y: home.y, z: 0, ry: -15 * lean, rx: 7, rz: 0.8 * lean, scale: s };
    const pose = { ...rest, y: rest.y + 9 * kick, z: -45 * kick, rx: rest.rx - 4 * kick, ry: rest.ry + 0.05 * lean * t };
    const near = looks.reduce<Stop[]>((all, l) => [...all, [hit(l.at), 1, 20, SETTLE]], []);
    const p = track(t, 0, near);
    let look = { x: 0, y: 0, z: 0, zoom: 1 };
    for (const l of looks) {
      const at = onPlane(rest, w, h, l.x, l.y);
      const q = go(t, hit(l.at), 20, SETTLE);
      look = { x: mix(look.x, at.x, q), y: mix(look.y, at.y, q), z: mix(look.z, at.z, q), zoom: mix(look.zoom, l.zoom, q) };
    }
    const lens = {
      x: look.x,
      y: look.y,
      z: look.z,
      zoom: look.zoom * (track(t, 0.92, [[-6, 1, 26]]) + 0.0013 * t),
      yaw: lean * (track(t, 20, [[-6, 2, 36, SETTLE], [Math.max(30, len * 0.45), -9, 50, SETTLE]]) - 4 * p) - Math.sign(lean) * 0.17 * t,
      pitch: track(t, -6, [[-6, 2, 36, SETTLE]]) + 3 * p + 0.07 * t,
      roll: -2 * lean * p,
    };
    return (
      <Camera lens={lens}>
        <Stage tint={tint} glow={1 + 0.3 * kick}>
          <Plane3D {...pose} w={w} h={h} crisp={3} radius={radius} shadow card track="panel" sweep={go(t, 4, 30, SETTLE)} style={{ background: "#0b0b0e" }}>
            <Viewport width={w} height={h} className={`film-panel ${className ?? ""}`} style={{ borderRadius: radius }}>
              <style>{COMMAND_CSS}</style>
              <Panel />
            </Viewport>
          </Plane3D>
          {Extra ? <Extra /> : null}
          {clicks.length ? <Cursor3D from={Math.round(beat(clicks[0].at)) - 20} to={Math.round(beat(clicks[clicks.length - 1].at)) + 14} travel={13} clicks={clicks.map((c) => Math.round(beat(c.at)))} stops={[{ at: 0, ...onPlane(rest, w, h, w * 1.02, h * 1.1) }, ...clicks.map((c) => ({ at: Math.round(beat(c.at)) - 3, ...onPlane(rest, w, h, c.x, c.y) }))]} /> : null}
          {lines ? <Headline lines={lines} sub={sub} size={size} out={linesOut === undefined ? undefined : hit(linesOut) - 6} tint={tint} /> : null}
        </Stage>
      </Camera>
    );
  };
};

const makeCues = ({ looks = [], hits = [], clicks = [], cues = [] }: PanelPlan): Cue[] => [
  ...looks.map((l): Cue => ({ at: hit(l.at), to: hit(l.at) + 20, sound: "whoosh", event: "camera leans in", pan: "camera", gain: -2 })),
  ...hits.map((k): Cue => ({ at: Math.round(beat(k)), sound: "thud", event: "panel takes a hit", gain: -7 })),
  ...clicks.map((c): Cue => ({ at: Math.round(beat(c.at)), sound: "click", event: "press", pan: 0.1 })),
  ...cues,
];

export const panelShot = (plan: PanelPlan): Pick<Shot, "View" | "cues"> => ({ View: makeView(plan), cues: makeCues(plan) });
