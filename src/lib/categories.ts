import type { Category, Priority } from "../types";
export const categories: Record<Category, [string, Priority, string]> = {
  project: ["Project type", "High", "Sets the scope of the engagement."],
  goal: ["Goal / purpose", "Medium", "Guides project decisions."],
  audience: [
    "Target audience",
    "Medium",
    "Guides language and accessibility choices.",
  ],
  pages: ["Pages / screens", "High", "Determines the scope of layouts."],
  features: ["Features", "High", "Affects effort and price."],
  content: [
    "Content (text, images, branding) and who provides it",
    "Medium",
    "Assets affect the production schedule.",
  ],
  design: ["Design direction", "Low", "References align visual expectations."],
  deadline: ["Deadline / timeline", "High", "Sets the delivery schedule."],
  budget: ["Budget", "High", "Defines the spending limit."],
  tech: ["Technical constraints", "Medium", "Platforms affect implementation."],
  roles: ["Responsibilities", "Medium", "Ownership prevents gaps in delivery."],
  done: ["Definition of done", "High", "Defines acceptance of the work."],
  approval: ["Approval and revisions", "Medium", "Sets the review process."],
  after: ["Post-launch", "Low", "Clarifies support after delivery."],
};
export const keys = Object.keys(categories) as Category[];
