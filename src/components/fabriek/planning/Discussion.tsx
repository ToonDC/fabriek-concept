import { useIsMobile } from "@/hooks/use-mobile";
import { Sheet, SheetContent, SheetTitle, SheetHeader } from "@/components/ui/sheet";
import { useReviewDraft } from "@/lib/fabriek/use-review-draft";
import { useDiscardDialog } from "@/components/fabriek/DiscardDialog";
import { useImperativeHandle, type Ref, useEffect, useRef, useState } from "react";
import {
  X,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronRight,
  CornerDownRight,
  MessageSquare,
  Pencil,
  RotateCcw,
  Sparkles,
  ThumbsUp,
  Trash2,
  FilePenLine,
} from "lucide-react";
import { Message, MessageContent } from "@/components/ai-elements/message";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useFabriek } from "@/lib/fabriek/store";
import {
  excerpt,
  planningJob,
  lineLabel,
  sampleReply,
  type FileName,
  type Range,
  type Thread,
  type Revision,
  type Comment,
} from "@/lib/fabriek/planning/review";
import type { RevisionRequest } from "./RevisionEditor";

function Author({ comment }: { comment: Comment }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span
        className={cn(
          "grid size-7 shrink-0 place-items-center rounded-full font-semibold",
          comment.author === "You"
            ? "bg-primary text-primary-foreground"
            : comment.author === "Mira"
              ? "bg-info-soft text-info"
              : "bg-warning-soft text-warning",
        )}
      >
        {comment.author[0]}
      </span>
      <strong>{comment.author}</strong>
      <span className="text-[11px] text-muted-foreground">
        {comment.time}
        {comment.edited ? " · edited" : ""}
      </span>
    </div>
  );
}

function Notes({
  thread,
  update,
  edit,
  setEdit,
  cancelEdit,
}: {
  thread: Thread;
  update: (thread: Thread) => void;
  edit: Comment | null;
  setEdit: (value: Comment | null) => void;
  cancelEdit: () => void;
}) {
  const [deleting, setDeleting] = useState<string | null>(null);
  return (
    <div className="divide-y">
      {thread.comments.map((comment) => (
        <div key={comment.id} className="space-y-2 py-3">
          <div className="flex items-center justify-between">
            <Author comment={comment} />
            {comment.author === "You" && (
              <div className="flex">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={!!edit}
                  aria-label="Edit comment"
                  onClick={() => {
                    setDeleting(null);
                    setEdit(comment);
                  }}
                >
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={!!edit}
                  aria-label="Delete comment"
                  onClick={() => {
                    setEdit(null);
                    setDeleting(comment.id);
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
            )}
          </div>
          {edit?.id === comment.id ? (
            <div className="space-y-2">
              <Textarea
                aria-label="Edit comment text"
                value={edit.body}
                onChange={(e) => setEdit({ ...edit, body: e.target.value })}
              />
              <Button
                size="sm"
                disabled={!edit.body.trim()}
                onClick={() => {
                  update({
                    ...thread,
                    comments: thread.comments.map((c) =>
                      c.id === edit.id ? { ...edit, body: edit.body.trim(), edited: true } : c,
                    ),
                  });
                  setEdit(null);
                }}
              >
                Save edit
              </Button>
              <Button size="sm" variant="ghost" onClick={cancelEdit}>
                Cancel
              </Button>
            </div>
          ) : (
            <p className="whitespace-pre-wrap text-sm leading-5 [overflow-wrap:anywhere]">
              {comment.body}
            </p>
          )}
          {deleting === comment.id && (
            <div className="flex flex-wrap items-center gap-1 text-xs">
              Delete this comment?
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  update({
                    ...thread,
                    comments: thread.comments.filter((c) => c.id !== comment.id),
                  });
                  setDeleting(null);
                }}
              >
                Delete
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setDeleting(null)}>
                Cancel
              </Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function Assistant({
  jobId = planningJob,
  answer,
  chatKey,
  question,
  setQuestion,
  onDraft,
  suggestEdit,
  feedback,
}: {
  jobId?: string | undefined;
  feedback?: string | undefined;
  answer: (q: string) => string;
  chatKey: string;
  question: string;
  setQuestion: (value: string) => void;
  onDraft: (text: string) => void;
  suggestEdit?: ((text: string) => void) | undefined;
}) {
  const { reviews, updateReview } = useFabriek();
  const planning = reviews[jobId]!;

  const messages = planning.chats[chatKey] ?? [];
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView?.({ block: "nearest" });
  }, [messages.length]);
  function send(q: string) {
    if (!q.trim()) return;
    updateReview(jobId, {
      type: "chat",
      key: chatKey,
      question: q.trim(),
      answer: answer(q),
    });
    setQuestion("");
  }
  return (
    <div className="space-y-3">
      <p className="mt-4 text-xs leading-5 text-muted-foreground">
        AI preview · Sample replies use the selected text. Nothing leaves this session.
      </p>
      <div className="space-y-3 [overflow-wrap:anywhere]" aria-live="polite">
        {messages.map(({ question, answer }, index) => (
          <div key={index} className="space-y-3">
            <Message from="user">
              <MessageContent>{question}</MessageContent>
            </Message>
            <Message from="assistant">
              <MessageContent>{answer}</MessageContent>
            </Message>
            <div className="flex flex-wrap gap-3">
              <Button variant="link" size="sm" className="h-6 px-0" onClick={() => onDraft(answer)}>
                <CornerDownRight />
                Use as comment
              </Button>
              {suggestEdit && (
                <Button
                  variant="link"
                  size="sm"
                  className="h-6 px-0"
                  onClick={() => suggestEdit(answer)}
                >
                  <FilePenLine /> Preview as edit
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-1">
        {feedback && (
          <Button
            variant="outline"
            size="sm"
            className="px-2 text-[11px]"
            onClick={() => send("Improve the wording based on this feedback — " + feedback)}
          >
            <Sparkles />
            Use feedback
          </Button>
        )}
        {["Explain this", "Find gaps", "Suggest wording"].map((prompt) => (
          <Button
            variant="outline"
            className="px-2 text-[11px]"
            size="sm"
            key={prompt}
            onClick={() => send(prompt)}
          >
            {prompt}
          </Button>
        ))}
      </div>
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(question);
        }}
      >
        <Textarea
          aria-label="Ask about this passage"
          placeholder="Ask about this passage…"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send(question);
            }
          }}
        />
        <Button
          type="submit"
          size="icon"
          className="shrink-0"
          disabled={!question.trim()}
          aria-label="Send question"
        >
          <ArrowUp />
        </Button>
      </form>
      <div ref={end} />
    </div>
  );
}

export function ThreadIndex({
  revision: { text, threads },
  version,
  openThread,
  activeId,
}: {
  revision: Revision;
  version: number;
  openThread: (thread: Thread) => void;
  activeId: string | undefined;
}) {
  const [resolved, setResolved] = useState(false);
  const openCount = threads.filter((t) => !t.resolved).length;
  return (
    <div>
      <div className="flex flex-wrap gap-1 items-center justify-between border-b p-4 max-[900px]:pr-14 max-[900px]:sticky max-[900px]:top-0 max-[900px]:bg-card">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <MessageSquare className="size-4 text-primary" />
          Discussions
        </h2>
        <select
          aria-label="Filter discussions"
          className="rounded-md border bg-card px-2 py-1 text-xs"
          value={resolved ? "resolved" : "open"}
          onChange={(e) => setResolved(e.target.value === "resolved")}
        >
          <option value="open">Open ({openCount})</option>
          <option value="resolved">Resolved ({threads.length - openCount})</option>
        </select>
      </div>
      <div className="divide-y">
        {threads
          .filter((t) => t.resolved === resolved)
          .map((t) => (
            <button
              key={t.id}
              className="group block w-full space-y-3 p-4 text-left hover:bg-muted/60 aria-[current=true]:bg-accent/50"
              aria-current={t.id === activeId}
              onClick={() => openThread(t)}
            >
              <div className="flex items-center justify-between gap-1">
                <Author comment={t.comments[0]!} />
                <span className="inline-flex items-center gap-1 rounded bg-muted px-2 py-1 font-mono text-[11px] text-structure">
                  {lineLabel(t)}
                  <ChevronRight className="size-3" />
                </span>
              </div>
              <p className="line-clamp-2 border-l-2 border-warning/60 pl-2 text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]">
                {excerpt(text, t)
                  .replace(/[*#`>]/g, "")
                  .replace(/^- /gm, "")}
              </p>
              <p className="line-clamp-4 text-sm leading-5 [overflow-wrap:anywhere]">
                {t.comments[0]!.body}
              </p>
              <span className="flex items-center gap-1.5 text-xs font-medium text-primary">
                <CornerDownRight className="size-3.5" />
                {t.comments.length === 2
                  ? "1 reply"
                  : t.comments.length > 1
                    ? `${t.comments.length - 1} replies`
                    : "Reply"}
              </span>
            </button>
          ))}
      </div>
      {!threads.some((t) => t.resolved === resolved) && (
        <p className="p-5 text-sm text-muted-foreground">
          No {resolved ? "resolved" : "open"} discussions on v{version}. Select a line number to
          start one.
        </p>
      )}
    </div>
  );
}

export type CloseDiscussion = (leave?: () => void) => void;
export type Focus = Range & { threadId?: string };
export function Discussion({
  jobId,
  closeRef,
  file,
  version,
  focus,
  select,
  revise,
}: {
  jobId: string;
  closeRef?: Ref<CloseDiscussion> | undefined;
  file: FileName;
  version: number;
  focus: Focus;
  select: (focus: Focus | null) => void;
  revise: (request: RevisionRequest) => void;
}) {
  const { reviews, updateReview } = useFabriek();
  const planning = reviews[jobId]!;
  const versions = planning.files[file];
  const { text, threads } = versions[version - 1]!;
  return (
    <InlineDiscussion
      passage={excerpt(text, focus)}
      jobId={jobId}
      closeRef={closeRef}
      context={[jobId, file, version, text]}
      focus={focus}
      select={select}
      thread={threads.find((t) => t.id === focus.threadId)}
      onUpdate={(thread) => updateReview(jobId, { file, version, type: "thread", thread })}
      revise={version === versions.length ? revise : undefined}
      answer={(q) => sampleReply(q, excerpt(text, focus))}
      returnFocusId={"review-line-" + focus.end}
    />
  );
}

export function InlineDiscussion({
  passage,
  jobId,
  closeRef,
  context,
  focus,
  select,
  thread,
  onUpdate,
  revise,
  answer,
  returnFocusId,
  sideLabel,
  suggestEdit,
}: {
  jobId?: string | undefined;
  closeRef?: Ref<CloseDiscussion> | undefined;
  passage: string;
  context: unknown[];
  focus: Focus;
  select: (focus: Focus | null) => void;
  thread: Thread | undefined;
  onUpdate: (thread: Thread) => void;
  revise?: ((request: RevisionRequest) => void) | undefined;
  answer: (question: string) => string;
  returnFocusId: string;
  sideLabel?: string;
  suggestEdit?: ((text: string) => void) | undefined;
}) {
  const { sim } = useFabriek();
  const mobile = useIsMobile();
  const [composing, setComposing] = useState(false);
  const show = !mobile || !!thread || composing;
  const readOnly = !!sideLabel && sim === "disconnected";
  const [ai, setAi] = useState(false);
  const scope = [...context, focus.start, focus.end, focus.threadId];
  const commentDraft = useReviewDraft([...scope, "comment"]);
  const questionDraft = useReviewDraft([...scope, "question"]);
  const editDraft = useReviewDraft([...scope, "edit"]);
  const { value: body, change: setBody } = commentDraft;
  const { confirm, dialog } = useDiscardDialog();

  const [editing, setEditing] = useState<Comment | null>(null);
  const original = thread?.comments.find((c) => c.id === editing?.id);
  const editDirty = !!editing && editing.body !== original?.body;
  function setEdit(next: Comment | null) {
    setEditing(next);
    editDraft.change(next ? JSON.stringify({ id: next.id, body: next.body }) : "");
  }
  useEffect(() => {
    if (!editDraft.value || editing) return;
    const saved = JSON.parse(editDraft.value);
    const target = thread?.comments.find((c) => c.id === saved.id && c.author === "You");
    if (target && typeof saved.body === "string") setEditing({ ...target, body: saved.body });
  }, [editDraft.value, thread, editing]);
  function cancelEdit() {
    confirm(editDirty, () => setEdit(null));
  }
  function close(leave?: () => void) {
    confirm(commentDraft.dirty || questionDraft.dirty || editDirty, () => {
      commentDraft.clear();
      questionDraft.clear();
      editDraft.clear();
      if (leave) return leave();
      select(null);
      const target =
        panel.current
          ?.closest("article")
          ?.querySelector<HTMLElement>('[id="' + returnFocusId + '"]') ??
        document.getElementById(returnFocusId);
      (target?.matches("button") ? target : target?.querySelector("button"))?.focus({
        preventScroll: true,
      });
    });
  }
  useImperativeHandle(closeRef, () => (leave) => {
    if (!leave && editing) cancelEdit();
    else close(leave);
  });
  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        event.isComposing ||
        document.querySelector(
          '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]',
        )
      )
        return;
      event.preventDefault();
      if (editing) cancelEdit();
      else close();
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  });
  const panel = useRef<HTMLElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!focus.threadId) input.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView?.({ block: "nearest" });
  }, [focus.end, focus.threadId, show]);
  function update(next: Thread) {
    if (readOnly) return;
    onUpdate(next);
    if (!next.comments.length) select(null);
    else select({ start: next.start, end: next.end, threadId: next.id });
  }
  function post() {
    if (readOnly || !body.trim()) return;
    const comment = { id: crypto.randomUUID(), author: "You", body: body.trim(), time: "Just now" };
    const target = thread ?? {
      start: focus.start,
      end: focus.end,
      id: crypto.randomUUID(),
      comments: [],
    };
    update({ ...target, resolved: false, comments: [...target.comments, comment] });
    setBody("");
  }

  if (!show)
    return (
      <div className="flex gap-2 items-center p-2">
        <Button onClick={() => setComposing(true)}>Comment · {lineLabel(focus)}</Button>
        <Button variant="ghost" onClick={() => close()}>
          Cancel
        </Button>
      </div>
    );
  const content = (
    <section
      ref={panel}
      aria-label="Inline discussion"
      className={cn(
        "mx-2 my-2 scroll-mb-6 space-y-3 rounded-lg border border-primary/40 bg-card p-3 shadow-sm",
        sideLabel ? "scroll-mt-12" : "scroll-mt-64 sm:ml-16 sm:mr-12 sm:p-4",
      )}
    >
      <div className="flex flex-wrap items-center gap-2 border-b">
        {["Comment", "Ask AI"].map((label, i) => (
          <button
            key={label}
            disabled={!!editing}
            aria-pressed={ai === !!i}
            onClick={() => setAi(!!i)}
            className={cn(
              "flex items-center gap-1.5 border-b-2 px-2 py-2 text-sm font-medium",
              ai === !!i
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground",
            )}
          >
            {i ? <Sparkles className="size-4" /> : <MessageSquare className="size-4" />}
            {label}
          </button>
        ))}
        {(thread || sideLabel) && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            {sideLabel && sideLabel + " · "}
            {lineLabel(focus)}
            {thread?.resolved && <Check className="size-3 text-success" aria-label="Resolved" />}
          </span>
        )}
        <div className="ml-auto flex items-center gap-1">
          {thread && (
            <Button
              size="sm"
              variant="outline"
              disabled={readOnly}
              onClick={() => update({ ...thread, resolved: !thread.resolved })}
            >
              {thread.resolved ? (
                <>
                  <RotateCcw />
                  Reopen
                </>
              ) : (
                <>
                  <CheckCircle2 />
                  Resolve
                </>
              )}
            </Button>
          )}
          <Button
            size="icon-sm"
            variant="ghost"
            className="max-[900px]:hidden"
            aria-label="Close discussion"
            onClick={() => close()}
          >
            <X />
          </Button>
        </div>
      </div>
      {readOnly && <p className="text-xs text-warning">Reconnect to update this discussion.</p>}
      {ai ? (
        <Assistant
          jobId={jobId}
          question={questionDraft.value}
          setQuestion={questionDraft.change}
          suggestEdit={suggestEdit}
          feedback={suggestEdit ? body.trim() || thread?.comments.at(-1)?.body : undefined}
          answer={answer}
          chatKey={JSON.stringify(scope)}
          onDraft={(answer) => {
            setBody([body, answer].filter(Boolean).join("\n"));
            setAi(false);
          }}
        />
      ) : (
        <>
          {thread && (
            <fieldset disabled={readOnly} className="min-w-0">
              <Notes
                thread={thread}
                update={update}
                edit={editing}
                setEdit={setEdit}
                cancelEdit={cancelEdit}
              />
            </fieldset>
          )}
          <Textarea
            ref={input}
            className="min-h-20"
            aria-label="Comment text"
            value={body}
            placeholder={thread ? "Write a reply…" : "Leave a comment…"}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) post();
            }}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {["Agree", "Please elaborate", "Add an example"].map((prompt) => (
                <Button
                  size="sm"
                  key={prompt}
                  variant="outline"
                  className="gap-1 px-2 text-[11px]"
                  onClick={() =>
                    setBody(
                      [body, prompt === "Agree" ? "I agree." : prompt + "."]
                        .filter(Boolean)
                        .join(" "),
                    )
                  }
                >
                  {prompt === "Agree" && <ThumbsUp className="size-3" />}
                  {prompt}
                </Button>
              ))}
            </div>
            {revise && (
              <Button
                size="sm"
                variant="ghost"
                className="px-1 text-primary"
                onClick={() =>
                  revise({
                    range: focus,
                    threadId: thread?.id,
                    feedback: body || thread?.comments.at(-1)?.body,
                  })
                }
              >
                <FilePenLine />
                Revise lines
              </Button>
            )}
            <Button
              size="sm"
              className="ml-auto max-[900px]:min-h-11"
              disabled={readOnly || !body.trim()}
              onClick={post}
            >
              {thread ? (thread.resolved ? "Reply & reopen" : "Reply") : "Add comment"}
            </Button>
          </div>
        </>
      )}
      {dialog}
    </section>
  );
  if (!mobile) return content;
  function viewLines() {
    close(() => {
      const target = document.getElementById(returnFocusId);
      select(null);
      requestAnimationFrame(() => target?.scrollIntoView?.({ block: "center" }));
    });
  }
  return (
    <Sheet
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <SheetContent aria-describedby={undefined}>
        <SheetHeader>
          <SheetTitle>Discussion</SheetTitle>
        </SheetHeader>
        <div className="p-3 text-sm">
          <blockquote className="border-l-2 border-primary pl-3 max-h-32 overflow-auto whitespace-pre-wrap">
            {passage}
          </blockquote>
          <Button variant="link" onClick={viewLines}>
            View lines
          </Button>
        </div>
        {content}
      </SheetContent>
    </Sheet>
  );
}
