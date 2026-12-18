import { type ReactNode } from "react";
import { type LucideIcon, ArrowRightToLine, ArrowRightFromLine, TriangleAlert } from "lucide-react";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceLine,
  TraceTitle,
  TraceIcon,
} from "@/components/ui/trace";
import { CodeBlock, CodeBlockContent } from "@/components/ui/code-block";
import { cn } from "@/lib/utils";

export type ToolStatus = "running" | "pending" | "error" | undefined;
export function Tool({
  icon: Icon,
  title,
  status,
  detail,
  children,
  initiallyOpen = false,
  onToggle,
}: {
  icon: LucideIcon;
  title: string;
  status?: ToolStatus;
  detail?: ReactNode;
  children: ReactNode;
  initiallyOpen?: boolean;
  onToggle?: () => void;
}) {
  return (
    <Trace>
      <TraceCollapsible defaultOpen={initiallyOpen} onOpenChange={() => onToggle?.()}>
        <TraceCollapsibleTrigger
          type="button"
          className="w-full min-h-8 max-[900px]:min-h-11 gap-2"
          title={title}
        >
          <TraceLine className="flex-1 gap-2 text-[13px]" {...(status ? { status } : {})}>
            <TraceIcon
              className={cn(
                "text-primary",
                status === "error" && "text-danger",
                status === "running" && "motion-safe:animate-pulse",
              )}
            >
              <Icon />
            </TraceIcon>
            <TraceTitle
              className={cn("font-medium text-foreground", status === "error" && "text-danger")}
            >
              {title}
            </TraceTitle>
            {detail}
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="min-w-0 text-foreground max-[450px]:pl-3">
          {children}
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
type BlockProps = { label: string; children: ReactNode; error?: boolean };
function ToolBlock({
  label,
  children,
  error,
  input,
}: {
  label: string;
  children: ReactNode;
  error?: boolean;
  input: boolean;
}) {
  const Icon = error ? TriangleAlert : input ? ArrowRightToLine : ArrowRightFromLine;
  return (
    <CodeBlock size="sm" variant={error ? "destructive" : "default"}>
      <div
        className={cn(
          "flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground",
          error && "text-danger",
        )}
      >
        <Icon className="size-3.5 shrink-0" aria-hidden />
        {label}
      </div>
      <CodeBlockContent aria-label={label} wrap className="max-h-64">
        {children}
      </CodeBlockContent>
    </CodeBlock>
  );
}
export const ToolInput = (props: BlockProps) => <ToolBlock {...props} input />;
export const ToolOutput = (props: BlockProps) => <ToolBlock {...props} input={false} />;
