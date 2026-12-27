import * as THREE from "three";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faBox, faCheck, faEyeSlash } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import type { Product } from "../core/store";
import { f, flex, shortOf, useT, type Scene } from "../brand/kit";
import { flight, glow, px, shine, stand, sway, v3, wire, type Leg } from "../brand/set";
import { pageHigh, StorePage } from "../brand/shop";
import { roomOf, Space } from "../brand/space";
import { Button, HAIR, ItemArt, Mono, Panel, TEAL, type ItemId } from "../brand/ui";
import { rendererOf } from "../gl/engine";
import { aim } from "../gl/orbit";
import { decay, go, pop, SURGE } from "../kit/ease";
import { product } from "../parts/demo";

// Four packages of another store run through a gate of light, and on its other side they are products of a quickshop store.
const PASS = [f(2.25), f(3.25), f(4.25), f(5.25)];
const T = { set: f(1), after: f(6.25), ready: [f(7.5), f(8), f(8.5), f(9)], near: f(10), last: f(12) };
const PACKS = ([["vip", "vip-rank"], ["mvp", "mvp-rank"], ["legend", "legend-rank"], ["key_epic", "epic-key"]] as const).map(([id, item]) => ({ item: item as ItemId, name: product(id).name, price: product(id).priceLabel }));
const ROW = { w: 868, h: 208, r: 42 };
const Y = [716, 940, 1164, 1388];
// How far the products stand from where the packages were, with the gate half way.
const WAY = 15;
const GATE = WAY / 2;
const LONG = f(1.9);
const old = ["o0", "o1", "o2", "o3"] as const;
const fresh = ["n0", "n1", "n2", "n3"] as const;

const room = roomOf(
  { ...(Object.fromEntries(old.map((k) => [k, { ...ROW, r: 20, still: true }])) as Record<(typeof old)[number], typeof ROW & { still: boolean }>), ...(Object.fromEntries(fresh.map((k) => [k, ROW])) as Record<(typeof fresh)[number], typeof ROW>) },
  ({ scene, camera, card }) => {
    rendererOf().localClippingEnabled = true;
    scene.fog = new THREE.Fog("#050507", 22, 60);
    const x0 = px(506, 0).x;
    const cut = { before: new THREE.Plane(v3(-1, 0, 0), x0 + GATE), after: new THREE.Plane(v3(1, 0, 0), -(x0 + GATE)) };
    const pairs = old.map((k, i) => {
      const [a, b] = [card(k), card(fresh[i])];
      for (const m of [a.front, a.body]) m.clippingPlanes = [cut.before];
      for (const m of [b.front, b.body]) m.clippingPlanes = [cut.after];
      return { a, b };
    });
    // The gate: a thin line of light with a curtain around it, standing across the way.
    const line = wire(new THREE.LineCurve3(v3(x0 + GATE, -9, 0), v3(x0 + GATE, 3.7, 0)), { r: 0.045, colour: "#d8b4fe", long: 0.5 });
    const curtain = glow(6, 20, "#9d4bff", 0.6, 1.8);
    const sheet = glow(16, 22, "#8b3ff0", 0.5, 1.6);
    sheet.material.side = THREE.DoubleSide;
    const sparks = pairs.map(() => glow(7, 5, "#d8b4fe", 0, 1.8));
    const back = glow(30, 22, "#7c2fe0", 0.3, 2.1);
    scene.add(back, curtain, sheet, line, ...pairs.flatMap(({ a, b }) => [a, b]), ...sparks);
    const legs: Leg[] = [
      { at: -20, to: { at: v3(0, 0, 0), dist: 18.4, yaw: -36, pitch: 9, roll: -3, x: 0, y: 0 }, by: { yaw: 1.15, dist: -0.003, roll: 0.06 } },
      { at: T.set - 4, to: { at: v3(GATE, 0, 0), dist: 19.4, yaw: 30, pitch: 5, roll: 0, x: 0, y: 0 }, by: { yaw: -0.72, dist: -0.0016 }, long: 20 },
      { at: T.after - 6, to: { at: v3(WAY, 0, 0), dist: 16.9, yaw: 20, pitch: 5, roll: 0, x: 0, y: 0 }, by: { yaw: -0.85, dist: -0.001 }, long: 20 },
      { at: T.near - 3, to: { at: v3(WAY, 0, 0), dist: 16.7, yaw: -17, pitch: -3, roll: 0, x: 0, y: 0 }, by: { yaw: 0.9, dist: -0.0016 }, long: 18 },
      { at: T.last - 3, to: { at: v3(WAY, 0, 0), dist: 16.5, yaw: 15, pitch: 5, roll: 0, x: 0, y: 0 }, by: { yaw: -0.95, dist: -0.002 }, long: 18 },
    ];
    return {
      pose: (t) => {
        const o = flight(t, legs);
        aim(camera, o);
        pairs.forEach(({ a, b }, i) => {
          // Slow off the mark, fastest in the light, and a long way to stop.
          const p = go(t, PASS[i] - LONG / 2, LONG, (x) => (x < 0.5 ? 0.5 * (2 * x) ** 2.4 : 1 - 0.5 * (2 - 2 * x) ** 2.8));
          const through = Math.exp(-(((p - 0.5) * 5) ** 2));
          // They have only just been put on the pile when the film begins.
          const put = go(t, -15 + 5 * i, 14);
          const lift = decay(t, T.ready[i], 14);
          const at = { x: x0 + WAY * p + (p < 0.02 ? 0.12 * Math.sin(t * 0.13 + i * 2) : 0), y: px(0, Y[i]).y, z: 0.5 * Math.sin(t * 0.09 + i * 2) * (1 - p) + 0.9 * through + 0.9 * lift + 9 * (1 - put), ry: 16 * through, rx: -5 * lift };
          stand(a, at);
          stand(b, at);
          a.visible = p < 0.8;
          b.visible = p > 0.2;
          a.front.own.value = 0.8 + 0.12 * through;
          b.front.own.value = 0.92 + 0.4 * through + 0.3 * lift;
          shine(b, t, [PASS[i] + 12, T.ready[i], T.near + 2 * i, T.last + 2 * i]);
          sparks[i].position.set(x0 + GATE, at.y, at.z + 0.3);
          sparks[i].power.value = 0.8 * through * (p > 0.02 && p < 0.98 ? 1 : 0);
        });
        const on = go(t, T.set - 6, 14);
        const run = Math.max(...PASS.map((k) => decay(t, k - 4, 18)));
        line.drawn.value = Math.max(0.001, on);
        line.at.value = ((t * 0.045) % 1.4) - 0.2;
        line.rest.value = 0.9 + 0.8 * run;
        curtain.position.set(x0 + GATE, -2.4, -0.4);
        curtain.power.value = (0.34 + 0.4 * run) * on;
        stand(sheet, { x: x0 + GATE, y: 0, z: 0, ry: 90 });
        sheet.power.value = (0.3 + 0.3 * run) * on;
        back.position.set(o.at.x + 4 * Math.sin(t * 0.08), 0.2, -7);
        back.power.value = 0.34 + 0.25 * Math.max(...T.ready.map((k) => decay(t, k, 18)));
        return { focus: o.dist, aperture: 0.06, x: o.x, y: o.y, bloom: 0.08 + 0.1 * run };
      },
    };
  },
);

const Tick: React.FC<{ p: number }> = ({ p }) => (
  <span style={{ width: 56, height: 56, borderRadius: "50%", flex: "none", display: "grid", placeItems: "center", background: "#4ade80", color: "#050507", fontSize: 28, transform: `scale(${p.toFixed(3)})` }}>
    <FontAwesomeIcon icon={faCheck} />
  </span>
);
const Old: React.FC<{ i: number }> = ({ i }) => (
  <div style={{ position: "absolute", inset: 0, background: "#232329", borderRadius: 20, boxShadow: "inset 0 0 0 2px rgba(255,255,255,.08)", display: "flex", alignItems: "center", gap: 36, padding: "0 48px 0 42px", color: "#a4a5ad", fontFamily: flex }}>
    <span style={{ flex: "none", width: 132, height: 132, borderRadius: 16, background: "#33343b", display: "grid", placeItems: "center" }}>
      <FontAwesomeIcon icon={faBox} style={{ fontSize: 62, height: 62 }} color="#6d6f79" />
    </span>
    <span style={{ flex: 1, fontSize: 62, fontWeight: 520, letterSpacing: "-0.035em" }}>{PACKS[i].name}</span>
    <span style={{ fontSize: 54, fontWeight: 480, letterSpacing: "-0.035em" }}>{PACKS[i].price}</span>
  </div>
);

const Switch: React.FC = () => {
  const t = useT();
  return (
    <Space
      room={room}
      faces={{
        ...(Object.fromEntries(old.map((k, i) => [k, <Old key={k} i={i} />])) as Record<(typeof old)[number], React.ReactNode>),
        ...(Object.fromEntries(
          fresh.map((k, i) => {
            const on = pop(t, T.ready[i], 12);
            return [
              k,
              <Panel key={k} r={42} hot={0.35 + 0.5 * on}>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 32, padding: "0 40px 0 38px" }}>
                  <ItemArt id={PACKS[i].item} h={142} />
                  <span style={{ flex: 1, fontSize: 58, fontWeight: 620, letterSpacing: "-0.05em", whiteSpace: "nowrap" }}>{PACKS[i].name}</span>
                  <span style={{ fontSize: 66, fontWeight: 620, letterSpacing: "-0.05em", color: "#d8b4fe" }}>{PACKS[i].price}</span>
                  <Tick p={on} />
                </div>
              </Panel>,
            ];
          }),
        ) as Record<(typeof fresh)[number], React.ReactNode>),
      }}
    />
  );
};

export const switching: Scene = {
  Act: Switch,
  hits: [...PASS, ...T.ready, T.near, T.last],
  cues: [
    { at: T.set - 4, to: T.set + 10, sound: "whoosh", event: "the camera swings to the gate", gain: -4 },
    ...PASS.map((at, i) => ({ at: at - 8, to: at + 8, sound: "sweep" as const, event: `package ${i + 1} runs through the light`, gain: -3 })),
    ...PASS.map((at, i) => ({ at: at + 8, sound: "pop" as const, event: `it is product ${i + 1} of the store`, gain: -4 })),
    ...T.ready.map((at, i) => ({ at, sound: i < 3 ? ("tick" as const) : ("chime" as const), event: `package ${i + 1} is over`, gain: -4 })),
    ...[T.near, T.last].map((at) => ({ at: at - 3, to: at + 12, sound: "whoosh" as const, event: "the camera comes around", gain: -8 })),
  ],
};

// What came over is hidden until its owner has added a command to each. Then one press shows all of it, and the list turns over: its other side is the open store.
const S = { type: [f(1), f(2), f(3), f(4)], bar: f(4.5), press: f(6), shown: [f(6.5), f(6.9), f(7.3), f(7.7)], turn: f(9), cards: [f(9.75), f(10.25), f(10.75), f(11.25)], near: f(12.25) };
const RUNS = ["lp user {player} parent add vip", "lp user {player} parent add mvp", "lp user {player} parent add legend", "crate give {player} epic 1"];
const ENTRY = { w: 868, h: 186, r: 40 };
const LIST = [700, 897, 1094, 1291];
const CARD = 176;
const HEAD = 76;
const STORE = { w: 868, h: pageHigh(2, CARD, HEAD), r: 48 };
const entries = ["e0", "e1", "e2", "e3"] as const;
const shelf = roomOf({ ...(Object.fromEntries(entries.map((k) => [k, ENTRY])) as Record<(typeof entries)[number], typeof ENTRY>), bar: { w: 868, h: 128, r: 40, d: 0.2 }, store: STORE }, ({ scene, camera, card }) => {
  const list = entries.map((k) => card(k));
  const [bar, store] = [card("bar"), card("store")];
  const back = glow(26, 24, "#7c2fe0", 0.4, 2.1);
  const teal = glow(20, 20, "#0f9f84", 0, 2.1);
  scene.add(back, teal, ...list, bar, store);
  const x = px(506, 0).x;
  const legs = sway([0, f(2.5), S.press - 3, S.turn, S.near], { dist: 16.8, yaw: 16, side: -1 });
  return {
    pose: (t) => {
      const o = flight(t, legs);
      aim(camera, o);
      const press = decay(t, S.press, 12);
      const turn = go(t, S.turn - 4, 18, SURGE);
      const front = turn < 0.5;
      const deep = 2.4 * Math.sin(Math.PI * turn);
      list.forEach((e, i) => {
        const on = decay(t, S.shown[i], 16);
        const typing = go(t, S.type[i] - 3, 6) * (1 - go(t, S.type[i] + 12, 8));
        e.visible = front;
        stand(e, { x, y: px(0, LIST[i]).y, z: 0.6 * typing + 0.7 * on + deep, ry: 180 * turn, rx: -5 * on });
        e.front.own.value = 0.62 + 0.2 * typing + 0.32 * go(t, S.shown[i], 8) + 0.4 * on;
        shine(e, t, [S.type[i], S.shown[i]]);
      });
      const come = go(t, S.bar - 5, 14, SURGE);
      bar.visible = come > 0 && front;
      stand(bar, { x, y: px(0, 1456).y - 4 * (1 - come), z: 0.8 - 3 * (1 - come) - 0.25 * press + deep, rx: 50 * (1 - come), ry: 180 * turn });
      shine(bar, t, [S.bar + 5, S.press]);
      store.visible = !front;
      stand(store, { x, y: px(0, 1074).y, z: deep, ry: 180 * turn - 180 });
      shine(store, t, [S.turn + 10, S.cards[3], S.near + 2]);
      back.position.set(4 * Math.sin(t * 0.09), 0.2, -5);
      back.power.value = 0.34 + 0.3 * Math.max(press, ...S.shown.map((k) => decay(t, k, 16)));
      teal.position.set(-3 * Math.sin(t * 0.08), -1, -4.5);
      teal.power.value = 0.34 * go(t, S.turn + 4, 12);
      return { focus: o.dist, aperture: 0.06, x: o.x, y: o.y, bloom: 0.08 };
    },
  };
});
const four = (list: Product[]) => ["prod_vip", "prod_mvp", "prod_legend", "prod_key_epic"].map((id) => ({ ...list.find((p) => p.id === id)!, compareAtLabel: null }));

const Shelf: React.FC = () => {
  const t = useT();
  return (
    <Space
      room={shelf}
      faces={{
        ...(Object.fromEntries(
          entries.map((k, i) => {
            const on = go(t, S.shown[i], 9);
            const away = go(t, S.shown[i] - 4, 5, (x) => x);
            const typed = RUNS[i].slice(0, Math.round(RUNS[i].length * go(t, S.type[i], 11, (x) => x)));
            return [
              k,
              <Panel key={k} r={40} hot={0.2 + 0.7 * on}>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 28, padding: "0 32px" }}>
                  <ItemArt id={PACKS[i].item} h={118} style={{ opacity: 0.55 + 0.45 * on }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 74 }}>
                      <span style={{ fontSize: 54, fontWeight: 620, letterSpacing: "-0.05em", whiteSpace: "nowrap" }}>{PACKS[i].name}</span>
                      <span style={{ position: "relative", width: 230, height: 66, flex: "none" }}>
                        <span style={{ position: "absolute", right: 0, top: 0, height: 66, padding: "0 22px", borderRadius: 33, background: "rgba(255,255,255,.09)", display: "flex", alignItems: "center", gap: 12, fontSize: 36, fontWeight: 540, letterSpacing: "-0.03em", color: "rgba(255,255,255,.72)", opacity: 1 - away, transform: `translateY(${(-20 * away).toFixed(1)}px)` }}>
                          <FontAwesomeIcon icon={faEyeSlash} style={{ fontSize: 32, height: 32 }} />
                          Hidden
                        </span>
                        <span style={{ position: "absolute", right: 0, top: 0, lineHeight: "66px", fontSize: 58, fontWeight: 620, letterSpacing: "-0.05em", color: "#d8b4fe", opacity: Math.min(1, on * 2), transform: `translateY(${(40 * (1 - on)).toFixed(1)}px)` }}>{PACKS[i].price}</span>
                      </span>
                    </div>
                    <div style={{ height: 66, borderRadius: 18, display: "flex", alignItems: "center", padding: "0 18px", marginTop: 6, background: "#050507", boxShadow: `inset 0 0 0 2px ${t >= S.type[i] - 3 && t < S.type[i] + 14 ? "rgba(168,85,247,.8)" : HAIR}` }}>
                      <Mono size={32} colour={TEAL} style={{ letterSpacing: "-0.045em" }}>{typed}</Mono>
                    </div>
                  </div>
                </div>
              </Panel>,
            ];
          }),
        ) as Record<(typeof entries)[number], React.ReactNode>),
        bar: (
          <Panel r={42} hot={0.6}>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px 0 46px" }}>
              <span style={{ fontSize: 48, fontWeight: 540, letterSpacing: "-0.035em" }}>4 selected</span>
              <Button kind="violet" size={50} press={decay(t, S.press, 12)} style={{ width: 270, height: 92, borderRadius: 26 }}>Show</Button>
            </div>
          </Panel>
        ),
        store: <StorePage rows={2} card={CARD} head={HEAD} at={S.cards} products={four} />,
      }}
    />
  );
};

export const short03 = shortOf({
  id: "short-03-switch",
  note: "Import is free.",
  out: { kind: "turn", dir: -1 },
  parts: [
    {
      id: "import",
      ...switching,
      at: 0,
      says: [
        { rows: ["Selling on Tebex", "or CraftingStore?"], out: 5 },
        { rows: ["Bring your packages", "with you."], at: 5.8, size: 96 },
      ],
    },
    {
      id: "commands",
      Act: Shelf,
      at: 14,
      way: { kind: "crane", dir: 1 },
      says: [{ rows: ["Add your commands.", "Press Show."], size: 98 }],
      hits: [...S.type, S.press, ...S.shown, S.turn + 6, ...S.cards, S.near],
      cues: [
        ...S.type.flatMap((at) => [0, 4, 8].map((d) => ({ at: at + d, sound: "key" as const, event: "a command is typed", gain: -5 }))),
        { at: S.bar, sound: "thud", event: "the bar comes up", gain: -7 },
        { at: S.press, sound: "click", event: "Show", gain: -1 },
        ...S.shown.map((at, i) => ({ at, sound: i < 3 ? ("tick" as const) : ("chime" as const), event: `product ${i + 1} is on sale`, gain: -3 })),
        { at: S.turn - 4, to: S.turn + 12, sound: "whoosh", event: "the list turns over and is the store", gain: -2, duck: 1.5 },
        ...S.cards.map((at) => ({ at, sound: "pop" as const, event: "a product comes up in the store", gain: -7 })),
        { at: S.near - 3, to: S.near + 12, sound: "whoosh", event: "the camera comes around", gain: -8 },
      ],
    },
  ],
});
