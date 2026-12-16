import { useReviewDraft } from "@/lib/fabriek/use-review-draft";
import { useDiscardDialog } from "@/components/fabriek/DiscardDialog";
import { useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  excerpt,
  lineLabel,
  replaceRange,
  type FileName,
  type Range,
} from "@/lib/fabriek/planning/review";
import { RevisionDiff } from "./Document";

export type RevisionRequest = {
  range?: Range;
  threadId?: string | undefined;
  feedback?: string | undefined;
};
export function RevisionEditor({
  jobId,
  request,
  file,
  version,
  text,
  close,
  save,
}: {
  jobId: string;
  request: RevisionRequest;
  file: FileName;
  version: number;
  text: string;
  close: () => void;
  save: (next: string, summary: string, resolve: boolean) => void;
}) {
  const { range, feedback, threadId } = request;
  const scope = [jobId, file, version, text, range?.start, range?.end, threadId];
  const markdown = useReviewDraft([...scope, "revision"], range ? excerpt(text, range) : text);
  const title = useReviewDraft([...scope, "summary"]);
  const { value: draft, change: setDraft } = markdown;
  const { value: summary, change: setSummary } = title;
  const { confirm, dialog } = useDiscardDialog();
  function clear() {
    markdown.clear();
    title.clear();
  }
  function requestClose() {
    confirm(markdown.dirty || title.dirty, () => {
      clear();
      close();
    });
  }
  const [preview, setPreview] = useState(false);
  const [resolve, setResolve] = useState(!!threadId);
  const next = (range ? replaceRange(text, range, draft) : draft).trimEnd();
  const valid = !!next && next !== text;
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) requestClose();
      }}
    >
      <DialogContent className="revision-editor flex overflow-y-auto max-h-[92dvh] w-[96vw] max-w-3xl flex-col gap-3 rounded-lg bg-card p-4 sm:p-6">
        <DialogTitle className="panel-head">New revision of {file}</DialogTitle>
        <DialogDescription>
          v{version} → v{version + 1} · {range ? lineLabel(range) : "Full document"} · Saved in this
          session
        </DialogDescription>
        {feedback && (
          <blockquote className="max-h-24 overflow-auto border-l-2 border-primary bg-muted p-3 text-sm [overflow-wrap:anywhere]">
            {feedback}
          </blockquote>
        )}
        <Input
          placeholder="What changed? (optional)"
          aria-label="Revision summary"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
        {preview ? (
          <div className="min-h-0 overflow-auto rounded-md border">
            <RevisionDiff before={text} after={next} />
          </div>
        ) : (
          <Textarea
            aria-label="Revision Markdown"
            className="h-[40dvh] min-h-24 font-mono text-xs leading-6"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        )}
        {threadId && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={resolve}
              onChange={(e) => setResolve(e.target.checked)}
            />
            Resolve this thread on v{version}
          </label>
        )}
        <div className="mobile-actions flex flex-wrap justify-end gap-2">
          <Button size="sm" variant="ghost" onClick={requestClose}>
            Cancel
          </Button>
          <Button size="sm" variant="outline" onClick={() => setPreview(!preview)}>
            {preview ? "Edit Markdown" : "Preview diff"}
          </Button>
          <Button
            size="sm"
            disabled={!valid}
            onClick={() => {
              clear();
              save(next, summary, resolve);
            }}
          >
            Save v{version + 1}
          </Button>
        </div>
        {dialog}
      </DialogContent>
    </Dialog>
  );
}
