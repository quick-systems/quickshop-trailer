import { createContext, useContext, useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Freeze, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import type { Cue } from "../Sound";

// Film motion blur, 180 degree shutter: a frame is the mean of many moments between f and f + 0.5.
// scripts/render.mjs first runs a film with `take.probe` to measure how far things move while the shutter is open,
// then renders as many moments per frame as that takes (`take.times`) and averages them. Studio shows one moment per frame.
export const SHUTTER = 0.5;
export type Take = { times?: number[]; probe?: boolean; read?: boolean };

const Probing = createContext(false);
const Reading = createContext(false);
// How many moments the frame on screen is made of (none outside of a render), and how much of the shutter each one covers.
const Moment = createContext({ count: 0, slot: SHUTTER });
export const useMoment = () => ({ ...useContext(Moment), probe: useContext(Probing), reading: useContext(Reading) });
export const Shutter: React.FC<{ take?: Take; cues: readonly Cue[]; children: React.ReactNode }> = ({ take, cues, children }) => {
  const f = useCurrentFrame();
  if (take?.probe) return <Probe cues={cues}>{children}</Probe>;
  if (take?.read) return <Words>{children}</Words>;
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

// scripts/read.mjs runs a film with `take.read`: every frame tells which words are on it, where, how large, and whether they are sharp and fully there.
// Words that a viewer has to read carry `data-read`; the name, the legal line and small print of the site do not.
export type Word = { kind: string; text: string; x: number; y: number; w: number; h: number; px: number; clear: number; cut: boolean };
const Words: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const root = useRef<HTMLDivElement>(null);
  const { delayRender, continueRender } = useDelayRender();
  useLayoutEffect(() => {
    const handle = delayRender("reading words");
    const look = () => {
      const words: Word[] = [];
      // Pages of the site cannot carry the mark themselves, so what is around them names the parts that count.
      for (const e of root.current?.querySelectorAll<HTMLElement>("[data-read-in]") ?? []) for (const part of e.querySelectorAll<HTMLElement>(e.dataset.readIn!)) part.dataset.read = "ui";
      for (const e of root.current?.querySelectorAll<HTMLElement>("[data-read]") ?? []) {
        // Only what is laid out counts, and the smallest letters of it.
        const [said, sizes] = [[] as string[], [] as number[]];
        const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          const on = n.parentElement!;
          if (!n.textContent?.trim() || !on.getClientRects().length) continue;
          said.push(n.textContent);
          sizes.push(parseFloat(getComputedStyle(on).fontSize) * Number((on as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom ?? 1));
        }
        const text = said.join(" ").replace(/\s+/g, " ").trim();
        if (!text) continue;
        const face = e.closest<HTMLElement>("[data-face]");
        // What is inside may be moved, blurred or clipped by itself.
        let [clear, cut] = [1, false];
        const inside = Array.from(e.querySelectorAll<HTMLElement>("[data-word]"));
        for (const n of [e, ...inside]) {
          const s = getComputedStyle(n);
          if (n !== e) clear = Math.min(clear, Number(s.opacity));
          if (s.filter.includes("blur")) clear = Math.min(clear, 0.5);
        }
        clear *= seen(e, face ?? root.current!);
        const boxes = (inside.length ? inside : [e]).map(boxOf);
        const box: Box = { l: Math.min(...boxes.map((b) => b.l)), t: Math.min(...boxes.map((b) => b.t)), r: Math.max(...boxes.map((b) => b.r)), b: Math.max(...boxes.map((b) => b.b)) };
        const px = Math.min(...sizes);
        if (!face) {
          words.push({ kind: e.dataset.read!, text, x: box.l, y: box.t, w: box.r - box.l, h: box.b - box.t, px, clear, cut: cut || box.l < 0 || box.t < 0 || box.r > width || box.b > height });
          continue;
        }
        if (!face.dataset.at) continue;
        const { light, corners } = JSON.parse(face.dataset.at) as { light: number; corners: number[][] };
        if (corners.some((c) => !c[2])) continue;
        const own = boxOf(face);
        if (box.l < own.l - 1 || box.r > own.r + 1 || box.t < own.t - 1 || box.b > own.b + 1) cut = true;
        const at = (x: number, y: number) => {
          const [u, v] = [(x - own.l) / (own.r - own.l), (y - own.t) / (own.b - own.t)];
          return [0, 1].map((k) => (1 - v) * ((1 - u) * corners[0][k] + u * corners[1][k]) + v * ((1 - u) * corners[3][k] + u * corners[2][k]));
        };
        const p = [at(box.l, box.t), at(box.r, box.t), at(box.r, box.b), at(box.l, box.b)];
        const [l, r, o, u] = [Math.min(...p.map((c) => c[0])), Math.max(...p.map((c) => c[0])), Math.min(...p.map((c) => c[1])), Math.max(...p.map((c) => c[1]))];
        if (r < 0 || l > width || u < 0 || o > height) continue;
        const wide = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) / Math.max(1, box.r - box.l);
        const front = (p[1][0] - p[0][0]) * (p[3][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[3][0] - p[0][0]) > 0;
        words.push({ kind: e.dataset.read!, text, x: l, y: o, w: r - l, h: u - o, px: px * wide, clear: front ? clear * Math.min(1, light / 0.72) : 0, cut: cut || l < 0 || r > width || o < 0 || u > height });
      }
      console.log(`@read${JSON.stringify({ f, words })}`);
      continueRender(handle);
    };
    let turns = 0;
    const wait = () => (++turns <= 2 || Array.from(root.current?.querySelectorAll<HTMLElement>("[data-face]") ?? []).some((e) => e.dataset.at === undefined) ? requestAnimationFrame(wait) : look());
    requestAnimationFrame(wait);
  }, [f, width, height, delayRender, continueRender]);
  return (
    <Reading.Provider value>
      <AbsoluteFill ref={root}>{children}</AbsoluteFill>
    </Reading.Provider>
  );
};
