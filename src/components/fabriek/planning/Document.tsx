import { useIsMobile } from "@/hooks/use-mobile";
import { type ReactNode, memo, useEffect, useRef, useState } from "react";
import { Streamdown } from "streamdown";
import { MessageCircle, Plus, CheckCheck } from "lucide-react";
import { compare, type Range, type Revision, type Thread } from "@/lib/fabriek/planning/review";
import { cn } from "@/lib/utils";

const MarkdownLine = memo(function MarkdownLine({ text }: { text: string }) {
  const numbered = text.match(/^(\d+)[.)]\s+(.+)/);
  return (
    <div className="flex items-start gap-2">
      {numbered && <span className="font-mono text-sm leading-6 text-primary">{numbered[1]}.</span>}
      <Streamdown
        mode="static"
        skipHtml
        controls={false}
        disallowedElements={["img", "iframe", "video", "audio", "script", "style"]}
        className="min-w-0 text-[15px] leading-6 [&_h1]:text-[26px] [&_h1]:font-bold [&_h1]:leading-9 [&_h2]:text-[19px] [&_h2]:font-semibold [&_h2]:leading-8 [&_h3]:text-base [&_h3]:font-semibold [&_strong]:font-semibold [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:font-mono [&_code]:text-[13px] [&_code]:text-structure [&_blockquote]:border-l-[3px] [&_blockquote]:border-primary [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground [&_ul]:my-0 [&_ul]:list-outside [&_ul]:pl-5 [&_li]:py-0 [&_li::marker]:text-primary"
      >
        {numbered?.[2] ?? text}
      </Streamdown>
    </div>
  );
});

export function DocumentLines({
  revision,
  source,
  selection,
  extendOnTap,
  select,
  openThread,
  children,
}: {
  children: ReactNode;
  revision: Revision;
  source: boolean;
  selection: Range | null;
  extendOnTap: boolean;
  select: (range: Range, extending: boolean) => void;
  openThread: (thread: Thread) => void;
}) {
  const mobile = useIsMobile();
  const anchor = useRef(1);
  const extending = useRef(false);
  const [drag, setDrag] = useState<Range | null>(null);
  const range = drag ?? selection;
  useEffect(() => {
    const cancel = () => setDrag(null);
    window.addEventListener("mouseup", cancel);
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("mouseup", cancel);
      window.removeEventListener("blur", cancel);
    };
  }, []);

  function span(end: number) {
    return { start: Math.min(anchor.current, end), end: Math.max(anchor.current, end) };
  }
  function setAnchor(n: number, shift: boolean) {
    extending.current = !!selection && (shift || extendOnTap);
    if (!selection || !extending.current) anchor.current = n;
    else if (selection.start !== anchor.current && selection.end !== anchor.current)
      anchor.current = selection.start;
  }
  let fence = "";
  return (
    <article aria-label="Document lines" className={cn("py-5", drag && "select-none")}>
      {revision.text.split("\n").flatMap((text, index) => {
        const n = index + 1;
        const mark = text.match(/^\s*(`{3,}|~{3,})/)?.[1];
        const code = !!fence || !!mark;
        if (mark) fence = fence === mark ? "" : fence || mark;
        const threads = revision.threads.filter((t) => n >= t.start && n <= t.end);
        const open = threads.find((t) => !t.resolved);
        const markers = threads.filter((t) => t.start === n);
        const thread = markers.find((t) => !t.resolved) ?? markers[0];
        const active = range && n >= range.start && n <= range.end;
        const compact = !text && !source && !code;
        const row = (
          <div
            key={n}
            id={`review-line-${n}`}
            className={cn(
              "group grid max-[900px]:grid-cols-[44px_minmax(0,1fr)_44px] scroll-mt-20 grid-cols-[2.4rem_minmax(0,1fr)_2rem] items-start border-l-[3px] border-transparent hover:bg-muted/70 sm:grid-cols-[4rem_minmax(0,1fr)_3.25rem]",
              open && "border-l-warning/70 bg-warning-soft/40",
              active && "border-l-primary bg-accent/70 hover:bg-accent/70",
            )}
            onMouseEnter={() => {
              if (drag) setDrag(span(n));
            }}
            onMouseUp={() => {
              if (drag) {
                select(span(n), extending.current);
                setDrag(null);
              }
            }}
          >
            <button
              type="button"
              aria-label={`Comment on line ${n}`}
              title="Click a line number or drag across several"
              aria-pressed={!!active}
              className={cn(
                "relative flex w-full cursor-pointer select-none items-center justify-end self-stretch pr-2 font-mono text-[11px] text-muted-foreground/80 hover:text-primary sm:pr-5",
                active && "font-bold text-primary",
                compact ? "min-h-4" : "min-h-7",
              )}
              onMouseDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                setAnchor(n, e.shiftKey);
                setDrag(span(n));
              }}
              onClick={(e) => {
                if (e.detail === 0 || !window.matchMedia("(pointer:fine)").matches) {
                  setAnchor(n, e.shiftKey);
                  select(span(n), extending.current);
                }
              }}
            >
              <Plus className="absolute left-2 hidden size-4 rounded bg-primary text-primary-foreground sm:group-hover:block" />
              {n}
            </button>
            <div
              className={cn(
                "min-w-0 [overflow-wrap:anywhere]",
                !compact && "py-0.5",
                code && !source && "bg-muted px-3",
              )}
            >
              {source || code ? (
                <code className="block whitespace-pre-wrap font-mono text-[13px] leading-6">
                  {text}
                </code>
              ) : (
                text && <MarkdownLine text={text} />
              )}
            </div>
            {thread && (
              <button
                aria-label={`Open discussion on line ${n}`}
                className={cn(
                  "mx-auto mt-0.5 flex h-6 max-[900px]:size-11 justify-center items-center gap-1 rounded-md px-1 text-[11px] font-medium",
                  open ? "bg-warning-soft text-warning" : "bg-success-soft text-success",
                )}
                onClick={() => openThread(thread)}
              >
                {open ? (
                  <MessageCircle className="size-3.5" />
                ) : (
                  <CheckCheck className="size-3.5" />
                )}
                {markers.reduce((count, t) => count + t.comments.length, 0)}
              </button>
            )}
          </div>
        );
        // Keep the composer keyed at the same level as the lines so resizing
        // a selection moves it without discarding the draft.
        const previews = mobile
          ? threads
              .filter((t) => t.end === n)
              .map((t) => (
                <button
                  key={"preview-" + t.id}
                  className="mx-3 my-2 block rounded-lg bg-accent/60 px-3 py-2.5 text-left text-[13px] leading-5 [overflow-wrap:anywhere]"
                  onClick={() => openThread(t)}
                >
                  <strong className="block text-primary text-xs mb-1">
                    {t.comments[0]?.author} · {t.resolved ? "Resolved" : "Open"} · Lines {t.start}–
                    {t.end}
                  </strong>
                  <span className="line-clamp-2">{t.comments[0]?.body}</span>
                </button>
              ))
          : [];
        return selection?.end === n ? [row, ...previews, children] : [row, ...previews];
      })}
    </article>
  );
}

export function RevisionDiff({ before, after }: { before: string; after: string }) {
  const rows = compare(before, after);
  const added = rows.filter((r) => !r.before).length;
  const removed = rows.filter((r) => !r.after).length;
  return (
    <section aria-label="Revision changes">
      <div className="flex gap-3 border-b px-4 py-2 text-xs font-medium">
        <span className="text-success">+{added} added</span>
        <span className="text-danger">−{removed} removed</span>
        {!added && !removed && <span>No changes</span>}
      </div>
      <div className="py-2 font-mono text-xs leading-6">
        {rows.map((row, i) => (
          <div
            key={i}
            className={cn(
              "grid grid-cols-[2rem_2rem_1.5rem_1fr] pr-3",
              !row.before && "bg-success-soft text-success",
              !row.after && "bg-danger-soft text-danger",
            )}
          >
            <span className="select-none text-center text-muted-foreground">{row.before}</span>
            <span className="select-none text-center text-muted-foreground">{row.after}</span>
            <span className="select-none text-center">
              {!row.before ? "+" : !row.after ? "−" : ""}
            </span>
            <code className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">{row.text}</code>
          </div>
        ))}
      </div>
    </section>
  );
}
