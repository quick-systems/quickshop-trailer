import * as THREE from "three";
import { staticFile } from "remotion";
import { GlLayer } from "../gl/Layer";
import { crisp, itemOf, pictureOfPixels, type Pixels } from "../gl/pixels";
import { blend, faceOf, pack, setOf, slab, stand, v3, type Draw, type Stand } from "../gl/set";
import { aim } from "../gl/world";
import { clamp01, decay, go, mix, pop, SETTLE, SWING } from "../kit/ease";
import type { Scene, SceneProps } from "../kit/world";
import { useT } from "../scenes/common";
import type { Cue } from "../Sound";
import { EndCard, f, Ground, NIGHT, Tags, Title, type Tone, type Way } from "./kit";

// A crafting grid in front of a wall of earth. In its slots lie the four kinds of server software, each with its lowest version where the game writes how many there are. Each of them becomes a layer of one block, and the block is a file that drops into the plugins folder.
const KINDS: readonly { name: string; from: string; art: Pixels }[] = [
  {
    name: "Spigot",
    from: "1.8.8+",
    art: {
      colours: { d: "#5f3608", m: "#c67f17", l: "#ffcb52", b: "#2f7fd6", w: "#bfe4ff" },
      rows: ["................", "....dddddddd....", "...dllllmmmmd...", "....dddddddd....", ".......dd.......", "......dlmd......", "...dddddlmdddd..", "..dlllllllllmmd.", ".dllmmmmmmmmmmd.", ".dlmmdddddddddd.", ".dlmd...........", ".dddd...........", "..bb............", ".bwbb...........", ".bbbb...........", "..bb............"],
    },
  },
  {
    name: "Paper",
    from: "1.8.8+",
    art: {
      colours: { d: "#8d8a80", w: "#f4f2ea", g: "#cfccc0", l: "#a5a297" },
      rows: ["................", "..ddddddddd.....", "..dwwwwwwwdd....", "..dwwwwwwwdgd...", "..dwllllwwdddd..", "..dwwwwwwwwwgd..", "..dwlllllllwgd..", "..dwwwwwwwwwgd..", "..dwlllllllwgd..", "..dwwwwwwwwwgd..", "..dwllllllwwgd..", "..dwwwwwwwwwgd..", "..dwllllwwwwgd..", "..dwwwwwwwwwgd..", "..dggggggggggd..", "..dddddddddddd.."],
    },
  },
  {
    name: "Folia",
    from: "1.20.1+",
    art: {
      colours: { d: "#1f4d17", g: "#3f8f2c", l: "#86cf55", b: "#6b4a26" },
      rows: ["............ddd.", ".........dddgld.", ".......ddgglgld.", ".....ddgglggldd.", "....dgglggglgd..", "...dgglggglggd..", "..dggglgglgggd..", "..dgglgglggggd..", "..dggglglggggd..", "..dglglgggggd...", "..dgglgggggd....", "...dlgggggd.....", "..bbddgddd......", ".bbb.dd.........", ".bb.............", "................"],
    },
  },
  {
    name: "Velocity",
    from: "3.4+",
    art: {
      colours: { d: "#12466b", m: "#2f9bd8", l: "#9be4ff" },
      rows: [".........ddddd..", "........dllmmd..", ".......dllmmd...", "......dllmmd....", ".....dllmmd.....", "....dllmmddddd..", "...dllllllmmd...", "...ddddllmmd....", "......dllmd.....", ".....dllmd......", ".....dlmd.......", "....dlmd........", "....dmd.........", "...dmd..........", "...dd...........", "................"],
    },
  },
];
// The sides of the block: a cart, as on the button of every store.
const BLOCK: Pixels = {
  colours: { e: "#1c1226", f: "#3a2157", g: "#5b2f91", v: "#6f38b8", p: "#7c43c9", w: "#f3ecff", s: "#cdb8ee" },
  rows: ["eeeeeeeeeeeeeeee", "efgfggfgfggfgffe", "egvpvvpvvpvvpvge", "efvvpvvvpvvvvvfe", "egwwvvvvvvvvvpge", "efvvwvvvvvvpvvge", "egpvwwwwwwwwvvfe", "efvvwwwwwwwsvvge", "egvvvwwwwwwspvfe", "efvpvwwwwwsvvvge", "egvvvwvvvvvvvvfe", "efvvvwwwwwsvpvge", "egvpvvvvvvvvvvfe", "efvvvwwvvwwvvvge", "effgfwwfgwwgfffe", "eeeeeeeeeeeeeeee"],
};
const TOP: Pixels = { colours: BLOCK.colours, rows: BLOCK.rows.map((r, y) => (y === 0 || y === 15 ? r : `e${[...r.slice(1, 15)].map((_, x) => (y === 1 || y === 14 || x === 0 || x === 13 ? "fg"[(x * 3 + y) % 2] : "vpvvgv"[(x * 5 + y * 3 + ((x * y) >> 2)) % 6])).join("")}e`)) };

const PIXEL = '"QS Pixelify Sans"';
// The panel of the game in its own points: 96 across, four slots of 42.
const N = 96;
const SLOT = 42;
const spots = [0, 1, 2, 3].map((i) => ({ x: 5 + (i % 2) * (SLOT + 2), y: 5 + (i >> 1) * (SLOT + 2) }));
const panel: Draw = {
  w: N,
  h: N,
  draw: (c) => {
    const box = (colour: string, x: number, y: number, w: number, h: number) => ((c.fillStyle = colour), c.fillRect(x, y, w, h));
    box("#000", 0, 0, N, N);
    box("#c6c6c6", 1, 1, N - 2, N - 2);
    box("#fff", 1, 1, N - 3, 2);
    box("#fff", 1, 1, 2, N - 3);
    box("#555", 2, N - 3, N - 3, 2);
    box("#555", N - 3, 2, 2, N - 3);
    for (const [x, y] of [[0, 0], [N - 2, 0], [0, N - 2], [N - 2, N - 2]]) c.clearRect(x, y, 2, 2);
    for (const { x, y } of spots) {
      box("#373737", x - 1, y - 1, SLOT + 1, 1);
      box("#373737", x - 1, y - 1, 1, SLOT + 1);
      box("#fff", x, y + SLOT, SLOT + 1, 1);
      box("#fff", x + SLOT, y, 1, SLOT + 1);
      c.clearRect(x, y, SLOT, SLOT);
    }
  },
};
const words = (text: string, size: number, x: number, y: number, align: CanvasTextAlign): Draw => ({
  w: 720,
  h: 720,
  draw: (c) => {
    c.textAlign = align;
    c.font = `400 ${size}px ${PIXEL}`;
    c.fillStyle = "#1f1f1f";
    c.fillText(text, x + size * 0.075, y + size * 0.075);
    c.fillStyle = "#fff";
    c.fillText(text, x, y);
  },
});

// A folder in a window, and the root of a server next to it.
const WIN = { w: 1740, h: 1560 };
const HOME = { x: 1180, y: 740 };
const folder = (c: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  c.fillStyle = "#3f8fe0";
  c.beginPath();
  c.roundRect(x, y, s * 0.46, s * 0.4, s * 0.09);
  c.roundRect(x, y + s * 0.12, s, s * 0.7, s * 0.1);
  c.fill();
  c.fillStyle = "#6fb4f5";
  c.beginPath();
  c.roundRect(x, y + s * 0.24, s, s * 0.58, s * 0.1);
  c.fill();
};
const sheet = (c: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  c.fillStyle = "#e9e9ee";
  c.beginPath();
  c.roundRect(x + s * 0.14, y - s * 0.04, s * 0.7, s * 0.9, s * 0.08);
  c.fill();
  c.fillStyle = "#a9a9b4";
  for (const k of [0.2, 0.38, 0.56]) c.fillRect(x + s * 0.27, y + s * k, s * 0.44, s * 0.07);
};
const LIST = [["logs", folder], ["plugins", folder], ["world", folder], ["eula.txt", sheet], ["ops.json", sheet]] as const;
const windowed: Draw = {
  ...WIN,
  draw: (c) => {
    c.fillStyle = "#1d1d20";
    c.fillRect(0, 0, WIN.w, WIN.h);
    c.fillStyle = "#2a2a2f";
    c.fillRect(0, 0, 620, WIN.h);
    c.fillStyle = "#3a3a40";
    c.fillRect(618, 0, 4, WIN.h);
    c.fillRect(620, 168, WIN.w - 620, 4);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((colour, i) => {
      c.fillStyle = colour;
      c.beginPath();
      c.arc(84 + i * 74, 84, 24, 0, 7);
      c.fill();
    });
    c.textBaseline = "middle";
    c.fillStyle = "#f5f5f7";
    c.font = '700 84px "Geist"';
    c.letterSpacing = "-3px";
    c.fillText("plugins", 690, 88);
    LIST.forEach(([name, icon], i) => {
      const y = 262 + i * 148;
      if (name === "plugins") {
        c.fillStyle = "rgba(255,255,255,.14)";
        c.beginPath();
        c.roundRect(36, y - 66, 548, 132, 30);
        c.fill();
      }
      icon(c, 72, y - 34, 82);
      c.fillStyle = name === "plugins" ? "#fff" : "rgba(245,245,247,.72)";
      c.font = `${name === "plugins" ? 700 : 500} 76px "Geist"`;
      c.fillText(name, 190, y + 4);
    });
  },
};
const label: Draw = {
  w: 940,
  h: 190,
  draw: (c) => {
    c.fillStyle = "#0a6cff";
    c.beginPath();
    c.roundRect(0, 0, 940, 190, 50);
    c.fill();
    c.fillStyle = "#fff";
    c.font = '700 128px "Geist"';
    c.letterSpacing = "-6px";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("quickshop.jar", 467, 98);
  },
};
const EARTH = ["dirt", "stone", "deep"];
const pictures = pack(Object.fromEntries(EARTH.map((n) => [n, staticFile(`mc/isle_${n}.png`)])), () => ({
  panel,
  side: pictureOfPixels(BLOCK),
  top: pictureOfPixels(TOP),
  window: windowed,
  label,
  ...Object.fromEntries(KINDS.flatMap((k) => [[`${k.name}-name`, words(k.name, 148, 360, 138, "center")], [`${k.name}-from`, words(k.from, 176, 690, 680, "right")]])),
}));

const DIST = 8;
const K = 1700 / DIST;
const MID = { x: 505, y: 1025 };
const at = (x: number, y: number, z = 0) => ({ x: ((x - MID.x) / K) * (1 - z / DIST), y: ((MID.y - y) / K) * (1 - z / DIST), z });
const G = 870 / N / K;
const [WW, WH] = [870 / K, (870 * WIN.h) / WIN.w / K];
const rnd = (n: number) => ((v) => v - Math.floor(v))(Math.sin(n * 127.1 + 3.3) * 43758.5453);

const set = setOf((scene, lamp) => {
  scene.add(new THREE.HemisphereLight("#fff1dc", "#4a3524", 1.25));
  lamp.position.set(-4, 7, 7);
  lamp.intensity = 2.6;
  const torch = new THREE.PointLight("#ffb765", 34, 14, 1.8);
  torch.position.set(-1.6, 3.4, 0.6);
  scene.add(torch);
  // The wall: blocks of earth and stone, some further out than others.
  const cube = new THREE.BoxGeometry(1.02, 1.02, 1.02);
  const [cols, rows] = [11, 17];
  const cells = Array.from({ length: cols * rows }, (_, i) => {
    const [x, y] = [i % cols, Math.floor(i / cols)];
    const patch = Math.sin(x * 0.9 + y * 0.45) + Math.sin(y * 0.7 - x * 0.5 + 1.2);
    return { x: x - 5, y: y - 8, z: -3.4 + [0, 0, 0.3, -0.35][Math.floor(rnd(i) * 4)], kind: patch > 1.15 ? "stone" : patch < -1.35 ? "deep" : "dirt", shade: 0.36 + 0.14 * rnd(i + 99) };
  });
  for (const kind of EARTH) {
    const list = cells.filter((c) => c.kind === kind);
    const m = new THREE.InstancedMesh(cube, new THREE.MeshStandardMaterial({ map: crisp(pictures.of(kind)), roughness: 1 }), list.length);
    list.forEach((c, i) => {
      m.setMatrixAt(i, new THREE.Matrix4().setPosition(c.x, c.y, c.z));
      m.setColorAt(i, new THREE.Color().setScalar(c.shade));
    });
    m.receiveShadow = true;
    m.frustumCulled = false;
    scene.add(m);
  }
  // The panel, with slots that go into it.
  const grid = new THREE.Group();
  const deep = 6 * G;
  const flat = (map: THREE.Texture, w: number, h: number, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.7, ...more }));
  const front = flat(crisp(pictures.of("panel")), N * G, N * G, { alphaTest: 0.5, color: "#b9b9b9" });
  front.position.z = 0.002;
  const [wall, floor] = [new THREE.MeshStandardMaterial({ color: "#6e6e6e", roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: "#4c4c4c", roughness: 0.9 })];
  const bar = (x: number, y: number, w: number, h: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w * G, h * G, deep), wall);
    m.position.set((x + w / 2 - N / 2) * G, (N / 2 - y - h / 2) * G, -deep / 2);
    m.castShadow = m.receiveShadow = true;
    grid.add(m);
  };
  for (const v of [0, 5 + SLOT, N - 5]) {
    const w = v === 5 + SLOT ? 2 : 5;
    bar(v, 2, w, N - 4);
    bar(2, v, N - 4, w);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry((N - 2) * G, (N - 2) * G, deep), floor);
  back.position.z = -deep * 1.5;
  back.castShadow = back.receiveShadow = true;
  grid.add(front, back);
  const clear = { transparent: true, depthWrite: false };
  const tags = KINDS.map((k, i) => {
    const place = (m: THREE.Mesh, z: number) => {
      m.position.set((spots[i].x + SLOT / 2 - N / 2) * G, (N / 2 - spots[i].y - SLOT / 2) * G, z);
      grid.add(m);
      return m;
    };
    return { name: place(flat(pictures.of(`${k.name}-name`), SLOT * G, SLOT * G, clear), -deep + 0.01), from: place(flat(pictures.of(`${k.name}-from`), SLOT * G, SLOT * G, clear), 0.03) };
  });
  scene.add(grid);
  const items = KINDS.map((k) => {
    const m = itemOf(k.art);
    scene.add(m);
    return m;
  });
  // The block, in four layers.
  const block = new THREE.Group();
  const [side, top] = [crisp(pictures.of("side")), crisp(pictures.of("top"))].map((map) => new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.12 }));
  const layers = [0, 1, 2, 3].map((k) => {
    const g = new THREE.BoxGeometry(1, 0.25, 1);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) if (Math.abs(g.attributes.normal.getY(i)) < 0.5) uv.setY(i, (k + uv.getY(i)) / 4);
    const m = new THREE.Mesh(g, [side, side, top, top, side, side]);
    m.castShadow = m.receiveShadow = true;
    block.add(m);
    return m;
  });
  // It turns on its foot and is seen from a little above.
  const tilt = new THREE.Group();
  tilt.add(block);
  scene.add(tilt);
  const pane = slab({ w: WW, h: WH, d: 0.12, r: 0.13, front: new THREE.MeshStandardMaterial({ map: pictures.of("window"), roughness: 0.6, emissive: "#ffffff", emissiveMap: pictures.of("window"), emissiveIntensity: 0.55 }), body: new THREE.MeshStandardMaterial({ color: "#3a3a40", metalness: 0.6, roughness: 0.4 }) });
  pane.front.receiveShadow = true;
  const note = new THREE.Mesh(faceOf(470 / K, 95 / K, 0.11), new THREE.MeshStandardMaterial({ map: pictures.of("label"), transparent: true, roughness: 0.6, emissive: "#ffffff", emissiveMap: pictures.of("label"), emissiveIntensity: 0.6 }));
  pane.add(note);
  scene.add(pane);
  return { grid, tags, items, tilt, block, layers, look: side, torch, pane, note, marks: () => [...items.filter((m) => m.visible).map((m) => m.position.clone()), ...(block.visible ? [v3(-0.5, 0, 0.5), v3(0.5, 0, 0.5)].map((p) => p.applyMatrix4(block.matrixWorld)) : []), ...(grid.visible ? [-1, 1].map((x) => v3(x * 2, 0, 0).applyMatrix4(grid.matrixWorld)) : []), ...(pane.visible ? pane.corners() : [])] };
});

const TURNS = [1.5, 2.25, 3, 3.75].map(f);
const DROPS = [8, 8.75, 9.5, 10.25].map(f);
const T = { line: f(6), whole: f(10.25), name: f(11), folder: f(13.25), hop: f(14.5), drop: f(16), start: f(17.5), end: f(20) };
const BIG = 1.8;
const ICON = 0.98;

const poseAt = (now: number) => {
  const s = set();
  // The panel leans back and falls away once its items are out of it.
  const gone = go(now, T.line + 5, 20, (x) => x * x);
  const knock = TURNS.reduce((v, a) => v + decay(now, a, 8) * Math.sin((now - a) * 1.1), 0);
  const sway = 1 - go(now, T.line - 4, 12, SWING);
  s.grid.visible = gone < 1;
  stand(s.grid, { x: 0, y: -8.5 * gone, z: -1.2 * gone, ry: (-13 + 0.17 * now) * sway, rx: (4 - 0.02 * now) * sway - 50 * gone + 0.8 * knock });
  s.grid.updateMatrixWorld();
  s.tags.forEach(({ from }, i) => {
    const p = pop(now, TURNS[i] - 1, 14);
    from.visible = p > 0;
    from.scale.setScalar(Math.max(0.001, p));
  });
  s.items.forEach((m, i) => {
    const slot = v3((spots[i].x + SLOT / 2 - N / 2) * G, (N / 2 - spots[i].y - SLOT / 2 - 1) * G, 0.02).applyMatrix4(s.grid.matrixWorld);
    const hop = decay(now, TURNS[i], 14) * Math.sin(clamp01((now - TURNS[i]) / 12) * Math.PI);
    const inside: Stand = { x: slot.x, y: slot.y + 0.35 * hop, z: slot.z + 0.7 * hop, ry: (-13 + 0.17 * now) * sway + 16 * Math.sin(now * 0.07 + i * 1.6) + 220 * hop, s: 1.5 * G };
    // They circle the place where the block will be.
    const a = (i * Math.PI) / 2 + 0.075 * (now - T.line) + 0.6;
    const round: Stand = { x: 1.5 * Math.cos(a), y: at(0, 1010).y + 0.62 * Math.sin(a), z: 1.1 * Math.sin(a) + 0.4, ry: 5 * (now - T.line), s: 0.062 };
    const out = go(now, T.line - 5 + i * 1.5, 18, SWING);
    const into = go(now, DROPS[i] - 10, 10, (x) => x * x);
    const p = blend(blend(inside, round, out), { x: 0, y: at(0, 1040).y - 0.67 + 0.45 * i, z: 0, ry: 5 * (now - T.line) + 180, s: 0.03 }, into);
    stand(m, { ...p, z: p.z! + 0.9 * Math.sin(Math.PI * out) });
    m.visible = now < DROPS[i];
  });
  // Every item is one layer more.
  const here = pop(now, T.folder, 24);
  const hop = clamp01((now - T.hop) / (T.drop - T.hop));
  const land = decay(now, T.drop, 14) * Math.sin((now - T.drop) * 0.75);
  const hit = DROPS.reduce((v, a) => v + decay(now, a, 9) * Math.sin((now - a) * 1.1), 0);
  const done = decay(now, T.whole, 16);
  s.block.visible = now >= DROPS[0];
  s.layers.forEach((l, k) => {
    const p = pop(now, DROPS[k] - 1, 13);
    l.visible = p > 0;
    l.position.y = -0.375 + 0.25 * k + 0.12 * (1 - Math.min(1, p));
    l.scale.set(Math.max(0.001, p), Math.max(0.001, Math.min(1.1, p)), Math.max(0.001, p));
  });
  const drop = go(now, T.end - 9, 13, (x) => x * x);
  const home = at(70 + HOME.x / 2, 610 + HOME.y / 2, 0.55);
  const away = -9 * drop;
  // Up slowly, down fast.
  const lift = hop < 0.55 ? Math.sin((hop / 0.55) * (Math.PI / 2)) : 1 - ((hop - 0.55) / 0.45) ** 2;
  const low = hop < 0.55 ? at(0, mix(1040, 860, here)).y : home.y;
  const peak = at(0, 740).y;
  const spin = 38 + 360 * go(now, T.name - 6, 34, SWING) + 0.35 * (now - T.name) + 180 * go(now, T.hop, T.drop - T.hop + 4, SETTLE);
  stand(s.block, { ry: spin });
  stand(s.tilt, { x: mix(0, home.x, go(now, T.hop, T.drop - T.hop, (x) => x)), y: mix(low, peak, hop > 0 && hop < 1 ? lift : 0) + (hop >= 1 ? 0.12 * Math.abs(land) : 0) + 0.04 * Math.sin(now * 0.1) + away, z: mix(0.2, home.z, go(now, T.folder, 24, SETTLE)), rx: 24, s: mix(mix(BIG, 1.25, here), ICON, go(now, T.hop, T.drop - T.hop, SETTLE)) * (1 + 0.05 * hit + 0.08 * done) });
  s.look.emissiveIntensity = 0.12 + 0.9 * done + 0.5 * decay(now, T.drop, 14);
  s.torch.intensity = 34 * (1 + 0.06 * Math.sin(now * 0.9) + 0.05 * Math.sin(now * 0.37)) + 40 * done;
  const up = go(now, T.folder, 22, SETTLE);
  s.pane.visible = up > 0;
  stand(s.pane, { ...at(505, 610 + (435 * WIN.h) / WIN.w, -0.1), y: at(0, 610 + (435 * WIN.h) / WIN.w).y - 9 * (1 - up) - 0.1 * Math.max(0, land) + away * 1.1, z: -0.1, ry: 7 * (1 - up) + 2.5 * Math.sin((now - T.drop) * 0.035), rx: 1.5 * land - 24 * drop });
  const called = pop(now, T.drop + 2, 14);
  s.note.visible = called > 0;
  s.note.position.set((HOME.x / 2 - 435) / K, (435 * WIN.h) / WIN.w / K - 1190 / 2 / K, 0.075);
  s.note.scale.setScalar(Math.max(0.001, called));
  const orbit = { at: v3(0, 0, 0), dist: DIST - 0.35 * go(now, 0, f(6), (x) => x) * (1 - go(now, T.line, 18, SWING)) - 1.4 * go(now, T.end - 8, 26, SETTLE), yaw: 3 * Math.sin((now - 30) * 0.025), pitch: 0, x: MID.x - 540, y: MID.y - 960 + 12 * land };
  aim(s.camera, orbit);
  return { focus: orbit.dist - 0.3 + 3 * drop, aperture: mix(0.05, 0.02, drop), x: orbit.x, y: orbit.y, bloom: 0.05 };
};

const TORCH: Tone = { ...NIGHT, soft: "rgba(255,255,255,.95)", accent: ["#fff0b8", "#ffc04a"] };
// What the game shows next to the pointer.
const Tip: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.name || t > T.folder + 2) return null;
  return (
    <div data-word="" style={{ position: "absolute", left: 505, top: 1318, zIndex: 8000, transform: `translateX(-50%) scale(${(0.7 + 0.3 * pop(t, T.name - 1, 12)).toFixed(4)})`, opacity: go(t, T.name - 1, 3, (x) => x) * (1 - go(t, T.folder - 4, 5, (x) => x)), padding: "18px 34px 22px", background: "#140518", boxShadow: "0 0 0 8px #140518, inset 0 0 0 7px #3d0fa8", fontFamily: '"QS Pixelify Sans"', fontSize: 98, lineHeight: 1, color: "#fff", textShadow: "7px 7px 0 #3b3b3b", whiteSpace: "nowrap" }}>quickshop.jar</div>
  );
};
// Every row is set down like a block.
const placed: Way = (_, t, i) => {
  const a = i * 2;
  const p = clamp01((t - a + 1) / 5);
  return { opacity: clamp01((t - a + 1) / 3), transform: `translateY(${(-38 * (1 - p * p) + (t > a + 4 ? 9 * decay(t, a + 4, 6) * Math.sin((t - a - 4) * 1.1) : 0)).toFixed(1)}px) scale(${(1 + 0.12 * (1 - p)).toFixed(4)})` };
};

const View: React.FC<SceneProps> = () => {
  const t = useT();
  const dark = go(t, T.end - 6, 10, (x) => x);
  return (
    <>
      <Ground colour="#1c120b" />
      <GlLayer z={2000} shot={() => set().shot} aim={(shot) => (shot.pose = poseAt)} there={pictures.there} load={pictures.load} />
      <div data-loose="" style={{ position: "absolute", inset: 0, zIndex: 7000, background: `linear-gradient(180deg, rgba(14,8,4,.72) 0, rgba(14,8,4,.5) 520px, transparent 700px)` }} />
      <div data-loose="" style={{ position: "absolute", inset: 0, zIndex: 7001, background: "rgba(14,8,4,.5)", opacity: dark }} />
      <Tip t={t} />
      <Title rows={["Spigot, Paper,", "*Folia or Velocity?*"]} size={104} out={T.line} tone={TORCH} />
      <Title rows={["One JAR.", "*Runs on all four.*"]} size={116} at={T.line + 8} out={T.folder - 7} tone={TORCH} />
      <Title rows={["Drop it in the", "*plugins folder.*"]} size={122} at={T.folder} out={T.end - 10} tone={TORCH} notes={[{ text: "Then start the server.", size: 52, at: T.start }]} />
      <Tags y={484} at={TURNS[0]} out={T.line} tone={TORCH}>Minimum versions</Tags>
      <EndCard at={T.end - 2} way={placed} tone={TORCH} />
    </>
  );
};

export const plugin: Scene[] = [
  {
    id: "plugin",
    at: 0,
    View,
    cues: (): Cue[] => [
      ...TURNS.flatMap((a, i): Cue[] => [
        { at: a, sound: "pop", event: `${KINDS[i].name} ${KINDS[i].from}`, gain: 0, pan: i % 2 ? 0.3 : -0.3 },
        { at: a, sound: "click", event: `${KINDS[i].from}`, gain: -3, pan: i % 2 ? 0.3 : -0.3 },
      ]),
      { at: T.line - 5, to: T.line + 14, sound: "whoosh", event: "the items leave the grid", gain: -3 },
      { at: T.line + 8, to: T.line + 24, sound: "sweep", event: "the grid falls away", gain: -7 },
      ...DROPS.flatMap((a, i): Cue[] => [
        { at: a - 9, to: a, sound: "whoosh", event: `${KINDS[i].name} flies in`, gain: -8 },
        { at: a, sound: "thud", event: "one layer more", gain: i === 3 ? 1 : -1 },
      ]),
      { at: T.whole, sound: "rankup", event: "the block is whole", gain: -6, duck: 1 },
      { at: T.name, sound: "tick", event: "its name", gain: 0 },
      { at: T.folder, to: T.folder + 20, sound: "whoosh", event: "the folder comes up", gain: -4 },
      { at: T.hop, to: T.drop - 5, sound: "riser", event: "the block jumps", gain: -10 },
      { at: T.drop, sound: "impact", event: "it lands in the folder", gain: -2, duck: 2 },
      { at: T.drop, sound: "thud", event: "it lands in the folder", gain: 0 },
      { at: T.drop + 3, sound: "click", event: "quickshop.jar", gain: -2 },
      { at: T.start, sound: "tick", event: "Then start the server", gain: -2 },
      { at: T.end - 9, to: T.end + 2, sound: "whoosh", event: "the window falls", gain: -4 },
      ...[0, 1, 2, 3, 4].map((i): Cue => ({ at: T.end + 2 + i * 2, sound: i ? "tick" : "thud", event: "a line is set down", gain: i ? -5 : -3 })),
      { at: T.end + 1, sound: "logo", event: "the name", gain: -3, duck: 2 },
    ],
  },
];
