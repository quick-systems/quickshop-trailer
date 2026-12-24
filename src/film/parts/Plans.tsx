import PlanCards from "@/components/home/Pricing";
import { en } from "@/content/home/copy";
import { Viewport } from "../core/viewport";
import { Film } from "../state";
import { useId } from "react";

// The site's own plan cards, one at a time. "row" is a flat strip, "offer" the price, the fee and the button, "full" the whole card at a size that reads on a phone:
// Free has a second page of the same height with its list, Pro and Network keep two lines of theirs under the fee.
export type PlanIndex = 0 | 1 | 2;
type Kind = "row" | "offer" | "full";
export const PLAN = { row: { w: 340, h: 118 }, offer: { w: 330, h: 344 }, full: { w: 340, h: 344 } } as const;
export const planH = (kind: Kind, plan: PlanIndex) => PLAN[kind].h * (kind === "full" && !plan ? 2 : 1);
// Type size of the fee.
const FEE = { row: 34, offer: 36, full: 44 } as const;
const USD = { "PlanCurrencySwitch.chosen": "USD", "Pricing.picked": true, "Pricing.open": false };

const css = (plan: PlanIndex, kind: Kind) => `
#pricing{padding:0!important;background:none!important}
#pricing::before,#pricing::after,#pricing>div:first-child,#pricing>div>:not(ul:has(>.qs-price-card)),.qs-price-card:not(:nth-child(${plan + 1})){display:none!important}
#pricing>div{margin:0!important;padding:0!important;max-width:none!important}
#pricing ul:has(>.qs-price-card){margin:0!important;opacity:1!important;display:block!important}
.qs-price-card{height:${planH(kind, plan)}px;box-sizing:border-box;background:#101014!important;border-radius:22px!important}
${kind === "full" ? "" : ".qs-price-card>div:first-child>span,.qs-price-card>h3+p,.qs-price-card>div:first-child+p,.qs-price-card>ul,.qs-price-card>ul+p,.qs-price-card>span{display:none!important}"}
${kind === "row" ? ".qs-price-card>a{display:none!important}" : ""}
${
  kind === "row"
    ? `.qs-price-card{display:grid!important;grid-template-columns:1fr auto;align-content:center;column-gap:10px;padding:0 14px 0 20px!important}
.qs-price-card h3{font-size:22px!important;line-height:1.2!important}
.qs-price-card>div:first-child{grid-column:1;grid-row:1;min-height:0!important}
.qs-price-card>p:nth-of-type(2){grid-column:1;grid-row:2;margin-top:6px!important}
.qs-price-card>p:nth-of-type(2)>span:last-child{font-size:16px!important;color:rgb(255 255 255/.7)!important}
.qs-price-card>p:nth-of-type(3){display:none!important}
.qs-price-card>div:nth-of-type(2){grid-column:2;grid-row:1/3;margin:0!important;align-self:center;flex-direction:column;gap:2px!important;width:132px;box-sizing:border-box;padding:12px 14px!important}
.qs-price-card>div:nth-of-type(2)>span:first-child{font-size:34px!important;line-height:1.1!important}
.qs-price-card>div:nth-of-type(2)>span:last-child{font-size:16px!important;line-height:1.2!important;color:rgb(255 255 255/.75)!important}`
    : ""
}
${
  kind === "offer"
    ? `.qs-price-card{padding:22px!important}
.qs-price-card h3{font-size:25px!important}
.qs-price-card>p:nth-of-type(2){margin-top:14px!important}
.qs-price-card>p:nth-of-type(2)>span:first-child{font-size:58px!important}
.qs-price-card>p:nth-of-type(2)>span:last-child{font-size:20px!important;color:rgb(255 255 255/.7)!important}
.qs-price-card>p:nth-of-type(3){display:none!important}
.qs-price-card>div:nth-of-type(2){margin-top:22px!important;padding:12px 16px!important;flex-direction:column;gap:2px!important}
.qs-price-card>div:nth-of-type(2)>span:first-child{font-size:36px!important;line-height:1.1!important}
.qs-price-card>div:nth-of-type(2)>span:last-child{font-size:19px!important;color:rgb(255 255 255/.75)!important}
.qs-price-card>a{margin-top:18px!important;min-height:52px;font-size:19px!important}`
    : ""
}
${
  kind === "full"
    ? `.qs-price-card{padding:0 24px!important}
.qs-price-card>div:first-child>span,.qs-price-card>div:first-child+p,.qs-price-card>div:nth-of-type(2)+ul,.qs-price-card>span,.qs-price-card>a{display:none!important}
.qs-price-card h3{font-size:32px!important;line-height:36px!important}
.qs-price-card>p:nth-of-type(2)>span:last-child{font-size:20px!important;color:rgb(255 255 255/.75)!important}
.qs-price-card>div:nth-of-type(2){padding:11px 15px!important;${plan ? "gap:8px!important" : "flex-direction:column;gap:0!important"}}
.qs-price-card>div:nth-of-type(2)>span:first-child{font-size:${FEE.full}px!important;line-height:1.1!important}
.qs-price-card>div:nth-of-type(2)>span:last-child{font-size:${plan ? 16 : 19}px!important;line-height:1.25!important;color:rgb(255 255 255/.85)!important}
.qs-price-card li{color:#fff!important;gap:12px!important}
.qs-price-card li svg{width:18px!important;font-size:17px!important;margin-top:5px!important}
${
  plan
    ? `.qs-price-card{display:grid!important;grid-template-columns:auto 1fr;align-content:start}
.qs-price-card>div:first-child{margin-top:20px;height:58px}
.qs-price-card h3{font-size:${plan === 1 ? 30 : 26}px!important}
.qs-price-card>p:nth-of-type(2){margin:20px 0 0!important;justify-self:end;gap:6px!important;white-space:nowrap}
.qs-price-card>p:nth-of-type(2)>span:first-child{font-size:57px!important}
.qs-price-card>p:nth-of-type(2)>span:last-child{font-size:16px!important}
.qs-price-card>p:nth-of-type(3),.qs-price-card>ul+p{display:none!important}
.qs-price-card>div:nth-of-type(2){grid-column:1/3;margin-top:12px!important}
.qs-price-card>ul:last-of-type{grid-column:1/3;margin-top:17px!important;gap:11px!important}
.qs-price-card>ul:last-of-type>li{font-size:20px!important;line-height:1.25!important}
.qs-price-card>ul:last-of-type>li${plan === 1 ? ":not(:nth-child(2),:nth-child(3))" : ":nth-child(n+3)"}{display:none!important}`
    : `.qs-price-card>div:first-child{margin-top:22px}
.qs-price-card>p:nth-of-type(2){margin-top:10px!important}
.qs-price-card>p:nth-of-type(2)>span:first-child{font-size:108px!important}
.qs-price-card>p:nth-of-type(3){font-size:21px!important;line-height:26px!important;margin-top:10px!important;color:rgb(255 255 255/.8)!important}
.qs-price-card>div:nth-of-type(2){margin-top:16px!important}
.qs-price-card>ul+p{position:absolute;top:${PLAN.full.h + 24}px;left:24px;margin:0!important;padding:0!important;border:0!important;font-size:17px!important;line-height:22px!important;letter-spacing:.06em!important;color:rgb(255 255 255/.65)!important}
.qs-price-card>ul:last-of-type{position:absolute;top:${PLAN.full.h + 60}px;left:24px;right:20px;margin:0!important;gap:15px!important}
.qs-price-card>ul:last-of-type>li{font-size:22px!important;line-height:1.25!important}`
}`
    : ""
}`;

type Props = { plan: PlanIndex; kind: Kind; extra?: string; ring?: number; tint?: string };
// `ring` lights the edge.
export const PlanCard: React.FC<Props> = ({ plan, kind, extra = "", ring = 0, tint = "#fff" }) => {
  const { w } = PLAN[kind];
  const h = planH(kind, plan);
  const own = `plan${useId().replace(/\W/g, "")}`;
  return (
    <div className={own} style={{ position: "relative", width: w, height: h }}>
      <style>{`@scope (.${own}) {${css(plan, kind)}${extra}}`}</style>
      <Viewport width={w}>
        <div>
          <Film state={USD}>
            <PlanCards t={en.pricing} lang="en" />
          </Film>
        </div>
      </Viewport>
      {ring > 0 ? <div style={{ position: "absolute", inset: 0, borderRadius: 22, boxShadow: `inset 0 0 0 2px ${tint}, 0 0 ${50 * ring}px color-mix(in srgb, ${tint} 60%, transparent)`, opacity: ring }} /> : null}
    </div>
  );
};
