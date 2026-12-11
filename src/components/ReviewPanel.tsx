import { categories } from "../lib/categories";
import { statuses, StatusBadge } from "./StatusBadge";
import type { BriefItem, Status } from "../types";
export type Filter = Status | "All";
export function ReviewPanel({
  items,
  active,
  select,
  filter,
  setFilter,
}: {
  items: BriefItem[];
  active: string;
  select: (id: string) => void;
  filter: Filter;
  setFilter: (v: Filter) => void;
}) {
  return (
    <>
      <div className="filters" role="group" aria-label="Filter findings">
        {(["All", ...statuses] as const).map((s) => (
          <button
            type="button"
            aria-pressed={s === filter}
            key={s}
            onClick={() => setFilter(s)}
          >
            {s}
          </button>
        ))}
      </div>
      {statuses
        .filter((s) => filter === "All" || filter === s)
        .map((s) => {
          const group = items.filter((i) => i.status === s);
          return (
            <section key={s}>
              <div className="group">
                <StatusBadge status={s} />
                <span>{group.length}</span>
              </div>
              {group.length === 0 ? (
                <p className="empty-note">No {s.toLowerCase()} items.</p>
              ) : (
                group.map((i) => (
                  <article
                    id={i.id}
                    key={i.id}
                    tabIndex={-1}
                    className={"finding " + (active === i.id ? "selected" : "")}
                  >
                    <strong>{categories[i.category][0]}</strong>
                    {i.quote ? (
                      <button
                        type="button"
                        className="quote"
                        onClick={() => select(i.id)}
                      >
                        “{i.quote}”{i.extra && " / “" + i.extra.quote + "”"}
                      </button>
                    ) : (
                      <span>To be confirmed</span>
                    )}
                    {i.reason && <small>{i.reason}</small>}
                  </article>
                ))
              )}
            </section>
          );
        })}
    </>
  );
}
