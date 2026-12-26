import { createContext, useContext, useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Freeze, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import type { Cue } from "../Sound";

// Film motion blur, 180 degree shutter: a frame is the mean of many moments between f and f + 0.5.
// scripts/render.mjs first runs a film with `take.probe` to measure how far things move while the shutter is open,
// then renders as many moments per frame as that takes (`take.times`) and averages them. Studio shows one moment per frame.
export const SHUTTER = 0.5;
export type Take = { times?: number[]; probe?: boolean };

const Probing = createContext(false);
// How many moments the frame on screen is made of (none outside of a render), and how much of the shutter each one covers.
const Moment = createContext({ count: 0, slot: SHUTTER });
export const useMoment = () => ({ ...useContext(Moment), probe: useContext(Probing) });
export const Shutter: React.FC<{ take?: Take; cues: readonly Cue[]; children: React.ReactNode }> = ({ take, cues, children }) => {
  const f = useCurrentFrame();
  if (take?.probe) return <Probe cues={cues}>{children}</Probe>;
  if (!take?.times) return <>{children}</>;
  const { times } = take;
  const own = (i: number) => times[i] !== undefined && Math.floor(times[i]) === Math.floor(times[f]);
  let [a, b] = [f, f];
  while (own(a - 1)) a--;
  while (own(b + 1)) b++;
  const count = b - a + 1;
  return (
    <Moment.Provider value={{ count, slot: count > 1 ? times[a + 1] - times[a] : SHUTTER }}>
      <Freeze frame={times[f]}>{children}</Freeze>
    </Moment.Provider>
  );
};

type Box = { l: number; t: number; r: number; b: number };
const boxOf = (e: Element): Box => ((r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom }))(e.getBoundingClientRect());
const meet = (a: Box, b: Box): Box => ({ l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) });
const wide = (b: Box, by = 0) => b.r - b.l > by && b.b - b.t > by;
const seen = (e: Element, root: Element) => {
  let o = 1;
  for (let n: Element | null = e; n && n !== root; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
  return o;
};

const inner = (e: Element) => Array.from(e.children).filter((c) => c.tagName !== "STYLE" && !c.hasAttribute("data-loose"));
const sign = (e: Element) => [e.tagName, e.getAttribute("class"), e.hasAttribute("data-word") ? e.textContent : ""].join("|");
// Pairs what is there both when the shutter opens and when it closes. False when something came or went in between.
const pairUp = (a: Element, b: Element, out: (readonly [Element, Element])[]): boolean => {
  const [from, to] = [inner(a), inner(b)];
  if (!from.length || !to.length) {
    out.push([a, b]);
    return from.length === to.length;
  }
  if (from.length === to.length) return from.map((e, i) => pairUp(e, to[i], out)).every(Boolean);
  let next = 0;
  for (const e of from) {
    const k = to.findIndex((o, i) => i >= next && sign(o) === sign(e));
    if (k < 0) continue;
    next = k + 1;
    pairUp(e, to[k], out);
  }
  return false;
};

const Probe: React.FC<{ cues: readonly Cue[]; children: React.ReactNode }> = ({ cues, children }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const open = useRef<HTMLDivElement>(null);
  const shut = useRef<HTMLDivElement>(null);
  const { delayRender, continueRender } = useDelayRender();
  useLayoutEffect(() => {
    const handle = delayRender("measuring motion");
    const frame: Box = { l: 0, t: 0, r: width, b: height };
    // Both moments stand on one page, so the styles of each are kept to its own half. Otherwise the later ones would win in both and nothing moved by them would count.
    const part = () => {
      for (const [root, name] of [[open.current, "open"], [shut.current, "shut"]] as const)
        for (const e of root?.querySelectorAll("style") ?? []) {
          const css = e.textContent ?? "";
          if (css && !css.startsWith("@scope") && !/@(font-face|keyframes|import)/.test(css)) e.textContent = `@scope ([data-moment="${name}"]){${css}}`;
        }
    };
    part();
    const measure = () => {
      part();
      const a = open.current;
      const b = shut.current;
      if (a && b) {
        const rest: (readonly [Element, Element])[] = [];
        const same = pairUp(a, b, rest);
        let move = same ? 0 : -1;
        for (const [e, twin] of rest) {
          const p = boxOf(e);
          const q = boxOf(twin);
          if (!wide(meet(p, frame)) || !wide(meet(q, frame))) continue;
          const d = Math.max(Math.hypot(p.l - q.l, p.t - q.t), Math.hypot(p.r - q.r, p.b - q.b), Math.hypot(p.l - q.l, p.b - q.b), Math.hypot(p.r - q.r, p.t - q.t));
          if (d <= Math.max(0.2, Math.abs(move)) || seen(e, a) <= 0.03) continue;
          if (d > Math.abs(move)) move = move < 0 ? -d : d;
        }
        console.log(`@probe${JSON.stringify({ f, move: +move.toFixed(2), cues: f === 0 ? cues : undefined })}`);
      }
      continueRender(handle);
    };
    // Marks on the store's page are read after its first layout.
    // A picture has no size before it is loaded, so its motion would not count. One that never loads does not hold the film up.
    let turns = 0;
    const wait = () => (++turns <= 3 || (turns < 240 && Array.from(document.images).some((i) => !i.complete || !i.naturalWidth)) ? requestAnimationFrame(wait) : measure());
    requestAnimationFrame(wait);
  }, [f, cues, width, height, delayRender, continueRender]);
  return (
    <Probing.Provider value>
      <AbsoluteFill ref={open} data-moment="open">
        <Freeze frame={f}>{children}</Freeze>
      </AbsoluteFill>
      <AbsoluteFill ref={shut} data-moment="shut">
        <Freeze frame={f + SHUTTER}>{children}</Freeze>
      </AbsoluteFill>
    </Probing.Provider>
  );
};
