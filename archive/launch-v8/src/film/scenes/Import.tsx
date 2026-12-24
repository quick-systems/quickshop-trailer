import { AbsoluteFill, useCurrentFrame } from "remotion";
import ImportProducts from "@/app/app/shop/[id]/products/import/page";
import Products from "@/app/app/shop/[id]/products/page";
import { PopupProvider } from "@/components/PopUpContext";
import { showcaseSample } from "@/lib/showcase-sample";
import { asset } from "../core/asset";
import { pick, useLayout, type Layout } from "../core/layout";
import { enter, leave, ramp, typed } from "../core/motion";
import { Copy, Cursor, Step, copyBox, pictureBox, pressScale, type Stop } from "../core/ui";
import { Place, Viewport } from "../core/viewport";
import type { Cues, Previews, Scene, SceneProps } from "../scene";
import { SHOP_ID } from "../shims/next-navigation";
import { Film } from "../state";

type Item = { id: string; name: string; price: number; icon: string; categoryId: string };
const sample = showcaseSample("en", "") as { products: Item[]; categories: { id: string; name: string }[] };
const categoryName = (id: string) => sample.categories.find((c) => c.id === id)?.name ?? null;

// The shape /import/preview answers with (../quickshop/src/lib/catalog-import.js), for the demo store's catalog.
const catalogOf = (source: string, ids: string[]) => {
  const items = sample.products.filter((p) => ids.includes(p.id));
  return {
    source,
    store: { name: "Blockhaven", currency: "USD" },
    shopCurrency: "USD",
    notes: [],
    categories: sample.categories.filter((c) => items.some((p) => p.categoryId === c.id)).map((c) => ({ ref: c.id, name: c.name, exists: false })),
    packages: items.map((p) => ({ ref: p.id, name: p.name, price: p.price, currency: "USD", description: "", imageUrl: asset(p.icon), categoryRef: p.categoryId, categoryName: categoryName(p.categoryId), maxPerOrder: null, exists: false, blocked: null, issues: [] })),
  };
};
const ALL = sample.products.map((p) => p.id);
const RANKS = ["prod_vip", "prod_mvp", "prod_legend"];
const OTHERS = ["prod_key_vote", "prod_key_epic", "prod_trail"];
const every = new Set(ALL);
const views = {
  ranks: catalogOf("craftingstore", RANKS),
  others: catalogOf("craftingstore", OTHERS),
  all: catalogOf("craftingstore", ALL),
  tebex: catalogOf("tebex", RANKS),
  tebexWide: catalogOf("tebex", [...RANKS, "prod_key_epic"]),
};
const result = { created: sample.products.map((p) => ({ id: p.id, ref: p.id, name: p.name, issues: [] })), skipped: [], categoriesCreated: sample.categories.length };
const productRows = (hidden: boolean) => sample.products.filter((p) => RANKS.includes(p.id)).map((p) => ({ id: p.id, name: p.name, price: p.price, currency: "USD", icon: asset(p.icon), hidden, action: `lp user {player} parent add ${p.id.slice(5)}`, config: null, stock: null }));
const HIDDEN = productRows(true);
const SHOWN = productRows(false);
const picked = new Set(RANKS);
const none = new Set<string>();

const TEBEX_KEY = "a91c-7f2e6b04d8135ca97e20";
const CRAFTING_KEY = "4f9a2c71e8b35d0619";

const windowOf = (L: Layout) => pick(L, { width: 400, scale: 2.2 }, { width: 322, scale: 2.7 });
// 15 px is the smallest text that stays readable at these scales.
const type = { "--text-sm": "15px", "--text-xs": "15px" } as React.CSSProperties;

const Page: React.FC<{ y: number; ay: number; x: number; css: string; children: React.ReactNode }> = ({ x, y, ay, css, children }) => {
  const { width, scale } = windowOf(useLayout());
  return (
    <Place x={x} y={y} scale={scale} ax={0} ay={ay}>
      <Viewport width={width} className="imp qs-ui" style={type}>
        <style>{css}</style>
        {children}
      </Viewport>
    </Place>
  );
};

const onlyStep = ".imp main>div>*:not(:last-child){display:none}.imp main>div>*{margin-top:0}";

// The step's explanations are too small for a video; everything the seller presses or fills in stays.
const connectCss = (t: number, press: number) => `${onlyStep}
.imp form>h2,.imp form>p,.imp form p,.imp form a,.imp [role=radio] .text-xs.font-medium{display:none}
.imp [role=radiogroup]{margin-top:0}
.imp [role=radiogroup]+div{margin-top:18px}
.imp form>div:last-child{margin-top:17px}
.imp input::placeholder{font-size:13px}
.imp button[type=submit]{scale:${pressScale(t, press)}}
.imp .loader-sm{rotate:${t * 14}deg}`;

// Under a headline of three lines the 9:16 panel has to be lower to end inside the safe area.
const compactCss = `
.imp main>div>section{padding-top:14px;padding-bottom:14px}
.imp [role=radio]{padding-top:10px;padding-bottom:10px}
.imp [role=radiogroup]+div{margin-top:16px}
.imp input{padding-top:10px;padding-bottom:10px}
.imp form>div:last-child{margin-top:16px}`;

const Connect: React.FC<{ compact?: boolean; x: number; y: number; ay: number; press: number; source: string; token: string }> = ({ compact = false, press, source, token, ...at }) => {
  const t = useCurrentFrame();
  return (
    <Page {...at} css={connectCss(t, press) + (compact ? compactCss : "")}>
      <Film state={{ "import.step": 0, "import.source": source, "import.key": token, "import.busy": t >= press + 2 }}>
        <ImportProducts />
      </Film>
    </Page>
  );
};

// The package list on its own: every row is a card, so the panel around them is not drawn.
const rowsCss = `${onlyStep}
.imp .qs-fade>section:first-child,.imp .qs-fade>.sticky,.imp .qs-fade>section>div{display:none}
.imp .qs-fade>section{padding:0;border:0;background:none;box-shadow:none}
.imp section section{margin-top:22px}
.imp section div+section{margin-top:0}
.imp h3{color:#fff}
.imp h3 span{font-size:15px;color:rgba(255,255,255,.6)}
.imp li{background-color:#0d0b11;align-items:center}
.imp li input{margin-top:0}
.imp li [id$="-meta"]{display:none}
.imp li img{scale:2.1}`;

const Rows: React.FC<{ x: number; y: number; ay: number; from: number; view: ReturnType<typeof catalogOf> }> = ({ from, view, ...at }) => {
  const t = useCurrentFrame();
  // Rows are reached by group and position: the page gives them no names of their own.
  const groups = view.categories.map((c) => view.packages.filter((p) => p.categoryRef === c.ref).length);
  let n = 0;
  let css = rowsCss;
  groups.forEach((size, g) => {
    const group = `.imp section section:nth-of-type(${g + 1})`;
    const head = enter(t, from + n * 4, 14);
    css += `${group} h3{opacity:${head};translate:0 ${(1 - head) * 26}px}`;
    for (let i = 0; i < size; i++, n++) {
      const p = enter(t, from + 3 + n * 4, 14);
      css += `${group} li:nth-child(${i + 1}){opacity:${p};translate:0 ${(1 - p) * 26}px}`;
    }
  });
  return (
    <Page {...at} css={css}>
      <Film state={{ "import.step": 1, "import.preview": view, "import.selected": every, "import.withCategories": true }}>
        <ImportProducts />
      </Film>
    </Page>
  );
};

const Bar: React.FC<{ x: number; y: number; ay: number; press: number }> = ({ press, ...at }) => {
  const t = useCurrentFrame();
  const css = `${onlyStep}.imp .qs-fade>section{display:none}
.imp .sticky{position:static}
.imp .sticky button:last-child{scale:${pressScale(t, press)}}
.imp .loader-sm{rotate:${t * 14}deg}`;
  return (
    <Page {...at} css={css}>
      <Film state={{ "import.step": 1, "import.preview": views.all, "import.selected": every, "import.withCategories": true, "import.busy": t >= press + 2 }}>
        <ImportProducts />
      </Film>
    </Page>
  );
};

const Result: React.FC<{ x: number; y: number; ay: number; from: number }> = ({ from, ...at }) => {
  const t = useCurrentFrame();
  const css = `${onlyStep}.imp .qs-fade>*:not(:first-child),.imp .qs-halo{display:none}
.imp section .flex-wrap{gap:6px}
.imp .qs-draw{stroke-dasharray:1;stroke-dashoffset:${1 - ramp(t, from + 8, from + 18)};opacity:${t > from + 8 ? 1 : 0}}`;
  return (
    <Page {...at} css={css}>
      <Film state={{ "import.step": 2, "import.result": result }}>
        <ImportProducts />
      </Film>
    </Page>
  );
};

const TOOLBAR = 74;
const List: React.FC<{ x: number; y: number; ay: number; from: number; select: number; show: number }> = ({ from, select, show, ...at }) => {
  const t = useCurrentFrame();
  const bar = enter(t, select + 1, 14) * (1 - ramp(t, show + 16, show + 26));
  const css = `.imp main>div>*:first-child,.imp [aria-live]:not([role=toolbar] *),.imp .grid>div>*:not(:first-child),.imp [role=toolbar]>button:nth-of-type(n+3){display:none}
.imp main>div>*{margin-top:0}
.imp main>div>div:has(>button.min-h-8):not([role=toolbar]){margin-top:0;justify-content:flex-end}
.imp main>div>div:has(>button.min-h-8):not([role=toolbar])>button{scale:${pressScale(t, select)}}
.imp [role=toolbar]{position:static;margin-top:16px;margin-bottom:${-TOOLBAR * (1 - bar)}px;opacity:${Math.max(0, bar * 2 - 1)}}
.imp [role=toolbar]>button:nth-of-type(1){scale:${pressScale(t, show)}}
.imp .grid{margin-top:14px;gap:10px}
.imp .grid>div{padding:16px}
.imp .grid>div>div:first-child{align-items:center}
.imp .grid span.uppercase{font-size:14px;padding:3px 8px;color:rgba(255,255,255,.75);border-color:rgba(255,255,255,.22)}
${HIDDEN.map((_, i) => {
  const p = enter(t, from + 4 + i * 4, 14);
  const gone = leave(t, show + 7 + i * 4);
  return `.imp .grid>div:nth-child(${i + 1}){opacity:${p};translate:0 ${(1 - p) * 26}px}.imp .grid>div:nth-child(${i + 1}) span.uppercase{opacity:${1 - gone};translate:${gone * 10}px 0}`;
}).join("\n")}`;
  return (
    <Page {...at} css={css}>
      <Film
        state={{
          "products.products": t < show + 24 ? HIDDEN : SHOWN,
          "products.loadedId": SHOP_ID,
          "products.selected": t >= select && t < show + 26 ? picked : none,
          "products.bulkBusy": t >= show + 2 && t < show + 26,
          "products.categories": [],
        }}
      >
        <PopupProvider>
          <Products />
        </PopupProvider>
      </Film>
    </Page>
  );
};

// Long lines need a smaller headline to stay clear of the picture in 16:9.
const copyOf = (L: Layout) => ({ ...copyBox(L), ...pick(L, { size: 80, subSize: 36 }, {}) });

// A point of the site window as a point of the frame.
const pointer = (L: Layout, x: number, top: number) => {
  const { scale } = windowOf(L);
  return (vx: number, vy: number) => ({ x: x + vx * scale, y: top + vy * scale });
};

const mainTimes = (dur: number) => {
  const press = Math.round(dur * 0.28);
  return { press, rows: press + 17 };
};

const shortTimes = (dur: number) => {
  // Phases start on the beat: 40 of them in the scene.
  const [b, c, d] = [10, 20, 29].map((n) => Math.round((n * dur) / 40));
  const importAt = c + 36;
  const select = d + 40;
  return { b, c, d, choose: 26, field: 50, load: b - 16, half: b + Math.round((c - b) / 2), importAt, select, show: select + 36 };
};

const Main: React.FC<SceneProps> = ({ dur, lines, sub, tint }) => {
  const L = useLayout();
  const box = pictureBox(L, 3, sub?.length);
  const at = { x: box.x, y: pick(L, box.cy, box.y), ay: pick(L, 0.5, 0) };
  const { press, rows } = mainTimes(dur);
  const end = dur - 7;
  const p = pointer(L, box.x, pick(L, box.cy - (366 * 2.2) / 2, box.y));
  return (
    <AbsoluteFill>
      <Copy lines={lines ?? previews.main.lines!} sub={sub} {...copyOf(L)} tint={tint} out={end} />
      <Step from={4} to={press + 16}>
        <Connect {...at} compact={L.tall} press={press} source="tebex" token={TEBEX_KEY} />
      </Step>
      <Step from={rows} to={dur} still>
        <Rows {...at} from={rows} view={pick(L, views.tebexWide, views.tebex)} />
      </Step>
      <Cursor from={8} to={press + 14} stops={[{ ...p(150, pick(L, 334, 294)), at: press }]} />
    </AbsoluteFill>
  );
};

// Four phases on the beat: connect, what comes along, hidden on arrival, shown by the seller.
const Short: React.FC<SceneProps> = ({ dur, lines, tint }) => {
  const L = useLayout();
  const { b, c, d, choose, field, load, half, importAt, select, show } = shortTimes(dur);
  const copy = { ...copyOf(L), tint };
  const two = pictureBox(L, 2);
  const three = pictureBox(L, 3);
  const arrived = pictureBox(L, 2, 1);
  const place = (box: typeof two) => ({ x: box.x, y: pick(L, box.cy, box.y), ay: pick(L, 0.5, 0) });
  const topOf = (box: typeof two, height: number) => pick(L, box.cy - (height * 2.2) / 2, box.y);

  const t = useCurrentFrame();
  const token = t < field + 4 ? "" : typed(CRAFTING_KEY, t, field + 4, 2);
  const connect = pointer(L, two.x, topOf(two, 366));
  const first: Stop[] = [
    { ...connect(236, 142), at: choose },
    { ...connect(236, 258), at: field },
    { ...connect(150, 332), at: load },
  ];

  const bar = pointer(L, arrived.x, topOf(arrived, 110));

  const list = pointer(L, two.x, topOf(two, 320));

  return (
    <AbsoluteFill>
      <Copy lines={lines ?? previews.short.lines!} {...copy} at={-1} out={b - 7} />
      <Step from={0} to={b} still>
        <Connect {...place(two)} press={load} source={t < choose ? "tebex" : "craftingstore"} token={token} />
      </Step>
      <Cursor from={6} to={b - 4} stops={first} />

      <Copy lines={["Categories, prices", "and images", "come along."]} {...copy} at={b} out={c - 7} />
      <Step from={b + 6} to={half} still>
        <Rows {...place(three)} from={b + 6} view={views.ranks} />
      </Step>
      <Step from={half} to={c} still>
        <Rows {...place(three)} from={half} view={views.others} />
      </Step>

      <Copy lines={["Everything", "arrives hidden."]} sub={["Check them. Add your commands. Publish."]} {...copy} at={c} out={d - 7} />
      <Step from={c + 8} to={importAt + 18}>
        <Bar {...place(arrived)} press={importAt} />
      </Step>
      <Cursor from={c + 12} to={importAt + 14} stops={[{ ...bar(pick(L, 206, 226), 72), at: importAt }]} />
      <Step from={importAt + 18} to={d}>
        <Result {...place(arrived)} from={importAt + 18} />
      </Step>

      <Copy lines={["Nothing goes live", "until you say so."]} {...copy} at={d} out={dur - 7} />
      <Step from={d + 6} to={dur}>
        <List x={two.x} y={topOf(two, 320)} ay={0} from={d + 6} select={select} show={show} />
      </Step>
      <Cursor from={d + 16} to={show + 22} stops={[{ ...list(windowOf(L).width - 26, 24), at: select }, { ...list(pick(L, 284, 202), 86), at: show }]} />
    </AbsoluteFill>
  );
};

export const Import: Scene = (props) => (props.hook ? <Short {...props} /> : <Main {...props} />);

const TINT = { a: "#8a3a0c", b: "#fb923c" };
export const previews: Previews = {
  main: { dur: 129, lines: ["Coming from Tebex", "or CraftingStore?", "Bring it over."] },
  short: { dur: 514, hook: true, tint: TINT, lines: ["Using Tebex or", "CraftingStore?"] },
};

const m = mainTimes(previews.main.dur);
const s = shortTimes(previews.short.dur);
export const cues: Cues = {
  main: [
    [m.press, "click"],
    [m.rows + 3, "pop"],
  ],
  short: [
    [s.choose, "click"],
    [s.field, "click", 0.7],
    ...[0, 6, 12, 18, 24, 30].map((n) => [s.field + 4 + n, "key"] as const),
    [s.load, "click"],
    [s.b + 9, "pop"],
    [s.half + 3, "pop", 0.8],
    [s.importAt, "click"],
    [s.importAt + 20, "success"],
    [s.select, "click"],
    [s.show, "click"],
    [s.show + 10, "chime"],
  ],
};
