import { useLayoutEffect, useRef, useState } from "react";
import { continueRender, delayRender } from "remotion";

export type Box = { x: number; y: number; w: number; h: number };
const NONE: Box = { x: 0, y: 0, w: 0, h: 0 };

// Where parts of a live component sit, in its own layout pixels, once it is on. Read from the layout, so the camera has no part in it.
// They are read once: when the component changes its layout later, `on` has to change with it, as a count.
export const useMarks = <K extends string>(on: boolean | number, find: Record<K, (root: HTMLElement) => Element | null | undefined>) => {
  const ref = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<Record<K, Box> | null>(null);
  const [query] = useState(() => find);
  useLayoutEffect(() => {
    if (!on) return undefined;
    const handle = delayRender("Marks");
    let live = true;
    const read = () => {
      const root = ref.current;
      if (!root) return;
      const box = (el: Element | null | undefined): Box => {
        if (!(el instanceof HTMLElement)) return NONE;
        let x = 0;
        let y = 0;
        for (let e: HTMLElement | null = el; e && e !== root; e = e.offsetParent as HTMLElement | null) {
          x += e.offsetLeft;
          y += e.offsetTop;
          if (!root.contains(e.offsetParent)) break;
        }
        return { x, y, w: el.offsetWidth, h: el.offsetHeight };
      };
      setMarks(Object.fromEntries((Object.keys(query) as K[]).map((k) => [k, box(query[k](root))])) as Record<K, Box>);
    };
    const pictures = [...(ref.current?.querySelectorAll("img") ?? [])].map((img) => img.decode().catch(() => undefined));
    read();
    Promise.all([document.fonts.ready, ...pictures]).then(() => {
      if (live) read();
      requestAnimationFrame(() => continueRender(handle));
    });
    return () => {
      live = false;
      continueRender(handle);
    };
  }, [on, query]);
  const none = Object.fromEntries((Object.keys(find) as K[]).map((k) => [k, NONE])) as Record<K, Box>;
  return { ref, marks: marks ?? none };
};
