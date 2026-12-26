import type * as THREE from "three";
import { fill, heroOf } from "../core/hero";
import { pick, useLayout, type Layout } from "../core/layout";
import type { Coin } from "../gl/coin";
import { GlLayer } from "../gl/Layer";
import { lampsTo } from "../gl/studio";
import { bench, placeOf, put, type Held } from "../gl/world";
import { onPlane } from "../kit/plane";
import { Line } from "../kit/line";
import { see, useCamera, type Pose } from "../kit/camera";
import { clamp01, go, mix, SETTLE, SWING } from "../kit/ease";
import { Cursor3D, pressed } from "../kit/stage";
import { addPose, Surface, type Face, type Step } from "../kit/surface";
import type { Scene, SceneProps } from "../kit/world";
import { CART, cartFace, PAY, payFace } from "../parts/Checkout";
import { SALE } from "../parts/demo";
import { CARD, cardFace, miniFace, type Item } from "../parts/StorePage";
import type { Cue } from "../Sound";
import { f, nudge, restOf, Says, swing, useT, type Say } from "./common";
import { pageOf, slotOf, storeOf } from "./Store";

// One thing from the first click to the paid order: a card comes out of the store page and becomes the cart, the cart the payment, the payment a green check.
type Plan = {
  id: string;
  at: number;
  says: readonly Say[];
  items: readonly Item[];
  // The card the player wants.
  card: number;
  add: number;
  // Without a cart the card turns straight into the payment.
  cart?: { type: number; next: number };
  pay: number;
  paid: number;
};

// A point of a face, in its own px, in the world.
export const spotOn = (pose: Pose, face: Pick<Face, "w" | "h" | "scale">, x: number, y: number) => onPlane({ ...pose, scale: (pose.scale ?? 1) * face.scale }, face.w, face.h, x, y);
// Where the check stands, in px of the frame, and its radius. What was paid stands under it.
export const coinOf = (L: Layout) => pick(L, { x: L.W / 2 + 348, y: 400, r: 262 }, { x: L.W / 2 - 35, y: 926, r: 268 });
const paidAt = (L: Layout) => pick(L, { y: 720, size: 150 }, { y: 1248, size: 166 });
// The disc in front of the lens. `n` 0 to 1 draws the check; `t` turns the lamps.
export const showCoin = (coin: Coin, camera: THREE.PerspectiveCamera, L: Layout, orbit: { x: number; y: number } | null, held: Held, n: number, t: number) => {
  put(coin, placeOf(camera, orbit, L.W, L.H, held));
  coin.updateMatrixWorld(true);
  coin.draw(n);
  coin.face.own.value = pick(L, 0.9, 0.5);
  for (const m of [coin.face, coin.ink]) lampsTo(m, camera, 0.35, -0.15 + 0.012 * t, 0);
};
const OUT = 15;

export const buyScene = ({ id, at, says, items, card, add, cart, pay, paid }: Plan): Scene => {
  const T = { add: f(add), type: f(cart?.type ?? 0), next: f(cart?.next ?? 0), pay: f(pay), paid: f(paid) };
  const toPay = cart ? T.next : T.add;
  const View: React.FC<SceneProps> = ({ len }) => {
    const t = useT();
    const L = useLayout();
    const rest = restOf(L);
    const k = fill(L, CART.w);
    const own = cardFace(items[card], fill(L, CARD.w), `.page .qs-btn{scale:${(1 - 0.05 * pressed(t, T.add)).toFixed(4)}}`);
    const letters = Math.max(0, Math.min(SALE.player.length, Math.floor((t - T.type) / 3) + 1));
    const steps: Step[] = [{ at: -99, face: miniFace(items, card, storeOf(L).scale), pose: slotOf(L, card) }, { at: 0, frames: OUT, face: own, pose: rest, solid: true }];
    if (cart) steps.push({ at: T.add + 2, frames: 13, face: cartFace(k, { name: SALE.player.slice(0, letters), line: go(t, T.add + 8, 11), press: pressed(t, T.next), ready: go(t, T.type + SALE.player.length * 3 - 2, 7) }), pose: rest });
    steps.push({ at: toPay + 2, frames: 13, face: payFace(k, { paying: t > T.pay + 1, press: pressed(t, T.pay), spin: (t - T.pay) * 24 }), pose: rest });
    const wave = T.pay + 1;
    const full = wave + 11;
    // It gives way under every click and swings a little with the camera.
    const kick = [T.add, ...(cart ? [T.next] : []), T.pay].reduce((v, c) => v + nudge(t, c + 2, 5, 13), 0);
    // On its way out of the page it rises towards the lens and leans into the turn.
    const lift = Math.sin(Math.PI * go(t, 0, OUT + 3, (x) => x));
    const move: Pose = { y: swing(t, len, 9, 2), z: -110 * kick + 210 * lift, rx: 4 * kick - 13 * lift, ry: swing(t, T.paid, 7) - 16 * lift };
    const away = go(t, 0, OUT + 3, SWING);
    const left = go(t, T.add + 3, 9, (x) => x);
    const now = addPose(rest, move);
    const click = (face: Pick<Face, "w" | "h" | "scale">, x: number, yy: number) => spotOn(now, face, x, yy);
    const b = { x: CARD.w / 2, y: CARD.h - 44 };
    // The cursor comes in from below. Without a cart the same one goes on to the payment; with one the player types in between, and it comes back for each click.
    const start = Math.max(4, T.add - 17);
    const [low, off] = [spotOn(now, own, CARD.w * pick(L, 0.96, 1.04), CARD.h * pick(L, 1.06, 1.16)), 0.84];
    const toPayButton = click({ ...PAY, scale: k }, PAY.w * 0.76, PAY.button.y + 8);
    const { m } = useCamera();
    const spot = (n: { x: number; y: number; z: number }) => see(m, n.x, n.y, n.z);
    const press = spot(click({ ...PAY, scale: k }, PAY.button.x, PAY.button.y));
    const check = coinOf(L);
    // The wave starts under the finger, runs over the whole frame, and comes together as the check.
    const pose = (time: number) => {
      const set = bench();
      set.camera.position.set(0, 0, 0);
      set.camera.quaternion.identity();
      set.camera.updateMatrixWorld();
      set.gem.visible = false;
      set.coin.visible = time >= wave;
      if (set.coin.visible) {
        const reach = Math.hypot(L.W, L.H) * 0.86;
        const grow = go(time, wave, full - wave, (x) => x ** 1.35);
        const fold = go(time, full + 1, T.paid - full - 1, (x) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2));
        const settle = time > T.paid ? 0.09 * Math.sin((time - T.paid) * 0.62) * Math.exp(-(time - T.paid) / 5) : 0;
        // It stands there like a real one: it leans from side to side, and light runs over it.
        const still = go(time, T.paid, 14) * (1 - go(time, len - 12, 12, SWING));
        const r = mix(mix(24, reach, grow), check.r, fold) * (1 + settle);
        const q = Math.max(0.25 * grow, fold);
        showCoin(set.coin, set.camera, L, null, { x: mix(press.x, check.x, q), y: mix(press.y, check.y, q), size: r, depth: 6, rx: 34 * Math.sin(Math.PI * clamp01(fold)) + 7 * Math.sin((time - T.paid) * 0.09) * still, ry: -24 * Math.sin((time - T.paid) * 0.07) * still }, go(time, T.paid - 1, 11, SETTLE), time - len);
        set.coin.wave.uDeep.value = 1 - go(time, T.paid - 9, 9, (x) => x * x);
        set.coin.wave.uRipple.value = 0.34 * go(time, wave, 5) * (1 - go(time, T.paid - 8, 10));
        set.coin.wave.uGlint.value = time < T.paid ? -9 : -1.5 + 3 * (((time - T.paid - 4) / 34) % 1.5);
        set.coin.wave.uPhase.value = (time - wave) * 1.1;
      }
      return { focus: 6, aperture: 0, bloom: 0.1 };
    };
    const paidRow = paidAt(L);
    return (
      <>
        {left < 1 ? <Surface steps={[{ at: -99, face: pageOf(L, items, `.page .qs-card:nth-child(${card + 1}){opacity:0!important}`), pose: storeOf(L).pose }]} move={{ z: -760 * away - 300 * left, ry: 20 * away, y: -30 * away }} shadow opacity={(1 - 0.45 * away) * (1 - left)} fast={away < 1} /> : null}
        {t < full + 1 ? <Surface steps={steps} move={move} shadow card mirror={(cart ? pick(L, 0.4, 0.7) : 1) * go(t, OUT, 10)} fast={t < OUT} track="hero" over={60} /> : null}
        {t >= wave - 1 ? <GlLayer z={8800} shot={() => bench().shot} aim={(shot) => (shot.pose = pose)} /> : null}
        <Line rows={[`Paid $${SALE.price}`]} size={paidRow.size} at={T.paid} out={len - 6} y={paidRow.y} />
        <Cursor3D travel={Math.min(14, T.add - 3 - start)} from={start} to={cart ? T.add + 7 : T.pay + 6} clicks={cart ? [T.add] : [T.add, T.pay]} stops={[{ at: 0, ...low }, { at: T.add - 3, ...click(own, b.x + 108, b.y + 6) }, ...(cart ? [] : [{ at: T.pay - 3, travel: Math.min(26, T.pay - T.add - 9), ...toPayButton }])]} />
        {cart ? <Cursor3D from={T.next - 16} to={T.next + 7} clicks={[T.next]} stops={[{ at: 0, ...low }, { at: T.next - 3, ...click({ ...CART, scale: k }, CART.w * off, CART.button.y + 14) }]} /> : null}
        {cart ? <Cursor3D from={T.pay - 16} to={T.pay + 6} clicks={[T.pay]} stops={[{ at: 0, ...low }, { at: T.pay - 3, ...toPayButton }]} /> : null}
        <Says says={says} len={len} plain={go(t, wave - 1, 4, (x) => x) * (1 - go(t, T.paid - 4, 8, (x) => x))} />
      </>
    );
  };
  return {
    id,
    at,
    View,
    moves: (_, L) => {
      const hero = heroOf(L);
      const lean = (a: number, to: number, x = 0): { a: number; to: number; x: number } => ({ a, to, x });
      const turns = [lean(0, 7), ...(cart ? [lean(T.add, -8), lean(T.next, 8)] : [lean(T.add, -8)]), lean(T.paid - 6, 0)];
      return {
        open: [[0, 60, 10], [T.add + 8, 26, 8]],
        yaw: turns.map((s) => [s.a, s.to, 16, SWING] as const),
        pitch: [[0, 2, 14, SWING], [T.add, -3, 18, SWING], [toPay, 2, 18, SWING], [T.paid - 6, 0, 12, SWING]],
        // In on what is about to be pressed, and back.
        zoom: [[0, 1.03, 14, SWING], [T.add - 12, 1.07, 14, SETTLE], [T.add + 1, 1, 12, SWING], ...(cart ? ([[T.type, 1.05, T.next - T.type, SETTLE], [T.next + 1, 1, 12, SWING]] as const) : []), [T.pay - 15, 1.16, 17, SETTLE], [T.pay + 12, 1, 1]],
        y: [[T.add - 12, hero.y * 0.1, 14, SETTLE], [T.add + 1, 0, 12, SWING]],
        glow: [[0, 0.7, 20], [T.pay + 12, 0.35, 1]],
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
      { at: T.pay + 1, to: T.pay + 13, sound: "whoosh", event: "a green wave runs over the frame", gain: 0 },
      { at: T.paid - 9, to: T.paid, sound: "riser", event: "it comes together", gain: -8 },
      { at: T.paid, sound: "thud", event: "the check is there", gain: -3 },
      { at: T.paid + 1, sound: "chime", event: "the order is paid", gain: -1, duck: 2.5 },
    ],
  };
};
