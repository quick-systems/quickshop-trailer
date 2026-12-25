import { useCurrentFrame } from "remotion";
import Studio from "@/components/home/Studio";
import { en } from "@/content/home/copy";
import { pick, useLayout } from "../core/layout";
import { Storefront } from "../core/store";
import { Viewport } from "../core/viewport";
import { Camera } from "../kit/camera";
import { decay, go, SETTLE, track } from "../kit/ease";
import { onPlane, Plane3D } from "../kit/plane";
import { Headline, type Shot } from "../kit/reel";
import { Cursor3D, Stage } from "../kit/stage";
import type { Word } from "../kit/text";
import { beat } from "../kit/time";
import { STORE } from "../parts/demo";
import { EMERALD } from "../parts/emerald";
import { THEME_LIST } from "../parts/Screens";
import { Film } from "../state";

const ADDRESS = "store.example.net";
const PAGE = { w: 390, h: 420 };
const BAR = 50;
const FIELD = { w: 350, h: 126 };
const CSS = `
.film-domain{background:#101016;height:100%;box-sizing:border-box}
.film-domain #customize{margin:0!important;padding:0!important;max-width:none}
.film-domain #customize>div:first-child,.film-domain .sticky [role=group]{display:none!important}
.film-domain #customize>div{margin:0!important}
.film-domain-bar .qs-studio>div:not(.sticky),.film-domain-bar .sticky>div:not(:first-child){display:none!important}
.film-domain-bar .sticky{border:0!important}
.film-domain-bar .sticky>div:first-child{height:${BAR}px;padding:0 14px}
.film-domain-bar .sticky p{font-size:17px;padding:5px 14px;color:#fff;gap:9px}
.film-domain-bar .sticky p svg{font-size:14px}
.film-domain-bar .sticky p span.rounded{font-size:13px;padding:1px 6px}
.film-domain-field{padding:16px;background:#0e0e13}
.film-domain-field .qs-studio{border-color:transparent!important;background:transparent!important;box-shadow:none!important}
.film-domain-field .sticky,.film-domain-field .qs-studio>div>div:not([role=tabpanel]),.film-domain-field [role=tabpanel]>div:not(:nth-child(6)){display:none!important}
.film-domain-field [role=tabpanel]>div{margin:0!important}
.film-domain-field :is(label,p,span){font-size:15px;color:rgba(255,255,255,.7);white-space:nowrap}
.film-domain-field .justify-between>span{display:none}
.film-domain-field button>span{left:0}
.film-domain-field input{font-size:18px}
.film-domain-store .qs-sub,.film-domain-store .qs-net,.film-domain-store .qs-redeem,.film-domain-store .qs-toolbar{display:none!important}
`;
const Demo: React.FC<{ on: boolean }> = ({ on }) => (
  <Film state={{ "Studio.themeId": "aurora", "Studio.palette": "midnight-sun", "Studio.settings": { ...en.studio.defaults, name: STORE, logo: EMERALD, accent: "#a855f7", cards: "solid", buttons: "rounded", header: "gradient", columns: "3", radius: 14, domainOn: on, domain: ADDRESS } }}>
    <Studio themes={THEME_LIST} locale="en" siteHost="quickshop.kotelek.dev" t={en.studio} />
  </Film>
);

// The switch for an own domain goes on and the address above the store changes with it.
export const domainShot = ({ at, lines, size }: { at: number; lines: readonly (readonly Word[])[]; size?: number }): Pick<Shot, "View" | "cues"> => {
  const ON = Math.round(beat(at));
  return {
    View: ({ tint }) => {
      const t = useCurrentFrame();
      const L = useLayout();
      const on = t >= ON;
      const kick = decay(t, ON, 12);
      const field = { x: pick(L, 250, -20), y: pick(L, 208, 345) + 200 * (1 - go(t, -4, 22)), z: 230, ry: pick(L, 14, 10), rx: 8, rz: -1.5, scale: pick(L, 1.65, 1.98) };
      const store = { x: pick(L, 440, -35), y: pick(L, -40, 95), z: -120, ry: pick(L, -16, -11), rx: 5, rz: 1, scale: pick(L, 1.95, 2.3) };
      const press = onPlane(field, FIELD.w, FIELD.h, 38, 70);
      return (
        <Camera lens={{ y: track(t, 0, [[ON - 4, pick(L, -40, -40), 26, SETTLE]]), zoom: track(t, 0.92, [[-6, 1, 24], [ON - 4, 1.1, 30, SETTLE]]) + 0.0008 * t, yaw: track(t, -18, [[-6, -4, 40, SETTLE], [ON, 7, 50, SETTLE]]), pitch: track(t, 8, [[-6, 1, 40, SETTLE]]) }}>
          <Stage tint={tint} glow={1 + 0.4 * kick}>
            <style>{CSS}</style>
            <Plane3D {...store} w={PAGE.w} h={PAGE.h} crisp={3} radius={24} shadow card track="store" sweep={go(t, ON, 26, SETTLE)}>
              <div style={{ position: "absolute", inset: 0, borderRadius: 24, overflow: "hidden", background: "#101016" }}>
                <Viewport className="qs-home film-domain film-domain-bar" width={PAGE.w} height={BAR}>
                  <Demo on={on} />
                </Viewport>
                <div style={{ position: "absolute", top: 0, left: 0, width: PAGE.w, height: BAR, background: "#34d399", opacity: 0.4 * kick, mixBlendMode: "screen" }} />
                <div style={{ position: "absolute", top: BAR, left: 0 }}>
                  <Viewport className="film-domain-store" width={PAGE.w} height={PAGE.h - BAR}>
                    <Storefront theme="aurora" palette="midnight-sun" name={STORE} logo={EMERALD} hide={["motd", "buyers"]} />
                  </Viewport>
                </div>
              </div>
            </Plane3D>
            <Plane3D {...field} w={FIELD.w} h={FIELD.h} crisp={3} radius={20} shadow card track="field">
              <Viewport className="qs-home film-domain film-domain-field" width={FIELD.w} height={FIELD.h} style={{ borderRadius: 20 }}>
                <Demo on={on} />
              </Viewport>
            </Plane3D>
            <Cursor3D from={0} to={ON + 16} travel={12} size={pick(L, 64, 86)} clicks={[ON]} stops={[{ at: 0, ...onPlane(field, FIELD.w, FIELD.h, 250, 130) }, { at: ON - 3, ...press }]} />
            <Headline lines={lines} size={size} tint={tint} />
          </Stage>
        </Camera>
      );
    },
    cues: [
      { at: ON, sound: "toggle", event: "own domain goes on" },
      { at: ON + 2, sound: "chime", event: "address changes", gain: -5 },
    ],
  };
};
