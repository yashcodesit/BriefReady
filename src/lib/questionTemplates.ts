import type { Category } from "../types";
export const questionTemplates: Record<Category, string> = {
  project: "What should we deliver?",
  goal: "What outcome should this project achieve?",
  audience: "Who will use the finished work?",
  pages: "Which pages or screens should we include, and how many?",
  features: "Which features must be included?",
  content: "Who will supply the copy, images and brand assets?",
  design: "Which design references or brand guidelines should we follow?",
  deadline: "What is the exact delivery date?",
  budget: "What budget and currency should we plan around?",
  tech: "Which platforms, devices or integrations are required?",
  roles: "Who owns each part of the work?",
  done: "What must be true before you accept the finished work?",
  approval: "Who approves the work, and how many revision rounds are included?",
  after: "What handover or support will you need after launch?",
};
