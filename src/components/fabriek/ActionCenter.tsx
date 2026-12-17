import { useState } from "react";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  GitPullRequest,
  ListChecks,
  Sparkles,
  AlarmClock,
} from "lucide-react";
import { useFabriek } from "@/lib/fabriek/store";
import { type QueueLane } from "@/lib/fabriek/action-center";
import { Button } from "@/components/ui/button";
import { SnoozeControl, SampleUpdate } from "./SnoozeControl";
import { cn } from "@/lib/utils";
import { LoadingRows } from "./StateViews";

export function RecentChanges() {
  const { changes, markChangesSeen, projectName, openAction: open } = useFabriek();
  const completed = changes.filter((c) => c.completed).length;
  const ready = changes.filter((c) => c.kind === "pr").length;
  const blocked = changes.length - ready - completed;
  return (
    <section
      aria-label="Since you last checked"
      className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2"
    >
      <details className="group min-w-0 flex-1">
        <summary className="flex min-h-8 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 text-xs [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles className="size-4 text-primary" />
            Since you last checked
          </span>
          {changes.length ? (
            <>
              <span className="font-medium text-danger">{blocked} blocked workers</span>
              <span className="font-medium text-success">{ready} ready to merge</span>
              <span className="text-muted-foreground">{completed} completed</span>
              <ChevronDown className="size-3.5 group-open:rotate-180" />
            </>
          ) : (
            <span className="text-muted-foreground">You’re caught up.</span>
          )}
        </summary>
        {changes.length > 0 && (
          <ul className="mt-2 space-y-2 border-t pt-2">
            {changes.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => open(c)}
                  className={cn(
                    "block text-left text-xs hover:underline",
                    c.completed ? "text-muted-foreground" : "font-medium",
                  )}
                >
                  {projectName(c.project)} · {c.title}
                  <span className="block text-[11px] font-normal text-muted-foreground">
                    {c.detail}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </details>
      {changes.length > 0 && (
        <Button size="sm" variant="ghost" className="px-1.5 text-primary" onClick={markChangesSeen}>
          <CheckCircle2 />
          Mark as checked
        </Button>
      )}
    </section>
  );
}

function Snoozed() {
  const { snoozedItems, snoozes, previewTomorrow, projectName, openAction: open } = useFabriek();
  if (!snoozedItems.length) return null;
  return (
    <details className="group border-t bg-muted/40 px-4 py-2">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-medium text-muted-foreground [&::-webkit-details-marker]:hidden">
        <AlarmClock className="size-4" />
        Snoozed · {snoozedItems.length}
        <ChevronDown className="size-3 group-open:rotate-180" />
      </summary>
      <ul className="divide-y">
        {snoozedItems.map((i) => {
          const until = snoozes[i.id]?.until;
          return (
            <li
              key={i.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
            >
              <button
                className="min-w-0 flex-1 basis-52 text-left hover:underline"
                onClick={() => open(i)}
              >
                {i.title}
                <span className="block text-muted-foreground">
                  {projectName(i.project)} ·{" "}
                  {until
                    ? `Until ${new Date(until).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`
                    : "Until status changes"}
                </span>
              </button>
              <SnoozeControl id={i.id} title={i.title} />
              <SampleUpdate id={i.id} />
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-xs text-muted-foreground">
        Sample updates apply to this session only.
        <Button size="sm" variant="outline" onClick={previewTomorrow}>
          Preview tomorrow
        </Button>
      </div>
    </details>
  );
}

const lanes: QueueLane[] = ["Do next", "Waiting on others", "Ready to merge"];
const icons = { job: ListChecks, agent: Bot, pr: GitPullRequest };
export function ActionCenter() {
  const { queue, projectName, sim, openAction: open } = useFabriek();
  const [lane, setLane] = useState<QueueLane>("Do next");
  const [showAll, setShowAll] = useState(false);
  const items = queue.filter((i) => i.lane === lane);
  if (sim === "loading") return <LoadingRows rows={3} />;
  if (sim === "empty") return null;
  return (
    <div className="mb-6 space-y-3">
      <RecentChanges />
      <section
        className="overflow-hidden rounded-lg border bg-card"
        aria-label="Prioritized action queue"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
          <h2 className="px-1 font-semibold">Your next moves</h2>
          <div className="flex flex-wrap gap-1">
            {lanes.map((l) => (
              <Button
                key={l}
                size="sm"
                className="gap-1 px-1.5 text-[11px] sm:gap-1.5 sm:px-2 sm:text-xs"
                variant={lane === l ? "default" : "ghost"}
                aria-pressed={lane === l}
                onClick={() => {
                  setLane(l);
                  setShowAll(false);
                }}
              >
                {l}{" "}
                <span className="font-mono text-[11px] opacity-80">
                  {queue.filter((i) => i.lane === l).length}
                </span>
              </Button>
            ))}
          </div>
        </div>
        {!items.length ? (
          <p className="p-4 text-sm text-muted-foreground">All clear in this lane.</p>
        ) : (
          <ol className="divide-y">
            {(showAll ? items : items.slice(0, 4)).map((i) => {
              const Icon = icons[i.kind];
              return (
                <li
                  key={i.id}
                  aria-label={`Action ${i.id}`}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-muted/30"
                >
                  <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
                    <span
                      className={cn(
                        "mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg",
                        lane === "Ready to merge"
                          ? "bg-success-soft text-success"
                          : i.blocked
                            ? "bg-warning-soft text-warning"
                            : "bg-secondary text-secondary-foreground",
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <button
                          onClick={() => open(i)}
                          className="text-left text-sm font-semibold hover:text-primary hover:underline"
                        >
                          {i.title}
                        </button>
                        <span className="text-[11px] text-muted-foreground">
                          {projectName(i.project)} · {i.source}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">{i.reason}</p>
                    </div>
                  </div>
                  <div className="ml-auto flex items-center gap-1">
                    <SnoozeControl compact id={i.id} title={i.title} />
                    <Button size="sm" variant="outline" className="w-28" onClick={() => open(i)}>
                      {i.kind === "job"
                        ? "View task"
                        : i.kind === "pr"
                          ? "Review PR"
                          : "View worker"}
                      <ArrowRight />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        {items.length > 4 && (
          <Button
            className="w-full rounded-none border-t text-primary"
            variant="ghost"
            size="sm"
            aria-expanded={showAll}
            onClick={() => setShowAll(!showAll)}
          >
            {showAll ? "Show fewer actions" : `Show all ${items.length} actions`}
            <ChevronDown className={showAll ? "rotate-180" : ""} />
          </Button>
        )}
        <Snoozed />
      </section>
    </div>
  );
}
