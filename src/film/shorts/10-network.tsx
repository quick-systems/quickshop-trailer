import * as THREE from "three";
import { Img, staticFile } from "remotion";
import type { Product } from "../core/store";
import { f, shortOf, useT } from "../brand/kit";
import { blend, flight, glow, itemOf, polished, px, shine, stand, sway, v3, wire, type Leg, type Stand } from "../brand/set";
import { pageHigh, StorePage } from "../brand/shop";
import { roomOf, Space } from "../brand/space";
import { ART, GREEN, itemFile, Panel, type ItemId } from "../brand/ui";
import { aim, type Orbit } from "../gl/orbit";
import { clamp01, decay, go, mix, pop, SURGE, SWING } from "../kit/ease";

// A network as a board: paid orders come in at one corner, each of them runs as light along its own line to the server it was bought for, and the camera races after it.
// From above it is the whole network at work, with orders coming in all the time.
const LAND = [f(3), f(5.75), f(8.5)];
const RUN = f(1.6);
const T = { all: f(10.25), near: f(13.25) };
// Light on a line: the first order, and from above one after the other, half a beat apart between the servers.
const EVERY = f(1.5);
const more = (i: number) => T.all + 3 + Math.round((i * EVERY) / 3);
const lightOn = (t: number, i: number) => {
  if (t < more(i)) return { from: LAND[i] - RUN, land: LAND[i], long: RUN };
  const n = Math.floor((t - more(i)) / EVERY);
  return { from: more(i) + n * EVERY, land: more(i) + n * EVERY + EVERY - 4, long: EVERY - 4 };
};
const SERVERS = [
  { name: "Lobby", item: "particle-trail", what: "Particle trail", at: [-3.1, -4.6] },
  { name: "SkyBlock", item: "mvp-rank", what: "MVP rank", at: [2.1, -6.9] },
  { name: "BedWars", item: "epic-key", what: "Epic key", at: [3.5, -1.9] },
] as const;
const HUB = [-1.5, 1.9] as const;
const FACE = { w: 540, h: 330, r: 44, d: 0.42, dense: 2.4 };
const faces = ["a", "b", "c"] as const;

// A line on the board with round corners: from the hub out, then to the side, then on to its server.
const track = (to: readonly [number, number], first: "x" | "z") => {
  const [hx, hz] = HUB;
  const [x, z] = to;
  const y = 0.09;
  const R = 0.85;
  const path = new THREE.CurvePath<THREE.Vector3>();
  const corner = first === "x" ? v3(x, y, hz) : v3(hx, y, z);
  const from = v3(hx, y, hz);
  const end = v3(x, y, z);
  const d1 = corner.clone().sub(from).normalize();
  const d2 = end.clone().sub(corner).normalize();
  path.add(new THREE.LineCurve3(from, corner.clone().addScaledVector(d1, -R)));
  path.add(new THREE.QuadraticBezierCurve3(corner.clone().addScaledVector(d1, -R), corner, corner.clone().addScaledVector(d2, R)));
  path.add(new THREE.LineCurve3(corner.clone().addScaledVector(d2, R), end));
  return path;
};

const room = roomOf(
  { a: FACE, b: FACE, c: FACE, hub: { w: 520, h: 300, r: 54, d: 0.62, dense: 2.4 } },
  ({ scene, camera, card, picture }) => {
    scene.fog = new THREE.Fog("#050507", 24, 58);
    // The board: black, with the lines of the site's grid on it, fading into the room.
    const sheet = document.createElement("canvas");
    sheet.width = sheet.height = 2048;
    const c = sheet.getContext("2d")!;
    c.strokeStyle = "rgba(190,150,255,.42)";
    c.lineWidth = 2.4;
    for (let i = 0; i <= 32; i++) {
      const at = Math.min(2046, Math.max(2, i * 64));
      c.beginPath();
      c.moveTo(at, 0);
      c.lineTo(at, 2048);
      c.moveTo(0, at);
      c.lineTo(2048, at);
      c.stroke();
    }
    c.globalCompositeOperation = "destination-in";
    const g = c.createRadialGradient(1024, 1024, 120, 1024, 1024, 1010);
    g.addColorStop(0, "#000");
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(0, 0, 2048, 2048);
    const map = new THREE.CanvasTexture(sheet);
    map.anisotropy = 16;
    map.colorSpace = THREE.SRGBColorSpace;
    const grid = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), polished({ map, transparent: true, depthWrite: false, clearcoat: 0, envMapIntensity: 0, roughness: 1 }, 0.32));
    grid.rotation.x = -Math.PI / 2;
    const flat = { rx: -90 };
    const hub = card("hub");
    stand(hub, { x: HUB[0], y: 0.32, z: HUB[1], ...flat });
    const lift = glow(13, 13, "#8b3ff0", 0.5, 2.1);
    stand(lift, { x: HUB[0], y: 0.02, z: HUB[1], ...flat });
    const servers = SERVERS.map(({ item, at }, i) => {
      const tile = card(faces[i]);
      stand(tile, { x: at[0], y: 0.22, z: at[1], ...flat });
      const pool = glow(11, 10, "#a855f7", 0, 2.1);
      stand(pool, { x: at[0], y: 0.03, z: at[1], ...flat });
      const line = wire(track(at, i === 2 ? "x" : "z"), { r: 0.05, long: 0.3 });
      line.rest.value = 0.5;
      const art = itemOf(picture(item), ART[item]);
      const post = glow(1.6, 4.6, "#c084fc", 0, 1.6);
      scene.add(pool, tile, line, art, post);
      return { tile, pool, line, art, post, at };
    });
    scene.add(grid, lift, hub);
    const close = (i: number, yaw: number, pitch: number, more: Partial<Orbit> = {}): Orbit => ({ at: v3(SERVERS[i].at[0], 0.4, SERVERS[i].at[1] - 0.2), dist: 15.2, yaw, pitch, roll: 0, x: -34, y: 60, ...more });
    const legs: Leg[] = [
      { at: -20, to: { at: v3(0.1, 0, -2.3), dist: 22.4, yaw: -22, pitch: 44, roll: -2, x: 0, y: 150 }, by: { yaw: 0.5, dist: -0.003 } },
      { at: LAND[0] - RUN + 2, to: close(0, 17, 42), by: { yaw: -0.75, dist: -0.002, pitch: 0.12 }, long: RUN, ease: SWING },
      { at: LAND[1] - RUN + 2, to: close(1, -18, 40), by: { yaw: 0.75, dist: -0.002, pitch: 0.12 }, long: RUN, ease: SWING },
      { at: LAND[2] - RUN + 2, to: close(2, 18, 43), by: { yaw: -0.75, dist: -0.002, pitch: 0.12 }, long: RUN, ease: SWING },
      { at: T.all - 6, to: { at: v3(0.1, 0, -2.3), dist: 21.4, yaw: -3, pitch: 48, roll: 0, x: -10, y: 160 }, by: { yaw: 0.45, dist: -0.0006, pitch: 0.08 }, long: 20, ease: SURGE },
      { at: T.near - 4, to: { at: v3(0.1, 0, -2.3), dist: 21, yaw: -13, pitch: 55, roll: 0, x: -10, y: 150 }, by: { yaw: 0.5, dist: -0.001, pitch: -0.05 }, long: 22, ease: SURGE },
    ];
    return {
      pose: (t) => {
        const o = flight(t, legs);
        aim(camera, o);
        const yaw = o.yaw;
        const wide = go(t, T.all - 6, 20);
        const send = Math.max(...SERVERS.map((_, i) => decay(t, lightOn(t, i).from, 12) * (t >= T.all ? 0.4 : 1)));
        lift.power.value = 0.35 + 1.1 * send;
        hub.front.own.value = 0.85 + 0.5 * send;
        shine(hub, t, [0, ...LAND.map((l) => l - RUN - 4), T.all]);
        servers.forEach(({ tile, pool, line, art, post, at }, i) => {
          const { from, land, long } = lightOn(t, i);
          const first = LAND[i];
          const p = go(t, from, long, (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2));
          const again = t >= more(i);
          // The last thing that came here, also while the next one is on its way.
          const last = t >= land ? land : again && land > more(i) + EVERY ? land - EVERY : t >= first ? first : 1e6;
          const hit = decay(t, last, 20) * (last > first ? 0.55 : 1);
          line.at.value = t < from ? -1 : p;
          line.power.value = t < from ? 0 : 1.5 * (1 - go(t, land, 8));
          line.rest.value = 0.4 + 0.6 * go(t, LAND[i] - RUN, 20);
          stand(tile, { x: at[0], y: 0.22 - 0.16 * hit * Math.cos((t - last) * 0.5), z: at[1], ...flat });
          tile.front.own.value = 0.66 + 0.26 * go(t, first, 10) + 0.4 * hit;
          shine(tile, t, [first + 2, T.all + 8 + 4 * i]);
          pool.power.value = 0.16 + 0.34 * go(t, first, 12) + 1.1 * hit;
          // The order waits over the hub, dives into the line and comes up over its server.
          const wait: Stand = { x: HUB[0] - 0.35 + (i - 1) * 1.4, y: 1.5 + 0.14 * Math.sin(t * 0.13 + i), z: HUB[1] - 1.2, ry: yaw + 30 * Math.sin(t * 0.1 + i * 1.4), rx: -10, s: 1.5 };
          const sunk: Stand = { ...wait, x: HUB[0], y: 0.1, s: 0.1 };
          const up = pop(t, first, 16);
          const hop = last > first ? 0.7 * Math.sin(Math.PI * clamp01((t - last) / 11)) : 0;
          const there: Stand = { x: at[0] + 1.55, y: 0.4 + 1.25 * up + 0.1 * Math.sin(t * 0.1 + i) + hop, z: at[1] - 1.35, ry: yaw + 26 * Math.sin((t - first) * 0.09 - 0.6) + 360 * go(t, first, 20), rx: -14, s: 0.1 + 1.7 * clamp01(up) };
          const dive = go(t, first - RUN - 5, 6, (x) => x * x);
          stand(art, t < first ? blend(wait, sunk, dive) : there);
          art.visible = t < first - RUN + 1 || t >= first;
          post.position.set(at[0] + 1.55, 2.2, at[1] - 1.35);
          post.quaternion.copy(camera.quaternion);
          post.power.value = 0.8 * hit;
        });
        return { focus: o.dist, aperture: mix(0.12, 0.06, wide), x: o.x, y: o.y, bloom: 0.1 + 0.08 * send };
      },
    };
  },
  { pictures: Object.fromEntries(SERVERS.map(({ item }) => [item, itemFile(item)])) as Record<ItemId, string> },
);

const Network: React.FC = () => {
  const t = useT();
  return (
      <Space
        room={room}
        faces={{
          ...(Object.fromEntries(
            SERVERS.map(({ name, what }, i) => {
              const on = go(t, LAND[i], 8);
              // Close to one server the names of the others would be cut by the frame, so they are off until the camera is up again.
              const named = Math.max(1 - go(t, LAND[0] - RUN - 1, 7), go(t, LAND[i] - 9, 7) * (1 - go(t, (LAND[i + 1] ?? 1e5) - RUN + 7, 6)), go(t, T.all - 5, 9));
              return [
                faces[i],
                <Panel key={name} r={44} hot={on}>
                  <div style={{ position: "absolute", left: 44, right: 20, bottom: 26, opacity: named }}>
                    <div style={{ fontSize: 96, fontWeight: 640, letterSpacing: "-0.05em", lineHeight: 1.05 }}>{name}</div>
                    <div style={{ fontSize: 58, fontWeight: 540, letterSpacing: "-0.03em", marginTop: 0, color: on > 0.5 ? GREEN : "rgba(255,255,255,.45)", whiteSpace: "nowrap" }}>{on > 0.5 ? what : "Online"}</div>
                  </div>
                </Panel>,
              ];
            }),
          ) as Record<(typeof faces)[number], React.ReactNode>),
          hub: (
            <Panel r={54} hot={1} bg="linear-gradient(160deg, #241433, #120b1c)">
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, opacity: Math.max(1 - go(t, LAND[0] - RUN + 6, 8), go(t, T.all - 5, 9)) }}>
                <Img src={staticFile("site/logo.png")} style={{ height: 118 }} />
                <div style={{ fontSize: 58, fontWeight: 600, letterSpacing: "-0.045em" }}>Paid orders</div>
              </div>
            </Panel>
          ),
        }}
      />
  );
};

// The store of that network. The three servers dock onto it as its tabs, and every tab brings what is sold for that server.
const SOLD: readonly (readonly string[])[] = [["prod_vip", "prod_trail"], ["prod_mvp", "prod_key_epic"], ["prod_legend", "prod_key_vote"]];
const PICKS = [
  { at: -99, tab: 0 },
  { at: f(3.25), tab: 1 },
  { at: f(5.25), tab: 2 },
  { at: f(7.25), tab: 0 },
  { at: f(9.25), tab: 1 },
];
const DOCK = [f(0.75), f(1.25), f(1.75)];
const HEAD = 162;
const TILE = 268;
const PAGE = { w: 868, h: pageHigh(1, TILE, HEAD), r: 48 };
const pills = ["p0", "p1", "p2"] as const;
const PILL = { w: 264, h: 118, r: 34, d: 0.24, dense: 2.4 };
const store = roomOf({ page: PAGE, p0: PILL, p1: PILL, p2: PILL }, ({ scene, camera, card }) => {
  const page = card("page");
  const tabs = pills.map((k) => card(k));
  const back = glow(28, 24, "#7c2fe0", 0.4, 2.1);
  const teal = glow(16, 15, "#0f9f84", 0.4, 2.1);
  scene.add(back, teal, page, ...tabs);
  const mid = px(506, 1100);
  const legs = sway([0, PICKS[1].at, PICKS[2].at, PICKS[3].at, PICKS[4].at], { dist: 16.7, yaw: 16, pitch: 5 });
  return {
    pose: (t) => {
      const o = flight(t, legs);
      aim(camera, o);
      const now = PICKS.filter((p) => t >= p.at).length - 1;
      const hit = decay(t, PICKS[now].at, 14);
      stand(page, { ...mid, z: -0.22 * hit });
      shine(page, t, [DOCK[2] + 4, ...PICKS.slice(1).map((p) => p.at + 3)]);
      tabs.forEach((tab, i) => {
        const come = go(t, DOCK[i] - 9, 11);
        const mine = PICKS[now].tab === i ? 1 : 0;
        const thud = decay(t, DOCK[i], 12);
        tab.visible = come > 0;
        stand(tab, { x: mid.x + (i - 1) * 2.76, y: mid.y + PAGE.h / 200 - 2.32 - 2.6 * (1 - come), z: 0.2 + 8 * (1 - come) + 0.3 * mine - 0.3 * mine * hit - 0.1 * thud, rx: 46 * (1 - come), ry: (i - 1) * 24 * (1 - come), rz: (i - 1) * -12 * (1 - come) });
        tab.front.own.value = 0.94 + 0.5 * thud + 0.35 * mine * hit;
      });
      back.position.set(4 * Math.sin(t * 0.09), 0, -5);
      teal.position.set(mid.x - 2.8 + 2.8 * PICKS[now].tab, mid.y, -1.5);
      teal.power.value = 0.3 + 0.5 * hit;
      return { focus: o.dist, aperture: 0.05, x: o.x, y: o.y, bloom: 0.07 };
    },
  };
});
const soldOn = (tab: number) => (list: Product[]) => SOLD[tab].map((id) => ({ ...list.find((p) => p.id === id)!, compareAtLabel: null }));
const PICK_OF = SOLD.map((_, i) => soldOn(i));

const OneStore: React.FC = () => {
  const t = useT();
  const { at, tab } = PICKS[PICKS.filter((p) => t >= p.at).length - 1];
  return (
    <Space
      room={store}
      faces={{
        page: <StorePage rows={1} card={TILE} head={HEAD} at={[at + 1, at + 4]} products={PICK_OF[tab]} css=".qs-header{padding-bottom:64px!important;box-sizing:border-box!important}" />,
        ...(Object.fromEntries(
          pills.map((k, i) => {
            const mine = i === tab;
            return [
              k,
              <Panel key={k} r={34} bg={mine ? "#34d3a6" : "#10201f"} style={{ color: mine ? "#04110d" : "#c9efe4" }}>
                <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 52, fontWeight: 640, letterSpacing: "-0.045em" }}>{SERVERS[i].name}</div>
              </Panel>,
            ];
          }),
        ) as Record<(typeof pills)[number], React.ReactNode>),
      }}
    />
  );
};

export const short10 = shortOf({
  id: "short-10-network",
  note: "More than one server needs Pro.",
  out: { kind: "turn", dir: 1 },
  parts: [
    {
      id: "network",
      Act: Network,
      at: 0,
      says: [
        { rows: ["One plugin. Your", "whole network."], out: 9.4 },
        { rows: ["Every order finds", "its server."], at: 10.1 },
      ],
      hits: [...LAND, T.all + 3, T.near],
      cues: [
        ...LAND.map((at) => ({ at: at - RUN - 2, to: at, sound: "whoosh" as const, event: "the camera races after the light", gain: -2 })),
        ...LAND.map((at, i) => ({ at, sound: i < 2 ? ("chime" as const) : ("rankup" as const), event: `${SERVERS[i].name} has its order`, gain: -3 })),
        { at: T.all - 6, to: T.all + 10, sound: "whoosh", event: "the camera rises over the network", gain: -3 },
        ...[0, 1, 2, 3, 4, 5, 6].map((n) => ({ at: more(n % 3) + Math.floor(n / 3) * EVERY + EVERY - 4, sound: "pop" as const, event: "one more order lands", gain: -9 })),
      ],
    },
    {
      id: "store",
      Act: OneStore,
      at: 16,
      way: { kind: "through", spot: { x: 506, y: 1180 }, solid: true },
      says: [{ rows: ["One store for", "all of them."] }],
      hits: [...DOCK, ...PICKS.slice(1).map((p) => p.at)],
      cues: [
        ...DOCK.map((at, i) => ({ at, sound: "thud" as const, event: `${SERVERS[i].name} docks onto the store`, gain: -6 })),
        ...PICKS.slice(1).flatMap(({ at, tab }) => [
          { at, sound: "click" as const, event: `the tab ${SERVERS[tab].name}`, gain: -3 },
          { at: at + 4, sound: "pop" as const, event: "its products come up", gain: -6 },
        ]),
      ],
    },
  ],
});
