import * as THREE from "three";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faBox, faEyeSlash } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { f, flex, Headline, Quiet, useT, type Short } from "../brand/kit";
import { flight, glow, px, shine, stand, v3, wire, type Leg } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { Button, ItemArt, Panel, type ItemId } from "../brand/ui";
import { rendererOf } from "../gl/engine";
import { aim } from "../gl/orbit";
import { decay, go, mix, SURGE } from "../kit/ease";
import { product } from "../parts/demo";

// Three packages of another store run through a gate of light, and on its other side they are products of a quickshop store. One press shows them.
const PASS = [f(3), f(4), f(5)];
const T = { set: f(1.5), after: f(6.25), bar: f(7.5), press: f(9), shown: [f(9.5), f(10), f(10.5)], near: f(12), last: f(14) };
const PACKS = (["vip", "mvp", "legend"] as const).map((id) => ({ item: `${id}-rank` as ItemId, name: product(id).name, price: product(id).priceLabel }));
const ROW = { w: 868, h: 232, r: 42 };
const Y = [712, 976, 1240];
// How far the products stand from where the packages were, with the gate half way.
const WAY = 15;
const GATE = WAY / 2;
const LONG = f(1.9);
const old = ["o0", "o1", "o2"] as const;
const fresh = ["n0", "n1", "n2"] as const;

const room = roomOf(
  { ...(Object.fromEntries(old.map((k) => [k, { ...ROW, r: 20, still: true }])) as Record<(typeof old)[number], typeof ROW & { still: boolean }>), ...(Object.fromEntries(fresh.map((k) => [k, ROW])) as Record<(typeof fresh)[number], typeof ROW>), bar: { w: 868, h: 164, r: 42, d: 0.2 } },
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
    const bar = card("bar");
    // The gate: a thin line of light with a curtain around it, standing across the way.
    const line = wire(new THREE.LineCurve3(v3(x0 + GATE, -9, 0), v3(x0 + GATE, 3.7, 0)), { r: 0.045, colour: "#d8b4fe", long: 0.5 });
    const curtain = glow(6, 20, "#9d4bff", 0.6, 1.8);
    const sheet = glow(16, 22, "#8b3ff0", 0.5, 1.6);
    sheet.material.side = THREE.DoubleSide;
    const sparks = pairs.map(() => glow(7, 5, "#d8b4fe", 0, 1.8));
    const back = glow(30, 22, "#7c2fe0", 0.3, 2.1);
    scene.add(back, curtain, sheet, line, ...pairs.flatMap(({ a, b }) => [a, b]), ...sparks, bar);
    const legs: Leg[] = [
      { at: -20, to: { at: v3(0, 0, 0), dist: 18.4, yaw: -36, pitch: 9, roll: -3, x: 0, y: 0 }, by: { yaw: 1.15, dist: -0.003, roll: 0.06 } },
      { at: T.set - 4, to: { at: v3(GATE, 0, 0), dist: 19.4, yaw: 30, pitch: 5, roll: 0, x: 0, y: 0 }, by: { yaw: -0.72, dist: -0.0016 }, long: 20 },
      { at: T.after - 6, to: { at: v3(WAY, 0, 0), dist: 16.9, yaw: 20, pitch: 5, roll: 0, x: 0, y: 0 }, by: { yaw: -0.85, dist: -0.001 }, long: 20 },
      { at: T.press - 6, to: { at: v3(WAY, 0, 0), dist: 16.6, yaw: -17, pitch: -3, roll: 0, x: 0, y: 4 }, by: { yaw: 0.8, dist: -0.001 }, long: 18 },
      { at: T.near - 3, to: { at: v3(WAY, 0, 0), dist: 16.6, yaw: 19, pitch: 6, roll: 0, x: 0, y: 4 }, by: { yaw: -0.95, dist: -0.0016 }, long: 18 },
      { at: T.last - 3, to: { at: v3(WAY, 0, 0), dist: 16.3, yaw: -14, pitch: 2, roll: 0, x: 0, y: 4 }, by: { yaw: 0.95, dist: -0.002 }, long: 18 },
    ];
    return {
      pose: (t) => {
        const o = flight(t, legs);
        aim(camera, o);
        const squeeze = go(t, T.bar - 6, 16, SURGE) * (1 - go(t, T.near - 4, 16, SURGE));
        pairs.forEach(({ a, b }, i) => {
          // Slow off the mark, fastest in the light, and a long way to stop.
          const p = go(t, PASS[i] - LONG / 2, LONG, (x) => (x < 0.5 ? 0.5 * (2 * x) ** 2.4 : 1 - 0.5 * (2 - 2 * x) ** 2.8));
          const through = Math.exp(-(((p - 0.5) * 5) ** 2));
          // They have only just been put on the pile when the film begins.
          const put = go(t, -9 + 6 * i, 14);
          const lift = decay(t, T.shown[i], 14);
          const at = { x: x0 + WAY * p + (p < 0.02 ? 0.12 * Math.sin(t * 0.13 + i * 2) : 0), y: px(0, mix(Y[i], [714, 942, 1170][i], squeeze)).y, z: 0.5 * Math.sin(t * 0.09 + i * 2) * (1 - p) + 0.9 * through + 0.9 * lift + 9 * (1 - put), ry: 16 * through, rx: -5 * lift, s: mix(1, 0.92, squeeze) };
          stand(a, at);
          stand(b, at);
          a.visible = p < 0.8;
          b.visible = p > 0.2;
          a.front.own.value = 0.8 + 0.12 * through;
          b.front.own.value = 0.92 + 0.4 * through + 0.3 * lift;
          shine(b, t, [PASS[i] + 12, T.shown[i], T.last + 2 * i]);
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
        const come = go(t, T.bar - 5, 14, SURGE);
        const leave = go(t, T.near - 5, 9, (x) => x * x);
        const press = decay(t, T.press, 12);
        bar.visible = come > 0 && leave < 1;
        stand(bar, { x: x0 + WAY, y: px(0, 1398).y - 4 * (1 - come) - 7 * leave, z: 1 - 3 * (1 - come) - 0.25 * press, rx: 50 * (1 - come) - 40 * leave, s: 0.94 });
        shine(bar, t, [T.bar + 5, T.press]);
        back.position.set(o.at.x + 4 * Math.sin(t * 0.08), 0.2, -7);
        back.power.value = 0.34 + 0.25 * Math.max(press, ...T.shown.map((k) => decay(t, k, 18)));
        return { focus: o.dist, aperture: 0.06, x: o.x, y: o.y, bloom: 0.08 + 0.1 * run };
      },
    };
  },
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

export const Switch: React.FC = () => {
  const t = useT();
  return (
    <Space
      room={room}
      faces={{
        ...(Object.fromEntries(old.map((k, i) => [k, <Old key={k} i={i} />])) as Record<(typeof old)[number], React.ReactNode>),
        ...(Object.fromEntries(
          fresh.map((k, i) => {
            const on = go(t, T.shown[i], 9);
            const away = go(t, T.shown[i] - 4, 5, (x) => x);
            return [
              k,
              <Panel key={k} r={42} hot={0.35 + 0.5 * on}>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 32, padding: "0 44px 0 40px" }}>
                  <ItemArt id={PACKS[i].item} h={156} />
                  <span style={{ flex: 1, fontSize: 58, fontWeight: 620, letterSpacing: "-0.05em", whiteSpace: "nowrap" }}>{PACKS[i].name}</span>
                  <span style={{ position: "relative", width: 230, height: 84, flex: "none" }}>
                    <span style={{ position: "absolute", right: 0, top: 0, height: 84, padding: "0 26px", borderRadius: 42, background: "rgba(255,255,255,.09)", display: "flex", alignItems: "center", gap: 13, fontSize: 38, fontWeight: 540, letterSpacing: "-0.03em", color: "rgba(255,255,255,.72)", opacity: 1 - away, transform: `translateY(${(-20 * away).toFixed(1)}px)` }}>
                      <FontAwesomeIcon icon={faEyeSlash} style={{ fontSize: 34, height: 34 }} />
                      Hidden
                    </span>
                    <span style={{ position: "absolute", right: 0, top: 0, lineHeight: "84px", fontSize: 72, fontWeight: 620, letterSpacing: "-0.05em", color: "#d8b4fe", opacity: Math.min(1, on * 2), transform: `translateY(${(44 * (1 - on)).toFixed(1)}px)` }}>{PACKS[i].price}</span>
                  </span>
                </div>
              </Panel>,
            ];
          }),
        ) as Record<(typeof fresh)[number], React.ReactNode>),
        bar: (
          <Panel r={42} hot={0.6}>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px 0 48px" }}>
              <span style={{ fontSize: 50, fontWeight: 540, letterSpacing: "-0.035em" }}>3 selected</span>
              <Button kind="violet" size={52} press={decay(t, T.press, 12)} style={{ width: 270, height: 116, borderRadius: 30 }}>Show</Button>
            </div>
          </Panel>
        ),
      }}
    />
  );
};

const View: Short["View"] = ({ end }) => (
  <>
    <Switch />
    <Headline rows={["Selling on Tebex", "or CraftingStore?"]} at={-11} out={T.after - 14} />
    <Headline size={96} rows={["Bring your packages", "with you."]} at={T.after - 5} out={end - 8} />
    <Quiet at={T.near + 2} out={end - 8} y={1424}>They arrive hidden, so you can add your commands first.</Quiet>
  </>
);

export const switching: Short = {
  id: "short-03-switch",
  beats: 16,
  note: "Import is free.",
  hits: [...PASS, T.bar, T.press, ...T.shown, T.near, T.last],
  out: { kind: "turn", dir: -1 },
  View,
  cues: () => [
    { at: T.set - 4, to: T.set + 10, sound: "whoosh", event: "the camera swings to the gate", gain: -4 },
    ...PASS.map((at, i) => ({ at: at - 8, to: at + 8, sound: "sweep" as const, event: `package ${i + 1} runs through the light`, gain: -3 })),
    ...PASS.map((at, i) => ({ at: at + 8, sound: "pop" as const, event: `it is product ${i + 1} of the store`, gain: -4 })),
    { at: T.bar, sound: "thud", event: "the bar comes up", gain: -7 },
    { at: T.press, sound: "click", event: "Show", gain: -1 },
    ...T.shown.map((at, i) => ({ at, sound: i < 2 ? ("tick" as const) : ("chime" as const), event: `product ${i + 1} is on sale`, gain: -3 })),
    ...[T.near, T.last].map((at) => ({ at: at - 3, to: at + 12, sound: "whoosh" as const, event: "the camera comes around", gain: -8 })),
  ],
};
