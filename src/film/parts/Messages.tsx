import { Badge, ItemSlot } from "@/components/dash/ui";
import { en } from "@/content/home/copy";
import { fill } from "@/content/home/copy";
import { Viewport } from "../core/viewport";
import { DARK, type Face } from "../kit/surface";
import { SALE } from "./demo";

// The chat and console lines of the simulation on the homepage (step 2 in components/home/Shop.js) and a row of the order list
// (app/shop/[id]/orders). They are written inside those pages, so they are built here from the same classes and the same words.
const chatBox = "qs-mc-chat font-mono";
const words = fill(en.checkout.chat, { player: SALE.player, product: SALE.product.name });

export const CHAT = { w: 376, h: 86 };
export const chatFace = (scale: number): Face => ({
  ...CHAT,
  scale,
  radius: 30,
  bg: "#1b1922",
  node: (
    <Viewport width={CHAT.w} height={CHAT.h}>
      <div className={chatBox} style={{ height: CHAT.h, padding: "0 16px", display: "flex", alignItems: "center", fontSize: 22, lineHeight: 1.36, letterSpacing: "-0.03em" }}>
        <p>
          <span className="text-[#ffaa00]">[Server]</span> <span className="text-[#55ff55]">{words}</span>
        </p>
      </div>
    </Viewport>
  ),
});
export const consoleFace = (scale: number, letters: number): Face => ({
  ...CHAT,
  scale,
  radius: 30,
  bg: "#08080b",
  node: (
    <Viewport width={CHAT.w} height={CHAT.h}>
      <div className="font-mono" style={{ height: CHAT.h, padding: "0 16px", display: "flex", flexDirection: "column", justifyContent: "center", gap: 5, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>
        <p className="font-sans font-semibold text-white/60" style={{ fontSize: 20, letterSpacing: "-0.02em" }}>{en.checkout.console}</p>
        <p className="text-emerald-300" style={{ fontSize: 20.5, letterSpacing: "-0.058em" }}>
          <span className="text-white/40">&gt;</span> {SALE.ran.slice(0, letters)}
        </p>
      </div>
    </Viewport>
  ),
});

export const ORDER = { w: 332, h: 82 };
export const orderFace = (scale: number, done: boolean, blink: number): Face => ({
  ...ORDER,
  scale,
  radius: 40,
  bg: DARK,
  node: (
    <Viewport width={ORDER.w} height={ORDER.h}>
      <style>{`.order .qs-slot{width:58px!important;height:58px!important;border-radius:15px!important}.order .qs-slot img{scale:1.5}.order .order-badge>span{font-size:18px;letter-spacing:0;padding:6px 10px;border-radius:11px;text-transform:none}`}</style>
      <div className="order flex items-center" style={{ height: ORDER.h, gap: 13, padding: "0 15px 0 12px" }}>
        <span className="relative shrink-0">
          <ItemSlot src={SALE.product.icon} size="md" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block whitespace-nowrap font-semibold text-white" style={{ fontSize: 25, lineHeight: 1.15, letterSpacing: "-0.03em" }}>{SALE.product.name}</span>
          <span className="block font-mono text-white/70" style={{ fontSize: 18.5, lineHeight: 1.3, letterSpacing: "-0.03em" }}>{SALE.player}</span>
        </span>
        <span className="order-badge" style={{ opacity: done ? 1 : 0.5 + 0.5 * blink }}>
          <Badge tone={done ? "success" : "warning"}>{done ? "Delivered" : "Waiting"}</Badge>
        </span>
      </div>
    </Viewport>
  ),
});
