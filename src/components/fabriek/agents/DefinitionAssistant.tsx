import type { FileUIPart } from "ai";
import { FileStrip, DraftFiles, DraftSubmit, AttachButton } from "../ChatAttachments";
import { Fragment, useState } from "react";
import { ArrowUp, FileDiff, Sparkles } from "lucide-react";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  filePrompts,
  fileSuggestion,
  type AgentDefinition,
  type DefinitionFile,
} from "@/lib/fabriek/agent-definitions";
import { useFabriek } from "@/lib/fabriek/store";
import { useReviewDraft } from "@/lib/fabriek/use-review-draft";
import { useDiscardDialog } from "../DiscardDialog";

export function DefinitionAssistant({
  definition,
  file,
  version,
  text,
  preview,
}: {
  definition: AgentDefinition;
  file: DefinitionFile;
  version: number;
  text: string;
  preview: (next: string) => void;
}) {
  const { agentChats, updateAgentLibrary } = useFabriek();
  const key = JSON.stringify([definition.id, file]);
  const messages = agentChats[key] ?? [];
  const [open, setOpen] = useState(false);
  const question = useReviewDraft(["agent-chat", definition.id, file]);
  const { confirm, dialog } = useDiscardDialog();
  function send(value: string, files: FileUIPart[] = []) {
    const prompt = value;
    if (!prompt.trim() && !files.length) return;
    updateAgentLibrary({
      type: "chat",
      key,
      question: prompt,
      files,
      answer: prompt.trim() ? fileSuggestion(file, prompt) : "",
    });
    if (value === question.value) question.change("");
  }
  function close() {
    confirm(question.dirty, () => {
      question.change("");
      setOpen(false);
    });
  }
  return (
    <Sheet open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <SheetTrigger asChild>
        <Button size="sm" variant="outline">
          <Sparkles />
          Improve with AI
        </Button>
      </SheetTrigger>
      <SheetContent className="flex h-dvh w-full flex-col gap-0 bg-card p-0 sm:max-w-md">
        <div className="space-y-2 border-b p-5 pr-10">
          <SheetTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            Improve with AI
          </SheetTitle>
          <p className="text-sm font-medium [overflow-wrap:anywhere]">
            {definition.name} · <code className="text-xs">{file}</code> · v{version}
          </p>
          <SheetDescription className="text-xs">
            Local preview with sample replies. Review the diff before saving a revision.
          </SheetDescription>
        </div>
        <Conversation aria-label="Definition chat" className="min-h-0">
          <ConversationContent className="gap-4 p-5 [overflow-wrap:anywhere]">
            <Message from="assistant">
              <MessageContent>
                What would you like to improve in {file}? I can suggest a section to add or give you
                a concrete example.
              </MessageContent>
            </Message>
            {messages.map(({ files, question, answer }, i) => {
              const included = text.includes(answer);
              return (
                <Fragment key={i}>
                  <Message from="user">
                    <MessageContent className="whitespace-pre-wrap">
                      <FileStrip files={files ?? []} />
                      {question}
                    </MessageContent>
                  </Message>
                  <Message from="assistant">
                    <MessageContent className="[&_h2]:text-sm [&_h2]:font-semibold">
                      <MessageResponse>{answer}</MessageResponse>
                    </MessageContent>
                    {answer && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="self-start"
                        disabled={included}
                        onClick={() => {
                          setOpen(false);
                          preview(text.trimEnd() + "\n\n" + answer);
                        }}
                      >
                        <FileDiff />
                        {included ? "Already in file" : "Preview as edit"}
                      </Button>
                    )}
                    {!answer && (
                      <span className="text-xs text-muted-foreground">
                        Attachment preview only. Files stay on this device.
                      </span>
                    )}
                  </Message>
                </Fragment>
              );
            })}
          </ConversationContent>
          <ConversationScrollButton aria-label="Scroll to latest suggestion" />
        </Conversation>
        <div className="shrink-0 space-y-3 border-t p-4">
          <div className="flex flex-wrap gap-1.5">
            {[filePrompts[file], "Add an example", "Handle blockers"].map((prompt) => (
              <Button
                key={prompt}
                size="sm"
                variant="outline"
                className="h-7 rounded-full px-2.5 text-xs"
                onClick={() => send(prompt)}
              >
                {prompt}
              </Button>
            ))}
          </div>
          <PromptInput
            className="agent-composer"
            multiple
            onSubmit={({ text, files }) => send(text, files)}
          >
            <DraftFiles />
            <PromptInputTextarea
              aria-label="Ask about this file"
              placeholder={"Suggest a change to " + file + "…"}
              value={question.value}
              onChange={(event) => question.change(event.target.value)}
            />
            <PromptInputFooter className="justify-end">
              <AttachButton />
              <DraftSubmit text={question.value} status="ready" aria-label="Send question">
                <ArrowUp />
              </DraftSubmit>
            </PromptInputFooter>
          </PromptInput>
        </div>
        {dialog}
      </SheetContent>
    </Sheet>
  );
}
