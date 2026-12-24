import { Img, staticFile, useCurrentFrame } from "remotion";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faCube } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { pick, useLayout } from "../core/layout";
import { Chip, PURPLE } from "../core/ui";
import { Viewport } from "../core/viewport";
import { Camera, see, useCamera } from "../kit/camera";
import { clamp01, come, decay, go, mix, pop, SETTLE, SWING, track } from "../kit/ease";
import { Plane3D } from "../kit/plane";
import { Headline, type Shot, type ShotProps } from "../kit/reel";
import { Flyer, Stage } from "../kit/stage";
import type { Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import type { Cue } from "../Sound";

const SERVERS = ["Lobby", "Survival", "SkyBlock"];
export type Order = { at: number; server: 0 | 1 | 2; art: string; command: string };
// `long`: a second line that only fits a tall frame in smaller type.
type Plan = { orders: readonly Order[]; lines: readonly (readonly Word[])[]; sub?: readonly Word[]; long?: boolean };

const FLIGHT = 12;
// Layout sizes of a server's card and of the plugin, drawn at twice that size.
const X2 = 2;
const CARDS = { wide: { w: 272, h: 202, slot: 64, name: 30, jar: 16, text: 20.4 }, tall: { w: 408, h: 131, slot: 50, name: 29, jar: 15.5, text: 21 } };
// A store on more than one server needs the Pro plan, so the plugin carries its badge.
const HUB = { w: 262, h: 54 };
const PAD = 16;
type Size = (typeof CARDS)["wide"];
type P2 = { x: number; y: number };

// A server in the site's own node style: its name, the plugin on it, and its console with the command it just ran.
const Server: React.FC<{ name: string; size: Size; order?: Order; lit: number; since: number; stacked: boolean }> = ({ name, size, order, lit, since, stacked }) => {
  const t = useCurrentFrame();
  const { w, h, slot } = size;
  const field = { top: PAD + slot + 12, h: h - slot - 12 - 2 * PAD };
  const jar = (
    <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-emerald-300" style={{ fontSize: size.jar, lineHeight: 1.2 }}>
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
      quickshop.jar
    </span>
  );
  return (
    <Viewport width={w} height={h} style={{ overflow: "visible" }}>
      <div className="rounded-2xl" style={{ position: "absolute", width: w, height: h, background: "#100d18" }} />
      <div className="qs-plug-node rounded-2xl" style={{ position: "absolute", width: w, height: h }} />
      <div className="qs-plug-node qs-plug-active rounded-2xl" style={{ position: "absolute", width: w, height: h, opacity: lit }} />
      <div style={{ position: "absolute", left: PAD, top: PAD, right: PAD, height: slot, display: "flex", alignItems: "center", gap: 13 }}>
        <span style={{ position: "relative", width: slot, height: slot, flexShrink: 0, borderRadius: 12, background: "rgba(255,255,255,0.06)", boxShadow: `inset 0 0 0 1px rgba(255,255,255,${0.12 + 0.3 * lit})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {order ? <Img src={staticFile(`site/items/${order.art}.png`)} style={{ position: "absolute", width: slot * 1.62, maxWidth: "none", left: -slot * 0.31, top: slot * 0.5 - slot * 0.506, transform: `scale(${1 + 0.25 * decay(t, since, 9)})` }} /> : <FontAwesomeIcon icon={faCube} className="text-white/35" style={{ fontSize: slot * 0.44 }} />}
        </span>
        <span style={{ flex: 1 }}>
          <span className="block font-semibold text-white" style={{ fontSize: size.name, lineHeight: 1.12, letterSpacing: "-0.025em" }}>{name}</span>
          {stacked ? null : jar}
        </span>
        {stacked ? <span className="rounded-lg bg-emerald-400/10 px-2.5 py-1">{jar}</span> : null}
      </div>
      <div className="font-mono" style={{ position: "absolute", left: PAD, right: PAD, top: field.top, height: field.h, borderRadius: 10, backgroundColor: "rgba(0,0,0,0.5)", boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.08)`, backgroundImage: `linear-gradient(rgba(52,211,153,${0.2 * decay(t, since, 20) * (order ? 1 : 0)}) 0 0)`, display: "flex", alignItems: "center", padding: stacked ? "0 11px" : "0 8px", fontSize: stacked && order ? Math.min(size.text, (w - 2 * PAD - 22) / (0.572 * (order.command.length + 2))) : size.text, lineHeight: 1.32, letterSpacing: "-0.03em" }}>
        <span className="text-white/35" style={{ whiteSpace: "pre", alignSelf: stacked || !order ? undefined : "flex-start", marginTop: stacked || !order ? 0 : (field.h - 2 * 1.32 * size.text) / 2 }}>&gt; </span>
        {order ? <span className="text-emerald-300" style={{ whiteSpace: stacked ? "nowrap" : "normal", opacity: clamp01((t - since + 1) / 2) }}>{order.command}</span> : <span style={{ width: size.text * 0.55, height: size.text * 1.05, background: `rgba(255,255,255,${0.35 + 0.2 * Math.sin(t * 0.35)})` }} />}
      </div>
    </Viewport>
  );
};

const Hub: React.FC = () => (
  <Viewport width={HUB.w} height={HUB.h}>
    <div className="qs-plug-node qs-plug-shop qs-plug-active flex items-center justify-center gap-3 rounded-2xl" style={{ position: "absolute", width: HUB.w, height: HUB.h }}>
      <FontAwesomeIcon icon={faCube} className="text-white/80" style={{ fontSize: 23 }} />
      <span className="font-mono font-semibold text-white" style={{ fontSize: 25, letterSpacing: "-0.02em" }}>quickshop.jar</span>
    </div>
  </Viewport>
);

// A wire as points in even steps, with its corners rounded.
const wireOf = (points: P2[], round: number): P2[] => {
  const out: P2[] = [points[0]];
  const line = (a: P2, b: P2) => {
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 8));
    for (let i = 1; i <= n; i++) out.push({ x: mix(a.x, b.x, i / n), y: mix(a.y, b.y, i / n) });
  };
  for (let i = 1; i < points.length; i++) {
    const [a, b, c] = [out[out.length - 1], points[i], points[i + 1]];
    if (!c) {
      line(a, b);
      break;
    }
    const cut = (p: P2) => ((d) => ({ x: b.x + ((p.x - b.x) * round) / d, y: b.y + ((p.y - b.y) * round) / d }))(Math.hypot(p.x - b.x, p.y - b.y));
    const [from, to] = [cut(a), cut(c)];
    line(a, from);
    for (let k = 1; k <= 6; k++) {
      const u = k / 6;
      out.push({ x: (1 - u) ** 2 * from.x + 2 * u * (1 - u) * b.x + u * u * to.x, y: (1 - u) ** 2 * from.y + 2 * u * (1 - u) * b.y + u * u * to.y });
    }
  }
  return out;
};
const along = (wire: P2[], p: number): P2 => {
  const k = clamp01(p) * (wire.length - 1);
  const [a, b] = [wire[Math.floor(k)], wire[Math.min(wire.length - 1, Math.floor(k) + 1)]];
  return { x: mix(a.x, b.x, k % 1), y: mix(a.y, b.y, k % 1) };
};

const Wires: React.FC<{ wires: P2[][]; grow: number[]; pulse: number[]; lit: number[] }> = ({ wires, grow, pulse, lit }) => {
  const { m, W, H } = useCamera();
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, zIndex: 3000 }} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {wires.map((wire, i) => {
        const d = wire.map((p, k) => ((s) => `${k ? "L" : "M"}${s.x.toFixed(2)} ${s.y.toFixed(2)}`)(see(m, p.x, p.y, 0))).join("");
        return (
          <g key={i}>
            <path d={d} pathLength={1} stroke={`color-mix(in srgb, #d7b6ff ${40 * lit[i]}%, #6a558f)`} strokeWidth={6} strokeDasharray="1 1.5" strokeDashoffset={1 - grow[i]} />
            {pulse[i] > 0 && pulse[i] < 1 ? <path d={d} pathLength={1} stroke="#e6d2ff" strokeWidth={10} strokeDasharray={`${0.2 * Math.min(1, pulse[i] * 5)} 2`} strokeDashoffset={-Math.max(0, pulse[i] - 0.2)} /> : null}
          </g>
        );
      })}
    </svg>
  );
};

const makeView = ({ orders, lines, sub, long }: Plan): React.FC<ShotProps> =>
  function Network({ tint = PURPLE }) {
    const t = useCurrentFrame();
    const L = useLayout();
    const size = pick(L, CARDS.wide, CARDS.tall);
    const at = pick<P2[]>(L, [-1, 0, 1].map((k) => ({ x: k * 586, y: 252 })), [0, 1, 2].map((k) => ({ x: 34, y: -146 + k * 286 })));
    const hub = pick(L, { x: 0, y: -112 }, { x: -198, y: -378 });
    const slot = (i: number): P2 => ({ x: at[i].x + X2 * (PAD + size.slot / 2 - size.w / 2), y: at[i].y + X2 * (PAD + size.slot / 2 - size.h / 2) });
    const rail = -424;
    // Every wire leaves the lower edge of the plugin.
    const out = { x: pick(L, hub.x, rail), y: hub.y + HUB.h };
    const bus = hub.y + 106;
    const wires = at.map((p, i) => {
      const end = pick(L, { x: slot(i).x, y: p.y - size.h }, slot(i));
      return wireOf(pick(L, [out, { x: out.x, y: bus }, { x: end.x, y: bus }, end], [out, { x: rail, y: end.y }, end]), 34);
    });
    const land = (o: Order) => hit(o.at);
    const lens = {
      zoom: track(t, 0.97, [[-4, 1, 26]]) + pick(L, 0.0003, 0.0004) * t,
      yaw: track(t, pick(L, -6, 8), [[-4, pick(L, -1.5, 3), 40, SETTLE], [hit(2), pick(L, 2, -2.5), 70, SETTLE]]) + pick(L, 0.05, 0.09) * t,
      pitch: track(t, 7, [[-4, 1.5, 40, SETTLE]]),
    };
    return (
      <Camera lens={lens}>
        <Stage tint={tint}>
          <Wires
            wires={wires}
            grow={at.map((_, i) => go(t, i * 2, 12, SWING))}
            pulse={at.map((_, i) => orders.reduce((v, o) => (o.server === i && t >= land(o) - FLIGHT && t < land(o) ? (t - land(o) + FLIGHT) / FLIGHT : v), 0))}
            lit={at.map((_, i) => orders.reduce((v, o) => (o.server === i ? Math.max(v, decay(t, land(o), 30)) : v), 0))}
          />
          {SERVERS.map((name, i) => {
            const p = come(t, -4 + i * 2, 10);
            if (p <= 0) return null;
            const last = orders.filter((o) => o.server === i && t >= land(o)).pop();
            const since = last ? land(last) : -999;
            const bump = decay(t, since, 9);
            return (
              <Plane3D key={name} x={at[i].x} y={at[i].y + 70 * (1 - p)} z={-120 * (1 - p) + 34 * bump} scale={X2 * (1 + 0.012 * bump)} w={size.w} h={size.h} crisp={2} radius={16} shadow card track={`server${i}`} opacity={clamp01(p * 2.5)} fast={t < 8}>
                <Server name={name} size={size} order={last} lit={last ? mix(0.45, 1, 1 - go(t, since + 10, 20, SETTLE)) * come(t, since, 4) : 0} since={since} stacked={L.tall} />
              </Plane3D>
            );
          })}
          <Plane3D x={hub.x} y={hub.y} z={30} scale={X2 * mix(0.8, 1, pop(t, -6, 14)) * (1 + orders.reduce((v, o) => v + 0.05 * decay(t, land(o) - FLIGHT, 8), 0))} w={HUB.w} h={HUB.h} crisp={2} radius={16} shadow track="hub" card sweep={go(t, 2, 22, SETTLE)}>
            <Hub />
            <div style={{ position: "absolute", left: HUB.w + 12, top: (HUB.h - 38) / 2 }}>
              <Chip size={20} tone="pro">Pro</Chip>
            </div>
          </Plane3D>
          {orders.map((o, i) => {
            const from = land(o) - FLIGHT;
            if (t < from || t >= land(o)) return null;
            const p = go(t, from, FLIGHT, SETTLE);
            const end = slot(o.server);
            const q = clamp01((p - 0.8) / 0.2);
            const on = along(wires[o.server], pick(L, p / 0.8, p));
            return <Flyer key={i} track={`order${i}`} src={staticFile(`site/items/${o.art}.png`)} at={{ x: L.tall ? on.x : mix(on.x, end.x, q), y: L.tall ? on.y : mix(on.y, end.y, q), z: 70 }} size={pick(L, 84, 78)} glow={0.55} tint={tint} opacity={clamp01((t - from + 1) / 3)} over={900} />;
          })}
          <Headline lines={lines} sub={sub} size={pick(L, 112, long ? 92 : 104)} y={L.top} tint={tint} />
        </Stage>
      </Camera>
    );
  };

const SIDE = [-0.3, 0, 0.3];
const makeCues = ({ orders }: Plan): Cue[] => [
  { at: 1, sound: "thud", event: "one plugin, three servers", gain: -5, duck: 1.5 },
  { at: 1, to: 14, sound: "sweep", event: "wires reach the servers", gain: -4 },
  ...orders.flatMap((o, i): Cue[] => {
    const land = Math.round(beat(o.at));
    return [
      { at: land - FLIGHT, to: land + 1, sound: "whoosh", event: `order ${i + 1} travels to ${SERVERS[o.server]}`, pan: `order${i}`, gain: -4 },
      { at: land, sound: "pop", event: `${SERVERS[o.server]} gets its order`, gain: -2, pan: SIDE[o.server] },
      { at: land + 1, sound: "key", event: `runs "${o.command}"`, gain: 1, pan: SIDE[o.server] },
    ];
  }),
];

export const networkShot = (plan: Plan): Pick<Shot, "View" | "cues"> => ({ View: makeView(plan), cues: makeCues(plan) });
