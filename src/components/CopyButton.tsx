import { useState } from "react";
import { Copy } from "lucide-react";
import { copyText } from "../lib/clipboard";
export function CopyButton({
  text,
  label = "Copy",
}: {
  text: string;
  label?: string;
}) {
  const [message, set] = useState("");
  return (
    <span className="copy">
      <button
        onClick={async () => {
          set(
            (await copyText(text))
              ? "Copied!"
              : "Copy failed. Select and copy the text manually.",
          );
          setTimeout(() => set(""), 2500);
        }}
      >
        <Copy size={15} />
        {label}
      </button>
      <span role="status">{message}</span>
    </span>
  );
}
