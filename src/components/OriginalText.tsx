import { useMemo } from "react";
import { highlight } from "../lib/highlight";
import type { Analysis } from "../types";
export function OriginalText({
  analysis,
  active,
  select,
}: {
  analysis: Analysis;
  active: string;
  select: (id: string) => void;
}) {
  const parts = useMemo(
    () => highlight(analysis.original, analysis.items),
    [analysis],
  );
  return (
    <blockquote className="source">
      {parts.map((p) => {
        if (!p.ids.length) return <span key={p.start}>{p.text}</span>;
        const activate = () =>
          select(p.ids[(p.ids.indexOf(active) + 1) % p.ids.length]);
        const tip =
          p.ids.length > 1
            ? "Inspect finding (click again to cycle overlapping findings)"
            : "Inspect finding";
        return (
          <mark
            key={p.start}
            data-ids={p.ids.join(" ")}
            className={p.ids.includes(active) ? "selected" : ""}
          >
            {p.text.trim() ? (
              <button type="button" title={tip} onClick={activate}>
                {p.text}
              </button>
            ) : (
              p.text
            )}
          </mark>
        );
      })}
    </blockquote>
  );
}
