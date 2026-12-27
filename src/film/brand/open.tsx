import type { Product, StoreProps } from "../core/store";
import { clamp01, decay, go, mix, SETTLE } from "../kit/ease";
import { f, type Scene } from "./kit";
import { Browser } from "./shop";
import { stageOf, type Shot, type StagePlan, type Thing } from "./stage";

// The first picture of every short, and its cover: the store in a browser, already moving. Every film looks at it from another side and has something of its own in front of it.
const BROWSER = { w: 868, h: 940, r: 34 };
const RANKS = ["prod_vip", "prod_mvp", "prod_legend", "prod_key_epic", "prod_key_vote", "prod_trail"];
export const ranks = (list: Product[]) => RANKS.map((id) => ({ ...list.find((p) => p.id === id)!, compareAtLabel: null, description: "" }));

type Plan = Partial<Omit<StagePlan, "faces" | "draw">> & {
  // Where the window stands and where the camera goes.
  window?: Thing["keys"];
  // The beat the button under MVP is pressed.
  press?: number;
  card?: number;
  page?: (t: number) => Partial<React.ComponentProps<typeof Browser>>;
  products?: StoreProps["products"];
  faces?: StagePlan["faces"];
  draw?: StagePlan["draw"];
};
export const openingOf = ({ window = [[0, { x: 506, y: 1164 }]], press = 6, card = 246, page, products = ranks, faces = {}, draw, things = {}, camera = [[0, { yaw: -9, pitch: 3 }, { yaw: 0.075 }]] as readonly Shot[], hits = [], cues = [], ...rest }: Plan): Scene =>
  stageOf({
    under: [618, 716],
    ...rest,
    faces: { store: { ...BROWSER, dense: 1.8 }, ...faces },
    draw: (t) => {
      // The hand goes from the side to the button under the MVP rank and stays on it.
      const come = go(t, f(press) - 34, 28, SETTLE);
      return {
        store: <Browser h={BROWSER.h} rows={3} card={card} products={products} cursor={{ x: mix(500, 700, come), y: mix(BROWSER.h + 40, 96 + 208 + card * 2 - 44, come) + 6 * Math.sin(t * 0.08) * (1 - come), down: clamp01(decay(t, f(press), 9)) }} {...page?.(t)} />,
        ...draw?.(t),
      };
    },
    things: { store: { keys: window, shine: [0.4, press] }, ...things },
    camera,
    hits: [press, ...hits],
    cues: [{ at: 0, to: 2, sound: "sweep", event: "the store", gain: -8 }, { at: press, sound: "click", event: "Add to cart", gain: -2 }, ...cues],
  });
