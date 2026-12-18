import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { modelChoices } from "@/lib/fabriek/floor-agents";
import { useEffect, useRef, useState } from "react";
import {
  Activity,
  BookOpen,
  Brain,
  CircleUserRound,
  FilePenLine,
  GitCompare,
  History,
  MessageSquare,
  MousePointerClick,
  Save,
  ScrollText,
  SquareCheckBig,
} from "lucide-react";
import { useFabriek } from "@/lib/fabriek/store";
import {
  definitionFiles,
  suggestion,
  type DefinitionFile,
  type AgentDefinition,
} from "@/lib/fabriek/agent-definitions";
import type { Agent } from "@/lib/fabriek/data";
import { excerpt, replaceRange, type Range, type Revision } from "@/lib/fabriek/planning/review";
import { useReviewDraft } from "@/lib/fabriek/use-review-draft";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DocumentLines, RevisionDiff } from "../planning/Document";
import { InlineDiscussion, ThreadIndex, type Focus } from "../planning/Discussion";
import { DefinitionAssistant } from "./DefinitionAssistant";
import { useDiscardDialog } from "../DiscardDialog";
import { Pill, agentStatusMeta } from "../Status";

const icons = {
  "task.md": SquareCheckBig,
  "personality.md": CircleUserRound,
  "rules.md": ScrollText,
  "memory.md": Brain,
};
type Props = {
  definition: AgentDefinition;
  file: DefinitionFile;
  runs: Agent[];
  changeFile: (file: DefinitionFile) => void;
};

export function DefinitionWorkspace(props: Props) {
  const { agentFiles } = useFabriek();
  const versions = agentFiles[props.definition.id]![props.file];
  const [version, setVersion] = useState(versions.length);
  return (
    <FileView
      key={version}
      {...props}
      versions={versions}
      version={version}
      setVersion={setVersion}
    />
  );
}

function FileView({
  definition,
  file,
  versions,
  version,
  setVersion,
  runs,
  changeFile,
}: Props & {
  versions: Revision[];
  version: number;
  setVersion: (version: number) => void;
}) {
  const {
    updateAgentLibrary,
    agentFiles,
    projectName,
    openJob,
    preferredModel,
    setPreferredModel,
    sim,
  } = useFabriek();
  const { id } = definition;
  const current = versions[version - 1]!;
  const target = { id, file, version };
  const latest = version === versions.length;
  const [mode, setMode] = useState<"read" | "edit" | "preview" | "diff">("read");
  const [focus, setFocus] = useState<Focus | null>(null);
  const [composer, setComposer] = useState(0);
  const [resolve, setResolve] = useState(false);
  const [aiProposal, setProposal] = useState(false);
  const [selection, setSelection] = useState<Range | null>(null);
  const panel = useRef<HTMLElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const mobile = useIsMobile();
  const context = ["agent", id, file, version, current.text];
  const draft = useReviewDraft([...context, "editor"], current.text);
  const { confirm, dialog } = useDiscardDialog();
  const editing = mode === "edit" || mode === "preview";
  const valid = draft.value.trimEnd() !== current.text && !!draft.value.trim();
  const activeThread = current.threads.find((t) => t.id === focus?.threadId);
  function cancel() {
    confirm(draft.dirty, () => {
      draft.change(current.text);
      setProposal(false);
      setResolve(false);
      setMode("read");
    });
  }
  function edit(range?: Range) {
    setSelection(range ?? null);
    setMode("edit");
  }
  function propose(replacement: string) {
    if (!focus) return;
    confirm(draft.dirty, () => {
      draft.change(replaceRange(current.text, focus, replacement));
      setProposal(true);
      setMode("preview");
    });
  }
  function save() {
    if (!latest || !valid) return;
    updateAgentLibrary({
      ...target,
      type: "revision",
      text: draft.value,
      summary: aiProposal ? "Edited with AI assistance" : "Edited definition",
      resolve: resolve ? activeThread?.id : undefined,
    });
    draft.clear();
    setVersion(version + 1);
  }
  useEffect(() => {
    if (mode === "preview") panel.current?.scrollIntoView?.({ block: "start" });
    if (mode !== "edit" || !input.current) return;
    const editor = input.current;
    editor.focus();
    if (selection) {
      const from = current.text
        .split("\n")
        .slice(0, selection.start - 1)
        .reduce((offset, line) => offset + line.length + 1, 0);
      editor.setSelectionRange(from, from + excerpt(current.text, selection).length);
    }
  }, [mode, current.text, selection]);
  useEffect(() => {
    if (!editing) return;
    function escape(event: KeyboardEvent) {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !event.isComposing &&
        !document.querySelector('[role="alertdialog"],[role="dialog"],[role="listbox"]')
      ) {
        event.preventDefault();
        cancel();
      }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  });
  const actions = (
    <>
      <Button variant="ghost" size="sm" onClick={cancel}>
        Cancel
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={() => (mode === "edit" ? setMode("preview") : edit())}
      >
        {mode === "edit" ? (
          <>
            <GitCompare />
            Preview diff
          </>
        ) : (
          <>
            <FilePenLine />
            Edit Markdown
          </>
        )}
      </Button>
      <Button size="sm" disabled={!valid} onClick={save}>
        <Save />
        Save v{version + 1}
      </Button>
    </>
  );
  const resolveOption = editing && activeThread && !activeThread.resolved && (
    <label className="flex items-center gap-2">
      <input
        type="checkbox"
        className="accent-primary"
        checked={resolve}
        onChange={(e) => setResolve(e.target.checked)}
      />
      Resolve discussion on v{version}
    </label>
  );
  const editor =
    mode === "edit" ? (
      <div className={mobile ? "flex flex-col p-3 h-full" : "p-3"}>
        <Textarea
          ref={input}
          spellCheck={false}
          aria-label="Definition Markdown"
          className={
            mobile
              ? "flex-1 min-h-0 resize-none font-mono leading-6"
              : "min-h-[45dvh] resize-y p-3 font-mono text-sm leading-6"
          }
          value={draft.value}
          onChange={(e) => draft.change(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "s" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              save();
            }
          }}
        />
        {!draft.value.trim() && (
          <p className="py-2 text-xs text-danger">The definition file cannot be empty.</p>
        )}
      </div>
    ) : (
      <RevisionDiff before={current.text} after={draft.value.trimEnd()} />
    );
  if (mobile && editing)
    return (
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) cancel();
        }}
      >
        <DialogContent className="definition-editor">
          <DialogHeader>
            <DialogTitle>{file}</DialogTitle>
            <DialogDescription>
              {definition.name} · v{version}{" "}
              {mode === "preview"
                ? aiProposal
                  ? "→ AI suggestion"
                  : "→ Draft"
                : draft.dirty
                  ? "· Unsaved changes"
                  : "· Markdown"}
            </DialogDescription>
          </DialogHeader>
          {resolveOption && <div className="px-4 py-2 text-sm">{resolveOption}</div>}
          <div className="flex-1 overflow-y-auto min-h-0" key={mode}>
            {editor}
          </div>
          <DialogFooter>{actions}</DialogFooter>
          {dialog}
        </DialogContent>
      </Dialog>
    );
  return (
    <div className="grid grid-cols-1 min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <section ref={panel} className="panel min-w-0 scroll-mt-16">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <h2 className="flex flex-wrap items-center gap-2 text-xl font-bold">
              {definition.name}
              <span className="text-sm font-normal text-muted-foreground">{definition.role}</span>
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {definitionFiles.length} definition files ·{" "}
              {runs.filter((run) => run.status === "working").length} running
            </p>
            <label className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              Preferred model
              <select
                className="h-8 rounded-md border bg-background px-2 font-medium text-foreground"
                value={preferredModel(id)}
                disabled={sim !== "live"}
                onChange={(e) => setPreferredModel(id, e.target.value)}
              >
                {modelChoices.map((model) => (
                  <option key={model}>{model}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2 max-sm:[&>button]:gap-1 max-sm:[&>button]:px-2">
            {editing ? (
              actions
            ) : (
              <>
                <label className="flex items-center gap-1 rounded-md border bg-card px-2 text-xs">
                  <History className="hidden size-3.5 text-muted-foreground sm:block" />
                  <select
                    className="h-8 bg-card"
                    aria-label="View revision"
                    value={version}
                    onChange={(e) => setVersion(Number(e.target.value))}
                  >
                    {versions
                      .map((_, i) => (
                        <option key={i} value={i + 1}>
                          v{i + 1}
                          {i === versions.length - 1 ? " · Latest" : ""}
                        </option>
                      ))
                      .reverse()}
                  </select>
                </label>
                {version > 1 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setMode(mode === "diff" ? "read" : "diff")}
                  >
                    {mode === "diff" ? (
                      <>
                        <BookOpen />
                        Read
                      </>
                    ) : (
                      <>
                        <GitCompare />
                        Revision diff
                      </>
                    )}
                  </Button>
                )}
                {latest && (
                  <DefinitionAssistant
                    definition={definition}
                    file={file}
                    version={version}
                    text={draft.value}
                    preview={(next) => {
                      setFocus(null);
                      setResolve(false);
                      draft.change(next);
                      setProposal(true);
                      setMode("preview");
                    }}
                  />
                )}
                {latest ? (
                  <Button size="sm" onClick={() => edit()}>
                    <FilePenLine />
                    {draft.dirty ? "Resume edit" : "Edit file"}
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => setVersion(versions.length)}>
                    View latest
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
        <dl
          aria-label="Agent overview"
          className="mx-4 mb-2 grid gap-x-4 gap-y-2 rounded-lg border bg-muted/40 px-3 py-3 text-sm [overflow-wrap:anywhere] sm:grid-cols-[auto_minmax(0,1fr)]"
        >
          <dt className="text-xs font-semibold leading-5 text-structure">Goal</dt>
          <dd className="leading-5">{definition.goal}</dd>
          <dt className="text-xs font-semibold leading-5 text-structure">Skills</dt>
          <dd>
            {definition.skills.length ? (
              <ul className="flex flex-wrap gap-1.5">
                {definition.skills.map((skill) => (
                  <li
                    key={skill}
                    className="max-w-full rounded-md border bg-card px-2 py-0.5 text-xs font-medium"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            ) : (
              <span className="text-xs text-muted-foreground">No skills listed</span>
            )}
          </dd>
        </dl>
        <div className="grid grid-cols-2 gap-x-3 border-b px-3 sm:flex sm:flex-wrap sm:gap-x-4 sm:px-4">
          {definitionFiles.map((name) => {
            const Icon = icons[name];
            const count = agentFiles[id]![name].at(-1)!.threads.filter((t) => !t.resolved).length;
            return (
              <button
                key={name}
                onClick={() => {
                  if (name !== file) changeFile(name);
                }}
                aria-pressed={name === file}
                className="flex items-center gap-1.5 border-b-2 border-transparent py-3 font-mono text-xs font-medium text-muted-foreground hover:text-foreground aria-pressed:border-primary aria-pressed:text-primary"
              >
                <Icon className="size-4" />
                {name}
                {count > 0 && (
                  <span className="rounded bg-warning-soft px-1 text-[10px] text-warning">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground">
          <span>
            {mode === "diff"
              ? "v" + (version - 1) + " → v" + version
              : mode === "preview"
                ? (aiProposal ? "AI suggestion · " : "") + "v" + version + " → Draft"
                : mode === "edit"
                  ? draft.dirty
                    ? "Markdown · Unsaved changes"
                    : "Markdown"
                  : "v" + version + " · " + current.summary}
          </span>
          {mode === "read" && (
            <span className="flex items-center gap-1.5">
              <MousePointerClick className="size-3.5" />
              {mobile
                ? focus && !focus.threadId
                  ? "Tap another number to extend"
                  : "Tap a line number to comment"
                : "Click or drag line numbers to comment"}
            </span>
          )}
          {resolveOption}
        </div>
        {editing ? (
          editor
        ) : mode === "diff" ? (
          <RevisionDiff before={versions[version - 2]!.text} after={current.text} />
        ) : (
          <DocumentLines
            revision={current}
            source={false}
            selection={focus}
            extendOnTap={mobile && !!focus && !focus.threadId}
            select={(range, extend) => {
              if (!extend) setComposer((v) => v + 1);
              setFocus(range);
            }}
            openThread={(t) => setFocus({ start: t.start, end: t.end, threadId: t.id })}
          >
            {focus && (
              <InlineDiscussion
                passage={excerpt(current.text, focus)}
                key={focus.threadId ?? "compose-" + composer}
                context={context}
                focus={focus}
                thread={activeThread}
                select={setFocus}
                returnFocusId={"review-line-" + focus.end}
                onUpdate={(thread) => updateAgentLibrary({ ...target, type: "thread", thread })}
                answer={(q) => suggestion(definition, file, excerpt(current.text, focus), q)}
                revise={latest ? () => edit(focus) : undefined}
                suggestEdit={latest ? propose : undefined}
              />
            )}
          </DocumentLines>
        )}
      </section>
      <div className="min-w-0 space-y-4">
        <section className="panel">
          <h3 className="flex items-center gap-2 border-b px-4 py-3.5 text-sm font-semibold">
            <Activity className="size-4 text-primary" />
            Linked runs{" "}
            <span className="ml-auto font-mono text-xs text-muted-foreground">{runs.length}</span>
          </h3>
          {runs.map((run) => {
            const status = agentStatusMeta[run.status];
            return (
              <button
                className="block w-full border-b px-4 py-3 text-left last:border-0 hover:bg-muted"
                key={run.id}
                onClick={() => openJob(run.job, run.id)}
              >
                <span className="flex flex-wrap items-center justify-between gap-1 text-sm font-semibold">
                  {run.name}
                  <Pill tone={status.tone} icon={status.icon} tip={status.tip}>
                    {status.label}
                  </Pill>
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {projectName(run.project)} · <code className="text-primary">{run.job}</code>
                </span>
              </button>
            );
          })}
          {!runs.length && (
            <p className="p-4 text-xs text-muted-foreground">No runs in this view.</p>
          )}
        </section>
        {!editing ? (
          <aside className="panel">
            <ThreadIndex
              revision={current}
              version={version}
              activeId={focus?.threadId}
              openThread={(t) => {
                setMode("read");
                setFocus({ start: t.start, end: t.end, threadId: t.id });
              }}
            />
          </aside>
        ) : (
          <aside className="panel space-y-2 p-4 text-sm">
            <h3 className="flex items-center gap-2 font-semibold">
              <MessageSquare className="size-4 text-primary" />
              Review context
            </h3>
            <p className="text-xs leading-5 text-muted-foreground">
              Saving creates a new revision for {definition.name}. Discussions stay on the revision
              they refer to. Current runs are unchanged.
            </p>
            {activeThread?.comments.map((c) => (
              <p key={c.id} className="break-words border-l-2 border-primary/40 pl-2">
                <strong className="block text-xs">{c.author}</strong>
                {c.body}
              </p>
            ))}
          </aside>
        )}
      </div>
      {dialog}
    </div>
  );
}
