import { useIsMobile } from "@/hooks/use-mobile";
import { useEffect } from "react";
import { Link } from "@tanstack/react-router";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Assignment } from "@/lib/fabriek/floor-agents";
import { Emblem } from "./agents/Emblem";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Clock3,
  GitBranch,
  Loader,
  PauseCircle,
  RefreshCcw,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useFabriek } from "@/lib/fabriek/store";
import {
  agentName,
  agents,
  jobDetails,
  lineColumns,
  stationName,
  stations,
  type Job,
  type Project,
  type StationId,
} from "@/lib/fabriek/data";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DashboardFab } from "./DashboardFab";

function ArmGlyph({ active, blocked }: { active: boolean; blocked: boolean }) {
  return (
    <svg viewBox="0 0 48 40" className="h-9 w-11" aria-hidden="true">
      <rect x="12" y="34" width="24" height="5" rx="1.5" className="fill-machine" opacity="0.9" />
      <circle
        cx="18"
        cy="36.5"
        r="1"
        className={blocked ? "fill-danger" : active ? "fill-success" : "fill-muted-foreground"}
      />
      <g className={active ? "arm-working" : undefined}>
        <path
          d="M24 34 L20 20 L32 10"
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-machine-accent"
        />
        <circle cx="20" cy="20" r="3" className="fill-machine" />
        <circle cx="24" cy="33" r="3" className="fill-machine" />
        <path
          d="M32 10 l5 -2 M32 10 l4 4"
          strokeWidth="2.2"
          strokeLinecap="round"
          className="stroke-machine"
        />
      </g>
    </svg>
  );
}

function compactDuration(minutes: number) {
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

function fullDuration(minutes: number) {
  if (minutes < 1) return "Less than a minute";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${hours} hr${rest ? ` ${rest} min` : ""}`;
}

function JobToken({ job, motion }: { job: Job; motion: boolean }) {
  const { openJob, projects } = useFabriek();
  const blocked = job.work === "blocked";
  const running = job.work === "running" && !blocked;
  const Icon = blocked ? AlertTriangle : running ? Loader : PauseCircle;
  const stateLabel = job.lineHold ? "Held" : blocked ? "Blocked" : running ? "Running" : "Idle";
  const timingLabel = job.lineHold ? "Queued" : stateLabel;
  const stateMinutes = job.stateMin ?? job.updatedMin;
  const agent = agents.find((a) => a.id === job.agent && a.job === job.id);
  const project = projects.find((p) => p.id === job.project);
  const branch = jobDetails[job.id]?.candidate?.branch ?? project?.branch ?? "Not available";
  const mobile = useIsMobile();
  const currentStations = job.stages.map(stationName).join(" + ");

  const timing = (
    <>
      <div className="mb-3">
        <div className="text-sm font-semibold">
          {timingLabel} for {fullDuration(stateMinutes)}
        </div>
        <div className="mt-0.5 truncate text-xs text-muted-foreground">{job.title}</div>
      </div>
      <dl className="space-y-2.5 text-xs">
        <div className="flex items-start gap-2">
          <Clock3 className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div>
            <dt className="text-muted-foreground">Current station</dt>
            <dd className="mt-0.5 font-medium">{currentStations}</dd>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Bot className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div>
            <dt className="text-muted-foreground">Worker</dt>
            <dd className="mt-0.5 font-medium">
              {agentName(job.agent)}
              {agent ? ` · ${agent.role}` : ""}
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <GitBranch
            className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <dt className="text-muted-foreground">Branch</dt>
            <dd className="mt-0.5 break-all font-mono text-[11px]">{branch}</dd>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <RefreshCcw
            className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <div>
            <dt className="text-muted-foreground">Last update</dt>
            <dd className="mt-0.5 font-medium">{job.updated}</dd>
          </div>
        </div>
      </dl>
    </>
  );
  if (mobile)
    return (
      <div
        className={cn(
          "flex items-center rounded-lg border-l-[3px] bg-muted/50",
          running
            ? "border-running"
            : blocked
              ? "border-danger bg-danger-soft/40"
              : "border-border",
        )}
      >
        <button
          className="flex-1 min-w-0 text-left p-2.5"
          aria-label={`Open ${job.id}: ${job.title}`}
          onClick={() => openJob(job.id)}
        >
          <span className="block text-xs text-muted-foreground">
            <span className="font-mono">{job.id}</span> · {agentName(job.agent)}
          </span>
          <span className="mt-1 block font-semibold text-sm">{job.title}</span>
          {job.lineHold && <span className="text-xs text-warning">{job.lineHold}</span>}
        </button>
        <Dialog>
          <DialogTrigger
            className="shrink-0 flex flex-col gap-1 items-center px-2 min-h-11 justify-center text-xs"
            aria-label={"Show timing details for " + job.title}
          >
            <span
              className={cn(
                "font-semibold",
                blocked ? "text-danger" : running ? "text-running" : "text-muted-foreground",
              )}
            >
              {stateLabel}
            </span>
            <span className="flex items-center gap-1 text-muted-foreground">
              <Clock3 size={13} />
              {compactDuration(stateMinutes)}
            </span>
          </DialogTrigger>
          <DialogContent aria-describedby={undefined}>
            <DialogHeader>
              <DialogTitle>Job timing</DialogTitle>
            </DialogHeader>
            <div className="p-4">{timing}</div>
          </DialogContent>
        </Dialog>
      </div>
    );
  return (
    <div
      className={cn(
        "overflow-hidden rounded-md border bg-background/90 text-left shadow-sm transition-colors",
        running && "border-running/40",
        blocked && "border-danger/50 bg-danger-soft/40",
        !running && !blocked && "border-border",
        job.attention?.kind === "stale" && "border-dashed",
      )}
    >
      <div className="flex items-center gap-1.5 px-2 pt-2">
        <Icon
          className={cn(
            "size-3.5 shrink-0",
            running && "text-running",
            blocked && "text-danger",
            !running && !blocked && "text-muted-foreground",
            running && motion && "motion-safe:animate-spin [animation-duration:2.4s]",
          )}
          aria-hidden="true"
        />
        <span className="font-mono text-[10px] font-medium text-muted-foreground">{job.id}</span>
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "ml-auto inline-flex h-6 items-center gap-1 rounded px-1.5 font-mono text-[10px] font-medium tabular-nums transition-colors",
                "hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                running && "text-running",
                blocked && "text-danger",
              )}
              aria-label={`${timingLabel} for ${fullDuration(stateMinutes)}. Show timing details for ${job.title}`}
            >
              <Clock3 className="size-3.5" aria-hidden="true" />
              {compactDuration(stateMinutes)}
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 p-3" onClick={(e) => e.stopPropagation()}>
            {timing}
          </PopoverContent>
        </Popover>
      </div>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          openJob(job.id);
        }}
        className="block w-full rounded-b-md px-2 pb-2 pt-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        aria-label={`Open ${job.id}: ${job.title}`}
      >
        <span className="max-[900px]:text-sm max-[900px]:min-h-5 line-clamp-2 min-h-8 text-xs font-semibold leading-4 text-foreground">
          {job.title}
        </span>
        <span className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Bot className="size-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{agentName(job.agent)}</span>
          <span
            className={cn(
              "ml-auto shrink-0 font-medium",
              running && "text-running",
              blocked && "text-danger",
            )}
          >
            {stateLabel}
          </span>
        </span>
        <span
          className="mt-1 block truncate text-[10px] text-muted-foreground"
          title={job.lineHold ?? agent?.lastActivity ?? job.attention?.reason}
        >
          {job.lineHold ??
            agent?.lastActivity ??
            job.attention?.reason ??
            `Working in ${currentStations}`}
        </span>
      </button>
    </div>
  );
}

function AssignedAgent({ item, reviewer }: { item: Assignment; reviewer?: boolean }) {
  const { agentDefinitions, preferredModel } = useFabriek();
  const agent = agentDefinitions.find((a) => a.id === item.agent);
  if (!agent) return null;
  const model = item.model ?? preferredModel(item.agent);
  return (
    <div
      title={agent.name + " · " + agent.role + " · " + model}
      className={cn(
        "flex min-w-0 items-center gap-2",
        reviewer && "rounded-md border bg-card p-2 shadow-sm",
      )}
    >
      <Emblem id={agent.id} small />
      <div className="min-w-0">
        <div className="truncate text-xs font-semibold">{agent.name}</div>
        {reviewer && <div className="truncate text-[11px] text-muted-foreground">{agent.role}</div>}
        <div className="truncate text-[11px] font-medium text-primary">{model}</div>
      </div>
    </div>
  );
}

function StationCard({
  id,
  jobs,
  motion,
  assignment,
  extra,
}: {
  id: StationId;
  jobs: Job[];
  motion: boolean;
  assignment?: Assignment | undefined;
  extra?: string | undefined;
}) {
  const { station, setStation } = useFabriek();
  const meta = stations.find((s) => s.id === id)!;
  const running = jobs.filter((j) => j.work === "running").length;
  const blocked = jobs.filter((j) => j.work === "blocked").length;
  const selected = station === id;
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onClick={() => setStation(selected ? null : id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setStation(selected ? null : id);
        }
      }}
      className={cn(
        "group relative flex cursor-pointer flex-col gap-2 rounded-md border bg-card p-2.5 text-left shadow-[var(--shadow-panel)] transition-colors",
        "hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected && "border-primary bg-highlight ring-1 ring-primary",
        blocked > 0 && !selected && "border-danger/40",
      )}
    >
      <div className="flex items-start justify-between gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="text-[13px] font-semibold leading-tight">{meta.name}</span>
          </TooltipTrigger>
          <TooltipContent className="max-w-56">{meta.description}</TooltipContent>
        </Tooltip>
        <span className="font-mono text-lg font-semibold leading-none tabular-nums">
          {jobs.length}
        </span>
      </div>
      {assignment && <AssignedAgent item={assignment} />}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
        <span className={cn("inline-flex items-center gap-1", running > 0 && "text-running")}>
          <Loader className="size-3" aria-hidden="true" />
          {running} running
        </span>
        {blocked > 0 && (
          <span className="inline-flex items-center gap-1 font-medium text-danger">
            <AlertTriangle className="size-3" aria-hidden="true" />
            {blocked} blocked
          </span>
        )}
      </div>
      {jobs.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          {jobs.map((j) => (
            <JobToken key={j.id} job={j} motion={motion} />
          ))}
        </div>
      ) : (
        <div className="h-6 rounded border border-dashed border-border/80" aria-hidden="true" />
      )}
      {extra && (
        <div className="inline-flex items-center gap-1 text-[11px] text-success">
          <CheckCircle2 className="size-3" aria-hidden="true" />
          {extra}
        </div>
      )}
    </div>
  );
}

export function FactoryFloor({
  project,
  editAgents,
}: {
  project: Project;
  editAgents: () => void;
}) {
  const { visibleJobs, motionAllowed, station, setStation, sim, lines, defaultFloor } =
    useFabriek();
  const floor = { ...defaultFloor, ...project.floorAgents };
  const onLine = visibleJobs.filter(
    (j) => j.lifecycle !== "completed" && j.lifecycle !== "cancelled",
  );
  const at = (id: StationId) => onLine.filter((j) => j.stages.includes(id));
  const integratedToday = visibleJobs.filter((j) => j.completedToday).length;
  const anyRunning = onLine.some((j) => j.work === "running");
  const beltMoving = motionAllowed && anyRunning && !lines[project.id]?.held;
  const stationLabel = station ? stations.find((s) => s.id === station)?.name : null;

  const colActive = (ids: StationId[]) =>
    ids.some((id) => at(id).some((j) => j.work === "running"));
  const colBlocked = (ids: StationId[]) =>
    ids.some((id) => at(id).some((j) => j.work === "blocked"));

  const mobile = useIsMobile();
  useEffect(() => {
    if (mobile && station)
      document.getElementById("stage-" + station)?.scrollIntoView?.({ block: "center" });
  }, [station, mobile]);
  if (mobile)
    return (
      <section aria-label="Production stages">
        <div className="panel fab-summary fab-stages">
          <div className="fab-header">
            <div className="fab-compact flex items-center justify-between gap-2">
              <h2 className="font-semibold">Production stages</h2>
              <Button className="h-11" variant="outline" size="sm" onClick={editAgents}>
                <Bot />
                Floor agents
              </Button>
            </div>
            <DashboardFab projectId={project.id} />
          </div>
          <div className="factory-grid fab-ledge" aria-hidden="true" />
        </div>
        <div className="mobile-list">
          {lineColumns.map((col, i) => {
            const review = col.key === "reviews";
            const selected = station && col.stations.includes(station) ? station : null;
            const ids = selected ? [selected] : col.stations;
            const jobs = onLine.filter((j) => ids.some((id) => j.stages.includes(id)));
            const label = review ? "Parallel reviews" : col.label;
            return (
              <section key={col.key} id={"stage-" + (selected ?? ids[0])} className="px-3">
                <details open={!!selected}>
                  <summary className="flex items-center list-none text-sm gap-2 min-h-13 cursor-pointer">
                    <span className="font-mono text-xs font-medium text-primary">0{i + 1}</span>
                    <strong>{label}</strong>
                    <span
                      className={cn(
                        "ml-auto text-xs text-muted-foreground",
                        jobs.length > 0 && "font-semibold text-primary",
                      )}
                    >
                      {jobs.length || "Empty"}
                    </span>
                    <ChevronRight size={16} />
                  </summary>
                  <div className="space-y-2 pb-2">
                    {col.key === "decision" ? (
                      <p className="text-sm">Human approval required</p>
                    ) : (
                      floor[col.key].map((item, index) => (
                        <AssignedAgent key={index} item={item} reviewer={review} />
                      ))
                    )}
                    {review && (
                      <div className="flex flex-wrap gap-2">
                        {[null, ...col.stations].map((id) => (
                          <Button
                            variant={selected === id ? "default" : "outline"}
                            size="sm"
                            key={id ?? "all"}
                            onClick={() => setStation(id)}
                          >
                            {id ? stationName(id) : "All"}
                          </Button>
                        ))}
                      </div>
                    )}
                    {ids.map((id) => (
                      <Link
                        className="flex items-center text-sm text-primary min-h-11"
                        key={id}
                        to="/jobs"
                        search={{ project: project.id, station: id }}
                      >
                        View {stationName(id)} jobs <ChevronRight size={16} />
                      </Link>
                    ))}
                  </div>
                </details>
                {jobs.length > 0 && (
                  <div className="grid gap-2 pb-3">
                    {jobs.map((job) => (
                      <JobToken key={job.id} motion={motionAllowed} job={job} />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
        <Link
          to="/activity"
          search={{ project: project.id }}
          className="flex items-center gap-1 py-4 font-medium text-primary text-sm"
        >
          Project activity <ChevronRight size={16} />
        </Link>
      </section>
    );
  function column(col: (typeof lineColumns)[number]) {
    if (col.key === "reviews") {
      // A job can appear in several review stations in the sample snapshots.
      const active = col.stations.filter((id) => at(id).length || station === id);
      const filtered = station && active.includes(station) ? [station] : active;
      const jobs = onLine.filter((j) => filtered.some((id) => j.stages.includes(id)));
      const reviewers = (
        <div className="mt-1.5 space-y-1.5 md:max-h-56 md:overflow-y-auto">
          {floor.reviews.map((item, index) => (
            <AssignedAgent key={index} item={item} reviewer />
          ))}
        </div>
      );
      return (
        <div className="space-y-1.5 rounded-lg border border-dashed border-structure/40 bg-card/40 p-1.5">
          <h3 className="px-1 font-mono text-[10px] uppercase tracking-[0.12em] text-structure">
            Reviews · {floor.reviews.length > 1 ? "parallel" : "1 agent"}
          </h3>
          {active.length ? (
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center gap-1 rounded-md border bg-card p-1.5 text-[11px] font-medium hover:border-primary focus-visible:ring-2 focus-visible:ring-ring">
                <span className="flex -space-x-3" aria-hidden="true">
                  {floor.reviews.slice(0, 3).map((item, index) => (
                    <Emblem key={index} id={item.agent} small />
                  ))}
                </span>
                {floor.reviews.length} {floor.reviews.length === 1 ? "reviewer" : "reviewers"}
                <ChevronRight className="ml-auto size-3.5 group-open:rotate-90" />
              </summary>
              {reviewers}
            </details>
          ) : (
            reviewers
          )}
          {active.length > 0 && (
            <>
              <div className="flex items-center justify-between px-1 pt-1 text-xs font-semibold">
                Current jobs <span className="font-mono">{jobs.length}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {active.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={station === id}
                    aria-label={"Filter by " + stationName(id)}
                    onClick={() => setStation(station === id ? null : id)}
                    className="rounded border bg-card px-1.5 py-1 text-[11px] font-medium hover:border-primary aria-pressed:border-primary aria-pressed:bg-highlight"
                  >
                    {stationName(id).replace(" review", "")}
                  </button>
                ))}
              </div>
              {jobs.map((j) => (
                <JobToken key={j.id} job={j} motion={motionAllowed} />
              ))}
            </>
          )}
        </div>
      );
    }
    const id = col.stations[0]!;
    return (
      <StationCard
        id={id}
        jobs={at(id)}
        motion={motionAllowed}
        assignment={col.key === "decision" ? undefined : floor[col.key][0]}
        extra={
          col.key === "integrate" && integratedToday > 0
            ? integratedToday + " integrated today"
            : undefined
        }
      />
    );
  }

  return (
    <section className="panel fab-floor" aria-labelledby="floor-title">
      <div className="fab-header flex flex-wrap items-center gap-x-5 gap-y-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1">
            <h2 id="floor-title" className="text-base font-semibold">
              Factory floor
            </h2>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="How to use the factory floor"
                  className="grid size-6 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <CircleHelp className="size-4" aria-hidden="true" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                aria-label="How to use the factory floor"
                className="space-y-2 text-sm"
              >
                <p>Select a station to filter jobs. Select it again to clear the filter.</p>
                <p>Open a work card for details or select its clock to see timing.</p>
              </PopoverContent>
            </Popover>
            {stationLabel && (
              <button
                type="button"
                aria-label={`Clear station filter for ${stationLabel}`}
                onClick={() => setStation(null)}
                className="ml-1 inline-flex h-6 items-center gap-1.5 rounded-full bg-highlight px-2.5 text-xs font-medium text-highlight-foreground hover:opacity-90"
              >
                {stationLabel}
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <div
            className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground"
            role="group"
            aria-label="Station status legend"
          >
            <span className="inline-flex items-center gap-1">
              <Loader className="size-3 text-running" aria-hidden="true" />
              Running
            </span>
            <span className="inline-flex items-center gap-1">
              <AlertTriangle className="size-3 text-danger" aria-hidden="true" />
              Blocked
            </span>
            <span className="inline-flex items-center gap-1">
              <PauseCircle className="size-3" aria-hidden="true" />
              Idle
            </span>
          </div>
        </div>
        {(sim === "disconnected" || sim === "stale") && (
          <span className="rounded-md bg-warning-soft px-2 py-1 text-xs font-medium text-warning">
            {sim === "disconnected"
              ? "Line paused · Snapshot at 10:52"
              : "Motion paused · Data may be outdated"}
          </span>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-haspopup="dialog"
          className="ml-auto"
          onClick={editAgents}
          disabled={sim === "empty"}
        >
          <Bot /> Floor agents
          {Object.keys(project.floorAgents ?? {}).length > 0 && (
            <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] text-primary">Custom</span>
          )}
        </Button>
        <DashboardFab projectId={project.id} />
      </div>

      {/* Horizontal line (md and up) */}
      <div className="factory-grid fab-production hidden overflow-x-auto md:block">
        <div className="relative min-w-[1560px] px-4 pb-5 pt-4">
          <div className="flex items-end gap-0">
            {lineColumns.map((col, i) => (
              <div key={col.key} className="flex min-w-0 flex-1 items-end">
                {i > 0 && (
                  <div
                    className="flex w-5 shrink-0 items-center justify-center self-center text-muted-foreground/70"
                    aria-hidden="true"
                  >
                    <ChevronRight className="size-4" />
                  </div>
                )}
                <div className="flex min-w-0 flex-1 flex-col items-stretch">
                  <div className="flex justify-center">
                    <ArmGlyph
                      active={motionAllowed && colActive(col.stations)}
                      blocked={colBlocked(col.stations)}
                    />
                  </div>
                  {column(col)}
                  <div className="mt-2 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    {String(i + 1).padStart(2, "0")}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {/* Conveyor */}
          <div
            className="relative mt-1 h-3.5 rounded-full p-[3px] ring-1 ring-border"
            aria-hidden="true"
          >
            <div className={cn("belt h-full rounded-full", beltMoving && "belt-moving")} />
          </div>
          <div className="mt-1 flex justify-between px-3" aria-hidden="true">
            {Array.from({ length: 16 }).map((_, i) => (
              <span key={i} className="h-2 w-1 rounded-b bg-belt/60" />
            ))}
          </div>
        </div>
      </div>

      {/* Vertical line (mobile) */}
      <div className="factory-grid relative px-3 py-4 md:hidden">
        <div
          className={cn(
            "belt-vertical absolute bottom-4 left-6 top-4 w-2 rounded-full",
            beltMoving && "belt-moving-vertical",
          )}
          aria-hidden="true"
        />
        <ol className="relative flex flex-col gap-3">
          {lineColumns.map((col, i) => (
            <li key={col.key} className="flex gap-3">
              <span className="z-10 mt-2 grid size-8 shrink-0 place-items-center rounded-full border bg-card font-mono text-[11px] font-semibold">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 flex-1">{column(col)}</div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
