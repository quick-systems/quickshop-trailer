import { SALE } from "./demo";

// The name over the player's head, in the game's own colours, with its lower edge at x, y. `turn` 0 to 1 flips it over to the side with his rank, `open` unfolds it.
const PIXEL = '"QS Pixelify Sans", monospace';
export const RankTag: React.FC<{ x: number; y: number; size: number; turn: number; opacity?: number; open?: number; light?: number }> = ({ x, y, size, turn, opacity = 1, open = 1, light = 0 }) => {
  if (opacity <= 0.002) return null;
  const back = turn >= 0.5;
  const angle = (back ? 180 * turn - 180 : 180 * turn) - 88 * (1 - open);
  return (
    <div data-item="tag" style={{ position: "absolute", left: x, top: y, zIndex: 9000, transform: `translate(-50%, -100%) perspective(${size * 9}px) rotateX(${angle}deg) scale(${1 + 0.1 * light})`, transformOrigin: "50% 60%", padding: `${size * 0.1}px ${size * 0.34}px ${size * 0.14}px`, background: "rgba(7,6,12,0.86)", boxShadow: `inset 0 0 0 ${size * 0.025}px rgba(255,255,255,${0.14 + 0.5 * light}), 0 0 ${size * 1.1}px rgba(85,255,255,${0.42 * light})`, fontFamily: PIXEL, fontSize: size, lineHeight: 1.1, color: "#fff", whiteSpace: "nowrap", opacity }}>
      {back ? <span style={{ color: "#55ffff", textShadow: light > 0.02 ? `0 0 ${size * 0.3 * light}px rgba(85,255,255,0.9)` : undefined }}>[{SALE.rank}] </span> : null}
      {SALE.player}
    </div>
  );
};
