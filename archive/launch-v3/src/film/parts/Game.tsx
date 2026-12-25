import { Img, staticFile } from "remotion";
// The site's pixel face.
const PIXEL = '"QS Pixelify Sans", monospace';

// A row of the player's inventory, drawn for the film: nine slots, some filled.
export type Slot = { art: string; count?: number; pop?: number; glow?: number };
export const SLOT = 88;
export const HOTBAR = { w: SLOT * 9 + 16, h: SLOT + 16 };
export const Hotbar: React.FC<{ slots: Record<number, Slot | undefined>; active?: number }> = ({ slots, active }) => (
  <div style={{ position: "relative", width: HOTBAR.w, height: HOTBAR.h, background: "#17171b", borderRadius: 10, boxShadow: "inset 0 0 0 4px #08080a, inset 0 0 0 6px #3a3a44" }}>
    {Array.from({ length: 9 }, (_, i) => {
      const s = slots[i];
      const pop = s?.pop ?? 1;
      return (
        <div key={i} style={{ position: "absolute", left: 8 + i * SLOT, top: 8, width: SLOT, height: SLOT, boxSizing: "border-box", padding: 5 }}>
          <div style={{ width: "100%", height: "100%", borderRadius: 5, background: `rgba(${s ? "124,92,190" : "255,255,255"},${s ? 0.3 + 0.5 * (s.glow ?? 0) : 0.05})`, boxShadow: i === active ? "inset 0 0 0 5px #f4f4f8" : "inset 4px 4px 0 rgba(0,0,0,0.45), inset -3px -3px 0 rgba(255,255,255,0.08)" }} />
          {s && pop > 0 ? <Img src={staticFile(s.art)} style={{ position: "absolute", left: 14, top: 14, width: 60, height: 60, objectFit: "contain", imageRendering: "pixelated", transform: `scale(${pop * (s.art.includes("site/") ? 1.55 : 1)})` }} /> : null}
          {s?.count && pop > 0.6 ? <span style={{ position: "absolute", right: 13, bottom: 9, fontFamily: PIXEL, fontSize: 30, lineHeight: 1, color: "#fff", textShadow: "3px 3px 0 #2a2a2a" }}>{s.count}</span> : null}
        </div>
      );
    })}
  </div>
);
