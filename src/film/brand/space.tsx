import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useDelayRender } from "remotion";
import { fontsThere } from "../core/fonts";
import { develop, FOV, type Lensing, type Shot } from "../gl/engine";
import { pictureOf } from "../gl/pictures";
import { useMoment } from "../kit/blur";
import { go } from "../kit/ease";
import { panel, type Panel, type PanelPlan } from "./set";
import { dimmed, passed, there, usePlace, useT, useWays, type Place, type Way } from "./ways";

// A room in 3D whose panels show live pages: every face is laid out by the browser like on the site, drawn into a picture, and that picture lies on a body in the room.
// The bodies a face lies on, so a check can tell where its words are on the frame.
export type FacePlan = { w: number; h: number; r?: number; d?: number; dense?: number; glass?: number; still?: boolean };
type Sheet = { canvas: HTMLCanvasElement; map: THREE.CanvasTexture; drawn: boolean };
export type Build<F extends string, P extends string> = (kit: {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  map: (name: F) => THREE.Texture;
  // A body for a face of the plan. The same face may lie on many.
  card: (name: F, more?: Partial<PanelPlan>) => Panel;
  picture: (name: P) => HTMLImageElement;
}) => { pose: (t: number) => Lensing; marks?: () => THREE.Vector3[]; floor?: number; gloss?: number; middle?: THREE.Vector3; swell?: Shot["swell"]; lamp?: THREE.DirectionalLight };
type Room<F extends string> = { plan: Record<F, FacePlan>; sheets: Record<F, Sheet>; there: () => boolean; load: () => Promise<void>; shot: () => Shot; bodies: Map<string, Panel[]>; stage: (place: Place, ways: { in?: Way; out?: Way }) => void };

export const roomOf = <F extends string, P extends string = never>(plan: Record<F, FacePlan>, build: Build<F, P>, { pictures, wait }: { pictures?: Record<P, string>; wait?: () => Promise<void> } = {}): (() => Room<F>) => {
  let it: Room<F> | null = null;
  const make = (): Room<F> => {
    const names = Object.keys(plan) as F[];
    const sheets = Object.fromEntries(
      names.map((name) => {
        const { w, h, dense = 2 } = plan[name];
        const canvas = document.createElement("canvas");
        [canvas.width, canvas.height] = [Math.round(w * dense), Math.round(h * dense)];
        const map = new THREE.CanvasTexture(canvas);
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 16;
        map.minFilter = THREE.LinearMipmapLinearFilter;
        return [name, { canvas, map, drawn: false }];
      }),
    ) as Record<F, Sheet>;
    const images = new Map<string, HTMLImageElement>();
    let shot: Shot | null = null;
    const bodies = new Map<string, Panel[]>();
    let on = false;
    let on_: { place: Place; ways: { in?: Way; out?: Way } } | null = null;
    return {
      plan,
      sheets,
      bodies,
      there: () => on,
      stage: (place, ways) => void (on_ = { place, ways }),
      load: async () => {
        await fontsThere();
        await wait?.();
        await Promise.all((Object.entries(pictures ?? {}) as [string, string][]).map(async ([name, url]) => images.set(name, await pictureOf(url))));
        on = true;
      },
      shot: () => {
        if (shot) return shot;
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 160);
        const made = build({
          scene,
          camera,
          map: (name) => sheets[name].map,
          card: (name, more = {}) => {
            const made = panel({ w: plan[name].w, h: plan[name].h, r: plan[name].r, d: plan[name].d, glass: plan[name].glass, map: sheets[name].map, ...more });
            bodies.set(name, [...(bodies.get(name) ?? []), made]);
            return made;
          },
          picture: (name) => images.get(name)!,
        });
        // Without marks of its own, the corners of everything that is on tell the engine how fast things move.
        const corners = () => {
          const list: THREE.Vector3[] = [];
          scene.traverse((o) => {
            const size = o.userData.mark as [number, number] | undefined;
            if (size) for (const [x, y] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) list.push(new THREE.Vector3((x * size[0]) / 2, (y * size[1]) / 2, 0).applyMatrix4(o.matrixWorld));
          });
          return list;
        };
        const { pose } = made;
        const last = (t: number): Lensing => {
          const lens = pose(t);
          const { x, y, zoom, rush } = passed(lens, t, on_!.place, on_!.ways);
          camera.zoom = zoom;
          return { ...lens, x, y, rush };
        };
        // What the room says about its floor may change while it plays.
        return (shot = Object.assign(made, { pose: last, scene, camera, satin: 1.5, marks: made.marks ?? corners }));
      },
    };
  };
  return () => (it ??= make());
};

type Props<F extends string> = {
  room: () => Room<F>;
  faces: Record<F, React.ReactNode>;
  z?: number;
  // Where the room begins under the headline: it is gone at the first height and all there at the second, in px of the frame. In 16:9 the words have the left side for themselves.
  under?: readonly [number, number];
  // No words to keep clear of at all, or 0 to 1 for a room that flies through the frame on its own.
  clear?: boolean;
  open?: number;
};
const UNDER = [606, 712] as const;
// A soft edge: slow at both ends, so that light which reaches it does not end in a line.
const edge = (way: number, a: number, b: number) => `linear-gradient(${way}deg, ${[0, 0.03, 0.14, 0.34, 0.62, 0.84, 0.96, 1].map((o, i) => `rgba(0,0,0,${o}) ${(a + ((b - a) * i) / 7).toFixed(1)}px`).join(", ")})`;
export const Space = <F extends string>(props: Props<F>) => {
  const t = useT();
  const ways = useWays();
  const { probe, reading } = useMoment();
  return probe || !there(t, ways) ? null : reading ? <Read {...props} /> : <Live {...props} />;
};

// For the check of the words: the pages lie on the page as they are, and each one carries where its body stands on the frame instead of a picture of it.
const Read = <F extends string>({ room, faces }: Props<F>) => {
  const t = useT();
  const place = usePlace();
  const ways = useWays();
  const { W, H } = place;
  const it = useMemo(() => room(), [room]);
  const root = useRef<HTMLDivElement>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  useLayoutEffect(() => {
    const handle = delayRender("Words in 3D");
    (async () => {
      if (!it.there()) await it.load();
      it.stage(place, ways);
      const shot = it.shot();
      const { camera, scene } = shot;
      const lens = shot.pose(t);
      camera.fov = FOV(H);
      camera.aspect = W / H;
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      scene.updateMatrixWorld();
      for (const e of Array.from(root.current?.children ?? []) as HTMLElement[]) {
        const list = (it.bodies.get(e.dataset.face!) ?? []).filter((b) => {
          for (let o: THREE.Object3D | null = b; o; o = o.parent) if (!o.visible) return false;
          return b.scale.x > 0.01;
        });
        const body = list[0];
        e.dataset.at = body
          ? JSON.stringify({
              light: body.front.own.value * dimmed(t, ways.out),
              corners: [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => {
                const p = new THREE.Vector3((x * body.w) / 2, (y * body.h) / 2, 0.07).applyMatrix4(body.matrixWorld).project(camera);
                return [W / 2 + (p.x * W) / 2 + (lens.x ?? 0), H / 2 - (p.y * H) / 2 + (lens.y ?? 0), p.z < 1 ? 1 : 0];
              }),
            })
          : "";
      }
    })()
      .then(() => continueRender(handle))
      .catch(cancelRender);
    return () => continueRender(handle);
  });
  return (
    <div ref={root}>
      {(Object.keys(it.plan) as F[]).map((name) => (
        <div key={name} data-face={name} style={{ position: "absolute", left: 0, top: 0, width: it.plan[name].w, height: it.plan[name].h, overflow: "hidden" }}>
          {faces[name]}
        </div>
      ))}
    </div>
  );
};

const Live = <F extends string>({ room, faces, z = 10, under = UNDER, clear, open: free = 0 }: Props<F>) => {
  const t = useT();
  const place = usePlace();
  const ways = useWays();
  const { W, H, tall } = place;
  const { count, slot } = useMoment();
  const it = useMemo(() => room(), [room]);
  // While the lens flies through the picture there are no words to keep clear of.
  const out = ways.out;
  const open = clear ? 1 : Math.max(free, out && ["through", "fall"].includes(out.kind) ? go(t, out.at - 7, 5, (x) => x) : 0, ways.in && ["through", "back"].includes(ways.in.kind) ? 1 - go(t, ways.in.at + 2, 7, (x) => x) : 0);
  const mask = open >= 1 ? undefined : tall ? edge(180, under[0] - 900 * open, under[1] - 900 * open) : edge(90, 830 - 1150 * open, 1010 - 1150 * open);
  const paper = useRef<HTMLCanvasElement>(null);
  const film = useRef<HTMLCanvasElement>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const names = Object.keys(it.plan) as F[];
  const size = names.reduce((s, n) => ({ w: Math.max(s.w, it.sheets[n].canvas.width), h: Math.max(s.h, it.sheets[n].canvas.height) }), { w: 1, h: 1 });

  useLayoutEffect(() => {
    const canvas = paper.current!;
    canvas.setAttribute("content", "drawable");
    canvas.layoutSubtree = true;
    for (const e of Array.from(canvas.children)) e.setAttribute("drawable", "");
  }, []);

  useLayoutEffect(() => {
    const canvas = paper.current!;
    const handle = delayRender("Room in 3D");
    let gone = false;
    const draw = () => {
      it.stage(place, ways);
      const picture = develop(it.shot(), { W, H, t: count > 1 ? t - slot / 2 : t, span: slot, least: count ? Math.max(4, Math.ceil(72 / count)) : 36, most: count ? Math.max(6, Math.ceil(220 / count)) : 64 });
      const to = film.current!.getContext("2d")!;
      to.clearRect(0, 0, W, H);
      to.drawImage(picture, 0, 0);
    };
    // What the browser hands out right after a change may still be the page before it, or nothing at all, so the second paint counts.
    let turn = 0;
    const paint = () => {
      if (gone) return;
      if (++turn < 2) return canvas.requestPaint?.();
      const from = canvas.getContext("2d")!;
      try {
        for (const e of Array.from(canvas.children) as HTMLElement[]) {
          const name = e.dataset.face as F;
          const sheet = it.sheets[name];
          if (sheet.drawn && it.plan[name].still) continue;
          const { width: w, height: h } = sheet.canvas;
          from.reset();
          from.drawElementImage(e, 0, 0, w, h);
          const to = sheet.canvas.getContext("2d")!;
          to.clearRect(0, 0, w, h);
          to.drawImage(canvas, 0, 0, w, h, 0, 0, w, h);
          if (!sheet.drawn && turn < 40 && !Array.from({ length: 9 }, (_, i) => to.getImageData(Math.round((w * (i + 0.5)) / 9), h >> 1, 1, 1).data[3]).some(Boolean)) return canvas.requestPaint?.();
          sheet.map.needsUpdate = true;
          sheet.drawn = true;
        }
        from.reset();
        gone = true;
        draw();
        continueRender(handle);
      } catch (error) {
        // The browser has no record of a face before it painted it once; the next paint brings it.
        if ((error as DOMException).name === "InvalidStateError") return canvas.requestPaint?.();
        cancelRender(error);
      }
    };
    (async () => {
      if (!it.there()) await it.load();
      const late = Array.from(canvas.querySelectorAll("img")).filter((i) => !i.complete);
      late.forEach((i) => (i.loading = "eager"));
      await Promise.all(late.map((i) => i.decode().catch(() => undefined)));
      await document.fonts.ready;
      if (gone) return;
      canvas.addEventListener("paint", paint);
      canvas.requestPaint?.();
    })().catch(cancelRender);
    return () => {
      gone = true;
      canvas.removeEventListener("paint", paint);
      continueRender(handle);
    };
  });

  return (
    <>
      <canvas ref={paper} width={size.w} height={size.h} data-loose="" style={{ position: "absolute", left: 0, top: 0, width: W, height: H, zIndex: 0 }}>
        {names.map((name) => (
          <div key={name} data-face={name} style={{ position: "absolute", left: 0, top: 0, width: it.plan[name].w, height: it.plan[name].h, overflow: "hidden", borderRadius: it.plan[name].r ?? 36 }}>
            {faces[name]}
          </div>
        ))}
      </canvas>
      <canvas ref={film} width={W} height={H} data-loose="" style={{ position: "absolute", inset: 0, width: W, height: H, zIndex: z, opacity: dimmed(t, out), WebkitMaskImage: mask, maskImage: mask }} />
    </>
  );
};
