import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  ChevronDown,
  LockKeyhole,
  Quote,
  Pencil,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { analyze } from "./lib/analyze";
import {
  checkReviewAvailability,
  fetchEnhancedFindings,
  withSuggestions,
} from "./lib/aiReview";
import { generateBrief } from "./lib/generateBrief";
import { generateChecklist, checklistText } from "./lib/generateChecklist";
import {
  defaultClosing,
  defaultGreeting,
  generateQuestions,
  questionsText,
} from "./lib/generateQuestions";
import { examples } from "./lib/examples";
import { TopBar } from "./components/Layout/TopBar";
import { RequestInput } from "./components/RequestInput";
import { OriginalText } from "./components/OriginalText";
import { ReviewPanel, type Filter } from "./components/ReviewPanel";
import { StatusBadge, statuses } from "./components/StatusBadge";
import { VagueTerms } from "./components/VagueTerms";
import { BriefEditor } from "./components/BriefEditor";
import { Checklist } from "./components/Checklist";
import { QuestionList } from "./components/QuestionList";
import type { Analysis, Category } from "./types";

function draft(a: Analysis) {
  return {
    brief: generateBrief(a),
    rows: generateChecklist(a),
    message: {
      questions: generateQuestions(a),
      greeting: defaultGreeting,
      closing: defaultClosing,
    },
  };
}
function Panel({
  title,
  children,
  id,
}: {
  title: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <details className="card panel" open id={id}>
      <summary>
        {title}
        <ChevronDown size={18} />
      </summary>
      <div className="inside">{children}</div>
    </details>
  );
}
function Preview() {
  const sample = useMemo(() => analyze(examples[0][1]), []);
  return (
    <aside className="sample">
      <div className="sample-head">
        <Quote size={21} />
        Example review
      </div>
      <blockquote>“Build a modern website quickly.”</blockquote>
      {statuses.map((status) => (
        <div className="sample-line" key={status}>
          <StatusBadge status={status} />
          <span>
            {status === "Missing"
              ? "Budget"
              : sample.items
                  .filter((i) => i.status === status)
                  .map((i) => i.value ?? i.quote)
                  .join(", ")}
          </span>
        </div>
      ))}
    </aside>
  );
}
export default function App() {
  const [text, setText] = useState(""),
    [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [editing, setEditing] = useState(false),
    [busy, setBusy] = useState(false),
    [current, setCurrent] = useState<ReturnType<typeof draft> | null>(null);
  const [filter, setFilter] = useState<Filter>("All"),
    [active, setActive] = useState(""),
    [activeQuestion, setActiveQuestion] = useState("");
  const [pending, setPending] = useState<"review" | "start" | null>(null);
  const modal = useRef<HTMLDialogElement>(null),
    timer = useRef<ReturnType<typeof setTimeout>>(),
    questionTimer = useRef<ReturnType<typeof setTimeout>>(),
    reviewAbort = useRef<AbortController | null>(null),
    activeRequest = useRef(0),
    enhancedAvailable = useRef<boolean | null>(null),
    availabilityCheck = useRef<Promise<boolean> | null>(null);
  const initial = useMemo(
    () => (analysis ? draft(analysis) : null),
    [analysis],
  );
  const dirty = JSON.stringify(initial) !== JSON.stringify(current);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const result = analysis && current && !editing;

  useEffect(() => {
    const check = checkReviewAvailability().then((available) => {
      enhancedAvailable.current = available;
      return available;
    });
    availabilityCheck.current = check;
    return () => {
      reviewAbort.current?.abort();
    };
  }, []);

  function applyAnalysis(next: Analysis) {
    setAnalysis(next);
    setCurrent(draft(next));
    setEditing(false);
    setActive("");
    setActiveQuestion("");
    setFilter("All");
    window.scrollTo(0, 0);
  }

  function askClient(relatedItemId?: string, category?: Category) {
    if (!current || !analysis) return;
    const match =
      (relatedItemId &&
        current.message.questions.find(
          (q) => q.relatedItemId === relatedItemId,
        )) ||
      (category &&
        current.message.questions.find((q) => {
          const item = analysis.items.find((i) => i.id === q.relatedItemId);
          return item?.category === category;
        }));
    const panel = document.getElementById(
      "questions-panel",
    ) as HTMLDetailsElement | null;
    if (panel) panel.open = true;
    if (!match) return;
    setActiveQuestion(match.id);
    clearTimeout(questionTimer.current);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const node = document.getElementById("question-card-" + match.id);
        node?.scrollIntoView({ block: "center", behavior: "smooth" });
        node?.querySelector("textarea")?.focus({ preventScroll: true });
      });
    });
    questionTimer.current = setTimeout(() => setActiveQuestion(""), 2200);
  }

  async function perform(action: "review" | "start") {
    activeRequest.current += 1;
    const reqId = activeRequest.current;
    reviewAbort.current?.abort();
    setBusy(false);

    if (action === "start") {
      setAnalysis(null);
      setCurrent(null);
      setText("");
      setEditing(false);
      setActive("");
      setFilter("All");
      window.scrollTo(0, 0);
      return;
    }

    const local = analyze(text);
    if (enhancedAvailable.current === false) {
      applyAnalysis(local);
      return;
    }

    const controller = new AbortController();
    reviewAbort.current = controller;

    if (enhancedAvailable.current === true) {
      setBusy(true);
      try {
        const findings = await fetchEnhancedFindings(text, controller.signal);
        if (activeRequest.current !== reqId || controller.signal.aborted) return;
        applyAnalysis(withSuggestions(local, findings));
      } catch {
        if (activeRequest.current !== reqId || controller.signal.aborted) return;
        applyAnalysis(local);
      } finally {
        if (activeRequest.current === reqId) setBusy(false);
      }
      return;
    }

    // Availability probe still in flight: show instant results and refine seamlessly if enabled.
    applyAnalysis(local);
    try {
      const available = await (availabilityCheck.current ?? Promise.resolve(false));
      if (!available || activeRequest.current !== reqId || controller.signal.aborted) return;
      const findings = await fetchEnhancedFindings(text, controller.signal);
      if (
        activeRequest.current !== reqId ||
        controller.signal.aborted ||
        dirtyRef.current
      )
        return;
      const merged = withSuggestions(local, findings);
      setAnalysis(merged);
      setCurrent(draft(merged));
    } catch {
      // Silently keep local analysis when enhanced review is unavailable.
    }
  }
  function request(action: "review" | "start") {
    if (!dirty) {
      perform(action);
      return;
    }
    setPending(action);
    modal.current?.showModal();
  }
  function select(id: string, source: boolean) {
    if (!source) setFilter("All");
    const panel = document.getElementById(
      source ? "original" : "review",
    ) as HTMLDetailsElement | null;
    if (panel) panel.open = true;
    setActive(id);
    clearTimeout(timer.current);
    requestAnimationFrame(() => {
      const node = source
        ? document.querySelector<HTMLElement>('mark[data-ids~="' + id + '"]')
        : document.getElementById(id);
      node?.scrollIntoView({ block: "center", behavior: "smooth" });
      (source ? node?.querySelector("button") : node)?.focus({
        preventScroll: true,
      });
    });
    timer.current = setTimeout(() => setActive(""), 2200);
  }
  const copy = current
    ? [
        current.brief,
        checklistText(current.rows),
        questionsText(
          current.message.questions,
          current.message.greeting,
          current.message.closing,
        ),
      ].join("\n\n———\n\n")
    : undefined;
  return (
    <>
      <TopBar copy={result ? copy : undefined} start={() => request("start")} />
      <main>
        {!result ? (
          <>
            <div className="intro">
              <div className="kicker">
                <FileText size={16} />
                Request review
              </div>
              <h1>
                {editing ? "Edit your request" : "From client request"}
                {!editing && (
                  <>
                    <br />
                    to <em>project brief.</em>
                  </>
                )}
              </h1>
              <p>
                Turn a client message into an editable brief, a deliverables
                checklist, and the questions worth asking.
              </p>
            </div>
            <div className="entry-grid">
              <RequestInput
                value={text}
                change={setText}
                review={() => request("review")}
                busy={busy}
              />
              <Preview />
            </div>
            <div className="privacy">
              <LockKeyhole size={15} />
              Drafts stay in this browser session and are never stored.
            </div>
            {editing && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setText(analysis!.original);
                  setEditing(false);
                }}
              >
                Back to review
              </button>
            )}
          </>
        ) : (
          <>
            <div className="kicker">
              <FileText size={16} />
              Request review
            </div>
            <h1>
              Your project <em>brief.</em>
            </h1>
            <div className="strip">
              {statuses.map((s) => (
                <span key={s}>
                  <b>{analysis.items.filter((i) => i.status === s).length}</b>
                  <StatusBadge status={s} />
                </span>
              ))}
              <strong>
                {analysis.items.filter((i) => i.status === "Confirmed").length /
                  analysis.items.length >=
                0.6
                  ? "Mostly clear"
                  : "Needs clarification"}
              </strong>
            </div>
            <p className="verified">
              <ShieldCheck size={16} />
              Every quote shown is verified against your original text.
            </p>
            <div className="review-grid">
              <div>
                <Panel title="Original request" id="original">
                  <OriginalText
                    analysis={analysis}
                    active={active}
                    select={(id) => select(id, false)}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setText(analysis.original);
                      setEditing(true);
                      window.scrollTo(0, 0);
                    }}
                  >
                    <Pencil size={14} />
                    Edit request
                  </button>
                </Panel>
                <Panel title="Vague terms">
                  <VagueTerms
                    analysis={analysis}
                    select={(id) => select(id, true)}
                  />
                </Panel>
              </div>
              <Panel title="Review findings" id="review">
                <ReviewPanel
                  items={analysis.items}
                  active={active}
                  select={(id) => select(id, true)}
                  filter={filter}
                  setFilter={setFilter}
                />
              </Panel>
            </div>
            <h2>Working documents</h2>
            <Panel title="Editable brief">
              <BriefEditor
                value={current.brief}
                change={(brief) => setCurrent({ ...current, brief })}
                reset={() => setCurrent({ ...current, brief: initial!.brief })}
              />
            </Panel>
            <Panel title="Deliverables checklist">
              <Checklist
                rows={current.rows}
                change={(rows) => setCurrent({ ...current, rows })}
                reset={() => setCurrent({ ...current, rows: initial!.rows })}
                questions={current.message.questions}
                analysisItems={analysis.items}
                onAskClient={askClient}
              />
            </Panel>
            <Panel title="Prioritised client questions" id="questions-panel">
              <QuestionList
                message={current.message}
                change={(message) => setCurrent({ ...current, message })}
                reset={() =>
                  setCurrent({ ...current, message: initial!.message })
                }
                activeQuestion={activeQuestion}
              />
            </Panel>
          </>
        )}
      </main>
      <footer>
        BriefReady drafts a brief from what the client wrote. It never fills in
        missing details for you.
      </footer>
      <dialog
        ref={modal}
        aria-labelledby="warn"
        onClose={() => setPending(null)}
      >
        <h2 id="warn">Discard manual edits?</h2>
        <p>
          {pending === "start"
            ? "Starting over clears your current draft."
            : "Reviewing this request replaces your edited brief, checklist and questions."}
        </p>
        <div className="actions">
          <button type="button" autoFocus onClick={() => modal.current?.close()}>
            Keep edits
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => {
              modal.current?.close();
              if (pending) perform(pending);
            }}
          >
            Discard edits
          </button>
        </div>
      </dialog>
    </>
  );
}
