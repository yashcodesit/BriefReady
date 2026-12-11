import type { BriefItem } from "../types";
// Splitting at all endpoints keeps overlapping findings independently reachable.
export function highlight(text: string, items: BriefItem[]) {
  const events = new Map<number, { add: string[]; remove: string[] }>();
  function event(pos: number) {
    if (!events.has(pos)) events.set(pos, { add: [], remove: [] });
    return events.get(pos)!;
  }
  event(0);
  event(text.length);
  for (const i of items)
    for (const e of [i, i.extra]) {
      if (e?.quoteStart === undefined || e.quoteEnd === undefined) continue;
      event(e.quoteStart).add.push(i.id);
      event(e.quoteEnd).remove.push(i.id);
    }
  const offsets = [...events.keys()].sort((a, b) => a - b),
    active = new Set<string>();
  return offsets.slice(0, -1).map((start, index) => {
    const changes = events.get(start)!;
    changes.remove.forEach((id) => active.delete(id));
    changes.add.forEach((id) => active.add(id));
    return {
      start,
      text: text.slice(start, offsets[index + 1]),
      ids: [...active],
    };
  });
}
