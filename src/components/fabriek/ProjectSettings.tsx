import { FloorEditor } from "./FloorAgents";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { FloorAgents } from "@/lib/fabriek/floor-agents";
import { useState } from "react";
import {
  Activity,
  Bot,
  CheckCircle2,
  CircleAlert,
  FileDiff,
  GitPullRequest,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import type { Project } from "@/lib/fabriek/data";
import { useFabriek } from "@/lib/fabriek/store";
import { cn } from "@/lib/utils";
import {
  defaultLineSettings,
  projectLine,
  validLimit,
  validSettings,
  type LineSettings,
  type ProjectLine,
} from "@/lib/fabriek/project-line";
import { useDiscardDialog } from "./DiscardDialog";

function Status({ line }: { line: ProjectLine }) {
  const Icon = line.settings.paused ? Pause : line.held ? CircleAlert : CheckCircle2;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold",
        line.held ? "bg-warning-soft text-warning" : "bg-success-soft text-success",
      )}
    >
      <Icon className="size-3.5" />
      {line.label}
    </span>
  );
}

function Reasons({ line }: { line: ProjectLine }) {
  return (
    <div className="space-y-1 text-xs leading-5">
      {line.reasons.map((reason) => (
        <p key={reason} className="font-medium text-warning">
          {reason}
        </p>
      ))}
      <p className="text-muted-foreground">
        {line.held
          ? (line.queued
              ? line.queued +
                " queued " +
                (line.queued === 1 ? "job stays" : "jobs stay") +
                " on hold. "
              : "New jobs stay on hold. ") + "Active work can finish."
          : "New jobs can start when their dependencies are ready."}
      </p>
    </div>
  );
}

export function ProjectLineBar({ project }: { project: Project }) {
  const { lines, saveLineSettings, sim } = useFabriek();
  const line = lines[project.id]!;
  const { settings } = line;
  return (
    <section
      aria-label="Production line"
      className={cn(
        "panel flex flex-wrap items-center gap-3 px-4 py-3",
        line.held && "border-warning/40",
      )}
    >
      <div role="status">
        <Status line={line} />
      </div>
      <div className="order-last flex w-full flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground sm:order-none sm:w-auto sm:flex-1">
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <Bot className="size-4" />
          <strong className="font-mono text-foreground">
            {line.agents}/{settings.maxAgents}
          </strong>{" "}
          agents
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <GitPullRequest className="size-4" />
          <strong className="font-mono text-foreground">
            {line.open}/{settings.maxOpenPRs}
          </strong>{" "}
          {settings.includeDrafts ? "open PRs" : "non-draft PRs"}
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <FileDiff className="size-4" />
          <strong className="font-mono text-foreground">{settings.maxChangedLines}</strong>{" "}
          {settings.maxChangedLines === 1 ? "line" : "lines"} per PR
        </span>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="ml-auto"
        disabled={sim !== "live"}
        onClick={() => {
          saveLineSettings(project.id, { ...settings, paused: !settings.paused });
        }}
      >
        {settings.paused ? (
          <>
            <Play />
            Resume line
          </>
        ) : (
          <>
            <Pause />
            Pause line
          </>
        )}
      </Button>
      {line.held && (
        <div className="order-last w-full border-t pt-2" role="status">
          <Reasons line={line} />
        </div>
      )}
    </section>
  );
}

const limits = [
  {
    key: "maxAgents",
    label: "Concurrent agents",
    icon: Bot,
    usage: "agents",
    hint: "Hold new jobs when all agent slots are in use.",
  },
  {
    key: "maxOpenPRs",
    label: "Maximum open PRs",
    icon: GitPullRequest,
    usage: "open",
    hint: "Hold new jobs when the open PR count reaches this limit.",
  },
  {
    key: "maxChangedLines",
    label: "Maximum changed lines per PR",
    icon: FileDiff,
    usage: "largest",
    hint: "Count additions and deletions. Larger PRs block the line and must be split before merging.",
  },
] as const;
const toggles = [
  {
    key: "includeDrafts",
    label: "Include draft PRs",
    hint: "Apply the PR count, size and CI checks to drafts too.",
  },
  {
    key: "holdOnFailure",
    label: "Hold the line on failed CI",
    hint: "Wait for failing PR checks to pass before starting new jobs.",
  },
] as const;

export function ProjectSettings({
  project,
  close,
  initialTab = "limits",
}: {
  initialTab?: "limits" | "agents";
  project: Project;
  close: () => void;
}) {
  const { sim, jobs, prs, saveLineSettings } = useFabriek();
  const [tab, setTab] = useState<string>(initialTab);
  const [floor, setFloor] = useState<Partial<FloorAgents>>(project.floorAgents ?? {});
  const custom = Object.keys(floor).length;
  const saved = project.lineSettings ?? defaultLineSettings;
  const [draft, setDraft] = useState<LineSettings>(saved);
  const { confirm, dialog } = useDiscardDialog();
  const dirty =
    JSON.stringify(floor) !== JSON.stringify(project.floorAgents ?? {}) ||
    (Object.keys(saved) as (keyof LineSettings)[]).some((key) => draft[key] !== saved[key]);
  const preview = projectLine(project, jobs, prs, draft);
  const valid = validSettings(draft);
  const disabled = sim !== "live";
  const cancel = () => confirm(dirty, close);
  function save() {
    if (!dirty || !valid || disabled) return;
    saveLineSettings(project.id, draft, floor);
    toast.success("Project settings saved", {
      description: project.name + " · " + preview.label,
      position: "top-center",
      duration: 1800,
    });
    close();
  }
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) cancel();
      }}
    >
      <SheetContent className="flex w-full flex-col gap-0 overflow-hidden bg-card p-0 sm:max-w-[540px]">
        <div className="border-b px-5 py-4 pr-12">
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-primary">
            <Settings2 className="size-4" />
            {project.name}
          </div>
          <SheetTitle>Project settings</SheetTitle>
          <SheetDescription className="mt-1 text-xs">
            These controls apply to this project for the current session.
          </SheetDescription>
        </div>
        <form
          data-line-settings
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          className="flex min-h-0 flex-1 flex-col"
        >
          <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col">
            <TabsList className="mx-5 mt-3 grid shrink-0 grid-cols-2">
              <TabsTrigger value="limits">Line controls</TabsTrigger>
              <TabsTrigger value="agents">Floor agents</TabsTrigger>
            </TabsList>
            <TabsContent
              value="agents"
              className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-5 pt-1 sm:px-5"
            >
              <p className="text-xs leading-5 text-muted-foreground">
                Override an agent or model for {project.name}. Auto follows the agent’s preferred
                model. Other steps use the default factory line.
              </p>
              <FloorEditor overrides={floor} onChange={setFloor} />
            </TabsContent>
            <TabsContent
              value="limits"
              className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 pb-5 pt-1"
            >
              <div
                className={cn(
                  "rounded-lg border p-3.5",
                  draft.paused ? "border-warning/30 bg-warning-soft/30" : "bg-muted/40",
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="pause-line"
                    className="flex items-center gap-2 text-sm font-semibold"
                  >
                    <Pause className="size-4" />
                    Pause line
                  </label>
                  <Switch
                    id="pause-line"
                    checked={draft.paused}
                    disabled={disabled}
                    onCheckedChange={(paused) => setDraft({ ...draft, paused })}
                  />
                </div>
                <p className="mt-1 max-w-[90%] text-xs leading-5 text-muted-foreground">
                  Keep queued jobs on hold. Active agents can finish and PR reviews remain
                  available.
                </p>
              </div>
              <section>
                <h3 className="text-sm font-semibold">Capacity limits</h3>
                <div className="mt-2 divide-y rounded-lg border">
                  {limits.map(({ key, label, icon: Icon, usage, hint }) => {
                    const value = draft[key];
                    const error = !validLimit(value);
                    const reached =
                      !error &&
                      (usage === "largest" ? preview[usage] > value : preview[usage] >= value);
                    function set(value: number) {
                      setDraft({ ...draft, [key]: value });
                    }
                    return (
                      <div key={key} className="p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor={key}
                            className="flex items-center gap-2 text-sm font-medium"
                          >
                            <Icon className="size-4 shrink-0 text-primary" />
                            {label}
                          </label>
                          <div
                            className={cn(
                              "flex items-center rounded-md border bg-background focus-within:ring-2 focus-within:ring-ring",
                              error && "border-danger",
                            )}
                          >
                            <Button
                              type="button"
                              className="size-8"
                              size="icon-sm"
                              variant="ghost"
                              aria-label={"Decrease " + label.toLowerCase()}
                              disabled={disabled || error || value <= 1}
                              onClick={() => set(value - 1)}
                            >
                              <Minus />
                            </Button>
                            <Input
                              id={key}
                              type="number"
                              step={1}
                              min={1}
                              inputMode="numeric"
                              disabled={disabled}
                              aria-invalid={error}
                              aria-describedby={key + "-hint"}
                              value={Number.isNaN(value) ? "" : value}
                              onChange={(e) => set(e.target.valueAsNumber)}
                              className="h-8 w-[4.25rem] appearance-none rounded-none border-x border-y-0 bg-card px-1 text-center font-mono text-sm shadow-none [appearance:textfield] focus-visible:ring-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                            />
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              aria-label={"Increase " + label.toLowerCase()}
                              disabled={disabled || value === Number.MAX_SAFE_INTEGER}
                              onClick={() => set(error ? 1 : value + 1)}
                            >
                              <Plus />
                            </Button>
                          </div>
                        </div>
                        <div
                          id={key + "-hint"}
                          className="mt-1.5 text-xs leading-5 text-muted-foreground"
                        >
                          {error ? (
                            <p role="alert" className="text-danger">
                              Enter a whole number of 1 or more.
                            </p>
                          ) : (
                            <p
                              className={cn(
                                "font-medium",
                                reached ? "text-warning" : "text-primary",
                              )}
                            >
                              {usage === "largest"
                                ? "Largest PR · " + preview.largest + " changed lines"
                                : usage === "agents"
                                  ? preview.agents + " active"
                                  : preview.open + " open"}
                            </p>
                          )}
                          {hint}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
              <section className="space-y-4">
                {toggles.map(({ key, label, hint }) => (
                  <div key={key} className="flex items-start justify-between gap-4">
                    <div>
                      <label className="block text-sm font-medium" htmlFor={key}>
                        {label}
                      </label>
                      <p
                        className="mt-1 text-xs leading-5 text-muted-foreground"
                        id={key + "-hint"}
                      >
                        {hint}
                      </p>
                    </div>
                    <Switch
                      className="mt-0.5"
                      id={key}
                      aria-describedby={key + "-hint"}
                      disabled={disabled}
                      checked={draft[key]}
                      onCheckedChange={(value) => setDraft({ ...draft, [key]: value })}
                    />
                  </div>
                ))}
              </section>
            </TabsContent>
          </Tabs>
          <footer className="space-y-3 border-t bg-card px-4 py-3 sm:px-5 sm:py-4">
            <div aria-live="polite" className="max-h-[22dvh] space-y-1.5 overflow-auto">
              {disabled ? (
                <p className="text-xs text-warning">
                  Switch to the live preview to change these settings.
                </p>
              ) : valid && tab === "agents" ? (
                <p className="text-xs text-muted-foreground">
                  {custom
                    ? custom + (custom === 1 ? " custom step" : " custom steps")
                    : "Using the default factory line"}{" "}
                  · Existing runs stay as they are.
                </p>
              ) : valid ? (
                <>
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <Activity className="size-4 text-muted-foreground" />
                    {dirty ? "After saving" : "Current status"} <Status line={preview} />
                  </div>
                  <Reasons line={preview} />
                </>
              ) : (
                <p className="text-xs text-danger">
                  Correct the highlighted limits in Line controls to save.
                </p>
              )}
            </div>
            <div className="flex flex-wrap justify-end gap-2 max-[360px]:[&>button]:px-1.5 max-[360px]:[&_svg]:hidden">
              <Button
                type="button"
                size="sm"
                className="mr-auto px-1 text-muted-foreground"
                variant="ghost"
                disabled={disabled || (tab === "agents" && !custom)}
                onClick={() =>
                  tab === "agents"
                    ? setFloor({})
                    : setDraft({ ...defaultLineSettings, paused: draft.paused })
                }
              >
                <RotateCcw />
                {tab === "agents" ? "Reset agents" : "Reset limits"}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={cancel}>
                Cancel
              </Button>
              <Button size="sm" type="submit" disabled={!valid || !dirty || disabled}>
                Save changes
              </Button>
            </div>
          </footer>
        </form>
        {dialog}
      </SheetContent>
    </Sheet>
  );
}
