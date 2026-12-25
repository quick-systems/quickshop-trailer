import { Img } from "remotion";
import { asset } from "../core/asset";
import { Plane3D } from "./plane";

// The rank as an object: its picture from the store. It is on the frame only while it is on its way.
const ART = asset("/demo/items/mvp-rank.png");
export const Rank3D: React.FC<{ x: number; y: number; z?: number; size: number; rx?: number; spin?: number; opacity?: number; over?: number }> = ({ x, y, z = 0, size, rx = 0, spin = 0, opacity = 1, over = 60 }) => (
  <Plane3D x={x} y={y} z={z} rx={rx} ry={spin} w={size * 2} h={size * 1.25} opacity={opacity} over={over} track="rank" fast>
    <Img src={ART} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", imageRendering: "pixelated" }} />
  </Plane3D>
);
