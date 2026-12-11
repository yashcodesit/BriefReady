import { examples } from "../lib/examples";
import { ChevronDown } from "lucide-react";
export function ExampleLoader({ load }: { load: (s: string) => void }) {
  return (
    <label className="loader">
      <select
        aria-label="Load example"
        value=""
        onChange={(e) => load(examples[Number(e.target.value)][1])}
      >
        <option value="" disabled>
          Load example
        </option>
        {examples.map(([name], i) => (
          <option key={name} value={i}>
            {name}
          </option>
        ))}
      </select>
      <ChevronDown size={14} />
    </label>
  );
}
