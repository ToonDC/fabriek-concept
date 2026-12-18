import { type RichEntry } from "./run-activity";
import { agents, agentName, type Agent, type Job } from "./data";

// These are local job records, including work with no active worker. A worker
// name can recur across projects, so look up the evidence by job, never by name.
export type Story = {
  brief: string;
  question: string;
  answer: string;
  plan: string[];
  done: number;
  files: [string, string][];
  checks?: [string, string, "pass" | "fail" | "stale"][];
  review?: [string, string];
  trace?: string[];
  activity?: RichEntry[];
  previousUsage?: {
    input: number;
    cached: number;
    output: number;
    reasoning: number;
    used: number;
  };
  reviewChat?: [string, string][];
  palettes?: [string, string, string, string][];
};

export const stories: Record<string, Story> = {
  "FB-1031": {
    brief:
      "The file tree and tab strip now share a single keyboard navigation policy. I checked focus restoration after closing dialogs.",
    question: "Can keyboard users reach every panel?",
    answer:
      "Yes. F6 cycles through panels and Escape returns focus to the opener. The only remaining comment is a non-blocking shortcut hint.",
    plan: [
      "Map panel shortcuts",
      "Restore focus after dismissal",
      "Check both themes",
      "Get integration approval",
    ],
    done: 3,
    files: [
      ["src/ui/FocusScope.tsx", "Return focus to the last connected trigger on close."],
      ["src/ui/FileTree.tsx", "Use one tab stop and arrow keys within the tree."],
      ["docs/shortcuts.md", "Add F6 and the shortcut palette to the reference."],
    ],
    checks: [
      ["Unit tests", "248 passed · 41s", "pass"],
      ["Keyboard navigation", "32 passed · 2m 08s", "pass"],
      ["Accessibility", "0 violations across 3 pages", "pass"],
    ],
    review: [
      "Pixel",
      "Focus rings meet the contrast target in both themes. Add a hint for the shortcut palette when convenient.",
    ],
  },
  "FB-1038": {
    brief:
      "I checked logout and refresh separately. The client clears its session, but the server still accepts the old refresh token.",
    question: "Why did the integration tests pass?",
    answer:
      "They cover normal expiry. None tries refreshing after a successful logout. Add that regression case before requesting another security review.",
    plan: [
      "Trace the token lifecycle",
      "Reproduce refresh after logout",
      "Invalidate the token on the server",
      "Repeat security review",
    ],
    done: 2,
    files: [
      ["src/auth/session.ts", "The logout path clears the session cookie."],
      ["src/auth/refresh.ts", "Revocation needs to be checked before issuing a new session."],
      ["tests/logout.spec.ts", "Add a case that reuses the revoked token."],
    ],
    checks: [
      ["Unit tests", "301 passed", "pass"],
      ["Session integration", "24 passed", "pass"],
      ["Manual logout check", "Old token still accepted", "fail"],
    ],
    review: [
      "Lens",
      "The implementation is readable. Sentinel’s revocation finding still blocks this candidate.",
    ],
  },
  "FB-1042": {
    previousUsage: { input: 184000, cached: 127000, output: 9800, reasoning: 3300, used: 49800 },
    activity: [
      {
        kind: "searches",
        searches: [
          {
            label: "Search",
            queries: ["Web Worker message ordering and cancellation"],
            links: [
              {
                title: "Using Web Workers",
                domain: "developer.mozilla.org",
                url: "https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers",
              },
              {
                title: "Worker.postMessage()",
                domain: "developer.mozilla.org",
                url: "https://developer.mozilla.org/en-US/docs/Web/API/Worker/postMessage",
              },
            ],
          },
        ],
      },
      {
        kind: "questions",
        questions: [
          { title: "Where should search start?", options: ["Whole workspace", "Current folder"] },
          {
            title: "Which changes should the index track?",
            options: ["Renames", "New files", "Deletions"],
            multiple: true,
          },
        ],
      },
    ],
    reviewChat: [
      [
        "Forge-2",
        "Check input latency while the worker is indexing. Can the old query overwrite the next one?",
      ],
      [
        "Probe",
        "I ran the 10,000-file fixture. Input latency was 34 ms. The stale result was dropped.",
      ],
      ["Forge-2", "What still needs a regression test?"],
      ["Probe", "Try a rename between two batches and make sure only the new path appears."],
    ],
    brief:
      "The existing directory walker already understands workspace exclusions. I can reuse it without adding another watcher.",
    question: "What keeps typing responsive during indexing?",
    answer:
      "The worker batches index updates and sends back only matching paths. The UI drops results for an older query as soon as the search text changes.",
    plan: [
      "Inspect ignore rules",
      "Move indexing to a worker",
      "Check concurrent file changes",
      "Measure large workspaces",
    ],
    done: 2,
    files: [
      [
        "src/search/indexer.ts",
        "Collect matching paths in batches of 128 and skip excluded roots.",
      ],
      ["src/search/worker.ts", "Discard responses with an obsolete query ID."],
      ["src/files/walker.ts", "Reuse workspace exclusions and ignore generated output."],
    ],
    checks: [
      ["Ignore rules", "Generated files excluded", "pass"],
      ["Partial matches", "Filename fragments found", "pass"],
      ["Responsiveness", "10,000 files · 34 ms input latency", "pass"],
    ],
    review: [
      "Probe",
      "The large-workspace fixture passes. A rename during indexing still needs a dedicated test.",
    ],
  },
  "FB-1047": {
    previousUsage: { input: 96400, cached: 60200, output: 5900, reasoning: 1700, used: 35200 },
    activity: [
      {
        kind: "questions",
        questions: [
          {
            title: "Which settings must survive migration?",
            options: ["Comments", "Key order", "Blank lines"],
            multiple: true,
          },
        ],
      },
      {
        kind: "answers",
        answers: [
          {
            question: "Which settings must survive migration?",
            values: ["Comments", "Key order"],
            answer: "Comments and key order",
            note: "Keep the original file for rollback.",
          },
        ],
      },
    ],
    brief:
      "The settings reader currently drops comments when it rewrites an INI file. I compared the round-trip options before changing the dependency list.",
    question: "What happens to the original configuration?",
    answer:
      "The migration writes a temporary TOML file, reads it back and compares the values. The original INI stays in place if any check fails.",
    plan: [
      "Capture the existing settings",
      "Choose a comment-preserving writer",
      "Migrate through a temporary file",
      "Compare golden fixtures",
    ],
    done: 1,
    files: [
      ["Cargo.toml", "A new serialization dependency needs explicit permission."],
      ["src/settings/migrate.rs", "Keep the original file until the new configuration parses."],
      ["tests/fixtures/settings.ini", "Cover blank lines, inline comments and quoted paths."],
    ],
  },
  "FB-1045": {
    brief:
      "I separated cold builds from incremental rebuilds. Editing a single parser file currently invalidates the entire workspace.",
    question: "Which number should we optimize?",
    answer:
      "Use the median of ten warm runs after a one-line edit. The baseline is 4.8 seconds and the target is under 3 seconds on the same runner.",
    plan: [
      "Record the baseline",
      "Isolate the parser crate",
      "Benchmark incremental changes",
      "Check cold-build cost",
    ],
    done: 2,
    files: [
      ["benches/rebuild.rs", "Time warm and cold builds independently."],
      ["benches/fixtures/parser.rs", "Apply one deterministic edit between samples."],
    ],
    review: [
      "Tessel",
      "The first 14 benchmarks are complete. A final median needs the remaining samples.",
    ],
  },
  "FB-1036": {
    brief:
      "The conflict banner keeps local edits visible while the connection recovers. Two independent reviews were requested.",
    question: "Can we rely on the current reviews?",
    answer:
      "Lens last reported 47 minutes ago and Pixel has not reported yet. The saved job record contains no current reviewer verdict.",
    plan: [
      "Capture an offline edit",
      "Add the conflict banner",
      "Collect both reviewer verdicts",
      "Verify reconnection",
    ],
    done: 2,
    files: [
      ["src/ui/ConflictBanner.tsx", "Offer a comparison before replacing local edits."],
      ["src/ui/ConflictBanner.test.tsx", "A rejected merge must leave the local text intact."],
    ],
    review: ["Pixel", "Waiting for the first accessibility review update."],
  },
  "FB-1029": {
    brief:
      "Search results are grouped into pages of 20. The last review covered the version before the rebase.",
    question: "Can we approve the new candidate?",
    answer:
      "The tests and review belong to 7b1e004. The current commit is 9c42d1a. Rerun the checks and renew approval against that commit.",
    plan: [
      "Page the local index",
      "Add previous and next controls",
      "Renew validation after rebase",
      "Confirm the new candidate",
    ],
    done: 2,
    files: [
      ["src/search/pages.ts", "Clamp the page when a query returns fewer matches."],
      ["src/search/Pager.tsx", "Keep focus on the active page control after navigation."],
    ],
    checks: [
      ["Search unit tests", "112 passed on 7b1e004", "stale"],
      ["Browser tests", "18 passed on 7b1e004", "stale"],
    ],
  },
  "FB-1046": {
    brief:
      "Three checks fail on the same redirect fixture. I isolated them from the other links so the remaining suite can run independently.",
    question: "What do the failures have in common?",
    answer:
      "All three redirect paths reach the network timeout before the local fixture responds. Use the local redirect handler and control the test clock on rerun.",
    plan: [
      "Run the link suite",
      "Group the three failures",
      "Replace network timing with fixtures",
      "Rerun the failing group",
    ],
    done: 2,
    files: [
      [
        "tests/links/redirects.test.ts",
        "The redirect, fragment and retry cases share a slow fixture.",
      ],
      ["tests/links/fixture.ts", "Serve the redirect from a controlled local handler."],
    ],
    checks: [
      ["Direct links", "63 passed", "pass"],
      ["Redirect target", "Timeout after 5000 ms", "fail"],
      ["Fragment on redirect", "Target unavailable", "fail"],
      ["Retry limit", "Expected 2 attempts, got 1", "fail"],
    ],
    trace: [
      "TimeoutError · redirect fixture exceeded 5000 ms",
      "resolveTarget  src/links/resolve.ts:87",
      "followRedirect  tests/links/fixture.ts:32",
      "redirects.test.ts:114",
    ],
  },
  "FB-1044": {
    brief:
      "I compared the manifest schema against the bundled plugin examples and a fixture with missing fields.",
    question: "How do plugin authors locate an error?",
    answer:
      "Each diagnostic names the manifest, the failing property and the expected type. An invalid version points directly to the version field.",
    plan: [
      "Load the manifest schema",
      "Check valid plugins",
      "Verify invalid fixtures",
      "Record evidence",
    ],
    done: 2,
    files: [
      ["schema/plugin.json", "Require name, version and entry point."],
      ["schema/diagnostics.ts", "Report the JSON path and expected type."],
    ],
    checks: [
      ["Bundled plugins", "12 accepted", "pass"],
      ["Missing fields", "6 invalid fixtures rejected", "pass"],
    ],
  },
  "FB-1049": {
    brief:
      "I split key rotation into inventory, dry run and rollout. A rollback must stay possible until the new signatures have been verified.",
    question: "What does the dry run report?",
    answer:
      "It lists key identifiers, affected session counts and the proposed rotation window. It never prints key material or changes the active signing key.",
    plan: [
      "Inventory active keys",
      "Define dry-run output",
      "Draft rollback steps",
      "Confirm the overlap window",
      "Review the plan",
    ],
    done: 2,
    files: [
      ["docs/rotation/plan.md", "Describe the overlap and verification windows."],
      ["docs/rotation/rollback.md", "Retain the previous key until new signatures verify."],
    ],
    review: [
      "Sentinel",
      "Keep the dry-run report free of secrets and require confirmation before rollout.",
    ],
  },
  "FB-1040": {
    palettes: [
      ["Current palette", "#84b394", "#6a7a8a", "#34405f"],
      ["Proposed palette", "#a5e8b3", "#98aabb", "#374983"],
    ],
    brief:
      "The new syntax palette is on the integration branch. I’m applying the seven commits in order to preserve the theme changes.",
    question: "Which tokens changed?",
    answer:
      "Strings, comments and selection highlights have new dark-theme values. The light theme keeps its existing palette.",
    plan: [
      "Review the token diff",
      "Rebase seven commits",
      "Check contrast",
      "Merge the candidate",
    ],
    done: 1,
    files: [
      ["themes/dark/tokens.json", "Adjust foreground values for strings and comments."],
      ["themes/dark/selection.css", "Increase selected-text contrast."],
    ],
    review: ["Pixel", "The proposed string colors pass the contrast checks on both dark surfaces."],
  },
  "FB-1050": {
    brief:
      "The proposed export includes user-defined shortcuts and their platform overrides. This job is waiting for its prerequisite.",
    question: "Which fields should the preset include?",
    answer:
      "Start with a format version, command IDs, key combinations and platform overrides. Leave machine-specific workspace paths out of the export.",
    plan: [
      "Confirm the export schema",
      "Define platform overrides",
      "Add a round-trip example",
      "Review compatibility",
    ],
    done: 0,
    files: [
      ["proposal/keymap.md", "Draft a versioned preset with portable command IDs."],
      ["proposal/example.json", "Include one shortcut with separate macOS and Windows bindings."],
    ],
  },
  "FB-1051": {
    brief:
      "The draft requirement covers the first time someone opens an unfamiliar workspace. No implementation has started.",
    question: "How should the safe choice behave?",
    answer:
      "Open in restricted mode by default. Allow reading files while tasks, extensions and project scripts stay disabled until the user grants trust.",
    plan: [
      "Define the trust boundary",
      "Write the prompt copy",
      "Specify revocation",
      "Review accessibility",
    ],
    done: 0,
    files: [
      ["proposal/trust.md", "Distinguish local projects from new workspaces."],
      ["proposal/prompts.md", "Explain what restricted mode disables."],
    ],
  },
  "FB-1019": {
    brief:
      "The configuration guide now matches the released options. The updated examples were checked and merged.",
    question: "What changed for readers?",
    answer:
      "The guide shows a minimal working configuration first, then explains environment overrides and optional settings with a complete example.",
    plan: ["Compare documented defaults", "Update the examples", "Verify links", "Merge the guide"],
    done: 4,
    files: [
      ["docs/configuration.md", "Reorder options by how often they are used."],
      ["docs/examples/minimal.toml", "Add a minimal, validated configuration."],
    ],
    checks: [
      ["Examples", "8 parsed successfully", "pass"],
      ["Links", "42 resolved", "pass"],
    ],
  },
  "FB-1022": {
    brief:
      "The release task now groups merged changes by category and links each entry to its pull request.",
    question: "How are breaking changes highlighted?",
    answer:
      "Breaking changes appear first with a migration note. Other entries are organized into features, fixes and maintenance.",
    plan: [
      "Read merge metadata",
      "Group release notes",
      "Snapshot the output",
      "Integrate the generator",
    ],
    done: 4,
    files: [
      ["release/changelog.ts", "Group merged changes by release label."],
      ["release/template.md", "Reserve a section for migration notes."],
    ],
    checks: [["Snapshots", "16 release fixtures matched", "pass"]],
  },
  "FB-1027": {
    brief:
      "The editor now reuses measured glyph widths between renders. A font or zoom change clears the cached metrics.",
    question: "How much did repeat layout improve?",
    answer:
      "The sample document dropped from 18 ms to 7 ms on repeat layout. Font changes and display scaling still trigger a fresh measurement.",
    plan: [
      "Profile text layout",
      "Cache glyph widths",
      "Test cache invalidation",
      "Integrate the change",
    ],
    done: 4,
    files: [
      ["src/text/metrics.ts", "Key the cache by font, size and scale."],
      ["src/text/layout.ts", "Reuse measured widths when the style matches."],
    ],
    checks: [
      ["Zoom changes", "9 passed", "pass"],
      ["Font fallback", "6 passed", "pass"],
    ],
  },
  "FB-1033": {
    brief: "The removal stopped after the compatibility audit. No removal patch was merged.",
    question: "Why was the job cancelled?",
    answer:
      "Two supported clients still depend on the legacy adapter. The team deferred removal until those clients have migrated.",
    plan: [
      "Audit client compatibility",
      "Migrate remaining clients",
      "Remove the adapter",
      "Verify sync",
    ],
    done: 1,
    files: [
      ["src/sync/legacy.ts", "Retained for two supported clients."],
      ["src/sync/clients.ts", "Track the client versions still using legacy sync."],
    ],
  },
};

export function storyFor(job: Job): Story {
  const story = stories[job.id]!;
  if (job.id !== "FB-1047" || !job.toolDecision) return story;
  const allowed = job.toolDecision === "allowed";
  return {
    ...story,
    done: allowed ? 2 : 1,
    plan: story.plan.map((step, index) =>
      index === 1
        ? allowed
          ? "Use toml_edit for comments"
          : "Find a writer using existing dependencies"
        : step,
    ),
    files: story.files.map(([file, note]) => [
      file,
      file === "Cargo.toml"
        ? allowed
          ? "Approved toml_edit for this migration."
          : "Keep the existing dependencies."
        : note,
    ]),
  };
}

export type ChatRun = Pick<
  Agent,
  "id" | "name" | "job" | "status" | "telemetry" | "lastActivity"
> & { discussion?: boolean };

// A job discussion can reference saved evidence even without a running process.
// Keep these out of the Agents list and out of the factory's live metrics.
export function chatRuns(job: Job): ChatRun[] {
  const observed = agents.filter((run) => run.job === job.id && run.project === job.project);
  if (observed.length) return observed;
  return [
    {
      id: job.agent,
      name: agentName(job.agent),
      job: job.id,
      status: "idle",
      telemetry: "healthy",
      lastActivity: job.title,
      discussion: true,
    },
  ];
}
