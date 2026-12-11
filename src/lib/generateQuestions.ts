import type { Analysis, Priority, Question } from "../types";
import { categories } from "./categories";
import { questionTemplates } from "./questionTemplates";
export const defaultGreeting =
  "Hi! Thanks for sharing your project request. Could you clarify these details?";
export const defaultClosing =
  "Thank you! Your answers will help me finalise the brief.";
export const priorities: Priority[] = ["High", "Medium", "Low"];
export function sortQuestions(q: Question[]) {
  return [...q].sort(
    (a, b) => priorities.indexOf(a.priority) - priorities.indexOf(b.priority),
  );
}
export function generateQuestions({ items }: Analysis): Question[] {
  return sortQuestions(
    items
      .filter((i) => i.status !== "Confirmed")
      .map((i) => ({
        id: "q-" + i.id,
        relatedItemId: i.id,
        priority: categories[i.category][1],
        text:
          (i.quote
            ? 'You mentioned "' +
              i.quote +
              '"' +
              (i.extra ? ' and "' + i.extra.quote + '"' : "") +
              ". "
            : "") + (i.question ?? questionTemplates[i.category]),
      })),
  );
}
export function questionsText(
  q: Question[],
  greeting: string,
  closing: string,
) {
  return [
    greeting,
    q.map((v, n) => n + 1 + ". " + v.text).join("\n"),
    closing,
  ].join("\n\n");
}
