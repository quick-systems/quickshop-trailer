import { fill, heroOf } from "../core/hero";
import { pick, useLayout, type Layout } from "../core/layout";
import { onPlane } from "../kit/plane";
import type { Pose } from "../kit/camera";
import { go, SETTLE, SWING, track } from "../kit/ease";
import { Cursor3D, pressed } from "../kit/stage";
import { addPose, Surface, type Face, type Step } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import { CART, cartFace, CHECK, checkFace, PAY, payFace } from "../parts/Checkout";
import { SALE } from "../parts/demo";
import { buttonOf, PAGE, scrollTo, type Item } from "../parts/StorePage";
import type { Cue } from "../Sound";
import { f, nudge, restOf, Says, swing, useT, type From, type Say } from "./common";
import { pageOf } from "./Store";

// One thing from the first click to the paid order: the store page becomes the cart, the cart the payment, the payment a green check.
type Plan = {
  id: string;
  at: number;
  says: readonly Say[];
  items: readonly Item[];
  // Where the page stands when the scene starts, and the card the player wants.
  scroll?: number;
  card: number;
  add: number;
  // Without a cart the page turns straight into the payment.
  cart?: { type: number; next: number };
  pay: number;
  paid: number;
};

// A point of a face, in its own px, in the world.
export const spotOn = (pose: Pose, face: Pick<Face, "w" | "h" | "scale">, x: number, y: number) => onPlane({ ...pose, scale: (pose.scale ?? 1) * face.scale }, face.w, face.h, x, y);
export const checkScale = (L: Layout) => pick(L, 840, 800) / CHECK.w;
const upright = (L: Layout): Pose => ({ ...restOf(L), rx: 0, ry: 0 });
// The check as this scene leaves it.
export const checkLeft = (L: Layout): From => ({ face: checkFace(checkScale(L), { draw: 1, says: 1 }), pose: upright(L) });

export const buyScene = ({ id, at, says, items, scroll = 0, card, add, cart, pay, paid }: Plan): Scene => {
  const T = { add: f(add), type: f(cart?.type ?? 0), next: f(cart?.next ?? 0), pay: f(pay), paid: f(paid) };
  const toPay = cart ? T.next : T.add;
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const rest = restOf(L);
    const to = scrollTo(card);
    const y = track(t, scroll, [[0, to, 14, SWING]]);
    const page = pageOf(L, items, y, `.page .qs-card:nth-child(${card + 1}) .qs-btn{scale:${(1 - 0.05 * pressed(t, T.add)).toFixed(4)}}`);
    const k = fill(L, CART.w);
    const letters = Math.max(0, Math.min(SALE.player.length, Math.floor((t - T.type) / 3) + 1));
    const steps: Step[] = [{ at: -99, face: page, pose: rest }];
    if (cart) steps.push({ at: T.add + 2, frames: 13, face: cartFace(k, { name: SALE.player.slice(0, letters), line: go(t, T.add + 8, 11), press: pressed(t, T.next), ready: go(t, T.type + SALE.player.length * 3 - 2, 7) }), pose: rest });
    steps.push({ at: toPay + 2, frames: 13, face: payFace(k, { paying: t > T.pay + 1, press: pressed(t, T.pay), spin: (t - T.pay) * 24 }), pose: rest });
    steps.push({ at: T.paid - 5, frames: 13, face: checkFace(checkScale(L), { draw: go(t, T.paid - 2, 14, SETTLE), says: go(t, T.paid + 11, 9) }), pose: upright(L) });
    // It gives way under every click and swings a little with the camera, and stands straight for the check.
    const kick = [T.add, ...(cart ? [T.next] : []), T.pay].reduce((v, c) => v + nudge(t, c + 2, 5, 13), 0);
    const calm = 1 - go(t, T.paid - 8, 10, SWING);
    const land = go(t, T.paid + 3, 4) * (1 - go(t, T.paid + 7, 16, SETTLE));
    const move: Pose = { y: swing(t, len, 9, 2) * calm, z: -110 * kick + 90 * land, rx: 4 * kick, ry: swing(t, T.paid, 7) * calm };
    const now = addPose(rest, move);
    const click = (face: Pick<Face, "w" | "h" | "scale">, x: number, yy: number) => spotOn(now, face, x, yy);
    const b = buttonOf(card);
    // The cursor comes in from below. Without a cart the same one goes on to the payment; with one the player types in between, and it comes back for each click.
    const start = Math.max(0, T.add - 17);
    const [low, off] = [spotOn(now, page, PAGE.w * pick(L, 0.96, 1.04), PAGE.h * pick(L, 0.98, 1.02)), 0.84];
    const toPayButton = click({ ...PAY, scale: k }, PAY.w * 0.76, PAY.button.y + 8);
    return (
      <>
        <Surface steps={steps} move={move} shadow card mirror={(1 - go(t, T.paid - 5, 8)) * (cart ? pick(L, 0.4, 0.7) : 1)} track="hero" />
        <Cursor3D travel={Math.min(14, T.add - 3 - start)} from={start} to={cart ? T.add + 7 : T.pay + 9} clicks={cart ? [T.add] : [T.add, T.pay]} stops={[{ at: 0, ...low }, { at: T.add - 3, ...click(page, b.x + 118, b.y - y + 6) }, ...(cart ? [] : [{ at: T.pay - 3, travel: Math.min(26, T.pay - T.add - 9), ...toPayButton }])]} />
        {cart ? <Cursor3D from={T.next - 16} to={T.next + 7} clicks={[T.next]} stops={[{ at: 0, ...low }, { at: T.next - 3, ...click({ ...CART, scale: k }, CART.w * off, CART.button.y + 14) }]} /> : null}
        {cart ? <Cursor3D from={T.pay - 16} to={T.pay + 9} clicks={[T.pay]} stops={[{ at: 0, ...low }, { at: T.pay - 3, ...toPayButton }]} /> : null}
        <Says says={says} len={len} />
      </>
    );
  };
  return {
    id,
    at,
    View,
    moves: (len, L) => {
      const hero = heroOf(L);
      const lean = (a: number, to: number, x = 0): { a: number; to: number; x: number } => ({ a, to, x });
      const turns = [lean(0, 7), ...(cart ? [lean(T.add, -8), lean(T.next, 8)] : [lean(T.add, -8)]), lean(T.paid - 6, 0)];
      return {
        yaw: turns.map((s) => [s.a, s.to, 16, SWING] as const),
        pitch: [[0, 2, 14, SWING], [T.add, -3, 18, SWING], [toPay, 2, 18, SWING], [T.paid - 6, 0, 12, SWING]],
        // In on what is about to be pressed, and back.
        zoom: [[0, 1.03, 14, SWING], [T.add - 12, 1.07, 14, SETTLE], [T.add + 1, 1, 12, SWING], ...(cart ? ([[T.type, 1.05, T.next - T.type, SETTLE], [T.next + 1, 1, 12, SWING]] as const) : []), [T.pay - 14, 1.06, 16, SETTLE], [T.paid - 6, 1, 12, SWING], [T.paid + 10, 1.03, Math.max(12, len - T.paid - 10), SETTLE]],
        y: [[T.add - 12, hero.y * 0.1, 14, SETTLE], [T.add + 1, 0, 12, SWING]],
        glow: [[T.paid, 1.35, 10], [T.paid + 12, 1, 30, SETTLE]],
      };
    },
    cues: (): Cue[] => [
      { at: T.add, sound: "click", event: "Add to cart is pressed", gain: -1, pan: 0.1 },
      ...(cart
        ? ([
            { at: T.add + 12, sound: "thud", event: "the rank is in the cart", gain: -8 },
            ...[...SALE.player].map((_, i): Cue => ({ at: T.type + i * 3, sound: "key", event: "the player types their name", gain: -2, pan: 0.04 * i })),
            { at: T.next, sound: "click", event: "Continue to payment is pressed", gain: -1, pan: 0.1 },
          ] as Cue[])
        : []),
      { at: T.pay, sound: "click", event: "Pay is pressed", gain: -1, pan: 0.1 },
      { at: T.paid + 1, sound: "chime", event: "the order is paid", gain: -1, duck: 2.5 },
    ],
  };
};
