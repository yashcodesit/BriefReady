import { useRef, useState } from "react";
import { Loader2, ScanText } from "lucide-react";
import { ExampleLoader } from "./ExampleLoader";
export function RequestInput({
  value,
  change,
  review,
  busy = false,
}: {
  value: string;
  change: (s: string) => void;
  review: () => void;
  busy?: boolean;
}) {
  const [error, setError] = useState(false),
    ref = useRef<HTMLTextAreaElement>(null);
  function update(s: string) {
    change(s);
    setError(false);
  }
  function submit() {
    if (busy) return;
    if (value.trim()) review();
    else {
      setError(true);
      ref.current?.focus();
    }
  }
  return (
    <form
      className="card intake"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="row wrap">
        <label className="field-title" htmlFor="request">
          Paste the client's project request
        </label>
        <ExampleLoader load={update} disabled={busy} />
      </div>
      <textarea
        ref={ref}
        id="request"
        maxLength={10000}
        disabled={busy}
        aria-invalid={error}
        aria-describedby="input-help count"
        value={value}
        onChange={(e) => update(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
            e.preventDefault();
            submit();
          }
        }}
        placeholder="Paste a client email, chat message, or project enquiry here…"
        rows={7}
      />
      <div className="row quiet">
        <span id="input-help" role="status">
          {error ? "Paste a project request to get started" : ""}
        </span>
        <span id="count" className={value.length >= 9000 ? "near-limit" : ""}>
          {value.length.toLocaleString()} / 10,000
        </span>
      </div>
      <div className="actions">
        <button className="primary" type="submit" disabled={busy}>
          {busy ? (
            <>
              <Loader2 size={18} className="spin" />
              Reviewing…
            </>
          ) : (
            <>
              <ScanText size={18} />
              Review request
            </>
          )}
        </button>
        <button
          className="plain"
          type="button"
          disabled={busy || !value}
          onClick={() => {
            update("");
            ref.current?.focus();
          }}
        >
          Clear
        </button>
      </div>
    </form>
  );
}
