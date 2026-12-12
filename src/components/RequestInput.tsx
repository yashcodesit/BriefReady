import { useRef, useState } from "react";
import { Loader2, ScanText } from "lucide-react";
import { ExampleLoader } from "./ExampleLoader";
export function RequestInput({
  value,
  change,
  review,
  onlineAvailable,
  busy = false,
}: {
  value: string;
  change: (s: string) => void;
  review: (online: boolean) => void;
  onlineAvailable: boolean;
  busy?: boolean;
}) {
  const [error, setError] = useState(false),
    ref = useRef<HTMLTextAreaElement>(null);
  function update(s: string) {
    change(s);
    setError(false);
  }
  function submit(online = onlineAvailable) {
    if (busy) return;
    if (value.trim()) review(online);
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
      <p className="quiet" id="review-processing">{onlineAvailable ? "Review request sends this text to Groq for analysis. You can also review on this device." : "Review runs on this device."}</p>
      <div className="actions">
        <button className="primary" aria-describedby="review-processing" type="submit" disabled={busy}>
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
        {onlineAvailable && <button type="button" disabled={busy} onClick={() => submit(false)}>Review on device</button>}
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
