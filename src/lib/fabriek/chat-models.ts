import { modelChoices } from "./floor-agents";

export type ChatOptions = { model: string; effort: string };
export const modelGroups = [
  { name: "OpenAI", models: modelChoices.filter((m) => m.startsWith("GPT")) },
  { name: "Anthropic", models: modelChoices.filter((m) => m.startsWith("Claude")) },
  { name: "Google", models: modelChoices.filter((m) => m.startsWith("Gemini")) },
];
export const defaultOptions: ChatOptions = { model: "GPT-5", effort: "Medium" };
export const providerFor = (model: string) =>
  model.startsWith("Claude") ? "Claude Code" : model.startsWith("Gemini") ? "Gemini" : "Codex";
