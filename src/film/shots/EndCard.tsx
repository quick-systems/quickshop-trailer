import { useCurrentFrame } from "remotion";
import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faArrowRight } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { primaryCta } from "@/components/home/parts";
import { sans } from "../core/fonts";
import { pick, useLayout } from "../core/layout";
import { accent, DISCLAIMER, headline, Logo, PURPLE, URL } from "../core/ui";
import { Viewport } from "../core/viewport";
import { Camera } from "../kit/camera";
import { clamp01, decay, go, pop, SETTLE, track } from "../kit/ease";
import { pulse, Shards, thump } from "../kit/energy";
import { Gem, restOf } from "../kit/gem";
import { LightSweep, Plane3D } from "../kit/plane";
import type { Shot, ShotProps } from "../kit/reel";
import { Cursor3D, flip, pressed, Stage } from "../kit/stage";
import { beat } from "../kit/time";
import type { Cue } from "../Sound";

// The same card ends every ad. The rank turns into the logo; everything else is on within half a second and stays.
const BUTTON = { w: 212, h: 48 };
// Between two frames, so none of them catches the logo exactly on its edge and its blur can be measured.
const TURN = 2.05;
const CLICK = Math.round(beat(4));

// `first` stands before "No card needed", for the ad that is about moving over.
const makeView = (first?: string): React.FC<ShotProps> =>
  function EndCard() {
    const t = useCurrentFrame();
    const L = useLayout();
    const tint = PURPLE;
    const rest = restOf(L);
    const f = flip(t, TURN, 8);
    const burst = decay(t, CLICK, 26);
    const press = pressed(t, CLICK);
    const kick = pulse(t, 2, 2);
    const lens = {
      zoom: track(t, 1.12, [[0, 1, 14], [CLICK, 1.03, 50, SETTLE]]) + 0.02 * kick,
      yaw: track(t, -14, [[0, -5, 14], [4, 7, 110, SETTLE]]),
      pitch: track(t, 6, [[0, 2, 14], [4, -3, 110, SETTLE]]),
    };
    const rise = (at: number): React.CSSProperties => ({ opacity: clamp01(go(t, at, 8) * 1.6), transform: `translateY(${(1 - go(t, at, 8)) * 60}px)` });
    const row = (top: number, size: number, weight: number, colour: string): React.CSSProperties => ({ position: "absolute", left: 0, right: 0, top, fontFamily: sans, fontSize: size, fontWeight: weight, letterSpacing: "-0.035em", lineHeight: 1.2, color: colour, textAlign: "center", whiteSpace: "nowrap" });
    const S = pick(L, { logo: 104, name: 268, size: 170, tag: 84, url: 772, urlSize: 68, note: 862, noteSize: 42, legal: 960, legalSize: 30 }, { logo: 150, name: 440, size: 180, tag: 94, url: 1128, urlSize: 80, note: 1232, noteSize: 50, legal: 1396, legalSize: 32 });
    const button = { x: pick(L, 0, -35), y: pick(L, 666, 1008) - L.H / 2, scale: pick(L, 3, 3.7) };
    const b = pop(t, 4, 14);
    const tagline = L.tall ? ["The webstore for", "Minecraft servers."] : ["The webstore for Minecraft servers."];
    const legal = L.tall ? DISCLAIMER.split(/(?<=\.) /) : [DISCLAIMER];
    return (
      <Camera lens={lens}>
        <Stage tint={tint} glow={1.1 + 1.1 * burst + 0.2 * kick}>
          {f.first ? <Gem at={rest} spin={f.out} glow={0.5} /> : null}
          <div style={{ position: "absolute", left: rest.x, top: rest.y, zIndex: 8000, opacity: f.second ? 1 : 0, transform: `translate(-50%, -50%) perspective(900px) rotateY(${f.second ? f.back : 90}deg) scale(${1 + 0.07 * thump(t, 7, 10) + 0.05 * thump(t, CLICK + 1, 12)})` }}>
            <div style={{ position: "relative" }}>
              <Logo height={S.logo} />
              <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: S.logo / 2 }}>
                <LightSweep at={go(t, CLICK + 4, 26, SETTLE)} strength={t > CLICK + 4 && t < CLICK + 30 ? 0.9 : 0} />
              </div>
            </div>
          </div>
          <div style={{ position: "absolute", left: pick(L, 0, L.left), width: pick(L, L.W, L.w), top: 0, height: L.H, zIndex: 8000 }}>
            <div style={{ position: "absolute", left: 0, right: 0, top: S.name, textAlign: "center", ...rise(-1) }}>
              <div data-word="" style={{ ...headline(S.size), lineHeight: 1.06 }}>quickshop</div>
              <div data-word="" style={{ ...headline(S.tag), lineHeight: 1.04, marginTop: 8 }}>
                {tagline.map((part) => (
                  <div key={part}>
                    <span style={{ display: "inline-block", ...accent(tint) }}>{part}</span>
                  </div>
                ))}
              </div>
            </div>
            <div style={rise(5)}>
              <div style={row(S.url, S.urlSize, 600, "#fff")}>{URL}</div>
              <div style={row(S.note, S.noteSize, 500, "rgba(255,255,255,0.82)")}>
                {first ? <span style={{ color: "#fff", fontWeight: 650 }}>{first} </span> : null}
                No card needed{first ? "." : ""}
              </div>
            </div>
            <div style={{ opacity: go(t, 6, 8) }}>
              {legal.map((part, i) => (
                <div key={part} style={{ ...row(S.legal + i * 44, S.legalSize, 500, "rgba(255,255,255,0.68)"), letterSpacing: "-0.022em" }}>
                  {part}
                </div>
              ))}
            </div>
          </div>
          <Shards at={4} x={rest.x - L.W / 2} y={rest.y - L.H / 2} z={0} count={18} power={36} size={20} seed="logo" />
          <Shards at={CLICK} x={button.x} y={button.y} z={40} count={44} power={96} size={26} seed="click" under />
          <Plane3D x={button.x} y={button.y} z={0} w={1000} h={900} opacity={0.9 * burst} over={-40}>
            <div style={{ width: "100%", height: "100%", background: `radial-gradient(closest-side, #fff, color-mix(in srgb, ${tint.b} 70%, #fff) 22%, transparent)` }} />
          </Plane3D>
          <Plane3D x={button.x} y={button.y} z={20} scale={button.scale * (0.6 + 0.4 * b) * (1 - 0.09 * press) * (1 + 0.012 * Math.sin(t * 0.16) + 0.05 * thump(t, CLICK + 7, 12))} opacity={clamp01(b * 2)} w={BUTTON.w} h={BUTTON.h} crisp={3} radius={12} track="button">
            <Viewport width={BUTTON.w} style={{ display: "flex", justifyContent: "center" }}>
              <span className={primaryCta} style={{ width: BUTTON.w, position: "relative", overflow: "hidden", fontSize: 18 }}>
                Start for free
                <FontAwesomeIcon icon={faArrowRight} className="text-sm" />
                <LightSweep at={go(t, 20, 22, SETTLE)} strength={t > 20 ? 0.5 : 0} />
              </span>
            </Viewport>
          </Plane3D>
          <Cursor3D from={CLICK - 18} to={CLICK + 24} travel={13} size={pick(L, 88, 104)} clicks={[CLICK]} stops={[{ at: 0, x: button.x + 420, y: button.y + pick(L, 330, 560), z: 40 }, { at: CLICK - 3, x: button.x + BUTTON.w * button.scale * 0.33, y: button.y + 18, z: 40 }]} />
        </Stage>
      </Camera>
    );
  };

const cues: Cue[] = [
  { at: 0, sound: "logo", event: "rank turns into the logo", gain: 1, duck: 2 },
  { at: 5, sound: "pop", event: "button appears", gain: -3 },
  { at: CLICK, sound: "click", event: "Start for free is pressed", gain: 2 },
  { at: CLICK, sound: "impact", event: "light breaks out of the button", gain: -3, duck: 2.5 },
  { at: CLICK + 4, to: CLICK + 30, sound: "sweep", event: "light runs over the logo", gain: 2 },
];

export const endCard = (first?: string): Pick<Shot, "View" | "cues"> => ({ View: makeView(first), cues });
