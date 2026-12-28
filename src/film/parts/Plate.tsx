import { AbsoluteFill, useVideoConfig } from "remotion";
import { Storefront } from "../core/store";
import { Viewport } from "../core/viewport";

// The top of one theme's storefront as a picture, for the scene that shows many of them at once. scripts/plates.mjs writes them to public/themes.
// Some themes set their names and filters wider than a small phone.
const WIDTH: Record<string, number> = { concrete: 420, forge: 420, midnight: 420, neon: 420, daylight: 410, aurora: 385, grove: 410, lagoon: 390, realm: 380, prism: 380, nebula: 390 };
// Space a theme leaves above its logo.
const TOP: Record<string, number> = { aurora: 42, sakura: 40, daylight: 8, deco: 34, grove: 12, holo: 20, nebula: 24, prism: 24, realm: 10 };
// One theme writes its prices on a sign over the picture, too small to read here, and at this size its bold C closes to an O.
const CSS = ".plate .qs-net,.plate .qs-redeem,.plate .qs-toolbar,.plate .qs-sub,.plate .qs-tabs,.plate .qs-card-desc,.plate .qs-card-was{display:none!important}.plate-blocky .qs-price-badge{display:none!important}.plate-blocky .qs-title{font-weight:400!important}";

// The logo of the demo store.
const GEM = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="#2a0f5c"/><path d="M18 20h28l8 11-22 23L10 31Z" fill="#8b3fe8"/><path d="M26 20h12l4 11-10 23-10-23Z" fill="#c79bff"/><path d="M10 31h44L32 54Z" fill="#3b1380" opacity=".28"/></svg>')}`;
// Themes that open with their groups instead of the products.
const FRONT = ["neon", "confetti", "forge", "kingdom"];

export const Plate: React.FC<{ theme: string }> = ({ theme }) => {
  const { width: W, height: H } = useVideoConfig();
  const w = WIDTH[theme] ?? 370;
  const s = W / w;
  return (
    <AbsoluteFill className={`plate plate-${theme}`} style={{ background: "#000" }}>
      <style>{CSS}</style>
      <Viewport width={w} height={H / s} scale={s} scroll={TOP[theme] ?? 0}>
        <Storefront theme={theme} name="Blockhaven" logo={GEM} hide={["motd"]} front={FRONT.includes(theme)} />
      </Viewport>
    </AbsoluteFill>
  );
};
