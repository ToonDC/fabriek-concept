// Display choices for the prototype. An omitted model follows the agent's preference.
export type Assignment = { agent: string; model?: string };
export type FloorStep = "spec" | "plan" | "impl" | "test" | "reviews" | "validate" | "integrate";
export type FloorAgents = Record<FloorStep, Assignment[]>;

export const initialFloor: FloorAgents = {
  spec: [{ agent: "scribe" }],
  plan: [{ agent: "scribe" }],
  impl: [{ agent: "forge" }],
  test: [{ agent: "probe" }],
  reviews: [{ agent: "lens" }, { agent: "sentinel" }, { agent: "pixel" }],
  validate: [{ agent: "verity" }],
  integrate: [{ agent: "splice" }],
};

export const modelChoices = [
  "GPT-5",
  "GPT-5 mini",
  "Claude Sonnet 4",
  "Claude Opus 4",
  "Gemini 2.5 Pro",
];
export const initialModels: Record<string, string> = {
  scribe: "Claude Sonnet 4",
  forge: "GPT-5",
  probe: "GPT-5 mini",
  lens: "GPT-5",
  sentinel: "Claude Opus 4",
  pixel: "Gemini 2.5 Pro",
  verity: "Claude Sonnet 4",
  splice: "GPT-5 mini",
  tessel: "GPT-5 mini",
};
