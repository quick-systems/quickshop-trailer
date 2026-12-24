import { AbsoluteFill, useCurrentFrame } from "remotion";
import Image from "../shims/next-image";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faCube, faUsers } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { ItemSlot, panelClass } from "@/components/dash/ui";
import { asset } from "../core/asset";
import { pick, useLayout, type Layout } from "../core/layout";
import { enter, leave, mix, ramp } from "../core/motion";
import { Copy, copyBox, pictureBox, type Lines } from "../core/ui";
import { Viewport } from "../core/viewport";
import type { Cues, Previews, Scene } from "../scene";

const LINES: Lines = ["One plugin.", "Your whole network."];
const SUB: Lines = ["Spigot, Paper, Folia and Velocity."];

export const previews: Previews = {
  main: { dur: 244, lines: LINES, sub: SUB },
  short: { dur: 321, hook: true, tint: { a: "#0b4f5c", b: "#22d3ee" }, lines: ["Running more", "than one server?"] },
};

// ---------- The dashboard frame, shared with the Dashboard scene ----------

export type Rect = { x: number; y: number; w: number; h: number };
export const dashFrame = (L: Layout): Rect & { scale: number } => {
  const b = pictureBox(L, 2);
  return { x: b.x, y: b.y, w: b.w, h: b.h, scale: pick(L, 2.4, 2.7) };
};

export const PanelBox: React.FC<Rect & { scale: number; opacity?: number; className?: string }> = ({ x, y, w, h, scale, opacity = 1, className = panelClass }) => (
  <AbsoluteFill style={{ left: x, top: y, width: w, height: h, opacity }}>
    <Viewport width={w / scale} height={h / scale} scale={scale} style={{ overflow: "visible" }}>
      <div className={className} style={{ width: w / scale, height: h / scale }} />
    </Viewport>
  </AbsoluteFill>
);

// ---------- The diagram ----------

const SERVERS = ["Lobby", "Survival", "SkyBlock"];
// Commands of the site's demo catalog.
const ORDERS = [
  { server: 0, item: "mvp-rank", command: "lp user Steve parent add mvp" },
  { server: 1, item: "epic-key", command: "crate key give Alex epic 1" },
  { server: 2, item: "vote-key", command: "crate key give Notch vote 5" },
  { server: 0, item: "vip-rank", command: "lp user Jeb_ parent add vip" },
  { server: 1, item: "epic-key", command: "crate key give Steve epic 1" },
];
const TRAVEL = 20;

// `main` hands its store box over to the dashboard; the stand-alone part just leaves.
const timing = (dur: number, hook: boolean) => {
  const end = hook ? dur - 9 : dur - 26;
  const cycle = hook ? 64 : Math.floor((end - 32) / 3);
  const first = hook ? -30 : 30;
  const count = hook ? Math.min(ORDERS.length, Math.floor((end - first) / cycle)) : 3;
  return { end, cycle, first, count };
};

const arrivals = (dur: number, hook: boolean) => {
  const { cycle, first, count } = timing(dur, hook);
  return Array.from({ length: count }, (_, i) => first + i * cycle + TRAVEL).filter((f) => f >= 0);
};
export const cues: Cues = {
  main: [...arrivals(previews.main.dur, false).map((f) => [f, "pop", 0.7] as const), [timing(previews.main.dur, false).end + 12, "whoosh", 0.7]],
  short: arrivals(previews.short.dur, true).map((f) => [f, "pop", 0.7] as const),
};

// Sizes in the site's own pixels, before the scale.
const diagram = (L: Layout) => {
  const box = pick<Rect>(L, { x: 950, y: 70, w: 860, h: 940 }, pictureBox(L, 2, 1));
  const s = pick(L, 2.5, 2.8);
  const w = box.w / s;
  const h = box.h / s;
  const store = { x: 0, y: 0, w: 184, h: 62 };
  const net = { x: 0, y: store.h + 20, w, h: h - store.h - 20 };
  const pad = 9;
  const gap = 7;
  const proxyH = 35;
  // The gutter left of the rows is as wide as the order tile, so it passes the servers without covering them.
  const tile = pick(L, 48, 46);
  const rail = pick(L, 23, 17);
  const rowX = rail + tile / 2 + 1;
  const right = pick(L, 9, 6);
  const rowH = (net.h - pad * 2 - proxyH - gap * 3) / 3;
  const rows = SERVERS.map((_, i) => ({ x: rowX, y: net.y + pad + i * (rowH + gap), w: w - rowX - right, h: rowH }));
  const proxy = { x: rowX, y: net.y + net.h - pad - proxyH, w: w - rowX - right, h: proxyH };
  return { box, s, w, h, store, net, rail, tile, rows, proxy };
};

const R = 10;
const wire = (rail: number, top: number, row: Rect) => {
  const y = row.y + row.h / 2;
  return `M${rail} ${top} L${rail} ${y - R} Q${rail} ${y} ${rail + R} ${y} L${row.x} ${y}`;
};
// Where the order tile is on the rail: from just under the store to the height of its server.
const onRail = (rail: number, top: number, row: Rect, tile: number, p: number) => {
  const y = row.y + row.h / 2;
  return Math.max(top + tile / 2 + 2, Math.min(y, top + p * (y - top + row.x - rail)));
};

export const Network: Scene = ({ dur, tint, lines = LINES, sub, hook = false }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const g = diagram(L);
  const { box, s, store, net, rail, tile, rows, proxy } = g;
  const c = { ...copyBox(L), size: pick(L, 84, 92) };

  const { end, cycle, first, count } = timing(dur, hook);
  const n = Math.floor((t - first) / cycle);
  const order = n >= 0 && n < count ? ORDERS[n] : null;
  const k = t - first - n * cycle;
  const sent = order ? ramp(k, 0, TRAVEL) : 0;
  const calm = order ? leave(k, cycle - 14, 9) : 1;
  const lit = order ? enter(k, TRAVEL - 1, 10) * (1 - calm) : 0;

  const show = (at: number) => (hook ? 1 : enter(t, at, 16));
  const wiresOut = leave(t, end, 6);
  const out = (i: number) => leave(t, hook ? end : end + 2 + i * 2, 7);
  const wiresIn = show(18) * (1 - wiresOut);
  const storeIn = show(8);
  const textOut = leave(t, hook ? end : end + 6, 6);

  const frame = dashFrame(L);
  const grow = hook ? 0 : ramp(t, end + 12, dur - 1);
  const from = { x: box.x + store.x * s, y: box.y + store.y * s, w: store.w * s, h: store.h * s };
  const shell = { x: mix(from.x, frame.x, grow), y: mix(from.y, frame.y, grow), w: mix(from.w, frame.w, grow), h: mix(from.h, frame.h, grow), scale: frame.scale };

  const at = (r: Rect): React.CSSProperties => ({ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h });
  const rise = (p: number, q: number): React.CSSProperties => ({ opacity: p * (1 - q), translate: `0 ${(1 - p) * 12 - q * 8}px` });
  const spot = order ? onRail(rail, store.h, rows[order.server], tile, sent) : null;

  return (
    <AbsoluteFill>
      <style>{".net-tile img{scale:1.4}"}</style>
      {hook ? (
        <>
          <Copy {...c} lines={lines} tint={tint} at={-1} out={Math.round(dur * 0.32)} />
          {t >= Math.round(dur * 0.32) + 8 ? <Copy {...c} lines={LINES} sub={SUB} tint={tint} at={Math.round(dur * 0.32) + 8} out={end} /> : null}
        </>
      ) : (
        <Copy {...c} lines={lines} sub={sub} tint={tint} at={0} out={end} />
      )}

      <AbsoluteFill style={{ opacity: storeIn * (hook ? 1 - textOut : 1), translate: `0 ${(1 - storeIn) * 30}px` }}>
        {grow < 1 ? <PanelBox {...shell} opacity={1 - grow} className="qs-plug-node qs-plug-shop rounded-2xl" /> : null}
        {grow > 0 ? <PanelBox {...shell} opacity={grow} /> : null}
      </AbsoluteFill>

      <AbsoluteFill style={{ left: box.x, top: box.y, width: box.w, height: box.h }}>
        <Viewport width={g.w} height={g.h} scale={s} style={{ overflow: "visible" }}>
          <div className="flex items-center gap-3 px-4 py-3" style={{ ...at(store), ...rise(storeIn, textOut) }}>
            <Image src="/logo.png" width={42} height={42} alt="" />
            <div>
              <p className="font-semibold text-white" style={{ fontSize: 17, lineHeight: 1.25 }}>quickshop</p>
              <p className="font-medium text-white/60" style={{ fontSize: 14.5, lineHeight: 1.25 }}>Paid orders</p>
            </div>
          </div>

          <div className="qs-plug-net rounded-[22px]" style={{ ...at(net), ...rise(show(12), out(2)) }} />

          <svg width={g.w} height={g.h} viewBox={`0 0 ${g.w} ${g.h}`} fill="none" style={{ position: "absolute", left: 0, top: 0, opacity: wiresIn }}>
            {rows.map((row, i) => (
              <path key={i} d={wire(rail, store.h, row)} className="qs-plug-wire" style={{ strokeWidth: 1.5, vectorEffect: "none", stroke: "#34343c" }} />
            ))}
            {order ? (
              <path d={wire(rail, store.h, rows[order.server])} pathLength={1} className="qs-plug-wire qs-plug-wire-on" style={{ strokeWidth: 2, vectorEffect: "none", stroke: "#a855f7", strokeDasharray: "1 1", strokeDashoffset: 1 - sent, opacity: 1 - calm }} />
            ) : null}
          </svg>

          {rows.map((row, i) => {
            const on = order?.server === i ? lit : 0;
            return (
              <div key={SERVERS[i]} className="qs-plug-node rounded-xl" style={{ ...at(row), ...rise(show(14 + i * 4), out(i)) }}>
                <div className="qs-plug-node qs-plug-active rounded-xl" style={{ position: "absolute", inset: 0, opacity: on }} />
                <div className="flex items-center justify-between" style={{ position: "absolute", left: 11, right: 11, top: row.h / 2 - 12, height: 24, translate: `0 ${-pick(L, 11.5, 10.5) * on}px` }}>
                  <p className="flex items-center gap-2 font-semibold text-white" style={{ fontSize: 17 }}>
                    <FontAwesomeIcon icon={faCube} className="text-white/35" style={{ fontSize: 13 }} aria-hidden="true" />
                    {SERVERS[i]}
                  </p>
                  <p className="inline-flex items-center gap-1.5 rounded-md bg-emerald-400/10 px-1.5 py-0.5 font-mono font-semibold text-emerald-300" style={{ fontSize: 14.3 }}>
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
                    <span>quickshop.jar</span>
                  </p>
                </div>
                {order && on > 0 ? (
                  <p className="qs-plug-run font-mono text-emerald-300" style={{ position: "absolute", left: 11, top: row.h / 2 + 3, fontSize: 14.3, lineHeight: "20px", letterSpacing: "-0.03em", whiteSpace: "nowrap", opacity: on, translate: `0 ${(1 - on) * 6}px` }}>
                    <span className="text-white/30">&gt; </span>
                    {order.command}
                  </p>
                ) : null}
              </div>
            );
          })}

          <div className="flex items-center rounded-xl border border-dashed border-white/10 px-3" style={{ ...at(proxy), ...rise(show(28), out(2)) }}>
            <p className="flex items-center gap-x-2 font-semibold text-white/80" style={{ fontSize: 15 }}>
              <FontAwesomeIcon icon={faUsers} className="text-white/35" style={{ fontSize: 13 }} aria-hidden="true" />
              Proxy
              <span className="font-medium text-white/50">Velocity</span>
            </p>
          </div>

          {order && spot !== null && k < TRAVEL ? (
            <div className="net-tile" style={{ position: "absolute", left: rail - 22, top: spot - 22, scale: String(tile / 44), opacity: ramp(k, 0, 4) * (1 - ramp(k, TRAVEL - 6, TRAVEL - 1)) * (1 - wiresOut) }}>
              <ItemSlot src={asset(`/demo/items/${order.item}.png`)} />
            </div>
          ) : null}
        </Viewport>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
