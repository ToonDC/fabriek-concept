import { DashboardFab } from "./DashboardFab";
import { useIsMobile } from "@/hooks/use-mobile";
import { useScreenState } from "./mobile-navigation";
import { useDiscardDialog } from "./DiscardDialog";
import { ChevronRight } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  FolderGit2,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  Settings2,
} from "lucide-react";
import { toast } from "sonner";
import { useFabriek } from "@/lib/fabriek/store";
import { type Project } from "@/lib/fabriek/data";
import { projectPRs } from "@/lib/fabriek/project-prs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ProjectSettings } from "./ProjectSettings";
import { ActionCenter, RecentChanges } from "./ActionCenter";
import { StateBanner } from "./StateViews";
import { cn } from "@/lib/utils";

export function ProjectPortfolio() {
  const {
    projects,
    lines,
    jobs,
    saveProject,
    deleteProject,
    sim,
    openJob,
    prs: requests,
    isSnoozed,
    queue,
  } = useFabriek();
  const [settingsId, setSettingsId] = useState<string | null>(null);
  const settingsProject = projects.find((p) => p.id === settingsId);
  const [editing, setEditing] = useState<Project | null>(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [name, setName] = useState("");
  const [repo, setRepo] = useState("");
  const [ticket, setTicket] = useState("");
  const mobile = useIsMobile();
  const [query, setQuery] = useScreenState("projects.search", "");
  const { dialog, confirm } = useDiscardDialog();
  const cancel = () =>
    confirm(
      mobile &&
        (name !== (editing?.name ?? "") ||
          repo !== (editing?.repo ?? "") ||
          ticket !== (editing?.jiraTicket ?? "")),
      () => setOpen(false),
    );
  const [options, setOptions] = useState<Project | null>(null);
  const edit = (p: Project | null) => {
    setEditing(p);
    setName(p?.name ?? "");
    setRepo(p?.repo ?? "");
    setTicket(p?.jiraTicket ?? "");
    setOpen(true);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    saveProject({ name, repo, jiraTicket: ticket }, editing?.id);
    setOpen(false);
    toast.success(editing ? "Project updated" : "Project created");
  };
  const shown =
    sim === "empty"
      ? []
      : projects.filter((p) =>
          `${p.name} ${p.repo} ${p.jiraTicket ?? ""}`.toLowerCase().includes(query.toLowerCase()),
        );
  return (
    <div>
      <section className="panel fab-summary" aria-label="Portfolio summary">
        <div className="fab-header">
          {mobile ? (
            <div className="fab-compact flex items-center justify-between gap-2">
              <div className="text-xs text-muted-foreground">
                <strong className="block text-foreground text-base">
                  {sim === "empty" ? 0 : projects.length} projects
                </strong>
                {sim === "empty"
                  ? "No active jobs"
                  : jobs.filter((j) => j.work === "running").length +
                    " running · " +
                    jobs.filter((j) => j.work === "blocked").length +
                    " blocked"}
              </div>
              <Button className="h-11" onClick={() => edit(null)}>
                <Plus />
                New project
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="mb-1 font-mono text-[10px] uppercase text-primary">
                  Fabriek · portfolio
                </p>
                <h1 className="text-2xl font-semibold">Projects</h1>
                <p className="mt-1 text-xs text-muted-foreground">
                  {projects.length} projects · {jobs.filter((j) => j.work === "running").length}{" "}
                  tasks running · {jobs.filter((j) => j.work === "blocked").length} blocked
                </p>
              </div>
              <Button size="sm" onClick={() => edit(null)}>
                <Plus />
                New project
              </Button>
            </div>
          )}
          <DashboardFab />
        </div>
        <div className="factory-grid fab-ledge" aria-hidden="true" />
      </section>
      <StateBanner />
      {settingsProject && (
        <ProjectSettings project={settingsProject} close={() => setSettingsId(null)} />
      )}
      {!mobile && <ActionCenter />}
      <Input
        aria-label="Search projects"
        placeholder="Find a project…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="mb-3 h-9 max-[900px]:h-11 max-[900px]:bg-card"
      />
      <div aria-label="Project portfolio">
        <div className="max-[900px]:hidden mb-2 flex items-center justify-between border-b pb-2">
          <h2 className="text-sm font-semibold">Project overview</h2>
          <span className="text-xs text-muted-foreground">{queue.length} actions waiting</span>
        </div>
        {sim === "loading" ? (
          <div className="h-48 animate-pulse bg-muted" />
        ) : (
          shown.map((p) => {
            const pj = jobs.filter((j) => j.project === p.id);
            const active = pj.filter(
              (j) => j.lifecycle !== "completed" && j.lifecycle !== "cancelled",
            );
            const actions = active.filter((j) => j.attention && !isSnoozed(j.id));
            const blocked = active.filter((j) => j.work === "blocked").length;
            const running = active.filter((j) => j.work === "running").length;
            const prs = projectPRs(requests, p.id);
            if (mobile) {
              const pending = queue.filter(
                (i) => i.project === p.id && i.lane !== "Waiting on others",
              ).length;
              const status = lines[p.id]?.held
                ? lines[p.id]?.label
                : pending
                  ? "Waiting on you"
                  : blocked
                    ? "Blocked"
                    : running
                      ? "Running"
                      : "Idle";
              return (
                <article key={p.id} className="mobile-list mb-2.5 flex items-center">
                  <Link
                    className="flex-1 min-w-0 px-3.5 py-3 block"
                    to="/projects/$projectId"
                    params={{ projectId: p.id }}
                    search={{}}
                  >
                    <span className="flex items-center gap-2 font-semibold">
                      {p.name}
                      <ChevronRight size={16} className="shrink-0 text-muted-foreground" />
                    </span>
                    <span
                      className={cn(
                        "flex items-center gap-1.5 mt-1 text-[13px] font-medium",
                        pending || blocked || lines[p.id]?.held ? "text-warning" : "text-primary",
                      )}
                    >
                      <CircleDot size={13} />
                      {status}
                    </span>
                    <span className="block mt-1 text-xs text-muted-foreground">
                      {running} running · {prs.open} open PRs
                      {prs.readyToMerge > 0 && " · " + prs.readyToMerge + " ready"}
                    </span>
                  </Link>
                  <div className="pr-1 text-muted-foreground !border-0">
                    <button
                      aria-label={"Project settings for " + p.name}
                      className="touch-icon"
                      onClick={() => setSettingsId(p.id)}
                    >
                      <Settings2 size={18} />
                    </button>
                    <button
                      className="touch-icon"
                      aria-label={"Manage " + p.name}
                      onClick={() => setOptions(p)}
                    >
                      <MoreHorizontal size={19} />
                    </button>
                  </div>
                </article>
              );
            }

            return (
              <article key={p.id} className="mb-3 rounded-md border bg-card p-3">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  {blocked ? (
                    <AlertTriangle className="size-4 shrink-0 text-danger" />
                  ) : actions.length ? (
                    <CircleDot className="size-4 shrink-0 text-warning" />
                  ) : (
                    <CheckCircle2 className="size-4 shrink-0 text-success" />
                  )}
                  <Link
                    to="/projects/$projectId"
                    params={{ projectId: p.id }}
                    className="min-w-0 text-sm font-semibold hover:text-primary"
                  >
                    {p.name}
                  </Link>
                  <span
                    className={cn(
                      "text-xs font-medium",
                      blocked
                        ? "text-danger"
                        : actions.length
                          ? "text-warning"
                          : "text-muted-foreground",
                    )}
                  >
                    {blocked
                      ? `${blocked} blocked`
                      : actions.length
                        ? "Waiting on you"
                        : running
                          ? "In progress"
                          : "No pending task decisions"}
                  </span>
                  {lines[p.id]?.held && (
                    <span className="rounded bg-warning-soft px-1.5 py-0.5 text-xs font-medium text-warning">
                      {lines[p.id]?.label}
                    </span>
                  )}
                  <div className="ml-auto">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-6"
                          aria-label={`Manage ${p.name}`}
                        >
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => setSettingsId(p.id)}>
                          <Settings2 />
                          Project settings
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => edit(p)}>
                          <Pencil />
                          Edit project
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-danger" onSelect={() => setDeleting(p)}>
                          <Trash2 />
                          Delete project
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                <div className="mt-1 flex flex-wrap justify-between gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  <span className="min-w-0 truncate font-mono">
                    {p.repo || "No working directory"}
                  </span>
                  <span>
                    Created{" "}
                    {p.createdAt
                      ? new Date(p.createdAt).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          timeZone: "UTC",
                        })
                      : "—"}
                  </span>
                </div>
                <div
                  className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-y py-2 text-xs"
                  aria-label={`${p.name} GitHub summary`}
                >
                  <span>
                    <strong className="font-mono">{prs?.open ?? "—"}</strong> open PRs
                  </span>
                  <span className={prs?.comments ? "text-warning" : "text-muted-foreground"}>
                    <strong className="font-mono">{prs?.comments ?? "—"}</strong> open comments
                  </span>
                  <span className="text-muted-foreground">{prs?.draft ?? "—"} draft</span>
                  <span className="text-info">
                    {prs?.pendingReviews ?? "—"} ready for review · pending reviews
                  </span>
                  {prs.overLimit > 0 && (
                    <span className="text-warning">{prs.overLimit} over size limit</span>
                  )}
                  <span className="text-success">{prs?.readyToMerge ?? "—"} ready to merge</span>
                </div>
                {actions.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {actions.map((job) => (
                      <li key={job.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-6">
                        <div className="min-w-0 flex-1 basis-48">
                          <p className="text-sm">{job.title}</p>
                          <p
                            className={cn(
                              "mt-0.5 text-xs",
                              job.work === "blocked" ? "text-danger" : "text-muted-foreground",
                            )}
                          >
                            {job.attention?.reason}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-primary"
                          onClick={() => openJob(job.id)}
                        >
                          {job.attention?.kind === "decision"
                            ? "Review & decide"
                            : job.attention?.kind === "permission"
                              ? "Review permission"
                              : job.attention?.kind === "failing"
                                ? "Inspect failures"
                                : job.attention?.kind === "changes"
                                  ? "Review findings"
                                  : "Check status"}
                          <ArrowRight />
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 pl-6 text-xs text-muted-foreground">
                    {running ? "Agents are working." : "No task decisions pending."}
                  </p>
                )}
                <p className="mt-2 pl-6 text-[11px] text-muted-foreground">
                  {running} running · {active.length} active tasks
                  {p.jiraTicket ? ` · ${p.jiraTicket}` : ""}
                </p>
              </article>
            );
          })
        )}
        {sim !== "loading" && shown.length === 0 && (
          <div className="py-12 text-center">
            <FolderGit2 className="mx-auto mb-3 size-8 text-muted-foreground" />
            <p className="text-sm">{query ? "No matching projects" : "No projects yet"}</p>
            <Button variant="link" onClick={() => edit(null)}>
              Create project
              <ArrowRight />
            </Button>
          </div>
        )}
        {mobile ? (
          <>
            <details className="mobile-list mb-3 text-sm p-3">
              <summary className="font-semibold">Completed</summary>
              {jobs
                .filter((j) => j.lifecycle === "completed" && shown.some((p) => p.id === j.project))
                .map((j) => (
                  <button
                    key={j.id}
                    className="block w-full text-left py-3"
                    onClick={() => openJob(j.id)}
                  >
                    {j.title} · {j.updated}
                  </button>
                ))}
            </details>
            <RecentChanges />
          </>
        ) : (
          <section className="mt-7" aria-label="Completed actions">
            <h2 className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <CheckCircle2 className="size-3.5" />
              Completed
            </h2>
            {sim !== "loading" &&
              jobs
                .filter((j) => j.lifecycle === "completed" && shown.some((p) => p.id === j.project))
                .map((job) => (
                  <div
                    key={job.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5 text-xs text-muted-foreground"
                  >
                    <span className="min-w-0 flex-1">{job.title}</span>
                    <span className="text-[11px]">
                      {projects.find((p) => p.id === job.project)?.name} · {job.updated}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-1 text-muted-foreground"
                      aria-label={`View completed ${job.id}`}
                      onClick={() => openJob(job.id)}
                    >
                      <ArrowRight />
                    </Button>
                  </div>
                ))}
            {sim === "empty" && (
              <p className="text-xs text-muted-foreground">No completed actions yet.</p>
            )}
          </section>
        )}
      </div>
      <Dialog open={!!options} onOpenChange={() => setOptions(null)}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{options?.name}</DialogTitle>
          </DialogHeader>
          <div className="mobile-list m-4">
            <button
              className="block w-full text-left p-4"
              onClick={() => {
                edit(options);
                setOptions(null);
              }}
            >
              Edit project
            </button>
            <button
              className="block w-full text-left p-4 text-danger"
              onClick={() => {
                setDeleting(options);
                setOptions(null);
              }}
            >
              Delete project
            </button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!v) cancel();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit project" : "New project"}</DialogTitle>
            <DialogDescription>Project details · only the name is required.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="project-name">
                Name <span className="text-danger">*</span>
              </Label>
              <Input
                id="project-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="project-directory">
                Working directory <span className="text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="project-directory"
                value={repo}
                onChange={(e) => setRepo(e.target.value)}
                placeholder="~/code/project"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="project-jira">
                Jira ticket <span className="text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="project-jira"
                value={ticket}
                onChange={(e) => setTicket(e.target.value)}
                placeholder="PROJ-123 or ticket URL"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={cancel}>
                Cancel
              </Button>
              <Button type="submit" disabled={!name.trim()}>
                Save project
              </Button>
            </DialogFooter>
          </form>
          {dialog}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!deleting}
        onOpenChange={(v) => {
          if (!v) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deleting?.name}?</DialogTitle>
            <DialogDescription>
              This removes the project and its sample tasks from this session. Files in the working
              directory are not affected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (!deleting) return;
                deleteProject(deleting.id);
                setDeleting(null);
                toast.success("Project deleted");
              }}
            >
              Delete project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
