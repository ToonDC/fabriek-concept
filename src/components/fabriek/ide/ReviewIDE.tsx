import { FabHeader } from "../DashboardFab";
import { reviewPose } from "@/lib/fabriek/fab-status";
import { useIsMobile } from "@/hooks/use-mobile";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import {
  ProjectSelect,
  useProjectScope,
  useMobileNavigation,
  useScreenState,
} from "../mobile-navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useLayoutEffect, useRef } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  Clock3,
  FileDiff,
  Files,
  GitBranch,
  GitCommitHorizontal,
  GitMerge,
  GitPullRequest,
  GitPullRequestDraft,
  MessageSquare,
  PanelRight,
  SquareCode,
  SlidersHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useFabriek } from "@/lib/fabriek/store";
import { codeLocation, type CodeThread, type PullRequest } from "@/lib/fabriek/project-prs";
import { changesFor, worktrees, type FileChange } from "@/lib/fabriek/worktrees";
import { Button } from "@/components/ui/button";
import { EmptyState, LoadingRows, StateBanner } from "../StateViews";
import { CodeDiff, Stats, threadFocus, type CodeFocus } from "./CodeDiff";

type Selection = { prId: string | undefined; onSelect: (id: string | undefined) => void };

function PullRequests({ prs, prId, onSelect }: Selection & { prs: PullRequest[] }) {
  const { projectName } = useFabriek();
  return (
    <>
      <nav
        aria-label="Pull requests"
        className="hidden min-h-0 flex-col border-r bg-muted/25 min-[900px]:flex"
      >
        <h2 className="flex items-center gap-2 border-b px-4 py-4 text-sm font-semibold">
          <GitPullRequest className="size-4 text-primary" />
          Pull requests{" "}
          <span className="ml-auto rounded bg-muted px-1.5 font-mono text-xs">{prs.length}</span>
        </h2>
        <div className="min-h-0 flex-1 divide-y overflow-y-auto">
          {prs.map((p) => {
            const Icon =
              p.state === "Draft"
                ? GitPullRequestDraft
                : p.state === "Ready to merge"
                  ? GitMerge
                  : GitPullRequest;
            return (
              <button
                key={p.id}
                onClick={() => onSelect(p.id)}
                aria-current={p.id === prId}
                className="grid w-full grid-cols-[auto_1fr] gap-x-2 gap-y-1.5 border-l-[3px] border-l-transparent px-3 py-3.5 text-left hover:bg-muted aria-[current=true]:border-l-primary aria-[current=true]:bg-accent/65"
              >
                <Icon
                  className={cn(
                    "mt-0.5 size-4",
                    p.state === "Draft"
                      ? "text-muted-foreground"
                      : p.state === "Ready to merge"
                        ? "text-success"
                        : "text-primary",
                  )}
                />
                <span className="text-[13px] font-semibold leading-5">{p.title}</span>
                <span className="col-start-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                  {projectName(p.project)} <span className="font-mono">{p.ref}</span>
                  <span
                    aria-label={"CI " + p.ci}
                    title={"CI " + p.ci}
                    className={cn(
                      "ml-auto size-2 shrink-0 rounded-full",
                      p.ci === "Failed"
                        ? "bg-danger"
                        : p.ci === "Pending"
                          ? "bg-warning"
                          : "bg-success",
                    )}
                  />
                </span>
              </button>
            );
          })}
        </div>
        <p className="flex items-center gap-2 border-t px-4 py-3 text-xs text-muted-foreground">
          <SquareCode className="size-4" />
          Sample worktrees
        </p>
      </nav>
    </>
  );
}

function Inspector({
  pr,
  files,
  active,
  reset,
  done,
}: {
  done?: () => void;
  reset: () => void;
  pr: PullRequest;
  files: FileChange[];
  active: FileChange | undefined;
}) {
  const { comparisons, setComparison } = useFabriek();
  const { commits } = worktrees[pr.id]!;
  const all = commits.map((c) => c.sha);
  const current = comparisons[pr.id] ?? { commits: all };
  const selected = current.commits;
  function setCommits(next: string[]) {
    reset();
    setComparison(pr.id, { ...current, commits: next });
  }
  const action =
    "rounded px-1.5 py-1 text-xs font-medium text-primary hover:bg-accent disabled:opacity-40";
  return (
    <aside
      aria-label="Comparison"
      className="min-w-0 overflow-y-auto border-b bg-muted/20 lg:col-start-2 lg:row-start-1 lg:border-b-0 lg:border-l"
    >
      <h2 className="flex items-center gap-1.5 px-3 pt-3 text-sm font-semibold">
        <GitCommitHorizontal className="size-4 text-primary" />
        Commits{" "}
        <span className="font-mono text-xs text-muted-foreground">
          {selected.length}/{all.length}
        </span>
        <button
          className={cn(action, "ml-auto")}
          disabled={selected.length === all.length}
          onClick={() => setCommits(all)}
        >
          All
        </button>
        <button className={action} disabled={!selected.length} onClick={() => setCommits([])}>
          Clear
        </button>
      </h2>
      <p className="px-3 pb-2 pt-1 text-xs leading-5 text-muted-foreground">
        Compare checked commits with <code>main</code>.
      </p>
      {commits.map((c) => {
        const checked = selected.includes(c.sha);
        return (
          <label
            key={c.sha}
            className="flex cursor-pointer items-start gap-2 px-3 py-2.5 hover:bg-muted"
          >
            <input
              type="checkbox"
              className="mt-0.5 size-4 shrink-0 accent-primary"
              checked={checked}
              aria-label={c.title}
              onChange={() =>
                setCommits(checked ? selected.filter((s) => s !== c.sha) : [...selected, c.sha])
              }
            />
            <span className="space-y-1 text-[13px] font-medium leading-5">
              {c.title}
              <span className="block text-xs font-normal text-muted-foreground">
                <code className="text-primary">{c.sha}</code> · {c.author}
              </span>
            </span>
          </label>
        );
      })}
      <h2 className="mt-3 flex items-center gap-2 border-t px-3 py-3 text-sm font-semibold">
        <Files className="size-4 text-primary" />
        Changed files{" "}
        <span className="font-mono text-xs text-muted-foreground">{files.length}</span>
      </h2>
      {files.map((file) => (
        <button
          key={file.path}
          onClick={() => {
            if (file !== active) reset();
            setComparison(pr.id, { ...current, path: file.path });
            done?.();
          }}
          aria-pressed={file === active}
          className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-muted aria-pressed:bg-accent/70"
        >
          <FileDiff className="size-4 shrink-0 text-muted-foreground" />
          <span className="flex-1 break-all font-mono text-xs">{file.path}</span>
          <Stats file={file} />
        </button>
      ))}
    </aside>
  );
}

function Threads({
  pr,
  jump,
  expanded,
}: {
  pr: PullRequest;
  jump: (thread: CodeThread) => void;
  expanded: boolean;
}) {
  const { resolveComment, sim } = useFabriek();
  const [resolved, setResolved] = useState(false);
  const threads = resolved ? pr.resolvedComments : pr.comments;
  return (
    <details className="shrink-0 border-t" open={expanded && pr.comments.length > 0}>
      <summary className="cursor-pointer bg-muted/40 px-4 py-2 text-xs font-semibold">
        <MessageSquare className="mx-1.5 inline size-3.5" />
        Open PR comments ({pr.comments.length})
        {pr.resolvedComments.length > 0 && (
          <span className="ml-2 font-normal text-muted-foreground">
            {pr.resolvedComments.length} resolved
          </span>
        )}
      </summary>
      <div className="min-[900px]:max-h-[22dvh] divide-y overflow-y-auto">
        {(resolved || pr.resolvedComments.length > 0) && (
          <button
            className="px-4 py-2 text-xs font-semibold text-primary hover:underline"
            onClick={() => setResolved(!resolved)}
          >
            {resolved ? "Show open comments" : "Show resolved comments"}
          </button>
        )}
        {!threads.length && (
          <p className="p-3 text-sm text-muted-foreground">
            No {resolved ? "resolved" : "unresolved"} comments.
          </p>
        )}
        {threads.map((t) => (
          <article key={t.id} className="flex items-start gap-3 px-4 py-3">
            <button
              className="group min-w-0 flex-1 text-left text-xs"
              onClick={() => jump(t)}
              title="Open discussion in its original comparison"
            >
              <strong>{t.comments[0]!.author}</strong>{" "}
              <code className="ml-1 break-all text-primary group-hover:underline">
                {codeLocation(t)}
              </code>
              {t.commits.length !== worktrees[pr.id]!.commits.length && (
                <span className="ml-2 text-muted-foreground">{t.commits.length} selected</span>
              )}
              <span className="mt-1 block text-[13px] leading-5 [overflow-wrap:anywhere]">
                {t.comments[0]!.body}
              </span>
              <span className="font-medium text-primary">
                {t.comments.length > 1
                  ? t.comments.length === 2
                    ? "1 reply"
                    : t.comments.length - 1 + " replies"
                  : "View discussion"}
              </span>
            </button>
            {!resolved && (
              <Button
                variant="outline"
                size="sm"
                disabled={sim === "disconnected"}
                onClick={() => resolveComment(pr.id, t.id)}
              >
                Resolve
              </Button>
            )}
          </article>
        ))}
      </div>
    </details>
  );
}

function Workspace({ pr }: { pr: PullRequest }) {
  const { projectName, openPR, comparisons, setComparison } = useFabriek();
  const mobile = useIsMobile();
  const [details, setDetails] = useState(false);
  const [panel, setPanel] = useState<"commits" | "threads" | null>(null);
  const [showInspector, setInspector] = useState(true);
  const [focus, select] = useState<CodeFocus | null>(null);
  const tree = worktrees[pr.id]!;
  const current = comparisons[pr.id];
  const commits = tree.commits
    .map((c) => c.sha)
    .filter((sha) => !current || current.commits.includes(sha));
  const files = current ? changesFor(tree, current.commits) : pr.files;
  const file = files.find((f) => f.path === current?.path) ?? files[0];
  const CI = pr.ci === "Failed" ? CircleAlert : pr.ci === "Pending" ? Clock3 : CheckCircle2;
  const position = file ? files.indexOf(file) : -1;
  function step(delta: number) {
    const next = files[position + delta];
    if (!next) return;
    select(null);
    setComparison(pr.id, { path: next.path, commits });
    document.getElementById("file-bar")?.scrollIntoView?.({ block: "nearest" });
  }
  const controls = (
    <div className="ide-controls flex items-center gap-2 flex-wrap max-[900px]:gap-1 max-[900px]:border-b max-[900px]:px-3 max-[900px]:py-2">
      {pr.state !== "Draft" && (
        <Button size="sm" onClick={() => openPR(pr.id)}>
          <GitPullRequest />
          {mobile ? "Review" : "Review full PR"}
        </Button>
      )}
      <Button
        size="sm"
        variant="outline"
        aria-pressed={mobile ? panel === "commits" : showInspector}
        aria-label="Toggle commits and files"
        title="Toggle commits and files"
        onClick={() => (mobile ? setPanel("commits") : setInspector(!showInspector))}
      >
        <PanelRight />
        <span className="lg:hidden">Commits & files</span>
      </Button>
      {mobile && (
        <Button
          size="sm"
          variant="outline"
          aria-label="PR comments"
          onClick={() => setPanel("threads")}
        >
          <MessageSquare />
          {pr.comments.length}
        </Button>
      )}
    </div>
  );
  const threads = (
    <Threads
      pr={pr}
      expanded={mobile || !focus}
      jump={(t) => {
        setComparison(pr.id, { path: t.path, commits: t.commits });
        setPanel(null);
        select(threadFocus(t));
      }}
    />
  );
  return (
    <div className="flex min-h-0 min-w-0 flex-col">
      <FabHeader pose={reviewPose(pr)} className="fab-dense fab-inset shrink-0">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="min-w-0 flex-1 basis-64">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {!mobile && (
                <strong className="text-primary">
                  {projectName(pr.project)} · {pr.ref}
                </strong>
              )}
              <span>{pr.state}</span>
              <span
                className={cn(
                  "inline-flex items-center gap-1",
                  pr.ci === "Failed"
                    ? "text-danger"
                    : pr.ci === "Pending"
                      ? "text-warning"
                      : "text-success",
                )}
              >
                <CI className="size-3.5" />
                CI {pr.ci.toLowerCase()}
              </span>
            </div>
            <h1 className="my-1 text-lg font-semibold leading-snug">
              {mobile ? (
                <button
                  className="text-left w-full flex items-center justify-between gap-2"
                  aria-expanded={details}
                  onClick={() => setDetails(!details)}
                >
                  {pr.title}
                  <ChevronRight size={18} className={cn("shrink-0", details && "rotate-90")} />
                </button>
              ) : (
                pr.title
              )}
            </h1>
            {(!mobile || details) && (
              <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                <GitBranch className="size-3.5" />
                main <ArrowLeft className="size-3.5" />
                <span className="break-all text-primary">{tree.branch}</span>
              </div>
            )}
          </div>
          {!mobile && controls}
        </div>
      </FabHeader>
      {mobile && controls}
      <div
        className={cn(
          "grid min-h-0 flex-1 grid-cols-1 lg:grid-rows-1",
          showInspector && "lg:grid-cols-[minmax(0,1fr)_238px] xl:grid-cols-[minmax(0,1fr)_280px]",
        )}
      >
        {mobile ? (
          <Sheet
            open={panel !== null}
            onOpenChange={(v) => {
              if (!v) setPanel(null);
            }}
          >
            <SheetContent aria-describedby={undefined}>
              <SheetHeader>
                <SheetTitle>{panel === "commits" ? "Commits & files" : "PR comments"}</SheetTitle>
              </SheetHeader>
              {panel === "commits" ? (
                <Inspector
                  reset={() => select(null)}
                  done={() => setPanel(null)}
                  pr={pr}
                  files={files}
                  active={file}
                />
              ) : (
                threads
              )}
            </SheetContent>
          </Sheet>
        ) : (
          showInspector && (
            <Inspector reset={() => select(null)} pr={pr} files={files} active={file} />
          )
        )}
        <div className="flex min-w-0 flex-col lg:min-h-0">
          {file ? (
            <CodeDiff
              navigation={
                mobile ? (
                  <div id="file-bar" className="flex items-center ml-auto text-xs font-medium">
                    <button
                      className="touch-icon disabled:opacity-30"
                      aria-label="Previous file"
                      disabled={position === 0}
                      onClick={() => step(-1)}
                    >
                      <ChevronLeft size={18} />
                    </button>
                    {position + 1} / {files.length}
                    <button
                      className="touch-icon disabled:opacity-30"
                      aria-label="Next file"
                      disabled={position === files.length - 1}
                      onClick={() => step(1)}
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                ) : null
              }
              file={file}
              pr={pr}
              focus={focus}
              select={select}
              commits={commits}
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-sm text-muted-foreground">
              <GitCommitHorizontal className="size-8" />
              Select commits to compare with main.
              <Button
                size="sm"
                variant="outline"
                onClick={() => setComparison(pr.id, { commits: tree.commits.map((c) => c.sha) })}
              >
                Select all commits
              </Button>
            </div>
          )}
          {!mobile && threads}
        </div>
      </div>
    </div>
  );
}

export function ReviewIDE({ prId, onSelect }: Selection) {
  const {
    prs,
    project: desktopProject,
    setProject,
    ideSearch: desktopSearch,
    projectName,
    sim,
    setIdeSearch: desktopSetSearch,
  } = useFabriek();
  const mobile = useIsMobile();
  const [showFilters, setShowFilters] = useState(false);
  const { setActivePR } = useMobileNavigation();
  const [savedScope, setScope] = useProjectScope(prId ? null : "ide.project", "all");
  const [savedQuery, setQuery] = useScreenState(prId ? null : "ide.search", "");
  const target = prs.find((p) => p.id === prId);
  const missing = !!prId && !target;
  function matchesFilters(p: PullRequest, project: string, search: string) {
    const text = search.trim().toLowerCase();
    return (
      (project === "all" || project === p.project) &&
      [p.title, p.ref, projectName(p.project), worktrees[p.id]!.branch].some((field) =>
        field.toLowerCase().includes(text),
      )
    );
  }
  // Opening a different PR from the bell temporarily bypasses incompatible
  // filters. Leave the saved values intact so Back can restore the list.
  const suspended = target && !matchesFilters(target, savedScope, savedQuery);
  const scope = suspended ? "all" : savedScope;
  const query = suspended ? "" : savedQuery;
  function filter(project: string, search: string) {
    setScope(project);
    setQuery(search);
    if (target && !matchesFilters(target, project, search)) onSelect(undefined);
  }
  const project = mobile ? scope : desktopProject;
  const search = mobile ? query : desktopSearch;
  const q = search.trim();
  const matches = prs.filter((p) => matchesFilters(p, project, search));
  const pr =
    sim === "loading" || (mobile && sim === "empty") ? undefined : prId ? target : matches[0];
  const lastDesktopMatch = useRef<string | undefined>(undefined);
  const included = !!pr && matches.includes(pr);
  useLayoutEffect(() => {
    // Desktop filters live in the global toolbar. Distinguish toolbar edits
    // from arriving at a linked review or crossing the layout breakpoint.
    if (mobile || !prId || !pr || included) {
      lastDesktopMatch.current = !mobile && included ? prId : undefined;
      return;
    }
    if (lastDesktopMatch.current === prId) {
      onSelect(undefined);
      return;
    }
    if (desktopProject !== "all" && desktopProject !== pr.project) setProject("all");
    if (desktopSearch) desktopSetSearch("");
  }, [
    prId,
    pr,
    included,
    mobile,
    desktopProject,
    desktopSearch,
    setProject,
    desktopSetSearch,
    onSelect,
  ]);
  useLayoutEffect(() => {
    setActivePR?.(pr?.id);
    return () => setActivePR?.(undefined);
  }, [pr?.id, setActivePR]);
  if (sim === "loading")
    return (
      <>
        <FabHeader pose="thinking">
          <strong>Review IDE</strong>
        </FabHeader>
        <LoadingRows />
      </>
    );
  return (
    <>
      <StateBanner />
      {!pr && (
        <FabHeader pose={missing ? "warning" : "idle"}>
          <strong>Review IDE</strong>
        </FabHeader>
      )}
      {mobile && pr && (
        <div className="flex min-w-0 gap-2 mb-2">
          <select
            className="mobile-select flex-1"
            aria-label="Choose pull request"
            value={pr.id}
            onChange={(e) => onSelect(e.target.value)}
          >
            {matches.map((p) => (
              <option key={p.id} value={p.id}>
                {projectName(p.project)} {p.ref} · {p.title}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            variant="outline"
            aria-expanded={showFilters}
            onClick={() => setShowFilters(!showFilters)}
          >
            <SlidersHorizontal />
            Filters{q || scope !== "all" ? " •" : ""}
          </Button>
        </div>
      )}
      {mobile && (showFilters || !pr) && (
        <div className="grid gap-2 mb-2 grid-cols-2">
          <Input
            type="search"
            aria-label="Search pull requests"
            placeholder="Search PRs…"
            className="bg-card min-w-0 h-11"
            value={query}
            onChange={(e) => filter(scope, e.target.value)}
          />
          <ProjectSelect value={scope} onChange={(value) => filter(value, query)} />
        </div>
      )}
      {pr ? (
        <section
          aria-label="Review IDE"
          className="panel grid min-w-0 grid-cols-1 min-[900px]:overflow-hidden min-[900px]:grid-cols-[216px_minmax(0,1fr)] lg:h-[calc(100dvh-90px)] lg:min-h-[560px] xl:grid-cols-[262px_minmax(0,1fr)]"
        >
          {!mobile && <PullRequests prs={matches} prId={pr.id} onSelect={onSelect} />}
          <Workspace key={pr.id} pr={pr} />
        </section>
      ) : (
        <EmptyState
          title={
            missing
              ? "Pull request unavailable"
              : q
                ? "No matching pull requests"
                : "No pull requests in this view"
          }
          action={
            missing && prs[0] ? (
              <Button onClick={() => onSelect(prs[0]!.id)}>View available PR</Button>
            ) : (
              q && (
                <Button
                  variant="outline"
                  onClick={() => (mobile ? filter("all", "") : desktopSetSearch(""))}
                >
                  Show all pull requests
                </Button>
              )
            )
          }
        />
      )}
    </>
  );
}
