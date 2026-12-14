/** Fictional attention items from outside Fabriek: herdr agent states and GitHub pull requests. */
export type AttentionSource = "fabriek" | "herdr" | "github";

export type ExternalKind =
  | "herdr-blocked" // agent shows an approval or question prompt
  | "herdr-done" // agent finished, not yet seen
  | "herdr-unknown" // agent present, state can't be classified
  | "gh-comments" // unresolved comments on my pull request
  | "gh-review"; // someone requested my review

export interface ExternalItem {
  id: string;
  source: Exclude<AttentionSource, "fabriek">;
  kind: ExternalKind;
  title: string;
  context: string; // repo or workspace/pane
  ref: string; // PR number or pane id
  body: string;
  age: string;
  url?: string;
}

export const externalItems: ExternalItem[] = [
  {
    id: "herdr-w1p2",
    source: "herdr",
    kind: "herdr-blocked",
    title: "Claude Code asks to run migrations",
    context: "workspace ledger · tab api",
    ref: "w1:p2",
    body: "Agent is showing an approval prompt: “Run bun db:migrate against local database?” It will not continue until you answer in the pane.",
    age: "2 min ago",
  },
  {
    id: "herdr-w2p1",
    source: "herdr",
    kind: "herdr-done",
    title: "Codex finished “split parser module”",
    context: "workspace atlas · tab refactor",
    ref: "w2:p1",
    body: "Agent is idle and ready for input. The result has not been looked at yet.",
    age: "6 min ago",
  },
  {
    id: "herdr-w3p3",
    source: "herdr",
    kind: "herdr-unknown",
    title: "Agent state can't be classified",
    context: "workspace beacon · tab ui",
    ref: "w3:p3",
    body: "An agent is present, but herdr can't tell whether it is working or waiting. This does not mean the work succeeded.",
    age: "18 min ago",
  },
  {
    id: "gh-482",
    source: "github",
    kind: "gh-comments",
    title: "Add retry budget to sync worker",
    context: "demo-team/ledger",
    ref: "#482",
    body: "4 unresolved comments from the code reviewer — 2 on error handling in worker.ts, 1 naming suggestion, 1 question about the backoff cap.",
    age: "35 min ago",
    url: "https://github.com",
  },
  {
    id: "gh-117",
    source: "github",
    kind: "gh-comments",
    title: "Dark mode tokens for charts",
    context: "demo-team/beacon",
    ref: "#117",
    body: "1 unresolved comment from the design reviewer asking for a contrast check on the warning color.",
    age: "2 h ago",
    url: "https://github.com",
  },
  {
    id: "gh-903",
    source: "github",
    kind: "gh-review",
    title: "Migrate auth middleware to new session API",
    context: "demo-team/atlas",
    ref: "#903",
    body: "A teammate requested your review. +412 −198 across 14 files · CI passing.",
    age: "1 h ago",
    url: "https://github.com",
  },
  {
    id: "gh-56",
    source: "github",
    kind: "gh-review",
    title: "Docs: CLI quickstart",
    context: "demo-team/fabriek-docs",
    ref: "#56",
    body: "A teammate requested your review 2 days ago. Small change: +38 −4 in 2 files.",
    age: "2 d ago",
    url: "https://github.com",
  },
];
