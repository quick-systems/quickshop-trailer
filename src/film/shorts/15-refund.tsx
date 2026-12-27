import * as THREE from "three";
import { Img, staticFile } from "remotion";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faArrowRotateLeft, faCheck } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { f, shortOf, useT } from "../brand/kit";
import { bodyOf, flight, glow, mark, polished, px, shine, stand, sway, v3, wire, type Leg } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { Button, GREEN, HAIR, Head, ItemArt, Mono, Panel, type ItemId } from "../brand/ui";
import { aim } from "../gl/orbit";
import { decay, go, mix, pop, SURGE } from "../kit/ease";
import { product, type ProductId } from "../parts/demo";

// One order and the player who made it. A press of the button, and the money comes off the order and goes back to them. Then the fee of quickshop takes the same way to the owner.
const T = { press: f(1.75), lift: f(2.25), home: f(3.75), fee: f(6.5), paid: f(8), near: f(9.75), last: f(11.5) };
const ORDER = { w: 868, h: 590, r: 50 };
const TOP = px(506, 975);
const WHO = px(506, 1396);
const PRICE = { w: 330, h: 132, r: 42, d: 0.26, dense: 2.2 };
const from = v3(TOP.x + (868 / 2 - 50 - PRICE.w / 2) / 100, TOP.y + (ORDER.h / 2 - 178) / 100, 0.18);
const to = v3(WHO.x + (868 / 2 - 44 - PRICE.w / 2) / 100, WHO.y, 0.2);

const room = roomOf(
  { order: ORDER, price: PRICE, fee: { ...PRICE, w: 430 }, steve: { w: 868, h: 204, r: 46 }, you: { w: 868, h: 204, r: 46 } },
  ({ scene, camera, card, map }) => {
    scene.fog = new THREE.Fog("#050507", 19, 42);
    const [order, price, fee] = [card("order"), card("price"), card("fee")];
    const who = card("steve", { back: map("you") });
    const back = glow(26, 24, "#7c2fe0", 0.4, 2.1);
    const pool = glow(14, 7, "#a855f7", 0, 2);
    // The way the money takes: out of the order towards the lens, and down to who gets it.
    const way = new THREE.CatmullRomCurve3([from, v3(from.x + 0.5, from.y - 0.6, 2.4), v3(to.x + 0.7, to.y + 2.2, 2.7), to]);
    const line = wire(way, { r: 0.03, long: 0.5 });
    line.rest.value = 0;
    scene.add(back, pool, order, who, price, fee, line);
    const legs: Leg[] = [
      { at: -20, to: { at: v3(0, 0, 0), dist: 16.4, yaw: -30, pitch: 10, roll: -2, x: 0, y: 0 }, by: { yaw: 0.7, dist: -0.0012 } },
      { at: T.press - 6, to: { at: v3(0, 0, 0), dist: 16.6, yaw: 17, pitch: 4, roll: 0, x: 0, y: 0 }, by: { yaw: -0.8, dist: -0.0014 }, long: 18 },
      { at: T.home - 5, to: { at: v3(0, 0, 0), dist: 16.4, yaw: -17, pitch: 6, roll: 0, x: 0, y: 0 }, by: { yaw: 0.9, dist: -0.0014 }, long: 18 },
      { at: T.fee - 4, to: { at: v3(0, 0, 0), dist: 16.8, yaw: 18, pitch: 3, roll: 0, x: 0, y: 0 }, by: { yaw: -0.9, dist: -0.0014 }, long: 20 },
      { at: T.near - 4, to: { at: v3(0, 0, 0), dist: 16.5, yaw: -16, pitch: 6, roll: 0, x: 0, y: 0 }, by: { yaw: 0.95, dist: -0.0014 }, long: 18 },
      { at: T.last - 4, to: { at: v3(0, 0, 0), dist: 16.5, yaw: 14, pitch: 3, roll: 0, x: 0, y: 0 }, by: { yaw: -0.95, dist: -0.0014 }, long: 18 },
    ];
    return {
      pose: (t) => {
        const o = flight(t, legs);
        aim(camera, o);
        const press = decay(t, T.press, 12);
        const got = Math.max(decay(t, T.home, 16), decay(t, T.paid, 16));
        stand(order, { ...TOP, z: -0.3 * press + 0.15 * decay(t, T.paid - 14, 12), rx: 3 * press });
        shine(order, t, [2, T.press + 4, T.near, T.last]);
        const turn = go(t, T.fee - 6, 16, SURGE);
        stand(who, { ...WHO, z: -0.3 * got + 1.6 * Math.sin(Math.PI * turn), ry: 180 * turn });
        shine(who, t, [T.home + 3, T.paid + 3, T.last]);
        const p = go(t, T.lift, T.home - T.lift, (x) => (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2));
        const at = way.getPoint(p);
        price.visible = turn < 0.5;
        stand(price, { x: at.x, y: at.y - 0.3 * decay(t, T.home, 10) * 0.2, z: at.z + (turn > 0 ? 1.6 * Math.sin(Math.PI * turn) : 0), rx: -26 * Math.sin(Math.PI * p), rz: 10 * Math.sin(2 * Math.PI * p), ry: 180 * turn });
        price.front.own.value = 0.95 + 0.4 * Math.max(press, decay(t, T.home, 14));
        // The fee sets off once the owner's side is up, out of the middle of the order.
        const q = go(t, T.paid - 15, 15, (x) => (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2));
        const b = way.getPoint(q);
        fee.visible = t >= T.paid - 17;
        const out = go(t, T.paid - 17, 6);
        stand(fee, { x: mix(TOP.x, b.x - 0.5, q), y: b.y, z: b.z + 0.1, rx: -26 * Math.sin(Math.PI * q), rz: -8 * Math.sin(2 * Math.PI * q), s: 0.4 + 0.6 * out });
        fee.front.own.value = 0.95 + 0.4 * decay(t, T.paid, 14);
        line.at.value = p > 0 && p < 1 ? p : q > 0 && q < 1 ? q : -1;
        line.power.value = 1.4;
        line.visible = line.at.value > 0;
        pool.position.set(to.x, WHO.y, -0.6);
        pool.power.value = 1.1 * got;
        back.position.set(4 * Math.sin(t * 0.08), 0, -5);
        back.power.value = 0.34 + 0.3 * got;
        return { focus: o.dist, aperture: 0.05, x: o.x, y: o.y, bloom: 0.08 };
      },
    };
  },
);

const State: React.FC<{ back: boolean; size?: number }> = ({ back, size = 50 }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: size * 0.36, fontSize: size, fontWeight: 600, letterSpacing: "-0.04em", color: back ? "#d8b4fe" : GREEN, whiteSpace: "nowrap" }}>
    <FontAwesomeIcon icon={back ? faArrowRotateLeft : faCheck} style={{ fontSize: size * 0.8 }} />
    {back ? "Refunded" : "Delivered"}
  </span>
);
const money = (text: string, size: number) => (
  <Panel r={42} bg="linear-gradient(160deg, #8b3fe0, #4f1799)">
    <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: size, fontWeight: 640, letterSpacing: "-0.05em", whiteSpace: "nowrap" }}>{text}</div>
  </Panel>
);
const line = (icon: React.ReactNode, name: string, small: string) => (
  <Panel r={46} hot={0.5}>
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 32, padding: "0 40px" }}>
      {icon}
      <div>
        <div style={{ fontSize: 68, fontWeight: 620, letterSpacing: "-0.05em", lineHeight: 1.08 }}>{name}</div>
        <div style={{ fontSize: 42, fontWeight: 450, letterSpacing: "-0.02em", color: "rgba(255,255,255,.64)" }}>{small}</div>
      </div>
    </div>
  </Panel>
);
const Refund: React.FC = () => {
  const t = useT();
  const back = t >= T.press + 5;
  const left = go(t, T.lift, 6);
  const gone = go(t, T.press + 4, 8, SURGE);
  return (
    <Space
      room={room}
      faces={{
        order: (
          <Panel r={50} hot={back ? 0.8 : 0.25}>
            <div style={{ position: "absolute", left: 46, top: 50, display: "flex", alignItems: "center", gap: 36, height: 256 }}>
              <ItemArt id="mvp-rank" h={236} />
              <div style={{ fontSize: 74, fontWeight: 620, letterSpacing: "-0.055em", lineHeight: 1 }}>MVP<br />rank</div>
            </div>
            <div style={{ position: "absolute", right: 50, top: 112, width: PRICE.w, height: PRICE.h, borderRadius: 42, boxShadow: `inset 0 0 0 3px ${HAIR}`, display: "grid", placeItems: "center", fontSize: 84, fontWeight: 600, letterSpacing: "-0.05em", color: "rgba(255,255,255,.42)", textDecoration: "line-through", textDecorationThickness: 6, opacity: left }}>$9.99</div>
            <div style={{ position: "absolute", left: 46, right: 46, top: 336, height: 2, background: HAIR }} />
            <div style={{ position: "absolute", left: 46, right: 46, bottom: 44, height: 168 }}>
              <Button size={62} press={decay(t, T.press, 12)} style={{ position: "absolute", inset: "4px 0", borderRadius: 40, opacity: 1 - gone, transform: `scale(${1 - 0.08 * gone})` }}>Refund order</Button>
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "space-between", opacity: gone }}>
                <State back={back} size={72} />
                <Mono size={44} colour="rgba(255,255,255,.55)">18:24</Mono>
              </div>
            </div>
          </Panel>
        ),
        price: money("$9.99", 92),
        fee: money("quickshop fee", 58),
        steve: line(<Head name="Steve" size={124} r={26} />, "Steve", t >= T.home ? "gets it all back" : "paid $9.99"),
        you: line(<Img src={staticFile("site/logo.png")} style={{ height: 82 }} />, "You", "get it back"),
      }}
    />
  );
};

// The dashboard all of this is done from: its menu, and next to it the page that the menu opens.
const MENU = ["Orders", "Products", "Promo codes", "Vouchers", "Reports", "Servers", "Team", "Settings"] as const;
const OPEN: readonly { page: "Orders" | "Products" | "Reports" | "Servers"; at: number }[] = [
  { page: "Orders", at: -99 },
  { page: "Products", at: f(3.25) },
  { page: "Reports", at: f(5.75) },
  { page: "Servers", at: f(8.25) },
  { page: "Orders", at: f(10.75) },
];
const LAST = f(13);
const SIDE = { w: 276, h: 806, r: 46 };
const SHEET = { w: 594, h: 806, r: 46 };
const desk = roomOf({ menu: SIDE, page: SHEET }, ({ scene, camera, card }) => {
  const [menu, page] = [card("menu"), card("page")];
  const back = glow(28, 24, "#7c2fe0", 0.4, 2.1);
  const ground = px(0, 1480).y;
  // On the page of the reports the days stand on it as bars of glass.
  const bars = Array.from({ length: 7 }, (_, i) => {
    const look = polished({ color: "#8b3fe0", roughness: 0.25 }, 0.45, 0.8);
    const bar = mark(new THREE.Mesh(bodyOf(0.54, 1, 0.34, 0.06).translate(0, 0.5, 0), look), 0.54, 1);
    return Object.assign(bar, { look, high: [0.9, 1.5, 1.2, 2.1, 1.7, 2.7, 3.3][i] });
  });
  const inside = new THREE.Group();
  inside.add(...bars);
  scene.add(back, menu, page, inside);
  const y = px(0, 1080).y;
  const [left, right] = [px(58 + SIDE.w / 2, 0).x, px(58 + SIDE.w + 14 + SHEET.w / 2, 0).x];
  const legs = sway([0, OPEN[1].at, OPEN[2].at, OPEN[3].at, OPEN[4].at, LAST], { dist: 17, yaw: 14, pitch: 5 });
  return {
    pose: (t) => {
      const o = flight(t, legs);
      aim(camera, o);
      const now = OPEN.filter((p) => t >= p.at).length - 1;
      const hit = decay(t, OPEN[now].at, 14);
      const turn = OPEN.slice(1).reduce((n, p) => n + go(t, p.at - 7, 15, SURGE), 0);
      stand(menu, { x: left, y, z: 0.5 + 0.12 * hit });
      shine(menu, t, OPEN.slice(1).map((p) => p.at));
      stand(page, { x: right, y, z: 1.6 * Math.abs(Math.sin(Math.PI * turn)), ry: 360 * turn });
      page.front.own.value = 0.94 + 0.3 * hit;
      shine(page, t, [4, ...OPEN.slice(1).map((p) => p.at + 6), LAST]);
      const charts = OPEN[now].page === "Reports";
      inside.position.copy(page.position);
      inside.rotation.copy(page.rotation);
      inside.visible = charts;
      bars.forEach((bar, i) => {
        const up = pop(t, OPEN[2].at + 3 + 1.5 * i, 14);
        stand(bar, { x: (i - 3) * 0.73, y: ground - y + 0.34, z: 0.3 });
        bar.scale.set(1, Math.max(0.05, bar.high * up), 1);
        bar.look.own.value = 0.4 + 0.5 * decay(t, OPEN[2].at + 3 + 1.5 * i, 16) + (i === 6 ? 0.25 : 0);
      });
      back.position.set(4 * Math.sin(t * 0.09), 0, -5);
      back.power.value = 0.36 + 0.3 * hit;
      return { focus: o.dist, aperture: 0.05, x: o.x, y: o.y, bloom: 0.07 };
    },
  };
});
const ROWS: readonly { id: ProductId; item: ItemId; who: string; back: boolean }[] = [
  { id: "mvp", item: "mvp-rank", who: "Steve", back: true },
  { id: "vip", item: "vip-rank", who: "Alex", back: false },
  { id: "key_epic", item: "epic-key", who: "Zuri", back: false },
  { id: "legend", item: "legend-rank", who: "Kai", back: false },
];
const Desk: React.FC = () => {
  const t = useT();
  const { page } = OPEN[OPEN.filter((p) => t >= p.at).length - 1];
  const title = (text: string, right?: React.ReactNode) => (
    <div style={{ height: 96, display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 66, fontWeight: 620, letterSpacing: "-0.055em" }}>
      {text}
      {right}
    </div>
  );
  const row: React.CSSProperties = { height: 146, borderRadius: 32, background: "#15151b", boxShadow: `inset 0 0 0 2px ${HAIR}`, display: "flex", alignItems: "center", gap: 18, padding: "0 24px 0 18px", marginTop: 16 };
  return (
    <Space
      room={desk}
      faces={{
        menu: (
          <Panel r={46} hot={0.3}>
            <div style={{ position: "absolute", left: 32, top: 38, height: 66, display: "flex", alignItems: "center" }}><Img src={staticFile("site/logo.png")} style={{ height: 58 }} /></div>
            <div style={{ position: "absolute", left: 18, right: 18, top: 132 }}>
              {MENU.map((name) => (
                <div key={name} style={{ height: 78, display: "flex", alignItems: "center", padding: "0 16px", borderRadius: 24, fontSize: 38, fontWeight: 560, letterSpacing: "-0.035em", whiteSpace: "nowrap", color: name === page ? "#fff" : "rgba(255,255,255,.58)", background: name === page ? "#7c3aed" : undefined }}>{name}</div>
              ))}
            </div>
          </Panel>
        ),
        page: (
          <Panel r={46} hot={0.4}>
            <div style={{ position: "absolute", inset: "26px 30px" }}>
              {title(page, page === "Reports" ? <span style={{ fontSize: 60, color: GREEN }}>+38%</span> : null)}
              {page === "Orders"
                ? ROWS.map(({ id, item, who, back }) => (
                    <div key={id} style={{ ...row, ...(back ? { background: "#221435", boxShadow: "inset 0 0 0 3px rgba(192,132,252,.7)" } : {}) }}>
                      <span style={{ width: 78, display: "grid", placeItems: "center" }}><ItemArt id={item} h={86} /></span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 43, fontWeight: 600, letterSpacing: "-0.05em", lineHeight: 1.1, whiteSpace: "nowrap" }}>{product(id).name}</div>
                        <div style={{ fontSize: 34, color: "rgba(255,255,255,.6)" }}>{who}</div>
                      </div>
                      <span style={{ fontSize: 37, fontWeight: 580, letterSpacing: "-0.04em", color: back ? "#d8b4fe" : GREEN }}>{back ? "Refunded" : "Delivered"}</span>
                    </div>
                  ))
                : page === "Products"
                  ? <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginTop: 14 }}>
                      {ROWS.map(({ id, item }) => (
                        <div key={id} style={{ height: 308, borderRadius: 34, background: "#15151b", boxShadow: `inset 0 0 0 2px ${HAIR}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }}>
                          <ItemArt id={item} h={134} style={{ marginBottom: 12 }} />
                          <span style={{ fontSize: 39, fontWeight: 600, letterSpacing: "-0.05em", whiteSpace: "nowrap" }}>{product(id).name}</span>
                          <span style={{ fontSize: 44, fontWeight: 620, letterSpacing: "-0.045em", color: "#d8b4fe" }}>{product(id).priceLabel}</span>
                        </div>
                      ))}
                    </div>
                  : page === "Reports"
                    ? <>
                        <div style={{ fontSize: 112, fontWeight: 640, letterSpacing: "-0.06em", lineHeight: 1.1, marginTop: 8 }}>$284.60</div>
                        <div style={{ fontSize: 42, fontWeight: 480, letterSpacing: "-0.025em", color: "rgba(255,255,255,.62)" }}>last 7 days</div>
                      </>
                    : ["Lobby", "SkyBlock", "BedWars", "Survival"].map((name) => (
                        <div key={name} style={row}>
                          <Img src={staticFile("mc/isle_grass_side.png")} style={{ width: 88, height: 88, borderRadius: 14, imageRendering: "pixelated" }} />
                          <span style={{ flex: 1, fontSize: 52, fontWeight: 600, letterSpacing: "-0.05em" }}>{name}</span>
                          <span style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 40, fontWeight: 560, letterSpacing: "-0.03em", color: GREEN }}><span style={{ width: 18, height: 18, borderRadius: 9, background: GREEN }} />Online</span>
                        </div>
                      ))}
            </div>
          </Panel>
        ),
      }}
    />
  );
};

export const short15 = shortOf({
  id: "short-15-refund",
  out: { kind: "whip", dir: -1 },
  parts: [
    {
      id: "refund",
      Act: Refund,
      at: 0,
      says: [
        { rows: ["Wrong purchase?", "Refund it."], out: 5.8 },
        { rows: ["quickshop returns", "its fee too."], at: 6.5 },
      ],
      hits: [T.press, T.home, T.fee, T.paid, T.near, T.last],
      cues: [
        { at: T.press, sound: "click", event: "Refund order", gain: 0 },
        { at: T.lift, to: T.home, sound: "whoosh", event: "the money goes back to Steve", gain: -2 },
        { at: T.home, sound: "chime", event: "Steve has it", gain: -2, duck: 1.5 },
        { at: T.fee - 5, to: T.fee + 10, sound: "whoosh", event: "the card turns over to the owner", gain: -5 },
        { at: T.paid, sound: "rankup", event: "the fee is back too", gain: -4 },
        ...[T.near, T.last].map((at) => ({ at: at - 3, to: at + 12, sound: "whoosh" as const, event: "the camera comes around", gain: -8 })),
      ],
    },
    {
      id: "desk",
      Act: Desk,
      at: 13,
      way: { kind: "back", spot: { x: 506, y: 1000 } },
      says: [{ rows: ["All from", "your dashboard."] }],
      hits: [...OPEN.slice(1).map((p) => p.at), LAST],
      cues: [
        ...OPEN.slice(1).flatMap(({ at, page }) => [
          { at: at - 3, sound: "click" as const, event: page, gain: -4 },
          { at: at - 6, to: at + 9, sound: "whoosh" as const, event: "the page turns over", gain: -7 },
        ]),
        ...[0, 2, 4, 6].map((n) => ({ at: OPEN[2].at + 4 + 1.5 * n, sound: "pop" as const, event: "a bar comes up", gain: -9 })),
      ],
    },
  ],
});
