import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faLock } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { pick, useLayout } from "../core/layout";
import { enter, leave, mix, ramp } from "../core/motion";
import { Storefront } from "../core/store";
import { accent, Copy, Cursor, headline, pictureBox, pressScale, PURPLE, URL } from "../core/ui";
import { Place, Viewport } from "../core/viewport";
import { Film } from "../state";
import type { Cues, Previews, Scene } from "../scene";

const LINES = ["A webstore for your", "Minecraft server."];
const SUB = ["Sell ranks, keys and items."];

export const previews: Previews = {
  main: { dur: 154, theme: "aurora" },
  overview: { dur: 129, theme: "daylight" },
};

const timing = (dur: number) => ({ down: Math.round(dur * 0.27), click: Math.round(dur * 0.78) });
const sounds = (dur: number): Cues[string] => [[5, "pop", 0.5], [timing(dur).down, "whoosh", 0.35], [timing(dur).click, "click"]];
export const cues: Cues = { main: sounds(previews.main.dur), overview: sounds(previews.overview.dur) };

// Secondary text that would be too small on a phone is left out, whole blocks at a time.
const SHARED = `
.film-store .qs-toolbar,.film-store .qs-card-desc,.film-store .qs-redeem,.film-store .qs-sub,.film-store .qs-ip{display:none!important}
.film-store .qs-store.qs-store.qs-store>.qs-layer .qs-fab{display:none!important}
.film-store .qs-tabs{flex-wrap:wrap!important;margin-top:60px!important;margin-bottom:44px!important}
.film-store .qs-grid{row-gap:44px!important}
.film-store .qs-card-media img{height:100%!important;max-height:none!important;object-fit:contain!important;box-sizing:border-box!important;padding:4px 0!important}`;
const DESK = `.film-store .qs-net{zoom:1.4}`;
const PHONE = `
.film-store header{zoom:0.9}
.film-store .qs-net{zoom:1.2}
.film-store .qs-card-media{padding:0!important}
.film-store .qs-card-media img{padding:0!important;scale:1.25}`;

type Marks = { card: { top: number; height: number }; first: { top: number; height: number }; button: { x: number; y: number }; head: { top: number; bottom: number } };

// Every theme sets its own heights, so the stops of the scroll are read from the laid out store.
const useMarks = (target: number, pageH: number) => {
  const page = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<Marks | null>(null);
  const [handle] = useState(() => delayRender("Store layout"));
  useLayoutEffect(() => {
    let live = true;
    const read = () => {
      const root = page.current;
      const cards = root?.querySelectorAll<HTMLElement>(".qs-card");
      if (!root || !cards?.length) return;
      const base = root.getBoundingClientRect();
      const k = base.width / root.offsetWidth;
      const box = (el: Element) => {
        const r = el.getBoundingClientRect();
        return { top: (r.top - base.top) / k, left: (r.left - base.left) / k, height: r.height / k, width: r.width / k };
      };
      // A theme with tall cards gets a lower picture, so that a whole card fits the window.
      const stacked = [...cards].filter((c) => box(c.querySelector(".qs-card-media")!).width > box(c).width * 0.9);
      const rest = Math.max(...stacked.map((c) => box(c).height - box(c.querySelector(".qs-card-media")!).height));
      const media = Math.min(box(stacked[0].querySelector(".qs-card-media")!).height, pageH - 28 - rest);
      for (const c of stacked) {
        const m = c.querySelector<HTMLElement>(".qs-card-media")!;
        m.style.setProperty("height", `${media}px`, "important");
        m.style.setProperty("aspect-ratio", "auto", "important");
        m.style.setProperty("min-height", "0", "important");
      }
      // Sizes come from the next card: the target's own button turns into a counter once it is pressed.
      const card = box(cards[target]);
      const next = box(cards[target + 1]);
      const b = box(cards[target + 1].querySelector(".qs-buy") ?? cards[target + 1]);
      const logo = root.querySelector(".qs-logo");
      const net = root.querySelector(".qs-net");
      setMarks({
        card: { top: card.top, height: next.height },
        first: box(cards[0]),
        button: { x: card.left + b.left - next.left + b.width / 2, y: card.top + b.top - next.top + b.height / 2 },
        head: { top: logo ? box(logo).top : 0, bottom: net ? box(net).top + box(net).height : 0 },
      });
    };
    read();
    // Fonts and pictures change the heights, so the last reading waits for both.
    const pictures = [...(page.current?.querySelectorAll("img") ?? [])].map((img) => img.decode().catch(() => undefined));
    Promise.all([document.fonts.ready, ...pictures]).then(() => {
      if (live) read();
      requestAnimationFrame(() => continueRender(handle));
    });
    return () => {
      live = false;
    };
  }, [target, pageH, handle]);
  return { page, marks };
};

export const Store: Scene = ({ dur, tint = PURPLE, lines = LINES, sub = SUB, theme = "aurora", hook = false }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const out = dur - 8;
  const target = 1;

  const tallBox = pictureBox(L, lines.length, sub.length);
  const box = pick(L, { x: 110, y: 236, w: 1700, h: 790 }, { x: tallBox.x, y: tallBox.y, w: tallBox.w, h: tallBox.h });
  const vw = pick(L, 920, 320);
  const k = box.w / vw;
  const bar = pick(L, 38, 36);
  const winH = box.h / k;
  const pageH = winH - bar;
  const { page, marks } = useMarks(target, pageH);

  const stop = (m?: { top: number; height: number }) => (m ? Math.max(0, m.top - (pageH - m.height) / 2) : 0);
  const { down, click } = timing(dur);
  // Whatever the theme's header takes, the logo and the player count stand whole in the window.
  const top = marks ? Math.max(0, (marks.head.top + marks.head.bottom - pageH) / 2) : 0;
  const oneMove = Math.abs(stop(marks?.first) - stop(marks?.card)) < 2;
  const scroll = oneMove
    ? ramp(t, down, down + 34, top, stop(marks?.card))
    : ramp(t, down, down + 24, top, stop(marks?.first)) + ramp(t, down + 38, down + 58, 0, stop(marks?.card) - stop(marks?.first));

  const added = t >= click + 2;
  const state = useMemo(() => ({ "StorefrontProducts.cart": added ? { prod_mvp: 1 } : {} }), [added]);
  // The layout is read on the first frame, so the window is there from the start, just not visible yet.
  const p = hook ? 1 : enter(t, 5, 16);
  const gone = leave(t, out);
  const bx = box.x + (marks?.button.x ?? 0) * k;
  const by = box.y + (bar + (marks?.button.y ?? 0) - scroll) * k;

  return (
    <AbsoluteFill>
      <style>{`${SHARED}${L.tall ? PHONE : DESK}
.film-store .qs-card:nth-child(${target + 1}) .qs-btn{scale:${pressScale(t, click)}}`}</style>
      {L.tall ? (
        <Copy lines={lines} sub={sub} x={L.left} y={L.top} size={92} subSize={44} at={hook ? -1 : 0} out={out} tint={tint} />
      ) : (
        <WideCopy lines={lines} sub={sub} at={hook ? -1 : 0} out={out} tint={tint} />
      )}
      <Place x={box.x} y={box.y + mix(40, 0, p) - 24 * gone} scale={k} ax={0} ay={0} opacity={Math.max(0.002, p * (1 - gone))}>
        <Viewport width={vw} height={winH} style={{ borderRadius: pick(L, 14, 16), background: "#060608", boxShadow: "0 0 0 1px rgba(255,255,255,0.14), 0 30px 60px -20px rgba(0,0,0,0.8)" }}>
          <div className="flex shrink-0 items-center gap-3 border-b border-white/[0.07] px-3 sm:px-4" style={{ height: bar }}>
            <span className="hidden gap-1.5 sm:flex" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            </span>
            <p className="mx-auto flex min-w-0 items-center gap-2 rounded-md bg-white/[0.05] px-3 py-1 font-mono text-white/70" style={{ fontSize: pick(L, 17, 15), lineHeight: 1.2 }}>
              <FontAwesomeIcon icon={faLock} className="text-white/35" style={{ fontSize: 11 }} aria-hidden="true" />
              <span>{URL}</span>
            </p>
            {/* As wide as the dots, so the address sits in the middle. */}
            <span className="hidden sm:block" style={{ width: 42 }} />
          </div>
          <Viewport width={vw} height={pageH} scroll={scroll}>
            <div ref={page} className="film-store">
              <Film state={state}>
                <Storefront theme={theme} hide={HIDE} />
              </Film>
            </div>
          </Viewport>
        </Viewport>
      </Place>
      {marks ? <Cursor stops={[{ x: bx + 56 * k, y: by + 12, at: click }, { x: bx + 92 * k, y: by + 62 * k, at: click + 24, click: false }]} from={click - 26} to={out} size={pick(L, 56, 72)} /> : null}
    </AbsoluteFill>
  );
};

const HIDE: ("motd" | "buyers")[] = ["motd"];

// 16:9 gives the height to the window: the headline stands on one line above it.
const WideCopy: React.FC<{ lines: readonly string[]; sub: readonly string[]; at: number; out: number; tint: typeof PURPLE }> = ({ lines, sub, at, out, tint }) => {
  const t = useCurrentFrame();
  const gone = leave(t, out);
  const show = (i: number) => (at < 0 ? 1 : enter(t, at + i * 4, 16));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 58, textAlign: "center", opacity: 1 - gone, translate: `0 ${-24 * gone}px` }}>
      <div style={headline(84)}>
        {lines.map((line, i) => (
          <span key={line} style={{ display: "inline-block", opacity: show(i), translate: `0 ${(1 - show(i)) * 36}px`, marginLeft: i ? "0.24em" : 0, ...(i === lines.length - 1 && i ? accent(tint) : {}) }}>
            {line}
          </span>
        ))}
      </div>
      <div style={{ ...headline(38), fontWeight: 500, letterSpacing: "-0.02em", color: "rgba(255,255,255,0.74)", marginTop: 16, opacity: show(2), translate: `0 ${(1 - show(2)) * 28}px` }}>{sub.join(" ")}</div>
    </div>
  );
};
