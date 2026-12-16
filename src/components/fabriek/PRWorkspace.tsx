import { useMobileNavigation } from "./mobile-navigation";
import { useIsMobile } from "@/hooks/use-mobile";
import { changedLines } from "@/lib/fabriek/project-line";
import { useReviewDraft } from "@/lib/fabriek/use-review-draft";
import { useDiscardDialog } from "@/components/fabriek/DiscardDialog";
import {
  CheckCircle2,
  GitPullRequest,
  MessageSquare,
  FileDiff,
  Users,
  CircleAlert,
  Clock3,
} from "lucide-react";
import { toast } from "sonner";
import { useFabriek } from "@/lib/fabriek/store";
import { codeLocation, type PullRequest } from "@/lib/fabriek/project-prs";
import { Sheet, SheetTitle, SheetContent, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { SampleUpdate, SnoozeControl } from "./SnoozeControl";

interface WorkspaceProps {
  onOpenIDE?: ((id: string) => void) | undefined;
}

function Review({ pr, onOpenIDE }: WorkspaceProps & { pr: PullRequest }) {
  const { openPR, setIdeSearch, project, setProject } = useFabriek();
  const { resolveComment, reviewPR, projectName, sim } = useFabriek();
  const mobile = useIsMobile();
  const { href, leavePanel, memory } = useMobileNavigation();
  const draftKey = "pr-note:" + pr.id;
  const cached = memory?.get(draftKey);
  const review = useReviewDraft(
    ["review", pr.project, pr.id],
    pr.note ?? "",
    typeof cached === "string" ? cached : undefined,
  );
  function clearNote() {
    memory?.delete(draftKey);
    review.clear();
  }
  const { value: note, change: setNote } = review;
  const { confirm, dialog } = useDiscardDialog();
  const disabled = sim === "disconnected";
  const CIIcon = pr.ci === "Passed" ? CheckCircle2 : pr.ci === "Failed" ? CircleAlert : Clock3;
  const ready = pr.state === "Ready to merge";
  const outstanding = pr.reviewers.filter((r) => !r.endsWith("· approved"));
  const submit = (verdict: "approved" | "changes") => {
    clearNote();
    reviewPR(pr.id, verdict, note.trim());
    toast.success(verdict === "approved" ? "Review approved" : "Changes requested", {
      description: "Saved in this session.",
    });
  };
  const actions = (
    <div className="mobile-actions flex flex-wrap items-center gap-2">
      <Button size="sm" disabled={disabled} onClick={() => submit("approved")}>
        <CheckCircle2 />
        Approve
      </Button>
      <Button size="sm" variant="outline" disabled={disabled} onClick={() => submit("changes")}>
        Request changes
      </Button>
    </div>
  );
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open)
          confirm(review.dirty, () => {
            clearNote();
            openPR(null);
          });
      }}
    >
      <SheetContent className="w-full overflow-hidden p-0 sm:max-w-2xl [&>button]:z-10">
        <div className="h-full min-h-0 overflow-y-auto">
          <header className="sticky top-0 z-[1] border-b bg-card pl-5 pt-5 pb-3 pr-12">
            <div className="mb-1 flex items-center gap-2 text-xs font-medium text-primary">
              <GitPullRequest className="size-4" />
              {projectName(pr.project)} · {pr.ref}
            </div>
            <SheetTitle className="leading-snug">{pr.title}</SheetTitle>
            <SheetDescription className="mt-1 text-xs">
              Sample pull request · Reviews stay in this session.
            </SheetDescription>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span
                role="status"
                className={cn(
                  "rounded-md px-2 py-1 text-xs font-medium",
                  ready ? "bg-success-soft text-success" : "bg-info-soft text-info",
                )}
              >
                {ready || pr.sizeLimit
                  ? pr.state
                  : pr.ci === "Failed"
                    ? "Merge blocked"
                    : !outstanding.length
                      ? pr.comments.length
                        ? "Open comments"
                        : "Waiting for CI"
                      : pr.state}
              </span>
              <SnoozeControl id={pr.id} title={pr.title} />
              <SampleUpdate id={pr.id} />
            </div>
          </header>
          <div className="space-y-5 p-5 text-sm">
            {pr.sizeLimit && (
              <p className="rounded-md border border-warning/40 bg-warning-soft p-3 text-sm text-warning">
                This PR changes {changedLines(pr)} lines. Split it to meet the project limit of{" "}
                {pr.sizeLimit} before merging.
              </p>
            )}
            <section className="grid gap-3 rounded-lg border bg-card p-3 sm:grid-cols-[1fr_1.5fr]">
              <div>
                <h3 className="mb-2 font-semibold">CI results</h3>
                <p
                  className={cn(
                    "flex items-center gap-1.5 text-xs font-medium",
                    pr.ci === "Passed"
                      ? "text-success"
                      : pr.ci === "Failed"
                        ? "text-danger"
                        : "text-warning",
                  )}
                >
                  <CIIcon className="size-4" />
                  CI {pr.ci.toLowerCase()}
                </p>
              </div>
              <div>
                <h3 className="mb-2 flex items-center gap-2 font-semibold">
                  <Users className="size-4" />
                  Reviewers{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    {outstanding.length} outstanding
                  </span>
                </h3>
                <ul className="space-y-1 text-xs">
                  {pr.reviewers.map((r) => (
                    <li
                      key={r}
                      className={
                        r.endsWith("· approved")
                          ? "text-muted-foreground"
                          : "font-medium text-warning"
                      }
                    >
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
            <section aria-label="Unresolved comments" className="space-y-2">
              <h3 className="flex items-center gap-2 font-semibold">
                <MessageSquare className="size-4" />
                Unresolved comments{" "}
                <span className="font-mono text-xs text-muted-foreground">
                  {pr.comments.length}
                </span>
              </h3>
              {!pr.comments.length && (
                <p className="text-xs text-muted-foreground">No unresolved comments.</p>
              )}
              {pr.comments.map((c) => (
                <article key={c.id} className="space-y-2 rounded-lg border bg-card p-3">
                  <code className="break-all text-xs text-muted-foreground">{codeLocation(c)}</code>
                  {c.comments.map((message) => (
                    <div key={message.id} className="text-sm">
                      <strong className="text-xs">{message.author}</strong>
                      <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{message.body}</p>
                    </div>
                  ))}
                  <Button
                    size="sm"
                    disabled={disabled}
                    variant="outline"
                    onClick={() => resolveComment(pr.id, c.id)}
                  >
                    <CheckCircle2 />
                    Resolve
                  </Button>
                </article>
              ))}
            </section>
            <section className="space-y-2">
              <h3 className="flex items-center gap-2 font-semibold">
                <FileDiff className="size-4" />
                Latest changes
                {onOpenIDE && (!mobile || !href.startsWith("/ide")) && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="ml-auto"
                    onClick={() => {
                      if (mobile && !href.startsWith("/ide")) {
                        if (review.dirty) memory?.set(draftKey, note);
                        else memory?.delete(draftKey);
                        leavePanel(() => openPR(pr.id));
                      }
                      if (!mobile && project !== "all" && project !== pr.project) setProject("all");
                      setIdeSearch("");
                      openPR(null);
                      onOpenIDE(pr.id);
                    }}
                  >
                    Open in IDE
                  </Button>
                )}
              </h3>
              {pr.files.map((f) => (
                <details open key={f.path} className="overflow-hidden rounded-lg border bg-card">
                  <summary className="cursor-pointer break-all bg-muted p-2 font-mono text-xs">
                    {f.path} <span className="text-success">+{f.added}</span>{" "}
                    <span className="text-danger">−{f.removed}</span>
                  </summary>
                  <pre className="whitespace-pre-wrap break-all py-1 text-xs leading-5">
                    {f.lines.map((line, i) => (
                      <code
                        key={i}
                        className={cn(
                          "block px-2",
                          line.oldLine === null && "bg-success-soft text-success",
                          line.newLine === null && "bg-danger-soft text-danger",
                        )}
                      >
                        {line.oldLine === null ? "+ " : line.newLine === null ? "- " : "  "}
                        {line.text}
                      </code>
                    ))}
                  </pre>
                </details>
              ))}
            </section>
            <section className="space-y-2 border-t pt-4">
              <label htmlFor="review-note" className="font-semibold">
                Your review
              </label>
              <Textarea
                className="mt-2"
                id="review-note"
                placeholder="Leave a review note…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              {!mobile && actions}{" "}
              {disabled && <p className="text-xs text-warning">Reconnect to submit your review.</p>}
            </section>
          </div>
        </div>
        {mobile && actions}
        {dialog}
      </SheetContent>
    </Sheet>
  );
}

export function PRWorkspace({ onOpenIDE }: WorkspaceProps) {
  const { prs, selectedPR } = useFabriek();
  const pr = prs.find((p) => p.id === selectedPR);
  return pr ? <Review key={pr.id} pr={pr} onOpenIDE={onOpenIDE} /> : null;
}
