import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { pick, useLayout, type Layout } from "../core/layout";
import { Storefront, type Product } from "../core/store";
import { Logo } from "../core/ui";
import { Viewport } from "../core/viewport";
import { anchorsOf } from "../island/view";
import { MEADOW } from "../island/voxel";
import { Camera, useCamera, type Lens, type Pose } from "../kit/camera";
import { clamp01, decay, go, mix, pop, RELEASE, SETTLE, SWING, track, type Stop } from "../kit/ease";
import { pulse, Shards, Streak, thump, wobble } from "../kit/energy";
import { between, Gem, lensOf, restOf, useSpot, type Spot } from "../kit/gem";
import { Line } from "../kit/line";
import { useMarks, type Box } from "../kit/marks";
import { onPlane, Plane3D } from "../kit/plane";
import type { Shot, ShotProps } from "../kit/reel";
import { Cursor3D, flip, Impact, Island3D, pressed, shake, Stage, useIslandPose, type IslandPose } from "../kit/stage";
import { beat } from "../kit/time";
import { QUICK, QuickPay, Receipt } from "../parts/Buying";
import { SALE, STORE } from "../parts/demo";
import { EMERALD } from "../parts/emerald";
import { QUICK_FORM, QuickForm } from "../parts/Screens";
import { MONEY, MoneyPanel, payment } from "../parts/Stripe";
import type { Cue } from "../Sound";

// One take without a cut, as long as an ad needs it: the store opens around the rank, the owner adds it, a player buys it, the camera
// follows it down to the island and on to the seller's Stripe account. All times are beats of the shot, and every station but the store can be left out.
export type Say = {
  rows: readonly string[];
  size: readonly [wide: number, tall: number];
  at: number;
  out: number;
  scale?: readonly number[];
  // Puts the logo over it.
  logo?: boolean;
  notes?: readonly { text: string; size: number; gap?: number; dim?: boolean }[];
};
type Plan = {
  says: readonly Say[];
  // When the store closes in on the card of the rank. At 0 it opens there. A buy that has turned before the shot starts leaves the store out.
  close: number;
  make?: { turn: number; name: number; price: number; art: number; add: number };
  buy?: { add?: number; turn: number; pay: number; paid: number };
  game?: { dive: number; land: number };
  money?: { up: number; row: number };
  // Where the rank goes in the end: to the place of the logo, or into the lens.
  to: "logo" | "lens";
};

const DEEP = -4200;
const QUICKLY = 8;
const NEVER = 1e6;

// Where the stations stand. In 9:16 they hang under the headline, in 16:9 next to it.
const placesOf = (L: Layout) => {
  const x = pick(L, 395, -35);
  // The world's px of a place on the frame, as long as the camera looks straight at it.
  const y = (v: number) => v - L.H / 2;
  const low = pick(L, 1900, 2700);
  return {
    x,
    low,
    page: { far: pick(L, 1.72, 1.64), scale: pick(L, 1.72, 2.23), top: 884, near: 610 },
    form: { x, y: pick(L, 62, y(1075)), z: 0, scale: pick(L, 2.45, 2.62) },
    pay: { x, y: pick(L, 66, y(1128)), z: 0, scale: pick(L, 2.45, 2.62) },
    isle: { x, y: pick(L, 250, 425), z: DEEP, size: pick(L, 1.6, 2), pitch: 18 },
    money: { x, y: low + pick(L, 10, y(1105)), z: DEEP, scale: pick(L, 2.3, 2.55) },
    mid: L.W / 2 + x,
  };
};
type Places = ReturnType<typeof placesOf>;

const PAGE = { w: 390, pad: 16 };
const PAGE_CSS = `
.ad-store .qs-store.qs-store.qs-store>.qs-layer,.ad-store .qs-net,.ad-store .qs-sub,.ad-store .qs-toolbar,.ad-store .qs-tabs,.ad-store .qs-redeem,.ad-store .qs-index,.ad-store .qs-featured-title,.ad-store .qs-card-desc,.ad-store .qs-card-was{display:none!important}
.ad-store .qs-section:not(.qs-section-products),.ad-store .qs-section-products>*:not(:has(.qs-card)):not(.qs-grid){display:none!important}
.ad-store .qs-card-media img{opacity:0}
.ad-store .qs-wrap{padding-top:0!important}
.ad-store .qs-header{padding:14px 0 12px!important;margin:0!important;min-height:0!important}
.ad-store .qs-brand{display:flex!important;flex-direction:row!important;align-items:center;justify-content:center;gap:12px;padding:0!important}
.ad-store .qs-logo{width:52px!important;height:52px!important;margin:0!important}
.ad-store .qs-title{font-size:32px!important;margin:0!important}
.ad-store .qs-card-name{font-size:32px!important;letter-spacing:-.02em!important}
.ad-store .qs-card-price{font-size:40px!important;letter-spacing:-.02em!important}
.ad-store .qs-btn{font-size:24px!important;height:62px!important;border-radius:16px!important}
`;
const only = (list: Product[]) => list.filter((p) => p.id === SALE.product);
const HIDE: ("motd" | "buyers")[] = ["motd", "buyers"];

const timesOf = ({ close, make, buy, game, money }: Plan) => {
  const f = (b: number | undefined) => (b === undefined ? NEVER : Math.round(beat(b)));
  return {
    close: f(close), make: f(make?.turn), name: f(make?.name), price: f(make?.price), art: f(make?.art), done: f(make?.add),
    add: f(buy?.add), turn: f(buy?.turn), pay: f(buy?.pay), paid: f(buy?.paid), dive: f(game?.dive), land: f(game?.land), up: f(money?.up), row: f(money?.row),
  };
};
type Times = ReturnType<typeof timesOf>;
const on = (at: number, stops: readonly Stop[]) => (at < NEVER ? stops : []);

const lensAt = (t: number, T: Times, P: Places, len: number, to: Plan["to"]): Lens => {
  const s = shake(t, T.land, 22);
  const k = shake(t, T.paid, 13);
  const r = shake(t, T.row, 9);
  const kick = pulse(t, 1, 2, len / beat(1) - 1.5);
  const fly = go(t, T.dive, QUICKLY, SWING);
  const out = to === "lens" ? go(t, len - 7, 7, (x) => x ** 1.35) : 0;
  return {
    x: s.x + k.x + r.x,
    y: P.low * go(t, T.up, QUICKLY, SWING) + s.y + k.y + r.y,
    z: DEEP * fly,
    zoom:
      track(t, 1.3, [
        [0, 1, 14], [10, 1.03, 60, SETTLE],
        ...on(T.make, [[T.make, 0.98, 10, SWING], [T.make + 12, 1.04, 60, SETTLE]]),
        ...(T.close > 0 ? ([[T.close - 4, 1.03, 8, SWING]] as Stop[]) : []),
        ...on(T.turn, [[T.turn, 0.98, 10, SWING], [T.pay, 1.05, T.paid - T.pay, SETTLE], [T.paid, 1, 20]]),
        ...on(T.dive, [[T.dive, 1, 8], [T.land, 1.1, 7], [T.land + 9, 1.01, 22, SETTLE], [T.land + 32, 1.05, 60, SETTLE]]),
        ...on(T.up, [[T.up, 0.97, 8], [T.row, 1.04, 30, SETTLE]]),
      ]) * (1 + 0.026 * kick) * (1 + 0.4 * out),
    yaw: track(t, 34, [
      [0, 8, 14], [8, -9, 80, SETTLE],
      ...on(T.make, [[T.make - 4, 11, 10, SWING], [T.make + 7, -6, 70, SETTLE]]),
      ...(T.close > 0 ? ([[T.close - 4, 9, 10, SWING], [T.close + 7, -5, 50, SETTLE]] as Stop[]) : []),
      ...on(T.turn, [[T.turn - 4, 9, 10, SWING], [T.turn + 7, -5, 44, SETTLE], [T.paid - 1, 9, 8, SWING], [T.paid + 7, -6, 40, SETTLE]]),
      ...on(T.dive, [[T.dive, 18, 9, SWING], [T.land, -8, 14], [T.land + 12, 13, 90, SETTLE]]),
      ...on(T.up, [[T.up, 12, 10, SWING], [T.up + 9, -8, 70, SETTLE]]),
    ]),
    pitch: track(t, -16, [
      [0, 2, 14], [10, -3, 70, SETTLE],
      ...on(T.turn, [[T.turn, 2, 30, SETTLE]]),
      ...on(T.dive, [[T.dive, 9, 9, SWING], [T.land, -1, 16], [T.land + 16, 3, 70, SETTLE]]),
      ...on(T.up, [[T.up, -5, 10, SWING], [T.up + 10, 3, 60, SETTLE]]),
    ]),
    roll: track(t, 8, [[0, 0, 14], ...on(T.dive, [[T.dive, -9, 5], [T.dive + 5, 0, 14]]), ...on(T.up, [[T.up, 6, 4], [T.up + 4, 0, 13]])]) + 0.5 * kick,
  };
};

const NONE: Box = { x: 0, y: 0, w: 0, h: 0 };
// The store's window: the card under the store's name first, then the card alone.
const usePage = (T: Times, P: Places) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const { ref, marks } = useMarks(t <= T.turn + 6, { card: (r) => r.querySelector(".qs-card"), art: (r) => r.querySelector(".qs-card-media"), buy: (r) => r.querySelector(".qs-buy") });
  // After the form it comes round with the card alone.
  const p = T.close <= 0 ? 1 : T.make < NEVER ? (t >= T.make + 5 ? 1 : 0) : go(t, T.close - 4, QUICKLY, SWING);
  const open = go(t, 0, QUICKLY);
  const card = marks.card.h ? marks.card : NONE;
  const scale = mix(P.page.far, P.page.scale, p);
  const h = mix(452, Math.max(120, card.h + 2 * PAGE.pad), p);
  const y = L.tall ? mix(P.page.top, P.page.near, p) - L.H / 2 + (h * scale) / 2 : 0;
  const sway = wobble(t, 6, 6) + wobble(t, T.close + 3, T.close > 0 ? 8 : 0);
  const pose = { x: P.x, y: y + 700 * (1 - open), z: 0, rx: mix(9, 3, p) - 58 * (1 - open), ry: mix(-10, 8, p) + 7 * Math.sin(t * 0.05) + sway, rz: 0, scale };
  return { ref, marks, h, scroll: Math.max(0, card.y - PAGE.pad) * p, pose };
};
type Page = ReturnType<typeof usePage>;
const onPage = ({ pose, h, scroll }: Page, b: Box, u = 0.5, v = 0.5) => onPlane(pose, PAGE.w, h, b.x + b.w * u, b.y + b.h * v - scroll);

const useForm = (T: Times, P: Places) => {
  const t = useCurrentFrame();
  const { ref, marks } = useMarks(t >= T.make - 5 && t < T.close + 5, { slot: (r) => r.querySelector(".h-16.w-16"), add: (r) => r.querySelector("button[type=submit]") });
  const pose: Pose = { ...P.form, y: P.form.y + 9 * Math.sin(t * 0.085), rx: 3, ry: -6 + 6 * Math.sin((t - T.make) * 0.05) + wobble(t, T.make + 4, 9), z: -90 * thump(t, T.art, 10) };
  return { ref, marks, pose };
};
type Form = ReturnType<typeof useForm>;
const onForm = ({ pose }: Form, b: Box, u = 0.5, v = 0.5) => onPlane(pose, QUICK_FORM.w, QUICK_FORM.h, b.x + b.w * u, b.y + b.h * v);

const makeView = (plan: Plan): React.FC<ShotProps> => {
  const T = timesOf(plan);
  const f = (b: number) => Math.round(beat(b));
  const pay = payment(SALE.product, SALE.player);
  // A headline that stays on through the dive keeps the rank under it.
  const busy = plan.says.some((s) => f(s.at) < T.dive && f(s.out) > T.land);
  return function Journey({ len, tint }) {
    const t = useCurrentFrame();
    const L = useLayout();
    const P = placesOf(L);
    const page = usePage(T, P);
    const form = useForm(T, P);
    const rush = Math.max(...[T.dive, T.up].map((a) => Math.sin(Math.PI * clamp01((t - a + 1) / 10))), t < 8 ? 1 - t / 8 : 0);
    return (
      <Camera lens={lensAt(t, T, P, len, plan.to)}>
        <Stage tint={tint} rush={rush} glow={1 + 0.5 * decay(t, T.paid, 30) + 0.7 * decay(t, T.land, 40) + 0.35 * decay(t, T.row, 30) + 0.22 * pulse(t, 1, 2)}>
          {t < T.turn + 5 ? <Store page={page} T={T} len={len} away={plan.to === "lens" && T.turn >= NEVER} /> : null}
          {t >= T.make - 5 && t < T.close + 5 ? <Make form={form} T={T} /> : null}
          {t >= T.turn - 5 && t < T.dive + 9 ? <Payment P={P} T={T} /> : null}
          {t >= T.dive && t < T.up + 9 ? <Isle P={P} T={T} len={len} busy={busy} /> : null}
          {t >= T.up - 1 ? <Money P={P} T={T} len={len} pay={pay} /> : null}
          <Thread page={page} form={form} P={P} T={T} len={len} to={plan.to} busy={busy} />
          {plan.says.map((s) => (
            <Line key={s.rows.join()} rows={s.rows} size={pick(L, ...s.size)} scale={s.scale} notes={s.notes} at={f(s.at)} out={f(s.out)} tint={tint}>
              {s.logo ? <Logo height={104} style={{ marginBottom: 14, marginLeft: -4 }} /> : null}
            </Line>
          ))}
        </Stage>
      </Camera>
    );
  };
};

const Store: React.FC<{ page: Page; T: Times; len: number; away: boolean }> = ({ page, T, len, away }) => {
  const t = useCurrentFrame();
  const view = useMemo(() => <Storefront theme="aurora" name={STORE} logo={EMERALD} hide={HIDE} products={only} />, []);
  const made = T.make < NEVER;
  const [off, back, out] = [flip(t, T.make, QUICKLY), flip(t, T.close, QUICKLY), flip(t, T.turn, QUICKLY)];
  const shown = (!made || off.first || back.second) && out.first;
  const turn = !out.first ? 90 : t >= T.turn - 5 ? out.out : made && t >= T.close - 5 ? (back.second ? back.back : -90) : made ? (off.first ? off.out : 90) : 0;
  // Turned over, it steps back, so it clears the headline.
  const dip = Math.max(...[out, ...(made ? [off, back] : [])].map((f) => Math.sin(Math.PI * f.p)));
  const kick = decay(t, T.add, 9);
  const gone = away ? go(t, len - 7, 7, RELEASE) : 0;
  return (
    <div style={{ opacity: shown ? undefined : 0 }}>
      <style>{`${PAGE_CSS}.ad-store .qs-buy{scale:${1 - 0.08 * pressed(t, T.add)}}`}</style>
      <Plane3D {...page.pose} y={page.pose.y + 1300 * gone} z={-80 * kick - 420 * dip} ry={page.pose.ry + turn} track="page" card fast={t < 9 || gone > 0 || [T.close, T.make, T.turn].some((a) => Math.abs(t - a) < 7)} w={PAGE.w} h={page.h} crisp={3} radius={24} shadow sweep={go(t, 8, 30, SETTLE)}>
        <Viewport width={PAGE.w} height={page.h} scroll={page.scroll} style={{ borderRadius: 24 }}>
          <div ref={page.ref} className="ad-store">
            {view}
          </div>
        </Viewport>
      </Plane3D>
      {T.add < NEVER ? <Cursor3D from={T.add - 18} to={T.turn + 1} travel={12} clicks={[T.add]} size={104} stops={[{ at: 0, ...onPage(page, page.marks.buy, 1.0, 4) }, { at: T.add - 4, ...onPage(page, page.marks.buy, 0.78, 0.55) }]} /> : null}
    </div>
  );
};

// The owner's form: a name, a price, the picture drops in, done.
const typed = (text: string, t: number, at: number, every: number) => text.slice(0, Math.max(0, Math.floor((t - at) / every) + 1));
const RANK = { name: "MVP rank", price: SALE.price.toFixed(2) };
const Make: React.FC<{ form: Form; T: Times }> = ({ form, T }) => {
  const t = useCurrentFrame();
  const come = flip(t, T.make, QUICKLY);
  const leave = flip(t, T.close, QUICKLY);
  const { marks, pose } = form;
  const slot = onForm(form, marks.slot);
  return (
    <div style={{ opacity: come.second && leave.first ? undefined : 0 }}>
      <Plane3D {...pose} z={(pose.z ?? 0) - 420 * Math.max(Math.sin(Math.PI * come.p), Math.sin(Math.PI * leave.p)) - 60 * decay(t, T.done, 9)} ry={(pose.ry ?? 0) + (come.p < 1 ? (come.second ? come.back : -90) : leave.first ? leave.out : 90)} w={QUICK_FORM.w} h={QUICK_FORM.h} crisp={3} radius={22} shadow card track="form" fast={Math.abs(t - T.make) < 7 || Math.abs(t - T.close) < 7} sweep={go(t, T.art + 1, 26, SETTLE)}>
        <div ref={form.ref} style={{ width: QUICK_FORM.w, height: QUICK_FORM.h }}>
          <QuickForm name={typed(RANK.name, t, T.name, 1.2)} price={typed(RANK.price, t, T.price, 2).replace(/\.$/, "")} art={t >= T.art && t < T.close - 4 ? "/demo/items/mvp-rank.png" : ""} press={pressed(t, T.done)} saving={false} lit={t < T.price ? "name" : t < T.art ? "price" : "none"} />
        </div>
      </Plane3D>
      <Shards at={T.art} {...slot} z={slot.z + 40} count={14} power={26} size={20} seed="slot" />
      <Cursor3D from={T.done - 17} to={T.close + 1} travel={12} clicks={[T.done]} size={104} stops={[{ at: 0, ...onForm(form, marks.add, 1.0, 3) }, { at: T.done - 4, ...onForm(form, marks.add, 0.78, 0.55) }]} />
    </div>
  );
};

// The payment comes round as the store turns away, and turns once more into its receipt when the rank drops into it.
const Payment: React.FC<{ P: Places; T: Times }> = ({ P, T }) => {
  const t = useCurrentFrame();
  const { ref, marks } = useMarks(t < T.paid + 5, { pay: (r) => r.querySelector(".qs-sim-step>div:last-child>button") });
  const come = flip(t, T.turn, QUICKLY);
  const done = flip(t, T.paid, QUICKLY);
  const kick = decay(t, T.paid + 1, 12);
  const pose: Pose = { ...P.pay, y: P.pay.y + 9 * Math.sin(t * 0.085), ry: -5 + 6 * Math.sin((t - T.turn) * 0.06) + wobble(t, T.turn + 4, 9) + wobble(t, T.paid + 4, 11), rx: 3 };
  const button = (u: number, v: number) => onPlane(pose, QUICK.w, QUICK.h, marks.pay.x + marks.pay.w * u, marks.pay.y + marks.pay.h * v);
  const turn = t < T.turn + 5 ? (come.second ? come.back : -90) : done.first ? done.out : done.back;
  const check = pop(t, T.paid + 1, 14);
  return (
    <div style={{ opacity: come.second ? undefined : 0 }}>
      <Plane3D {...pose} z={-170 * kick - 50 * decay(t, T.pay, 8)} ry={(pose.ry ?? 0) + turn} w={QUICK.w} h={QUICK.h} crisp={3} radius={22} shadow card track="pay" fast={t < T.turn + 6 || Math.abs(t - T.paid) < 7 || t > T.dive - 1} sweep={go(t, t < T.paid ? T.turn + 6 : T.paid + 6, 24, SETTLE)}>
        {done.first ? <QuickPay inner={ref} paying={t > T.pay + 1} css={`.buy-pay .qs-sim-step>div:last-child>button{scale:${1 - 0.06 * pressed(t, T.pay)}}.buy-pay .qs-spinner{rotate:${(t - T.pay) * 26}deg}`} /> : <Receipt css={`.buy-done .qs-sim-check{scale:${check}}`} />}
      </Plane3D>
      <Impact at={T.paid + 1} x={P.pay.x} y={P.pay.y} z={-40} size={380} flat={0} over={-2} bloom={0.4} />
      <Shards at={T.paid} x={P.pay.x} y={P.pay.y} z={60} count={44} power={96} size={28} seed="paid" under />
      <Cursor3D from={T.pay - 17} to={T.paid - 2} travel={12} clicks={[T.pay]} size={104} stops={[{ at: 0, ...button(1.0, 5) }, { at: T.pay - 4, ...button(0.8, 0.55) }]} />
    </div>
  );
};

// The ground gives way under the hit and comes back.
const isleAt = (t: number, T: Times, P: Places): IslandPose => ({ ...P.isle, y: P.isle.y + 62 * Math.sin(Math.max(0, t - T.land) * 0.36) * decay(t, T.land, 26), yaw: -70 + 34 * go(t, T.dive, 22) + 0.42 * (t - T.land) });
const Isle: React.FC<{ P: Places; T: Times; len: number; busy: boolean }> = ({ P, T, len, busy }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const pose = isleAt(t, T, P);
  const { pose: seen } = useIslandPose(pose);
  const { feet } = anchorsOf(seen, MEADOW);
  const ranked = t >= T.land;
  const beacon = ranked ? 0.55 + 0.6 * decay(t, T.land, 26) + 0.2 * pulse(t, 1, 2) : 0;
  const at = { x: pose.x + (feet.x * pose.size) / seen.s, y: pose.y + (feet.y * pose.size) / seen.s };
  return (
    <>
      <Island3D at={pose} track="isle" spec={MEADOW} beacon={beacon} reach={400 + (busy ? 150 : 900) * decay(t, T.land, 11)} light={ranked ? 1 : 0.6} opacity={T.up < NEVER ? 1 : 1 - go(t, len - 6, 6)} tag={{ name: SALE.player, rank: ranked ? "MVP" : undefined, size: pick(L, 66, 80), pop: ranked ? 0.55 + 0.45 * pop(t, T.land, 16) : 0.8 }} />
      <Impact at={T.land} {...at} z={DEEP} size={440} over={-1} flat={71} bloom={0.75} />
      <Shards at={T.land} x={at.x} y={at.y - 120} z={DEEP + 60} count={46} power={92} size={30} up={0.7} seed="land" under />
    </>
  );
};

const Money: React.FC<{ P: Places; T: Times; len: number; pay: ReturnType<typeof payment> }> = ({ P, T, len, pay }) => {
  const t = useCurrentFrame();
  const nudge = decay(t, T.row + 1, 10);
  const gone = go(t, len - 8, 8, RELEASE);
  const pose = moneyPose(t, T, P);
  const row = onPlane(pose, MONEY.w, MONEY.h, 58, 199);
  return (
    <>
      <Plane3D {...pose} y={pose.y + 8 * nudge + 1500 * gone} z={P.money.z - 90 * nudge} w={MONEY.w} h={MONEY.h} crisp={3} radius={22} shadow card track="money" fast={t < T.up + 9 || t > len - 9} sweep={go(t, T.row + 8, 30, SETTLE)}>
        <MoneyPanel at={T.row} payment={pay} icon={t >= T.row && t < len - 8} />
      </Plane3D>
      <Shards at={T.row} {...row} z={row.z + 40} count={26} power={70} size={24} seed="row" under />
    </>
  );
};
const moneyPose = (t: number, T: Times, P: Places) => ({ ...P.money, y: P.money.y + 9 * Math.sin(t * 0.085), rx: 4 - 5 * decay(t, T.row, 14), ry: 13 - 19 * go(t, T.up, 90, SETTLE) + 5 * Math.sin((t - T.up) * 0.045) + wobble(t, T.up + 6, 8) + wobble(t, T.row, 5) });

// The rank on its way through all of it: a list of flights, each from wherever the last one left it. It is out of sight while something else shows it.
type Leg = { at: number; frames: number; to: Spot; ease?: (x: number) => number; lift?: number; spin?: number };
const Thread: React.FC<{ page: Page; form: Form; P: Places; T: Times; len: number; to: Plan["to"]; busy: boolean }> = ({ page, form, P, T, len, to, busy }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const spot = useSpot();
  const { lens } = useCamera();
  const bob = Math.sin(t * 0.1);
  const art = page.marks.art;
  const card = onPage(page, art, 0.5, 0.52);
  const onCard = spot({ x: card.x, y: card.y + 7 * bob, z: card.z + 70 }, art.h * page.pose.scale * 0.72);
  const hang: Spot = pick(L, { x: P.mid, y: 128 + 8 * bob, s: 130 }, { x: 505, y: 742 + 10 * bob, s: 215 });
  // The form fills the space under its headline, so there the rank waits next to the text.
  const beside: Spot = pick(L, hang, { x: 822, y: 392 + 10 * bob, s: 150 });
  const isle = isleAt(t, T, P);
  const { feet } = anchorsOf({ x: 0, y: 0, s: 2, yaw: isle.yaw + lens.yaw, pitch: isle.pitch + lens.pitch }, MEADOW);
  const chest = spot({ x: isle.x + (feet.x * isle.size) / 2, y: isle.y + ((feet.y - 110) * isle.size) / 2, z: DEEP }, 70);
  const row = spot(onPlane(moneyPose(t, T, P), MONEY.w, MONEY.h, 58, 199), 70 * P.money.scale);
  // Without a store the take opens on the payment.
  const legs: Leg[] = [{ at: 0, frames: QUICKLY, to: T.turn < 0 ? hang : onCard, ease: (x) => 1 - (1 - x) ** 2.4 }];
  if (T.make < NEVER) {
    const slot = spot(onForm(form, form.marks.slot), form.marks.slot.w * P.form.scale * 0.5);
    legs.push({ at: T.make - 5, frames: 10, to: beside, ease: SWING, lift: 40, spin: 360 }, { at: T.art - 6, frames: 6, to: slot, ease: RELEASE, spin: 180 }, { at: T.close - 4, frames: QUICKLY, to: onCard, ease: SWING, lift: 120, spin: 180 });
  }
  if (T.turn >= 0 && T.turn < NEVER) {
    const from = Math.min(T.add + 1, T.turn - 4);
    legs.push({ at: from, frames: T.turn + 4 - from, to: hang, ease: SWING, lift: 60, spin: -360 });
  }
  if (T.paid < NEVER) legs.push({ at: T.paid - 6, frames: 6, to: spot(P.pay, 60), ease: RELEASE, spin: 180 });
  if (T.dive < NEVER) {
    const above: Spot = busy ? pick(L, { x: P.mid, y: 170 + 8 * bob, s: 150 }, { x: 505, y: 690 + 8 * bob, s: 210 }) : pick(L, { x: P.mid, y: 180 + 8 * bob, s: 190 }, { x: 505, y: 520 + 8 * bob, s: 330 });
    legs.push({ at: T.dive - 4, frames: 1, to: pick(L, { x: P.mid, y: 606, s: 70 }, { x: 505, y: 1128, s: 70 }) }, { at: T.dive - 1, frames: 9, to: above, spin: 540 }, { at: T.land - 6, frames: 6, to: chest, ease: RELEASE, spin: 360 });
  }
  if (T.up < NEVER) {
    const wait: Spot = pick(L, { x: P.mid, y: 700 + 8 * bob, s: 160 }, { x: 505, y: 1288 + 8 * bob, s: 230 });
    legs.push({ at: T.up - 4, frames: 10, to: wait, ease: SWING, spin: 360 }, { at: T.row - 7, frames: 7, to: row, ease: SWING, spin: -360 });
  }
  legs.push(to === "lens" ? { at: len - 7, frames: 7, to: lensOf(L), ease: (x) => x ** 1.35, spin: 0 } : { at: len - 8, frames: 8, to: restOf(L), ease: SWING, spin: 180 });
  const last = legs[legs.length - 1].at;
  // From one moment to another the form, the receipt, the player or the row has it.
  const held: [number, number][] = [[T.art, T.close - 4], [T.paid, T.dive - 1], [T.land, T.up < NEVER ? T.up - 4 : last], [T.row, last]];
  if (held.some(([a, b]) => a < NEVER && t >= a && t < b)) return null;
  let q = lensOf(L);
  let spin = 0;
  let trail: React.ReactNode = null;
  for (const leg of legs) {
    const p = go(t, leg.at, leg.frames, leg.ease);
    if (p > 0 && p < 1) trail = <Streak a={q} b={leg.to} p={p} lift={leg.lift} />;
    q = between(q, leg.to, p, leg.lift);
    spin += (leg.spin ?? 0) * p;
  }
  const calm = go(t, 0, QUICKLY) * (1 - go(t, last, 6));
  // On the card it stands the way the card does.
  const flat = t < Math.min(T.make, T.turn, T.add) || (t > T.close && t < Math.min(T.add, T.turn)) ? page.pose.ry : 0;
  return (
    <>
      {trail}
      <Gem at={q} spin={spin + (16 * Math.sin(t * 0.08) - flat) * calm} glow={0.4 + 0.25 * pulse(t, 1, 2)} opacity={T.dive < NEVER && t < T.dive + 1 && t > T.paid ? clamp01((t - T.dive + 2) / 2) : 1} />
    </>
  );
};

const makeCues = (plan: Plan) => {
  const T = timesOf(plan);
  const f = (b: number) => Math.round(beat(b));
  const has = (at: number, cues: Cue[]) => (at < NEVER ? cues : []);
  return (len: number): Cue[] => [
    { at: 0, sound: plan.says[0]?.logo ? "logo" : "thud", event: "store opens around the rank", gain: 1, duck: 3 },
    { at: 0, sound: "impact", event: "store stands", gain: -6 },
    { at: 8, to: 38, sound: "sweep", event: "light runs over the store", gain: -2 },
    ...plan.says.slice(1).map((s): Cue => ({ at: f(s.at), sound: "thud", event: `headline: ${s.rows.join(" ").replaceAll("*", "")}`, gain: -5 })),
    ...has(T.make, [
      { at: T.make - 5, to: T.make + 6, sound: "whoosh", event: "store turns into the form", pan: "gem", gain: 1 },
      ...[0, 2, 4, 6].map((k): Cue => ({ at: Math.round(T.name + k * 1.2), sound: "key", event: "name is typed", gain: -4, pan: 0.03 * k })),
      ...[0, 1, 2, 3].map((k): Cue => ({ at: T.price + k * 2, sound: "key", event: "price is typed", gain: -4, pan: 0.03 * k })),
      { at: T.art, sound: "pop", event: "picture drops into the form", gain: 1, duck: 1.5 },
      { at: T.art, sound: "thud", event: "form takes the picture", gain: -3 },
      { at: T.done, sound: "click", event: "rank is added", gain: 1, pan: 0.12 },
      { at: T.done + 1, sound: "chime", event: "rank is in the store", gain: -2, duck: 2 },
    ]),
    ...(T.close > 0 ? [{ at: T.close - 4, to: T.close + 6, sound: "whoosh", event: "store shows the card", pan: "page", gain: 1 } as Cue] : []),
    ...has(T.add, [{ at: T.add, sound: "click", event: "Add to cart is pressed", gain: 1, pan: 0.12 }, { at: T.add + 1, sound: "pop", event: "rank leaves the card", gain: -2 }]),
    ...has(T.turn, [
      ...(T.turn > 0 ? [{ at: T.turn - 5, to: T.turn + 6, sound: "whoosh", event: "store turns into the payment", pan: "gem", gain: 1 } as Cue] : []),
      { at: T.pay, sound: "click", event: "Pay is pressed", gain: 1, pan: 0.12 },
      { at: T.pay + 1, to: T.paid, sound: "riser", event: "payment is processing", gain: -5 },
      { at: T.paid, sound: "chime", event: "Paid $9.99", gain: 2, duck: 3 },
      { at: T.paid, sound: "impact", event: "receipt stands", gain: -3 },
    ]),
    ...has(T.dive, [
      { at: T.dive - 3, to: T.dive + 10, sound: "whoosh", event: "camera dives after the rank", pan: "camera", gain: 2 },
      { at: T.dive - 10, to: T.land, sound: "riser", event: "tension before it lands", gain: 0, duck: 1.5 },
      { at: T.land, sound: "impact", event: "rank lands on the player", gain: 2, duck: 4 },
      { at: T.land, to: T.land + 60, sound: "beam", event: "light stands over the island" },
      { at: T.land + 3, sound: "rankup", event: "[MVP] tag opens", gain: 1, duck: 2 },
    ]),
    ...has(T.up, [
      { at: T.up - 3, to: T.up + 9, sound: "whoosh", event: "camera drops to the Stripe account", pan: "camera", gain: 2 },
      { at: T.up + 5, sound: "thud", event: "account stands", gain: -5 },
      { at: T.row, sound: "chime", event: "payment is in the account", gain: 2, duck: 3 },
      { at: T.row, sound: "impact", event: "row takes the rank", gain: -5 },
      ...[3, 6, 9, 12].map((d): Cue => ({ at: T.row + d, sound: "tick", event: "digits roll", gain: -3 - d / 4, pan: 0.1 })),
    ]),
    { at: len - 10, to: len + 2, sound: "whoosh", event: plan.to === "lens" ? "rank fills the frame" : "rank leaves for the logo", pan: "gem", gain: 1 },
  ];
};

export const journeyShot = (plan: Plan): Pick<Shot, "View" | "cues"> => ({ View: makeView(plan), cues: makeCues(plan) });
