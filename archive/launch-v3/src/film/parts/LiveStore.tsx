import { useMemo, type RefObject } from "react";
import { Storefront, type StoreProps } from "../core/store";
import { Viewport } from "../core/viewport";
import { useMarks, type Box } from "../kit/marks";
import { onPlane, Plane3D, type PlaneProps } from "../kit/plane";
import { useTrack } from "../kit/blur";
import type { Pose } from "../kit/camera";
import { Film } from "../state";
import { STORE } from "./demo";
import { EMERALD } from "./emerald";

export type PageSize = { w: number; h: number };
type Props = Omit<PlaneProps, "w" | "h" | "children"> & {
  page: PageSize;
  inner?: RefObject<HTMLDivElement | null>;
  scroll?: number;
  state?: Record<string, unknown>;
  css?: string;
  store?: Partial<StoreProps>;
  name: string;
};
const HIDE: NonNullable<StoreProps["hide"]> = [];
const NONE = {};
const BASE = `.live-store .qs-store.qs-store.qs-store>.qs-layer .qs-fab{display:none!important}`;

// The storefront itself as a surface of the camera's world. It lays out for `page` and scrolls under its own window.
export const LiveStore: React.FC<Props> = ({ page, inner, scroll = 0, state = NONE, css = "", store, name, radius = 24, crisp = 3, ...pose }) => {
  const tracked = useTrack();
  const view = useMemo(() => <Storefront theme="aurora" name={STORE} logo={EMERALD} hide={HIDE} {...store} />, [store]);
  return (
    <>
      <style>{BASE + css}</style>
      <div {...tracked(`${name}-scroll`, 540, -scroll * (pose.scale ?? 1), 1)} />
      <Plane3D {...pose} track={name} card shadow w={page.w} h={page.h} crisp={crisp} radius={radius}>
        <Viewport width={page.w} height={page.h} scroll={scroll} style={{ borderRadius: radius }}>
          <div ref={inner} className={`live-store live-${name}`}>
            <Film state={state}>{view}</Film>
          </div>
        </Viewport>
      </Plane3D>
    </>
  );
};

const card = (r: HTMLElement, i: number) => r.querySelectorAll(".qs-card")[i];
// Where the parts of the store that the films point at sit on its page.
export const useStoreMarks = (on = true) =>
  useMarks(on, {
    net: (r) => r.querySelector(".qs-net"),
    copy: (r) => r.querySelector(".qs-ip-tag"),
    search: (r) => r.querySelector(".qs-search"),
    sort: (r) => r.querySelector(".qs-sort-select"),
    tabs: (r) => r.querySelector(".qs-tabs"),
    tab1: (r) => r.querySelectorAll(".qs-tab")[1],
    tab2: (r) => r.querySelectorAll(".qs-tab")[2],
    card0: (r) => card(r, 0),
    card1: (r) => card(r, 1),
    card3: (r) => card(r, 3),
    art1: (r) => card(r, 1)?.querySelector(".qs-card-media img"),
    buy1: (r) => card(r, 1)?.querySelector(".qs-buy"),
    top: (r) => r.querySelector(".qs-top"),
  });

// The point of the world a part of the page is at; u and v run over the part, 0 to 1.
export const spotOn = (pose: Pose, page: PageSize, b: Box, scroll: number, u = 0.5, v = 0.5) => onPlane(pose, page.w, page.h, b.x + b.w * u, b.y + b.h * v - scroll);
