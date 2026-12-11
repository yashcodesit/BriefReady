import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Question, Priority } from "../types";
import {
  priorities,
  sortQuestions,
  questionsText,
} from "../lib/generateQuestions";
import { CopyButton } from "./CopyButton";
export interface Message {
  questions: Question[];
  greeting: string;
  closing: string;
}
export function QuestionList({
  message,
  change,
  reset,
  activeQuestion,
}: {
  message: Message;
  change: (m: Message) => void;
  reset: () => void;
  activeQuestion?: string;
}) {
  const [all, setAll] = useState(false);
  const { questions, greeting, closing } = message;
  useEffect(() => {
    if (!activeQuestion) return;
    if (questions.findIndex((q) => q.id === activeQuestion) >= 8) {
      setAll(true);
    }
  }, [activeQuestion, questions]);
  function update(q: Question[]) {
    change({ ...message, questions: sortQuestions(q) });
  }
  function patch(id: string, delta: Partial<Question>) {
    update(questions.map((q) => (q.id === id ? { ...q, ...delta } : q)));
  }
  return (
    <>
      <label>
        Greeting
        <input
          value={greeting}
          onChange={(e) => change({ ...message, greeting: e.target.value })}
        />
      </label>
      {questions.length === 0 ? (
        <p className="empty-note">No clarification questions needed right now.</p>
      ) : (
        (all ? questions : questions.slice(0, 8)).map((q, n) => (
          <div
            className={"question" + (activeQuestion === q.id ? " selected" : "")}
            id={"question-card-" + q.id}
            key={q.id}
          >
            <div className="row">
              <label htmlFor={"question-" + q.id}>Question {n + 1}</label>
              <div className="actions">
                <select
                  className={"priority " + q.priority}
                  aria-label={"Priority for question " + (n + 1)}
                  value={q.priority}
                  onChange={(e) =>
                    patch(q.id, { priority: e.target.value as Priority })
                  }
                >
                  {priorities.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className="icon-danger"
                  aria-label={"Delete question " + (n + 1)}
                  onClick={() => update(questions.filter((v) => v.id !== q.id))}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            <textarea
              id={"question-" + q.id}
              aria-label={"Question " + (n + 1)}
              rows={2}
              placeholder="Write a clarification question…"
              value={q.text}
              onChange={(e) => patch(q.id, { text: e.target.value })}
            />
          </div>
        ))
      )}
      <div className="actions">
        {questions.length > 8 && (
          <button type="button" onClick={() => setAll(!all)}>
            {all ? "Show fewer questions" : "Show all questions"} (
            {questions.length})
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setAll(true);
            update([
              ...questions,
              {
                id: "custom-" + Math.random(),
                text: "",
                priority: "Medium",
                relatedItemId: "",
              },
            ]);
          }}
        >
          <Plus size={15} />
          Add question
        </button>
      </div>
      <label>
        Closing
        <input
          value={closing}
          onChange={(e) => change({ ...message, closing: e.target.value })}
        />
      </label>
      <div className="actions">
        <CopyButton
          label="Copy questions"
          text={questionsText(questions, greeting, closing)}
        />
        <button type="button" onClick={reset}>
          Reset edits
        </button>
      </div>
    </>
  );
}
