import type { Film } from "./film";
import { BPM } from "./time";
import narration from "../narration.json";
import spoken from "../generated/narration.json";

// Films are written in beats of their story. The clock says when a beat of the story is on the screen, in beats of the music.
// What happens keeps its speed. Between two moments the story slows down, so there is time to look, to read and to listen, and it is back at full speed when the next one lands.
export type Line = { at: number; text: string; long: number };
export type Clock = { to: (story: number) => number; from: (clock: number) => number; lines: readonly Line[]; beats: number };

// Beats of the music per beat of the story while something happens.
const RUN = 1.08;
// How much longer a pause gets for every beat it has beyond the first half.
const HOLD = 0.7;
const inBeats = (seconds: number) => (seconds * BPM) / 60;
const wordsIn = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
// Until a line is recorded its length is guessed from its words and its stops.
const guess = (text: string) => 0.36 * wordsIn(text) + 0.35 * (text.match(/[.,?!]/g)?.length ?? 0);
const linesOf = (id: string): Line[] => {
  const known = spoken as Record<string, { text: string; seconds: number }[]>;
  const own = narration as unknown as Record<string, [number, string][]>;
  const name = id.startsWith("main") ? "main" : id;
  return (own[name] ?? []).map(([at, text], i) => {
    const take = known[name]?.[i];
    return { at, text, long: inBeats(take?.text === text ? take.seconds : guess(text)) };
  });
};

const clocks = new Map<string, Clock>();
export const clockOf = (film: Film): Clock => {
  const there = clocks.get(film.id);
  if (there) return there;
  const { beats, card, events, hits = [], says, id } = film;
  const lines = linesOf(id);
  const drop = film.drop ?? film.wow;
  // The moments: everything that happens, and the press of the button on the card at the end.
  const firm = [0, drop, card, card + 3.7, beats];
  const marks = [...firm, ...events.map((e) => e.b), ...hits.map(([b]) => b)].filter((b) => b >= 0 && b <= beats).sort((a, b) => a - b);
  const knots: number[] = [];
  for (const b of marks) {
    const last = knots[knots.length - 1];
    if (last === undefined || b - last > 0.35) knots.push(b);
    else if (firm.includes(b) && !firm.includes(last)) knots[knots.length - 1] = b;
  }
  const gaps = knots.slice(1).map((b, i) => ({ a: knots[i], g: b - knots[i], T: 0 }));
  for (const o of gaps) o.T = RUN * o.g + (o.a >= card ? 0.75 * o.g : HOLD * Math.max(0, o.g - 0.5));

  let starts: number[] = [];
  const add = () => {
    starts = [0];
    for (const { T } of gaps) starts.push(starts[starts.length - 1] + T);
  };
  const to = (b: number) => {
    if (b <= 0) return b * RUN;
    if (b >= beats) return starts[gaps.length] + (b - beats) * RUN;
    let i = 0;
    while (i < gaps.length - 1 && b >= gaps[i + 1].a) i++;
    const { a, g, T } = gaps[i];
    const u = (b - a) / g;
    return starts[i] + RUN * (b - a) + (T - RUN * g) * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI));
  };
  // Every wish is a stretch of the story and the time it needs at least. What is missing is shared by the pauses inside.
  const wishes = [
    ...says.map((s) => ({ a: Math.max(0, s.at), z: Math.min(s.to, card), need: inBeats(1 + 0.3 * wordsIn(s.rows.join(" "))) })),
    ...lines.map((l, i) => ({ a: l.at, z: lines[i + 1]?.at ?? beats, need: l.long + inBeats(i < lines.length - 1 ? 0.3 : 1.1) })),
  ];
  add();
  for (let round = 0; round < 60; round++) {
    let short = false;
    for (const { a, z, need } of wishes) {
      const miss = need - (to(z) - to(a));
      if (miss < 0.01) continue;
      short = true;
      const parts = gaps.map((o) => Math.max(0, Math.min(z, o.a + o.g) - Math.max(a, o.a)));
      const all = parts.reduce((x, y) => x + y, 0);
      gaps.forEach((o, i) => void (o.T += (miss * parts[i]) / all));
      add();
    }
    if (!short) break;
  }
  // The moments land on half beats of the music, its drop on a whole one.
  let at = 0;
  gaps.forEach((o, i) => {
    const end = knots[i + 1];
    const grid = end === drop || end === beats ? 1 : 0.5;
    let next = Math.ceil((at + o.T - 0.08) / grid) * grid;
    while (next - at < RUN * o.g) next += grid;
    o.T = next - at;
    at = next;
  });
  add();
  const from = (clock: number) => {
    if (clock <= 0) return clock / RUN;
    if (clock >= starts[gaps.length]) return beats + (clock - starts[gaps.length]) / RUN;
    let [low, high] = [0, beats];
    for (let i = 0; i < 40; i++) {
      const middle = (low + high) / 2;
      if (to(middle) < clock) low = middle;
      else high = middle;
    }
    return (low + high) / 2;
  };
  const clock = { to, from, lines, beats: starts[gaps.length] };
  clocks.set(id, clock);
  return clock;
};
