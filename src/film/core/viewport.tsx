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
