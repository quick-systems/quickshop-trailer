import { Viewport } from "../core/viewport";

// The site shows these blocks on a dark panel; here that panel is only a backing under the block itself.
const BACKING: React.CSSProperties = {
  background: "rgba(34,32,46,0.94)",
  borderRadius: 12,
};

// The chat and console blocks of the homepage simulation (step 2 in components/home/Shop.js), same classes, one block at a time.
// They live inside the component's own JSX, so they cannot be imported.

type Box = { w: number; scale: number; children: React.ReactNode };

export const ChatBox: React.FC<Box & { h?: number }> = ({
  w,
  h,
  scale,
  children,
}) => (
  <Viewport width={w} scale={scale} style={BACKING}>
    <div
      className="qs-mc-chat rounded-xl p-3.5 font-mono text-[12px] leading-relaxed"
      style={{
        height: h,
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
      }}
    >
      {children}
    </div>
  </Viewport>
);
