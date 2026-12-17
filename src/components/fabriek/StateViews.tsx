import type { FabPose } from "@/lib/fabriek/fab-status";
import { FabHeader } from "./DashboardFab";
import { CircleCheck, Hourglass, Inbox, TriangleAlert, WifiOff } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useFabriek } from "@/lib/fabriek/store";
import { Skeleton } from "@/components/ui/skeleton";

const art = { empty: Inbox, success: CircleCheck, attention: TriangleAlert };

export function MascotArt({
  variant,
  className,
  alt,
}: {
  variant: keyof typeof art;
  className?: string;
  alt?: string;
}) {
  const Icon = art[variant];
  return (
    <Icon
      role={alt ? "img" : undefined}
      aria-label={alt}
      aria-hidden={!alt}
      strokeWidth={1.4}
      className={cn("p-2 text-primary", className)}
    />
  );
}

export function EmptyState({
  title,
  body,
  variant = "empty",
  action,
  className,
}: {
  title: string;
  body?: string;
  variant?: keyof typeof art;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("flex flex-col items-center justify-center px-6 py-10 text-center", className)}
    >
      <MascotArt variant={variant} className="h-36 w-36" />
      <h3 className="mt-3 text-base font-semibold">{title}</h3>
      {body && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2 p-4" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </div>
  );
}

export function StateBanner() {
  const { sim, setSim } = useFabriek();
  if (sim === "disconnected")
    return (
      <div
        role="status"
        className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-danger/30 bg-danger-soft px-4 py-2.5 text-sm text-danger"
      >
        <WifiOff className="size-4 shrink-0" aria-hidden="true" />
        <span className="font-medium">Local service unreachable.</span>
        <span className="text-foreground/80">
          Showing the last snapshot from 10:52. Actions are paused until fabriekd responds.
        </span>
        <button
          onClick={() => setSim("live")}
          className="ml-auto text-xs font-semibold underline underline-offset-2"
        >
          Retry connection
        </button>
      </div>
    );
  if (sim === "stale")
    return (
      <div
        role="status"
        className="stale-hatch mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-warning/50 bg-warning-soft px-4 py-2.5 text-sm text-warning"
      >
        <Hourglass className="size-4 shrink-0" aria-hidden="true" />
        <span className="font-medium">Data is 14 minutes old.</span>
        <span className="text-foreground/80">
          Statuses may have changed since 10:49. Animations are paused so nothing looks live.
        </span>
        <button
          onClick={() => setSim("live")}
          className="ml-auto text-xs font-semibold underline underline-offset-2"
        >
          Refresh
        </button>
      </div>
    );
  return null;
}

export function PageHeader({
  pose,
  eyebrow,
  title,
  description,
  actions,
}: {
  pose?: FabPose;
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  const content = (
    <div
      className={cn(
        "flex flex-wrap justify-between gap-3",
        pose ? "items-center" : "mb-5 items-end",
      )}
    >
      <div className={cn(pose && "flex-1 min-w-[min(100%,18rem)]")}>
        {eyebrow && (
          <div className="mb-1 font-mono text-[11px] uppercase tracking-[0.16em] text-structure">
            {eyebrow}
          </div>
        )}
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions}
    </div>
  );
  return pose ? <FabHeader pose={pose}>{content}</FabHeader> : content;
}
