import { simulatedUsage } from "@/lib/fabriek/usage";
import type { FileUIPart } from "ai";
import { FileStrip, DraftFiles, DraftSubmit } from "./ChatAttachments";
import { ComposerAdd } from "./ComposerAdd";
import { ModelSelector } from "@/components/ai-elements/model-selector";
import { defaultOptions, providerFor } from "@/lib/fabriek/chat-models";
import { storyFor, type ChatRun } from "@/lib/fabriek/run-stories";
import { prerequisites } from "@/lib/fabriek/action-center";
import { JobEvidence, Citation } from "./JobEvidence";
import { Context } from "@/components/ai-elements/context";
import { Fragment, useEffect, useRef } from "react";
import type { StickToBottomContext } from "use-stick-to-bottom";
import {
  ArrowUp,
  ShieldQuestion,
  BookMarked,
  UserRound,
  Bot,
  Lightbulb,
  Check,
  X,
  Activity,
} from "lucide-react";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Button } from "@/components/ui/button";
import { definitionId } from "@/lib/fabriek/agent-definitions";
import type { Job } from "@/lib/fabriek/data";
import {
  displayedAnswer,
  isResponding,
  runKey,
  sampleFor,
  type RunChats,
} from "@/lib/fabriek/run-chat";
import { useFabriek } from "@/lib/fabriek/store";
import { cn } from "@/lib/utils";
import { Emblem } from "./agents/Emblem";

const plainReply =
  "group-[.is-user]:bg-transparent group-[.is-user]:px-0 group-[.is-user]:py-0 group-[.is-user]:rounded-none";
function PermissionCard({ job }: { job: Job }) {
  const { grantPermission, denyPermission, sim } = useFabriek();
  return (
    <section aria-label="Tool permission" className="space-y-2 py-2 text-sm">
      <h3 className="flex items-center gap-2 font-semibold text-warning">
        <ShieldQuestion className="size-4" />
        Allow this dependency change?
      </h3>
      <code className="block text-xs">cargo add toml_edit</code>
      <p className="text-xs">This decision applies only to this command in {job.id}.</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={sim !== "live"} onClick={() => grantPermission(job.id)}>
          <Check aria-hidden />
          Allow once
        </Button>
        <Button
          size="sm"
          variant="link"
          disabled={sim !== "live"}
          onClick={() => denyPermission(job.id)}
        >
          <X aria-hidden />
          Deny
        </Button>
      </div>
    </section>
  );
}

export function RunChat(props: Parameters<typeof JobConversation>[0]) {
  return (
    <section aria-label="Run chat" className="run-chat flex h-full min-w-0 flex-col bg-card">
      <JobConversation key={runKey(props.run)} {...props} />
    </section>
  );
}

function JobConversation({
  job,
  runs,
  run,
  chats,
}: {
  job: Job;
  runs: ChatRun[];
  run: ChatRun;
  chats: RunChats;
}) {
  const { sim, openJob, jobs } = useFabriek();
  const id = runKey(run);
  const sample = sampleFor(run, job);
  const story = storyFor(job);
  const brief = useRef<HTMLDivElement>(null);
  const transcript = useRef<StickToBottomContext>(null);
  const session = chats.get(id);
  const pending = job.attention?.kind === "permission" && job.agent === run.id;
  const unavailable =
    run.status === "unknown" || run.telemetry === "stale" || run.telemetry === "unknown";
  const idle = run.status === "idle";
  const discussion =
    !!run.discussion ||
    unavailable ||
    job.lifecycle === "completed" ||
    job.lifecycle === "cancelled";
  const queued = job.lifecycle === "queued";
  const options = session.options ?? {
    ...defaultOptions,
    model: sample.provider === "Claude Code" ? "Claude Sonnet 4" : "GPT-5",
  };
  const provider = providerFor(options.model);
  const connected = sim === "live";
  const claude = provider === "Claude Code";
  const busy = isResponding(session);
  const total = sample.output?.length ?? 0;
  const { follow } = chats;
  useEffect(() => {
    if (connected && !discussion && !idle && total) follow(id, total);
  }, [id, connected, discussion, idle, total, follow]);
  const lines = discussion || idle || (!connected && !session.lines) ? total : session.lines;
  let status = "Following run";
  let hint = claude ? "After current tools finish" : "Steer the active turn";
  if (!connected) {
    status = sim === "stale" ? "Stale data" : "Disconnected";
    hint = "Waiting to reconnect";
  } else if (discussion) {
    status = unavailable
      ? "Offline"
      : queued
        ? "Queued"
        : job.lifecycle === "completed"
          ? "Completed"
          : job.lifecycle === "cancelled"
            ? "Cancelled"
            : "Job notes";
    hint = "Ask about this job";
  } else if (pending) {
    status = "Needs approval";
    hint = "Resolve the request to send";
  } else if (busy) {
    status = "Responding";
    hint = "Reply in progress";
  } else if (idle) {
    status = "Idle";
    hint = "Start a follow-up";
  }
  const canSend = connected && !pending && !busy;
  const recipient = discussion ? "Ask about this job" : "Message " + run.name;
  const send = (text: string, files: FileUIPart[] = []) => {
    if (!canSend || (!text.trim() && !files.length)) return;
    chats.send(id, story, text, options, files);
    void transcript.current?.scrollToBottom();
  };
  const streaming = lines < total && connected;
  const { answer, previousUsage, ...briefData } = story;
  const usage = simulatedUsage(
    options.model,
    {
      input: JSON.stringify(briefData),
      output: answer + (sample.output?.slice(0, lines).join("\n") ?? ""),
      files: story.files.length,
    },
    session.turns.map((t) => ({
      input: t.message,
      output: displayedAnswer(t),
      files: t.files.length,
    })),
    previousUsage,
  );
  return (
    <>
      <div className="run-chat-status flex shrink-0 flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <Emblem id={definitionId(run.id)} small />
          {runs.length === 1 ? (
            <strong className="text-sm">{run.name}</strong>
          ) : (
            <select
              aria-label="Agent run"
              value={run.id}
              className="min-h-11 bg-transparent px-2 text-sm font-medium"
              onChange={(event) => openJob(job.id, event.target.value)}
            >
              {runs.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          )}
          <span className="text-xs text-muted-foreground">{provider}</span>
        </div>
        <div className="flex items-center gap-2">
          <span
            role="status"
            className={cn(
              "flex items-center gap-1.5 text-xs font-medium",
              !connected || discussion
                ? "text-muted-foreground"
                : pending
                  ? "text-warning"
                  : "text-primary",
            )}
          >
            <span className="size-1.5 rounded-full bg-current" />
            {status}
          </span>
        </div>
      </div>
      <Conversation
        key={id}
        contextRef={transcript}
        className="min-h-0"
        aria-label="Run output"
        initial="instant"
      >
        <ConversationContent className="mx-auto w-full max-w-3xl gap-4 p-4 text-sm [overflow-wrap:anywhere] sm:p-5">
          <div ref={brief} className="flex items-center gap-2 text-xs text-muted-foreground">
            <BookMarked className="size-3.5" />
            Job brief · {job.id}
          </div>
          <Message from="user">
            <span className="inline-flex items-center gap-1 self-end text-xs text-muted-foreground">
              <UserRound aria-hidden className="size-3.5" />
              You
            </span>
            <MessageContent className={plainReply}>{job.title}</MessageContent>
          </Message>
          <Message from="assistant">
            <strong className="inline-flex items-center gap-2 text-xs text-primary">
              <Bot className="size-4" aria-hidden />
              {discussion ? "Job notes" : run.name}
            </strong>
            <MessageContent>
              <p>
                {story.brief} <Citation story={story} />
              </p>
            </MessageContent>
          </Message>
          <Message from="user">
            <span className="inline-flex items-center gap-1 self-end text-xs text-muted-foreground">
              <UserRound aria-hidden className="size-3.5" />
              You
            </span>
            <MessageContent className={plainReply}>{story.question}</MessageContent>
          </Message>
          <Message from="assistant">
            <MessageContent>{story.answer}</MessageContent>
          </Message>
          {!run.discussion && (
            <Message from="assistant">
              <strong className="inline-flex gap-2 items-center text-xs text-primary">
                <Activity className="size-4" aria-hidden />
                {run.name} · {sample.provider} · {unavailable ? "Last update" : "Work log"}
              </strong>
              <MessageContent>
                {run.telemetry === "unknown"
                  ? "No output has been reported for this run."
                  : sample.message}
              </MessageContent>
            </Message>
          )}
          {job.toolDecision && (
            <p role="status" className="text-xs font-medium text-muted-foreground">
              {job.toolDecision === "allowed" ? "Allowed once" : "Denied"} ·{" "}
              <code>cargo add toml_edit</code>
            </p>
          )}
          <JobEvidence
            story={story}
            running={job.work === "running" && !pending && connected}
            waitingOn={queued ? prerequisites(job.id, jobs) : null}
            command={sample.command}
            output={sample.output?.slice(0, lines) ?? []}
            streaming={streaming}
          />
          {pending && <PermissionCard job={job} />}
          {sample.next && lines >= total && (
            <Message from="assistant">
              <MessageContent>{sample.next}</MessageContent>
            </Message>
          )}
          {session.turns.map((turn, i) => {
            const answer = displayedAnswer(turn);
            const receipt =
              turn.step === 0
                ? "Sending…"
                : discussion
                  ? "Job discussion"
                  : idle
                    ? "Follow-up accepted"
                    : providerFor(turn.options.model) === "Claude Code"
                      ? turn.step < 3
                        ? "Queued until current tools finish"
                        : "Received by Claude Code"
                      : "Accepted by the active turn";
            return (
              <Fragment key={i}>
                <Message from="user">
                  <span className="inline-flex items-center gap-1 self-end text-xs text-muted-foreground">
                    <UserRound aria-hidden className="size-3.5" />
                    You
                  </span>
                  <MessageContent className={cn(plainReply, "whitespace-pre-wrap")}>
                    <FileStrip files={turn.files} />
                    {turn.message}
                  </MessageContent>
                  <span className="text-right text-xs text-muted-foreground">{receipt}</span>
                </Message>
                {answer && (
                  <Message from="assistant">
                    <strong className="inline-flex gap-2 items-center text-xs text-primary">
                      <Activity className="size-4" aria-hidden />
                      {turn.options.model} · {turn.options.effort}
                    </strong>
                    <MessageContent className="whitespace-pre-wrap">{answer}</MessageContent>
                  </Message>
                )}
              </Fragment>
            );
          })}
          {canSend && (
            <div className="flex flex-wrap gap-2">
              {[
                "Summarize plan",
                story.checks ? "Explain checks" : "Show files",
                story.review ? "Review notes" : null,
              ].map(
                (label) =>
                  label && (
                    <Button
                      key={label}
                      type="button"
                      variant="link"
                      size="sm"
                      className="gap-1.5 px-0 text-xs font-medium text-primary"
                      onClick={() => send(label)}
                    >
                      <Lightbulb aria-hidden />
                      {label}
                    </Button>
                  ),
              )}
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton
          variant="ghost"
          className="border-0 shadow-none text-primary"
          aria-label="Jump to latest output"
        />
      </Conversation>
      <div className="mx-auto w-full max-w-3xl shrink-0 px-3 pb-3 pt-2 sm:px-5">
        <PromptInput
          className="agent-composer"
          key={id}
          multiple
          onSubmit={({ text, files }) => send(text, files)}
        >
          <DraftFiles />
          <PromptInputTextarea
            aria-label={recipient}
            placeholder={recipient + "…"}
            className="min-h-12 max-h-[20dvh]"
            value={session.draft}
            onChange={(e) => chats.edit(id, e.target.value)}
          />
          <PromptInputFooter className="gap-1 px-2">
            <ComposerAdd draft={session.draft} edit={(text) => chats.edit(id, text)} />
            <Context
              usage={usage}
              onJump={() => {
                transcript.current?.stopScroll();
                brief.current?.scrollIntoView?.({ block: "start" });
              }}
            />
            <ModelSelector value={options} onChange={(next) => chats.configure(id, next)} />
            <DraftSubmit
              text={session.draft}
              aria-label="Send message"
              status="ready"
              disabled={!canSend}
            >
              <ArrowUp />
            </DraftSubmit>
          </PromptInputFooter>
        </PromptInput>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          Simulation · <span>{hint}</span>
        </p>
      </div>
    </>
  );
}
