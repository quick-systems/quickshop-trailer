import { useVideoConfig } from "remotion";

// 9:16 keeps everything that matters inside the area no app covers with its own buttons and captions.
export type Layout = { W: number; H: number; tall: boolean; left: number; right: number; top: number; bottom: number; w: number; h: number; cx: number; cy: number };

export const useLayout = (): Layout => {
  const { width: W, height: H } = useVideoConfig();
  const tall = H > W;
  const [left, right, top, bottom] = tall ? [70, W - 140, 250, H - 420] : [110, W - 110, 84, H - 84];
  return { W, H, tall, left, right, top, bottom, w: right - left, h: bottom - top, cx: (left + right) / 2, cy: (top + bottom) / 2 };
};

export const pick = <T,>(L: Layout, wide: T, tall: T): T => (L.tall ? tall : wide);
