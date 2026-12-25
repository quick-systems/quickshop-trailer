import { useId } from "react";
import ProductForm from "@/components/dash/ProductForm";
import { EXTRA_DEFAULTS } from "@/lib/product-form";
import { asset } from "../core/asset";
import { sans } from "../core/fonts";
import { Viewport } from "../core/viewport";
import { DARK, type Face } from "../kit/surface";
import { SHOP_ID } from "../shims/next-navigation";
import { Film } from "../state";
import { SALE, STORE } from "./demo";

// The owner's product form, one field at a time and as large as it gets. Every value comes from the scene.
const FORM = { name: "", icon: "", price: "", categoryId: "", description: "", compareAtPrice: "", maxPerOrder: "", hidden: false, ...EXTRA_DEFAULTS };
const Form: React.FC<{ w: number; h: number; scroll?: number; css: string; values?: Partial<typeof FORM>; command?: string }> = ({ w, h, scroll = 0, css, values, command = "" }) => {
  const own = `form${useId().replace(/\W/g, "")}`;
  return (
    <Film state={{ "ProductForm.form": { ...FORM, ...values }, "ProductForm.commands": [{ key: "cmd-a", text: command }], "ProductForm.currency": "USD", "ProductForm.shopName": STORE, "ProductForm.loadState": "ready", "ProductForm.saving": false, "ProductForm.done": false, "CommandEditor.focusedKey": "cmd-a" }}>
      <div className={own}>
        <style>{`@scope (.${own}) {${css}}`}</style>
        <Viewport className="form" width={w} height={h} scroll={scroll}>
          <ProductForm shopId={SHOP_ID} />
        </Viewport>
      </div>
    </Film>
  );
};

// Name, price, picture, button: four steps of one column, each as high as the window that runs past them.
export const FIELD = { w: 332, h: 128 };
const FIELDS = `
.form header{display:none!important}
.form main>div{max-width:none!important;gap:0!important}
.form main>div>*,.form form{margin-top:0!important}
.form form>section{padding:0!important;border:0!important;border-radius:0!important;background:${DARK}!important;box-shadow:none!important}
.form form>section>div:first-child{gap:0!important}
.form form>section>div:first-child>div{height:${FIELD.h}px;box-sizing:border-box;padding:12px 18px 0;overflow:hidden}
.form form>section>div:first-child>div:nth-child(5){order:2}
.form form>section>div:first-child>div:nth-child(3){order:3;display:flex;align-items:center;justify-content:space-between;padding:0 18px}
.form form>section>div:first-child>div:not(:nth-child(1),:nth-child(3),:nth-child(5)),.form form>section>div:not(:first-child):not(:last-child),.form #price-preview,.form form a,.form .text-xs,.form [id$="-help"]{display:none!important}
.form form>section>div:first-child>div:nth-child(3) button{display:none!important}
.form form>section>div:first-child>div:nth-child(3)>*{margin:0!important}
.form form div:has(>#price){margin-top:0!important}.form form div:has(>#price) span{font-size:22px;color:rgba(255,255,255,.7);margin-top:9px}
.form .h-16.w-16{width:106px!important;height:84px!important;border-radius:18px!important}
.form label,.form form p{font-size:22px!important;letter-spacing:-.025em}
.form input::placeholder{color:transparent!important}
.form input{height:60px;font-size:29px!important;letter-spacing:-.02em;border-radius:16px;margin-top:7px!important;padding-block:0!important}
.form form>section>div:last-child{height:${FIELD.h}px;margin:0!important;padding:0 18px;display:flex!important;align-items:center;justify-content:center}
.form button[type=submit]{width:100%;height:72px;font-size:28px;letter-spacing:-.02em;border-radius:18px}
`;
export const fieldsFace = (scale: number, { step, name, price, art, press }: { step: number; name: string; price: string; art: number; press: number }): Face => ({
  ...FIELD,
  scale,
  radius: 40,
  node: <Form {...FIELD} scroll={step * FIELD.h} css={`${FIELDS}.form #${step < 0.5 ? "name" : "price"}{border-color:rgb(168 85 247/.9)!important}.form .h-16.w-16 img{scale:${(1.75 * art).toFixed(3)}}.form button[type=submit]{scale:${(1 - 0.05 * press).toFixed(4)}}`} values={{ name, price, icon: art > 0 ? asset("/demo/items/mvp-rank.png") : "" }} />,
});
// Where the picture stands in its field.
export const SLOT = { x: FIELD.w - 34 - 53, y: FIELD.h / 2 };

// The command field of the same form.
export const COMMAND = { w: 332, h: 139 };
const COMMANDS = `
.form header{display:none!important}
.form main>div{max-width:none!important;gap:0!important}
.form main>div>*,.form form{margin-top:0!important}
.form form>section{padding:0!important;border:0!important;border-radius:0!important;background:${DARK}!important;box-shadow:none!important}
.form form>section>div:first-child{gap:0!important}
.form form>section>div:not(:first-child),.form form>section>div:first-child>div:not(:nth-child(4)),.form #action-help,.form form ol~*,.form form div:has(>div>button[aria-haspopup]),.form form p+p,.form form li>div>span:first-child,.form form li>div>button,.form form li>div>div:last-child:not(.relative),.form form li>div>.relative>:not(:first-child){display:none!important}
.form form>section>div:first-child>div:nth-child(4){padding:11px 18px 0}
.form label,.form form p{font-size:22px!important;letter-spacing:-.025em}
.form ol{margin-top:7px!important}
.form li [aria-hidden=true],.form li textarea{font-size:26.5px!important;line-height:1.24!important;letter-spacing:-.045em;padding:7px 44px 7px 12px!important}
.form li textarea{min-height:80px!important}
.form li textarea::placeholder{color:transparent!important}
`;
export const commandFace = (scale: number, command: string): Face => ({
  ...COMMAND,
  scale,
  radius: 40,
  node: (
    <>
      <Form {...COMMAND} css={COMMANDS} command={command} />
      <span style={{ position: "absolute", right: 20, top: 13, fontFamily: sans, fontSize: 22, fontWeight: 650, letterSpacing: "-0.025em", lineHeight: 1.45, color: "#c9a2ff" }}>{SALE.rank}</span>
    </>
  ),
});
