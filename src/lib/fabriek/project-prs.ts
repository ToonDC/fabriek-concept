import type { Thread } from "./planning/review";
import { changesFor, worktrees, type FileChange } from "./worktrees";

export type CodeSide = "before" | "after";
export interface CodeThread extends Thread {
  path: string;
  side: CodeSide;
  commits: string[];
}

export function codeLocation(t: CodeThread) {
  return (
    t.path +
    ":" +
    t.start +
    (t.end === t.start ? "" : "–" + t.end) +
    (t.side === "before" ? " · main" : "")
  );
}

export interface PullRequest {
  id: string;
  project: string;
  ref: string;
  title: string;
  state: "Draft" | "Pending reviews" | "Ready to merge" | "Over size limit";
  sizeLimit?: number;
  ci: "Passed" | "Failed" | "Pending";
  reviewers: string[];
  note?: string;
  readyRevision?: number;
  files: FileChange[];
  comments: CodeThread[];
  resolvedComments: CodeThread[];
}
/** Fictional snapshots; never perform GitHub operations. */
type Snapshot = Omit<PullRequest, "files" | "comments" | "resolvedComments"> & {
  comments: { id: string; author: string; path: string; text: string }[];
};
const snapshots: Snapshot[] = [
  {
    id: "gh-482",
    project: "ledger",
    ref: "#482",
    title: "Add retry budget to sync worker",
    state: "Pending reviews",
    ci: "Failed",
    reviewers: ["Mira · changes requested"],
    comments: [
      {
        id: "482-1",
        author: "Mira",
        path: "src/sync/worker.ts:6",
        text: "Can we preserve the original error when the retry budget is exhausted?",
      },
      {
        id: "482-2",
        author: "Mira",
        path: "src/sync/worker.ts:6",
        text: "Handle cancellation before scheduling another retry.",
      },
      {
        id: "482-3",
        author: "Mira",
        path: "src/sync/worker.ts:7",
        text: "Rename budget to maxAttempts for clarity.",
      },
      {
        id: "482-4",
        author: "Mira",
        path: "src/sync/worker.ts:8",
        text: "Why is the backoff capped at thirty seconds?",
      },
    ],
  },
  {
    id: "gh-117",
    project: "beacon",
    ref: "#117",
    title: "Dark mode tokens for charts",
    state: "Pending reviews",
    ci: "Passed",
    reviewers: ["Jules · changes requested"],
    comments: [
      {
        id: "117-1",
        author: "Jules",
        path: "src/charts/tokens.css:3",
        text: "Please check warning-color contrast against the dark background.",
      },
    ],
  },
  {
    id: "gh-903",
    project: "atlas",
    ref: "#903",
    title: "Migrate auth middleware to new session API",
    state: "Pending reviews",
    ci: "Passed",
    reviewers: ["You · review requested", "Sam · approved"],
    comments: [
      {
        id: "903-1",
        author: "Sam",
        path: "src/auth/session.ts:6",
        text: "Should an expired session clear the existing cookie?",
      },
      {
        id: "903-2",
        author: "Sam",
        path: "src/auth/session.test.ts:5",
        text: "Please cover a missing cookie as well.",
      },
    ],
  },
  {
    id: "gh-56",
    project: "fabriek",
    ref: "#56",
    title: "Docs: CLI quickstart",
    state: "Pending reviews",
    ci: "Pending",
    reviewers: ["You · approved", "Lena · approved"],
    comments: [],
  },
  {
    id: "gh-910",
    project: "atlas",
    ref: "#910",
    title: "Cache search index snapshots",
    state: "Ready to merge",
    ci: "Passed",
    reviewers: ["Sam · approved"],
    comments: [],
  },
  {
    id: "gh-72",
    project: "harbor",
    ref: "#72",
    title: "Improve documentation navigation",
    state: "Ready to merge",
    ci: "Passed",
    reviewers: ["Lena · approved"],
    comments: [],
  },
  {
    id: "gh-911",
    project: "atlas",
    ref: "#911",
    title: "Workspace search follow-up",
    state: "Draft",
    ci: "Pending",
    reviewers: [],
    comments: [],
  },
  {
    id: "gh-483",
    project: "ledger",
    ref: "#483",
    title: "Validate plugin manifest schema",
    state: "Pending reviews",
    ci: "Passed",
    reviewers: ["Mira · pending"],
    comments: [],
  },
  {
    id: "gh-118",
    project: "beacon",
    ref: "#118",
    title: "Offline banner refinements",
    state: "Draft",
    ci: "Pending",
    reviewers: [],
    comments: [],
  },
  {
    id: "gh-119",
    project: "beacon",
    ref: "#119",
    title: "Rotate signing keys safely",
    state: "Pending reviews",
    ci: "Passed",
    reviewers: ["Jules · pending"],
    comments: [],
  },
];

function initialThread(
  prId: string,
  { id, author, path, text }: Snapshot["comments"][number],
): CodeThread {
  const [file, number] = path.split(":");
  const line = Number(number ?? 1);
  return {
    id,
    path: file!,
    start: line,
    end: line,
    side: "after",
    commits: worktrees[prId]!.commits.map((c) => c.sha),
    comments: [{ id, author, body: text, time: "Earlier" }],
    resolved: false,
  };
}

export function saveCodeThread(pr: PullRequest, next: CodeThread): PullRequest {
  const open = pr.comments.filter((t) => t.id !== next.id);
  const closed = pr.resolvedComments.filter((t) => t.id !== next.id);
  if (next.comments.length) (next.resolved ? closed : open).unshift(next);
  return { ...pr, comments: open, resolvedComments: closed };
}

export const pullRequests: PullRequest[] = snapshots.map((pr) => ({
  ...pr,
  files: changesFor(worktrees[pr.id]!),
  comments: pr.comments.map((c) => initialThread(pr.id, c)),
  resolvedComments: [],
}));

export function projectPRs(prs: PullRequest[], project: string) {
  const open = prs.filter((p) => p.project === project);
  return {
    open: open.length,
    comments: open.reduce((sum, p) => sum + p.comments.length, 0),
    draft: open.filter((p) => p.state === "Draft").length,
    overLimit: open.filter((p) => p.state === "Over size limit").length,
    pendingReviews: open.filter((p) => p.state === "Pending reviews").length,
    readyToMerge: open.filter((p) => p.state === "Ready to merge").length,
  };
}

export type PRUpdate = "comment" | "failed" | "passed" | "review";
export function updateReadiness(pr: PullRequest): PullRequest {
  if (pr.state === "Draft") return pr;
  const ready =
    pr.ci === "Passed" &&
    !pr.comments.length &&
    pr.reviewers.length > 0 &&
    pr.reviewers.every((r) => r.endsWith("· approved"));
  if (ready && pr.state !== "Ready to merge")
    return { ...pr, state: "Ready to merge", readyRevision: (pr.readyRevision ?? 0) + 1 };
  return { ...pr, state: ready ? "Ready to merge" : "Pending reviews" };
}

export function previewUpdate(pr: PullRequest, event: PRUpdate, commentId: string): PullRequest {
  if (event === "comment") {
    const comment = {
      id: commentId,
      author: "Alex",
      path: pr.files[0]?.path ?? "General",
      text: "Can you add an example covering this change?",
    };
    return saveCodeThread(pr, initialThread(pr.id, comment));
  }
  if (event === "review") {
    const pending = pr.reviewers.find((r) => !r.startsWith("You ·") && !r.endsWith("· approved"));
    const reviewer = pending?.split(" · ")[0] ?? "Alex";
    return {
      ...pr,
      reviewers: [
        ...pr.reviewers.filter((r) => !r.startsWith(reviewer + " ·")),
        reviewer + " · approved",
      ],
    };
  }
  return { ...pr, ci: event === "failed" ? "Failed" : "Passed" };
}
