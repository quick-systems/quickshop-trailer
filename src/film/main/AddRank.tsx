import { f, useT } from "../brand/kit";
import { flight, glow, itemOf, px, shine, stand, v3, type Leg } from "../brand/set";
import { PRODUCT, ProductCard } from "../brand/shop";
import { roomOf, Space } from "../brand/space";
import { ART, Button, HAIR, itemFile, Mono, Panel, TEAL } from "../brand/ui";
import type { Product } from "../core/store";
import { aim } from "../gl/orbit";
import { decay, go, mix, pop, SURGE } from "../kit/ease";
import { Row } from "../shorts/06-four-steps";
import { SALE } from "../parts/demo";

// The form of the owner fills itself, one field on every beat, and at the press it turns over: its other side is the product in the store.
export const ADD = { name: f(0.5), price: f(2), art: f(3), type: f(3.75), typed: f(5.75), press: f(6.5), turn: f(7), done: f(8) };
const T = ADD;
const SPOT = px(506, 1055);
const TILE = 276;

const room = roomOf(
  { form: { ...PRODUCT, r: 44, dense: 2.2 }, store: { ...PRODUCT, dense: 2 } },
  ({ scene, camera, card, map, picture }) => {
    const form = card("form", { back: map("store") });
    const gem = itemOf(picture("gem"), ART["mvp-rank"]);
    const halo = glow(16, 15, "#8b3ff0", 0.4, 2.1);
    const back = glow(26, 22, "#7c2fe0", 0.3, 2.1);
    scene.add(back, halo, form, gem);
    const legs: Leg[] = [
      { at: -20, to: { at: v3(-0.6, 0.3, 0), dist: 14.4, yaw: -30, pitch: 9, roll: -2, x: 0, y: 0 }, by: { yaw: 0.5, dist: 0.0006 } },
      { at: T.price - 4, to: { at: v3(0, 0, 0), dist: 15.8, yaw: 20, pitch: 5, roll: 0, x: 0, y: 0 }, by: { yaw: -0.6, dist: -0.001 }, long: 20 },
      { at: T.type - 2, to: { at: v3(-0.1, -1.0, 0), dist: 15.8, yaw: -21, pitch: -4, roll: 0, x: 0, y: 128 }, by: { yaw: 1.15, dist: -0.0026, pitch: 0.12 }, long: 16 },
      { at: T.press - 2, to: { at: v3(0, 0, 0), dist: 16.4, yaw: 17, pitch: 4, roll: 0, x: 0, y: 0 }, by: { yaw: -0.7, dist: -0.0016 }, long: 22 },
      { at: T.done + 5, to: { at: v3(0, 0, 0), dist: 15.8, yaw: -15, pitch: 5, roll: 0, x: 0, y: 0 }, by: { yaw: 0.8, dist: -0.002 }, long: 18 },
    ];
    return {
      pose: (t) => {
        const o = flight(t, legs);
        aim(camera, o);
        const press = decay(t, T.press, 12);
        const turn = go(t, T.turn, 20, SURGE);
        stand(form, { x: SPOT.x, y: SPOT.y, z: -0.4 * press + 1.8 * Math.sin(Math.PI * turn), ry: 180 * turn, rx: 4 * press, rz: -3 * Math.sin(Math.PI * turn) });
        shine(form, t, [T.name, T.price, T.type + 8, T.typed + 4, T.done + 3]);
        // The picture of the product is a real thing from the start: it drops onto its tile, and goes along to the other side.
        const come = pop(t, T.art - 2, 15);
        const tile = v3(-PRODUCT.w / 200 + 0.52 + TILE / 200, PRODUCT.h / 200 - 1.62 - TILE / 200, 0.42).add(SPOT);
        const shelf = v3(0, 2.55, 0.62).add(SPOT);
        const at = tile.lerp(shelf, turn);
        gem.visible = t >= T.art - 2;
        stand(gem, { x: at.x, y: at.y + 0.06 * Math.sin(t * 0.13), z: at.z + 5 * (1 - come) + 2.6 * Math.sin(Math.PI * turn), ry: 28 * Math.sin((t - T.art) * 0.11) + 200 * (1 - come) + 360 * turn, s: mix(2.05, 2.5, turn) * (0.3 + 0.7 * come) });
        halo.position.set(SPOT.x + 2 * Math.sin(t * 0.08), SPOT.y, -2.6);
        halo.power.value = 0.34 + 0.45 * Math.max(...[T.price, T.art, T.press, T.done].map((k) => decay(t, k, 16)));
        back.position.set(-5 * Math.sin(t * 0.1), 0.4, -6);
        return { focus: o.dist - 0.2, aperture: 0.08, x: o.x, y: o.y, bloom: 0.07 };
      },
    };
  },
  { pictures: { gem: itemFile("mvp-rank") } },
);

const only = (list: Product[]) => [{ ...list.find((p) => p.id === "prod_mvp")!, description: "", compareAtLabel: null }];
export const AddRank: React.FC = () => {
  const t = useT();
  const price = pop(t, T.price - 2, 12);
  const letters = (text: string, from: number, to: number) => text.slice(0, Math.max(0, Math.round((text.length * (t - from)) / (to - from))));
  return (
    <Space
      room={room}
      faces={{
        form: (
          <Panel r={44} hot={0.5 + 0.5 * decay(t, T.press, 14)}>
            <div style={{ position: "absolute", left: 52, top: 44, fontSize: 60, fontWeight: 620, letterSpacing: "-0.045em" }}>Add a product</div>
            <div style={{ position: "absolute", left: 52, top: 162, width: TILE, height: TILE, borderRadius: 34, background: "rgba(255,255,255,.04)", boxShadow: `inset 0 0 0 2px ${HAIR}` }} />
            <div style={{ position: "absolute", left: 52 + TILE + 32, right: 52, top: 156, display: "flex", flexDirection: "column", gap: 10 }}>
              <Row label="Name">{letters(SALE.product.name, T.name - 6, T.name + 14)}</Row>
              <Row label="Price">
                <span style={{ display: "inline-block", opacity: Math.min(1, price * 1.6), transform: `translateY(${(40 * (1 - price)).toFixed(1)}px)`, color: "#d8b4fe" }}>{SALE.product.priceLabel}</span>
              </Row>
            </div>
            <div style={{ position: "absolute", left: 52, right: 52, top: 466 }}>
              <div style={{ fontSize: 36, fontWeight: 480, letterSpacing: "-0.015em", color: "rgba(255,255,255,.58)", marginBottom: 10 }}>Command to run</div>
              <div style={{ height: 104, borderRadius: 24, display: "flex", alignItems: "center", gap: 18, padding: "0 26px", background: "#050507", boxShadow: `inset 0 0 0 2px ${t >= T.type - 4 && t < T.press ? "rgba(168,85,247,.8)" : HAIR}` }}>
                <Mono size={36} colour="rgba(255,255,255,.35)">&gt;</Mono>
                <Mono size={36} colour={TEAL}>{letters(SALE.command, T.type, T.typed)}</Mono>
              </div>
            </div>
            <div style={{ position: "absolute", left: 52, right: 52, bottom: 44 }}>
              <Button kind="violet" size={46} press={decay(t, T.press, 10)} style={{ height: 112 }}>Add product</Button>
            </div>
          </Panel>
        ),
        store: <ProductCard products={only} css={`.qs-card-media{height:178px!important}.qs-card-media img{opacity:0!important}.qs-card{height:348px!important}`} />,
      }}
    />
  );
};
