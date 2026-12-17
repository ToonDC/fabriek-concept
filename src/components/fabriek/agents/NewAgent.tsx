import { useState } from "react";
import { Bot, FileText, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useFabriek } from "@/lib/fabriek/store";
import { definitionFiles, nameError, newDefinition } from "@/lib/fabriek/agent-definitions";
import { useReviewDraft } from "@/lib/fabriek/use-review-draft";
import { useDiscardDialog } from "../DiscardDialog";

export function NewAgent({ onCreated }: { onCreated: (id: string) => void }) {
  const { agentDefinitions, updateAgentLibrary, setAgentSearch } = useFabriek();
  const [open, setOpen] = useState(false);
  const name = useReviewDraft(["new-agent", "name"]);
  const category = useReviewDraft(["new-agent", "category"]);
  const skills = useReviewDraft(["new-agent", "skills"]);
  const task = useReviewDraft(["new-agent", "task"]);
  const { confirm, dialog } = useDiscardDialog();
  const error = nameError(name.value, agentDefinitions);
  const fields = [name, category, task, skills];
  function reset() {
    fields.forEach((field) => field.change(""));
    setOpen(false);
  }
  function cancel() {
    confirm(
      fields.some((field) => field.dirty),
      reset,
    );
  }
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : cancel())}>
      <DialogTrigger asChild>
        <Button className="gap-1 px-3">
          <Plus />
          New agent
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[94dvh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-xl bg-card p-0">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (error) return;
            const definition = newDefinition({
              name: name.value,
              category: category.value,
              task: task.value,
              skills: skills.value,
            });
            updateAgentLibrary({ type: "create", definition });
            setAgentSearch("");
            reset();
            onCreated(definition.id);
          }}
        >
          <div className="panel-head space-y-2 border-b p-5 pr-10">
            <DialogTitle className="flex items-center gap-2">
              <Bot className="size-5 text-primary" />
              New agent
            </DialogTitle>
            <DialogDescription>
              Create a reusable definition for this session. You can edit its files before starting
              any work.
            </DialogDescription>
          </div>
          <div className="space-y-4 p-5">
            <div className="space-y-1.5">
              <label htmlFor="agent-name" className="text-sm font-medium">
                Name
              </label>
              <Input
                required
                id="agent-name"
                maxLength={60}
                autoComplete="off"
                placeholder="e.g. Scout"
                value={name.value}
                onChange={(event) => name.change(event.target.value)}
                aria-invalid={!!name.value && !!error}
                aria-describedby={name.value && error ? "agent-error" : undefined}
              />
              {name.value && error && (
                <p role="alert" id="agent-error" className="text-xs text-danger">
                  {error}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <label htmlFor="agent-category" className="text-sm font-medium">
                Category <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Input
                id="agent-category"
                maxLength={50}
                autoComplete="off"
                list="agent-categories"
                placeholder="Choose or type a category"
                value={category.value}
                onChange={(event) => category.change(event.target.value)}
              />
              <datalist id="agent-categories">
                {Array.from(new Set(agentDefinitions.map((d) => d.role)))
                  .sort()
                  .map((role) => (
                    <option key={role} value={role} />
                  ))}
              </datalist>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="agent-task" className="text-sm font-medium">
                What should this agent do?{" "}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Textarea
                id="agent-task"
                placeholder="Review UI changes for keyboard accessibility and suggest fixes."
                className="min-h-20"
                value={task.value}
                onChange={(event) => task.change(event.target.value)}
                aria-describedby="agent-task-hint"
              />
              <p id="agent-task-hint" className="text-xs text-muted-foreground">
                The first line appears as the agent’s goal.
              </p>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="agent-skills" className="text-sm font-medium">
                Skills <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Input
                id="agent-skills"
                placeholder="Accessibility, keyboard testing"
                autoComplete="off"
                value={skills.value}
                onChange={(event) => skills.change(event.target.value)}
                aria-describedby="agent-skills-hint"
              />
              <p id="agent-skills-hint" className="text-xs text-muted-foreground">
                Separate skills with commas.
              </p>
            </div>
            <div className="rounded-lg border bg-muted/40 p-3.5">
              <h3 className="mb-2.5 text-xs font-semibold">Starter files</h3>
              <ul className="grid gap-2 min-[380px]:grid-cols-2">
                {definitionFiles.map((file) => (
                  <li key={file} className="flex items-center gap-1.5 font-mono text-xs">
                    <FileText className="size-3.5 text-primary" />
                    {file}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="panel-actions flex justify-end gap-2 border-t p-4">
            <Button type="button" variant="outline" onClick={cancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={!!error}>
              Create agent
            </Button>
          </div>
        </form>
        {dialog}
      </DialogContent>
    </Dialog>
  );
}
