import type { FloorAgents, FloorStep } from "./floor-agents";
import type { LineSettings } from "./project-line";

// All Fabriek data is fictional, hardcoded sample content for the design prototype.

export type StationId =
  | "spec"
  | "plan"
  | "impl"
  | "test"
  | "review-code"
  | "review-security"
  | "review-ux"
  | "validate"
  | "decision"
  | "integrate";

export type Lifecycle = "queued" | "active" | "ready" | "completed" | "cancelled";
/** What the work at the current station is visibly doing. */
export type WorkState = "running" | "idle" | "blocked" | "done";
export type AttentionKind = "decision" | "changes" | "permission" | "stale" | "failing" | "renewal";

export interface Project {
  lineSettings?: LineSettings;
  floorAgents?: Partial<FloorAgents>;
  id: string;
  name: string;
  repo: string;
  branch: string;
  jiraTicket?: string;
  createdAt?: string;
}

export interface Job {
  lineHold?: string;
  toolDecision?: "allowed" | "denied";
  id: string;
  title: string;
  project: string;
  lifecycle: Lifecycle;
  stages: StationId[];
  work: WorkState;
  agent: string;
  attention?: { kind: AttentionKind; reason: string } | undefined;
  updated: string;
  updatedMin: number;
  /** Minutes in the current work state when it differs from the last update. */
  stateMin?: number | undefined;
  completedToday?: boolean;
  integration?: "approved-awaiting" | "integrating" | "integrated" | undefined;
}

export type AgentStatus = "working" | "idle" | "waiting" | "unknown";
export type Telemetry = "healthy" | "delayed" | "stale" | "unknown";

export interface Agent {
  id: string;
  name: string;
  role: string;
  project: string;
  job: string;
  status: AgentStatus;
  lastActivity: string;
  attention?: string;
  observed: string;
  observedSec: number;
  telemetry: Telemetry;
}

export interface ActivityEvent {
  id: string;
  time: string;
  jobId?: string;
  kind:
    "stage" | "review" | "permission" | "decision" | "test" | "telemetry" | "integration" | "note";
  text: string;
  actor: string;
}

export const projects: Project[] = [
  {
    id: "atlas",
    name: "Atlas Editor",
    repo: "~/code/atlas-editor",
    branch: "main",
    createdAt: "2026-09-02",
  },
  {
    id: "ledger",
    name: "Ledger CLI",
    repo: "~/code/ledger-cli",
    branch: "main",
    createdAt: "2026-09-18",
  },
  {
    id: "beacon",
    name: "Beacon Sync",
    repo: "~/code/beacon-sync",
    branch: "trunk",
    createdAt: "2026-10-06",
  },
  {
    id: "harbor",
    name: "Harbor Docs",
    repo: "~/code/harbor-docs",
    branch: "main",
    createdAt: "2026-10-21",
  },
  {
    id: "fabriek",
    name: "Fabriek",
    repo: "~/code/fabriek",
    branch: "main",
    createdAt: "2026-11-10",
  },
];

export const projectName = (id: string) => projects.find((p) => p.id === id)?.name ?? id;

export interface Station {
  id: StationId;
  name: string;
  short: string;
  group?: "reviews";
  description: string;
}

export const stations: Station[] = [
  {
    id: "spec",
    name: "Specification",
    short: "Spec",
    description: "Requirements captured as a written specification.",
  },
  {
    id: "plan",
    name: "Planning",
    short: "Plan",
    description: "Agents break the specification into an implementation plan.",
  },
  {
    id: "impl",
    name: "Implementation",
    short: "Build",
    description: "Code is written on a local work branch.",
  },
  {
    id: "test",
    name: "Testing",
    short: "Test",
    description: "Unit, integration and benchmark suites run locally.",
  },
  {
    id: "review-code",
    name: "Code review",
    short: "Code",
    group: "reviews",
    description: "Correctness, structure and maintainability.",
  },
  {
    id: "review-security",
    name: "Security review",
    short: "Security",
    group: "reviews",
    description: "Auth, secrets, input handling and dependencies.",
  },
  {
    id: "review-ux",
    name: "UI/UX review",
    short: "UX",
    group: "reviews",
    description: "Only when a change touches the interface.",
  },
  {
    id: "validate",
    name: "Validation",
    short: "Validate",
    description: "Evidence is re-checked against the candidate commit.",
  },
  {
    id: "decision",
    name: "Human decision",
    short: "Decide",
    description: "A person approves or requests changes.",
  },
  {
    id: "integrate",
    name: "Integration",
    short: "Integrate",
    description: "Approved candidate is merged into the target branch.",
  },
];

export const stationName = (id: StationId) => stations.find((s) => s.id === id)?.name ?? id;

/** Columns of the production line; reviews run in parallel within one column. */
export const lineColumns: { key: FloorStep | "decision"; label: string; stations: StationId[] }[] =
  [
    { key: "spec", label: "Specification", stations: ["spec"] },
    { key: "plan", label: "Planning", stations: ["plan"] },
    { key: "impl", label: "Implementation", stations: ["impl"] },
    { key: "test", label: "Testing", stations: ["test"] },
    { key: "reviews", label: "Reviews", stations: ["review-code", "review-security", "review-ux"] },
    { key: "validate", label: "Validation", stations: ["validate"] },
    { key: "decision", label: "Human decision", stations: ["decision"] },
    { key: "integrate", label: "Integration", stations: ["integrate"] },
  ];

export const jobs: Job[] = [
  {
    id: "FB-1031",
    title: "Improve keyboard navigation",
    project: "atlas",
    lifecycle: "ready",
    stages: ["decision"],
    work: "idle",
    agent: "verity",
    attention: { kind: "decision", reason: "Validated · awaiting your approval" },
    updated: "12 min ago",
    updatedMin: 12,
  },
  {
    id: "FB-1038",
    title: "Fix session expiry handling",
    project: "beacon",
    lifecycle: "active",
    stages: ["review-code", "review-security"],
    work: "blocked",
    agent: "sentinel",
    attention: { kind: "changes", reason: "Security review requested changes" },
    updated: "6 min ago",
    updatedMin: 6,
  },
  {
    id: "FB-1042",
    title: "Add workspace search",
    project: "atlas",
    lifecycle: "active",
    stages: ["impl"],
    work: "running",
    agent: "forge-2",
    updated: "just now",
    updatedMin: 0,
    stateMin: 18,
  },
  {
    id: "FB-1047",
    title: "Migrate settings to TOML",
    project: "ledger",
    lifecycle: "active",
    stages: ["impl"],
    work: "running",
    agent: "forge-4",
    attention: { kind: "permission", reason: "Agent waiting for tool permission" },
    updated: "1 min ago",
    updatedMin: 1,
    stateMin: 7,
  },
  {
    id: "FB-1045",
    title: "Reduce incremental build time",
    project: "ledger",
    lifecycle: "active",
    stages: ["test"],
    work: "running",
    agent: "tessel",
    updated: "just now",
    updatedMin: 0,
    stateMin: 14,
  },
  {
    id: "FB-1036",
    title: "Add offline conflict banner",
    project: "beacon",
    lifecycle: "active",
    stages: ["review-code", "review-ux"],
    work: "idle",
    agent: "lens",
    attention: { kind: "stale", reason: "Reviewer telemetry is 47 min old" },
    updated: "47 min ago",
    updatedMin: 47,
  },
  {
    id: "FB-1029",
    title: "Paginate docs search results",
    project: "harbor",
    lifecycle: "ready",
    stages: ["decision"],
    work: "blocked",
    agent: "verity",
    attention: { kind: "renewal", reason: "Candidate changed · evidence needs renewal" },
    updated: "22 min ago",
    updatedMin: 22,
  },
  {
    id: "FB-1046",
    title: "Stabilize link-checker tests",
    project: "harbor",
    lifecycle: "active",
    stages: ["test"],
    work: "blocked",
    agent: "probe",
    attention: { kind: "failing", reason: "3 tests failing on rerun" },
    updated: "9 min ago",
    updatedMin: 9,
  },
  {
    id: "FB-1044",
    title: "Validate plugin manifests",
    project: "ledger",
    lifecycle: "active",
    stages: ["validate"],
    work: "running",
    agent: "verity",
    updated: "2 min ago",
    updatedMin: 2,
  },
  {
    id: "FB-1049",
    title: "Rotate signing keys script",
    project: "beacon",
    lifecycle: "active",
    stages: ["plan"],
    work: "running",
    agent: "scribe",
    updated: "3 min ago",
    updatedMin: 3,
  },
  {
    id: "FB-1040",
    title: "Dark-mode syntax tokens",
    project: "atlas",
    lifecycle: "active",
    stages: ["integrate"],
    work: "running",
    agent: "splice",
    integration: "integrating",
    updated: "4 min ago",
    updatedMin: 4,
  },
  {
    id: "FB-1050",
    title: "Export keymap presets",
    project: "atlas",
    lifecycle: "queued",
    stages: ["spec"],
    work: "idle",
    agent: "scribe",
    updated: "31 min ago",
    updatedMin: 31,
  },
  {
    id: "FB-1051",
    title: "Workspace trust prompts",
    project: "ledger",
    lifecycle: "queued",
    stages: ["spec"],
    work: "idle",
    agent: "scribe",
    updated: "58 min ago",
    updatedMin: 58,
  },
  {
    id: "FB-1019",
    title: "Update configuration documentation",
    project: "harbor",
    lifecycle: "completed",
    stages: ["integrate"],
    work: "done",
    agent: "splice",
    integration: "integrated",
    completedToday: true,
    updated: "1 h ago",
    updatedMin: 64,
  },
  {
    id: "FB-1022",
    title: "Add changelog generator",
    project: "ledger",
    lifecycle: "completed",
    stages: ["integrate"],
    work: "done",
    agent: "splice",
    integration: "integrated",
    completedToday: true,
    updated: "2 h ago",
    updatedMin: 131,
  },
  {
    id: "FB-1027",
    title: "Cache font metrics",
    project: "atlas",
    lifecycle: "completed",
    stages: ["integrate"],
    work: "done",
    agent: "splice",
    integration: "integrated",
    completedToday: true,
    updated: "3 h ago",
    updatedMin: 190,
  },
  {
    id: "FB-1033",
    title: "Remove legacy sync adapter",
    project: "beacon",
    lifecycle: "cancelled",
    stages: ["impl"],
    work: "idle",
    agent: "forge-2",
    updated: "Yesterday",
    updatedMin: 1100,
  },
];

export const agents: Agent[] = [
  {
    id: "forge-2",
    name: "Forge-2",
    role: "Implementer",
    project: "atlas",
    job: "FB-1042",
    status: "working",
    lastActivity: "Editing src/search/indexer.ts",
    observed: "8s ago",
    observedSec: 8,
    telemetry: "healthy",
  },
  {
    id: "forge-4",
    name: "Forge-4",
    role: "Implementer",
    project: "ledger",
    job: "FB-1047",
    status: "waiting",
    lastActivity: "Requested permission: cargo add toml_edit",
    attention: "Tool permission needed",
    observed: "41s ago",
    observedSec: 41,
    telemetry: "healthy",
  },
  {
    id: "tessel",
    name: "Tessel",
    role: "Test runner",
    project: "ledger",
    job: "FB-1045",
    status: "working",
    lastActivity: "Running bench suite · 14 of 22",
    observed: "4s ago",
    observedSec: 4,
    telemetry: "healthy",
  },
  {
    id: "sentinel",
    name: "Sentinel",
    role: "Security reviewer",
    project: "beacon",
    job: "FB-1038",
    status: "idle",
    lastActivity: "Posted verdict: changes requested",
    observed: "6 min ago",
    observedSec: 360,
    telemetry: "healthy",
  },
  {
    id: "lens",
    name: "Lens",
    role: "Code reviewer",
    project: "beacon",
    job: "FB-1036",
    status: "unknown",
    lastActivity: "Reading src/ui/ConflictBanner.tsx",
    attention: "No heartbeat since 10:16",
    observed: "47 min ago",
    observedSec: 2820,
    telemetry: "stale",
  },
  {
    id: "pixel",
    name: "Pixel",
    role: "UI/UX reviewer",
    project: "beacon",
    job: "FB-1036",
    status: "unknown",
    lastActivity: "—",
    attention: "Never reported for this job",
    observed: "never",
    observedSec: 99999,
    telemetry: "unknown",
  },
  {
    id: "scribe",
    name: "Scribe",
    role: "Spec & planning",
    project: "beacon",
    job: "FB-1049",
    status: "working",
    lastActivity: "Drafting plan step 3 of 5",
    observed: "12s ago",
    observedSec: 12,
    telemetry: "healthy",
  },
  {
    id: "verity",
    name: "Verity",
    role: "Validator",
    project: "ledger",
    job: "FB-1044",
    status: "working",
    lastActivity: "Re-checking manifest schema evidence",
    observed: "1 min ago",
    observedSec: 75,
    telemetry: "delayed",
  },
  {
    id: "splice",
    name: "Splice",
    role: "Integrator",
    project: "atlas",
    job: "FB-1040",
    status: "working",
    lastActivity: "Rebasing onto main · 3 of 7 commits",
    observed: "15s ago",
    observedSec: 15,
    telemetry: "healthy",
  },
  {
    id: "probe",
    name: "Probe",
    role: "Test runner",
    project: "harbor",
    job: "FB-1046",
    status: "idle",
    lastActivity: "Finished rerun · 3 failures",
    observed: "9 min ago",
    observedSec: 540,
    telemetry: "healthy",
  },
];

export const agentName = (id: string) => agents.find((a) => a.id === id)?.name ?? id;

export const activity: ActivityEvent[] = [
  {
    id: "e1",
    time: "11:02",
    jobId: "FB-1047",
    kind: "permission",
    actor: "Forge-4",
    text: "requested permission to run cargo add toml_edit",
  },
  {
    id: "e2",
    time: "10:58",
    jobId: "FB-1045",
    kind: "test",
    actor: "Tessel",
    text: "started benchmark suite against candidate 5d0e7a2",
  },
  {
    id: "e3",
    time: "10:57",
    jobId: "FB-1038",
    kind: "review",
    actor: "Sentinel",
    text: "requested changes: refresh token survives logout",
  },
  {
    id: "e4",
    time: "10:54",
    jobId: "FB-1046",
    kind: "test",
    actor: "Probe",
    text: "rerun finished with 3 failing link-checker tests",
  },
  {
    id: "e5",
    time: "10:51",
    jobId: "FB-1031",
    kind: "stage",
    actor: "Verity",
    text: "validation passed for a3f9c21 · ready for your decision",
  },
  {
    id: "e6",
    time: "10:44",
    jobId: "FB-1029",
    kind: "note",
    actor: "Fabriek",
    text: "candidate moved 7b1e004 → 9c42d1a · prior approval and evidence superseded",
  },
  {
    id: "e7",
    time: "10:40",
    jobId: "FB-1040",
    kind: "integration",
    actor: "Splice",
    text: "began integrating into atlas-editor/main",
  },
  {
    id: "e8",
    time: "10:16",
    jobId: "FB-1036",
    kind: "telemetry",
    actor: "Lens",
    text: "last heartbeat received",
  },
  {
    id: "e9",
    time: "10:02",
    jobId: "FB-1019",
    kind: "integration",
    actor: "Splice",
    text: "integrated into harbor-docs/main at e41b9c0",
  },
  {
    id: "e10",
    time: "09:48",
    jobId: "FB-1049",
    kind: "stage",
    actor: "Scribe",
    text: "moved from Specification to Planning",
  },
];

// ---------- Rich job details (prewritten) ----------

export interface Check {
  name: string;
  result: "pass" | "fail" | "skipped" | "stale";
  detail: string;
}

export interface Review {
  kind: "Code" | "Security" | "UI/UX";
  reviewer: string;
  verdict: "approved" | "changes" | "pending" | "not-required";
  summary: string;
  findings: { severity: "high" | "medium" | "low"; text: string; resolved: boolean }[];
}

export interface TimelineStep {
  station: StationId | "reviews";
  label: string;
  state: "done" | "current" | "blocked" | "upcoming" | "rework";
  note?: string;
  parallel?: { label: string; state: "done" | "current" | "blocked" | "upcoming" }[];
}

export interface JobDetail {
  summary: string;
  blocker?: string;
  whatChanged?: string[];
  candidate?: { commit: string; branch: string; target: string; diff: string; previous?: string };
  evidenceCurrent?: boolean;
  evidenceNote?: string;
  timeline: TimelineStep[];
  checks: Check[];
  reviews: Review[];
  validation?: string;
  decision?: string;
  integrationNote?: string;
  spec: string;
  plan: string;
  agents: string[];
  history: { time: string; text: string }[];
}

export const jobDetails: Record<string, JobDetail> = {
  "FB-1031": {
    summary:
      "Make every panel in Atlas Editor reachable and operable with the keyboard, with visible focus rings and a documented shortcut map.",
    whatChanged: [
      "Roving tab index for the file tree and tab strip",
      "Focus trap and Escape handling in all dialogs",
      "New shortcut map: ⌘K palette, F6 cycles panels",
      "Visible focus ring tokens in light and dark themes",
    ],
    candidate: {
      commit: "a3f9c21",
      branch: "fabriek/fb-1031-keyboard-nav",
      target: "main",
      diff: "+412 −96 across 14 files",
    },
    evidenceCurrent: true,
    evidenceNote: "All evidence recorded against a3f9c21 at 10:41 · candidate unchanged since.",
    timeline: [
      { station: "spec", label: "Specification", state: "done" },
      { station: "plan", label: "Planning", state: "done" },
      {
        station: "impl",
        label: "Implementation · attempt 1",
        state: "rework",
        note: "Code review found focus lost after closing dialogs",
      },
      { station: "impl", label: "Implementation · attempt 2", state: "done" },
      { station: "test", label: "Testing", state: "done" },
      {
        station: "reviews",
        label: "Reviews",
        state: "done",
        parallel: [
          { label: "Code", state: "done" },
          { label: "Security", state: "done" },
          { label: "UI/UX", state: "done" },
        ],
      },
      { station: "validate", label: "Validation", state: "done" },
      { station: "decision", label: "Human decision", state: "current", note: "Waiting for you" },
      { station: "integrate", label: "Integration", state: "upcoming" },
    ],
    checks: [
      { name: "Unit tests", result: "pass", detail: "248 / 248 passed · 41s" },
      { name: "Keyboard e2e suite", result: "pass", detail: "32 / 32 passed · 2m 08s" },
      { name: "Accessibility audit", result: "pass", detail: "0 violations · 3 pages scanned" },
      { name: "Typecheck", result: "pass", detail: "tsc · no errors" },
      { name: "Lint", result: "pass", detail: "eslint · 0 warnings" },
    ],
    reviews: [
      {
        kind: "Code",
        reviewer: "Lens",
        verdict: "approved",
        summary: "Rework resolved focus restoration. Clean separation of key handlers.",
        findings: [
          { severity: "medium", text: "Focus not restored after dialog close", resolved: true },
        ],
      },
      {
        kind: "Security",
        reviewer: "Sentinel",
        verdict: "approved",
        summary: "No security-relevant surface changed.",
        findings: [],
      },
      {
        kind: "UI/UX",
        reviewer: "Pixel",
        verdict: "approved",
        summary: "Focus rings meet 3:1 contrast in both themes.",
        findings: [
          {
            severity: "low",
            text: "Shortcut map could group navigation keys together",
            resolved: false,
          },
        ],
      },
    ],
    validation:
      "Validator re-ran tests and audits against a3f9c21. All checks match the recorded evidence. One low-severity UX suggestion is open and non-blocking.",
    integrationNote: "After approval, Splice will merge a3f9c21 into main locally.",
    spec: "Users must be able to reach every interactive element with `Tab` / `Shift+Tab`, move within composite widgets using arrow keys, and see a clear focus indicator.\n\nDialogs trap focus and return it on close.",
    plan: `1. Audit current focus order across 6 panels
2. Introduce roving \`tabindex\` helper
3. Patch dialogs with focus trap and restore
4. Add focus ring tokens to theme
5. Write keyboard e2e suite`,
    agents: ["scribe", "forge-2", "tessel", "lens", "sentinel", "pixel", "verity"],
    history: [
      { time: "10:51", text: "Verity marked validation passed" },
      { time: "10:41", text: "Evidence recorded for a3f9c21" },
      { time: "10:12", text: "Pixel approved UI/UX review" },
      { time: "09:58", text: "Lens approved code review (attempt 2)" },
      { time: "09:20", text: "Forge-2 pushed attempt 2 to work branch" },
      { time: "08:47", text: "Lens requested changes on attempt 1" },
    ],
  },
  "FB-1029": {
    summary: "Paginate Harbor Docs search results so large queries load in pages of 20.",
    blocker:
      "The candidate commit changed after evidence was recorded. Approval and validation must be renewed.",
    whatChanged: [
      "Server-free pagination over the local index",
      "Result count and page controls",
      "Rebased onto latest main",
    ],
    candidate: {
      commit: "9c42d1a",
      previous: "7b1e004",
      branch: "fabriek/fb-1029-paginate",
      target: "main",
      diff: "+188 −41 across 7 files",
    },
    evidenceCurrent: false,
    evidenceNote:
      "Evidence was recorded for 7b1e004. The candidate is now 9c42d1a after a rebase, so earlier checks and the previous approval no longer apply.",
    timeline: [
      { station: "spec", label: "Specification", state: "done" },
      { station: "plan", label: "Planning", state: "done" },
      { station: "impl", label: "Implementation", state: "done" },
      { station: "test", label: "Testing", state: "done", note: "Against 7b1e004" },
      {
        station: "reviews",
        label: "Reviews",
        state: "done",
        parallel: [
          { label: "Code", state: "done" },
          { label: "UI/UX", state: "done" },
        ],
      },
      { station: "validate", label: "Validation", state: "done", note: "Against 7b1e004" },
      {
        station: "decision",
        label: "Human decision",
        state: "blocked",
        note: "Approval superseded",
      },
      { station: "integrate", label: "Integration", state: "upcoming" },
    ],
    checks: [
      { name: "Unit tests", result: "stale", detail: "112 / 112 passed on 7b1e004" },
      { name: "Search e2e", result: "stale", detail: "18 / 18 passed on 7b1e004" },
      { name: "Lint", result: "stale", detail: "0 warnings on 7b1e004" },
    ],
    reviews: [
      {
        kind: "Code",
        reviewer: "Lens",
        verdict: "approved",
        summary: "Approved 7b1e004.",
        findings: [],
      },
      {
        kind: "UI/UX",
        reviewer: "Pixel",
        verdict: "approved",
        summary: "Approved 7b1e004.",
        findings: [],
      },
    ],
    validation: "Validation passed for 7b1e004. Not yet repeated for 9c42d1a.",
    decision: "You approved 7b1e004 at 10:30. That approval was superseded at 10:44.",
    spec: "Search shows **20 results per page** with next/previous controls and a total count.",
    plan: `1. Add page state to search store
2. Render pager component
3. Update e2e suite`,
    agents: ["forge-2", "lens", "pixel", "verity"],
    history: [
      { time: "10:44", text: "Candidate moved 7b1e004 → 9c42d1a; approval superseded" },
      { time: "10:30", text: "You approved integration of 7b1e004" },
      { time: "10:22", text: "Validation passed for 7b1e004" },
    ],
  },
  "FB-1038": {
    summary:
      "Expire sessions reliably on the server side and refresh tokens without user-visible logouts.",
    blocker: "Security review requested changes: a refresh token remains valid after logout.",
    candidate: {
      commit: "e7c0b19",
      branch: "fabriek/fb-1038-session-expiry",
      target: "trunk",
      diff: "+236 −58 across 9 files",
    },
    evidenceCurrent: true,
    timeline: [
      { station: "spec", label: "Specification", state: "done" },
      { station: "plan", label: "Planning", state: "done" },
      { station: "impl", label: "Implementation", state: "done" },
      { station: "test", label: "Testing", state: "done" },
      {
        station: "reviews",
        label: "Reviews",
        state: "blocked",
        parallel: [
          { label: "Code", state: "done" },
          { label: "Security", state: "blocked" },
        ],
      },
      { station: "validate", label: "Validation", state: "upcoming" },
      { station: "decision", label: "Human decision", state: "upcoming" },
      { station: "integrate", label: "Integration", state: "upcoming" },
    ],
    checks: [
      { name: "Unit tests", result: "pass", detail: "301 / 301 passed" },
      { name: "Session integration tests", result: "pass", detail: "24 / 24 passed" },
      { name: "Dependency audit", result: "pass", detail: "No known advisories" },
    ],
    reviews: [
      {
        kind: "Code",
        reviewer: "Lens",
        verdict: "approved",
        summary: "Readable token lifecycle; tests are thorough.",
        findings: [],
      },
      {
        kind: "Security",
        reviewer: "Sentinel",
        verdict: "changes",
        summary: "Token revocation is incomplete.",
        findings: [
          {
            severity: "high",
            text: "Refresh token remains valid after logout until natural expiry",
            resolved: false,
          },
          {
            severity: "medium",
            text: "Expiry check compares against client clock",
            resolved: false,
          },
          { severity: "low", text: "Token prefix logged at debug level", resolved: true },
        ],
      },
    ],
    validation: "Not started · waiting on review outcome.",
    spec: `Sessions expire after **30 minutes** idle. Logout revokes all tokens immediately.

## Expected behavior

- The server measures inactivity using its own clock.
- An active session can refresh silently without prompting the user to sign in again.
- After logout, the previous refresh token can no longer renew the session.

## Acceptance checks

1. Confirm that an idle session expires at the 30-minute boundary.
2. Change the client clock and verify that the expiry time stays the same.
3. Sign out and confirm that a refresh request with the old token fails.`,
    plan: `1. **Server-side idle timer**

   Use the server clock to check when the session was last active. Cover the idle boundary in the session tests.

2. **Revocation list for refresh tokens**

   Revoke the session’s tokens on logout. Check the revocation list before issuing a replacement token.

3. **Silent refresh in client**

   Refresh active sessions in the background. Return to sign-in when the session expires or the user signs out.

## Review follow-up

- [ ] Verify that logout prevents reuse of the refresh token.
- [ ] Confirm that expiry is independent of the client clock.
- [x] Remove the token prefix from debug logs.`,
    agents: ["forge-2", "tessel", "lens", "sentinel"],
    history: [
      { time: "10:57", text: "Sentinel requested changes (2 unresolved findings)" },
      { time: "10:49", text: "Lens approved code review" },
      { time: "10:20", text: "Tests passed on e7c0b19" },
    ],
  },
  "FB-1047": {
    summary: "Replace the INI settings file with TOML while keeping comments intact on migration.",
    blocker:
      "Forge-4 is waiting for permission to run a tool. The implementation stage is still open while the agent waits.",
    timeline: [
      { station: "spec", label: "Specification", state: "done" },
      { station: "plan", label: "Planning", state: "done" },
      {
        station: "impl",
        label: "Implementation",
        state: "current",
        note: "Agent waiting for tool permission",
      },
      { station: "test", label: "Testing", state: "upcoming" },
      { station: "reviews", label: "Reviews", state: "upcoming" },
      { station: "validate", label: "Validation", state: "upcoming" },
      { station: "decision", label: "Human decision", state: "upcoming" },
      { station: "integrate", label: "Integration", state: "upcoming" },
    ],
    checks: [],
    reviews: [],
    spec: "Settings load from `settings.toml`. Existing `settings.ini` files migrate **once**, preserving comments.",
    plan: `1. Add the \`toml_edit\` dependency
2. Write the migration routine
3. Switch the settings loader
4. Run golden-file tests`,
    agents: ["scribe", "forge-4"],
    history: [
      { time: "11:02", text: "Forge-4 requested permission: cargo add toml_edit" },
      { time: "10:46", text: "Implementation started on fabriek/fb-1047-toml" },
    ],
  },
};
