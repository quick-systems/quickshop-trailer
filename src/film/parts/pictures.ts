import { useLayoutEffect, type RefObject } from "react";
import { useDelayRender } from "remotion";

// The site loads its pictures lazily; in a film they have to be there from the first frame a page is in.
export const usePictures = (root: RefObject<HTMLElement | null>) => {
  const { delayRender, continueRender } = useDelayRender();
  useLayoutEffect(() => {
    const late = Array.from(root.current?.querySelectorAll("img") ?? []).filter((image) => !image.complete);
    if (!late.length) return;
    const handle = delayRender("Pictures of a page");
    const done = () => continueRender(handle);
    late.forEach((image) => (image.loading = "eager"));
    Promise.all(late.map((image) => image.decode().catch(() => undefined))).then(done);
    return done;
  });
};
