import {
  Bot,
  CircleAlert,
  CircleCheck,
  Clock3,
  FileCode2,
  Folder,
  FolderTree,
  ListTodo,
  SquareTerminal,
  TestTube2,
  ChevronRight,
  BookOpen,
} from "lucide-react";
import { Plan, TraceStep } from "@/components/ai-elements/plan";
import { useStickToBottomContext } from "use-stick-to-bottom";
import type { Job } from "@/lib/fabriek/data";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import type { Story } from "@/lib/fabriek/run-stories";
import { cn } from "@/lib/utils";

export function Citation({ story }: { story: Story }) {
  return (
    <Popover>
      <PopoverTrigger
        className="ml-1 inline-flex min-h-6 items-center gap-1 rounded bg-muted px-1.5 align-middle text-[11px] font-medium text-muted-foreground hover:text-primary"
        aria-label="View sources"
      >
        <BookOpen className="size-3" aria-hidden />
        {story.files.length} sources
      </PopoverTrigger>
      <PopoverContent collisionPadding={14} className="max-w-[90vw] space-y-3 text-xs">
        <strong>Job sources</strong>
        {story.files.map(([file, summary]) => (
          <div key={file}>
            <code className="text-primary [overflow-wrap:anywhere]">{file}</code>
            <p className="mt-1 text-muted-foreground">{summary}</p>
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function FileTree({ files }: { files: Story["files"] }) {
  const folders = new Map<string, Story["files"]>();
  for (const [path, note] of files) {
    const slash = path.lastIndexOf("/");
    const dir = slash < 0 ? "Project root" : path.slice(0, slash);
    if (!folders.has(dir)) folders.set(dir, []);
    folders.get(dir)!.push([path.slice(slash + 1), note]);
  }
  return (
    <div className="space-y-2 px-4 pb-3 font-mono text-xs">
      {Array.from(folders, ([folder, items]) => (
        <div key={folder}>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Folder className="size-3.5" />
            {folder}
          </div>
          <div className="ml-1.5 border-l pl-3">
            {items.map(([name, note]) => (
              <details key={name}>
                <summary className="flex cursor-pointer list-none items-center gap-2 py-2 text-primary hover:underline">
                  <FileCode2 className="size-3.5 shrink-0" />
                  {name}
                </summary>
                <p className="pb-2 font-sans text-muted-foreground">{note}</p>
              </details>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Results({ checks, trace }: Pick<Story, "checks" | "trace">) {
  if (!checks) return null;
  const failed = checks.filter((c) => c[2] === "fail").length;
  const stale = checks.some((c) => c[2] === "stale");
  const status = failed ? failed + " failed" : stale ? "Outdated" : checks.length + " passed";
  return (
    <TraceStep
      icon={TestTube2}
      title="Test results"
      detail={
        <span className={failed ? "text-danger" : stale ? "text-warning" : "text-success"}>
          {status}
        </span>
      }
      initiallyOpen={!!failed}
    >
      <ul className="space-y-2 px-4 pb-3">
        {checks.map(([name, result, state]) => {
          const Icon = state === "pass" ? CircleCheck : state === "fail" ? CircleAlert : Clock3;
          return (
            <li key={name} className="flex items-start gap-2 text-xs">
              <Icon
                className={cn(
                  "size-3.5 shrink-0",
                  state === "pass"
                    ? "text-success"
                    : state === "fail"
                      ? "text-danger"
                      : "text-warning",
                )}
                aria-hidden
              />
              <span>
                <span className="sr-only">{state} · </span>
                {name}
              </span>
              <span className="ml-auto text-right text-muted-foreground">{result}</span>
            </li>
          );
        })}
      </ul>
      {trace && (
        <details className="mx-3 mb-3 rounded-md bg-danger-soft p-2 text-xs">
          <summary className="cursor-pointer font-medium text-danger">Stack trace</summary>
          <pre className="mt-2 whitespace-pre-wrap break-words leading-5">{trace.join("\n")}</pre>
        </details>
      )}
    </TraceStep>
  );
}

export function JobEvidence({
  story,
  running,
  waitingOn,
  command,
  output,
  streaming,
}: {
  story: Story;
  running: boolean;
  waitingOn: Job[] | null;
  command?: string | undefined;
  output: string[];
  streaming: boolean;
}) {
  const { stopScroll } = useStickToBottomContext();
  return (
    <div
      className="divide-y overflow-hidden rounded-xl border bg-card"
      onClickCapture={(event) => {
        // Expanding a trace should keep its heading in view as the content grows.
        if ((event.target as Element).closest("button, summary")) stopScroll();
      }}
    >
      {command && (
        <details open className="group/tool">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-xs hover:bg-muted/70">
            <SquareTerminal className="size-4 shrink-0 text-muted-foreground" />
            <code>{command}</code>
            <span className="ml-auto text-muted-foreground">
              {streaming ? "Running" : output.length + " lines"}
            </span>
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground group-open/tool:rotate-90" />
          </summary>
          <pre className="whitespace-pre-wrap bg-[#142b2e] px-4 py-3 font-mono text-xs leading-6 text-[#b8f5de]">
            {output.join("\n")}
            {streaming ? " ▍" : ""}
          </pre>
        </details>
      )}
      <TraceStep
        title={waitingOn ? "Proposed files" : "Files inspected"}
        icon={FolderTree}
        detail={story.files.length + " files"}
      >
        <FileTree files={story.files} />
      </TraceStep>
      {story.review && (
        <TraceStep title="Agent review" icon={Bot} detail={story.review[0]}>
          <p className="px-4 pb-3 text-[13px]">{story.review[1]}</p>
        </TraceStep>
      )}
      {!streaming && <Results {...story} />}
      {waitingOn && (
        <TraceStep
          title="Queue"
          icon={ListTodo}
          detail={waitingOn.length ? "Waiting on " + waitingOn.length : "Ready"}
          initiallyOpen
        >
          <ul className="space-y-2 px-4 pb-3 text-xs">
            {waitingOn.map((job) => (
              <li key={job.id} className="flex items-start gap-2">
                <Clock3 className="size-3.5 shrink-0 text-warning" />
                {job.id} · {job.title}
              </li>
            ))}
            <li className="text-muted-foreground">Up next · {story.plan[story.done]}</li>
          </ul>
        </TraceStep>
      )}
      <Plan steps={story.plan} done={story.done} running={running} />
    </div>
  );
}
