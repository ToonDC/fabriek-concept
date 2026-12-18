import { useState, type ReactNode } from "react";
import {
  CheckCircle2,
  ChevronRight,
  Circle,
  CircleDot,
  ListChecks,
  type LucideIcon,
} from "lucide-react";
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
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-10 w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-muted/70 focus-visible:outline-offset-[-3px] max-[900px]:min-h-11"
      >
        <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="min-w-0 font-medium">{title}</span>
        <span className="ml-auto text-right tabular-nums text-muted-foreground">{detail}</span>
        <ChevronRight
          className={cn("size-3.5 shrink-0 text-muted-foreground", open && "rotate-90")}
          aria-hidden
        />
      </button>
      {open && children}
    </div>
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
