import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  CircleDashed,
  CircleDot,
  Clock3,
  Gavel,
  HelpCircle,
  KeyRound,
  Loader,
  PauseCircle,
  RefreshCcw,
  ShieldAlert,
  Signal,
  SignalLow,
  SignalZero,
  XCircle,
  Hourglass,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { AgentStatus, AttentionKind, Lifecycle, Telemetry, WorkState } from "@/lib/fabriek/data";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export type Tone = "neutral" | "running" | "success" | "info" | "warning" | "danger" | "stale" | "highlight";

const toneClass: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground border-border",
  running: "bg-running-soft text-running border-running/25",
  success: "bg-success-soft text-success border-success/25",
  info: "bg-info-soft text-info border-info/25",
  warning: "bg-warning-soft text-warning border-warning/30",
  danger: "bg-danger-soft text-danger border-danger/25",
  stale: "bg-stale-soft text-stale border-stale/30 border-dashed",
  highlight: "bg-highlight text-highlight-foreground border-transparent",
};

export function Pill({
  tone = "neutral",
  icon: Icon,
  children,
  className,
  tip,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
  tip?: string;
}) {
  const el = (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border px-2 text-xs font-medium",
        toneClass[tone],
        className,
      )}
    >
      {Icon && <Icon className="size-3.5 shrink-0" aria-hidden="true" />}
      {children}
    </span>
  );
  if (!tip) return el;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{el}</TooltipTrigger>
      <TooltipContent className="max-w-60">{tip}</TooltipContent>
    </Tooltip>
  );
}

export const lifecycleMeta: Record<Lifecycle, { label: string; tone: Tone; icon: LucideIcon; tip: string }> = {
  queued: { label: "Queued", tone: "neutral", icon: CircleDashed, tip: "Waiting to enter the line." },
  active: { label: "Active", tone: "running", icon: CircleDot, tip: "Work is in progress at one or more stations." },
  ready: { label: "Ready", tone: "info", icon: Gavel, tip: "Work is done; a decision or integration step remains." },
  completed: { label: "Completed", tone: "success", icon: CheckCircle2, tip: "Integrated into the target branch." },
  cancelled: { label: "Cancelled", tone: "stale", icon: Ban, tip: "Stopped. Artifacts are kept for reference." },
};

export function LifecycleBadge({ lifecycle }: { lifecycle: Lifecycle }) {
  const m = lifecycleMeta[lifecycle];
  return (
    <Pill tone={m.tone} icon={m.icon} tip={m.tip}>
      {m.label}
    </Pill>
  );
}

export const attentionMeta: Record<AttentionKind, { label: string; tone: Tone; icon: LucideIcon }> = {
  decision: { label: "Your decision", tone: "info", icon: Gavel },
  changes: { label: "Changes requested", tone: "warning", icon: ShieldAlert },
  permission: { label: "Tool permission", tone: "warning", icon: KeyRound },
  stale: { label: "Stale telemetry", tone: "stale", icon: SignalLow },
  failing: { label: "Tests failing", tone: "danger", icon: XCircle },
  renewal: { label: "Evidence outdated", tone: "warning", icon: RefreshCcw },
};

export function AttentionBadge({ kind, children }: { kind: AttentionKind; children?: ReactNode }) {
  const m = attentionMeta[kind];
  return (
    <Pill tone={m.tone} icon={m.icon}>
      {children ?? m.label}
    </Pill>
  );
}

export const workMeta: Record<WorkState, { label: string; tone: Tone; icon: LucideIcon }> = {
  running: { label: "Running", tone: "running", icon: Loader },
  idle: { label: "Idle", tone: "neutral", icon: PauseCircle },
  blocked: { label: "Blocked", tone: "danger", icon: AlertTriangle },
  done: { label: "Done", tone: "success", icon: CheckCircle2 },
};

export const agentStatusMeta: Record<AgentStatus, { label: string; tone: Tone; icon: LucideIcon; tip: string }> = {
  working: { label: "Working", tone: "running", icon: Loader, tip: "Agent reported activity recently." },
  idle: { label: "Idle", tone: "neutral", icon: PauseCircle, tip: "Agent is connected but not doing anything." },
  waiting: { label: "Waiting for permission", tone: "warning", icon: KeyRound, tip: "Agent paused until you allow or deny a tool call." },
  unknown: { label: "Unknown", tone: "stale", icon: HelpCircle, tip: "No recent observation; status can't be trusted." },
};

export const telemetryMeta: Record<Telemetry, { label: string; tone: Tone; icon: LucideIcon; tip: string }> = {
  healthy: { label: "Healthy", tone: "success", icon: Signal, tip: "Heartbeat within the last minute." },
  delayed: { label: "Delayed", tone: "warning", icon: SignalLow, tip: "Heartbeat is late, but within 5 minutes." },
  stale: { label: "Stale", tone: "stale", icon: SignalZero, tip: "No heartbeat for over 15 minutes. Data shown may be outdated." },
  unknown: { label: "No data", tone: "stale", icon: HelpCircle, tip: "This agent has never reported for the job." },
};

export const checkMeta = {
  pass: { label: "Passed", tone: "success" as Tone, icon: CheckCircle2 },
  fail: { label: "Failed", tone: "danger" as Tone, icon: XCircle },
  skipped: { label: "Skipped", tone: "neutral" as Tone, icon: CircleDashed },
  stale: { label: "Outdated", tone: "stale" as Tone, icon: Hourglass },
};

export { Clock3 };
