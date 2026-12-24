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

export const ServerLine: React.FC<{ player: string; product: string }> = ({
  player,
  product,
}) => (
  <p>
    <span className="text-[#ffaa00]">[Server]</span>{" "}
    <span className="text-[#55ff55]">
      {`${player} just bought `}
      <span style={{ whiteSpace: "nowrap" }}>{product}</span>
    </span>
  </p>
);

export type Command = { text: string; shown: number; done: number };

export const ConsoleBox: React.FC<{
  w: number;
  scale: number;
  rows: Command[];
}> = ({ w, scale, rows }) => (
  <Viewport width={w} scale={scale} style={BACKING}>
    <div
      className="rounded-xl bg-black/60 p-3.5 font-mono text-[11px] leading-relaxed ring-1 ring-white/[0.07]"
      style={{ paddingLeft: 9, paddingRight: 9 }}
    >
      <p
        className="mb-1.5 font-sans text-[11px] font-semibold text-white/40"
        style={{ color: "rgba(255,255,255,0.6)" }}
      >
        Server console
      </p>
      {rows.map((row) => (
        <p
          key={row.text}
          className="flex items-start gap-2 text-emerald-300"
          style={{ whiteSpace: "nowrap" }}
        >
          <span
            className="text-white/30"
            style={{ opacity: row.shown ? 1 : 0 }}
          >
            &gt;
          </span>
          <span className="min-w-0">
            {row.text.slice(0, row.shown)}
            <span style={{ opacity: 0 }}>{row.text.slice(row.shown)}</span>
          </span>
          <svg
            viewBox="0 0 24 24"
            style={{
              width: "1.15em",
              height: "1.15em",
              marginLeft: "auto",
              marginTop: "0.24em",
              flexShrink: 0,
              opacity: row.done,
            }}
          >
            <path
              d="M4 12.5 L9.5 18 L20 6.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </p>
      ))}
    </div>
  </Viewport>
);
