import { simulatedUsage } from "@/lib/fabriek/usage";
import { Context } from "@/components/ai-elements/context";
import type { FileUIPart } from "ai";
import { FileStrip, DraftFiles, DraftSubmit } from "./ChatAttachments";
import { ComposerAdd } from "./ComposerAdd";
import { ModelSelector } from "@/components/ai-elements/model-selector";
import { defaultOptions, type ChatOptions } from "@/lib/fabriek/chat-models";
import { useFabriek } from "@/lib/fabriek/store";
import { FabHeader } from "./DashboardFab";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { Fragment, createContext, useContext, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowUp, Maximize2, MessageSquare, Minus, Plus } from "lucide-react";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Button } from "@/components/ui/button";
import { MascotMark } from "./Brand";
import { cn } from "@/lib/utils";

type Exchange = {
  files: FileUIPart[];
  text: string;
  reply: string;
  options: ChatOptions;
};
type ConversationState = {
  conversationId: number;
  draft: string;
  messages: Exchange[];
};
type ChatState = ConversationState & {
  open: boolean;
  setOpen: (open: boolean) => void;
  setDraft: (draft: string) => void;
  options: ChatOptions;
  setOptions: (options: ChatOptions) => void;
  send: (text: string, files?: FileUIPart[]) => void;
  reset: () => void;
};
const ChatContext = createContext<ChatState | null>(null);

export function FactoryChatProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [conversation, setConversation] = useState<ConversationState>({
    conversationId: 0,
    draft: "",
    messages: [],
  });
  const { conversationId } = conversation;
  const [options, setOptions] = useState(defaultOptions);
  const { jobs, prs, sim } = useFabriek();
  function respond(text: string) {
    if (sim === "empty" || sim === "loading") return "There’s no factory snapshot available yet.";
    const limit = options.effort === "Low" ? 1 : options.effort === "High" ? 6 : 3;
    if (/merge|pull request|\bPRs?\b/i.test(text)) {
      const ready = prs.filter((pr) => pr.state === "Ready to merge");
      if (!ready.length) return "No pull requests are ready to merge.";
      return ready
        .slice(0, limit)
        .map((pr) => pr.ref + " · " + pr.title)
        .join("\n");
    }
    const active = jobs.filter((job) => job.lifecycle === "active");
    const needs = jobs.filter((job) => job.attention);
    const attention = /attention|blocked|decision/i.test(text);
    const matches = jobs.filter((job) => text.toLowerCase().includes(job.id.toLowerCase()));
    const list = matches.length ? matches : attention ? needs : active;
    const heading = matches.length
      ? "Matching jobs"
      : attention
        ? needs.length + " jobs need attention."
        : active.length +
          " active jobs · " +
          jobs.filter((job) => job.lifecycle === "completed").length +
          " completed";
    return [
      heading,
      ...list
        .slice(0, limit)
        .map((job) => job.id + " · " + job.title + " — " + (job.attention?.reason ?? job.work)),
    ].join("\n");
  }
  return (
    <ChatContext.Provider
      value={{
        open,
        setOpen,
        ...conversation,
        setDraft: (draft) => setConversation((current) => ({ ...current, draft })),
        options,
        setOptions,
        send: (text, files = []) => {
          if (!text.trim() && !files.length) return;
          setConversation((current) => {
            // Attachment conversion can finish after the user starts a new chat.
            if (current.conversationId !== conversationId) return current;
            const exchange = {
              files,
              text,
              reply: text.trim()
                ? respond(text)
                : "Attachment preview only. Files stay on this device.",
              options,
            };
            return {
              conversationId,
              messages: [...current.messages, exchange],
              draft: current.draft === text ? "" : current.draft,
            };
          });
        },
        reset: () => {
          setConversation((current) => ({
            conversationId: current.conversationId + 1,
            messages: [],
            draft: "",
          }));
        },
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

function useFactoryChat() {
  const chat = useContext(ChatContext);
  if (!chat) throw new Error("Factory chat provider is missing");
  return chat;
}

export function FactoryChatSurface({ compact = false }: { compact?: boolean }) {
  const mobile = useIsMobile();
  const [confirm, setConfirm] = useState(false);
  const { conversationId, draft, setDraft, messages, options, setOptions, send, reset, setOpen } =
    useFactoryChat();
  const usage = simulatedUsage(
    options.model,
    { input: "", output: "What’s next in the factory?", files: 0 },
    messages.map((m) => ({ input: m.text, output: m.reply, files: m.files.length })),
  );
  const controls = (
    <>
      <div className="min-w-0 flex-1">
        <h1 className="text-base font-semibold">Factory chat</h1>
        <p className="text-[11px] text-muted-foreground">Fabriek · UI preview</p>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        title="New conversation"
        aria-label="New conversation"
        className="max-[900px]:size-11"
        onClick={() => (mobile && (draft || messages.length) ? setConfirm(true) : reset())}
      >
        <Plus />
      </Button>
      {compact && (
        <>
          <Button variant="ghost" size="icon-sm" asChild title="Expand chat">
            <Link to="/chat" aria-label="Expand chat" onClick={() => setOpen(false)}>
              <Maximize2 />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Minimize chat"
            aria-label="Minimize chat"
            onClick={() => setOpen(false)}
          >
            <Minus />
          </Button>
        </>
      )}
    </>
  );
  return (
    <section aria-label="Factory chat" className="flex h-full min-h-0 flex-col">
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start a new conversation?</DialogTitle>
            <DialogDescription>This clears the current messages and draft.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Keep conversation
            </Button>
            <Button
              onClick={() => {
                reset();
                setConfirm(false);
              }}
            >
              Start new chat
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {compact ? (
        <header className="flex shrink-0 items-center gap-2 border-b px-4 py-3">
          <MascotMark className="size-9" />
          {controls}
        </header>
      ) : (
        <FabHeader
          pose={draft.trim() ? "waiting" : messages.length ? "idle" : "welcome"}
          className="fab-dense shrink-0"
        >
          <header className="flex items-center gap-2">{controls}</header>
        </FabHeader>
      )}
      <Conversation className="min-h-0" aria-label="Chat messages">
        <ConversationContent className={cn("mx-auto w-full gap-5", !compact && "max-w-3xl py-8")}>
          <Message from="assistant">
            <MessageContent>
              <MessageResponse>{"What’s next in the factory?"}</MessageResponse>
            </MessageContent>
          </Message>
          {messages.length === 0 && (
            <div className="flex flex-wrap gap-2">
              {[
                "What needs my attention?",
                "Summarize project progress",
                "Which PRs are ready to merge?",
              ].map((text) => (
                <Button
                  key={text}
                  size="sm"
                  variant="outline"
                  className="h-auto whitespace-normal py-2 text-left"
                  onClick={() => setDraft(text)}
                >
                  {text}
                </Button>
              ))}
            </div>
          )}
          {messages.map(({ files, text, reply, options }, index) => (
            <Fragment key={index}>
              <Message from="user">
                <MessageContent className="whitespace-pre-wrap [overflow-wrap:anywhere] group-[.is-user]:bg-transparent group-[.is-user]:p-0">
                  <FileStrip files={files} />
                  {text}
                </MessageContent>
              </Message>
              <Message from="assistant">
                <strong className="text-xs text-primary">
                  {options.model} · {options.effort}
                </strong>
                <MessageContent className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                  {reply}
                </MessageContent>
              </Message>
            </Fragment>
          ))}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <Button variant="link" size="sm" className="px-0" asChild>
              <Link to="/reviews">Review pending decisions</Link>
            </Button>
            <Button variant="link" size="sm" className="px-0" asChild>
              <Link to="/">View projects</Link>
            </Button>
          </div>
        </ConversationContent>
        <ConversationScrollButton aria-label="Scroll to latest message" />
      </Conversation>
      <div className={cn("shrink-0 px-4 pb-4 pt-2", !compact && "mx-auto w-full max-w-3xl")}>
        <PromptInput
          key={conversationId}
          className="agent-composer"
          onSubmit={({ text, files }) => send(text, files)}
          multiple
        >
          <DraftFiles />
          <PromptInputTextarea
            aria-label="Message the factory"
            placeholder="Ask the factory…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="min-h-20 max-[900px]:min-h-11 max-[900px]:max-h-[20dvh]"
            onKeyDown={(e) => {
              if (mobile && e.key === "Escape") e.currentTarget.blur();
            }}
          />
          <PromptInputFooter className="gap-1 px-2">
            <ComposerAdd draft={draft} edit={setDraft} />
            <Context usage={usage} />
            <ModelSelector value={options} onChange={setOptions} />
            <DraftSubmit text={draft} status="ready" aria-label="Send message">
              <ArrowUp />
            </DraftSubmit>
          </PromptInputFooter>
        </PromptInput>
        <p className="mt-1 text-center text-[11px] text-muted-foreground">
          Simulation · Sample factory data
        </p>
      </div>
    </section>
  );
}

export function FloatingFactoryChat() {
  const { open, setOpen } = useFactoryChat();
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (path === "/chat" || path === "/planning" || path === "/ide" || path === "/agents")
    return null;
  return open ? (
    <div className="fixed bottom-4 right-4 z-40 h-[min(540px,calc(100dvh-88px))] w-[min(420px,calc(100vw-32px))] overflow-hidden rounded-lg border bg-card shadow-raised">
      <FactoryChatSurface compact />
    </div>
  ) : (
    <Button
      className="group fixed bottom-5 right-5 z-40 h-12 gap-0 rounded-full px-4 shadow-raised group-hover:gap-2"
      aria-label="Open factory chat"
      onClick={() => setOpen(true)}
    >
      <MessageSquare />
      <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-200 group-hover:max-w-40 group-hover:opacity-100 group-focus-visible:max-w-40 group-focus-visible:opacity-100">
        Chat with factory
      </span>
    </Button>
  );
}
