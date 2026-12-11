import { CopyButton } from "./CopyButton";
export function BriefEditor({
  value,
  change,
  reset,
}: {
  value: string;
  change: (s: string) => void;
  reset: () => void;
}) {
  return (
    <>
      <textarea
        aria-label="Editable brief"
        className="draft"
        value={value}
        onChange={(e) => change(e.target.value)}
        rows={20}
      />
      <div className="actions">
        <CopyButton text={value} label="Copy brief" />
        <button type="button" onClick={reset}>
          Reset edits
        </button>
      </div>
    </>
  );
}
