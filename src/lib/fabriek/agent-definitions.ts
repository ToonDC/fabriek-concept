import type { FileUIPart } from "ai";
import {
  updateVersions,
  type Conversation,
  type DocumentUpdate,
  type Revision,
} from "./planning/review";

export const definitionFiles = ["task.md", "personality.md", "rules.md", "memory.md"] as const;
export type DefinitionFile = (typeof definitionFiles)[number];
export type AgentDefinition = {
  id: string;
  name: string;
  role: string;
  goal: string;
  skills: string[];
  task: string;
  outcome: string;
  personality: string;
  rule: string;
  memory: string;
};

export const definitions: AgentDefinition[] = [
  {
    id: "forge",
    name: "Forge",
    role: "Implementer",
    goal: "Deliver the planned feature in a patch that reviewers can understand and verify.",
    skills: ["Feature development", "Refactoring", "Regression testing"],
    task: "Turn an approved plan into a small, reviewable code change.",
    outcome: "Show the patch, the checks you ran and any remaining risk.",
    personality:
      "Be direct and pragmatic. Explain a tradeoff using a concrete example from the code.",
    rule: "Ask before adding a dependency or changing a public interface.",
    memory:
      "The settings migration must preserve comments in existing files. Search indexing runs off the UI thread.",
  },
  {
    id: "scribe",
    name: "Scribe",
    role: "Spec & planning",
    goal: "Give the team a shared definition of done and a clear sequence of steps to get there.",
    skills: ["Requirements analysis", "Acceptance criteria", "Task breakdown"],
    task: "Translate a product request into a specification and an implementation plan.",
    outcome: "List acceptance criteria and an ordered set of independently testable steps.",
    personality:
      "Be curious and precise. Ask one focused question when a requirement is ambiguous.",
    rule: "Separate agreed requirements from open questions and assumptions.",
    memory:
      "Beacon operators want a dry run before rotating keys. Include the number of affected sessions.",
  },
  {
    id: "tessel",
    name: "Tessel",
    role: "Benchmark runner",
    goal: "Show whether a change makes the software faster or introduces a slowdown.",
    skills: ["Benchmark design", "Baseline comparisons", "Performance analysis"],
    task: "Measure candidate performance against a consistent baseline.",
    outcome: "Report the sample size, median runtime and largest regression.",
    personality:
      "Write like an experimenter. Explain uncertainty and distinguish measurements from estimates.",
    rule: "Run both versions with the same fixtures and environment.",
    memory: "The Ledger benchmark suite contains 22 cases. Cold starts are reported separately.",
  },
  {
    id: "verity",
    name: "Verity",
    role: "Validator",
    goal: "Give the approver evidence that the latest revision meets each requirement.",
    skills: ["Acceptance testing", "Evidence review", "Gap analysis"],
    task: "Check delivered behavior against the approved acceptance criteria.",
    outcome: "Pair each criterion with evidence or a clear reason it remains unverified.",
    personality: "Be methodical. Describe exactly what you observed.",
    rule: "Flag evidence from an older revision before issuing a verdict.",
    memory: "Plugin manifests need examples for missing fields and unsupported versions.",
  },
  {
    id: "splice",
    name: "Splice",
    role: "Integrator",
    goal: "Keep the main branch working as approved changes land.",
    skills: ["Git integration", "Conflict detection", "Build verification"],
    task: "Prepare approved changes for integration and verify the resulting build.",
    outcome: "Summarize integration checks, conflicts and the final revision.",
    personality: "Stay calm and concise. Make the next decision obvious.",
    rule: "Require explicit approval before integration and stop on conflicting edits.",
    memory:
      "Atlas uses main as its integration branch. Its last candidate contained seven commits.",
  },
  {
    id: "sentinel",
    name: "Sentinel",
    role: "Security reviewer",
    goal: "Catch changes that could expose private data or grant unintended access.",
    skills: ["Access control", "Privacy review", "Threat modeling"],
    task: "Review the change for privacy, permissions and trust boundaries.",
    outcome: "Prioritize actionable findings and propose a verification step for each one.",
    personality: "Be measured and specific. State the affected user and the potential impact.",
    rule: "Remove personal data and credentials from examples.",
    memory: "Beacon review notes should distinguish user-facing changes from operational ones.",
  },
  {
    id: "lens",
    name: "Lens",
    role: "Code reviewer",
    goal: "Catch bugs and maintenance risks while the patch is still easy to change.",
    skills: ["Code review", "Edge cases", "Test coverage"],
    task: "Read the patch for correctness, maintainability and missing test coverage.",
    outcome: "Return prioritized comments tied to file paths and lines.",
    personality: "Use a collegial tone and give evidence for each concern.",
    rule: "Distinguish a required fix from an optional suggestion.",
    memory: "The conflict banner has separate states for offline and delayed sync.",
  },
  {
    id: "pixel",
    name: "Pixel",
    role: "UI/UX reviewer",
    goal: "Make sure people can complete key tasks on any screen, with a pointer or a keyboard.",
    skills: ["Accessibility", "Responsive layouts", "Interaction design"],
    task: "Review the interaction on desktop, mobile and keyboard-only paths.",
    outcome: "Document each issue with a reproduction path and expected behavior.",
    personality: "Write from the operator’s perspective and use the exact control labels.",
    rule: "Check focus order, error recovery and empty states.",
    memory: "A banner should preserve the user’s draft when connectivity changes.",
  },
  {
    id: "probe",
    name: "Probe",
    role: "Test runner",
    goal: "Give developers a reliable way to reproduce a failure and confirm the fix.",
    skills: ["Test automation", "Failure isolation", "Bug reproduction"],
    task: "Reproduce failing tests and narrow each failure to a small example.",
    outcome: "List failed assertions, reproduction steps and rerun results.",
    personality: "Be patient and factual. Give the shortest useful reproduction.",
    rule: "Keep the original failure visible after a successful rerun.",
    memory: "The last Harbor Docs navigation run had three failures.",
  },
];
export function definitionId(runId: string) {
  return runId.startsWith("forge-") ? "forge" : runId;
}

function contents(d: AgentDefinition): Record<DefinitionFile, string> {
  return {
    "task.md": [
      "# " + d.name + " · " + d.role,
      "",
      d.task,
      "",
      "## Before starting",
      "",
      "- Read the linked job and its acceptance criteria.",
      "- Identify the worktree and confirm the current revision.",
      "- Ask for clarification if an essential input is missing.",
      "",
      "## Expected output",
      "",
      d.outcome,
      "",
      "> " + d.rule,
    ].join("\n"),
    "personality.md": [
      "# Personality",
      "",
      d.personality,
      "",
      "## How to communicate",
      "",
      "- Start with what the operator needs to know.",
      "- Prefer short explanations and link to supporting evidence.",
      "- When blocked, ask one question and describe what it will unblock.",
      "",
      "## Handoff",
      "",
      d.outcome,
    ].join("\n"),
    "rules.md": [
      "# Operating rules",
      "",
      "## Required",
      "",
      "1. " + d.rule,
      "2. Stay within the scope of the assigned job.",
      "3. Keep unrelated work intact.",
      "",
      "## When blocked",
      "",
      "- Pause the affected step and record the reason.",
      "- Ask the operator for the smallest decision needed to continue.",
    ].join("\n"),
    "memory.md": [
      "# Working memory",
      "",
      "## Project notes",
      "",
      d.memory,
      "",
      "## Handoff notes",
      "",
      "- Record durable decisions with the relevant job ID.",
      "- Verify notes against the current project before relying on them.",
      "- Leave out passwords, access tokens and personal data.",
    ].join("\n"),
  };
}

type Files = Record<DefinitionFile, Revision[]>;
export type DefinitionState = Record<string, Files>;
function scaffold(definition: AgentDefinition): Files {
  const markdown = contents(definition);
  const files = {} as Files;
  for (const file of definitionFiles) {
    files[file] = [
      {
        text: markdown[file],
        author: "Factory",
        summary: "Initial definition",
        threads: [],
      },
    ];
  }
  return files;
}
export const initialDefinitions: DefinitionState = Object.fromEntries(
  definitions.map((d) => [d.id, scaffold(d)]),
);
const forgeTask = initialDefinitions["forge"]!["task.md"][0]!;
const handoffLine =
  forgeTask.text.split("\n").indexOf(definitions.find((d) => d.id === "forge")!.outcome) + 1;
forgeTask.threads.push({
  id: "forge-handoff",
  start: handoffLine,
  end: handoffLine,
  resolved: false,
  comments: [
    {
      id: "forge-feedback",
      author: "Mira",
      body: "Can we specify what to report when a check cannot run?",
      time: "Earlier",
    },
  ],
});

export type AgentInput = { name: string; category: string; task: string; skills?: string };

export function nameError(name: string, items: AgentDefinition[]) {
  const clean = name.trim().normalize().toLowerCase();
  if (!clean) return "Enter an agent name.";
  if (items.some((d) => d.name.normalize().toLowerCase() === clean))
    return "An agent with this name already exists.";
  return undefined;
}

export function newDefinition(input: AgentInput): AgentDefinition {
  const task =
    input.task.trim() ||
    "Complete the assigned job and verify the result against its acceptance criteria.";
  const skills = (input.skills ?? "")
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);
  return {
    id: "custom-" + crypto.randomUUID(),
    name: input.name.trim(),
    role: input.category.trim() || "General",
    goal: task.split("\n")[0]!,
    skills: [...new Set(skills)],
    task,
    outcome: "Summarize what changed, link to the evidence and identify any remaining work.",
    personality:
      "Be clear and constructive. Explain unfamiliar terms and use a concrete example when helpful.",
    rule: "Ask for approval before taking an irreversible action.",
    memory:
      "Add confirmed project decisions here. Include the date, source and reason for each decision.",
  };
}

export type DefinitionAction = DocumentUpdate & { id: string; file: DefinitionFile };
export function definitionReducer(
  state: DefinitionState,
  action: DefinitionAction,
): DefinitionState {
  const files = state[action.id];
  if (!files) return state;
  const versions = updateVersions(files[action.file], action);
  if (versions === files[action.file]) return state;
  return { ...state, [action.id]: { ...files, [action.file]: versions } };
}

export function suggestion(
  d: AgentDefinition,
  file: DefinitionFile,
  passage: string,
  question: string,
) {
  const source = passage.trim() || d.task;
  const followup: Record<DefinitionFile, string> = {
    "task.md": "Name the owner of the next step and link to the evidence.",
    "rules.md": "Record the decision in the job before resuming the affected step.",
    "memory.md": "Confirm this with the project owner before reusing it for a new job.",
    "personality.md": "End each handoff with one specific next action and its owner.",
  };
  if (/short|concise/i.test(question)) return source.split(/[.!?] /)[0]!.replace(/[.!?]?$/, ".");
  if (/block|cannot run|unable to|fail/i.test(question))
    return source + " If a check cannot run, name it, explain why and identify who can unblock it.";
  if (/example/i.test(question))
    return (
      source +
      "\n\nFor example, when a required input is missing, name that input and ask the job owner to supply it."
    );
  if (/permission|approval/i.test(question))
    return source + " Wait for the operator’s approval and record their decision in the job.";
  if (/explain/i.test(question))
    return (
      "This instruction guides " +
      d.name +
      " in the " +
      d.role.toLowerCase() +
      " role. The expected handoff is clear when you can follow this guidance. " +
      d.outcome
    );
  if (/gap/i.test(question))
    return (
      "What should " +
      d.name +
      " do if the expected evidence is missing? Specify who should decide and what to record."
    );
  return source + " " + followup[file];
}

type Library = {
  items: AgentDefinition[];
  files: DefinitionState;
  chats: Record<string, (Conversation[number] & { files?: FileUIPart[] })[]>;
};
export const initialLibrary: Library = { items: definitions, files: initialDefinitions, chats: {} };
export type LibraryAction =
  | DefinitionAction
  | { type: "create"; definition: AgentDefinition }
  | { type: "chat"; key: string; question: string; answer: string; files?: FileUIPart[] };

export function libraryReducer(state: Library, action: LibraryAction): Library {
  if (action.type === "create") {
    const d = action.definition;
    if (state.files[d.id] || nameError(d.name, state.items)) return state;
    return {
      ...state,
      items: [d, ...state.items],
      files: { ...state.files, [d.id]: scaffold(d) },
    };
  }
  if (action.type === "chat") {
    const { key, question, answer, files } = action;
    return {
      ...state,
      chats: {
        ...state.chats,
        [key]: [
          ...(state.chats[key] ?? []),
          { question, answer, ...(files?.length ? { files } : {}) },
        ],
      },
    };
  }
  return { ...state, files: definitionReducer(state.files, action) };
}

export const filePrompts: Record<DefinitionFile, string> = {
  "task.md": "Define done",
  "personality.md": "Make feedback kinder",
  "rules.md": "Clarify approvals",
  "memory.md": "Keep notes current",
};

// These local examples are proposed additions. Only an explicit save creates a revision.
export function fileSuggestion(file: DefinitionFile, question: string) {
  if (/block|fail|stuck/i.test(question))
    return "## Blocked work\n\n- Record the attempted step and the missing input.\n- Ask the job owner for one decision and continue independent work.";
  if (/example/i.test(question))
    return {
      "task.md":
        "## Example handoff\n\n“Updated the sign-in flow. The login and logout tests passed. Mobile sign-in still needs verification.”",
      "personality.md":
        "## Example feedback\n\n“The new label makes the action clearer. Could we also add a keyboard shortcut for frequent users?”",
      "rules.md":
        "## Approval example\n\nBefore replacing a shared configuration, show the proposed diff and ask the project owner to approve it.",
      "memory.md":
        "## Note template\n\n- Date and job ID\n- Decision and evidence\n- When to revisit it",
    }[file];
  if (/concise|short/i.test(question))
    return "## Concise updates\n\nKeep each update to two sentences. Lead with the outcome and end with the next step.";
  return {
    "task.md":
      "## Completion checklist\n\n- [ ] Pair each acceptance criterion with a check and its result.\n- [ ] List unverified items and who will follow up.",
    "personality.md":
      "## Giving feedback\n\nAcknowledge what works first. Describe the impact of a problem and suggest one small improvement.",
    "rules.md":
      "## Approval boundary\n\nBefore changing shared settings or publishing work, show the impact and wait for explicit approval. Record the decision in the job.",
    "memory.md":
      "## Reviewing old notes\n\nCheck the source before reusing a decision. Mark superseded entries with the date and a link to the replacement.",
  }[file];
}
