import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { copyText } from "../lib/clipboard";
export function CopyButton({
  text,
  label = "Copy",
}: {
  text: string;
  label?: string;
}) {
  const [message, set] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(timer.current), []);

  const copied = message === "Copied!";
  return (
    <span className="copy">
      <button
        type="button"
        onClick={async () => {
          clearTimeout(timer.current);
          set(
            (await copyText(text))
              ? "Copied!"
              : "Copy failed. Select and copy the text manually.",
          );
          timer.current = setTimeout(() => set(""), 2500);
        }}
      >
        {copied ? <Check size={15} /> : <Copy size={15} />}
        {label}
      </button>
      <span role="status">{message}</span>
    </span>
  );
}
