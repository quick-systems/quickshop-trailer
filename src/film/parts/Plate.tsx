import { AbsoluteFill, useVideoConfig } from "remotion";
import { Storefront } from "../core/store";
import { Viewport } from "../core/viewport";
import { EMERALD } from "./emerald";

// One theme's storefront as a picture, for shots that show many of them at once. scripts/plates.mjs writes them to public/plates.
export type PlateProps = { theme: string; palette?: string };
// Some themes set their names and filters wider than a small phone.
const WIDTH: Record<string, number> = { concrete: 420, forge: 420, midnight: 420, neon: 420, grove: 410, lagoon: 390, realm: 380, prism: 380, nebula: 390 };
// Space a theme leaves above its logo.
const TOP: Record<string, number> = { aurora: 42, sakura: 40, deco: 34, grove: 12, holo: 20, nebula: 24, prism: 24, realm: 10 };
const CSS = `
.plate .qs-net,.plate .qs-redeem,.plate .qs-toolbar{display:none!important}
.plate-phone .qs-sub,.plate-phone .qs-tab:nth-child(n+4){display:none!important}
`;

export const Plate: React.FC<PlateProps> = ({ theme, palette }) => {
  const { width: W, height: H } = useVideoConfig();
  const phone = H > W;
  const card = W / H < 1.5;
  const w = phone ? (WIDTH[theme] ?? 370) : card ? 800 : 1180;
  const s = W / w;
  return (
    <AbsoluteFill className={phone ? "plate-phone plate" : "plate"} style={{ background: "#000" }}>
      <style>{CSS}</style>
      <Viewport width={w} height={H / s} scale={s} scroll={phone ? (TOP[theme] ?? 0) : 0}>
        <Storefront theme={theme} palette={palette} name="Blockhaven" logo={EMERALD} hide={["motd", "buyers"]} />
      </Viewport>
    </AbsoluteFill>
  );
};
