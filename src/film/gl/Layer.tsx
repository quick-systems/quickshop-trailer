import { useLayoutEffect, useRef, useState } from "react";
import { useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import { useMoment } from "../kit/blur";
import { develop, type Shot } from "./engine";
import { loaded, ready } from "./pictures";

// A scene drawn by the graphics card, over the whole frame. `there` and `load` are for one that is made of other pictures than the island.
export const GlLayer: React.FC<{ shot: () => Shot; z?: number; opacity?: number; aim?: (shot: Shot) => void; there?: () => boolean; load?: () => Promise<void> }> = ({ shot, z = 1, opacity = 1, aim, there = ready, load = loaded }) => {
  const t = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { count, slot, probe } = useMoment();
  const ref = useRef<HTMLCanvasElement>(null);
  const [on, setOn] = useState(there());
  const { delayRender, continueRender } = useDelayRender();
  // Held before the first paint and let go in the commit that draws, so no frame is taken while the canvas is still empty.
  useLayoutEffect(() => {
    if (on) return;
    const handle = delayRender("Textures of the 3D world");
    let gone = false;
    load().then(() => gone || setOn(true));
    return () => {
      gone = true;
      continueRender(handle);
    };
    // What a scene is made of does not change while it is on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, delayRender, continueRender]);
  useLayoutEffect(() => {
    const to = ref.current?.getContext("2d");
    if (!on || !to || probe) return;
    const it = shot();
    aim?.(it);
    // One moment of many covers its own part of the shutter; a frame made of a single one covers all of it.
    const picture = develop(it, { W, H, t: count > 1 ? Math.max(0, t - slot / 2) : t, span: slot, least: count ? Math.max(3, Math.ceil(72 / count)) : 20, most: count ? Math.max(6, Math.ceil(220 / count)) : 40 });
    to.clearRect(0, 0, W, H);
    to.drawImage(picture, 0, 0);
  });
  return <canvas ref={ref} width={W} height={H} data-loose="" style={{ position: "absolute", inset: 0, width: W, height: H, zIndex: z, opacity }} />;
};
