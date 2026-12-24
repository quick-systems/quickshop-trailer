import { useMemo, useState } from "react";
import { useCurrentFrame } from "remotion";
import { pick, useLayout } from "../core/layout";
import { Camera } from "../kit/camera";
import { go, mix, pop, SETTLE, SWING, track } from "../kit/ease";
import { Headline, type Shot } from "../kit/reel";
import { Cursor3D, Flyer, pressed, Stage } from "../kit/stage";
import { KineticText, type Word } from "../kit/text";
import { beat, hit } from "../kit/time";
import { LiveStore, spotOn, useStoreMarks } from "../parts/LiveStore";
import { product } from "../parts/demo";

// A player buys: the page runs down to the MVP rank, the lens leans in on its button, and on the click the product leaves the page.
const PAGE = { w: 390, h: 820 };
export const buyShot = ({ theme, palette, click, lines, size }: { theme: string; palette?: string; click: number; lines: readonly (readonly Word[])[]; size?: number }): Pick<Shot, "View" | "cues"> => {
  const CLICK = Math.round(beat(click));
  const lean = hit(click) - 15;
  return {
    View: ({ tint }) => {
      const t = useCurrentFrame();
      const L = useLayout();
      const { ref, marks } = useStoreMarks();
      const [store] = useState(() => ({ theme, palette, hide: ["motd", "buyers"] as ("motd" | "buyers")[] }));
      const added = t >= CLICK;
      const state = useMemo(() => ({ "StorefrontProducts.cart": added ? { prod_mvp: 1 } : {} }), [added]);
      const target = Math.max(0, marks.card1.y + marks.card1.h / 2 - PAGE.h * 0.42);
      const from = Math.max(0, marks.card0.y - 260);
      const scroll = mix(from, target, go(t, lean - 14, 24, SETTLE));
      const pose = { x: pick(L, 400, -35), y: pick(L, 260, 560), z: 0, ry: 14, rx: 7, rz: -1.2, scale: pick(L, 1.9, 2.3) };
      const spot = (u: number, v: number) => spotOn(pose, PAGE, marks.buy1, target, u, v);
      const art = spotOn(pose, PAGE, marks.art1, target);
      const near = go(t, lean + 1, 20, SETTLE);
      const focus = spotOn(pose, PAGE, marks.card1, target, 0.5, 0.6);
      const up = go(t, CLICK + 2, 16, SWING);
      const lens = { x: mix(0, focus.x, near), y: mix(0, focus.y - 40, near), z: mix(0, focus.z, near), zoom: track(t, 0.92, [[-6, 1, 24]]) + 0.28 * near + 0.0008 * t, yaw: track(t, -20, [[-6, -4, 34, SETTLE], [lean, -14, 34, SETTLE]]) + 0.05 * t, pitch: track(t, 6, [[-6, 1, 30, SETTLE], [lean, 6, 30, SETTLE]]), roll: 2.5 * near };
      return (
        <Camera lens={lens}>
          <Stage tint={tint}>
            <LiveStore {...pose} name="store" page={PAGE} inner={ref} scroll={scroll} store={store} state={state} sweep={go(t, 4, 28, SETTLE)} css={`.live-store .qs-card:nth-child(2) .qs-buy{scale:${1 - 0.07 * pressed(t, CLICK)}}${t > CLICK + 1 ? ".live-store .qs-card:nth-child(2) .qs-card-media img{opacity:0}" : ""}`} />
            {t > CLICK + 1 ? <Flyer track="product" src={product("prod_mvp").icon} at={{ x: mix(art.x, focus.x, up), y: mix(art.y, focus.y - 60, up), z: mix(art.z, focus.z + 620, up) }} size={mix((marks.art1.w * pose.scale) / 2, 300, up)} spin={-360 * up} glow={0.6 * up} tint={tint} over={1500} /> : null}
            <Cursor3D from={lean} to={CLICK + 10} travel={12} clicks={[CLICK]} stops={[{ at: 0, ...spot(1.1, 5) }, { at: CLICK - 4, ...spot(0.7, 0.6) }]} />
            <Headline lines={lines} size={size} out={lean - 4} tint={tint} />
          </Stage>
        </Camera>
      );
    },
    cues: [
      { at: lean - 14, to: lean + 10, sound: "whoosh", event: "store scrolls to the MVP rank", pan: "store-scroll", gain: -2 },
      { at: lean, to: lean + 20, sound: "whoosh", event: "camera leans in on the button", pan: "camera", gain: -3 },
      { at: CLICK, sound: "click", event: "Add to cart is pressed", pan: 0.1 },
      { at: CLICK + 2, sound: "pop", event: "product leaves the page", gain: -2 },
      { at: CLICK + 2, to: CLICK + 18, sound: "whoosh", event: "product comes to the lens", pan: "product", gain: -2 },
    ],
  };
};

// The payment goes through: the product turns in the light under one huge word.
export const paidShot = ({ word = "Paid.", art = product("prod_mvp").icon, amount }: { word?: string; art?: string; amount?: string }): Pick<Shot, "View" | "cues"> => ({
  View: ({ tint }) => {
    const t = useCurrentFrame();
    const L = useLayout();
    const p = pop(t, 0, 18);
    return (
      <Camera lens={{ zoom: track(t, 0.9, [[-6, 1, 24]]) + 0.0012 * t, yaw: track(t, 16, [[-6, -4, 40, SETTLE]]), pitch: track(t, -6, [[-6, 3, 40, SETTLE]]) }}>
        <Stage tint={tint} glow={1.2 + 0.5 * (1 - go(t, 0, 24))}>
          <Flyer track="product" src={art} at={{ x: pick(L, 380, -35), y: pick(L, 20, 170) + 12 * Math.sin(t * 0.12), z: 60 }} size={pick(L, 420, 560) * (0.7 + 0.3 * p)} spin={-36 + 1.7 * t} glow={0.55} tint={tint} />
          <div style={{ position: "absolute", left: L.left, top: pick(L, 380, L.top - 8), zIndex: 8000 }}>
            <KineticText mode="slam" size={pick(L, 230, 250)} leading={0.98} tint={tint} lines={[[[word, -1, "accent"]]]} />
            {amount ? <KineticText size={pick(L, 60, 70)} tint={tint} lines={[[[amount, hit(0.75)]]]} style={{ marginTop: 10 }} /> : null}
          </div>
        </Stage>
      </Camera>
    );
  },
  cues: [
    { at: 0, sound: "chime", event: `"${word}"`, duck: 2 },
    { at: 0, sound: "thud", event: `"${word}" lands`, gain: -5 },
  ],
});
