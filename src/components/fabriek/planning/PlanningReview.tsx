import { FabHeader } from "../DashboardFab";
import { type Ref, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  ChevronRight,
  Code2,
  FileText,
  GitCompare,
  History,
  ListChecks,
  MessageSquare,
  MousePointerClick,
  PencilLine,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { useFabriek } from "@/lib/fabriek/store";
import { planningJob, type FileName, type Thread } from "@/lib/fabriek/planning/review";
import { cn } from "@/lib/utils";
import { DocumentLines, RevisionDiff } from "./Document";
import { Discussion, ThreadIndex, type CloseDiscussion, type Focus } from "./Discussion";
import { RevisionEditor, type RevisionRequest } from "./RevisionEditor";
import { LoadingRows, StateBanner } from "../StateViews";

const files = ["spec.md", "plan.md"] as const;
const modes = [
  ["Read", BookOpen],
  ["Source", Code2],
  ["Revision diff", GitCompare],
] as const;

export function PlanningReview({
  jobId = planningJob,
  embeddedFile,
  closeDiscussion,
}: {
  jobId?: string;
  embeddedFile?: FileName;
  closeDiscussion?: Ref<CloseDiscussion>;
}) {
  const { jobs, projectName, sim, reviews, updateReview } = useFabriek();
  const planning = reviews[jobId]!;
  const job = jobs.find((j) => j.id === jobId);
  const [file, setFile] = useState<FileName>(embeddedFile ?? "spec.md");
  const container = useRef<HTMLDivElement>(null);
  const versions = planning.files[file];
  const [version, setVersion] = useState(versions.length);
  const [base, setBase] = useState(version - 1);
  const [mode, setMode] = useState<(typeof modes)[number][0]>("Read");
  const [focus, setFocus] = useState<Focus | null>(null);
  const [composer, setComposer] = useState(0);
  const [panel, setPanel] = useState(false);
  const [editing, setEditing] = useState<RevisionRequest | null>(null);
  const mobile = useIsMobile();
  const current = versions[version - 1]!;
  const count = current.threads.filter((t) => !t.resolved).length;
  const diff = mode === "Revision diff";
  function changeVersion(name: FileName, v: number) {
    setFile(name);
    setVersion(v);
    setBase(Math.max(1, v - 1));
    setFocus(null);
    setPanel(false);
    setMode("Read");
  }
  function select(next: Focus | null) {
    setFocus(next);
    setPanel(false);
    if (next && diff) setMode("Read");
  }
  function openThread(t: Thread) {
    select({ start: t.start, end: t.end, threadId: t.id });
  }
  function revise(request: RevisionRequest) {
    setEditing(request);
    setPanel(false);
  }
  const index = (
    <ThreadIndex
      key={file + version}
      revision={current}
      version={version}
      openThread={openThread}
      activeId={focus?.threadId}
    />
  );
  if (sim === "loading" || !job || sim === "empty")
    return (
      <>
        {!embeddedFile && (
          <FabHeader pose="idle">
            <strong>Planning review</strong>
          </FabHeader>
        )}
        {sim === "loading" ? (
          <LoadingRows />
        ) : (
          <div className="panel p-8 text-center text-sm">No planning documents available.</div>
        )}
      </>
    );
  const controls = (
    <div className="flex flex-wrap items-center gap-2 max-[380px]:gap-1 max-[380px]:[&_svg]:hidden">
      <Button
        variant="outline"
        size="sm"
        className="gap-1 px-2 min-[900px]:hidden"
        onClick={() => {
          setPanel(true);
        }}
      >
        <MessageSquare />
        Threads ({count})
      </Button>
      <label className="flex items-center gap-1 rounded-md border bg-card px-1 text-xs sm:px-2">
        <History className="size-4 text-muted-foreground" />
        <select
          aria-label="View revision"
          className="h-8 cursor-pointer bg-card font-medium"
          value={version}
          onChange={(e) => changeVersion(file, Number(e.target.value))}
        >
          {versions
            .map((r, i) => (
              <option key={i} value={i + 1}>
                v{i + 1}
                {mobile
                  ? null
                  : i === versions.length - 1
                    ? " · Latest"
                    : ` · ${r.threads.filter((t) => !t.resolved).length} open`}
              </option>
            ))
            .reverse()}
        </select>
      </label>
      {version === versions.length ? (
        <Button size="sm" className="gap-1 px-2" onClick={() => revise({})}>
          <Plus />
          New revision
        </Button>
      ) : (
        <Button size="sm" onClick={() => changeVersion(file, versions.length)}>
          View latest
        </Button>
      )}
    </div>
  );
  return (
    <div ref={container} className="mx-auto max-w-[1480px] pb-10">
      {!embeddedFile && <StateBanner />}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        {embeddedFile ? (
          <h2 className="text-lg font-semibold">Edit &amp; review</h2>
        ) : (
          <FabHeader pose={count ? "attention" : "idle"} className="fab-planning">
            <div className="flex flex-wrap items-center gap-3 justify-between">
              <div>
                <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <Link
                    to="/projects/$projectId"
                    params={{ projectId: job.project }}
                    search={{}}
                    className="relative max-[900px]:after:absolute max-[900px]:after:inset-x-0 max-[900px]:after:-inset-y-3.5 hover:underline"
                  >
                    {projectName(job.project)}
                  </Link>
                  <ChevronRight className="size-3" />
                  <span className="font-mono">{job.id}</span>
                  <ChevronRight className="size-3" />
                  Planning
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="max-[900px]:hidden text-2xl font-bold tracking-tight">
                    Planning review
                  </h1>
                  <span className="max-[900px]:font-semibold max-[900px]:text-foreground text-sm text-muted-foreground">
                    {job.title}
                  </span>
                </div>
              </div>
              {!mobile && controls}
            </div>
          </FabHeader>
        )}
        {(mobile || embeddedFile) && controls}
      </div>
      <div className="grid items-start gap-4 min-[900px]:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_370px]">
        <div className="panel min-w-0">
          <div
            className={cn(
              "sticky max-[900px]:static z-10 rounded-t-lg border-b bg-card",
              embeddedFile ? "top-0" : "top-14",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-3 px-3 sm:px-5">
              <div className="flex flex-wrap gap-4 max-[900px]:gap-2">
                {(embeddedFile ? [embeddedFile] : files).map((name) => {
                  const Icon = name === "spec.md" ? FileText : ListChecks;
                  return (
                    <button
                      key={name}
                      disabled={!!embeddedFile}
                      onClick={() => {
                        if (name !== file) changeVersion(name, planning.files[name].length);
                      }}
                      aria-pressed={file === name}
                      className={cn(
                        "flex items-center gap-2 border-b-2 py-4 max-[900px]:py-2 font-mono text-sm",
                        file === name
                          ? "border-primary font-semibold text-primary"
                          : "border-transparent text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Icon className="size-4" />
                      {mobile ? (name === "spec.md" ? "Specification" : "Plan") : name}
                    </button>
                  );
                })}
              </div>
              <div className="my-1.5 flex max-[900px]:w-full max-[900px]:[&>button]:flex-1 max-[900px]:[&>button]:justify-center max-[900px]:[&>button]:px-1 rounded-md bg-muted p-0.5">
                {modes.map(([label, Icon]) => (
                  <button
                    key={label}
                    disabled={label === "Revision diff" && versions.length < 2}
                    title={
                      label === "Revision diff" && versions.length < 2
                        ? "Save a second revision to compare changes"
                        : undefined
                    }
                    aria-pressed={label === mode}
                    className={cn(
                      "flex items-center gap-1.5 rounded px-2 py-1.5 text-xs font-medium disabled:opacity-50",
                      mode === label
                        ? "bg-card text-primary shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                    onClick={() => {
                      if (label === "Revision diff" && version === 1) {
                        setVersion(versions.length);
                        setBase(1);
                        setFocus(null);
                      }
                      setMode(label);
                    }}
                  >
                    <Icon className="size-3.5" />
                    {mobile && label === "Revision diff" ? "Diff" : label}
                  </button>
                ))}
              </div>
            </div>
            {mobile && !diff ? (
              <details className="px-3 text-xs text-muted-foreground border-t">
                <summary className="cursor-pointer leading-5 py-3">
                  v{version} details ·{" "}
                  {focus && !focus.threadId
                    ? "Tap another number to extend"
                    : "Tap a line number to comment"}
                </summary>
                <p className="pb-3">
                  {current.author} · {current.summary}
                </p>
              </details>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
                {diff ? (
                  <div className="flex items-center gap-2">
                    Compare
                    <select
                      aria-label="Compare from"
                      value={base}
                      className="rounded border bg-card px-2 py-1 text-foreground"
                      onChange={(e) => setBase(Number(e.target.value))}
                    >
                      {versions.slice(0, version - 1).map((_, i) => (
                        <option value={i + 1} key={i}>
                          v{i + 1}
                        </option>
                      ))}
                    </select>
                    →{" "}
                    <select
                      aria-label="Compare to"
                      value={version}
                      className="rounded border bg-card px-2 py-1 text-foreground"
                      onChange={(e) => {
                        setVersion(Number(e.target.value));
                        setFocus(null);
                      }}
                    >
                      {versions.map(
                        (_, i) =>
                          i + 1 > base && (
                            <option key={i} value={i + 1}>
                              v{i + 1}
                            </option>
                          ),
                      )}
                    </select>
                  </div>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <PencilLine className="size-3.5" />v{version} · {current.author} ·{" "}
                    {current.summary}
                  </span>
                )}
                {!diff && (
                  <span className="flex items-center gap-1.5">
                    <MousePointerClick className="size-3.5" />
                    Click or drag line numbers to comment
                  </span>
                )}
                {diff && <span>{current.summary}</span>}
              </div>
            )}
          </div>
          {diff ? (
            <RevisionDiff before={versions[base - 1]!.text} after={current.text} />
          ) : (
            <DocumentLines
              key={file + version}
              revision={current}
              source={mode === "Source"}
              selection={focus}
              extendOnTap={mobile && !!focus && !focus.threadId}
              select={(range, extending) => {
                if (!extending) setComposer((id) => id + 1);
                select(range);
              }}
              openThread={openThread}
            >
              {focus && (
                <Discussion
                  jobId={jobId}
                  closeRef={closeDiscussion}
                  key={focus.threadId ?? "compose-" + composer}
                  file={file}
                  version={version}
                  focus={focus}
                  select={select}
                  revise={revise}
                />
              )}
            </DocumentLines>
          )}
        </div>
        {!mobile && (
          <aside
            aria-label="Document feedback"
            className={cn(
              "panel sticky hidden max-h-[calc(100dvh-92px)] min-w-0 overflow-y-auto md:block",
              embeddedFile ? "top-0" : "top-[72px]",
            )}
          >
            {index}
          </aside>
        )}
      </div>
      {mobile && (
        <Sheet open={panel} onOpenChange={(v) => setPanel(v)}>
          <SheetContent
            onCloseAutoFocus={(event) => {
              if (focus) event.preventDefault();
            }}
            side="bottom"
            aria-describedby={undefined}
            className="max-h-[90dvh] overflow-y-auto rounded-t-xl p-0 pt-9"
          >
            <SheetTitle className="sr-only">Document feedback</SheetTitle>
            {index}
          </SheetContent>
        </Sheet>
      )}
      {editing && (
        <RevisionEditor
          jobId={jobId}
          request={editing}
          text={current.text}
          file={file}
          version={version}
          close={() => {
            setEditing(null);
          }}
          save={(text, summary, resolve) => {
            updateReview(jobId, {
              type: "revision",
              file,
              version,
              text,
              summary,
              resolve: resolve ? editing.threadId : undefined,
            });
            setEditing(null);
            setBase(version);
            setVersion(version + 1);
            setMode("Revision diff");
            setFocus(null);
            if (embeddedFile) container.current?.parentElement?.scrollTo?.(0, 0);
            else window.scrollTo(0, 0);
          }}
        />
      )}
    </div>
  );
}
