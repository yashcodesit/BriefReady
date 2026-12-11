import { CircleCheck, TriangleAlert, CircleHelp } from "lucide-react";
import type { Status } from "../types";
export const statuses: Status[] = ["Confirmed", "Unclear", "Missing"];
export function StatusBadge({ status }: { status: Status }) {
  const Icon = {
    Confirmed: CircleCheck,
    Unclear: TriangleAlert,
    Missing: CircleHelp,
  }[status];
  return (
    <span className={"badge " + status}>
      <Icon size={14} />
      {status}
    </span>
  );
}
