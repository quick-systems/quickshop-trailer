import { useCurrentFrame } from "remotion";
import { modelOf, type Pose } from "./camera";
import { clamp01, go, mix, SWING } from "./ease";
import { Plane3D, type PlaneProps } from "./plane";

// What a surface shows: a live component laid out at `w` by `h` of its own px, `scale` times as large in the world.
export type Face = { w: number; h: number; scale: number; radius?: number; bg?: string; node?: React.ReactNode };
// `solid` keeps what was there under what comes, for faces that do not share a background.
export type Step = { at: number; frames?: number; face: Face; pose?: Pose; ease?: (x: number) => number; solid?: boolean };
export const DARK = "#17161f";

// Text is laid out larger than it shows, so it stays sharp when the camera comes closer.
const CRISP = 1.35;
const AXES = ["x", "y", "z", "rx", "ry", "rz"] as const;
export const mixPose = (a: Pose, b: Pose, p: number): Pose => ({ ...Object.fromEntries(AXES.map((k) => [k, mix(a[k] ?? 0, b[k] ?? 0, p)])), scale: mix(a.scale ?? 1, b.scale ?? 1, p) });
export const addPose = (a: Pose, b: Pose): Pose => ({ ...Object.fromEntries(AXES.map((k) => [k, (a[k] ?? 0) + (b[k] ?? 0)])), scale: (a.scale ?? 1) * (b.scale ?? 1) });

const Content: React.FC<{ face: Face; fit: number; opacity: number; crisp: number }> = ({ face, fit, opacity, crisp }) =>
  opacity <= 0.002 ? null : (
    <div style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0, opacity, transform: fit === 1 ? undefined : `scale(${fit})` }}>
      <div style={{ position: "absolute", width: face.w, height: face.h, zoom: face.scale * crisp, left: -face.w / 2, top: -face.h / 2 }}>{face.node}</div>
    </div>
  );

type Props = Omit<PlaneProps, "w" | "h" | "children" | "radius" | "crisp" | keyof Pose> & { steps: readonly Step[]; move?: Pose; crisp?: number };
// One thing that turns from one component into the next: its outline grows into the new one while what is on it changes.
export const Surface: React.FC<Props> = ({ steps, move = {}, crisp = CRISP, style, ...rest }) => {
  const t = useCurrentFrame();
  const i = Math.max(0, steps.filter((s) => t >= s.at).length - 1);
  const now = steps[i];
  const old = steps[i - 1] ?? now;
  const p = i ? go(t, now.at, now.frames ?? 12, now.ease ?? SWING) : 1;
  const [a, b] = [old.face, now.face];
  const w = mix(a.w * a.scale, b.w * b.scale, p);
  const h = mix(a.h * a.scale, b.h * b.scale, p);
  const over = (f: Face) => (now.solid ? Math.max(w / (f.w * f.scale), h / (f.h * f.scale)) : w / (f.w * f.scale));
  const radius = mix(a.radius ?? 40, b.radius ?? 40, p);
  const bg = `color-mix(in srgb, ${b.bg ?? DARK} ${(p * 100).toFixed(2)}%, ${a.bg ?? DARK})`;
  const pose = addPose(mixPose(old.pose ?? {}, now.pose ?? {}, p), move);
  return (
    <Plane3D {...rest} {...pose} w={w * crisp} h={h * crisp} scale={(pose.scale ?? 1) / crisp} radius={radius * crisp} style={{ background: bg, ...style }} fast={rest.fast || p < 1}>
      <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: radius * crisp }}>
        {p < 1 ? <Content face={a} fit={over(a)} opacity={now.solid ? 1 : 1 - clamp01(p / 0.5)} crisp={crisp} /> : null}
        <Content face={b} fit={p < 1 ? over(b) : 1} opacity={now.solid ? clamp01((p - 0.12) / 0.4) : clamp01((p - 0.32) / 0.4)} crisp={crisp} />
      </div>
    </Plane3D>
  );
};

// The same component taken apart: every part is a sheet of its own in front of the others, until they are all in their place.
// `opacity` is that of the page under them. `hide` is what a part leaves to another one.
export type Part = { show: string; hide?: string; x?: number; y?: number; z?: number; rx?: number; ry?: number; opacity?: number };
const at = (p: Part) => !p.x && !p.y && !p.z && !p.rx && !p.ry && (p.opacity ?? 1) === 1;
export const Sheets: React.FC<Omit<PlaneProps, "w" | "h" | "children" | "crisp" | keyof Pose> & { name: string; face: Face; pose: Pose; parts: readonly Part[] }> = ({ name, face, pose, parts, style, ...rest }) => {
  const k = face.scale * CRISP;
  const size = { w: face.w * k, h: face.h * k, scale: (pose.scale ?? 1) / CRISP, radius: (face.radius ?? 40) * CRISP };
  const loose = parts.filter((p) => !at(p));
  const m = modelOf(pose);
  const own = (i: number) => `sheet-${name}-${i}`;
  // A store keeps its own page visible against any rule of a theme, so these have to weigh more.
  const heavy = (i: number) => `.${own(i)}`.repeat(6);
  const list = (p: Part) => p.show.split(",");
  const only = (root: string, p: Part, on: boolean) => `${list(p).flatMap((s) => [`${root} ${s}`, `${root} ${s} *`]).join(",")}{visibility:${on ? "visible" : "hidden"}!important}`;
  const page = (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: size.radius }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: face.w, height: face.h, zoom: k }}>{face.node}</div>
    </div>
  );
  return (
    <>
      <Plane3D {...rest} {...pose} {...size} style={{ background: face.bg ?? DARK, ...style }}>
        <style>{loose.map((p) => only(heavy(0), p, false)).join("")}</style>
        <div className={own(0)} style={{ position: "absolute", inset: 0 }}>{page}</div>
      </Plane3D>
      {loose.map((p, i) => {
        const [x, y, z] = [p.x ?? 0, p.y ?? 0, p.z ?? 0];
        const s = pose.scale ?? 1;
        // Its reflection comes with it, so nothing changes on the floor when it is in its place.
        const near = clamp01(1 - (Math.abs(x) + Math.abs(y) + Math.abs(z)) / 240);
        const off = [0, 4, 8].map((r) => (m[r] * x + m[r + 1] * y + m[r + 2] * z) / s);
        return (
          <Plane3D key={p.show} {...pose} x={(pose.x ?? 0) + off[0]} y={(pose.y ?? 0) + off[1]} z={(pose.z ?? 0) + off[2]} rx={(pose.rx ?? 0) + (p.rx ?? 0)} ry={(pose.ry ?? 0) + (p.ry ?? 0)} {...size} opacity={(p.opacity ?? 1) * (rest.opacity ?? 1)} mirror={(rest.mirror ?? 0) * near} over={(rest.over ?? 0) + 2 + i} fast>
            <style>{`${heavy(i + 1)} *{visibility:hidden!important}${only(heavy(i + 1), p, true)}${p.hide ? only(heavy(i + 1), { show: p.hide }, false) : ""}`}</style>
            <div className={own(i + 1)} style={{ position: "absolute", inset: 0 }}>{page}</div>
          </Plane3D>
        );
      })}
    </>
  );
};
