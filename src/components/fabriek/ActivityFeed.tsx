import { FabHeader } from "./DashboardFab";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  useMobileNavigation,
  ProjectSelect,
  useProjectScope,
  useScreenState,
} from "./mobile-navigation";
import {
  CheckCheck,
  GitMerge,
  Gavel,
  KeyRound,
  MessageSquareWarning,
  MoveRight,
  SignalLow,
  StickyNote,
  TestTube2,
  type LucideIcon,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useFabriek } from "@/lib/fabriek/store";
import type { ActivityEvent } from "@/lib/fabriek/data";
import { EmptyState, LoadingRows } from "./StateViews";

const kindIcon: Record<ActivityEvent["kind"], LucideIcon> = {
  stage: MoveRight,
  review: MessageSquareWarning,
  permission: KeyRound,
  decision: Gavel,
  test: TestTube2,
  telemetry: SignalLow,
  integration: GitMerge,
  note: StickyNote,
};

export function ActivityList({ limit }: { limit?: number }) {
  const { activity, openJob, sim } = useFabriek();
  const mobile = useIsMobile();
  if (mobile && !limit && sim !== "loading") return <GroupedActivity />;
  if (sim === "loading") return <LoadingRows rows={6} />;
  const items = limit ? activity.slice(0, limit) : activity;
  if (items.length === 0)
    return (
      <EmptyState
        title="No activity yet"
        body="Events from agents and stations will stream in here."
      />
    );
  return (
    <ol className="divide-y">
      {items.map((e) => {
        const Icon = kindIcon[e.kind];
        return (
          <li key={e.id} className="flex gap-3 px-4 py-2.5">
            <span className="w-10 shrink-0 pt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
              {e.time}
            </span>
            <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded bg-secondary text-secondary-foreground">
              <Icon className="size-3" aria-hidden="true" />
            </span>
            <p className="min-w-0 text-[13px] leading-snug">
              <span className="font-semibold">{e.actor}</span>{" "}
              <span className="text-foreground/85">{e.text}</span>
              {e.jobId && (
                <>
                  {" "}
                  <button
                    onClick={() => openJob(e.jobId!)}
                    className="font-mono text-[11px] text-primary underline-offset-2 hover:underline"
                  >
                    {e.jobId}
                  </button>
                </>
              )}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

export function ActivityPanel() {
  return (
    <section className="panel flex flex-col" aria-labelledby="activity-title">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h2 id="activity-title" className="flex items-center gap-2 text-base font-semibold">
          <CheckCheck className="size-4 text-structure" aria-hidden="true" />
          Recent activity
        </h2>
        <Link to="/activity" className="text-xs font-medium text-primary hover:underline">
          View all
        </Link>
      </div>
      <ActivityList limit={8} />
    </section>
  );
}

function GroupedActivity() {
  const { activity, jobs, projectName, openJob } = useFabriek();
  const { href } = useMobileNavigation();
  const [scope, setScope] = useProjectScope(
    href.includes("?") ? null : "activity.scope",
    new URLSearchParams(href.split("?")[1]).get("project") ?? "all",
  );
  const [expanded, setExpanded] = useScreenState<string[]>(
    href.includes("?") ? null : "activity.expanded",
    [],
  );
  const groups = new Map<string, ActivityEvent[]>();
  // The store prepends new events. Insertion order also orders the groups.
  for (const event of activity) {
    const job = jobs.find((j) => j.id === event.jobId);
    if (scope !== "all" && job?.project !== scope) continue;
    const key = event.jobId ?? event.id;
    const group = groups.get(key) ?? [];
    group.push(event);
    groups.set(key, group);
  }
  return (
    <div className="space-y-3">
      <FabHeader pose={groups.size ? "working" : "idle"}>
        <ProjectSelect value={scope} onChange={setScope} />
      </FabHeader>
      {!groups.size && <EmptyState title="No activity yet" />}
      {Array.from(groups, ([key, events]) => {
        const job = jobs.find((j) => j.id === key);
        const open = expanded.includes(key);
        return (
          <article className="mobile-list text-sm" key={key}>
            {events.slice(0, open ? events.length : 1).map((e, i) => {
              const Icon = kindIcon[e.kind];
              const content = (
                <>
                  {i === 0 && job && (
                    <>
                      <span className="text-primary text-xs font-medium">
                        {job.id} · {projectName(job.project)}
                      </span>
                      <strong className="block my-1 text-[15px]">{job.title}</strong>
                    </>
                  )}
                  <span className="flex items-center gap-1.5 my-1 text-xs text-muted-foreground">
                    <Icon size={14} />
                    {e.actor}
                    <time className="ml-auto">{e.time}</time>
                  </span>
                  <span>{e.text}</span>
                </>
              );
              return job ? (
                <button
                  key={e.id}
                  className="w-full text-left p-3.5"
                  onClick={() => openJob(job.id)}
                >
                  {content}
                </button>
              ) : (
                <div className="p-3.5" key={e.id}>
                  {content}
                </div>
              );
            })}
            {events.length > 1 && (
              <button
                aria-expanded={open}
                className="w-full min-h-11 text-xs text-primary"
                onClick={() =>
                  setExpanded(open ? expanded.filter((k) => k !== key) : [...expanded, key])
                }
              >
                {open ? "Hide earlier events" : "Show earlier events (" + (events.length - 1) + ")"}
              </button>
            )}
          </article>
        );
      })}
    </div>
  );
}
