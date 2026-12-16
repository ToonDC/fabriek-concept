import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useFabriek } from "@/lib/fabriek/store";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { fabStatus, simulationPose, type FabPose } from "@/lib/fabriek/fab-status";

const preference = "(prefers-reduced-motion: reduce)";
function subscribe(listener: () => void) {
  const media = window.matchMedia(preference);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}
const reduced = () => window.matchMedia(preference).matches;

function useReaction(projectId?: string) {
  const { jobs, sim, decisions, projects } = useFabriek();
  const scoped = projectId ? jobs.filter((j) => j.project === projectId) : jobs;
  const approved = scoped.filter((j) => decisions[j.id]?.kind === "approved").length;
  const integrated = scoped.filter((j) => j.integration === "integrated").length;
  const count = projects.length;
  const [reaction, setReaction] = useState<"happy" | "celebrating" | "welcome">();
  const last = useRef({ approved, integrated, count, sim, projectId });
  useEffect(() => {
    const before = last.current;
    last.current = { approved, integrated, count, sim, projectId };
    const event =
      sim !== "live" || before.sim !== "live" || before.projectId !== projectId
        ? undefined
        : integrated > before.integrated
          ? "celebrating"
          : approved > before.approved
            ? "happy"
            : !projectId && count > before.count
              ? "welcome"
              : undefined;
    setReaction(event);
    if (!event) return;
    const timeout = window.setTimeout(
      () => setReaction(undefined),
      event === "happy" ? 2000 : 3000,
    );
    return () => window.clearTimeout(timeout);
  }, [approved, integrated, count, sim, projectId]);
  return reaction;
}

export function DashboardFab({ projectId }: { projectId?: string }) {
  const store = useFabriek();
  const status = fabStatus(store, projectId);
  const reaction = useReaction(projectId);
  const held = projectId && store.lines[projectId]?.held;
  return <FabImage pose={status} reaction={held ? undefined : reaction} />;
}

// One shared position and pause control for screen-specific summaries.
export function FabHeader({
  pose,
  children,
  className,
}: {
  pose: FabPose;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("panel fab-summary fab-view", className)}>
      <div className="fab-header">
        {children}
        <FabImage pose={pose} />
      </div>
      <div className="factory-grid fab-ledge" aria-hidden="true" />
    </div>
  );
}

function FabImage({ pose, reaction }: { pose: FabPose; reaction?: FabPose | undefined }) {
  const { sim, fabPaused: paused, setFabPaused: setPaused } = useFabriek();
  const still =
    useSyncExternalStore(subscribe, reduced, () => true) ||
    sim === "stale" ||
    sim === "disconnected";
  const state = simulationPose(sim) ?? (reaction && !paused && !still ? reaction : pose);
  const src = "/fab/" + state + (paused || still ? "-still" : "") + ".webp";
  const label = "Fab · " + state;
  if (still)
    return (
      <span className="dashboard-fab" title={label}>
        <img width="208" height="208" alt={label} src={src} />
      </span>
    );
  const action = (paused ? "Resume " : "Pause ") + label;
  return (
    <button
      type="button"
      className="dashboard-fab"
      aria-label={action}
      title={action}
      onClick={() => setPaused(!paused)}
    >
      <img width="208" height="208" alt="" src={src} draggable={false} />
    </button>
  );
}
