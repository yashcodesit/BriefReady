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
      {terms.map((i) => (
        <li key={i.id}>
          <button className="quote" onClick={() => select(i.id)}>
            “{i.quote}”
          </button>
          <span>{i.reason}</span>
          <small>
            …
            {analysis.original.slice(
              Math.max(0, i.quoteStart! - 26),
              i.quoteEnd! + 26,
            )}
            …
          </small>
        </li>
      ))}
    </ul>
  ) : (
    <p>No dictionary terms found.</p>
  );
}
