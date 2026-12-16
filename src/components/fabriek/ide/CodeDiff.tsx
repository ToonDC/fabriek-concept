import { useFabriek } from "@/lib/fabriek/store";
import { useIsMobile } from "@/hooks/use-mobile";
import { excerpt } from "@/lib/fabriek/planning/review";
import type { CodeSide, CodeThread, PullRequest } from "@/lib/fabriek/project-prs";
import { InlineDiscussion, type Focus } from "../planning/Discussion";
import { useEffect, useState, type CSSProperties } from "react";
import { code, type HighlightResult } from "@streamdown/code";
import { CheckCheck, MessageCircle, Plus, Columns2, FileCode2, Rows2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { splitLines, type DiffLine, type FileChange } from "@/lib/fabriek/worktrees";

function useTokens(path: string, source: string) {
  const [result, setResult] = useState<HighlightResult>();
  useEffect(() => {
    if (!source) return;
    let active = true;
    const language = path.endsWith(".css")
      ? "css"
      : path.endsWith(".md")
        ? "markdown"
        : "typescript";
    const cached = code.highlight({ language, code: source, themes: code.getThemes() }, (value) => {
      if (active) setResult(value);
    });
    if (cached) setResult(cached);
    return () => {
      active = false;
    };
  }, [path, source]);
  return result?.tokens;
}

export function Stats({ file }: { file: FileChange }) {
  return (
    <span className="shrink-0 font-mono text-[11px]">
      <span className="text-success">+{file.added}</span>{" "}
      <span className="text-danger">−{file.removed}</span>
    </span>
  );
}

export type CodeFocus = Focus & { side: CodeSide; anchor: number; key: string };
type DiffProps = {
  navigation?: React.ReactNode;
  file: FileChange;
  pr: PullRequest;
  commits: string[];
  focus: CodeFocus | null;
  select: (next: CodeFocus | null) => void;
};

function sideName(side: CodeSide) {
  return side === "before" ? "main" : "Selected commits";
}
function gutterId(side: CodeSide, n: number) {
  return "code-" + side + "-" + n;
}

function codeReply(question: string, source: string) {
  const snippet = source.trim().slice(0, 120);
  if (/gap|test|risk/i.test(question))
    return (
      "What test would fail if this change were reverted? Please cover the boundary case for " +
      (snippet || "this section") +
      "."
    );
  if (/wording|rewrite/i.test(question))
    return "Could you explain the expected behavior here and include a small example?";
  if (/maxAttempts|backoffCap/.test(source))
    return "The retry policy limits the number of attempts and caps the backoff. Check how cancellation and the final error are handled.";
  if (/session/i.test(source))
    return "This code handles session state. Check how it responds when a session is missing or expired.";
  return (
    "The selected code is “" +
    (snippet || "a blank line") +
    "”. What behavior should callers expect from this change?"
  );
}

function Lines({ file, pr, commits, focus, select, split }: DiffProps & { split: boolean }) {
  const before = useTokens(file.path, file.before);
  const after = useTokens(file.path, file.after);
  const { updateCodeThread } = useFabriek();
  const mobile = useIsMobile();
  const [drag, setDrag] = useState<CodeFocus | null>(null);
  const selection = drag ?? focus;
  const threads = [...pr.comments, ...pr.resolvedComments].filter(
    (t) => t.path === file.path && t.commits.join(",") === commits.join(","),
  );
  useEffect(() => {
    const cancel = () => setDrag(null);
    window.addEventListener("mouseup", cancel);
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("mouseup", cancel);
      window.removeEventListener("blur", cancel);
    };
  }, []);

  function span(start: CodeFocus, n: number): CodeFocus {
    return { ...start, start: Math.min(start.anchor, n), end: Math.max(start.anchor, n) };
  }
  function begin(side: CodeSide, n: number, shift: boolean): CodeFocus {
    if (focus && !focus.threadId && focus.side === side && (shift || mobile)) return span(focus, n);
    return { start: n, end: n, anchor: n, side, key: crypto.randomUUID() };
  }
  function number(side: CodeSide, n: number | null) {
    const gutter =
      "group/number relative w-9 max-[900px]:w-11 shrink-0 select-none border-r border-foreground/5 pr-2 text-right";
    if (n === null) return <span className={gutter} />;
    const active = selection?.side === side && n >= selection.start && n <= selection.end;
    return (
      <button
        id={gutterId(side, n)}
        aria-label={"Comment on " + sideName(side) + " line " + n}
        aria-pressed={!!active}
        title="Click or drag line numbers to comment"
        className={cn(
          gutter,
          "cursor-pointer text-muted-foreground hover:bg-primary hover:text-primary-foreground focus-visible:bg-primary focus-visible:text-primary-foreground",
          active && "bg-primary text-primary-foreground",
        )}
        onMouseDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          setDrag(begin(side, n, e.shiftKey));
        }}
        onClick={(e) => {
          if (e.detail === 0) select(begin(side, n, e.shiftKey));
        }}
      >
        <span className="group-hover/number:invisible">{n}</span>
        <Plus className="absolute inset-0 m-auto hidden size-4 group-hover/number:block" />
      </button>
    );
  }

  function row(line: DiffLine | undefined, side: CodeSide | "both") {
    if (!line) return <div className="bg-muted/70" />;
    const { oldLine, newLine } = line;
    const tokens =
      side === "before" || newLine === null ? before?.[oldLine! - 1] : after?.[newLine - 1];
    const lineAt = (target: CodeSide) =>
      side !== "both" && side !== target ? null : target === "before" ? oldLine : newLine;
    const n = selection && lineAt(selection.side);
    const active = selection && n !== null && n >= selection.start && n <= selection.end;
    const markers = threads.filter((t) => lineAt(t.side) === t.start);
    return (
      <div
        className={cn(
          "flex min-w-0",
          oldLine === null && "bg-success-soft",
          newLine === null && "bg-danger-soft",
          active && "bg-accent ring-1 ring-inset ring-primary/15",
        )}
        onMouseEnter={() => {
          if (drag && n !== null) setDrag(span(drag, n));
        }}
        onMouseUp={() => {
          if (drag && n !== null) {
            select(span(drag, n));
            setDrag(null);
          }
        }}
      >
        {side !== "after" && number("before", oldLine)}
        {side !== "before" && number("after", newLine)}
        <span
          className={cn(
            "w-5 shrink-0 select-none text-center font-bold",
            oldLine === null ? "text-success" : "text-danger",
          )}
        >
          {oldLine === null ? "+" : newLine === null ? "−" : " "}
        </span>
        <code className="min-w-0 flex-1 whitespace-pre-wrap pr-1 [overflow-wrap:anywhere]">
          {tokens?.map((t, i) => (
            <span
              className="dark:!text-[var(--shiki-dark)]"
              key={i}
              style={t.htmlStyle as CSSProperties}
            >
              {t.content}
            </span>
          )) ?? line.text}
        </code>
        {markers.length > 0 && (
          <div className="flex max-w-[40%] flex-wrap items-start justify-end gap-0.5 pr-1">
            {markers.map((t) => (
              <button
                key={t.id}
                title={t.comments[0]!.body}
                aria-label={
                  "Open " +
                  sideName(t.side) +
                  " line " +
                  t.start +
                  " discussion by " +
                  t.comments[0]!.author +
                  ": " +
                  t.comments[0]!.body
                }
                className={cn(
                  "flex items-center justify-center gap-1 rounded px-1 text-[11px] hover:underline max-[900px]:min-h-11 max-[900px]:min-w-11",
                  t.resolved ? "bg-success-soft text-success" : "bg-warning-soft text-warning",
                )}
                onClick={() => select(threadFocus(t))}
              >
                {t.resolved ? (
                  <CheckCheck className="size-3.5" />
                ) : (
                  <MessageCircle className="size-3.5" />
                )}
                {t.comments.length}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const rows = split
    ? splitLines(file.lines)
    : file.lines.map((line) => ({ left: line, right: line }));
  return (
    <div
      className={cn("min-h-0 flex-1 overflow-auto py-2", drag && "select-none")}
      role="region"
      aria-label="Code changes"
      tabIndex={0}
    >
      <p className="mb-2 flex items-center gap-1.5 px-3 text-xs text-muted-foreground">
        <MessageCircle className="size-3.5 shrink-0" />
        {mobile
          ? focus && !focus.threadId
            ? "Tap another number on the same side to extend the range"
            : "Tap a line number to comment"
          : "Click or drag line numbers to comment"}
      </p>
      {split && (
        <div className="mb-1 grid grid-cols-2 divide-x border-b pb-2 text-xs text-muted-foreground">
          <div className="pl-4">main</div>
          <div className="pl-4">Selected commits</div>
        </div>
      )}
      {rows.flatMap(({ left, right }, i) => {
        const content = (
          <div
            key={i}
            className={cn(
              "font-mono text-[12px] leading-6 xl:text-[13px]",
              split && "grid grid-cols-2 divide-x",
            )}
          >
            {split ? (
              <>
                {row(left, "before")}
                {row(right, "after")}
              </>
            ) : (
              row(left, "both")
            )}
          </div>
        );
        if (!focus || (focus.side === "before" ? left?.oldLine : right?.newLine) !== focus.end)
          return [content];
        const { side } = focus;
        return [
          content,
          <InlineDiscussion
            passage={excerpt(file[side], focus)}
            key={focus.key}
            context={["code", pr.project, pr.id, file.path, commits, side]}
            focus={focus}
            sideLabel={sideName(side)}
            thread={threads.find((t) => t.id === focus.threadId)}
            returnFocusId={gutterId(side, focus.end)}
            select={(next) =>
              select(
                next
                  ? { ...next, anchor: focus.anchor, side, key: next.threadId ?? focus.key }
                  : null,
              )
            }
            onUpdate={(thread) =>
              updateCodeThread(pr.id, { ...thread, path: file.path, side, commits })
            }
            answer={(q) => codeReply(q, excerpt(file[side], focus))}
          />,
        ];
      })}
    </div>
  );
}

export function threadFocus(t: CodeThread): CodeFocus {
  return { start: t.start, end: t.end, anchor: t.start, side: t.side, key: t.id, threadId: t.id };
}

export function CodeDiff(props: DiffProps) {
  const { file, commits } = props;
  const [split, setSplit] = useState(false);
  return (
    <>
      <div className="diff-toolbar flex flex-wrap items-center gap-2 border-b min-[900px]:bg-muted/40 px-3 py-2 max-[900px]:sticky max-[900px]:top-[var(--head)] max-[900px]:bg-card max-[900px]:z-10">
        <FileCode2 className="size-4 text-primary" />
        <h2 className="min-w-0 break-all font-mono text-xs font-medium">{file.path}</h2>
        <Stats file={file} />
        {props.navigation}
        <div className="ml-auto flex rounded-md border bg-background p-0.5">
          {[
            { label: "Unified", icon: Rows2 },
            { label: "Split", icon: Columns2 },
          ].map(({ label, icon: Icon }) => (
            <button
              key={label}
              aria-label={label}
              aria-pressed={split === (label === "Split")}
              onClick={() => setSplit(label === "Split")}
              className="flex items-center gap-1 rounded px-2 py-1 text-xs text-muted-foreground hover:text-foreground aria-pressed:bg-accent aria-pressed:text-primary"
            >
              <Icon className="size-3.5" />
              <span className="hidden xl:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>
      <Lines key={JSON.stringify([file.path, commits])} {...props} split={split} />
    </>
  );
}
