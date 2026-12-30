import type { Film } from "../kit/film";
import { clamp, go, hit, IN, mix, pop } from "../kit/ease";
import { placed, reelOf, type Shot } from "../kit/reel";
import { FREE, PRESS, type Say } from "../kit/words";
import { stand } from "../gl/things";
import { bought } from "../parts/props";
import { short01 } from "../shorts/01-flagship";
import { short04 } from "../shorts/04-payouts";
import { short06 } from "../shorts/06-four-steps";
import { short07 } from "../shorts/07-order-waits";
import { short09 } from "../shorts/09-themes";
import { short10 } from "../shorts/10-network";
import { plans } from "./plans";

// One purchase, then everything around it. Both formats run on the same beats; where words and things stand is set for each.
const SHOTS: Shot[] = [
  {
    film: short01, from: 0, to: 17.6, open: { what: "", learn: "" },
    more: (kit) => {
      const line = bought(kit, "Milo", "MVP rank", "#ffc53a", 132);
      return (b) => void stand(line, { x: 30 + mix(11, -0.4, pop(b, 1.3, 0.6)), y: -3.1 - 8 * go(b, 3.7, 0.4, IN), z: 3, rz: -2, s: b < 1.2 || b > 4.2 ? 0 : 0.84 });
    },
  },
  { film: short04, from: 1.2, to: 12.5, far: 1.12, side: 30, open: { what: "a price of $9.99 made of blocks fills a green room", learn: "now it is about the money" } },
  { film: short06, from: 0, to: 18.9, open: { what: "Milo hangs in a blue sky under a falling block", learn: "now it is about the setup" } },
  { film: short09, from: 0, to: 10.6, open: { what: "a phone with a store in a green room", learn: "now it is about the look" } },
  { film: short07, from: 0, to: 15.6, far: 1.16, side: 120, without: [6, 7.8], mute: [0.3], open: { what: "a paid order over a snowy land that goes dark", learn: "now the server goes down" } },
  { film: short10, from: 2.2, to: 12.3, open: { what: "a store card in a red room with three ways out of it", learn: "now there are three servers" } },
  { film: plans, from: 0, to: 14, far: 0.95, side: 30, open: { what: "a violet room", learn: "now it is about the price" } },
];
const LIST = placed(SHOTS);
const reel = reelOf(LIST);
const CARD = LIST[LIST.length - 1].end;
// Words on the beats of a shot.
const on = (i: number, at: number, to: number, rows: string[], more: Partial<Say> = {}): Say => ({ at: i || at > 0 ? LIST[i].toFilm(at) : at, to: LIST[i].toFilm(to) - 0.02, rows, ...more });
const inkAt = (b: number) => {
  const { film } = LIST[Math.max(0, LIST.filter((s) => b >= s.at).length - 1)];
  return b >= CARD ? "#ffffff" : film.dark ? "#ffffff" : film.ink!(0);
};
const mainOf = (wide: boolean): Film => {
  const [size, small, one] = wide ? [100, 48, 420] : [118, 54, 520];
  const line = (i: number, at: number, to: number, words: string, plate?: string) => on(i, at, to, [words], { kind: "line", size: small, weight: 700, y: wide ? 640 : 690, plate, ...(plate && wide ? { x: 138 } : {}) });
  const head = (i: number, at: number, to: number, ...rows: string[]) => on(i, at, to, rows, { size, ...(rows.length < 2 ? { y: one } : {}) });
  return {
    id: wide ? "main-16x9" : "main-9x16",
    wide,
    beats: CARD + 7,
    card: CARD,
    wow: 4,
    result: 13,
    drop: 13,
    ink: inkAt,
    studio: short01.studio,
    sky: short01.sky,
    says: [
      head(0, -0.15, 3.6, "Sell ranks", "on your server."),
      head(0, 3.8, 6.9, "Milo picks", "a rank."),
      head(0, 7, 10.3, "Then", "he pays."),
      head(0, 10.4, 12.9, "Now watch."),
      { ...head(0, 13.1, 17.4, "Rank delivered.", "*Automatically."), hot: "#c9a4ff" },
      head(1, 1.25, 4.2, "Who gets what?"),
      head(1, 7.2, 12.5, "$9.49 to", "your Stripe."),
      line(1, 7.3, 12.5, "Before Stripe's fee"),
      head(2, 0.05, 3.6, "Your store.", "In four moves."),
      head(2, 3.7, 6.7, "Create a store."),
      head(2, 6.8, 10.2, "Add the plugin."),
      head(2, 10.3, 13.6, "Connect Stripe."),
      head(2, 13.7, 17, "Add a rank."),
      { ...head(2, 17.1, 18.9, "Open."), size: 180 },
      head(3, 0.05, 5.5, "Your store.", "Your look."),
      head(3, 7.4, 10.6, "23 themes."),
      line(3, 6.9, 10.6, "5 of them need Pro", "rgba(20,8,44,.72)"),
      head(4, 0.05, 3.7, "Server off.", "Rank already paid."),
      head(4, 3.8, 9.4, "The order", "waits."),
      head(4, 9.9, 15.6, "Delivered when", "the server is back."),
      head(5, 2.3, 6.6, "Three servers.", "One store."),
      head(5, 7.4, 12.3, "Only SkyBlock", "gets it."),
      line(5, 7.8, 12.3, "Needs Pro or Network", "rgba(40,4,12,.7)"),
      head(6, 0.1, 4.1, "Starting out?"),
      head(6, 4.2, 7.7, "Growing?"),
      head(6, 7.8, 11.3, "Many servers?"),
      head(6, 11.4, 14, "Start on Free."),
      line(6, 0.4, 14, "Stripe fees extra on every plan"),
    ].map((s) => (wide || s.size !== size ? s : s.rows.includes("the server is back.") ? { ...s, size: 104 } : s.rows.includes("Rank already paid.") ? { ...s, size: 100 } : s)),
    end: { rows: ["Free plan.", "No card to sign up."], button: "Start for free", fee: FREE, size: wide ? 112 : 96, from: wide ? { x: 1320, y: 520, w: 860, h: 215, r: 40, fill: "#ffffff" } : { x: 500, y: 1030, w: 860, h: 215, r: 48, fill: "#ffffff" }, flood: ["#5b21b6", "#1a0a3c"], ink: "#ffffff" },
    events: [...reel.events, { b: 1.4, what: "a line in the chat names the purchase", learn: "he got it by paying" }].sort((a, b) => a.b - b.b),
    hits: reel.hits,
    cues: [...reel.cues, [CARD, "logo", 2], [CARD + PRESS, "click", 2]],
    pictures: reel.pictures,
    build: (kit) => {
      const put = reel.build(kit);
      // Everybody who bought something looks in from below, or from both sides.
      const people = (wide ? (["Ava", "Milo"] as const) : (["Ava", "Milo", "Juno", "Rook"] as const)).map((n) => kit.person(n));
      kit.finale(people, (s) => people.forEach((p, i) => {
        const up = pop(s, 0.8 + 0.14 * i, 0.8);
        const leap = Math.max(0, Math.sin(clamp((s - PRESS - 0.12 * i) / 0.9) * Math.PI));
        const at = wide ? { x: i ? 8.75 : -8.75, y: -7.4, s: 2.9 } : { x: -0.4 + (i - 1.5) * 2.5, y: i % 3 ? -12.3 : -12.9, s: 3.1 };
        stand(p, { ...at, y: at.y + 0.5 * leap - 7 * (1 - up), z: i % 3 ? 0 : -0.8, ry: (wide ? (i ? -20 : 20) : -8 * (i - 1.5)) + 6 * Math.sin(s + i) });
        p.pose({ head: { x: -0.08, y: 0.1 * Math.sin(s * 1.7 + i) }, squash: 0.1 * hit(s, PRESS + 0.9, 0.5) });
      }));
      return (b) => {
        for (const p of people) p.visible = false;
        return put(b);
      };
    },
  };
};
export const [mainTall, mainWide] = [mainOf(false), mainOf(true)];
