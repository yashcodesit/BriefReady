import { useRef, useState } from "react";
import { ScanText } from "lucide-react";
import { ExampleLoader } from "./ExampleLoader";
export function RequestInput({
  value,
  change,
  review,
}: {
  value: string;
  change: (s: string) => void;
  review: () => void;
}) {
  const [error, setError] = useState(false),
    ref = useRef<HTMLTextAreaElement>(null);
  function update(s: string) {
    change(s);
    setError(false);
  }
  return (
    <form
      className="card intake"
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) review();
        else {
          setError(true);
          ref.current?.focus();
        }
      }}
    >
      <div className="row wrap">
        <label className="field-title" htmlFor="request">
          Paste the client's project request
        </label>
        <ExampleLoader load={update} />
      </div>
      <textarea
        ref={ref}
        id="request"
        maxLength={10000}
        aria-invalid={error}
        aria-describedby="input-help count"
        value={value}
        onChange={(e) => update(e.target.value)}
        placeholder="Paste a client email, chat message, or project enquiry here…"
        rows={7}
      />
      <div className="row quiet">
        <span id="input-help" role="status">
          {error ? "Paste a project request to get started" : ""}
        </span>
        <span id="count">{value.length.toLocaleString()} / 10,000</span>
      </div>
      <div className="actions">
        <button className="primary" type="submit">
          <ScanText size={18} />
          Review request
        </button>
        <button
          className="plain"
          type="button"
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
