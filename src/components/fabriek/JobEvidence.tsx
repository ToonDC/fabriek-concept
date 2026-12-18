import { withReplies } from "@/lib/fabriek/run-activity";
import { TraceCard } from "./TraceCard";
import { FileStrip } from "./ChatAttachments";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { MessageSquare } from "lucide-react";
import { Tool, ToolOutput } from "@/components/ai-elements/tool";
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
        className="ml-1 inline-flex min-h-6 items-center gap-1 px-1 align-middle text-[11px] font-medium text-muted-foreground hover:text-primary"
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
          <div className="ml-1.5 pl-3">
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
        <details className="mx-3 mb-3 py-2 text-xs">
          <summary className="cursor-pointer font-medium text-danger">Stack trace</summary>
          <pre className="mt-2 whitespace-pre-wrap break-words leading-5">{trace.join("\n")}</pre>
        </details>
      )}
    </TraceStep>
  );
}

function Reviewer({ review, turns }: { review: [string, string]; turns: Story["reviewChat"] }) {
  const [name, summary] = review;
  return (
    <TraceStep title="Agent review" icon={Bot} detail={name}>
      <p className="pb-2 text-[13px]">{summary}</p>
      {turns && (
        <Dialog>
          <DialogTrigger className="inline-flex min-h-10 items-center gap-2 text-xs font-medium text-primary hover:underline">
            <MessageSquare className="size-4" />
            Open {name} chat
          </DialogTrigger>
          <DialogContent className="max-h-[90dvh] overflow-auto">
            <DialogHeader>
              <DialogTitle>{name} · Agent review</DialogTitle>
              <DialogDescription>Simulated subagent conversation</DialogDescription>
            </DialogHeader>
            <ol className="space-y-4 text-sm">
              {turns.map(([who, text], i) => (
                <li key={i}>
                  <strong className="text-xs text-primary">{who}</strong>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </DialogContent>
        </Dialog>
      )}
    </TraceStep>
  );
}

// The sample shows the same editor snippet with each job palette.
function PalettePreview({ palettes }: { palettes: NonNullable<Story["palettes"]> }) {
  return (
    <FileStrip
      files={palettes.map(([filename, string, comment, selection]) => {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="300" viewBox="0 0 520 300">
    <rect width="520" height="300" fill="#141b25"/>
    <g font-family="monospace" font-size="21" fill="#e1e9fa">
    <text x="24" y="46" font-weight="bold">${filename}</text>
    <text x="24" y="112" fill="${comment}">// Open the current project</text>
    <text x="24" y="156">const name = <tspan fill="${string}">"Atlas"</tspan></text>
    <rect x="20" y="180" width="238" height="34" fill="${selection}"/>
    <text x="24" y="204">openProject(name)</text></g></svg>`;
        return {
          type: "file",
          filename,
          mediaType: "image/svg+xml",
          url: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg),
        };
      })}
    />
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
      className="min-w-0 space-y-1"
      onClickCapture={(event) => {
        // Expanding a trace should keep its heading in view as the content grows.
        if ((event.target as Element).closest("button, summary")) stopScroll();
      }}
    >
      {story.activity &&
        withReplies(story.activity).map((entry, index) => <TraceCard key={index} {...entry} />)}
      {story.palettes && <PalettePreview palettes={story.palettes} />}
      {command && (
        <Tool
          icon={SquareTerminal}
          title={command}
          initiallyOpen
          status={streaming ? "running" : undefined}
          detail={
            <span className="ml-auto shrink-0 text-xs text-muted-foreground">
              {streaming ? "Running" : output.length + " lines"}
            </span>
          }
        >
          <ToolOutput label="Output">
            {output.join("\n")}
            {streaming ? " ▍" : ""}
          </ToolOutput>
        </Tool>
      )}
      <TraceStep
        title={waitingOn ? "Proposed files" : "Files inspected"}
        icon={FolderTree}
        detail={story.files.length + " files"}
      >
        <FileTree files={story.files} />
      </TraceStep>
      {story.review && <Reviewer review={story.review} turns={story.reviewChat} />}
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
