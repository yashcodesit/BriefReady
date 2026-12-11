import { BookOpenCheck, RotateCcw } from "lucide-react";
import { CopyButton } from "../CopyButton";
export function TopBar({ copy, start }: { copy?: string; start: () => void }) {
  return (
    <header>
      <div className="nav">
        <div className="brand">
          <span className="logo">
            <BookOpenCheck size={22} />
          </span>
          BriefReady
        </div>
        <span className="tag">Client brief workspace</span>
        {copy !== undefined && (
          <div className="actions">
            <CopyButton label="Copy everything" text={copy} />
            <button type="button" onClick={start}>
              <RotateCcw size={15} />
              Start over
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
