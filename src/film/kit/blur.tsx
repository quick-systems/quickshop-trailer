import { createContext, useContext, useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Freeze, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import type { Cue } from "../Sound";

// Film motion blur, 150 degree shutter: a frame is the mean of many moments between f and f + 0.4.
// scripts/render.mjs first runs a film with `take.probe` to measure how far things move while the shutter is open,
// then renders as many moments per frame as that takes (`take.times`) and averages them. Studio shows one moment per frame.
export const SHUTTER = 0.4;
export type Take = { times?: number[]; probe?: boolean };

const Probing = createContext(false);
// How many moments the frame on screen is made of (none outside of a render), and how much of the shutter each one covers.
const Moment = createContext({ count: 0, slot: SHUTTER });
export const useMoment = () => ({ ...useContext(Moment), probe: useContext(Probing) });
// Keeps the names of two shots apart while both are on.
export const TrackScope = createContext("");
// What the sound and the layout check need to know about a moving object: where it is on the frame and how large.
export const useTrack = () => {
  const on = useContext(Probing);
  const scope = useContext(TrackScope);
  return (name: string | undefined, x: number, y: number, k: number) => (on && name ? { "data-track": scope + name, "data-at": `${x.toFixed(2)},${y.toFixed(2)},${k.toFixed(5)}` } : {});
};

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

const inner = (e: Element) => Array.from(e.children).filter((c) => c.tagName !== "STYLE" && !c.hasAttribute("data-loose") && !c.hasAttribute("data-isle"));
const sign = (e: Element) => [e.tagName, e.getAttribute("class"), e.getAttribute("data-track"), e.getAttribute("data-card"), e.hasAttribute("data-word") ? e.textContent : ""].join("|");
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
        const parts = (root: Element) => Array.from(root.querySelectorAll("[data-isle] *")).filter((e) => !e.childElementCount && e.tagName !== "STYLE" && !e.closest("[data-loose]"));
        // The faces of an island are sorted by depth, so they are paired by their place on the island; everything else by its place in the page.
        const faces = new Map(parts(b).map((e) => [e.getAttribute("style"), e]));
        const rest: (readonly [Element, Element])[] = [];
        const same = pairUp(a, b, rest);
        const pairs = [...parts(a).map((e) => [e, faces.get(e.getAttribute("style"))] as const), ...rest];
        let move = same ? 0 : -1;
        // Panels that are to be read while they move; `data-fast` marks those on their way in or out.
        let panel = 0;
        for (const [e, twin] of pairs) {
          if (!twin) continue;
          const p = boxOf(e);
          const q = boxOf(twin);
          if (!wide(meet(p, frame)) || !wide(meet(q, frame))) continue;
          const d = Math.max(Math.hypot(p.l - q.l, p.t - q.t), Math.hypot(p.r - q.r, p.b - q.b), Math.hypot(p.l - q.l, p.b - q.b), Math.hypot(p.r - q.r, p.t - q.t));
          if (d <= Math.max(0.2, Math.min(Math.abs(move), panel)) || seen(e, a) <= 0.03) continue;
          if (d > Math.abs(move)) move = move < 0 ? -d : d;
          if (d > panel && e.closest("[data-card]") && !e.closest("[data-fast]")) panel = d;
        }
        const track = Object.fromEntries(
          Array.from(a.querySelectorAll("[data-track]")).map((e) => {
            const name = e.getAttribute("data-track") as string;
            const twin = b.querySelector(`[data-track="${name}"]`);
            return [name, [e, twin ?? e].map((n) => (n.getAttribute("data-at") as string).split(",").map(Number))];
          }),
        );
        // Words are cut by their mask, so only the part that shows counts.
        const words = Array.from(a.querySelectorAll("[data-word]"))
          .filter((e) => seen(e, a) > 0.1)
          .map((e) => ({ text: e.textContent, box: meet(boxOf(e), boxOf(e.parentElement as Element)) }))
          .filter((w) => wide(w.box, 4));
        const cards = Array.from(a.querySelectorAll("[data-card]")).filter((e) => seen(e, a) > 0.05).map((e) => ({ name: e.getAttribute("data-card"), box: boxOf(e) }));
        const over = cards.flatMap((c) => words.filter((w) => wide(meet(w.box, c.box), 2)).map((w) => `${c.name} over "${w.text}"`));
        const cut = [...words.map((w) => ({ name: `"${w.text}"`, box: w.box })), ...Array.from(a.querySelectorAll("[data-item]")).filter((e) => seen(e, a) > 0.1).map((e) => ({ name: e.getAttribute("data-item"), box: boxOf(e) }))]
          .filter(({ box }) => wide(meet(box, frame)) && (box.l < 0 || box.t < 0 || box.r > width || box.b > height))
          .map((o) => `${o.name} cut`);
        console.log(`@probe${JSON.stringify({ f, move: +move.toFixed(2), panel: +panel.toFixed(2), track, issues: [...new Set([...over, ...cut])], cues: f === 0 ? cues : undefined })}`);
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
