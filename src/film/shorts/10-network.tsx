import * as THREE from "three";
import { Img, staticFile } from "remotion";
import { f, Headline, useT, type Short } from "../brand/kit";
import { blend, flight, glow, itemOf, polished, shine, stand, v3, wire, type Leg, type Stand } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { ART, GREEN, itemFile, Panel, type ItemId } from "../brand/ui";
import { aim, type Orbit } from "../gl/orbit";
import { clamp01, decay, go, mix, pop, SURGE, SWING } from "../kit/ease";

// A network as a board: paid orders come in at one corner, each of them runs as light along its own line to the server it was bought for, and the camera races after it.
// From above it is the whole network at work, with orders coming in all the time.
const LAND = [f(3), f(6), f(9)];
const RUN = f(1.6);
const T = { all: f(10.75), end: f(16) };
// Light on a line: the first order, and from above one after the other, half a beat apart between the servers.
const EVERY = f(1.5);
const more = (i: number) => T.all + 3 + Math.round((i * EVERY) / 3);
const lightOn = (t: number, i: number) => {
  if (t < more(i)) return { from: LAND[i] - RUN, land: LAND[i], long: RUN };
  const n = Math.floor((t - more(i)) / EVERY);
  return { from: more(i) + n * EVERY, land: more(i) + n * EVERY + EVERY - 4, long: EVERY - 4 };
};
const SERVERS = [
  { name: "Lobby", item: "particle-trail", what: "Particle trail", at: [-3.5, -4.6] },
  { name: "SkyBlock", item: "mvp-rank", what: "MVP rank", at: [2.1, -6.9] },
  { name: "BedWars", item: "epic-key", what: "Epic key", at: [3.9, -1.9] },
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
  { a: FACE, b: FACE, c: FACE, hub: { w: 520, h: 300, r: 54, d: 0.62, dense: 2.4, still: true } },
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
    const close = (i: number, yaw: number, pitch: number, more: Partial<Orbit> = {}): Orbit => ({ at: v3(SERVERS[i].at[0], 0.4, SERVERS[i].at[1] - 0.2), dist: 11.2, yaw, pitch, roll: 0, x: -34, y: 96, ...more });
    const legs: Leg[] = [
      { at: -20, to: { at: v3(HUB[0], 0.7, HUB[1] - 0.4), dist: 12.4, yaw: -30, pitch: 33, roll: -3, x: -20, y: 110 }, by: { yaw: 0.5, dist: -0.002 } },
      { at: LAND[0] - RUN + 2, to: close(0, 20, 40), by: { yaw: -0.75, dist: -0.002, pitch: 0.12 }, long: RUN, ease: SWING },
      { at: LAND[1] - RUN + 2, to: close(1, -24, 37), by: { yaw: 0.75, dist: -0.002, pitch: 0.12 }, long: RUN, ease: SWING },
      { at: LAND[2] - RUN + 2, to: close(2, 24, 42), by: { yaw: -0.75, dist: -0.002, pitch: 0.12 }, long: RUN, ease: SWING },
      { at: T.all - 6, to: { at: v3(0.75, 0, -2.5), dist: 20.2, yaw: 0, pitch: 48, roll: 0, x: 14, y: 190 }, by: { yaw: 0.25, dist: -0.0006, pitch: 0.08 }, long: 20, ease: SURGE },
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

export const Network: React.FC = () => {
  const t = useT();
  return (
      <Space
        room={room}
        faces={{
          ...(Object.fromEntries(
            SERVERS.map(({ name, what }, i) => {
              const on = go(t, LAND[i], 8);
              return [
                faces[i],
                <Panel key={name} r={44} hot={on}>
                  <div style={{ position: "absolute", left: 44, right: 20, bottom: 26 }}>
                    <div style={{ fontSize: 96, fontWeight: 640, letterSpacing: "-0.05em", lineHeight: 1.05 }}>{name}</div>
                    <div style={{ fontSize: 58, fontWeight: 540, letterSpacing: "-0.03em", marginTop: 0, color: on > 0.5 ? GREEN : "rgba(255,255,255,.45)", whiteSpace: "nowrap" }}>{on > 0.5 ? what : "Online"}</div>
                  </div>
                </Panel>,
              ];
            }),
          ) as Record<(typeof faces)[number], React.ReactNode>),
          hub: (
            <Panel r={54} hot={1} bg="linear-gradient(160deg, #241433, #120b1c)">
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20 }}>
                <Img src={staticFile("site/logo.png")} style={{ height: 118 }} />
                <div style={{ fontSize: 58, fontWeight: 600, letterSpacing: "-0.045em" }}>Paid orders</div>
              </div>
            </Panel>
          ),
        }}
      />
  );
};

const View: Short["View"] = ({ end }) => (
  <>
    <Network />
    <Headline rows={["One plugin. Your", "whole network."]} at={-11} out={T.all - 9} />
    <Headline rows={["Every order finds", "its server."]} at={T.all - 1} out={end - 8} />
  </>
);

export const network: Short = {
  id: "short-10-network",
  beats: 16,
  note: "More than one server needs Pro.",
  hits: [...LAND, T.all + 3, f(12.5), f(13.5), f(14.5)],
  out: { kind: "fall" },
  View,
  cues: () => [
    ...LAND.map((at) => ({ at: at - RUN - 2, to: at, sound: "whoosh" as const, event: "the camera races after the light", gain: -2 })),
    ...LAND.map((at, i) => ({ at, sound: i < 2 ? ("chime" as const) : ("rankup" as const), event: `${SERVERS[i].name} has its order`, gain: -3 })),
    { at: T.all - 6, to: T.all + 10, sound: "whoosh", event: "the camera rises over the network", gain: -3 },
    ...[0, 1, 2, 3, 4, 5, 6].map((n) => ({ at: more(n % 3) + Math.floor(n / 3) * EVERY + EVERY - 4, sound: "pop" as const, event: "one more order lands", gain: -9 })),
  ],
};
