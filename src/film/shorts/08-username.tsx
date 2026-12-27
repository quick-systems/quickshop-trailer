import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faCheck } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { Arrow, f, shortOf, useT, type Scene } from "../brand/kit";
import { faceFile, playerOf, type PlayerName } from "../brand/players";
import { flight, glow, itemOf, pin, px, shine, stand, v3, type Leg } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { ART, Button, GREEN, HAIR, ItemArt, itemFile, Paid, Panel } from "../brand/ui";
import { loaded } from "../gl/pictures";
import { aim } from "../gl/orbit";
import { clamp01, decay, go, mix, pop, SURGE } from "../kit/ease";

// Five keys hang in front of the checkout, and with every one that goes down a letter of the name stands in the field.
// Then they drop away, the order is paid, the card turns over, and the item comes out of it.
const NAME = "Steve";
const KEYS = [-8, f(1), f(2), f(3), f(4)];
const T = { out: f(5), ready: f(6), pay: f(7.5), done: f(8.4), gem: f(10), near: f(11.5), last: f(13.5) };
const CARD = { w: 868, h: 800, r: 52 };
// The field on the card, in px of the card.
const FIELD = { y: 340, h: 156 };
const HOME = px(506, 1070);
const keys = ["k0", "k1", "k2", "k3", "k4"] as const;
const KEY = { w: 148, h: 148, r: 36, d: 0.5, dense: 2.4 };

const checkout = roomOf(
  { form: { ...CARD, dense: 2.4 }, paid: { ...CARD, dense: 2 }, k0: KEY, k1: KEY, k2: KEY, k3: KEY, k4: KEY },
  ({ scene, camera, card, map, picture }) => {
    const form = card("form", { back: map("paid") });
    const caps = keys.map((k) => card(k));
    const gem = itemOf(picture("gem"), ART["mvp-rank"]);
    const halo = glow(13, 11, "#a855f7", 0, 2.1);
    const under = glow(13, 5, "#a855f7", 0, 2.1);
    const back = glow(26, 24, "#7c2fe0", 0.34, 2.1);
    scene.add(back, form, under, halo, gem, ...caps);
    const legs: Leg[] = [
      { at: -20, to: { at: v3(-0.4, -1.2, 0), dist: 14.2, yaw: -27, pitch: 12, roll: -3, x: 0, y: 40 }, by: { yaw: 0.5, pitch: -0.05, dist: 0.0006, roll: 0.05 } },
      { at: T.out - 3, to: { at: v3(0, 0, 0), dist: 16.8, yaw: 15, pitch: 5, roll: 0, x: 0, y: 0 }, by: { yaw: -0.75, dist: -0.0012 }, long: 17 },
      { at: T.done - 4, to: { at: v3(0, 0, 0), dist: 16.8, yaw: -14, pitch: -3, roll: 0, x: 0, y: 0 }, by: { yaw: 0.72, dist: -0.0012 }, long: 20 },
      { at: T.near - 4, to: { at: v3(-0.34, -0.5, 0), dist: 16.3, yaw: 18, pitch: 7, roll: 0, x: -34, y: 50 }, by: { yaw: -0.9, dist: -0.0016 }, long: 18 },
      { at: T.last - 4, to: { at: v3(-0.34, -0.5, 0), dist: 16.3, yaw: -16, pitch: 4, roll: 0, x: -34, y: 50 }, by: { yaw: 0.9, dist: -0.002 }, long: 18 },
    ];
    const up = (CARD.h / 2 - 250) / 100;
    return {
      pose: (t) => {
        const o = flight(t, legs);
        aim(camera, o);
        const press = decay(t, T.pay, 12);
        const turn = go(t, T.done, 22, SURGE);
        const typed = Math.max(...KEYS.map((k) => decay(t, k, 12)));
        const push = decay(t, T.gem, 14);
        stand(form, { x: HOME.x, y: HOME.y, z: -0.4 * press + 1.4 * Math.sin(Math.PI * turn) - 0.3 * push, ry: 180 * turn, rx: 4 * press - 1.2 * typed });
        shine(form, t, [KEYS[1], KEYS[3], T.ready + 4]);
        // One key after the other goes down; at the end they drop out of the picture.
        const drop = (i: number) => go(t, T.out - 5 + 1.5 * i, 12, (x) => x * x);
        caps.forEach((cap, i) => {
          const down = Math.min(1, decay(t, KEYS[i], 13) * 1.4) * (t >= KEYS[i] - 3 ? 1 : 0);
          const d = drop(i);
          cap.visible = d < 1;
          stand(cap, { x: HOME.x + (i - 2) * 1.5, y: px(0, 1362).y + 0.05 * Math.sin(t * 0.14 + i) - 7 * d, z: 1.5 - 0.7 * down + 1.5 * d, rx: -16 + 60 * d, rz: (i - 2) * 9 * d, s: 0.94 });
          cap.front.own.value = 0.85 + 0.9 * down;
          cap.body.rim.value = 0.4 + 0.9 * down;
        });
        const now = KEYS.filter((k) => t >= k).length - 1;
        under.position.set(HOME.x + (now - 2) * 1.5, px(0, 1362).y, 1);
        under.power.value = 0.8 * decay(t, KEYS[now], 14) * (1 - go(t, T.out - 5, 8));
        // The item comes off the card as a thing of its own and stays in front of it.
        const come = pop(t, T.gem, 16);
        gem.visible = t >= T.gem - 1;
        stand(gem, { x: HOME.x, y: HOME.y + up + 0.12 * Math.sin(t * 0.12) * come, z: mix(0.3, 1.7, come), ry: 400 * go(t, T.gem, 30) + 26 * Math.sin((t - T.gem) * 0.07), rx: 8 * come, s: mix(2.4, 3.1, come) });
        halo.position.set(HOME.x, HOME.y + up, 0.2);
        halo.power.value = 0.5 * come + 0.9 * push;
        back.position.set(3 * Math.sin(t * 0.07), 0, -4);
        back.power.value = 0.34 + 0.6 * decay(t, T.done + 8, 24);
        return { focus: o.dist - 0.6, aperture: 0.06, x: o.x, y: o.y, bloom: 0.07 };
      },
    };
  },
  { pictures: { gem: itemFile("mvp-rank") } },
);

const Checkout: React.FC = () => {
  const t = useT();
  const n = KEYS.filter((k) => t >= k).length;
  const ready = go(t, T.ready - 3, 8);
  const out = t >= T.gem - 1;
  return (
    <Space
      room={checkout}
      faces={{
        form: (
          <Panel r={52}>
            <div style={{ position: "absolute", left: 52, right: 56, top: 46, height: 170, display: "flex", alignItems: "center", gap: 36 }}>
              <ItemArt id="mvp-rank" h={164} />
              <div style={{ flex: 1, fontSize: 72, fontWeight: 620, letterSpacing: "-0.05em" }}>MVP rank</div>
              <div style={{ fontSize: 68, fontWeight: 600, letterSpacing: "-0.05em", color: "#d8b4fe" }}>$9.99</div>
            </div>
            <div style={{ position: "absolute", left: 52, right: 52, top: 250, height: 2, background: HAIR }} />
            <div style={{ position: "absolute", left: 54, top: 276, fontSize: 44, fontWeight: 480, letterSpacing: "-0.02em", color: "rgba(255,255,255,.66)" }}>Minecraft username</div>
            <div style={{ position: "absolute", left: 52, right: 52, top: FIELD.y, height: FIELD.h, borderRadius: 38, background: "#131318", boxShadow: "inset 0 0 0 3px #a855f7, 0 0 60px rgba(168,85,247,.25)", display: "flex", alignItems: "center", padding: "0 44px", boxSizing: "border-box", fontSize: 96, fontWeight: 580, letterSpacing: "-0.045em" }}>
              {NAME.slice(0, n)}
              <span style={{ width: 6, height: 98, marginLeft: 10, borderRadius: 3, background: "#c084fc", opacity: t > T.pay ? 0 : 1 }} />
            </div>
            <Button size={56} press={decay(t, T.pay, 12)} style={{ position: "absolute", left: 52, right: 52, top: 580, height: 160, borderRadius: 40, opacity: 0.09 + 0.91 * ready }}>
              Continue to payment <Arrow size={44} />
            </Button>
          </Panel>
        ),
        paid: (
          <Panel r={52} hot={1}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 120, display: "grid", placeItems: "center" }}>
              <ItemArt id="mvp-rank" h={260} style={{ opacity: out ? 0 : 1 }} />
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 64, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 22, fontSize: 80, fontWeight: 620, letterSpacing: "-0.055em", whiteSpace: "nowrap" }}>
                <span style={{ width: 76, height: 76, borderRadius: "50%", background: GREEN, color: "#050507", fontSize: 38, display: "grid", placeItems: "center", flex: "none" }}>
                  <FontAwesomeIcon icon={faCheck} />
                </span>
                Checkout complete
              </div>
              <div style={{ fontSize: 50, fontWeight: 450, letterSpacing: "-0.025em", lineHeight: 1.22, color: "rgba(255,255,255,.66)", marginTop: 16, textAlign: "center" }}>
                Your items will be
                <br />
                delivered in-game.
              </div>
            </div>
          </Panel>
        ),
        ...(Object.fromEntries(
          keys.map((k, i) => [
            k,
            <Panel key={k} r={36} bg="#1a1822" hot={t >= KEYS[i] ? 0.9 : 0.25}>
              <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 84, fontWeight: 600, letterSpacing: "-0.04em", color: t >= KEYS[i] ? "#fff" : "rgba(255,255,255,.72)" }}>{NAME[i].toUpperCase()}</div>
            </Panel>,
          ]),
        ) as Record<(typeof keys)[number], React.ReactNode>),
      }}
    />
  );
};

export const checkingOut: Scene = {
  Act: Checkout,
  hits: [...KEYS.slice(1), T.pay, T.done + 8, T.gem, T.near, T.last],
  cues: [
    ...KEYS.slice(1).map((at, i) => ({ at, sound: "key" as const, event: `the letter ${NAME[i + 1]}`, gain: -1 })),
    { at: T.out - 3, to: T.out + 12, sound: "whoosh", event: "the keys drop away", gain: -3 },
    { at: T.ready, sound: "toggle", event: "the button lights up", gain: -5 },
    { at: T.pay, sound: "click", event: "Continue to payment", gain: -1 },
    { at: T.done, to: T.done + 14, sound: "whoosh", event: "the card turns over", gain: -5 },
    { at: T.done + 8, sound: "chime", event: "Checkout complete", gain: -4, duck: 1.5 },
    { at: T.gem, sound: "pop", event: "the item comes off the card", gain: -4 },
    ...[T.near, T.last].map((at) => ({ at: at - 4, to: at + 14, sound: "whoosh" as const, event: "the camera comes around", gain: -7 })),
  ],
};

// The item runs along everybody who is on the server. They look after it, and it stops at the one whose name was typed.
const ROW: readonly PlayerName[] = ["Alex", "Kai", "Zuri", "Steve"];
const ME = 3;
const GAP = 3.7;
const TALL = 2.72;
const G = { pass: [f(0.75), f(2), f(3.25)], land: f(4.5), side: f(6.5), front: f(8.5), last: f(10.25) };
const FOOT = px(0, 1312).y;
const tags = ["t0", "t1", "t2", "t3"] as const;
const TAG = { w: 250, h: 92, r: 20, d: 0.08, dense: 2.4 };
const street = roomOf(
  { t0: TAG, t1: TAG, t2: TAG, t3: TAG, mvp: { ...TAG, w: 420, h: 104 }, order: { w: 868, h: 196, r: 42 } },
  ({ scene, camera, card, picture }) => {
    const crowd = ROW.map((name) => playerOf(name, name === "Steve" ? undefined : picture(name)));
    const names = tags.map((k) => card(k));
    const [mvp, order] = [card("mvp"), card("order")];
    const gem = itemOf(picture("gem"), ART["mvp-rank"]);
    const trail = glow(7, 1.6, "#a855f7", 0, 1.8);
    const halo = glow(9, 12, "#a855f7", 0, 2.1);
    const back = glow(34, 20, "#7c2fe0", 0.34, 2.1);
    scene.add(back, halo, trail, ...crowd, ...names, mvp, order, gem);
    const at = (i: number) => (i - ME) * GAP - 0.34;
    const [from, to] = [at(0) - 2.6, at(ME)];
    // Where the item is: past everybody at an even pace, a little slower at the end.
    const run = (t: number) => {
      const stops = [[-20, from - 5], ...G.pass.map((k, i) => [k, at(i)]), [G.land, to]] as const;
      const n = Math.max(0, stops.findIndex(([k], i) => t < (stops[i + 1]?.[0] ?? 1e9) && t >= k));
      if (n >= stops.length - 1) return to;
      const [[a, x], [b, y]] = [stops[n], stops[n + 1]];
      return mix(x, y, clamp01((t - a) / (b - a)));
    };
    const legs: Leg[] = [
      { at: G.land - 4, to: { at: v3(to, 0, 0), dist: 15.6, yaw: -10, pitch: 5, roll: 0, x: -34, y: 0 }, by: { yaw: 0.3, dist: -0.0016 } },
      { at: G.side - 4, to: { at: v3(to, 0, 0), dist: 16.6, yaw: 50, pitch: 7, roll: 0, x: -34, y: 0 }, by: { yaw: -0.4, dist: -0.0016 }, long: 22 },
      { at: G.front - 4, to: { at: v3(to, 0, 0), dist: 15.6, yaw: 8, pitch: 2, roll: 0, x: -34, y: 0 }, by: { yaw: -0.8, dist: -0.0018 }, long: 22 },
      { at: G.last - 4, to: { at: v3(to, 0, 0), dist: 16.4, yaw: 36, pitch: 9, roll: 0, x: -34, y: 0 }, by: { yaw: -0.6, dist: -0.0018 }, long: 20 },
    ];
    return {
      floor: FOOT,
      gloss: 0.35,
      pose: (t) => {
        const x = run(t);
        const follow = { at: v3(run(t - 5) * 0.75 + run(t + 6) * 0.25, 0, 0), dist: 16.2, yaw: -19 + 0.12 * t, pitch: 6, roll: 0, x: -20, y: 0 };
        const got = t >= G.land;
        const o = got ? flight(t, [{ at: -20, to: { ...follow, at: v3(to, 0, 0), yaw: -19 + 0.12 * G.land }, by: { yaw: 0.12 } }, ...legs]) : follow;
        if (!got) o.at.x = mix(o.at.x, to, go(t, G.land - 8, 8, (p) => p));
        aim(camera, o);
        const hit = decay(t, G.land, 18);
        crowd.forEach((p, i) => {
          const mine = i === ME;
          const see = clamp01(1 - Math.abs(x - at(i)) / 5);
          const cheer = mine ? 0 : Math.sin(Math.PI * clamp01((t - G.front - 3 * i) / 12));
          const hop = mine ? 0.35 * Math.max(...[G.land, G.front, G.last].map((k) => Math.sin(Math.PI * clamp01((t - k) / 12)))) : 0.35 * cheer;
          stand(p, { x: at(i), y: FOOT + hop, z: mine ? 0.3 * go(t, G.land, 10) : 0, ry: mine && got ? 360 * go(t, G.land, 18, SURGE) : 0, s: TALL });
          const look = Math.atan2(x - at(i), 3.4) * (got ? 1 : 0.4 + 0.6 * see);
          p.head.rotation.y = mine && got ? 0.1 * Math.sin(t * 0.1) : look;
          p.head.rotation.x = 0.06 * Math.sin(t * 0.09 + i);
          const wave = mine ? (got ? pop(t, G.land, 10) * (0.86 + 0.14 * Math.sin(t * 0.5)) : 0) : cheer;
          p.armL.rotation.z = -2.6 * wave - 0.05 - 0.03 * Math.sin(t * 0.1 + i);
          p.armR.rotation.z = 2.6 * wave + 0.05 + 0.03 * Math.sin(t * 0.1 + i);
          p.light(mine ? 0.92 + 0.6 * hit : mix(0.92, 0.5, go(t, G.land, 12)), mine ? 0.35 * hit : 0);
          const over = { x: at(i), y: FOOT + 2 * TALL + 0.62 + hop + (mine && got ? 0.12 : 0), z: 0.2 };
          names[i].visible = !(mine && got);
          stand(names[i], { ...over, ry: 0.6 * o.yaw });
          names[i].front.own.value = got && !mine ? 0.5 : 0.94;
          if (mine) {
            mvp.visible = got;
            stand(mvp, { ...over, y: over.y + 0.1, ry: 0.8 * o.yaw + 360 * go(t, G.land, 16, SURGE), s: 0.6 + 0.4 * pop(t, G.land, 13) });
            shine(mvp, t, [G.land + 8, G.front, G.last]);
          }
        });
        gem.visible = t < G.land + 3;
        const into = go(t, G.land - 5, 7, (p) => p * p);
        stand(gem, { x, y: FOOT + TALL * 1.25 + 0.35 * Math.sin(t * 0.2), z: mix(2.6, 0.6, into), ry: 14 * t, rz: -10, s: mix(1.7, 0.5, into) });
        trail.position.set(x - 2.6, FOOT + TALL * 1.25 + 0.35 * Math.sin(t * 0.2), -0.9);
        trail.power.value = 0.9 * (1 - into);
        halo.position.set(to, FOOT + 3, -1.2);
        halo.power.value = 0.4 * go(t, G.land - 2, 8) + 1.2 * hit;
        pin(order, camera, o, { x: 506, y: 1412 + 5 * Math.sin(t * 0.09), depth: 13, ry: 9 * Math.sin(t * 0.07), rx: -5 });
        order.front.own.value = 0.94 + 0.5 * hit;
        shine(order, t, [...G.pass, G.land + 2, G.side, G.last]);
        back.position.set(o.at.x + 3 * Math.sin(t * 0.07), 0, -7);
        back.power.value = 0.34 + 0.4 * hit;
        return { focus: o.dist, aperture: 0.1, x: o.x, y: o.y, bloom: 0.08 + 0.1 * hit };
      },
    };
  },
  { pictures: { gem: itemFile("mvp-rank"), Alex: faceFile("Alex"), Kai: faceFile("Kai"), Zuri: faceFile("Zuri"), Steve: faceFile("Steve") }, wait: loaded },
);

const nameTag = (children: React.ReactNode, size: number, hot: number) => (
  <Panel r={20} bg="#0a0810" hot={hot}>
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 16, fontSize: size, fontWeight: 600, letterSpacing: "-0.035em" }}>{children}</div>
  </Panel>
);
const Street: React.FC = () => {
  const t = useT();
  const got = t >= G.land;
  return (
    <Space
      room={street}
      faces={{
        ...(Object.fromEntries(tags.map((k, i) => [k, nameTag(ROW[i], 52, 0)])) as Record<(typeof tags)[number], React.ReactNode>),
        mvp: nameTag(<><span style={{ color: "#c084fc" }}>MVP</span> Steve</>, 64, 1),
        order: <Paid name="MVP rank" who="for Steve" tone={got ? GREEN : "#d8b4fe"} right={got ? "Delivered" : "Paid"} hot={got ? 0.3 : 0.8} />,
      }}
    />
  );
};

export const short08 = shortOf({
  id: "short-08-username",
  out: { kind: "fall" },
  parts: [
    {
      id: "checkout",
      ...checkingOut,
      at: 0,
      says: [{ rows: ["No account.", "Just a username."] }],
    },
    {
      id: "street",
      Act: Street,
      at: 16,
      way: { kind: "whip", dir: 1 },
      says: [{ rows: ["It goes straight", "to Steve."] }],
      hits: [...G.pass, G.land, G.side, G.front, G.last],
      cues: [
        ...G.pass.map((at, i) => ({ at: at - 5, to: at + 8, sound: "whoosh" as const, event: `it passes ${ROW[i]}`, gain: -4, pan: 0.2 * (i - 1) })),
        { at: G.land, sound: "rankup", event: "Steve has it", gain: -1, duck: 2 },
        ...[G.side, G.front, G.last].map((at) => ({ at: at - 4, to: at + 14, sound: "whoosh" as const, event: "the camera comes around", gain: -7 })),
      ],
    },
  ],
});
