import { diffArrays } from "diff";

// Each sample commit owns independent edits so any subset can be previewed
// against the same main snapshot, without invoking Git or writing to disk.
interface Edit {
  path: string;
  before: string;
  after: string;
}
export interface Commit {
  sha: string;
  title: string;
  author: string;
  edits: Edit[];
}
export interface Worktree {
  branch: string;
  main: Record<string, string>;
  commits: Commit[];
}
export interface DiffLine {
  text: string;
  oldLine: number | null;
  newLine: number | null;
}
export interface FileChange {
  path: string;
  before: string;
  after: string;
  lines: DiffLine[];
  added: number;
  removed: number;
}

export function changesFor(
  tree: Worktree,
  selected = tree.commits.map((c) => c.sha),
): FileChange[] {
  const files = { ...tree.main };
  const selection = new Set(selected);
  for (const commit of tree.commits) {
    if (!selection.has(commit.sha)) continue;
    for (const { path, before, after } of commit.edits) {
      const source = files[path] ?? "";
      if (before ? !source.includes(before) : !!source)
        throw new Error(`Invalid sample edit in ${commit.sha} for ${path}`);
      files[path] = source.replace(before, () => after);
    }
  }
  return Object.entries(files).flatMap(([path, after]) => {
    const before = tree.main[path] ?? "";
    if (before === after) return [];
    let oldLine = 0,
      newLine = 0,
      added = 0,
      removed = 0;
    const lines = diffArrays(
      before ? before.split("\n") : [],
      after ? after.split("\n") : [],
    ).flatMap((chunk) => {
      if (chunk.added) added += chunk.value.length;
      if (chunk.removed) removed += chunk.value.length;
      return chunk.value.map((text) => ({
        text,
        oldLine: chunk.added ? null : ++oldLine,
        newLine: chunk.removed ? null : ++newLine,
      }));
    });
    return [{ path, before, after, added, removed, lines }];
  });
}

export function splitLines(lines: DiffLine[]) {
  const rows: { left?: DiffLine | undefined; right?: DiffLine | undefined }[] = [];
  let left: DiffLine[] = [],
    right: DiffLine[] = [];
  function flush() {
    for (let i = 0; i < Math.max(left.length, right.length); i++)
      rows.push({ left: left[i], right: right[i] });
    left = [];
    right = [];
  }
  for (const line of lines) {
    if (line.oldLine === null) right.push(line);
    else if (line.newLine === null) left.push(line);
    else {
      flush();
      rows.push({ left: line, right: line });
    }
  }
  flush();
  return rows;
}

const edit = (path: string, before: string, after: string): Edit => ({ path, before, after });
const add = (path: string, after: string) => edit(path, "", after);
const commit = (sha: string, title: string, author: string, ...edits: Edit[]): Commit => ({
  sha,
  title,
  author,
  edits,
});
const worker = "src/sync/worker.ts";
const tokens = "src/charts/tokens.css";
const session = "src/auth/session.ts";
const quickstart = "docs/quickstart.md";
const cache = "src/search/cache.ts";
const nav = "src/navigation.ts";
const manifest = "src/plugins/manifest.ts";
const rotate = "src/keys/rotate.ts";

export const worktrees: Record<string, Worktree> = {
  "gh-482": {
    branch: "fix/sync-retry-budget",
    main: {
      [worker]: `import { retry } from "./retry"
import type { SyncJob } from "./types"

export async function sync(job: SyncJob) {
  const startedAt = Date.now()
  const result = await retry(job)

  return {
    id: job.id,
    elapsed: Date.now() - startedAt,
    result,
  }
}`,
    },
    commits: [
      commit(
        "e7a28d1",
        "Limit retries to three attempts",
        "Forge-4",
        edit(
          worker,
          "  const result = await retry(job)",
          `  const result = await retry(job, {
    maxAttempts: 3,
    backoffCap: 30_000,
  })`,
        ),
      ),
      commit(
        "3ca8b21",
        "Track attempts in sync results",
        "Forge-4",
        edit(worker, "    result,", "    attempts: job.attempts,\n    result,"),
        add(
          "src/sync/metrics.ts",
          `import type { SyncResult } from "./types"

export function recordAttempts(result: SyncResult) {
  return {
    name: "sync.attempts",
    value: result.attempts,
  }
}`,
        ),
      ),
      commit(
        "c109f45",
        "Test the retry boundary",
        "Tessel",
        add(
          "src/sync/worker.test.ts",
          `import { expect, it } from "vitest"
import { sync } from "./worker"
import { failingJob } from "./fixtures"

it("stops after three attempts", async () => {
  const job = failingJob()
  await expect(sync(job)).rejects.toThrow()
  expect(job.attempts).toBe(3)
})`,
        ),
      ),
    ],
  },
  "gh-117": {
    branch: "ui/chart-tokens",
    main: {
      [tokens]: `.chart {
  --surface: #ffffff;
  --warning: #ffcc00;
  --label: #232326;
}

.chart .axis {
  color: var(--label);
}`,
    },
    commits: [
      commit(
        "aa216bd",
        "Use accessible warning colors",
        "Pixel",
        edit(tokens, "#ffcc00", "var(--color-warning-accessible)"),
      ),
      commit(
        "b98ce14",
        "Use theme-aware chart surfaces",
        "Pixel",
        edit(tokens, "#ffffff", "var(--surface-card)"),
        edit(tokens, "#232326", "var(--foreground)"),
      ),
    ],
  },
  "gh-903": {
    branch: "refactor/session-api",
    main: {
      [session]: `import { unauthorized } from "./response"
import { readLegacySession } from "./legacy"

export async function requireUser(request: Request) {
  const session = readLegacySession(request)
  return session.user
}`,
    },
    commits: [
      commit(
        "d9616c4",
        "Read sessions from the new API",
        "Forge-2",
        edit(
          session,
          'import { readLegacySession } from "./legacy"',
          'import { sessionAPI } from "./api"',
        ),
        edit(session, "readLegacySession(request)", "await sessionAPI.verify(request)"),
      ),
      commit(
        "deb83a0",
        "Handle missing sessions",
        "Forge-2",
        edit(
          session,
          "  return session.user",
          "  if (!session) return unauthorized()\n  return session.user",
        ),
      ),
      commit(
        "aac907f",
        "Cover expired sessions",
        "Tessel",
        add(
          "src/auth/session.test.ts",
          `import { expect, it } from "vitest"
import { verify } from "./api"
import { expiredSession } from "./fixtures"

it("rejects expired sessions", async () => {
  expect(await verify(expiredSession)).toBeNull()
})`,
        ),
      ),
    ],
  },
  "gh-56": {
    branch: "docs/cli-quickstart",
    main: { [quickstart]: "# CLI quickstart\n\nInstall the CLI to get started." },
    commits: [
      commit(
        "f7202dd",
        "Explain how to start a worker",
        "Scribe",
        edit(
          quickstart,
          "Install the CLI to get started.",
          `## Start your first worker

After installing the CLI, run:

    fabriek start --project ./example`,
        ),
      ),
      commit(
        "7fca01e",
        "Add a sample project",
        "Scribe",
        add("example/README.md", "# Sample project\n\nUse this folder with the CLI quickstart."),
      ),
    ],
  },
  "gh-910": {
    branch: "perf/index-snapshots",
    main: {
      [cache]: `import { buildIndex } from "./index"

export function snapshot(workspace: Workspace) {
  return buildIndex(workspace)
}`,
    },
    commits: [
      commit(
        "284ce75",
        "Cache snapshots per workspace",
        "Forge-2",
        edit(
          cache,
          "export function",
          `const snapshotCache = new SnapshotCache()

export function`,
        ),
        edit(
          cache,
          "  return buildIndex(workspace)",
          `  return snapshotCache.getOrCreate(
    workspace.id,
    () => buildIndex(workspace),
  )`,
        ),
      ),
      commit(
        "c944102",
        "Verify repeat reads",
        "Tessel",
        add(
          "src/search/cache.test.ts",
          `it("reuses the index", () => {
  expect(snapshot(workspace)).toBe(snapshot(workspace))
})`,
        ),
      ),
    ],
  },
  "gh-72": {
    branch: "docs/section-navigation",
    main: {
      [nav]: `import { sections } from "./sections"

export function getNavigation() {
  const navigation = [...sections]
  return navigation
}`,
    },
    commits: [
      commit(
        "b1fea20",
        "Order navigation by section",
        "Scribe",
        edit(
          nav,
          "  return navigation",
          `  navigation.sort(bySectionOrder)
  return navigation`,
        ),
      ),
      commit(
        "6115c19",
        "Hide draft sections",
        "Scribe",
        edit(nav, "[...sections]", "sections.filter(section => !section.draft)"),
      ),
    ],
  },
  "gh-911": {
    branch: "feat/search-follow-up",
    main: {},
    commits: [
      commit(
        "9213abe",
        "Add search hints",
        "Pixel",
        add("src/search/hints.ts", 'export const hint = "Search every workspace file"'),
      ),
      commit(
        "da126cc",
        "Document search shortcuts",
        "Scribe",
        add("docs/search.md", "# Workspace search\n\nPress Cmd + K to search."),
      ),
    ],
  },
  "gh-483": {
    branch: "feat/validate-manifest",
    main: {
      [manifest]: `import { read } from "./files"

export function loadManifest(path: string) {
  const manifest = read(path)
  return manifest
}`,
    },
    commits: [
      commit(
        "14a29b3",
        "Parse manifests against the schema",
        "Forge-4",
        edit(manifest, "import { read }", 'import { schema } from "./schema"\nimport { read }'),
        edit(manifest, "  return manifest", "  return schema.parse(manifest)"),
      ),
      commit(
        "1da34db",
        "Reject incomplete manifests",
        "Tessel",
        add(
          "src/plugins/manifest.test.ts",
          `it("requires a plugin name", () => {
  expect(() => loadManifest("empty.json")).toThrow()
})`,
        ),
      ),
    ],
  },
  "gh-118": {
    branch: "ui/offline-banner",
    main: { "src/banner.css": ".banner {\n  padding: 8px;\n  color: inherit;\n}" },
    commits: [
      commit(
        "27be881",
        "Adjust banner spacing",
        "Pixel",
        edit("src/banner.css", "padding: 8px", "padding: 8px 16px"),
      ),
      commit(
        "701458a",
        "Set the offline text color",
        "Pixel",
        edit("src/banner.css", "color: inherit", "color: var(--warning)"),
      ),
    ],
  },
  "gh-119": {
    branch: "feat/rotation-preview",
    main: {
      [rotate]: `export async function rotate(previousKey, nextKey) {
  await retire(previousKey)
  return nextKey.id
}`,
    },
    commits: [
      commit(
        "16407b1",
        "Verify the replacement before retirement",
        "Forge-2",
        edit(
          rotate,
          "  await retire(previousKey)",
          "  await verifyReplacement(nextKey)\n  await retire(previousKey)",
        ),
      ),
      commit(
        "88de04a",
        "Return a rotation receipt",
        "Forge-2",
        edit(rotate, "  return nextKey.id", "  return { id: nextKey.id, completedAt: Date.now() }"),
      ),
    ],
  },
};
