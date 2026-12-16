import type { Agent } from "./data";
import type { PullRequest } from "./project-prs";
import type { SimState, useFabriek } from "./store";

type Snapshot = Pick<ReturnType<typeof useFabriek>, "sim" | "jobs" | "lines" | "isSnoozed">;

export function simulationPose(sim: SimState) {
  if (sim === "disconnected") return "disconnected";
  if (sim === "stale") return "warning";
  if (sim === "loading") return "thinking";
  if (sim === "empty") return "welcome";
  return undefined;
}

// The dashboards supply all jobs. Filtered lists supply just their displayed rows.
export function fabStatus({ sim, jobs, lines, isSnoozed }: Snapshot, projectId?: string) {
  const simulated = simulationPose(sim);
  if (simulated) return simulated;
  const line = projectId ? lines[projectId] : undefined;
  if (line?.settings.paused) return "sleeping";
  if (line?.held) return "blocked";

  const active = jobs.filter(
    (j) =>
      (!projectId || j.project === projectId) &&
      j.lifecycle !== "completed" &&
      j.lifecycle !== "cancelled",
  );
  // The portfolio reports the aggregate block count. Inside a project
  // a failed check is more useful than just showing the lock.
  if (projectId && active.some((j) => j.attention?.kind === "failing")) return "error";
  if (active.some((j) => j.work === "blocked")) return "blocked";
  const actionable = active.filter((j) => j.attention && !isSnoozed(j.id));
  if (actionable.some((j) => j.attention?.kind === "stale" || j.attention?.kind === "renewal"))
    return "warning";
  if (
    actionable.some((j) => j.attention?.kind === "permission" || j.attention?.kind === "decision")
  )
    return "attention";
  if (active.some((j) => j.work === "running")) return "working";
  return active.length ? "waiting" : "idle";
}

export function runPose(runs: Agent[]) {
  if (runs.some((r) => r.status === "unknown" || r.telemetry === "stale")) return "warning";
  if (runs.some((r) => r.status === "waiting")) return "waiting";
  return runs.some((r) => r.status === "working") ? "working" : "idle";
}

export function reviewPose(pr: PullRequest) {
  if (pr.ci === "Failed") return "error";
  if (pr.state === "Over size limit") return "blocked";
  if (pr.ci === "Pending") return "working";
  if (pr.state === "Ready to merge") return "happy";
  return pr.state === "Draft" ? "waiting" : "attention";
}

export type FabPose = ReturnType<typeof fabStatus> | "happy" | "celebrating";
