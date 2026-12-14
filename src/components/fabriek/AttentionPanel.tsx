import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Bot, CheckCircle2, Factory, GitPullRequest, HelpCircle, MessageSquare, Terminal, Eye, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useFabriek } from "@/lib/fabriek/store";
import { type AttentionKind, type Job } from "@/lib/fabriek/data";
import { attentionMeta } from "./Status";
import { Button } from "@/components/ui/button";
import { EmptyState, MascotArt } from "./StateViews";
import { externalItems, type AttentionSource, type ExternalItem, type ExternalKind } from "@/lib/fabriek/external";

const sourceMeta: Record<AttentionSource, { label: string; icon: typeof Factory; cls: string }> = {
  fabriek: { label: "Fabriek", icon: Factory, cls: "bg-primary/10 text-primary border-primary/30" },
  herdr: { label: "herdr", icon: Terminal, cls: "bg-warning-soft text-warning border-warning/40" },
  github: { label: "GitHub", icon: GitPullRequest, cls: "bg-foreground text-background border-foreground" },
};

function SourceBadge({ source }: { source: AttentionSource }) {
  const m = sourceMeta[source];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide", m.cls)}>
      <m.icon className="size-3" aria-hidden="true" />
      {m.label}
    </span>
  );
}

const extMeta: Record<ExternalKind, { label: string; note: string; icon: typeof Bot; stripe: string; tone: string; dashed?: boolean }> = {
  "herdr-blocked": { label: "Agent blocked", note: "Approval prompt in pane", icon: Bot, stripe: "bg-warning", tone: "text-warning" },
  "herdr-done": { label: "Ready to check", note: "Finished · not seen", icon: CheckCircle2, stripe: "bg-success", tone: "text-success" },
  "herdr-unknown": { label: "State unknown", note: "Can't classify", icon: HelpCircle, stripe: "bg-stale", tone: "text-stale", dashed: true },
  "gh-comments": { label: "Open comments", note: "Your pull request", icon: MessageSquare, stripe: "bg-warning", tone: "text-warning" },
  "gh-review": { label: "Review requested", note: "Waiting on you", icon: Eye, stripe: "bg-info", tone: "text-info" },
};

const extOrder: ExternalKind[] = ["herdr-blocked", "gh-review", "gh-comments", "herdr-done", "herdr-unknown"];

function ExternalCard({ item, onDismiss }: { item: ExternalItem; onDismiss: () => void }) {
  const m = extMeta[item.kind];
  const action =
    item.kind === "gh-review" ? "Start review" : item.kind === "gh-comments" ? "View comments" : item.kind === "herdr-blocked" ? "Answer in pane" : item.kind === "herdr-done" ? "Focus pane" : "Explain state";
  return (
    <article className={cn("relative flex flex-col overflow-hidden rounded-md border bg-card p-3.5 pl-4", m.dashed && "border-dashed")}>
      <span className={cn("absolute inset-y-0 left-0 w-1", m.stripe)} aria-hidden="true" />
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <m.icon className={cn("size-4 shrink-0", m.tone)} aria-hidden="true" />
        <span className="whitespace-nowrap font-semibold">{m.label}</span>
        <span className="ml-auto shrink-0"><SourceBadge source={item.source} /></span>
      </div>
      <p className="mt-0.5 text-[11px] text-muted-foreground">{m.note}</p>
      <h3 className="mt-2 text-sm font-semibold leading-snug">
        {item.title} <span className="font-mono text-xs font-normal text-muted-foreground">{item.ref}</span>
      </h3>
      <p className="text-xs text-muted-foreground">{item.context} · {item.age}</p>
      <p className="mt-2 flex-1 text-[13px] leading-relaxed text-foreground/85">{item.body}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={item.kind === "gh-review" ? "default" : "outline"}
          onClick={() => toast(action, { description: `${sourceMeta[item.source].label} · ${item.context} ${item.ref} (simulated)` })}
        >
          {action} <ArrowRight />
        </Button>
        <Button size="sm" variant="ghost" onClick={onDismiss}>
          <X /> Dismiss
        </Button>
      </div>
    </article>
  );
}

const explain: Record<string, string> = {
  "FB-1031":
    "Validation passed on a3f9c21: 5 of 5 checks green, 3 reviews approved. Approving lets the integrator merge into main.",
  "FB-1038":
    "Sentinel left 2 unresolved findings — a refresh token stays valid after logout. The job is still active but blocked.",
  "FB-1047":
    "Forge-4 asks to run “cargo add toml_edit”. This is a tool permission for the agent, not approval to integrate code.",
  "FB-1036":
    "Lens last reported 47 min ago. The review status shown may be outdated; the agent might have stalled.",
  "FB-1029":
    "The candidate moved to 9c42d1a after your approval. Earlier evidence and approval no longer apply.",
  "FB-1046": "Three link-checker tests fail on rerun. Testing is blocked until the cause is fixed.",
};

const order: AttentionKind[] = ["decision", "permission", "changes", "renewal", "failing", "stale"];

const kindNote: Record<AttentionKind, string> = {
  decision: "Integration approval",
  permission: "Tool permission · not integration",
  changes: "Review verdict",
  renewal: "Evidence needs renewal",
  failing: "Test evidence",
  stale: "Telemetry",
};

const stripe: Record<AttentionKind, string> = {
  decision: "bg-info",
  permission: "bg-warning",
  changes: "bg-warning",
  renewal: "bg-warning",
  failing: "bg-danger",
  stale: "bg-stale",
};

function AttentionItem({ job }: { job: Job }) {
  const { openJob, grantPermission, sim, projectName } = useFabriek();
  const kind = job.attention!.kind;
  const m = attentionMeta[kind];
  const paused = sim === "disconnected";

  return (
    <article
      className={cn(
        "relative flex flex-col overflow-hidden rounded-md border bg-card p-3.5 pl-4",
        kind === "stale" && "border-dashed",
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1", stripe[kind])} aria-hidden="true" />
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <m.icon className={cn("size-4 shrink-0", kind === "failing" ? "text-danger" : kind === "decision" ? "text-info" : kind === "stale" ? "text-stale" : "text-warning")} aria-hidden="true" />
        <span className="whitespace-nowrap font-semibold">{m.label}</span>
        <span className="ml-auto shrink-0"><SourceBadge source="fabriek" /></span>
      </div>
      <p className="mt-0.5 text-[11px] text-muted-foreground">{kindNote[kind]}</p>
      <h3 className="mt-2 text-sm font-semibold leading-snug">
        {job.title} <span className="font-mono text-xs font-normal text-muted-foreground">{job.id}</span>
      </h3>
      <p className="text-xs text-muted-foreground">{projectName(job.project)}</p>
      <p className="mt-2 flex-1 text-[13px] leading-relaxed text-foreground/85">{explain[job.id] ?? job.attention!.reason}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {kind === "decision" && (
          <Button size="sm" onClick={() => openJob(job.id)}>
            Review &amp; decide <ArrowRight />
          </Button>
        )}
        {kind === "permission" && (
          <>
            <Button
              size="sm"
              variant="outline"
              disabled={paused}
              onClick={() => {
                grantPermission(job.id);
                toast.success("Allowed once", { description: "Forge-4 may run cargo add toml_edit (simulated)." });
              }}
            >
              Allow once
            </Button>
            <Button size="sm" variant="ghost" onClick={() => openJob(job.id)}>
              View request
            </Button>
          </>
        )}
        {(kind === "changes" || kind === "renewal" || kind === "failing") && (
          <Button size="sm" variant="outline" onClick={() => openJob(job.id)}>
            {kind === "changes" ? "Open findings" : kind === "renewal" ? "View evidence" : "View test output"} <ArrowRight />
          </Button>
        )}
        {kind === "stale" && (
          <>
            <Button size="sm" variant="outline" asChild>
              <Link to="/agents">Inspect agent</Link>
            </Button>
            <Button size="sm" variant="ghost" onClick={() => openJob(job.id)}>
              View job
            </Button>
          </>
        )}
      </div>
    </article>
  );
}

type Filter = "all" | AttentionSource;

export function AttentionPanel() {
  const { visibleJobs, sim } = useFabriek();
  const [filter, setFilter] = useState<Filter>("all");
  const [dismissed, setDismissed] = useState<string[]>([]);
  const jobItems = visibleJobs
    .filter((j) => j.attention && j.lifecycle !== "completed")
    .sort((a, b) => order.indexOf(a.attention!.kind) - order.indexOf(b.attention!.kind));
  const ext = sim === "empty" || sim === "loading"
    ? []
    : externalItems
        .filter((e) => !dismissed.includes(e.id))
        .sort((a, b) => extOrder.indexOf(a.kind) - extOrder.indexOf(b.kind));
  const counts: Record<Filter, number> = {
    all: jobItems.length + ext.length,
    fabriek: jobItems.length,
    herdr: ext.filter((e) => e.source === "herdr").length,
    github: ext.filter((e) => e.source === "github").length,
  };
  const showJobs = filter === "all" || filter === "fabriek" ? jobItems : [];
  const showExt = filter === "all" ? ext : ext.filter((e) => e.source === filter);
  const total = showJobs.length + showExt.length;

  return (
    <section className="panel" aria-labelledby="attention-title">
      <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
        <MascotArt variant="attention" className="-my-2 h-12 w-12" />
        <div className="mr-auto">
          <h2 id="attention-title" className="text-base font-semibold">
            Needs your attention
          </h2>
          <p className="text-xs text-muted-foreground">
            {counts.all > 0 ? `${counts.all} items · decisions first` : "All clear"}
          </p>
        </div>
        <div role="group" aria-label="Filter by source" className="flex flex-wrap gap-1 rounded-md bg-muted p-1">
          {(["all", "fabriek", "herdr", "github"] as Filter[]).map((f) => {
            const Icon = f === "all" ? null : sourceMeta[f].icon;
            return (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors",
                  filter === f ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {Icon && <Icon className="size-3.5" aria-hidden="true" />}
                {f === "all" ? "All" : sourceMeta[f].label}
                <span className="font-mono tabular-nums text-muted-foreground">{counts[f]}</span>
              </button>
            );
          })}
        </div>
      </div>
      {sim === "loading" ? (
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-36 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      ) : total === 0 ? (
        <EmptyState variant="success" title="Nothing needs you right now" body="Decisions, agent prompts and pull requests waiting on you will appear here." />
      ) : (
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
          {showJobs.map((j) => (
            <AttentionItem key={j.id} job={j} />
          ))}
          {showExt.map((e) => (
            <ExternalCard key={e.id} item={e} onDismiss={() => setDismissed((d) => [...d, e.id])} />
          ))}
        </div>
      )}
    </section>
  );
}
