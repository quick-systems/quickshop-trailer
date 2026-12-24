import type { FilmSpec, SceneFile } from "./Film";
import { PURPLE } from "./core/ui";
import * as autopilot from "./scenes/Autopilot";
import * as byHand from "./scenes/ByHand";
import * as checkout from "./scenes/Checkout";
import * as cta from "./scenes/Cta";
import * as dashboard from "./scenes/Dashboard";
import * as deliver from "./scenes/Deliver";
import * as hook from "./scenes/Hook";
import * as imports from "./scenes/Import";
import * as network from "./scenes/Network";
import * as payout from "./scenes/Payout";
import * as pricing from "./scenes/Pricing";
import * as steps from "./scenes/Steps";
import * as store from "./scenes/Store";
import * as themes from "./scenes/Themes";
import * as world from "./scenes/World";

type Module = Omit<SceneFile, "scene">;
const file = <M extends Module>(m: M, scene: SceneFile["scene"]): SceneFile => ({ scene, previews: m.previews, cues: m.cues });

const Hook = file(hook, hook.Hook);
const Store = file(store, store.Store);
const Steps = file(steps, steps.Steps);
const Themes = file(themes, themes.Themes);
const Checkout = file(checkout, checkout.Checkout);
const World = file(world, world.World);
const Payout = file(payout, payout.Payout);
const Deliver = file(deliver, deliver.Deliver);
const Network = file(network, network.Network);
const Dashboard = file(dashboard, dashboard.Dashboard);
const Autopilot = file(autopilot, autopilot.Autopilot);
const Import = file(imports, imports.Import);
const Pricing = file(pricing, pricing.Pricing);
const Cta = file(cta, cta.Cta);
const ByHand = file(byHand, byHand.ByHand);

// Lengths in beats. The light meets Steve on the second drop: beat 107 of the main film.
export const MAIN: FilmSpec = {
  id: "Main",
  edit: "main",
  tint: PURPLE,
  cuts: [
    [Hook, "main", 7],
    [Store, "main", 12],
    [Steps, "main", 16],
    [Themes, "main", 19],
    [Checkout, "main", 23],
    [World, "main", 10],
    [Payout, "main", 16],
    [Deliver, "main", 16],
    [Network, "main", 19],
    [Dashboard, "main", 21],
    [Autopilot, "main", 14],
    [Import, "main", 10],
    [Pricing, "main", 13],
    [Cta, "main", 14],
  ],
};

export const SHORTS: readonly FilmSpec[] = [
  { id: "Short01-overview", edit: "overview", tint: PURPLE, cuts: [[Hook, "main", 7], [Store, "overview", 10], [Checkout, "overview", 17], [Deliver, "overview", 13], [Payout, "overview", 11], [Cta, "end", 12]] },
  { id: "Short02-delivery", edit: "delivery", tint: { a: "#0b5a44", b: "#34d399" }, cuts: [[ByHand, "main", 10], [Checkout, "delivery", 22], [Deliver, "long", 26], [Cta, "end", 12]] },
  { id: "Short03-switch", edit: "switch", tint: { a: "#8a3a0c", b: "#fb923c" }, cuts: [[Import, "short", 40], [Pricing, "switch", 18], [Cta, "end", 12]] },
  { id: "Short04-setup", edit: "setup", tint: { a: "#143a8a", b: "#60a5fa" }, cuts: [[Steps, "long", 58], [Cta, "end", 12]] },
  { id: "Short05-themes", edit: "short", tint: { a: "#7a1450", b: "#f472b6" }, cuts: [[Themes, "short", 25], [Cta, "short", 10]] },
  { id: "Short06-payouts", edit: "short", tint: { a: "#2b2a8f", b: "#7a73ff" }, cuts: [[Payout, "short", 25], [Cta, "short", 10]] },
  { id: "Short07-network", edit: "short", tint: { a: "#0b4f5c", b: "#22d3ee" }, cuts: [[Network, "short", 25], [Cta, "short", 10]] },
  { id: "Short08-pricing", edit: "short", tint: { a: "#7a5a08", b: "#fbbf24" }, cuts: [[Pricing, "short", 25], [Cta, "short", 10]] },
];

export const FILMS: readonly FilmSpec[] = [MAIN, ...SHORTS];
