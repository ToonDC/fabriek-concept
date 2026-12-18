import { Tool } from "./tool";
import { type ReactNode } from "react";
import { CheckCircle2, Circle, CircleDot, ListChecks, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function TraceStep({
  title,
  icon: Icon,
  detail,
  initiallyOpen = false,
  children,
}: {
  title: string;
  icon: LucideIcon;
  detail?: ReactNode;
  initiallyOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <Tool
      icon={Icon}
      title={title}
      initiallyOpen={initiallyOpen}
      detail={
        <span className="ml-auto min-w-0 truncate text-right text-xs tabular-nums text-muted-foreground">
          {detail}
        </span>
      }
    >
      {children}
    </Tool>
  );
}

export function Plan({
  steps,
  done,
  running,
}: {
  steps: string[];
  done: number;
  running: boolean;
}) {
  return (
    <TraceStep
      title="Plan"
      initiallyOpen
      icon={ListChecks}
      detail={
        <span className="flex items-center gap-2">
          <span className="flex h-1 w-12 overflow-hidden rounded-full bg-muted" aria-hidden>
            <span className="bg-primary" style={{ width: (100 * done) / steps.length + "%" }} />
          </span>
          {done} of {steps.length} done
        </span>
      }
    >
      <ol className="space-y-2 px-4 pb-3 pt-1 text-[13px]">
        {steps.map((step, i) => {
          const current = running && i === done;
          const Icon = i < done ? CheckCircle2 : current ? CircleDot : Circle;
          return (
            <li
              key={step}
              className={cn(
                "flex items-start gap-2",
                i < done
                  ? "text-muted-foreground"
                  : current
                    ? "font-medium text-primary"
                    : "text-foreground/80",
              )}
            >
              <Icon
                aria-hidden
                className={cn(
                  "mt-0.5 size-4 shrink-0",
                  i < done ? "text-success" : !current && "text-muted-foreground/50",
                )}
              />
              <span>
                <span className="sr-only">
                  {i < done ? "Done" : current ? "In progress" : "Pending"} —{" "}
                </span>
                {step}
              </span>
            </li>
          );
        })}
      </ol>
    </TraceStep>
  );
}
