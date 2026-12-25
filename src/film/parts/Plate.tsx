import { AbsoluteFill, useVideoConfig } from "remotion";
import { Storefront } from "../core/store";
import { Viewport } from "../core/viewport";
import { STORE } from "./demo";
import { EMERALD } from "./emerald";

// The top of one theme's storefront as a picture, for the scene that shows many of them at once. scripts/plates.mjs writes them to public/themes.
export type PlateProps = { theme: string };
// Some themes set their names and filters wider than a small phone.
const WIDTH: Record<string, number> = { concrete: 420, forge: 420, midnight: 420, neon: 420, daylight: 410, aurora: 385, grove: 410, lagoon: 390, realm: 380, prism: 380, nebula: 390 };
// Space a theme leaves above its logo.
const TOP: Record<string, number> = { aurora: 42, sakura: 40, daylight: 8, deco: 34, grove: 12, holo: 20, nebula: 24, prism: 24, realm: 10 };
// One theme writes its prices on a sign over the picture, too small to read here, and at this size its bold C closes to an O.
const CSS = ".plate .qs-net,.plate .qs-redeem,.plate .qs-toolbar,.plate .qs-sub,.plate .qs-tabs,.plate .qs-card-desc,.plate .qs-card-was{display:none!important}.plate-blocky .qs-price-badge{display:none!important}.plate-blocky .qs-title{font-weight:400!important}";

export const Plate: React.FC<PlateProps> = ({ theme }) => {
  const { width: W, height: H } = useVideoConfig();
  const w = WIDTH[theme] ?? 370;
  const s = W / w;
  return (
    <AbsoluteFill className={`plate plate-${theme}`} style={{ background: "#000" }}>
      <style>{CSS}</style>
      <Viewport width={w} height={H / s} scale={s} scroll={TOP[theme] ?? 0}>
        <Storefront theme={theme} name={STORE} logo={EMERALD} hide={["motd", "buyers"]} />
      </Viewport>
    </AbsoluteFill>
  );
};
