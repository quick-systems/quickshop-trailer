import { createContext, useContext } from "react";

const Width = createContext(1280);
export const useViewportWidth = () => useContext(Width);

type ViewportProps = {
  width: number;
  // Leave the height out to let the content decide it.
  height?: number;
  scale?: number;
  scroll?: number;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
};

// A browser window of its own inside the frame: site components lay out for `width`, whatever the video size is.
// Fixed layers pin to this window and `scroll` moves the page under them.
export const Viewport: React.FC<ViewportProps> = ({ width, height, scale = 1, scroll = 0, children, className = "", style }) => (
  <Width.Provider value={width}>
    <div
      className={`vp ${className}`}
      style={{
        width,
        height,
        position: "relative",
        overflow: height === undefined ? "visible" : "hidden",
        transform: `scale(${scale})`,
        transformOrigin: "0 0",
        ["--vp-vw" as string]: `${width / 100}px`,
        ["--vp-vh" as string]: `${(height ?? 800) / 100}px`,
        ...style,
      }}
    >
      <div style={{ position: "relative", top: -scroll }}>{children}</div>
    </div>
  </Width.Provider>
);

type PlaceProps = {
  x: number;
  y: number;
  scale: number;
  // Which point of the content sits at x, y: 0 is left or top, 0.5 the middle, 1 right or bottom.
  ax?: number;
  ay?: number;
  opacity?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
};

export const Place: React.FC<PlaceProps> = ({ x, y, scale, ax = 0.5, ay = 0.5, opacity = 1, children, style }) =>
  opacity <= 0.001 ? null : (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: "max-content",
        transformOrigin: "0 0",
        transform: `scale(${scale}) translate(${-ax * 100}%, ${-ay * 100}%)`,
        opacity,
        ...style,
      }}
    >
      {children}
    </div>
  );
