import type { Analysis } from "../types";
export function VagueTerms({
  analysis,
  select,
}: {
  analysis: Analysis;
  select: (id: string) => void;
}) {
  const terms = analysis.items.filter((i) => i.term && i.quote);
  return terms.length ? (
    <ul className="terms">
      {terms.map((i) => {
        const beforeStart = Math.max(0, i.quoteStart! - 26);
        const afterEnd = Math.min(analysis.original.length, i.quoteEnd! + 26);
        return (
          <li key={i.id}>
            <button
              type="button"
              className="quote"
              onClick={() => select(i.id)}
            >
              “{i.quote}”
            </button>
            <span>{i.reason}</span>
            <small>
              {beforeStart > 0 ? "…" : ""}
              {analysis.original.slice(beforeStart, afterEnd)}
              {afterEnd < analysis.original.length ? "…" : ""}
            </small>
          </li>
        );
      })}
    </ul>
  ) : (
    <p className="empty-note">No vague terms detected.</p>
  );
}
