import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  CircleCheck,
  CircleHelp,
  MessageSquare,
  Plus,
  RotateCcw,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import type { BriefItem, Category, Check, Priority, Question } from "../types";
import { checklistText } from "../lib/generateChecklist";
import { priorities } from "../lib/generateQuestions";
import { CopyButton } from "./CopyButton";

interface Props {
  rows: Check[];
  change: (v: Check[]) => void;
  reset: () => void;
  questions?: Question[];
  analysisItems?: BriefItem[];
  onAskClient?: (relatedItemId?: string, category?: Category) => void;
}

export function Checklist({
  rows,
  change,
  reset,
  questions = [],
  analysisItems = [],
  onAskClient,
}: Props) {
  const [expanded, setExpanded] = useState<Record<Priority, boolean>>({
    High: true,
    Medium: true,
    Low: false,
  });
  const [deleted, setDeleted] = useState<{ row: Check; index: number } | null>(
    null,
  );
  const undoTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(undoTimer.current), []);

  function patch(id: string, delta: Partial<Check>) {
    change(rows.map((r) => (r.id === id ? { ...r, ...delta } : r)));
  }

  function remove(row: Check) {
    const index = rows.findIndex((v) => v.id === row.id);
    if (index < 0) return;
    clearTimeout(undoTimer.current);
    setDeleted({ row, index });
    change(rows.filter((v) => v.id !== row.id));
    undoTimer.current = setTimeout(() => setDeleted(null), 6000);
  }

  function undo() {
    if (!deleted) return;
    clearTimeout(undoTimer.current);
    const next = [...rows];
    next.splice(Math.min(deleted.index, next.length), 0, deleted.row);
    change(next);
    setDeleted(null);
  }

  function hasMatchingQuestion(row: Check): boolean {
    if (!onAskClient || !questions.length) return false;
    if (
      row.relatedItemId &&
      questions.some((q) => q.relatedItemId === row.relatedItemId)
    ) {
      return true;
    }
    if (!row.category) return false;
    return questions.some((q) => {
      const item = analysisItems.find((i) => i.id === q.relatedItemId);
      return item?.category === row.category;
    });
  }

  const deliverables = rows.filter((r) => !r.open);
  const openItems = rows.filter((r) => r.open);
  const doneDeliverables = deliverables.filter((r) => r.done).length;
  const remainingOpen = openItems.filter((r) => !r.done).length;

  return (
    <>
      <div className="checklist-progress" aria-live="polite">
        <span>
          {doneDeliverables} deliverables done · {remainingOpen} open items
        </span>
      </div>

      <section>
        <h3>Requested deliverables</h3>
        {deliverables.length === 0 ? (
          <p className="empty-note">No confirmed deliverables yet.</p>
        ) : (
          deliverables.map((r) => (
            <div className="checkrow deliverable-row" key={r.id}>
              <input
                type="checkbox"
                aria-label={"Complete " + (r.text || "item")}
                checked={r.done}
                onChange={(e) => patch(r.id, { done: e.target.checked })}
              />
              <div className="check-body">
                <div className="check-main">
                  <input
                    className={r.done ? "checked" : ""}
                    aria-label="Checklist item"
                    placeholder="Describe deliverable…"
                    value={r.text}
                    onChange={(e) => patch(r.id, { text: e.target.value })}
                  />
                  {r.userAdded && <span className="user-tag">Added by you</span>}
                </div>
                {r.quote && (
                  <small className="check-quote">“{r.quote}”</small>
                )}
                {r.unclear?.map((u) => (
                  <div className="check-unclear" key={u.quote}>
                    <span className="badge Unclear">
                      <TriangleAlert size={13} />
                      Unclear
                    </span>
                    <span>
                      “{u.quote}”{u.reason ? ` — ${u.reason}` : ""}
                    </span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="icon-danger check-delete"
                aria-label={"Delete " + (r.text || "item")}
                onClick={() => remove(r)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))
        )}
        <button
          type="button"
          className="plain"
          onClick={() =>
            change([
              ...rows,
              {
                id: "row-" + Math.random(),
                open: false,
                done: false,
                text: "",
                userAdded: true,
              },
            ])
          }
        >
          <Plus size={16} />
          Add deliverable
        </button>
      </section>

      <section>
        <h3>Open items (needs client answer)</h3>
        {priorities.map((p) => {
          const group = openItems.filter(
            (r) => (r.priority ?? "Medium") === p,
          );
          if (group.length === 0 && p === "Low") return null;
          const isOpen = expanded[p];
          return (
            <div className="priority-group" key={p}>
              <button
                type="button"
                className="priority-toggle"
                aria-expanded={isOpen}
                onClick={() => setExpanded({ ...expanded, [p]: !isOpen })}
              >
                <span className={"badge " + p}>{p} priority</span>
                <span className="group-count">{group.length}</span>
                <ChevronDown
                  size={16}
                  className={isOpen ? "chevron open" : "chevron"}
                />
              </button>
              {isOpen && (
                <div className="priority-items">
                  {group.length === 0 ? (
                    <p className="empty-note">
                      No {p.toLowerCase()} priority open items.
                    </p>
                  ) : (
                    group.map((r) => {
                      const itemName = r.label || r.text || "open item";
                      const isUnclear = r.status === "Unclear";
                      return (
                        <div className="checkrow open-row" key={r.id}>
                          <input
                            type="checkbox"
                            aria-label={"Client answered " + itemName}
                            checked={r.done}
                            onChange={(e) =>
                              patch(r.id, { done: e.target.checked })
                            }
                          />
                          <div className="check-body">
                            <div className="check-open-head">
                              {r.userAdded ? (
                                <>
                                  <input
                                    className={r.done ? "checked" : ""}
                                    aria-label="Checklist item"
                                    placeholder="Describe open item…"
                                    value={r.text}
                                    onChange={(e) =>
                                      patch(r.id, {
                                        text: e.target.value,
                                        label: e.target.value,
                                      })
                                    }
                                  />
                                  <span className="user-tag">Added by you</span>
                                </>
                              ) : (
                                <strong
                                  className={
                                    "check-label" + (r.done ? " checked" : "")
                                  }
                                >
                                  {r.label || r.text}
                                </strong>
                              )}
                              {r.done ? (
                                <span className="badge Confirmed">
                                  <CircleCheck size={13} />
                                  Confirmed
                                </span>
                              ) : isUnclear ? (
                                <span className="badge Unclear">
                                  <TriangleAlert size={13} />
                                  Unclear
                                </span>
                              ) : (
                                <span className="badge Missing">
                                  <CircleHelp size={13} />
                                  Missing
                                </span>
                              )}
                            </div>

                            {!r.done ? (
                              <div className="check-open-meta">
                                {r.reason && (
                                  <small className="check-reason">
                                    {r.reason}
                                  </small>
                                )}
                                {hasMatchingQuestion(r) && (
                                  <button
                                    type="button"
                                    className="ask-link"
                                    onClick={() =>
                                      onAskClient?.(
                                        r.relatedItemId,
                                        r.category,
                                      )
                                    }
                                  >
                                    <MessageSquare size={13} />
                                    Ask client
                                  </button>
                                )}
                              </div>
                            ) : (
                              <div className="client-answer-box">
                                <div className="client-confirmed">
                                  Confirmed by client:{" "}
                                  <span>
                                    {r.answer?.trim() || "Enter answer below"}
                                  </span>
                                </div>
                                <input
                                  type="text"
                                  className="client-answer-input"
                                  aria-label="What did the client say?"
                                  placeholder="What did the client say?"
                                  value={r.answer ?? ""}
                                  onChange={(e) =>
                                    patch(r.id, { answer: e.target.value })
                                  }
                                />
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            className="icon-danger check-delete"
                            aria-label={"Delete " + itemName}
                            onClick={() => remove(r)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
        <button
          type="button"
          className="plain"
          onClick={() => {
            setExpanded({ ...expanded, Medium: true });
            change([
              ...rows,
              {
                id: "row-" + Math.random(),
                open: true,
                done: false,
                text: "",
                label: "",
                priority: "Medium",
                status: "Missing",
                reason: "Added manually.",
                userAdded: true,
              },
            ]);
          }}
        >
          <Plus size={16} />
          Add open item
        </button>
      </section>

      {deleted && (
        <div className="undo-toast" role="status" aria-live="polite">
          <span>
            Removed “{deleted.row.label || deleted.row.text || "item"}”
          </span>
          <button type="button" onClick={undo}>
            <RotateCcw size={14} />
            Undo
          </button>
          <button
            type="button"
            className="plain"
            aria-label="Dismiss notification"
            onClick={() => {
              clearTimeout(undoTimer.current);
              setDeleted(null);
            }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="actions">
        <CopyButton text={checklistText(rows)} label="Copy checklist" />
        <button
          type="button"
          onClick={() => {
            clearTimeout(undoTimer.current);
            setDeleted(null);
            reset();
          }}
        >
          Reset edits
        </button>
      </div>
    </>
  );
}
