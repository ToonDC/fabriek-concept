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
  if (sim === "loading") return <LoadingRows rows={6} />;
  const items = limit ? activity.slice(0, limit) : activity;
  if (items.length === 0)
    return <EmptyState title="No activity yet" body="Events from agents and stations will stream in here." />;
  return (
    <ol className="divide-y">
      {items.map((e) => {
        const Icon = kindIcon[e.kind];
        return (
          <li key={e.id} className="flex gap-3 px-4 py-2.5">
            <span className="w-10 shrink-0 pt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">{e.time}</span>
            <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded bg-secondary text-secondary-foreground">
              <Icon className="size-3" aria-hidden="true" />
            </span>
            <p className="min-w-0 text-[13px] leading-snug">
              <span className="font-semibold">{e.actor}</span> <span className="text-foreground/85">{e.text}</span>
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
