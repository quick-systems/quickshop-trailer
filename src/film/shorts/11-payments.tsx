import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faApplePay, faCcMastercard, faCcVisa, faGooglePay, faIdeal } from "@/../node_modules/@fortawesome/free-brands-svg-icons";
import { f, shortOf } from "../brand/kit";
import { openingOf } from "../brand/open";
import { SETUPS } from "../brand/setup";
import { stageOf } from "../brand/stage";
import { Button, ItemArt, Panel, Tag, Tick } from "../brand/ui";
import { clamp01, decay, go, mix, pop, SETTLE } from "../kit/ease";

// The page a player pays on: the ways that work for a store in dollars, one of them chosen and paid with. Then the local ones come to the front.
const T = { pick: [2, 4.2, 6.4], pay: 10.4, more: 13.2 };
const WAYS = [
  ["Card", <span key="c" style={{ display: "flex", gap: 14 }}><FontAwesomeIcon icon={faCcVisa} style={{ fontSize: 60 }} /><FontAwesomeIcon icon={faCcMastercard} style={{ fontSize: 60 }} /></span>],
  ["Google Pay", <FontAwesomeIcon key="g" icon={faGooglePay} style={{ fontSize: 82 }} />],
  ["Apple Pay", <FontAwesomeIcon key="a" icon={faApplePay} style={{ fontSize: 82 }} />],
] as const;
const Pay: React.FC<{ t: number }> = ({ t }) => {
  const now = T.pick.reduce((v, b, i) => v + (i ? go(t, f(b), 9, SETTLE) : 0), 0);
  const paid = pop(t, f(T.pay), 14);
  return (
    <Panel r={44} hot={0.3 + 0.7 * decay(t, f(T.pay), 30)}>
      <div style={{ position: "absolute", left: 46, right: 46, top: 38, display: "flex", alignItems: "center", gap: 26, fontSize: 58, fontWeight: 610, letterSpacing: "-0.04em" }}>
        <ItemArt id="mvp-rank" h={96} />
        <span data-read="ui" style={{ flex: 1 }}>MVP rank</span>
        <span data-read="ui">$9.99</span>
      </div>
      <div style={{ position: "absolute", left: 40, right: 40, top: 164 + now * 122, height: 114, borderRadius: 28, background: "rgba(168,85,247,.2)", boxShadow: "inset 0 0 0 3px #a855f7" }} />
      {WAYS.map(([name, icon], i) => {
        const on = clamp01(1 - Math.abs(now - i));
        return (
          <div key={name} style={{ position: "absolute", left: 40, right: 40, top: 164 + i * 122, height: 114, borderRadius: 28, display: "flex", alignItems: "center", gap: 26, padding: "0 34px", boxSizing: "border-box", boxShadow: "inset 0 0 0 2px rgba(255,255,255,.1)", fontSize: 54, fontWeight: 580, letterSpacing: "-0.035em" }}>
            <span style={{ width: 44, height: 44, borderRadius: 22, boxSizing: "border-box", border: `${mix(4, 13, on)}px solid ${on > 0.5 ? "#c084fc" : "rgba(255,255,255,.4)"}` }} />
            <span data-read="ui" style={{ flex: 1 }}>{name}</span>
            {icon}
          </div>
        );
      })}
      <Button size={58} press={clamp01(decay(t, f(T.pay), 10))} style={{ position: "absolute", left: 40, right: 40, bottom: 38, height: 122 }}>{paid > 0 ? <Tick size={74} p={paid} /> : "Pay"}</Button>
    </Panel>
  );
};
const Local: React.FC<{ name: string; children: React.ReactNode }> = ({ name, children }) => (
  <Panel r={34} hot={0.35}>
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 24, fontSize: 60, fontWeight: 640, letterSpacing: "-0.04em", whiteSpace: "nowrap" }}>{children}<span data-read="ui">{name}</span></div>
  </Panel>
);
const pay = stageOf({
  faces: { sheet: { w: 868, h: 704, r: 44 }, blik: { w: 420, h: 180, r: 34 }, ideal: { w: 420, h: 180, r: 34 }, ban: { w: 420, h: 180, r: 34 }, eps: { w: 420, h: 180, r: 34 }, tag: { w: 420, h: 96, r: 16, d: 0.06 } },
  players: { steve: "Steve" },
  ground: { land: [3, 1, 2] },
  items: { gem: "mvp-rank" },
  draw: (t) => ({ sheet: <Pay t={t} />, blik: <Local name="BLIK">{null}</Local>, ideal: <Local name="iDEAL"><FontAwesomeIcon icon={faIdeal} style={{ fontSize: 70 }} /></Local>, ban: <Local name="Bancontact">{null}</Local>, eps: <Local name="EPS">{null}</Local>, tag: <Tag /> }),
  things: {
    sheet: { keys: [[0, { x: 506, y: 1090 }], [T.more - 0.6, { y: 2500, z: -3, rx: -30 }, { long: 18, ease: (x) => x * x }]], on: [-1, T.more + 1], shine: [0.6, T.pay] },
    gem: { keys: [[0, { x: 850, y: 1500, z: 2, s: 1.6 }], [T.more - 0.6, { x: 860, y: 1400, z: 1.6, s: 1.4 }, { long: 22 }]], sway: 42, float: 0.12 },
    land: { keys: [[0, { x: 506, y: 2400, s: 1.2 }], [T.more - 0.3, { y: 1640 }, { long: 18 }]], on: [T.more - 0.4], sway: 8 },
    steve: { keys: [[0, { x: 506, y: 2400, z: 0.1, s: 1.55 }], [T.more - 0.3, { y: 1640 }, { long: 18 }]], on: [T.more - 0.4], cheer: [T.more + 1], sway: 7 },
    tag: { keys: [[0, { x: 506, y: 2000, z: 0.3 }], [T.more - 0.3, { y: 1256 }, { long: 18 }]], on: [T.more - 0.4], shine: [T.more + 1.4] },
    blik: { keys: [[0, { x: -500, y: 880, z: 5, ry: -60 }], [T.more - 0.4, { x: 280, y: 830, z: 0, ry: 0 }, { long: 18 }]], on: [T.more - 0.5], shine: [T.more + 1] },
    ideal: { keys: [[0, { x: 1600, y: 880, z: 5, ry: 60 }], [T.more - 0.2, { x: 732, y: 830, z: 0, ry: 0 }, { long: 18 }]], on: [T.more - 0.3], shine: [T.more + 1.4] },
    ban: { keys: [[0, { x: -500, y: 1140, z: 5, ry: -60 }], [T.more, { x: 280, y: 1040, z: 0, ry: 0 }, { long: 18 }]], on: [T.more - 0.1], shine: [T.more + 1.8] },
    eps: { keys: [[0, { x: 1600, y: 1140, z: 5, ry: 60 }], [T.more + 0.2, { x: 732, y: 1040, z: 0, ry: 0 }, { long: 18 }]], on: [T.more + 0.1], shine: [T.more + 2.2] },
  },
  camera: [
    [0, { ax: 506, ay: 1080, x: -34, y: 120, yaw: 8, pitch: 3 }, { yaw: -0.055 }],
    [T.more - 0.6, { yaw: -9, pitch: 4 }, { yaw: 0.06, long: 26 }],
  ],
  hits: [T.pay, T.more],
  cues: [
    ...T.pick.slice(1).map((at) => ({ at, sound: "toggle" as const, event: "another way to pay", gain: -4 })),
    { at: T.pay, sound: "chime", event: "paid", gain: -2 },
    { at: T.more - 0.5, to: T.more + 0.8, sound: "whoosh", event: "the local ones", gain: -3 },
    { at: T.more + 1, sound: "thud", event: "they stand", gain: -6 },
  ],
});

export const short11 = shortOf({
  id: "short-11-payments",
  hook: ["Let players pay", "their way."],
  open: openingOf({
    window: [[0, { x: 506, y: 1164, ry: -5 }]],
    faces: { visa: { w: 330, h: 210, r: 28 }, gpay: { w: 330, h: 210, r: 28 }, apple: { w: 330, h: 210, r: 28 } },
    draw: () => Object.fromEntries(([["visa", faCcVisa], ["gpay", faGooglePay], ["apple", faApplePay]] as const).map(([name, icon]) => [name, <Panel key={name} r={28} bg="linear-gradient(150deg, #3b1a6b, #170a2e)" hot={0.8}><div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}><FontAwesomeIcon icon={icon} style={{ fontSize: name === "visa" ? 116 : 140 }} /></div></Panel>])),
    things: {
      visa: { keys: [[0, { x: 290, y: 1590, z: 2, rz: 5, s: 0.7 }], [6, { x: 250, rz: 8 }, { pop: true }]], float: 0.08, shine: [1.4] },
      gpay: { keys: [[0, { x: 530, y: 1580, z: 2, rz: 0, s: 0.7 }], [6, { y: 1560 }, { pop: true }]], float: 0.1, shine: [2.4] },
      apple: { keys: [[0, { x: 770, y: 1590, z: 2, rz: -5, s: 0.7 }], [6, { x: 810, rz: -8 }, { pop: true }]], float: 0.12, shine: [3.4] },
    },
    camera: [[0, { ax: 506, ay: 1100, y: 140, x: -34, yaw: -12, pitch: 4 }, { yaw: 0.07 }]],
  }),
  body: [
    {
      id: "the checkout",
      ...pay,
      long: 30,
      way: { kind: "through", spot: { x: 700, y: 1350 }, solid: true },
      says: [{ rows: ["Steve picks", "how to pay."] }, { rows: ["Local methods", "work too."], sub: "Depends on your Stripe and country.", at: T.more }],
    },
  ],
  setup: { ...SETUPS[1], way: { kind: "whip", dir: 1 } },
  out: { kind: "fall" },
});
