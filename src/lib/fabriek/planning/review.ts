import { diffArrays } from "diff";
import spec from "./spec.md?raw";
import plan from "./plan.md?raw";

export const planningJob = "FB-1049";
export type FileName = "spec.md" | "plan.md";
export type Range = { start: number; end: number };
export type Comment = { id: string; author: string; body: string; time: string; edited?: boolean };
export type Thread = Range & { id: string; resolved: boolean; comments: Comment[] };
export type Revision = { text: string; summary: string; author: string; threads: Thread[] };
export type Conversation = { question: string; answer: string }[];
export type ReviewState = {
  files: Record<FileName, Revision[]>;
  chats: Record<string, Conversation>;
};
export function lineLabel({ start, end }: Range) {
  return start === end ? `Line ${start}` : `Lines ${start}–${end}`;
}
export function excerpt(text: string, range: Range) {
  return text
    .split("\n")
    .slice(range.start - 1, range.end)
    .join("\n");
}
export function replaceRange(text: string, range: Range, replacement: string) {
  const lines = text.split("\n");
  lines.splice(
    range.start - 1,
    range.end - range.start + 1,
    ...(replacement ? replacement.split("\n") : []),
  );
  return lines.join("\n");
}
export function compare(before: string, after: string) {
  const left = before.split("\n");
  const right = after.split("\n");
  // Pin identical edges so a repeated line inside an edit does not displace
  // an unchanged line at the end of the document.
  let start = 0;
  while (start < left.length && left[start] === right[start]) start++;
  let end = left.length,
    nextEnd = right.length;
  while (end > start && nextEnd > start && left[end - 1] === right[nextEnd - 1]) {
    end--;
    nextEnd--;
  }
  let oldLine = 0,
    newLine = 0;
  const chunks = [
    { value: left.slice(0, start), added: false, removed: false },
    ...diffArrays(left.slice(start, end), right.slice(start, nextEnd)),
    { value: left.slice(end), added: false, removed: false },
  ];
  return chunks.flatMap((chunk) =>
    chunk.value.map((text) => ({
      text,
      before: chunk.added ? null : ++oldLine,
      after: chunk.removed ? null : ++newLine,
    })),
  );
}

const latestSpec = spec.trimEnd();
const latestPlan = plan.trimEnd();
function draft(text: string, summary: string, threads: Thread[] = []): Revision {
  return { text, summary, author: "Scribe", threads };
}
function thread(
  id: string,
  start: number,
  end: number,
  author: string,
  body: string,
  time: string,
  resolved = false,
): Thread {
  return { id, start, end, resolved, comments: [{ id, author, body, time }] };
}
const initialSpec = latestSpec
  .replace(
    "without interrupting active sessions or forcing anyone to sign in again.",
    "during a scheduled maintenance window.",
  )
  .replace("- Give operators a **dry run** before they confirm a rotation.\n", "")
  .replace(/## Failure handling[\s\S]*?## Acceptance/, "## Acceptance");
export const initialReview: ReviewState = {
  files: {
    "spec.md": [
      draft(initialSpec, "Initial proposal"),
      draft(
        latestSpec
          .replace(/## Failure handling[\s\S]*?## Acceptance/, "## Acceptance")
          .replace("- [ ] Repeating a confirmed request returns the same receipt.\n", ""),
        "Add dry run and session continuity",
        [
          thread(
            "s0",
            13,
            15,
            "Mira",
            "What happens if validation fails? Can we retry without changing the active key?",
            "09:32",
            true,
          ),
        ],
      ),
      draft(latestSpec, "Clarify retries and failure handling", [
        thread(
          "s1",
          7,
          8,
          "Mira",
          "Can we define how long existing sessions stay valid? That would give QA a concrete boundary to test.",
          "10:16",
        ),
        thread(
          "s2",
          13,
          13,
          "You",
          "Please show an example preview for a workspace with no active sessions.",
          "10:28",
        ),
        thread(
          "s3",
          19,
          21,
          "Jules",
          "What if the session count changes between preview and confirmation?",
          "10:41",
        ),
        thread(
          "s4",
          25,
          25,
          "Mira",
          "Thanks for making the retry behavior explicit.",
          "10:45",
          true,
        ),
      ]),
    ],
    "plan.md": [
      draft(
        latestPlan
          .replace("- [ ] Test an empty workspace and a workspace with existing sessions.\n", "")
          .replace("- [ ] Exercise the retry path with an interrupted request.\n", ""),
        "Initial implementation steps",
      ),
      draft(latestPlan, "Cover empty workspaces and interrupted requests", [
        thread(
          "p1",
          7,
          9,
          "Jules",
          "Can we include a test for a preview that becomes stale?",
          "10:48",
        ),
        thread(
          "p2",
          21,
          23,
          "You",
          "Please include the expected audit event in the verification steps.",
          "10:52",
        ),
      ]),
    ],
  },
  chats: {},
};

export type DocumentUpdate = { version: number } & (
  | { type: "thread"; thread: Thread }
  | { type: "revision"; text: string; summary: string; resolve?: string | undefined }
);
export type ReviewAction =
  | (DocumentUpdate & { file: FileName })
  | { type: "chat"; key: string; question: string; answer: string };

export function reviewReducer(state: ReviewState, action: ReviewAction): ReviewState {
  if (action.type === "chat") {
    const { key, question, answer } = action;
    return {
      ...state,
      chats: { ...state.chats, [key]: [...(state.chats[key] ?? []), { question, answer }] },
    };
  }
  const { file } = action;
  const versions = updateVersions(state.files[file], action);
  if (versions === state.files[file]) return state;
  return { ...state, files: { ...state.files, [file]: versions } };
}

export function updateVersions(history: Revision[], action: DocumentUpdate): Revision[] {
  const { version } = action;
  const versions = history.slice();
  const current = versions[version - 1];
  if (!current) return history;
  if (action.type === "revision") {
    const text = action.text.trimEnd();
    if (!text || current.text === text || version !== versions.length) return history;
    if (action.resolve)
      versions[version - 1] = {
        ...current,
        threads: current.threads.map((t) =>
          t.id === action.resolve ? { ...t, resolved: true } : t,
        ),
      };
    versions.push({
      text,
      summary: action.summary.trim() || "Updated after review",
      author: "You",
      threads: [],
    });
  } else {
    const { thread } = action;
    const threads = current.threads.filter((t) => t.id !== thread.id);
    if (thread.comments.length) threads.push(thread);
    versions[version - 1] = { ...current, threads: threads.sort((a, b) => a.start - b.start) };
  }
  return versions;
}

// Local examples for a conversation about the selected passage. No model or network.
export function sampleReply(question: string, passage: string) {
  const context = /preview|dry run|confirm/i.test(passage)
    ? [
        "The preview lets the operator check the impact before making a change.",
        "The preview could go stale. What should happen if the workspace changes before confirmation?",
        "If the workspace changes after preview, require a fresh preview before confirmation.",
      ]
    : /session|sync/i.test(passage)
      ? [
          "People already signed in should be able to keep syncing through the change.",
          "The text needs a time boundary. How long should an existing session keep working?",
          "An active session must keep syncing until its original expiration time, with no additional sign-in.",
        ]
      : /retry|receipt|audit/i.test(passage)
        ? [
            "Operators need a reliable record of the outcome, even after an interrupted request.",
            "A retry could create duplicate audit entries. How would a reviewer spot this?",
            "Retrying the same request must return the original receipt and create no duplicate audit entry.",
          ]
        : [
            "Describe the expected result of this step so a reviewer can verify it.",
            "Which outcome would prove this step worked, and what should the operator see on failure?",
            "Document one successful example and one failure case, including how to verify each outcome.",
          ];
  if (/rewrite|wording|suggest|rephrase/i.test(question)) return context[2]!;
  if (/gap|miss|risk|edge|what if|test/i.test(question)) return context[1]!;
  return context[0] + " " + context[1];
}
