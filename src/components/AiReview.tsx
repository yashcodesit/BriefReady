import { useEffect, useRef, useState } from "react";
import { categories } from "../lib/categories";
import { verifiedSuggestions } from "../lib/aiReview";
import type { BriefItem } from "../types";

interface Props { text: string; change: (items: BriefItem[]) => void }
export function AiReview({text, change}: Props) {
  const [open, setOpen] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [items, setItems] = useState<BriefItem[]>([]);
  const [choices,setChoices] = useState<Record<string,string>>({});
  const active = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setMessage("Checking AI availability…");
    fetch("/api/review", {signal:controller.signal}).then(r => r.json()).then(data => {
      if (controller.signal.aborted) return;
      setEnabled(data.enabled === true);
      setMessage(data.enabled === true ? "" : "AI review is awaiting server configuration. Local review is available.");
    }).catch(() => {if (!controller.signal.aborted) setMessage("AI review is unavailable here. Local review is available.");});
    return () => controller.abort();
  }, [open]);

  useEffect(() => {
    setItems([]); setChoices({}); setBusy(false);
    return () => active.current?.abort();
  }, [text]);

  async function review() {
    if (!enabled || !text.trim() || !code.trim() || busy) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true); setMessage(""); setItems([]); setChoices({}); change([]);
    try {
      const response = await fetch("/api/review", {method:"POST", signal:controller.signal,
        headers: {"Content-Type":"application/json", Authorization:"Bearer " + code.trim()}, body:JSON.stringify({text})});
      if (!response.ok) throw new Error(response.status === 401 ? "Check your AI review access code." : "AI review failed. Local review is available.");
      const data = await response.json();
      if (controller.signal.aborted) return;
      const findings = verifiedSuggestions(text, data.findings);
      setItems(findings);
      setMessage(findings.length ? "Check each quote in context. Choose which findings to include before selecting Review request." : "No verified AI suggestions were found.");
    } catch (error) {
      if (!controller.signal.aborted) setMessage(error instanceof Error ? error.message : "AI review failed.");
    } finally {if (!controller.signal.aborted) setBusy(false);}
  }

  function choose(id:string, decision:string) {
    const next = {...choices, [id]:decision};
    setChoices(next);
    change(items.filter(i => next[i.id] === "Confirmed" || next[i.id] === "Unclear").map(i =>
      next[i.id] === "Confirmed" ? {...i, status:"Confirmed", value:i.quote, reason:"Confirmed by you after reviewing AI-suggested evidence.",
        checklist:["project","features","pages"].includes(i.category)} : i));
  }

  return <section className="card panel">
    <button aria-expanded={open} onClick={() => setOpen(!open)}>Optional AI review</button>
    {open && <div className="inside">
      <p>Sending for AI review shares the pasted request with OpenAI through BriefReady. You choose which verified quotes enter your draft.</p>
      {enabled && <><label>AI review access code<input type="password" autoComplete="off" value={code} onChange={e=>setCode(e.target.value)}/></label>
      <button disabled={busy || !text.trim() || !code.trim()} onClick={review}>{busy ? "Reviewing…" : "Send request to OpenAI"}</button></>}
      <p role="status">{message}</p>
      {items.map(i=><div className="finding" key={i.id}><strong>{categories[i.category][0]}</strong>
        <blockquote>{text.slice(Math.max(0,i.quoteStart! - 90),i.quoteStart)}<mark>{i.quote}</mark>{text.slice(i.quoteEnd,i.quoteEnd! + 90)}</blockquote><label>Include in draft <select value={choices[i.id] || "Skip"} onChange={e => choose(i.id,e.target.value)}>
          <option>Skip</option><option>Unclear</option><option value="Confirmed">I confirm this requirement</option>
        </select></label></div>)}
    </div>}
  </section>;
}
