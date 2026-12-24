import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CURRENCY_CODES } from "@/lib/currencies";
import { LOCALE_CODES, localeInfo } from "@/lib/locales";
import { paymentMethodLabel } from "@/lib/payment-methods";
import { showcaseSample } from "@/lib/showcase-sample";
import { pick, useLayout } from "../core/layout";
import { enter, leave } from "../core/motion";
import { Storefront } from "../core/store";
import { Chip, Copy, copyBox, pictureBox } from "../core/ui";
import { Viewport } from "../core/viewport";
import type { Cues, Previews, Scene } from "../scene";
import { Film } from "../state";
import { STORE_PART } from "./Checkout";

const LOCALES = ["en", "pl", "de", "pt"] as const;
const STATE = { "StorefrontProducts.mode": "cat_ranks", "StorefrontProducts.cart": {} };
// Each method joins together with the currency it works in: BLIK and Przelewy24 with PLN, iDEAL with EUR.
const METHODS = [["card", 0], ["apple_pay", 0], ["google_pay", 0], ["blik", 1], ["p24", 1], ["ideal", 2]] as const;
const WIDTH = 340;
const CARD_H = 306;
const STYLE = `
.world .qs-store .qs-card .qs-card-media{height:120px!important}
.world .qs-store .qs-card-name{font-size:19px!important}
.world .qs-store .qs-card-price{font-size:22px!important}
.world .qs-store .qs-card .qs-btn{font-size:17px!important}
`;

const stepsOf = (dur: number) => LOCALES.map((_, i) => (i ? Math.round(dur * (0.05 + 0.2 * i)) : 0));

export const World: Scene = ({ dur, tint, lines = ["Sell worldwide."], sub = [`${LOCALE_CODES.length} languages. ${CURRENCY_CODES.length} currencies.`], theme = "daylight" }) => {
  const t = useCurrentFrame();
  const L = useLayout();
  const at = stepsOf(dur);
  const end = dur - 7;
  const box = pictureBox(L, lines.length, sub.length);
  const chip = pick(L, 34, 40);
  const chipH = chip * 1.9;
  const gap = pick(L, 28, 30);
  const methodsH = chipH * 2 + 16;
  const scale = Math.min((box.h - chipH - methodsH - gap * 2) / CARD_H, box.w / WIDTH);
  const w = Math.max(WIDTH * scale, 0);
  const total = chipH + methodsH + gap * 2 + CARD_H * scale;
  const top = box.cy - total / 2;
  const left = L.tall ? L.left : box.cx - w / 2;
  const q = leave(t, end);

  return (
    <AbsoluteFill>
      <style>{STORE_PART + STYLE}</style>
      <Copy lines={lines} sub={sub} tint={tint} out={end} {...copyBox(L)} />
      <AbsoluteFill style={{ opacity: 1 - q, translate: `0 ${-26 * q}px` }}>
        {LOCALES.map((locale, i) => {
          const from = i ? at[i] - 1 : 3;
          const p = enter(t, from, i ? 10 : 14);
          const gone = i < LOCALES.length - 1 ? leave(t, at[i + 1] - 6, 5) : 0;
          const o = p * (1 - gone);
          return (
            <div key={locale} inert style={{ position: "absolute", left, top, opacity: Math.max(o, 0.0001), translate: `${(1 - p) * 34 - gone * 26}px 0` }}>
              <Chip size={chip}>
                {localeInfo(locale).label} · {showcaseSample(locale).shop.currency}
              </Chip>
              <Film state={STATE}>
                <div style={{ position: "absolute", left: 0, top: chipH + gap, transform: `scale(${scale})`, transformOrigin: "0 0" }}>
                  <Viewport width={WIDTH} className="sp world">
                    <Storefront theme={theme} locale={locale} />
                  </Viewport>
                </div>
              </Film>
            </div>
          );
        })}
        {[METHODS.slice(0, 3), METHODS.slice(3)].map((row, r) => (
          <div key={r} style={{ position: "absolute", left, top: top + total - methodsH + r * (chipH + 16), display: "flex", gap: 14 }}>
            {row.map(([type, step], i) => {
              const p = enter(t, (step ? at[step] + 3 : 10) + (step === 2 ? 0 : i * 3), 14);
              return (
                <Chip key={type} size={chip} style={{ opacity: p, translate: `0 ${(1 - p) * 24}px` }}>
                  {paymentMethodLabel(type)}
                </Chip>
              );
            })}
          </div>
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const previews: Previews = { main: { dur: 129 } };
export const cues: Cues = {
  main: stepsOf(previews.main.dur)
    .slice(1)
    .map((at) => [at, "tick"] as const),
};
