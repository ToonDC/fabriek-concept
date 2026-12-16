import { useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowLeft,
  X,
  BookOpen,
  Code2,
  FileText,
  ListChecks,
  Maximize2,
  FilePenLine,
  ListTree,
} from "lucide-react";
import { Streamdown, type Components } from "streamdown";
import { Button } from "@/components/ui/button";
import type { Job } from "@/lib/fabriek/data";
import { cn } from "@/lib/utils";
import { useFabriek } from "@/lib/fabriek/store";
import { planningJob, type FileName } from "@/lib/fabriek/planning/review";
import type { CloseDiscussion } from "./planning/Discussion";
import { PlanningReview } from "./planning/PlanningReview";
import "./job-markdown.css";

const components: Components = {
  pre: ({ children }) => <pre>{children}</pre>,
  code: ({ children }) => <code>{children}</code>,
  strong: ({ children }) => <strong>{children}</strong>,
};

interface DocumentProps {
  job: Pick<Job, "id" | "title">;
  file: FileName;
  title: "Specification" | "Plan";
  children: string;
  version?: number;
  openThreads?: number;
}

function ModeSwitch({
  title,
  source,
  onChange,
  labels = false,
}: {
  title: string;
  source: boolean;
  onChange: (source: boolean) => void;
  labels?: boolean;
}) {
  return (
    <div className="flex rounded-md border bg-card p-0.5">
      {[
        { label: "Preview", icon: BookOpen },
        { label: "Source", icon: Code2 },
      ].map(({ label, icon: Icon }) => (
        <button
          type="button"
          key={label}
          aria-label={title + " " + label.toLowerCase()}
          title={label === "Preview" ? "Rendered Markdown" : "Markdown source"}
          aria-pressed={source === (label === "Source")}
          onClick={() => onChange(label === "Source")}
          className={cn(
            "flex size-7 items-center justify-center gap-2 rounded text-xs font-medium text-muted-foreground hover:text-foreground aria-pressed:bg-accent aria-pressed:text-primary focus-visible:ring-2 focus-visible:ring-ring",
            labels && "size-8 sm:w-auto sm:px-3",
          )}
        >
          <Icon className="size-4" />
          {labels && <span className="hidden sm:inline">{label}</span>}
        </button>
      ))}
    </div>
  );
}

function Markdown({ source, children }: { source: boolean; children: string }) {
  return source ? (
    <pre className="whitespace-pre-wrap font-mono text-[13px] leading-6 [overflow-wrap:anywhere]">
      {children}
    </pre>
  ) : (
    <Streamdown
      mode="static"
      components={components}
      skipHtml
      controls={false}
      disallowedElements={["img", "iframe", "video", "audio", "script", "style"]}
      className="job-markdown"
    >
      {children}
    </Streamdown>
  );
}

function fileLabel({ title, version, openThreads }: DocumentProps) {
  return (
    (title === "Plan" ? "plan.md" : "spec.md") +
    (version ? " · v" + version : "") +
    (openThreads !== undefined ? " · " + openThreads + " open" : "")
  );
}

function progress(element: HTMLElement | null) {
  if (!element || element.scrollHeight <= element.clientHeight) return 0;
  return element.scrollTop / (element.scrollHeight - element.clientHeight);
}

function Reader({
  onBack,
  initialSource,
  preview,
  ...doc
}: DocumentProps & {
  onBack: () => void;
  initialSource: boolean;
  preview: RefObject<HTMLDivElement | null>;
}) {
  const { job, title, children } = doc;
  const [source, setSource] = useState(initialSource);
  const [review, setReview] = useState(false);
  const closeDiscussion = useRef<CloseDiscussion | null>(null);
  function leaveReview(leave: () => void) {
    if (closeDiscussion.current) closeDiscussion.current(leave);
    else leave();
  }
  const scroll = useRef<HTMLDivElement>(null);
  const position = useRef<number | null>(null);
  const [sections, setSections] = useState<HTMLElement[]>([]);
  const lines = children.trimEnd().split("\n").length;
  const Icon = title === "Plan" ? ListChecks : FileText;

  useLayoutEffect(() => {
    const pane = scroll.current;
    if (!pane) return;
    const fraction = position.current ?? progress(preview.current);
    pane.scrollTop = fraction * (pane.scrollHeight - pane.clientHeight);
    setSections(Array.from(pane.querySelectorAll<HTMLElement>(".job-markdown :is(h1,h2,h3)")));
  }, [source, children, preview, review]);

  return (
    <Dialog.Content
      aria-describedby={undefined}
      className="mobile-panel fixed inset-0 z-50 flex h-dvh flex-col bg-background"
      onEscapeKeyDown={(event) => {
        if (closeDiscussion.current) {
          event.preventDefault();
          closeDiscussion.current();
        }
      }}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        scroll.current?.focus({ preventScroll: true });
      }}
    >
      <div className="flex shrink-0 items-center gap-1.5 border-b bg-card px-2 py-3 sm:gap-3 sm:px-6">
        <Button
          size="sm"
          variant="outline"
          className="max-[900px]:hidden px-2"
          aria-label="Back to job"
          title="Back to job"
          onClick={() => leaveReview(onBack)}
        >
          <ArrowLeft />
          <span className="hidden sm:inline">Back to job</span>
        </Button>
        <div className="min-w-0 flex-1">
          <div className="truncate font-mono text-[11px] text-structure">
            {job.id} · {review ? doc.file : fileLabel(doc)}
          </div>
          <Dialog.Title className="truncate text-sm font-semibold">
            {title}
            <span className="hidden sm:inline"> · {job.title}</span>
          </Dialog.Title>
        </div>
        {!review && sections.length > 1 && (
          <label
            className="relative flex size-9 shrink-0 items-center justify-center rounded-md border bg-card focus-within:ring-2 focus-within:ring-ring lg:w-auto lg:gap-2 lg:px-3"
            title="Jump to section"
          >
            <ListTree className="size-4" />
            <span className="hidden text-xs font-medium lg:inline">Jump to section</span>
            <select
              value=""
              aria-label="Jump to section"
              className="absolute inset-0 w-full cursor-pointer opacity-0"
              onChange={(event) => {
                const section = sections[Number(event.target.value)];
                section?.scrollIntoView({ block: "start" });
                scroll.current?.focus({ preventScroll: true });
              }}
            >
              <option value="" disabled>
                Jump to section
              </option>
              {sections.map((section, i) => (
                <option key={i} value={i}>
                  {section.textContent}
                </option>
              ))}
            </select>
          </label>
        )}
        {!review && (
          <ModeSwitch
            labels
            title={title}
            source={source}
            onChange={(next) => {
              position.current = progress(scroll.current);
              setSource(next);
            }}
          />
        )}
        <Button
          size="sm"
          variant={review ? "outline" : "default"}
          className="h-9 px-2 sm:px-3"
          aria-label={review ? "Return to reader" : "Edit & review"}
          title={review ? "Return to reader" : "Edit & review"}
          onClick={() => {
            if (!review) position.current = progress(scroll.current);
            leaveReview(() => setReview(!review));
          }}
        >
          {review ? <BookOpen /> : <FilePenLine />}
          <span className={cn("hidden sm:inline")}>
            {review ? "Return to reader" : "Edit & review"}
          </span>
        </Button>
        <button
          className="min-[900px]:hidden touch-icon"
          aria-label="Close document"
          onClick={() => leaveReview(onBack)}
        >
          <X size={20} />
        </button>
      </div>
      {review ? (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pt-3 sm:px-6 sm:pt-5">
          <PlanningReview
            jobId={job.id}
            embeddedFile={doc.file}
            closeDiscussion={closeDiscussion}
          />
        </div>
      ) : (
        <div
          ref={scroll}
          role="region"
          aria-label={title}
          tabIndex={0}
          className="min-h-0 flex-1 overflow-auto overscroll-contain focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <article className="job-reader mx-auto min-h-full max-w-[54rem] bg-card px-5 py-7 sm:border-x sm:px-12 sm:py-12">
            <div className="mb-6 flex items-center gap-3 border-b pb-5">
              <Icon className="size-6 text-primary" />
              <h1 className="text-xl font-semibold sm:text-2xl">{title}</h1>
              <span className="ml-auto font-mono text-xs text-muted-foreground">
                {lines} {lines === 1 ? "line" : "lines"}
              </span>
            </div>
            <Markdown source={source}>{children}</Markdown>
          </article>
        </div>
      )}
    </Dialog.Content>
  );
}

export function JobMarkdown({
  expanded,
  job,
  file,
}: Pick<DocumentProps, "job" | "file"> & { expanded: boolean }) {
  const { reviews } = useFabriek();
  const versions = reviews[job.id]!.files[file];
  const latest = versions.at(-1)!;
  const title = file === "spec.md" ? "Specification" : "Plan";
  const children = latest.text;
  const count = latest.threads.filter((thread) => !thread.resolved).length;
  const doc: DocumentProps = {
    job,
    file,
    title,
    children,
    ...(job.id === planningJob || count || versions.length > 1
      ? { version: versions.length, openThreads: count }
      : {}),
  };
  const [open, setOpen] = useState(false);
  const heading = useId();
  const [source, setSource] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const Icon = title === "Plan" ? ListChecks : FileText;
  return (
    <section className="min-w-0 overflow-hidden rounded-lg border bg-card">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b bg-muted/50 px-3 py-2">
        <h3 id={heading} className="flex items-center gap-2 text-sm font-semibold">
          <Icon className="size-4 text-primary" aria-hidden="true" />
          {title}
        </h3>
        <span className="font-mono text-[11px] text-muted-foreground">{fileLabel(doc)}</span>
        <div className="ml-auto flex items-center gap-1">
          <ModeSwitch title={title} source={source} onChange={setSource} />
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground"
                aria-label={"Expand " + title.toLowerCase()}
                title={"Expand " + title.toLowerCase()}
              >
                <Maximize2 />
              </Button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-50 bg-background" />
              <Reader
                onBack={() => setOpen(false)}
                {...doc}
                preview={preview}
                initialSource={source}
              />
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
      <div
        ref={preview}
        key={source ? "source" : "preview"}
        role="region"
        aria-labelledby={heading}
        tabIndex={0}
        className={cn(
          "job-document min-w-0 overflow-auto p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          expanded ? "max-h-[clamp(12rem,38dvh,26rem)]" : "max-h-[clamp(10rem,26dvh,15rem)]",
        )}
      >
        <Markdown source={source}>{children}</Markdown>
      </div>
    </section>
  );
}
