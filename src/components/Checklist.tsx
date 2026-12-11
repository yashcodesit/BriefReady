import { Plus, Trash2 } from "lucide-react";
import type { Check } from "../types";
import { checklistText } from "../lib/generateChecklist";
import { CopyButton } from "./CopyButton";
export function Checklist({
  rows,
  change,
  reset,
}: {
  rows: Check[];
  change: (v: Check[]) => void;
  reset: () => void;
}) {
  function patch(id: string, delta: Partial<Check>) {
    change(rows.map((r) => (r.id === id ? { ...r, ...delta } : r)));
  }
  return (
    <>
      {[false, true].map((open) => (
        <section key={String(open)}>
          <h3>
            {open
              ? "Open items (needs client answer)"
              : "Requested deliverables"}
          </h3>
          {rows
            .filter((r) => r.open === open)
            .map((r) => (
              <div className="checkrow" key={r.id}>
                <input
                  type="checkbox"
                  aria-label={"Complete " + (r.text || "item")}
                  checked={r.done}
                  onChange={(e) => patch(r.id, { done: e.target.checked })}
                />
                <input
                  className={r.done ? "checked" : ""}
                  aria-label="Checklist item"
                  placeholder={
                    open ? "Describe open item…" : "Describe deliverable…"
                  }
                  value={r.text}
                  onChange={(e) => patch(r.id, { text: e.target.value })}
                />
                <button
                  type="button"
                  className="icon-danger"
                  aria-label={"Delete " + (r.text || "item")}
                  onClick={() => change(rows.filter((v) => v.id !== r.id))}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          <button
            type="button"
            className="plain"
            onClick={() =>
              change([
                ...rows,
                { id: "row-" + Math.random(), open, done: false, text: "" },
              ])
            }
          >
            <Plus size={16} />
            Add {open ? "open item" : "deliverable"}
          </button>
        </section>
      ))}
      <div className="actions">
        <CopyButton text={checklistText(rows)} label="Copy checklist" />
        <button type="button" onClick={reset}>
          Reset edits
        </button>
      </div>
    </>
  );
}
