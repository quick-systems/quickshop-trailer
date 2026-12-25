import { useId } from "react";
import ProductForm from "@/components/dash/ProductForm";
import { EXTRA_DEFAULTS } from "@/lib/product-form";
import { asset } from "../core/asset";
import { Viewport } from "../core/viewport";
import { SHOP_ID } from "../shims/next-navigation";
import { Film } from "../state";
import { STORE } from "./demo";

// The app's own setup screens at phone width, each cut down to the part a shot talks about. Every value comes from the shot.
export const SCREEN_W = 320;

// Dashboard type is made for a desk; one size up it reaches a phone held at arm's length.
const BASE = `
.scr .text-sm{font-size:15px}
.scr .text-xs{font-size:14px}
.scr [aria-hidden=true].qs-halo{display:none}
.scr header{display:none!important}
.scr main>div{gap:0!important;max-width:none!important}
.scr main>div>*{margin-top:0!important}
`;

// Rules stay with their own screen: two states of one form can share a frame while shots join.
export const Screen: React.FC<{ className: string; css: string; width?: number; children: React.ReactNode }> = ({ className, css, width = SCREEN_W, children }) => {
  const own = `scr${useId().replace(/\W/g, "")}`;
  return (
    <div className={own}>
      <style>{`@scope (.${own}) {${BASE}${css}}`}</style>
      <Viewport className={`scr ${className}`} width={width}>
        {children}
      </Viewport>
    </div>
  );
};

// ---------- Step 3: the product form ----------

const FORM = { name: "", icon: "", price: "", categoryId: "", description: "", compareAtPrice: "", maxPerOrder: "", hidden: false, ...EXTRA_DEFAULTS };

export type ProductProps = { part: "fields" | "command"; name: string; price?: string; art?: string; command?: string; saving?: boolean; done?: boolean; press?: number; lit?: "name" | "price" | "none"; image?: boolean; css?: string };
export const ProductScreen: React.FC<ProductProps> = ({ part, name, price = "", art = "", command = "", saving = false, done = false, press = 0, lit = "none", image = true, css: more = "" }) => {
  const second = part === "command";
  const css = `
.scr-product form{margin-top:0!important}
.scr-product form>section>div:not(:first-child):not(:last-child){display:none!important}
.scr-product form>section>div:last-child{display:${second ? "flex" : "none"};margin-top:24px}
.scr-product form>section>div:first-child>div:not(${second ? ":nth-child(4)" : image ? ":nth-child(1),:nth-child(3),:nth-child(5)" : ":nth-child(1),:nth-child(5)"}){display:none!important}
.scr-product #action-help,.scr-product #price-preview,.scr-product form a,.scr-product .text-xs:is(.text-white\\/35,.text-white\\/30){display:none!important}
.scr-product label{font-size:16px}
.scr-product input{font-size:18px}
.scr-product #${lit}{border-color:rgb(168 85 247 / .8)}
.scr-product [class*="overflow-wrap:anywhere"]{font-size:16px}
.scr-product form ol~*,.scr-product form div:has(>div>button[aria-haspopup]),.scr-product form p+p.font-mono,.scr-product form li>div>span:first-child,.scr-product form li>div>button,.scr-product form li>div>div:last-child:not(.relative){display:none!important}
.scr-product form li p{font-size:15px;line-height:1.5;margin-top:10px;color:rgb(255 255 255 / .6)}
.scr-product button[type=submit]{width:100%;min-height:50px;font-size:18px;scale:${1 - 0.05 * press}}
${more}`;
  return (
    <Film
      state={{
        "ProductForm.form": { ...FORM, name, price, icon: art && asset(art) },
        "ProductForm.commands": [{ key: "cmd-a", text: command }],
        "ProductForm.currency": "USD",
        "ProductForm.shopName": STORE,
        "ProductForm.loadState": "ready",
        "ProductForm.saving": saving,
        "ProductForm.done": done,
        "CommandEditor.focusedKey": "cmd-a",
      }}
    >
      <Screen className="scr-product" css={css}>
        <ProductForm shopId={SHOP_ID} />
      </Screen>
    </Film>
  );
};

// Name, picture, price and the button: a rank is all there is to add.
export const QUICK_FORM = { w: SCREEN_W, h: 336 };
export const QuickForm: React.FC<{ name: string; price: string; art: string; press: number; saving: boolean; lit?: "name" | "price" | "none" }> = (props) => (
  <ProductScreen
    part="fields"
    {...props}
    css={`
.scr-product form>section{padding:20px!important}
.scr-product form>section>div:first-child{display:grid!important;grid-template-columns:86px 1fr;gap:18px 14px!important}
.scr-product form>section>div:first-child>div:nth-child(1){grid-column:1/-1}
.scr-product form>section>div:first-child>div:nth-child(3){display:flex!important;align-items:flex-end}
.scr-product form>section>div:first-child>div:nth-child(3)>p,.scr-product form>section>div:first-child>div:nth-child(3) button,.scr-product form>section>div:first-child>div:nth-child(3) .text-xs{display:none!important}
.scr-product .h-16.w-16{width:80px!important;height:64px!important;border-radius:14px!important}
.scr-product .h-16.w-16 img{scale:1.7}
.scr-product label+div,.scr-product label+input{margin-top:9px!important}
.scr-product input{height:64px}
.scr-product form>section>div:last-child{display:flex!important;margin-top:20px!important}
.scr-product form>section>div:last-child>:not(button[type=submit]){display:none!important}
.scr-product label{font-size:19px!important}
.scr-product input{font-size:24px!important}
.scr-product button[type=submit]{min-height:62px!important;font-size:24px!important;border-radius:15px!important}
`}
  />
);
