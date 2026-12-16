import type { useFabriek } from "./store";

type Snapshot = Pick<ReturnType<typeof useFabriek>, "sim" | "jobs" | "lines" | "isSnoozed">;

// Use the full job list. A station selection or a previous project filter
// must not change the meaning of either dashboard's summary.
export function fabStatus({ sim, jobs, lines, isSnoozed }: Snapshot, projectId?: string) {
  if (sim === "disconnected") return "disconnected";
  if (sim === "stale") return "warning";
  if (sim === "loading") return "thinking";
  if (sim === "empty") return "welcome";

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
