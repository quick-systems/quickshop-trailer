import { AbsoluteFill, Freeze, Img, staticFile } from "remotion";
import { getInfo } from "@remotion/google-fonts/Geist";
import { mono, sans } from "../core/fonts";
import { ATTACK, clamp01, decay, go, mix, pop, RELEASE, SURGE } from "../kit/ease";
import { beat } from "../kit/time";
import type { Cue } from "../Sound";
import { AHEAD, Ahead, cardAt, goneBy, LAND, LEAVE, RUSH, usePlace, useT, Ways, type Rect, type Way } from "./ways";

// What is the same in every film: the dark ground with its light from above, the name at the top left, the headline, and the card at the end.
export const f = (b: number) => Math.round(beat(b));
export { useT };
export const END = 42;

// Geist in the weights between the named ones.
const FLEX = "Geist Flex";
if (typeof document !== "undefined") {
  const face = new FontFace(FLEX, `url(${getInfo().fonts.normal["600"].latin})`, { weight: "100 900" });
  document.fonts.add(face);
  void face.load();
}
export const flex = `"${FLEX}", ${sans}`;
export const LINE = 1.02;
const LILAC = "linear-gradient(95deg, #c084fc 0%, #f3e8ff 88%)";
export const lilac: React.CSSProperties = { backgroundImage: LILAC, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" };

// The light above swings with the camera and answers every hit; the grid drifts behind everything, slower than what stands in front of it.
export const Backdrop: React.FC<{ hits?: readonly number[]; phase?: number }> = ({ hits = [], phase = 0 }) => {
  const t = useT();
  const { tall } = usePlace();
  const hit = hits.reduce((v, at) => Math.max(v, decay(t, at, 22) * clamp01((t - at + 1) / 2)), 0);
  const x = 42 + 17 * Math.sin(t * 0.046 + phase);
  const lit = 0.4 + 0.05 * Math.sin(t * 0.09 + phase) + 0.3 * hit;
  const [w, h] = tall ? [66, 27] : [46, 52];
  const grid = `radial-gradient(ellipse ${tall ? "78% 40%" : "62% 70%"} at ${x}% 6%, #000 12%, transparent 100%)`;
  return (
    <AbsoluteFill data-loose="" style={{ zIndex: 1, background: "#050507" }}>
      <AbsoluteFill style={{ background: `radial-gradient(${w}% ${h + 5 * hit}% at ${x}% 0%, rgba(122,58,205,${lit.toFixed(4)}), rgba(82,36,150,${(lit * 0.46).toFixed(4)}) 52%, transparent 100%), radial-gradient(80% 26% at ${100 - x}% 62%, rgba(88,28,135,${(0.09 + 0.08 * hit).toFixed(4)}), transparent 100%)` }} />
      <AbsoluteFill
        style={{
          backgroundImage: "linear-gradient(rgba(255,255,255,.062) 1.5px, transparent 1.5px), linear-gradient(90deg, rgba(255,255,255,.062) 1.5px, transparent 1.5px)",
          backgroundSize: "108px 108px",
          backgroundPosition: `${(60 * Math.sin(t * 0.021 + phase)).toFixed(2)}px ${(0.55 * t).toFixed(2)}px`,
          WebkitMaskImage: grid,
          maskImage: grid,
        }}
      />
    </AbsoluteFill>
  );
};

const Lockup: React.FC<{ k: number }> = ({ k }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 20 * k }}>
    <div style={{ width: 102 * k, height: 41 * k, position: "relative", overflow: "hidden" }}>
      <Img src={staticFile("site/logo.png")} alt="" style={{ position: "absolute", width: 104.4 * k, height: 104.4 * k, left: -1.4 * k, top: -31.4 * k, maxWidth: "none" }} />
    </div>
    <div data-word="" style={{ fontFamily: flex, fontWeight: 600, fontSize: 41 * k, letterSpacing: "-0.035em", lineHeight: 1.1, color: "#fff", whiteSpace: "nowrap" }}>quickshop</div>
  </div>
);

// The name. At the end it goes to the middle of the card, so the last picture grows out of the first.
// The name goes from its corner to the middle over the card. Where the whole card would cross it on the way, it leaves with the last picture instead and comes back with the card.
export const Brand: React.FC<{ way: Way; long?: number }> = ({ way, long = END }) => {
  const t = useT();
  const { tall, W, H } = usePlace();
  const { kind, at, dir = 1, spot = { x: 506, y: 1040 } } = way;
  const rides = kind === "back" || (kind === "crane" && dir < 0);
  const push = 1 + 0.03 * (long / END) * go(t, at + 8, long, (x) => x);
  const [x, y, to] = tall ? [73, 238, 427] : [110, 86, 150];
  const name = (p: number, style?: React.CSSProperties) => (
    <div style={{ position: "absolute", inset: 0, zIndex: 9500, ...style }}>
      <div style={{ position: "absolute", left: mix(x, W / 2 - (292 * 1.61 * push) / 2, p), top: mix(y, to - (tall ? 520 : 330) * (push - 1), p) }}>
        <Lockup k={mix(1, 1.61, p) * push} />
      </div>
    </div>
  );
  if (!rides) return name(go(t, at - 2, 13, SURGE));
  const [before, takes] = LEAVE[kind];
  const off = RUSH(go(t, at - before, takes, (v) => v));
  const come = go(t, cardAt(way) + (kind === "crane" ? 6 : 0), 14, LAND);
  return (
    <>
      {t < goneBy(way) ? name(0, kind === "back" ? { transformOrigin: `${spot.x}px ${spot.y}px`, transform: `scale(${Math.exp(Math.log(0.03) * off).toFixed(5)})` } : { transform: `translateY(${(-dir * H * 1.15 * off).toFixed(1)}px)` }) : null}
      {come > 0 ? name(1, kind === "back" ? { transformOrigin: `50% ${tall ? 947 : 540}px`, ...nearer(come) } : { transform: `translateY(${(dir * H * 0.95 * (1 - come)).toFixed(1)}px)` }) : null}
    </>
  );
};
// Something that passes the lens on its way to its place.
const nearer = (p: number, scale = 1): React.CSSProperties => ({ transform: `scale(${(scale * Math.exp(Math.log(7) * (1 - p))).toFixed(5)})`, opacity: clamp01(p * 3) });

// Lines rise out of their own mask, soft at first and sharp when they stand, one after the other. They leave faster than they came. A row that begins with a star is lilac; without any the last one is.
export const Headline: React.FC<{ rows: readonly string[]; wide?: readonly string[]; at?: number; out?: number; y?: number; size?: number }> = ({ rows, wide, at = -99, out = 1e6, y, size }) => {
  const t = useT();
  const { tall } = usePlace();
  if (t < at || t > out + 7) return null;
  const own = tall ? rows : (wide ?? rows);
  const px = size ?? (tall ? 104 : 96);
  const starred = own.some((r) => r.startsWith("*"));
  const top = y ?? (tall ? 322 : 540 - (own.length * px * LINE) / 2);
  const line: React.CSSProperties = { fontFamily: flex, fontWeight: 620, fontSize: px, letterSpacing: "-0.05em", lineHeight: LINE, whiteSpace: "nowrap", width: "fit-content" };
  return (
    <div style={{ position: "absolute", left: tall ? 73 : 110, top, zIndex: 9400 }}>
      {own.map((row, i) => {
        const p = go(t, at + i * 2.5, 11, ATTACK);
        const q = go(t, out + i, 5, RELEASE);
        const blur = 10 * (1 - p) ** 1.2 + 9 * q;
        const violet = starred ? row.startsWith("*") : i === own.length - 1;
        return (
          <div key={row} style={{ height: px * LINE, margin: "0 -40px", padding: "0 40px", clipPath: p < 1 || q > 0 ? `inset(-${0.1 * px}px 0 -${0.2 * px}px 0)` : undefined }}>
            <div data-word="" style={{ ...line, ...(violet ? lilac : { color: "#fff" }), paddingRight: "0.06em", paddingBottom: "0.2em", opacity: clamp01(p * 1.5) * (1 - q), transform: `translateY(${(44 * (1 - p) - 34 * q).toFixed(2)}px)`, filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined }}>{row.replace("*", "")}</div>
          </div>
        );
      })}
    </div>
  );
};

// A quiet line of grey under the picture, for what has to be said without a headline.
export const Quiet: React.FC<{ at?: number; out?: number; y?: number; low?: number; children: React.ReactNode }> = ({ at = -99, out = 1e6, y = 1416, low = 720, children }) => {
  const t = useT();
  const { tall } = usePlace();
  if (t < at || t > out + 7) return null;
  const [p, q] = [go(t, at, 11), go(t, out, 5, RELEASE)];
  return <div data-word="" style={{ position: "absolute", left: tall ? 75 : 113, top: tall ? y : low, zIndex: 9000, fontFamily: flex, fontSize: 34, fontWeight: 450, letterSpacing: "-0.012em", lineHeight: 1.3, color: "rgba(255,255,255,.6)", opacity: p * (1 - q), transform: `translateY(${(24 * (1 - p)).toFixed(2)}px)` }}>{children}</div>;
};

const VIOLET = "linear-gradient(180deg, #8b3fe0, #6420b8)";
// The same last picture for every film. It arrives the way the last scene leaves, and the camera goes on moving towards it. `note` is what a paid plan needs to say, in one quiet line.
export const EndCard: React.FC<{ way: Way; note?: string; hits?: readonly number[]; phase?: number; long?: number }> = ({ way, note, hits, phase, long = END }) => {
  const t = useT();
  const { tall, W, H } = usePlace();
  const { kind, at, dir = 1, spot = { x: 506, y: 1040 }, rect } = way;
  const first = cardAt(way);
  if (t < (kind === "morph" ? at - 3 : first)) return null;
  const S = tall ? { head: [609, 719], size: 108, sub: 873, button: 1007, url: 1208, note: 1306, legal: 1400 } : { head: [262, 372], size: 108, sub: 510, button: 602, url: 794, note: 876, legal: 956 };
  const push = 1 + 0.03 * (long / END) * go(t, at + 8, long, (x) => x);
  const flies = kind === "whip" || kind === "crane" || kind === "through" || kind === "turn" || kind === "back";
  // Every row comes a little later than the one before it, and the one that leads is the one that has the shortest way.
  const come = (i: number): React.CSSProperties => {
    const p = go(t, first + (kind === "crane" && dir < 0 ? 6 - i : i) * 0.9, 13, LAND);
    if (kind === "whip") return { transform: `translateX(${(dir * W * 1.25 * (1 - p)).toFixed(1)}px)` };
    if (kind === "crane") return { transform: `translateY(${(dir * H * 0.95 * (1 - p)).toFixed(1)}px)` };
    if (kind === "through" || kind === "turn" || kind === "back" || kind === "wave") return {};
    // What falls into the button, or goes dark around it, is out from under the words before they come.
    const r = go(t, at + (kind === "fall" ? 4 : kind === "morph" ? 3 : 1) + i * 1.4, 11, ATTACK);
    return { opacity: clamp01(r * 1.5), transform: `translateY(${(46 * (1 - r)).toFixed(2)}px)`, filter: r < 0.995 ? `blur(${(9 * (1 - r) ** 1.2).toFixed(2)}px)` : undefined };
  };
  const whole = go(t, first, 14, LAND);
  const group: React.CSSProperties =
    kind === "through" ? { transform: `scale(${(push * mix(0.04, 1, whole)).toFixed(5)})` }
    : kind === "back" ? nearer(whole, push)
    : kind === "turn" ? { transform: `perspective(1700px) rotateY(${(dir * 89 * (1 - whole)).toFixed(3)}deg) scale(${push.toFixed(5)})`, opacity: whole > 0.12 ? 1 : 0 }
    : { transform: `scale(${push.toFixed(5)})` };
  const row = (top: number, i: number, more: React.CSSProperties): React.CSSProperties => ({ position: "absolute", left: 0, right: 0, top, textAlign: "center", whiteSpace: "nowrap", fontFamily: flex, ...more, ...come(i) });
  const big: React.CSSProperties = { fontWeight: 620, fontSize: S.size, letterSpacing: "-0.052em", lineHeight: LINE };
  const press = kind === "fall" ? pop(t, at + 2, 16) : 1;
  const m = kind === "morph" ? go(t, at - 2, 11, SURGE) : 1;
  const from: Rect = rect ?? { x: W / 2, y: S.button + 71, w: 600, h: 142, r: 32 };
  const box = { x: mix(from.x, W / 2, m), y: mix(from.y, S.button + 71, m), w: mix(from.w, 600, m), h: mix(from.h, 142, m), r: mix(from.r, 32, m) };
  const sweep = go(t, at + 9, 24, (x) => x);
  const lit = decay(t, at + 3, 26);
  const label = kind === "morph" ? go(t, at + 2, 7, ATTACK) : 1;
  const card = (
    <div style={{ position: "absolute", inset: 0, zIndex: 9450, transformOrigin: `50% ${tall ? 947 : 540}px`, ...group }}>
      <div data-word="" style={row(S.head[0], 0, { ...big, color: "#fff" })}>Your store could be</div>
      <div style={row(S.head[1], 1, {})}>
        <span data-word="" style={{ ...big, ...lilac, display: "inline-block", paddingBottom: "0.16em" }}>live tonight.</span>
      </div>
      <div data-word="" style={row(S.sub, 2, { fontSize: 41, fontWeight: 450, letterSpacing: "-0.012em", lineHeight: 1.3, color: "rgba(255,255,255,.6)" })}>Free to open. No card needed.</div>
      <div style={{ position: "absolute", left: box.x - box.w / 2, top: box.y - box.h / 2, width: box.w, height: box.h, ...(flies ? come(3) : { opacity: clamp01(press * 3), transform: `scale(${(0.3 + 0.7 * press).toFixed(4)})` }) }}>
        <div data-loose="" style={{ position: "absolute", inset: -190, borderRadius: 300, background: "radial-gradient(closest-side, rgba(168,85,247,.6), rgba(126,34,206,.25) 50%, transparent)", opacity: 0.4 + 0.12 * Math.sin((t - at) * 0.13) + 0.5 * lit }} />
        <div style={{ position: "absolute", inset: 0, borderRadius: box.r, overflow: "hidden", background: VIOLET, boxShadow: "inset 0 2px 0 rgba(255,255,255,.3), inset 0 0 0 1.5px rgba(216,180,254,.28), 0 26px 80px -14px rgba(147,51,234,.85)" }}>
          <div style={{ position: "absolute", inset: 0, background: `linear-gradient(105deg, transparent ${sweep * 150 - 45}%, rgba(255,255,255,.34) ${sweep * 150 - 25}%, transparent ${sweep * 150 - 5}%)` }} />
        </div>
        <div data-word="" style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 14, fontFamily: flex, fontWeight: 600, fontSize: 47, letterSpacing: "-0.03em", color: "#fff", whiteSpace: "nowrap", opacity: label, transform: `translateY(${(26 * (1 - label)).toFixed(2)}px)` }}>
          Start for free
          <Arrow size={36} />
        </div>
      </div>
      <div data-word="" style={row(S.url, 4, { fontFamily: mono, fontSize: 41, fontWeight: 450, letterSpacing: "-0.01em", lineHeight: 1.3, color: "#fff" })}>quickshop.kotelek.dev</div>
      {note ? <div data-word="" style={row(S.note, 5, { fontSize: 34, fontWeight: 450, letterSpacing: "-0.01em", lineHeight: 1.3, color: "rgba(255,255,255,.56)" })}>{note}</div> : null}
      <div data-word="" style={row(S.legal, 6, { fontSize: 32, fontWeight: 430, letterSpacing: 0, lineHeight: 1.44, color: "rgba(255,255,255,.44)" })}>
        Not an official Minecraft product.
        {tall ? <br /> : " "}
        Not approved by or associated with Mojang or Microsoft.
      </div>
    </div>
  );
  if (kind !== "wave") return card;
  // The ring of light runs over the frame, and the card is what it leaves behind.
  const r = 2400 * go(t, at, 15, (x) => 1 - (1 - x) ** 1.8);
  const ring = 1 - go(t, at + 4, 11, (x) => x);
  const hole = `radial-gradient(circle at ${spot.x}px ${spot.y}px, #000 ${r - 2}px, transparent ${r}px)`;
  return (
    <>
      {t < at + 16 ? <div data-loose="" style={{ position: "absolute", left: spot.x - r - 90, top: spot.y - r - 90, width: 2 * r + 180, height: 2 * r + 180, zIndex: 9460, borderRadius: "50%", opacity: ring, background: `radial-gradient(closest-side, transparent ${(100 * (r - 60)) / (r + 90)}%, rgba(168,85,247,.55) ${(100 * (r - 6)) / (r + 90)}%, #fff ${(100 * r) / (r + 90)}%, rgba(168,85,247,.6) ${(100 * (r + 10)) / (r + 90)}%, transparent)` }} /> : null}
      <div style={{ position: "absolute", inset: 0, zIndex: 9450, WebkitMaskImage: t < at + 16 ? hole : undefined, maskImage: t < at + 16 ? hole : undefined }}>
        <Backdrop hits={hits} phase={phase} />
        {card}
      </div>
    </>
  );
};

export const Arrow: React.FC<{ size: number; colour?: string }> = ({ size, colour = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={colour} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
    <path d="M4 12h16M13.5 5.5 20 12l-6.5 6.5" />
  </svg>
);

// A short is one scene on that ground. `beats` is its length without the card at the end, `hits` are the frames its light answers to, `out` is the way into that card.
export type Short = { id: string; beats: number; note?: string; hits: readonly number[]; out: Omit<Way, "at">; View: React.FC<{ end: number }>; cues: (end: number) => Cue[] };
const SOUNDS: Record<Way["kind"], string> = { fall: "the last picture falls into the button", through: "the camera flies through the last picture", back: "the camera falls back", whip: "the camera is thrown to the side", crane: "the camera goes on over the last picture", turn: "the last picture turns over", morph: "the last picture becomes the button", wave: "a ring of light runs over the frame" };
export const endCues = ({ kind, at, dir = 1 }: Way): Cue[] => [
  { at: at - 6, to: at + 9, sound: "whoosh", event: SOUNDS[kind], gain: -3, pan: kind === "whip" ? 0.4 * dir : 0 },
  { at: at + 1, sound: "impact", event: "the card stands", gain: -7 },
  { at: at + 3, sound: "logo", event: "the name in the middle", gain: -3, duck: 1.5 },
];
export type Film = { id: string; frames: number; View: React.FC; cues: Cue[] };
export const shortOf = ({ id, beats, note, hits, out, View, cues }: Short): Film => {
  const end = f(beats);
  const way: Way = { ...out, at: end };
  const phase = (Number(/\d+/.exec(id)?.[0] ?? 0) * 1.7) % 6.28;
  const all = [...hits, end + 1];
  return {
    id,
    frames: end + END,
    View: () => (
      <>
        <Backdrop hits={all} phase={phase} />
        <Ways.Provider value={{ out: way }}>
          <View end={end} />
        </Ways.Provider>
        <Brand way={way} />
        <EndCard way={way} note={note} hits={all} phase={phase} />
      </>
    ),
    cues: [...cues(end), ...endCues(way)],
  };
};

// A long film: rooms that follow each other on the same ground, each one from a moment of its own time. The way into a room is the way out of the one before it.
export type Part = {
  id: string;
  Act: React.FC;
  // The beat of the film it starts on, and the beat of its own time it starts from.
  at: number;
  from?: number;
  way?: Omit<Way, "at">;
  // Words in beats after its start.
  says: readonly { rows: readonly string[]; wide?: readonly string[]; size?: number; at?: number; out?: number }[];
  note?: { text: React.ReactNode; at: number; y?: number; low?: number };
  hits?: readonly number[];
  cues?: Cue[];
};
export const longOf = ({ id, parts, end, last, out, note }: { id: string; parts: readonly Part[]; end: number; last: number; out: Omit<Way, "at">; note?: string }): Film => {
  const stop = f(end);
  const spans = parts.map((part, i) => {
    const start = f(part.at);
    const until = parts[i + 1] ? f(parts[i + 1].at) : stop;
    const from = f(part.from ?? 0);
    const leaves = parts[i + 1]?.way ?? out;
    const ways: { in?: Way; out?: Way } = { in: i && part.way ? { ...part.way, at: from } : undefined, out: { ...leaves, at: from + until - start } };
    return { part, start, until, from, ways };
  });
  const hits = [...spans.flatMap(({ part, start, until, from }) => (part.hits ?? []).map((h) => h - from + start).filter((h) => h >= start && h < until)), stop + 1].sort((a, b) => a - b);
  const way: Way = { ...out, at: stop };
  const View = () => {
    const t = useT();
    return (
      <>
        <Backdrop hits={hits} />
        {spans.map(({ part: { id: name, Act, says, note: small }, start, until, from, ways }) =>
          t < start - 12 || t > until + 16 ? null : (
            <div key={name}>
              <Freeze frame={from + t - start + AHEAD}>
                <Ahead.Provider value={AHEAD}>
                  <Ways.Provider value={ways}>
                    <Act />
                  </Ways.Provider>
                </Ahead.Provider>
              </Freeze>
              {says.map((say, i) => (
                <Headline key={i} rows={say.rows} wide={say.wide} size={say.size} at={start === 0 && !i ? -11 : start + (say.at === undefined ? 1 : f(say.at))} out={say.out === undefined ? until - 9 : start + f(say.out)} />
              ))}
              {small ? <Quiet at={start + f(small.at)} out={until - 9} y={small.y} low={small.low}>{small.text}</Quiet> : null}
            </div>
          ),
        )}
        <Brand way={way} long={last} />
        <EndCard way={way} note={note} hits={hits} long={last} />
      </>
    );
  };
  return {
    id,
    frames: stop + last,
    View,
    cues: [
      ...spans.flatMap(({ part, start, until, from }): Cue[] => (part.cues ?? []).filter((c) => c.at >= from && c.at - from + start < until - 4).map((c) => ({ ...c, at: c.at - from + start, to: c.to === undefined ? undefined : Math.min(until + 4, c.to - from + start) }))),
      ...spans.slice(1).map(({ part, start }): Cue => ({ at: start - 6, to: start + 9, sound: "whoosh", event: `${SOUNDS[part.way?.kind ?? "whip"]}, on to ${part.id}`, gain: -2, pan: part.way?.kind === "whip" ? 0.4 * (part.way.dir ?? 1) : 0 })),
      ...endCues(way),
    ],
  };
};
