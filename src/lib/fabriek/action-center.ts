import { pullRequests, type PullRequest } from "./project-prs";
import type { Job, Project } from "./data";
import { externalItems } from "./external";

export type QueueLane = "Do next" | "Waiting on others" | "Ready to merge";
export type SnoozeMode = "hour" | "tomorrow" | "change";
export interface Snooze {
  until: number | null;
  version: string;
}
export const dependencies = [
  { from: "FB-1047", to: "FB-1045" },
  { from: "FB-1047", to: "FB-1044" },
  { from: "FB-1044", to: "FB-1051" },
  { from: "FB-1042", to: "FB-1050" },
  { from: "FB-1046", to: "FB-1029" },
];

function unfinished(job: Job) {
  return job.lifecycle !== "completed" && job.lifecycle !== "cancelled";
}
export function prerequisites(id: string, jobs: Job[]) {
  return jobs.filter(
    (j) => unfinished(j) && dependencies.some((e) => e.to === id && e.from === j.id),
  );
}
export function downstream(id: string, jobs: Job[]): Job[] {
  const seen = new Set([id]);
  const visit = (parent: string) => {
    for (const job of jobs) {
      if (
        !seen.has(job.id) &&
        unfinished(job) &&
        dependencies.some((e) => e.from === parent && e.to === job.id)
      ) {
        seen.add(job.id);
        visit(job.id);
      }
    }
  };
  visit(id);
  return jobs.filter((j) => j.id !== id && seen.has(j.id));
}
export const impactLabel = (count: number) => `Unblocks ${count} ${count === 1 ? "task" : "tasks"}`;
export function snoozeDeadline(mode: SnoozeMode, now: number) {
  if (mode === "change") return null;
  if (mode === "hour") return now + 3_600_000;
  const date = new Date(now);
  date.setHours(9, 0, 0, 0);
  date.setDate(date.getDate() + 1);
  return date.getTime();
}
export function isSnoozeActive(snooze: Snooze | undefined, version: string, now: number) {
  return !!snooze && (snooze.until === null ? snooze.version === version : now < snooze.until);
}
export function itemVersion(id: string, jobs: Job[], revisions: Record<string, number>) {
  const job = jobs.find((j) => j.id === id);
  return job
    ? `${job.lifecycle}:${job.work}:${job.attention?.kind}:${job.updated}:${revisions[id] ?? 0}`
    : `${id}:${revisions[id] ?? 0}`;
}
export interface ActionItem {
  id: string;
  project: string;
  title: string;
  source: "Fabriek" | "herdr" | "GitHub";
  lane: QueueLane;
  reason: string;
  rank: number;
  blocked?: boolean;
  kind: "job" | "pr" | "agent";
}
export function buildQueue(
  jobs: Job[],
  projects: Project[],
  prs: PullRequest[] = pullRequests,
): ActionItem[] {
  const exists = (id: string) => projects.some((p) => p.id === id);
  const items: ActionItem[] = jobs
    .filter(
      (j) =>
        exists(j.project) &&
        j.attention &&
        j.lifecycle !== "completed" &&
        j.lifecycle !== "cancelled",
    )
    .map((j) => {
      const impact = downstream(j.id, jobs).length;
      const blockers = prerequisites(j.id, jobs);
      const waiting =
        blockers.length > 0 || j.attention?.kind === "stale" || j.attention?.kind === "changes";
      const reason =
        j.attention?.kind === "permission"
          ? "Review the tool request so the worker can continue"
          : j.attention?.reason;
      const context = blockers.length
        ? "Blocked by " + blockers.map((b) => b.id).join(", ")
        : impact
          ? impactLabel(impact)
          : null;
      return {
        id: j.id,
        project: j.project,
        title: j.title,
        source: "Fabriek",
        blocked: j.work === "blocked" || j.attention?.kind === "permission",
        lane: waiting ? "Waiting on others" : "Do next",
        reason: [reason, context].filter(Boolean).join(" · "),
        rank: waiting
          ? 10
          : (j.attention?.kind === "permission" ? 100 : j.work === "blocked" ? 80 : 60) + impact,
        kind: "job",
      };
    });
  for (const e of externalItems.filter((e) => e.source === "herdr")) {
    const project = e.id === "herdr-w1p2" ? "ledger" : e.id === "herdr-w2p1" ? "atlas" : "beacon";
    if (exists(project))
      items.push({
        id: e.id,
        project,
        title: e.title,
        source: "herdr",
        blocked: e.kind === "herdr-blocked",
        lane: e.kind === "herdr-unknown" ? "Waiting on others" : "Do next",
        reason:
          e.kind === "herdr-blocked"
            ? "Answer the permission prompt so the worker can continue."
            : e.kind === "herdr-done"
              ? "Check the finished work before giving the worker its next task."
              : "Verify the worker’s state; completion is not confirmed.",
        rank: e.kind === "herdr-blocked" ? 90 : 20,
        kind: "agent",
      });
  }

  for (const pr of prs.filter((p) => exists(p.project) && p.state !== "Draft")) {
    const ready = pr.state === "Ready to merge";
    const failed = pr.ci === "Failed";
    const count = pr.comments.length;
    const requested = pr.reviewers.includes("You · review requested");
    const issues = [
      pr.sizeLimit && "Split this PR to stay within " + pr.sizeLimit + " changed lines",
      failed && "Fix failing CI before merge",
      count && `${count} unresolved ${count === 1 ? "comment" : "comments"}`,
      requested && "Your review is required",
    ].filter(Boolean);
    const waiting =
      pr.ci === "Pending"
        ? "Waiting for CI to finish"
        : pr.reviewers.some((r) => r.endsWith("· changes requested"))
          ? "Waiting for requested changes"
          : "Waiting for reviewers to respond";
    items.push({
      id: pr.id,
      project: pr.project,
      title: `${pr.ref} ${pr.title}`,
      source: "GitHub",
      lane: ready ? "Ready to merge" : issues.length ? "Do next" : "Waiting on others",
      reason: ready
        ? "CI passed, reviewers approved, and no open comments."
        : issues.join(" · ") || waiting,
      rank: failed ? 75 : 40,
      kind: "pr",
    });
  }
  return items.sort((a, b) => b.rank - a.rank || a.id.localeCompare(b.id));
}

export function attentionCount(items: ActionItem[]) {
  return new Set(items.filter((item) => item.lane !== "Waiting on others").map((item) => item.id))
    .size;
}
