import { Tool } from "@/components/ai-elements/tool";
import { Circle, CircleDot, Square, SquareCheck } from "lucide-react";
import { useId, useState } from "react";
import {
  ChevronDown,
  Search,
  ArrowUpRight,
  CircleHelp,
  Check,
  Globe2,
  Plus,
  StickyNote,
  FlaskConical,
  Pencil,
  RotateCcw,
  X,
  Eye,
} from "lucide-react";
import { useStickToBottomContext } from "use-stick-to-bottom";

import type { Source, RichEntry, Question } from "@/lib/fabriek/run-activity";

function Links({ links }: { links: Source[] }) {
  const [all, setAll] = useState(false);
  const { stopScroll } = useStickToBottomContext();
  if (!links.length) return <span className="text-xs text-muted-foreground">No saved links</span>;
  return (
    <div className="mt-1">
      {links.slice(0, all ? links.length : 2).map((s) => (
        <a
          key={s.url}
          href={s.url}
          target="_blank"
          rel="noopener noreferrer"
          title={s.title}
          className="flex items-center gap-2 py-2 text-xs text-primary hover:underline max-[900px]:min-h-11"
        >
          <ArrowUpRight aria-hidden className="size-3.5 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{s.title}</span>
          <span className="max-w-[35%] truncate text-muted-foreground">{s.domain}</span>
        </a>
      ))}
      {links.length > 2 && (
        <button
          type="button"
          className="py-2 text-xs font-medium text-primary hover:underline max-[900px]:min-h-11"
          aria-expanded={all}
          onClick={() => {
            stopScroll();
            setAll(!all);
          }}
        >
          {all ? "Show fewer sources" : "Show all " + links.length + " sources"}
        </button>
      )}
    </div>
  );
}

export function TraceCard(entry: RichEntry) {
  const { stopScroll } = useStickToBottomContext();
  const [expanded, setExpanded] = useState(false);
  if (entry.kind === "searches") {
    const steps = entry.searches;
    const domains = new Set(steps.flatMap((s) => s.links.map((l) => l.domain)));
    const title =
      steps.length === 1
        ? steps[0]?.label === "Search"
          ? "Web search"
          : steps[0]?.label
        : steps.length + " web searches";
    return (
      <div data-search-group="">
        <Tool
          icon={Search}
          title={title || "Web search"}
          onToggle={stopScroll}
          detail={
            <span className="ml-auto shrink-0 text-xs text-muted-foreground">
              {domains.size ? domains.size + (domains.size === 1 ? " site" : " sites") : ""}
            </span>
          }
        >
          <ol className="space-y-2">
            {steps.map((s, i) => (
              <li className="pb-2" key={i}>
                <div className="flex gap-2 items-center text-[11px] text-muted-foreground">
                  <Globe2 className="size-3.5" />
                  {s.label}
                </div>
                {s.queries.map((q) => (
                  <div key={q} className="mt-1 text-[13px] font-medium [overflow-wrap:anywhere]">
                    {q}
                  </div>
                ))}
                <Links links={s.links} />
              </li>
            ))}
          </ol>
        </Tool>
      </div>
    );
  }
  if (entry.kind === "questions") return <QuestionCard questions={entry.questions} />;
  if (entry.linked && !expanded)
    return (
      <button
        type="button"
        data-answers=""
        aria-expanded={false}
        onClick={() => {
          stopScroll();
          setExpanded(true);
        }}
        className="ml-auto inline-flex items-center gap-1 py-1 text-xs text-muted-foreground hover:text-primary"
      >
        <Check className="size-3.5 text-primary" />
        You · {entry.answers.length} {entry.answers.length === 1 ? "answer" : "answers"}
        <ChevronDown className="size-3.5" />
      </button>
    );
  return (
    <div data-answers="" className="ml-auto w-fit max-w-[95%] space-y-1.5">
      <div className="text-right text-xs text-muted-foreground font-medium">
        {entry.linked ? (
          <button
            type="button"
            aria-expanded
            onClick={() => {
              stopScroll();
              setExpanded(false);
            }}
            className="inline-flex items-center gap-1 py-1"
          >
            Hide answers
            <ChevronDown className="size-3.5 rotate-180" />
          </button>
        ) : entry.answers.length === 1 ? (
          "You · Answer"
        ) : (
          "You · Answers"
        )}
      </div>
      <div className="space-y-2">
        {entry.answers.map((r, i) => (
          <div className="space-y-1 py-1 [overflow-wrap:anywhere]" key={i}>
            {r.question && <p className="text-xs leading-5 text-muted-foreground">{r.question}</p>}
            {r.answer && (
              <p className="flex gap-2 font-medium whitespace-pre-wrap text-sm">
                <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                {r.answer}
              </p>
            )}
            {r.note && <p className="whitespace-pre-wrap text-xs">Note · {r.note}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

type Draft = { values: string[]; extra: string | null; note: string | null };
function original(q: Question): Draft {
  return {
    values: q.reply?.values ?? (q.reply?.answer ? [q.reply.answer] : []),
    extra: null,
    note: q.reply?.note || null,
  };
}
function answers(d: Draft) {
  return Array.from(
    new Set([...d.values, d.extra?.trim()].filter((x): x is string => !!x?.trim())),
  );
}
const action =
  "inline-flex min-h-7 items-center gap-1 text-xs text-primary hover:underline max-[900px]:min-h-10";
const field =
  "w-full min-w-0 bg-transparent text-sm leading-6 placeholder:text-muted-foreground focus-visible:outline-primary max-[900px]:text-base";
function QuestionCard({ questions }: { questions: Question[] }) {
  const { stopScroll } = useStickToBottomContext();
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [preview, setPreview] = useState(false);
  const [version, setVersion] = useState(0);
  const dirty = Object.keys(drafts).length > 0;
  function reset() {
    stopScroll();
    setDrafts({});
    setPreview(false);
    setVersion((n) => n + 1);
  }
  return (
    <div data-questions="" className="min-w-0 text-sm" onFocusCapture={() => stopScroll()}>
      <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
        <CircleHelp className="size-4 shrink-0" aria-hidden />
        Agent · {questions.length === 1 ? "Question" : questions.length + " questions"}
        <span className="ml-auto flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
          <FlaskConical className="size-3" aria-hidden /> Preview only
        </span>
      </div>
      {questions.map((q, i) => (
        <QuestionRow
          key={version + ":" + i + q.title}
          q={q}
          draft={drafts[i] ?? original(q)}
          preview={preview}
          stop={stopScroll}
          edit={(patch) => {
            stopScroll();
            setPreview(false);
            setDrafts((prev) => ({
              ...prev,
              [i]: { ...(prev[i] ?? original(q)), ...patch },
            }));
          }}
        />
      ))}
      {dirty && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {preview && (
            <span role="status" className="text-xs text-muted-foreground">
              Preview only · Nothing sent
            </span>
          )}
          <button
            className={action}
            type="button"
            onClick={() => {
              stopScroll();
              setPreview(!preview);
            }}
          >
            {preview ? (
              <>
                <Pencil className="size-3.5" />
                Edit answers
              </>
            ) : (
              <>
                <Eye className="size-3.5" />
                Preview answers
              </>
            )}
          </button>
          <button type="button" onClick={reset} className={action}>
            <RotateCcw className="size-3.5" />
            Reset preview
          </button>
        </div>
      )}
    </div>
  );
}
function QuestionRow({
  q,
  draft,
  edit,
  preview,
  stop,
}: {
  q: Question;
  draft: Draft;
  edit: (patch: Partial<Draft>) => void;
  preview: boolean;
  stop: () => void;
}) {
  const group = useId();
  const [show, setShow] = useState<boolean>();
  const originalValues = original(q).values;
  const values = answers(draft);
  const options = Array.from(new Set([...q.options, ...originalValues]));
  const multi = q.multiple || originalValues.length > 1;
  const hasOptions = !!q.options.length;
  const open = !preview && (show ?? !originalValues.length);
  const choices = open ? options : values;
  const toggle = () => {
    stop();
    setShow(!open);
  };
  const note = draft.note;
  return (
    <div className="py-2">
      <div className="flex items-start gap-2 max-[450px]:flex-wrap max-[450px]:gap-y-0">
        <p className="min-w-0 flex-1 text-sm font-medium leading-5 whitespace-pre-wrap [overflow-wrap:anywhere] max-[450px]:basis-full">
          {q.title}
        </p>
        {!preview && (
          <button
            type="button"
            onClick={toggle}
            aria-expanded={open}
            aria-label={
              (hasOptions
                ? open
                  ? "Collapse options for "
                  : "Show all options for "
                : open
                  ? "Collapse answer for "
                  : "Edit answer for ") + q.title
            }
            className={action + " shrink-0"}
          >
            {hasOptions ? (
              <>
                <span>
                  {q.options.length}
                  {q.options.length === 1 ? " option" : " options"}
                </span>
                <ChevronDown className={"size-3.5 " + (open ? "rotate-180" : "")} aria-hidden />
              </>
            ) : open ? (
              "Done"
            ) : (
              <>
                <Pencil className="size-3" />
                Edit
              </>
            )}
          </button>
        )}
      </div>
      {hasOptions ? (
        <div role="group" aria-label={q.title} className="mt-1 grid min-w-0">
          {open && (
            <div className="text-[11px] text-muted-foreground">
              {multi ? "Select all that apply" : "Select one"}
            </div>
          )}
          {choices.map((o) => {
            const selected = values.includes(o);
            const Mark = multi ? (selected ? SquareCheck : Square) : selected ? CircleDot : Circle;
            const body = (
              <>
                <Mark className="mt-[3px] size-3.5 shrink-0" aria-hidden />
                <span className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">
                  {o}
                  {!q.options.includes(o) && (
                    <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">
                      Your option
                    </span>
                  )}
                </span>
              </>
            );
            const cls =
              "flex min-w-0 items-start gap-2 py-0.5 text-[13px] leading-5 " +
              (selected ? "font-medium text-primary" : "text-muted-foreground");
            return preview ? (
              <div key={o} className={cls}>
                {body}
              </div>
            ) : (
              <label
                key={o}
                className={
                  cls +
                  " cursor-pointer hover:text-primary focus-within:outline-2 focus-within:outline-primary " +
                  (open ? "py-1 max-[900px]:py-2" : "")
                }
              >
                <input
                  type={multi ? "checkbox" : "radio"}
                  checked={selected}
                  name={group}
                  aria-label={o}
                  className="sr-only"
                  onClick={() => setShow(true)}
                  onChange={(e) => {
                    setShow(true);
                    if (!multi) edit({ values: [o], extra: null });
                    else if (e.target.checked) edit({ values: [...draft.values, o] });
                    else
                      edit({
                        values: draft.values.filter((x) => x !== o),
                        extra: draft.extra?.trim() === o ? null : draft.extra,
                      });
                  }}
                />
                {body}
              </label>
            );
          })}
          {open && draft.extra !== null && (
            <input
              autoFocus
              aria-label="Your option"
              placeholder="Your option"
              className={field + " mt-1"}
              value={draft.extra}
              onChange={(e) =>
                edit({
                  extra: e.target.value,
                  ...(!multi && e.target.value.trim() ? { values: [] } : {}),
                })
              }
            />
          )}
        </div>
      ) : open ? (
        <textarea
          className={field + " mt-1 resize-y"}
          aria-label={q.title}
          rows={2}
          placeholder="Write an answer"
          value={draft.values[0] ?? ""}
          onChange={(e) => edit({ values: [e.target.value] })}
        />
      ) : (
        <p className="mt-1 text-[13px] text-primary whitespace-pre-wrap [overflow-wrap:anywhere]">
          {draft.values[0]}
        </p>
      )}
      {preview && !values.length && <p className="text-xs text-muted-foreground">Unanswered</p>}
      {note !== null && (
        <div className="mt-1 flex gap-2 text-[13px] text-muted-foreground">
          <StickyNote className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {open ? (
            <textarea
              autoFocus={!q.reply?.note}
              rows={2}
              className={field}
              placeholder="Your note"
              aria-label="Your note"
              value={note}
              onChange={(e) => edit({ note: e.target.value })}
            />
          ) : (
            <span className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">{note}</span>
          )}
        </div>
      )}
      {open && (
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
          {hasOptions && (
            <button
              type="button"
              className={action}
              onClick={() => edit({ extra: draft.extra === null ? "" : null })}
            >
              {draft.extra === null ? (
                <>
                  <Plus className="size-3" />
                  Add my own option
                </>
              ) : (
                <>
                  <X className="size-3" />
                  Remove my option
                </>
              )}
            </button>
          )}
          <button
            type="button"
            className={action}
            onClick={() => edit({ note: note === null ? "" : null })}
          >
            {note === null ? (
              <>
                <Plus className="size-3" />
                Add a note
              </>
            ) : (
              <>
                <X className="size-3" />
                Remove note
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
