import { chatRuns } from "@/lib/fabriek/run-stories";
import { RunChat } from "./RunChat";
import { useRunChats, type RunChats } from "@/lib/fabriek/run-chat";
import { useMobileNavigation } from "./mobile-navigation";
import { useIsMobile } from "@/hooks/use-mobile";
import { useDiscardDialog } from "./DiscardDialog";
import { Dialog, DialogHeader, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Link } from "@tanstack/react-router";
import { planningJob } from "@/lib/fabriek/planning/review";
import { useState, useRef } from "react";
import {
  AlertTriangle,
  MessageSquareText,
  ArrowLeft,
  Maximize2,
  Minimize2,
  Layers3,
  ClipboardCheck,
  Workflow,
  CheckCircle2,
  CircleDashed,
  CircleDot,
  GitBranch,
  GitCommitHorizontal,
  RefreshCcw,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useFabriek } from "@/lib/fabriek/store";
import {
  agentName,
  jobDetails,
  stationName,
  type Job,
  type JobDetail as JobDetailData,
  type TimelineStep,
} from "@/lib/fabriek/data";
import { AttentionBadge, LifecycleBadge, Pill, checkMeta } from "./Status";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SnoozeControl } from "./SnoozeControl";
import { JobMarkdown } from "./JobMarkdown";
import { TaskDependencies } from "./TaskDependencies";

const stepIcon: Record<TimelineStep["state"], typeof CircleDot> = {
  done: CheckCircle2,
  current: CircleDot,
  blocked: AlertTriangle,
  rework: RefreshCcw,
  upcoming: CircleDashed,
};

const stepTone: Record<TimelineStep["state"], string> = {
  done: "text-success",
  current: "text-running",
  blocked: "text-danger",
  rework: "text-warning",
  upcoming: "text-muted-foreground/60",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-structure">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Timeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className="relative space-y-0">
      {steps.map((s, i) => {
        const Icon = stepIcon[s.state];
        const last = i === steps.length - 1;
        return (
          <li key={`${s.label}-${i}`} className="relative flex gap-3 pb-4">
            {!last && (
              <span
                className="absolute left-[9px] top-5 h-full w-px bg-border"
                aria-hidden="true"
              />
            )}
            <Icon
              className={cn("z-10 mt-0.5 size-[18px] shrink-0 bg-card", stepTone[s.state])}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <div
                className={cn(
                  "text-sm",
                  s.state === "current" && "font-semibold",
                  s.state === "upcoming" && "text-muted-foreground",
                )}
              >
                {s.label}
              </div>
              {s.note && <div className="text-xs text-muted-foreground">{s.note}</div>}
              {s.parallel && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {s.parallel.map((p) => {
                    const PIcon = stepIcon[p.state];
                    return (
                      <span
                        key={p.label}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px]",
                          p.state === "blocked"
                            ? "border-danger/30 bg-danger-soft text-danger"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        <PIcon className={cn("size-3", stepTone[p.state])} aria-hidden="true" />
                        {p.label}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Permission({ job }: { job: Job }) {
  const { grantPermission, sim } = useFabriek();
  const paused = sim !== "live";
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={paused}
      onClick={() => {
        grantPermission(job.id);
        toast.success("Allowed once", {
          description: "Forge-4 may run cargo add toml_edit (simulated).",
        });
      }}
    >
      Allow once
    </Button>
  );
}
function useChangeRequest(id: string) {
  // Keep each job’s note through layout changes and jumps to linked jobs in this sheet.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const note = drafts[id] ?? "";
  const askingChanges = drafts[id] !== undefined;
  function setNote(value: string) {
    setDrafts((current) => ({ ...current, [id]: value }));
  }
  function setAskingChanges(asking: boolean) {
    setDrafts((current) => {
      const next = { ...current };
      if (asking) next[id] = "";
      else delete next[id];
      return next;
    });
  }
  const { confirm, dialog } = useDiscardDialog();
  return {
    note,
    setNote,
    askingChanges,
    setAskingChanges,
    confirm,
    dialog,
    dirty: Object.values(drafts).some(Boolean),
  };
}
type ChangeRequest = ReturnType<typeof useChangeRequest>;
function DecisionActions({ job, request }: { job: Job; request: ChangeRequest }) {
  const { approve, requestChanges, decisions, sim } = useFabriek();
  const mobile = useIsMobile();
  const { note, setNote, askingChanges, setAskingChanges, confirm, dialog } = request;
  const paused = sim === "disconnected";
  const decision = decisions[job.id];

  if (decision) {
    return (
      <div className="rounded-md border border-success/30 bg-success-soft p-3 text-sm">
        <div className="flex items-center gap-2 font-semibold text-success">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          {decision.kind === "approved" ? "You approved integration" : "You requested changes"}
          <span className="font-mono text-xs font-normal text-muted-foreground">
            · {decision.time}
          </span>
        </div>
        {decision.note && <p className="mt-1 text-foreground/85">“{decision.note}”</p>}
        {decision.kind === "approved" && (
          <p className="mt-1 text-xs text-muted-foreground">
            The integrator will merge the candidate into the target branch.
          </p>
        )}
      </div>
    );
  }

  if (job.attention?.kind !== "decision") return null;
  function cancel() {
    confirm(!!note, () => {
      setAskingChanges(false);
    });
  }
  const form = (
    <div className="space-y-2 max-[900px]:flex max-[900px]:flex-1 max-[900px]:flex-col max-[900px]:p-3">
      <Textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="What should change? (optional note for the agents)"
        rows={3}
        aria-label="Change request note"
      />
      <div className="mobile-actions flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="destructive"
          disabled={paused}
          onClick={() => {
            requestChanges(job.id, note.trim());
            setAskingChanges(false);

            toast("Changes requested", {
              description: `${job.id} goes back to implementation.`,
            });
          }}
        >
          Send back for changes
        </Button>
        <Button size="sm" variant="ghost" onClick={cancel}>
          Cancel
        </Button>
      </div>
    </div>
  );

  return (
    <div
      className={
        mobile ? "decision-buttons" : "space-y-3 rounded-md border border-info/30 bg-info-soft p-3"
      }
    >
      <p className="text-sm font-medium text-info max-[900px]:hidden">
        This job is waiting for your decision.
      </p>
      {askingChanges ? (
        mobile ? (
          <Dialog
            open
            onOpenChange={(v) => {
              if (!v) cancel();
            }}
          >
            <DialogContent aria-describedby={undefined}>
              <DialogHeader>
                <DialogTitle>Request changes</DialogTitle>
              </DialogHeader>
              {form}
              {dialog}
            </DialogContent>
          </Dialog>
        ) : (
          <>
            {form}
            {dialog}
          </>
        )
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={paused}
            onClick={() => {
              approve(job.id);
              toast.success("Integration approved", {
                description: `${job.id} is queued for the integrator.`,
              });
            }}
          >
            <CheckCircle2 /> Approve integration
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={paused}
            onClick={() => setAskingChanges(true)}
          >
            Request changes
          </Button>
        </div>
      )}
      {paused && (
        <p className="text-xs text-muted-foreground">
          Actions are paused while the service is unreachable.
        </p>
      )}
    </div>
  );
}

function DetailBody({
  request,
  job,
  detail,
  expanded,
  chatting,
}: {
  job: Job;
  detail: JobDetailData | undefined;
  request: ChangeRequest;
  expanded: boolean;
  chatting: boolean;
}) {
  const mobile = useIsMobile();
  const { leavePanel } = useMobileNavigation();
  const { openJob, decisions, activity, reviews } = useFabriek();
  const decision = decisions[job.id];
  const showPermission = job.attention?.kind === "permission" && !chatting;
  const hasAction =
    !!decision || showPermission || job.attention?.kind === "decision" || job.id === planningJob;
  const events = activity.filter((e) => e.jobId === job.id);
  const [section, setSection] = useState("Overview");
  const column = expanded ? "panel min-w-0 space-y-5 p-4 xl:p-5" : "space-y-6";
  const hasEvidence =
    detail && (detail.checks.length > 0 || detail.reviews.length > 0 || detail.validation);
  return (
    <div
      className={
        expanded
          ? "mx-auto w-full max-w-[1640px] space-y-4 p-3 sm:p-5 [overflow-wrap:anywhere]"
          : "space-y-6 px-5 pt-5 pb-6"
      }
    >
      <div
        className={cn(
          "space-y-4",
          expanded && "panel p-4 sm:p-5",
          expanded &&
            hasAction &&
            "grid items-center gap-4 space-y-0 lg:grid-cols-[minmax(0,1fr)_minmax(360px,38%)]",
        )}
      >
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <LifecycleBadge lifecycle={job.lifecycle} />
            {job.attention && (
              <>
                <AttentionBadge kind={job.attention.kind} />
                <SnoozeControl id={job.id} title={job.title} />
              </>
            )}
            <span className="ml-auto font-mono text-xs text-muted-foreground">
              updated {job.updated}
            </span>
          </div>

          {job.lineHold && (
            <p className="rounded-md border border-warning/40 bg-warning-soft p-3 text-sm text-warning">
              {job.lineHold}. This job stays queued until the line opens.
            </p>
          )}
          {detail?.blocker && job.attention && (
            <div className="flex gap-2.5 rounded-md border border-warning/40 bg-warning-soft p-3 text-sm text-foreground/90">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
              {detail.blocker}
            </div>
          )}

          <p className="text-sm leading-relaxed text-foreground/90">
            {detail?.summary ??
              job.attention?.reason ??
              `${agentName(job.agent)} · ${job.stages.map(stationName).join(" · ")}`}
          </p>
        </div>
        {hasAction && (
          <div className="min-w-0 space-y-3">
            {showPermission && (
              <div className="space-y-2 rounded-md border border-warning/40 bg-warning-soft p-3">
                <p className="text-sm font-medium text-warning">Tool permission request</p>
                <p className="font-mono text-xs text-foreground/85">cargo add toml_edit</p>
                <p className="text-xs text-muted-foreground">
                  This allows the agent to run one tool call. It is not an approval to integrate
                  code.
                </p>
                {!mobile && <Permission job={job} />}
              </div>
            )}

            {job.id === planningJob && (
              <Button asChild size="sm">
                <Link
                  to="/planning"
                  onClick={() => {
                    leavePanel(() => openJob(job.id));
                    openJob(null);
                  }}
                >
                  Review spec and plan
                </Link>
              </Button>
            )}
            {(!mobile || decision) && <DecisionActions request={request} job={job} />}
          </div>
        )}
      </div>

      {expanded && (
        <div
          className="sticky top-0 z-20 flex gap-1 border-b bg-background py-2 min-[900px]:hidden"
          aria-label="Job sections"
        >
          {(hasEvidence ? ["Overview", "Verification", "Progress"] : ["Overview", "Progress"]).map(
            (name) => (
              <Button
                size="sm"
                key={name}
                className="flex-1 px-2"
                variant={section === name ? "default" : "ghost"}
                aria-pressed={section === name}
                onClick={(e) => {
                  setSection(name);
                  e.currentTarget.parentElement?.scrollIntoView({ block: "start" });
                }}
              >
                {name}
              </Button>
            ),
          )}
        </div>
      )}
      <div
        className={
          expanded
            ? cn(
                "grid items-start gap-4 min-[900px]:grid-cols-2",
                hasEvidence && "xl:grid-cols-[minmax(0,1fr)_minmax(0,1.22fr)_minmax(0,0.86fr)]",
              )
            : "space-y-6"
        }
      >
        <div className={cn(column, expanded && section !== "Overview" && "max-[900px]:hidden")}>
          {expanded && (
            <h2 className="flex items-center gap-2 border-b pb-3 font-semibold">
              <Layers3 className="size-4 text-primary" />
              Job overview
            </h2>
          )}
          <TaskDependencies id={job.id} />
          {detail?.candidate && (
            <Section title="Candidate">
              <div className="space-y-1.5 rounded-md border bg-surface-sunken p-3 font-mono text-xs">
                <div className="flex items-center gap-2">
                  <GitCommitHorizontal className="size-3.5 text-structure" aria-hidden="true" />
                  <span className="font-semibold">{detail.candidate.commit}</span>
                  {detail.candidate.previous && (
                    <span className="text-muted-foreground">(was {detail.candidate.previous})</span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
                  <GitBranch className="size-3.5" aria-hidden="true" />
                  {detail.candidate.branch} → {detail.candidate.target}
                </div>
                <div className="text-muted-foreground">{detail.candidate.diff}</div>
              </div>
              {detail.evidenceNote && (
                <div className="mt-2 flex items-start gap-2 text-xs">
                  <Pill tone={detail.evidenceCurrent ? "success" : "warning"}>
                    {detail.evidenceCurrent ? "Evidence current" : "Evidence outdated"}
                  </Pill>
                  <span className="flex-1 text-muted-foreground">{detail.evidenceNote}</span>
                </div>
              )}
            </Section>
          )}

          {detail?.whatChanged && (
            <Section title="What changed">
              <ul className="list-disc space-y-1 pl-5 text-sm text-foreground/90">
                {detail.whatChanged.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </Section>
          )}

          {!detail && (
            <Section title="Current stage">
              <div className="flex flex-wrap gap-2">
                {job.stages.map((stage) => (
                  <Pill key={stage} tone="running">
                    {stationName(stage)}
                  </Pill>
                ))}
              </div>
            </Section>
          )}
          {reviews[job.id] &&
            (["spec.md", "plan.md"] as const).map((file) => (
              <JobMarkdown key={file} job={job} file={file} expanded={expanded} />
            ))}
          {!detail && (
            <Section title="Worker">
              <p className="text-sm">
                {agentName(job.agent)} · {job.work}
              </p>
            </Section>
          )}
        </div>
        {hasEvidence && (
          <div
            className={cn(column, expanded && section !== "Verification" && "max-[900px]:hidden")}
          >
            {expanded && (
              <h2 className="flex items-center gap-2 border-b pb-3 font-semibold">
                <ClipboardCheck className="size-4 text-primary" />
                Verification
              </h2>
            )}
            {detail && detail.checks.length > 0 && (
              <Section title="Checks">
                <ul className="divide-y rounded-md border">
                  {detail.checks.map((c) => {
                    const m = checkMeta[c.result];
                    return (
                      <li key={c.name} className="flex items-center gap-2.5 px-3 py-2 text-sm">
                        <m.icon
                          className={cn(
                            "size-4 shrink-0",
                            c.result === "pass" && "text-success",
                            c.result === "fail" && "text-danger",
                            c.result === "stale" && "text-stale",
                            c.result === "skipped" && "text-muted-foreground",
                          )}
                          aria-hidden="true"
                        />
                        <span className="font-medium">{c.name}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{c.detail}</span>
                      </li>
                    );
                  })}
                </ul>
              </Section>
            )}

            {detail && detail.reviews.length > 0 && (
              <Section title="Reviews">
                <div className="space-y-3">
                  {detail.reviews.map((r) => (
                    <div key={r.kind} className="rounded-md border p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold">{r.kind} review</span>
                        <span className="text-xs text-muted-foreground">· {r.reviewer}</span>
                        <Pill
                          className="ml-auto"
                          tone={
                            r.verdict === "approved"
                              ? "success"
                              : r.verdict === "changes"
                                ? "warning"
                                : "neutral"
                          }
                        >
                          {r.verdict === "approved"
                            ? "Approved"
                            : r.verdict === "changes"
                              ? "Changes requested"
                              : r.verdict}
                        </Pill>
                      </div>
                      <p className="mt-1.5 text-sm text-foreground/85">{r.summary}</p>
                      {r.findings.length > 0 && (
                        <ul className="mt-2 space-y-1">
                          {r.findings.map((f) => (
                            <li key={f.text} className="flex items-start gap-2 text-xs">
                              <Pill
                                tone={
                                  f.severity === "high"
                                    ? "danger"
                                    : f.severity === "medium"
                                      ? "warning"
                                      : "neutral"
                                }
                                className="h-5 px-1.5 text-[10px] uppercase"
                              >
                                {f.severity}
                              </Pill>
                              <span
                                className={cn(
                                  "flex-1 pt-0.5",
                                  f.resolved && "text-muted-foreground line-through",
                                )}
                              >
                                {f.text}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </Section>
            )}

            {detail?.validation && (
              <Section title="Validation">
                <p className="text-sm text-foreground/85">{detail.validation}</p>
              </Section>
            )}
          </div>
        )}
        <div
          className={cn(
            column,
            expanded && section !== "Progress" && "max-[900px]:hidden",
            hasEvidence && expanded && "min-[900px]:col-span-2 xl:col-span-1",
          )}
        >
          {expanded && (
            <h2 className="flex items-center gap-2 border-b pb-3 font-semibold">
              <Workflow className="size-4 text-primary" />
              Progress
            </h2>
          )}
          {detail && (
            <Section title="Production line">
              <Timeline
                steps={
                  job.toolDecision
                    ? detail.timeline.map((step) =>
                        step.state === "current"
                          ? {
                              ...step,
                              note:
                                job.toolDecision === "allowed"
                                  ? "Dependency approved"
                                  : "Finding an alternative without the dependency",
                            }
                          : step,
                      )
                    : detail.timeline
                }
              />
            </Section>
          )}

          {detail?.decision && (
            <Section title="Decision so far">
              <p className="text-sm text-foreground/85">{detail.decision}</p>
            </Section>
          )}
          {detail?.integrationNote && (
            <Section title="Integration">
              <p className="text-sm text-foreground/85">{detail.integrationNote}</p>
            </Section>
          )}

          {detail ? (
            <>
              <Section title="Agents on this job">
                <div className="flex flex-wrap gap-1.5">
                  {detail.agents.map((a) => (
                    <Pill key={a} tone="neutral">
                      {agentName(a)}
                    </Pill>
                  ))}
                </div>
              </Section>
              <Section title="History">
                <ol className="space-y-1.5">
                  {detail.history.map((h, i) => (
                    <li key={i} className="flex gap-3 text-sm">
                      <span className="w-10 shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                        {h.time}
                      </span>
                      <span className="text-foreground/85">{h.text}</span>
                    </li>
                  ))}
                </ol>
              </Section>
            </>
          ) : (
            <Section title="History">
              {events.length ? (
                events.map((e) => (
                  <div key={e.id} className="flex gap-3 py-1 text-sm">
                    <span className="font-mono text-xs text-muted-foreground">{e.time}</span>
                    <span>
                      {e.actor} {e.text}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  No activity recorded for this job yet.
                </p>
              )}
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}

export function JobDetail() {
  const { selectedJobId, sim } = useFabriek();
  const chats = useRunChats(sim === "live");
  return selectedJobId ? <JobPanel chats={chats} /> : null;
}

function JobPanel({ chats }: { chats: RunChats }) {
  const { selectedJobId, selectedRunId, openJob, jobs, projectName } = useFabriek();
  const request = useChangeRequest(selectedJobId ?? "");
  const mobile = useIsMobile();
  const [wide, setExpanded] = useState(false);
  const expanded = mobile || wide;
  const scroll = useRef<HTMLDivElement>(null);
  const job = jobs.find((j) => j.id === selectedJobId);
  const runs = job ? chatRuns(job) : [];
  const run = selectedRunId
    ? runs.find((r) => r.id === selectedRunId)
    : (runs.find((r) => r.id === job?.agent) ?? runs[0]);
  const [chatJob, setChatJob] = useState<string | null>(null);
  const chatting = !!run && chatJob === job?.id;
  const split = chatting && expanded && !mobile;
  const title = expanded ? "Restore sidebar" : "Expand to full screen";
  return (
    <Sheet
      open={!!job}
      onOpenChange={(open) => {
        if (!open) {
          request.confirm(request.dirty, () => openJob(null));
        }
      }}
    >
      <SheetContent
        side="right"
        className={cn(
          "flex w-full flex-col gap-0 overflow-hidden p-0 [&>button]:z-10 [&>button]:right-3 [&>button]:top-4 [&>button]:grid [&>button]:size-8 [&>button]:place-items-center [&>button]:rounded-md [&>button:hover]:bg-muted",
          expanded ? "h-dvh border-0 sm:max-w-none" : "sm:max-w-xl",
        )}
        aria-describedby={undefined}
      >
        {job && (
          <>
            <div
              className={cn(
                "relative shrink-0 border-b bg-card py-4 pr-14 min-[900px]:pr-24 pl-5",
                chatting && "run-chat-head",
                run && "pr-28 min-[900px]:pr-36",
                expanded && "sm:pl-7",
              )}
            >
              <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-structure">
                {projectName(job.project)} · {job.id}
              </div>
              <SheetTitle className={cn("mt-1 text-lg leading-snug", expanded && "sm:text-2xl")}>
                {job.title}
              </SheetTitle>
              {run && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="absolute right-14 top-1.5 text-muted-foreground aria-pressed:bg-highlight aria-pressed:text-primary min-[900px]:right-[84px] min-[900px]:top-4"
                  aria-label={mobile && chatting ? "Back to job" : "Run chat"}
                  title={split ? "Hide run chat" : chatting ? "Back to job" : "Run chat"}
                  aria-pressed={chatting}
                  onClick={() => setChatJob(chatting ? null : job.id)}
                >
                  {mobile && chatting ? <ArrowLeft /> : <MessageSquareText />}
                </Button>
              )}
              <Button
                className="hidden min-[900px]:inline-flex absolute right-12 top-4 text-muted-foreground"
                variant="ghost"
                size="icon-sm"
                aria-label={title}
                aria-pressed={expanded}
                title={title}
                onClick={() => {
                  setExpanded(!expanded);
                  if (!chatting && scroll.current) scroll.current.scrollTop = 0;
                }}
              >
                {expanded ? <Minimize2 /> : <Maximize2 />}
              </Button>
            </div>
            <div className="flex min-h-0 flex-1" key={job.id}>
              <div
                ref={scroll}
                className={cn(
                  "min-h-0 min-w-0 overflow-y-auto",
                  split ? "w-[46%] min-w-[350px] max-w-[62%] resize-x border-r" : "flex-1",
                  chatting && !split && "hidden",
                )}
              >
                <DetailBody
                  request={request}
                  job={job}
                  detail={jobDetails[job.id]}
                  chatting={chatting}
                  expanded={expanded && !split}
                />
              </div>
              {chatting && (
                <div className="min-w-0 flex-1">
                  <RunChat job={job} runs={runs} run={run} chats={chats} />
                </div>
              )}
            </div>
            {mobile &&
              !chatting &&
              (job.attention?.kind === "decision" || job.attention?.kind === "permission") && (
                <div className="mobile-actions" key={"actions-" + job.id}>
                  {job.attention.kind === "permission" ? (
                    <Permission job={job} />
                  ) : (
                    <DecisionActions request={request} job={job} />
                  )}
                </div>
              )}
          </>
        )}
        {!request.askingChanges && request.dialog}
      </SheetContent>
    </Sheet>
  );
}
