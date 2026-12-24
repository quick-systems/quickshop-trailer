import { FontAwesomeIcon } from "@/../node_modules/@fortawesome/react-fontawesome";
import { faArrowRight } from "@/../node_modules/@fortawesome/free-solid-svg-icons";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { primaryCta } from "@/components/home/parts";
import { en } from "@/content/home/copy";
import { sans } from "../core/fonts";
import { pick, useLayout } from "../core/layout";
import { enter, ramp } from "../core/motion";
import { Copy, Cursor, DISCLAIMER, Logo, pressScale, PURPLE, URL } from "../core/ui";
import { Place, Viewport } from "../core/viewport";
import type { Cues, Previews, Scene } from "../scene";

const LINES = ["Your store could be", "live tonight."];
// The last hit of the music lands on this frame.
export const CTA_CLICK = 64;

export const previews: Previews = {
  main: { dur: 180, lines: LINES },
  end: { dur: 154, lines: LINES },
  short: { dur: 129, lines: LINES },
};

const sounds: Cues[string] = [[8, "pop", 0.4], [CTA_CLICK, "click"]];
export const cues: Cues = { main: sounds, end: sounds, short: sounds };

export const Cta: Scene = ({ dur, tint = PURPLE, lines = LINES }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const x = L.W / 2;
  const S = pick(
    L,
    { logo: 92, logoY: 128, size: 112, copyY: 262, k: 2.5, buttonY: 640, url: 68, urlY: 756, note: 38, noteY: 850, legal: 24 },
    { logo: 104, logoY: 330, size: 88, copyY: 500, k: 3.3, buttonY: 852, url: 70, urlY: 998, note: 44, noteY: 1100, legal: 26 },
  );
  const rise = (at: number) => ({ opacity: enter(t, at, 14), translate: `0 ${(1 - enter(t, at, 14)) * 32}px` });
  const line = (y: number): React.CSSProperties => ({ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", fontFamily: sans, whiteSpace: "nowrap" });
  const lit = ramp(t, CTA_CLICK, CTA_CLICK + 14);
  const legal = L.tall ? DISCLAIMER.split(/(?<=\.) /) : [DISCLAIMER];
  const push = interpolate(t, [0, dur], [1, 1.025]);

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ scale: push, transformOrigin: `${x}px ${S.buttonY}px` }}>
        <Logo height={S.logo} style={{ position: "absolute", left: x, top: S.logoY, transform: "translateX(-50%)", ...rise(0) }} />
        <Copy lines={lines} x={x} y={S.copyY} size={S.size} subSize={40} align="center" at={2} tint={tint} />
        <div style={{ position: "absolute", left: x - 560, top: S.buttonY - 260, width: 1120, height: 520, background: `radial-gradient(closest-side, color-mix(in srgb, ${tint.b} 55%, #ffffff), transparent)`, opacity: 0.3 * lit }} />
        <AbsoluteFill style={rise(8)}>
          <Place x={x} y={S.buttonY} scale={S.k * pressScale(t, CTA_CLICK)}>
            <Viewport width={360} style={{ display: "flex", justifyContent: "center" }}>
              <span className={primaryCta}>
                {en.cta?.primary ?? "Start for free"}
                <FontAwesomeIcon icon={faArrowRight} className="text-xs" aria-hidden="true" />
              </span>
            </Viewport>
          </Place>
        </AbsoluteFill>
        <div style={{ ...line(S.urlY), fontSize: S.url, fontWeight: 600, letterSpacing: "-0.035em", lineHeight: 1.15, color: "#fff", ...rise(10) }}>{URL}</div>
        <div style={{ ...line(S.noteY), fontSize: S.note, fontWeight: 500, letterSpacing: "-0.015em", lineHeight: 1.2, color: "rgba(255,255,255,0.74)", ...rise(11) }}>No card needed.</div>
      </AbsoluteFill>
      <div style={{ ...line(0), top: undefined, bottom: L.H - L.bottom, fontSize: S.legal, fontWeight: 500, lineHeight: 1.4, color: "rgba(255,255,255,0.6)", opacity: enter(t, 11, 14) }}>
        {legal.map((part) => (
          <div key={part}>{part}</div>
        ))}
      </div>
      <Cursor stops={[{ x: x + 90, y: S.buttonY + 26, at: CTA_CLICK }]} from={CTA_CLICK - 32} to={CTA_CLICK + 24} size={pick(L, 60, 76)} />
    </AbsoluteFill>
  );
};
