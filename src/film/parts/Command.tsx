import CommandEditor from "@/components/dash/CommandEditor";
import { Film } from "../state";

// The command field of the product form, with a command being written into it.
export const COMMAND_PANEL = { w: 330, h: 236 };
const CSS = `
.film-command{background:#0b0b0e;height:100%;box-sizing:border-box;padding:18px}
.film-command [class*="overflow-wrap:anywhere"]{font-size:17px;line-height:28px}
.film-command :is(.text-xs,[class*="text-[11px]"]){font-size:14px}
.film-command label,.film-command .text-sm{font-size:17px}
`;
const EXAMPLES = { player: "Steve", product: "VIP rank", price: "4.99", currency: "USD", shop: "Blockhaven", order_id: "ord_7f3a" };
export const CommandPanel: React.FC<{ text: string }> = ({ text }) => (
  <div className="film-command">
    <style>{CSS}</style>
    <Film state={{ "CommandEditor.focusedKey": "cmd-a" }}>
      <CommandEditor rows={[{ key: "cmd-a", text }]} onChange={() => undefined} examples={EXAMPLES} error={null} describedBy={undefined} />
    </Film>
  </div>
);
