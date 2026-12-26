import { staticFile } from "remotion";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faCheck } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { Arrow, f, Headline, useT, type Short } from "../brand/kit";
import { flight, glow, headOf, itemOf, pixelsOf, px, shine, stand, v3, type Leg } from "../brand/set";
import { roomOf, Space } from "../brand/space";
import { ART, Button, HAIR, ItemArt, itemFile, Panel } from "../brand/ui";
import { aim } from "../gl/orbit";
import { clamp01, decay, go, mix, pop, SURGE } from "../kit/ease";

// The lens is almost on the field. With every letter of the name the head of the player gets more of its blocks, in the air under the field and never a part of the page.
// Then the camera moves away, the order is paid, the card turns over, and the item goes to the player.
const NAME = "Steve";
const KEYS = [-8, f(1), f(2), f(3), f(4)];
const T = { out: f(5), ready: f(6), pay: f(7.5), done: f(8.4), gem: f(10.5), land: f(11.5), near: f(13.5), last: f(14.75) };
const CARD = { w: 868, h: 640, r: 48 };
// The field on the card, in px of the card.
const FIELD = { x: 52, y: 292, w: 764, h: 140 };
const FORM = px(506, 905);
const DONE = px(506, 812);
const SMALL = 0.74;
const HEAD = px(506, 1372);
const HERO = px(506, 1286);
const ART_UP = 1.29 * SMALL;
const sides = ["front", "back", "side", "side_r", "top"] as const;

const room = roomOf(
  { form: { ...CARD, dense: 3 }, paid: { ...CARD, dense: 2 } },
  ({ scene, camera, card, map, picture }) => {
    const form = card("form", { back: map("paid") });
    const head = headOf(sides.map((s) => pixelsOf(picture(s), 0, 0, 8, 8, 1)));
    const gem = itemOf(picture("gem"), ART["mvp-rank"]);
    const halo = glow(9, 9, "#a855f7", 0.5, 2.1);
    const back = glow(20, 18, "#7c2fe0", 0.34, 2.1);
    scene.add(back, form, halo, head, gem);
    const on = (x: number, y: number, z = 0) => v3((x - CARD.w / 2) / 100, (CARD.h / 2 - y) / 100, z).add(FORM);
    const mid = FIELD.y + FIELD.h / 2;
    // Where the head is built, and where it is while the order is paid.
    const float = on(296, mid + 206, 1.1);
    const legs: Leg[] = [
      { at: -20, to: { at: on(236, mid + 84), dist: 7.9, yaw: -40, pitch: 11, roll: -5, x: 14, y: 90 }, by: { yaw: 0.42, pitch: -0.09, dist: 0.0014, roll: 0.05, along: [0.003, 0, 0] } },
      { at: T.out - 3, to: { at: v3(0, 0, 0), dist: 17.4, yaw: 13, pitch: 5, roll: 0, x: 0, y: 0 }, by: { yaw: -0.72, dist: -0.0012, y: 0.5 }, long: 17 },
      { at: T.done - 4, to: { at: v3(0, 0, 0), dist: 16.7, yaw: -13, pitch: -3, roll: 0, x: 0, y: 6 }, by: { yaw: 0.72, dist: -0.0012, y: 0.8 }, long: 20 },
      { at: T.near - 4, to: { at: v3(-0.34, -1.6, 0), dist: 16.2, yaw: 19, pitch: 7, roll: 0, x: -34, y: 196 }, by: { yaw: -1.3, dist: -0.0022, y: 0.5 }, long: 18 },
    ];
    return {
      pose: (t) => {
        const o = flight(t, legs);
        aim(camera, o);
        const p = go(t, T.out - 3, 17, SURGE);
        const press = decay(t, T.pay, 12);
        const turn = go(t, T.done, 22, SURGE);
        const place = FORM.clone().lerp(DONE, turn);
        const push = decay(t, T.gem, 14);
        stand(form, { x: place.x, y: place.y, z: -0.4 * press + 1.4 * Math.sin(Math.PI * turn) - 0.3 * push, ry: 180 * turn, rx: 4 * press, s: 1 - (1 - SMALL) * turn });
        shine(form, t, [KEYS[1], KEYS[3], T.ready + 4]);
        // Every key brings a fifth of the blocks from all around.
        const docked = go(t, T.out - 1, 18, SURGE);
        const count = head.homes.length;
        const at = float.clone().lerp(HEAD, docked).lerp(HERO, go(t, T.done, 20, SURGE));
        const landed = Math.max(0, t - T.land);
        const hop = 0.42 * Math.sin(Math.PI * clamp01(landed / 11)) + 0.2 * Math.sin(Math.PI * clamp01((t - T.near - 4) / 10)) + 0.24 * Math.sin(Math.PI * clamp01((t - T.last) / 10));
        stand(head, { x: at.x, y: at.y + 0.05 * Math.sin(t * 0.12) + hop, z: at.z, ry: 32 * Math.sin(t * 0.085 - 1.1) + 360 * go(t, T.land, 24), rx: 13, s: mix(mix(1.36, 2.1, docked), 3.1, go(t, T.done, 20, SURGE)) * (1 + 0.07 * decay(t, T.land, 12)) });
        head.put((n, home) => {
          const key = KEYS[(n * 7) % KEYS.length] + ((n * 13) % count) / count * 7;
          if (t <= key) return null;
          const c = pop(t, key, 12);
          const far = (1 - c) * (2.4 + ((n * 29) % 17) / 17);
          const a = n * 2.399;
          // What the player got sits in the blocks for a moment and pushes them apart.
          const wide = 1 + 0.5 * decay(t, T.land, 10) * (t >= T.land ? 1 : 0);
          if (c >= 0.999) return { x: home.x * wide, y: home.y * wide, z: home.z * wide };
          return { x: home.x + Math.cos(a) * far, y: home.y + Math.sin(a) * far, z: home.z + far * 0.9, rx: 200 * (1 - c), ry: 160 * (1 - c), s: 0.35 + 0.65 * clamp01(c) };
        });
        // The item leaves the card and goes to the player.
        const q = go(t, T.gem, T.land - T.gem, (x) => x);
        gem.visible = t >= T.gem - 1 && t < T.land;
        stand(gem, { x: mix(DONE.x, HERO.x, q) + 1.5 * Math.sin(Math.PI * q), y: mix(DONE.y + ART_UP, HERO.y + 0.7, q ** 1.7) + 0.7 * Math.sin(Math.PI * Math.min(1, q * 1.6)) * (1 - q), z: mix(0.3, 1.2, Math.min(1, q * 3)), ry: 400 * q, rz: -14 * Math.sin(Math.PI * q), s: mix(1.55, 1.9, q) });
        halo.position.copy(at).z -= 0.8;
        halo.power.value = mix(0.42, 0.34, docked) + 0.5 * Math.max(...KEYS.map((k) => decay(t, k, 12))) + 1.1 * decay(t, T.land, 18);
        back.position.set(1.9 * Math.sin(t * 0.07), mix(-2.4, 0.4, p), -3);
        back.power.value = 0.26 + 0.12 * p + 0.6 * decay(t, T.done + 8, 24);
        const reach = camera.position.distanceTo(on(260, mid, 0));
        return { focus: mix(reach - 0.4, o.dist, p), aperture: mix(0.14, 0.05, p), x: o.x, y: o.y, bloom: 0.07 };
      },
    };
  },
  { pictures: { ...(Object.fromEntries(sides.map((s) => [s, staticFile(`mc/isle_head_${s}.png`)])) as Record<(typeof sides)[number], string>), gem: itemFile("mvp-rank") } },
);

const Bought: React.FC<{ right: React.ReactNode }> = ({ right }) => (
  <div style={{ position: "absolute", left: 52, right: 52, top: 42, height: 140, display: "flex", alignItems: "center", gap: 34 }}>
    <ItemArt id="mvp-rank" h={132} />
    <div style={{ flex: 1, fontSize: 62, fontWeight: 620, letterSpacing: "-0.045em" }}>MVP rank</div>
    <div style={{ fontSize: 58, fontWeight: 600, letterSpacing: "-0.045em" }}>{right}</div>
  </div>
);

export const Username: React.FC = () => {
  const t = useT();
  const n = KEYS.filter((k) => t >= k).length;
  const ready = go(t, T.ready - 3, 8);
  const left = go(t, T.gem - 1, 12);
  return (
      <Space
        room={room}
        faces={{
          form: (
            <Panel r={48}>
              <Bought right="$9.99" />
              <div style={{ position: "absolute", left: 52, right: 52, top: 212, height: 2, background: HAIR }} />
              <div style={{ position: "absolute", left: 54, top: 232, fontSize: 38, fontWeight: 480, letterSpacing: "-0.015em", color: "rgba(255,255,255,.62)" }}>Minecraft username</div>
              <div style={{ position: "absolute", left: FIELD.x, top: FIELD.y, width: FIELD.w, height: FIELD.h, borderRadius: 34, background: "#131318", boxShadow: "inset 0 0 0 3px #a855f7, 0 0 60px rgba(168,85,247,.25)", display: "flex", alignItems: "center", gap: 28, padding: "0 40px", boxSizing: "border-box" }}>
                <span style={{ fontSize: 76, fontWeight: 560, letterSpacing: "-0.04em", display: "flex", alignItems: "center" }}>
                  {NAME.slice(0, n)}
                  <span style={{ width: 5, height: 82, marginLeft: 8, borderRadius: 3, background: "#c084fc", opacity: t > T.pay ? 0 : 1 }} />
                </span>
              </div>
              <Button size={52} press={decay(t, T.pay, 12)} style={{ position: "absolute", left: 52, right: 52, top: 460, height: 132, borderRadius: 34, opacity: 0.09 + 0.91 * ready }}>
                Continue to payment <Arrow size={40} />
              </Button>
            </Panel>
          ),
          paid: (
            <Panel r={48} hot={1}>
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                <div style={{ position: "relative" }}>
                  <ItemArt id="mvp-rank" h={210} style={{ opacity: left > 0 ? 0 : 1 }} />
                  <span style={{ position: "absolute", right: -46, bottom: -16, transform: `translate(${(-97 * left).toFixed(1)}px, ${(-75 * left).toFixed(1)}px) scale(${1 + 0.75 * left})`, width: 92, height: 92, borderRadius: "50%", background: "#4ade80", color: "#050507", fontSize: 46, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 0 12px #0e0e12" }}>
                    <FontAwesomeIcon icon={faCheck} />
                  </span>
                </div>
                <div style={{ fontSize: 80, fontWeight: 620, letterSpacing: "-0.05em", marginTop: 40 }}>Checkout complete</div>
                <div style={{ fontSize: 44, fontWeight: 450, letterSpacing: "-0.02em", lineHeight: 1.25, color: "rgba(255,255,255,.62)", marginTop: 10, textAlign: "center" }}>
                  Your items will be
                  <br />
                  delivered in-game.
                </div>
              </div>
            </Panel>
          ),
        }}
      />
  );
};

const View: Short["View"] = ({ end }) => (
  <>
    <Username />
    <Headline rows={["No account.", "Just a username."]} at={-11} out={end - 8} />
  </>
);

export const username: Short = {
  id: "short-08-username",
  beats: 16,
  hits: [...KEYS.slice(1), T.pay, T.done + 8, T.land, T.near],
  out: { kind: "turn", late: 0 },
  View,
  cues: () => [
    ...KEYS.slice(1).map((at, i) => ({ at, sound: "key" as const, event: `the letter ${NAME[i + 1]}`, gain: -2 })),
    { at: T.out - 3, to: T.out + 12, sound: "whoosh", event: "the camera moves away from the field", gain: -3 },
    { at: T.ready, sound: "toggle", event: "the button lights up", gain: -5 },
    { at: T.pay, sound: "click", event: "Continue to payment", gain: -1 },
    { at: T.done, to: T.done + 14, sound: "whoosh", event: "the card turns over", gain: -5 },
    { at: T.done + 8, sound: "chime", event: "Checkout complete", gain: -4, duck: 1.5 },
    { at: T.gem, sound: "pop", event: "the item leaves the card", gain: -5 },
    { at: T.land, sound: "rankup", event: "the item is with the player", gain: -2, duck: 1.5 },
    { at: T.near - 4, to: T.near + 14, sound: "whoosh", event: "the camera comes around", gain: -7 },
  ],
};
