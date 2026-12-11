export type Status = "Confirmed" | "Unclear" | "Missing";
export type Priority = "High" | "Medium" | "Low";
export type Category =
  | "project"
  | "goal"
  | "audience"
  | "pages"
  | "features"
  | "content"
  | "design"
  | "deadline"
  | "budget"
  | "tech"
  | "roles"
  | "done"
  | "approval"
  | "after";
export interface Evidence {
  quote: string;
  quoteStart: number;
  quoteEnd: number;
}
export interface BriefItem extends Partial<Evidence> {
  id: string;
  category: Category;
  status: Status;
  label: string;
  reason?: string;
  value?: string;
  extra?: Evidence;
  term?: string;
  question?: string;
  checklist?: boolean;
}
export interface Analysis {
  original: string;
  items: BriefItem[];
}
export interface Question {
  id: string;
  text: string;
  priority: Priority;
  relatedItemId: string;
}
export interface Check {
  id: string;
  text: string;
  done: boolean;
  open: boolean;
  category?: Category;
  priority?: Priority;
  status?: "Missing" | "Unclear";
  label?: string;
  reason?: string;
  quote?: string;
  unclear?: { quote: string; reason?: string }[];
  relatedItemId?: string;
  answer?: string;
  userAdded?: boolean;
}
