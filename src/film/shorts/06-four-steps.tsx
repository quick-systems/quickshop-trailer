import * as THREE from "three";
import { Img, staticFile } from "remotion";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faCheck, faCubes, faPalette, faPlug, faStore } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { f, Headline, useT, type Short } from "../brand/kit";
import { flight, glow, hold, shine, stand, v3, type Leg } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { Button, HAIR, ItemArt, Mono, Panel, Stripe, TEAL } from "../brand/ui";
import { aim, type Orbit } from "../gl/orbit";
import { clamp01, decay, go, pop, SWING } from "../kit/ease";

// One flight without a cut past four panels that stand behind each other. Each of them does its step as the camera arrives, and the button of the last one is the button at the end.
const AT = [f(0.75), f(5.25), f(9.75), f(14.25)];
const DONE = AT.map((a) => a + 26);
const LIVE = f(17.25);
const END_AT = f(19.25);
const FACE = { w: 800, h: 660, r: 48 };
const PLACE = [v3(-0.35, -1.2, 0), v3(4.6, 0.4, -15), v3(-3.8, 2.6, -31), v3(2.2, 3.4, -46)];
const TURN = [10, -24, 24, -9];

const room = roomOf({ a: FACE, b: FACE, c: FACE, d: FACE }, ({ scene, camera, card }) => {
  scene.fog = new THREE.Fog("#050507", 18, 78);
  const cards = (["a", "b", "c", "d"] as const).map((n) => card(n));
  const lights = PLACE.map((p) => Object.assign(glow(17, 15, "#7c2fe0", 0, 2.1)).translateX(p.x).translateY(p.y).translateZ(p.z - 2.8));
  scene.add(...cards, ...lights);
  // Every step is seen from another side: along its left edge, from above, from below, and at last straight on.
  const front = (i: number, more: Partial<Orbit>): Orbit => ({ at: PLACE[i].clone(), dist: 15.8, yaw: TURN[i] * 0.5, pitch: 1.5, roll: 0, x: -34, y: 74, ...more });
  const legs: Leg[] = [
    { at: -20, to: { at: v3(1.6, 0.2, -5), dist: 21, yaw: -30, pitch: 12, roll: -4, x: -10, y: 40 }, by: { dist: -0.012, yaw: 0.35 } },
    { at: AT[0] - 8, to: front(0, { yaw: -9, pitch: 5, dist: 16.4 }), by: { yaw: 0.4, dist: -0.0012, y: 2 }, long: 24 },
    { at: AT[1] - 13, to: front(1, { yaw: -26, pitch: 9 }), by: { yaw: 0.4, x: -1.9, dist: -0.0008 }, long: 25 },
    { at: AT[2] - 13, to: front(2, { yaw: 26, pitch: -5 }), by: { yaw: -0.4, x: 1.6, y: 1.4 }, long: 25 },
    { at: AT[3] - 13, to: front(3, { yaw: -20, pitch: 3 }), by: { yaw: 0.4, y: 1.5, x: -1.2, dist: -0.0008 }, long: 25 },
  ];
  return {
    pose: (t) => {
      const o = flight(t, legs);
      aim(camera, o);
      const n = AT.filter((a) => t >= a - 6).length - 1;
      cards.forEach((c, i) => {
        const lit = go(t, AT[i] - 6, 10);
        const passed = i < 3 ? go(t, AT[i + 1] - 14, 11, (x) => x * x) : 0;
        const hit = decay(t, AT[i] + 14, 18);
        // What the camera leaves behind swings out of its way.
        stand(c, { x: PLACE[i].x - (i % 2 ? -1 : 1) * 7.5 * passed, y: PLACE[i].y - 1.2 * passed, z: PLACE[i].z + 0.35 * hit, ry: TURN[i] + (i % 2 ? -1 : 1) * 55 * passed, rx: 3 });
        c.visible = passed < 0.98;
        c.front.own.value = Math.max(i ? 0.42 : 0.8, 0.42 + 0.52 * lit) + 0.2 * hit;
        shine(c, t, i < 3 ? [AT[i] + 2, DONE[i]] : [AT[i] + 2, LIVE]);
        lights[i].power.value = (0.1 + 0.42 * lit + 0.6 * decay(t, i < 3 ? DONE[i] : LIVE, 22)) * (1 - passed);
        lights[i].position.x = PLACE[i].x + 2.6 * Math.sin(t * 0.08 + i);
      });
      // At the end the last panel stands flat in front of the lens, its button where the button of the card at the end is.
      const flat = go(t, END_AT - 11, 10, SWING);
      if (flat > 0) hold(cards[3], camera, o, { x: 540, y: 1078 - 207 * 0.86, depth: 12, k: 0.86 }, flat);
      const reach = camera.position.distanceTo(cards[Math.max(0, n)].position);
      return { focus: reach, aperture: 0.17, x: o.x, y: o.y, bloom: 0.07 };
    },
  };
});

const Step: React.FC<{ n: number; icon: React.ComponentProps<typeof FontAwesomeIcon>["icon"]; title: string; done: number; children: React.ReactNode }> = ({ n, icon, title, done, children }) => (
  <Panel r={48} hot={done}>
    <div style={{ position: "absolute", left: 52, right: 52, top: 46, display: "flex", alignItems: "center", gap: 28 }}>
      <span style={{ width: 88, height: 88, borderRadius: 24, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(168,85,247,.14)", boxShadow: `inset 0 0 0 2px rgba(192,132,252,${0.25 + 0.4 * done})`, color: "#d8c2ff", fontSize: 38 }}>
        <FontAwesomeIcon icon={icon} />
      </span>
      <span style={{ flex: 1, fontSize: 60, fontWeight: 620, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>{title}</span>
      <Mono size={40} colour="rgba(255,255,255,.34)">0{n}</Mono>
    </div>
    <div style={{ position: "absolute", left: 52, right: 52, top: 172, bottom: 48 }}>{children}</div>
  </Panel>
);
export const Row: React.FC<{ label: string; children: React.ReactNode; w?: string }> = ({ label, children, w = "100%" }) => (
  <div style={{ width: w }}>
    <div style={{ fontSize: 36, fontWeight: 480, letterSpacing: "-0.015em", color: "rgba(255,255,255,.58)", marginBottom: 8 }}>{label}</div>
    <div style={{ height: 88, borderRadius: 22, display: "flex", alignItems: "center", padding: "0 28px", fontSize: 40, fontWeight: 520, background: "rgba(255,255,255,.04)", boxShadow: `inset 0 0 0 2px ${HAIR}`, whiteSpace: "nowrap" }}>{children}</div>
  </div>
);
const Tick: React.FC<{ p: number }> = ({ p }) => (
  <span style={{ width: 60, height: 60, borderRadius: "50%", flex: "none", display: "flex", alignItems: "center", justifyContent: "center", background: "#4ade80", color: "#050507", fontSize: 30, transform: `scale(${p.toFixed(3)})` }}>
    <FontAwesomeIcon icon={faCheck} />
  </span>
);

const THEMES = ["aurora", "neon", "daylight", "blocky"] as const;
export const FourSteps: React.FC = () => {
  const t = useT();
  const done = DONE.map((a) => go(t, a, 8));
  const typed = (text: string, at: number, each = 1.1) => text.slice(0, Math.max(0, Math.floor((t - at) / each)));
  const [, b, c, d] = AT;
  // The choice runs over the themes and stays on the last one it comes to.
  const picked = 0;
  const hover = t < b + 4 ? -1 : t < b + 10 ? 1 : t < b + 16 ? 3 : t < b + 21 ? 2 : picked;
  return (
      <Space
        room={room}
        faces={{
          a: (
            <Step n={1} icon={faStore} title="Create a shop" done={done[0]}>
              <Row label="Shop name">{typed("Blockhaven", 2, 2)}</Row>
              <div style={{ display: "flex", gap: 24, marginTop: 24 }}>
                <Row label="Language">English</Row>
                <Row label="Currency">USD</Row>
              </div>
              <Button kind="violet" size={42} press={decay(t, DONE[0] - 2, 10)} style={{ height: 96, marginTop: 34 }}>{t < DONE[0] ? "Create shop" : "Created"}</Button>
            </Step>
          ),
          b: (
            <Step n={2} icon={faPalette} title="Pick a theme" done={done[1]}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22, height: "100%" }}>
                {THEMES.map((name, i) => {
                  const on = i === picked ? pop(t, DONE[1] - 2, 12) : 0;
                  const over = i === hover ? 1 : 0;
                  return (
                    <div key={name} style={{ position: "relative", borderRadius: 24, overflow: "hidden", background: "#0b0a10", boxShadow: `0 0 0 ${2 + 5 * Math.max(over, on)}px ${over || on ? "#a855f7" : "rgba(255,255,255,.12)"}`, opacity: i !== picked && t > DONE[1] ? 0.4 : over || t > DONE[1] ? 1 : 0.7 }}>
                      <Img src={staticFile(`themes/${name}-tall.jpg`)} style={{ position: "absolute", left: "8%", top: 0, width: "84%", maskImage: "linear-gradient(#000 60%, transparent 92%)" }} />
                      <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 58, padding: "0 20px", display: "flex", alignItems: "center", background: "#17131f", fontSize: 36, fontWeight: 560, letterSpacing: "-0.03em", textTransform: "capitalize" }}>{name}</span>
                      {i === picked ? <span style={{ position: "absolute", right: 16, top: 16 }}><Tick p={on} /></span> : null}
                    </div>
                  );
                })}
              </div>
            </Step>
          ),
          c: (
            <Step n={3} icon={faCubes} title="Add products" done={done[2]}>
              <div style={{ display: "flex", gap: 34, alignItems: "center", height: 236, borderRadius: 28, background: "rgba(255,255,255,.035)", boxShadow: `inset 0 0 0 2px ${HAIR}`, padding: "0 40px", transform: `translateY(${(1 - pop(t, c - 2, 16)) * 70}px)`, opacity: clamp01(go(t, c - 3, 6)) }}>
                <ItemArt id="mvp-rank" h={176} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 56, fontWeight: 610, letterSpacing: "-0.04em" }}>MVP rank</div>
                  <div style={{ fontSize: 50, fontWeight: 560, letterSpacing: "-0.03em", color: "#d8b4fe", marginTop: 6 }}>$9.99</div>
                </div>
              </div>
              <div style={{ fontSize: 36, fontWeight: 480, letterSpacing: "-0.015em", color: "rgba(255,255,255,.58)", margin: "26px 0 10px" }}>Command to run</div>
              <div style={{ height: 100, borderRadius: 22, display: "flex", alignItems: "center", gap: 12, padding: "0 22px", background: "#050507", boxShadow: `inset 0 0 0 2px ${HAIR}` }}>
                <Mono size={32} colour="rgba(255,255,255,.35)">&gt;</Mono>
                <Mono size={32} colour={TEAL}>{typed("lp user {player} parent add mvp", c + 7, 0.58)}</Mono>
              </div>
            </Step>
          ),
          d: (
            <Step n={4} icon={faPlug} title="Go live" done={done[3]}>
              {[
                { left: <Stripe size={92} />, text: "Stripe connected", at: d + 5 },
                { left: <Mono size={40} colour={TEAL}>.jar</Mono>, text: "Plugin installed", at: d + 17 },
              ].map((r) => (
                <div key={r.text} style={{ display: "flex", alignItems: "center", gap: 30, height: 118, marginBottom: 20, padding: "0 34px", borderRadius: 26, background: "rgba(255,255,255,.035)", boxShadow: `inset 0 0 0 2px ${HAIR}` }}>
                  <span style={{ width: 104, display: "flex", justifyContent: "center" }}>{r.left}</span>
                  <span style={{ flex: 1, fontSize: 46, fontWeight: 580, letterSpacing: "-0.035em" }}>{r.text}</span>
                  <Tick p={pop(t, r.at, 14)} />
                </div>
              ))}
              <Button kind="violet" size={48} press={decay(t, LIVE, 12)} style={{ height: 118, marginTop: 30, filter: `brightness(${1 + 0.5 * decay(t, LIVE, 22)})` }}>{t < LIVE ? "Go live" : "Your store is live"}</Button>
            </Step>
          ),
        }}
      />
  );
};

const View: Short["View"] = ({ end }) => (
  <>
    <FourSteps />
    <Headline rows={["Four steps to", "your first sale."]} at={-11} out={end - 8} />
  </>
);

export const fourSteps: Short = {
  id: "short-06-four-steps",
  beats: 19.25,
  hits: [AT[0], ...DONE.slice(0, 1), AT[1], DONE[1], AT[2], DONE[2], AT[3], LIVE],
  out: { kind: "morph", rect: { x: 540, y: 1078, w: 599, h: 102, r: 24 } },
  View,
  cues: () => [
    ...AT.map((a, i) => ({ at: a - 10, to: a + 6, sound: "whoosh" as const, event: `the camera flies to step ${i + 1}`, gain: i ? -2 : -5 })),
    ...DONE.slice(0, 3).map((at, i) => ({ at, sound: "click" as const, event: `step ${i + 1} is done`, gain: -3 })),
    ...[4, 10, 16].map((d) => ({ at: AT[1] + d, sound: "tick" as const, event: "the choice moves on", gain: -6 })),
    ...[5, 17].map((d) => ({ at: AT[3] + d, sound: "toggle" as const, event: "one more thing is ready", gain: -4 })),
    { at: LIVE, sound: "rankup", event: "the store is live", gain: -2, duck: 1.5 },
  ],
};
