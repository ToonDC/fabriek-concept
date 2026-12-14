import { describe, it, expect } from "vitest";
import { changesFor, worktrees, splitLines } from "@/lib/fabriek/worktrees";
import { pullRequests, saveCodeThread, updateReadiness } from "@/lib/fabriek/project-prs";

describe("Worktree comparisons", () => {
  it("applies only the checked edits even when commits touch the same file", () => {
    const tree = worktrees["gh-482"]!;
    const selected = changesFor(tree, ["c109f45", "e7a28d1"]);
    expect(selected.map((f) => f.path)).toEqual(["src/sync/worker.ts", "src/sync/worker.test.ts"]);
    expect(selected[0]!.after).toContain("maxAttempts: 3");
    expect(selected[0]!.after).not.toContain("attempts: job.attempts");
    expect(changesFor(tree, [])).toEqual([]);
  });
  it("reconstructs both sides for every sample selection and matches full PR snapshots", () => {
    for (const pr of pullRequests) {
      const tree = worktrees[pr.id]!;
      expect(changesFor(tree)).toEqual(pr.files);
      for (let mask = 1; mask < 2 ** tree.commits.length; mask++) {
        const selected = tree.commits.filter((_, i) => mask & (1 << i)).map((c) => c.sha);
        const files = changesFor(tree, selected);
        expect(files.length).toBeGreaterThan(0);
        for (const file of files) {
          const rows = splitLines(file.lines);
          expect(rows.flatMap((r) => (r.left ? [r.left.text] : [])).join("\n")).toEqual(
            file.before,
          );
          expect(rows.flatMap((r) => (r.right ? [r.right.text] : [])).join("\n")).toEqual(
            file.after,
          );
          expect(file.lines.filter((l) => l.oldLine === null)).toHaveLength(file.added);
          expect(file.lines.filter((l) => l.newLine === null)).toHaveLength(file.removed);
        }
      }
    }
  });
});

it("tracks code discussions through resolution, reopening and deletion", () => {
  const ready = pullRequests.find((pr) => pr.state === "Ready to merge")!;
  const thread = {
    id: "test",
    path: ready.files[0]!.path,
    side: "before" as const,
    commits: [worktrees[ready.id]!.commits[0]!.sha],
    start: 1,
    end: 2,
    resolved: false,
    comments: [{ id: "first", author: "You", body: "Why?", time: "Now" }],
  };
  const opened = updateReadiness(saveCodeThread(ready, thread));
  expect(opened.state).toBe("Pending reviews");
  const closed = updateReadiness(saveCodeThread(opened, { ...thread, resolved: true }));
  expect(closed.state).toBe("Ready to merge");
  expect(closed.resolvedComments).toEqual([{ ...thread, resolved: true }]);
  const reopened = saveCodeThread(closed, thread);
  expect(reopened.comments).toEqual([thread]);
  expect(reopened.resolvedComments).toHaveLength(0);
  expect(saveCodeThread(reopened, { ...thread, comments: [] }).comments).toHaveLength(0);
});
