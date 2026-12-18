import { DraftMemory } from "./use-review-draft";
import { initialFloor, initialModels, type FloorAgents } from "./floor-agents";
import {
  applySizeLimit,
  projectLine,
  validSettings,
  type LineSettings,
  type ProjectLine,
} from "./project-line";
import {
  libraryReducer,
  initialLibrary,
  type DefinitionState,
  type LibraryAction,
} from "./agent-definitions";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type Dispatch,
  useState,
  type ReactNode,
} from "react";
import {
  activity as seedActivity,
  jobs as seedJobs,
  jobDetails,
  projects as seedProjects,
  type Project,
  type ActivityEvent,
  type Job,
  type StationId,
} from "./data";
import {
  initialReview,
  planningJob,
  reviewReducer,
  type ReviewAction,
  type ReviewState,
} from "./planning/review";
import { projectFields, type ProjectInput } from "./project-management";

import {
  pullRequests,
  previewUpdate,
  saveCodeThread,
  type CodeThread,
  updateReadiness,
  type PRUpdate,
  type PullRequest,
} from "./project-prs";
import {
  buildQueue,
  itemVersion,
  isSnoozeActive,
  snoozeDeadline,
  type ActionItem,
  type Snooze,
  type SnoozeMode,
} from "./action-center";

export type ThemePref = "light" | "dark" | "system";
export type SimState = "live" | "loading" | "empty" | "disconnected" | "stale";

interface Change {
  id: string;
  version: string;
  title: string;
  detail: string;
  project: string;
  kind: "job" | "pr" | "agent";
  completed?: boolean;
}

interface FabriekState {
  defaultFloor: FloorAgents;
  setDefaultFloor: (value: FloorAgents) => void;
  preferredModel: (agent: string) => string;
  setPreferredModel: (agent: string, model: string) => void;
  agentFiles: DefinitionState;
  agentDefinitions: typeof initialLibrary.items;
  agentChats: typeof initialLibrary.chats;
  updateAgentLibrary: Dispatch<LibraryAction>;
  reviews: Record<string, ReviewState>;
  updateReview: (jobId: string, action: ReviewAction) => void;
  queue: ActionItem[];
  openAction: (item: Pick<ActionItem, "kind" | "id">) => void;
  selectedWorker: string | null;
  closeWorker: () => void;
  prs: PullRequest[];
  selectedPR: string | null;
  openPR: (id: string | null) => void;
  snoozes: Record<string, Snooze>;
  isSnoozed: (id: string) => boolean;
  snooze: (id: string, mode: SnoozeMode) => void;
  wake: (id: string) => void;
  simulateUpdate: (id: string, event?: PRUpdate) => void;
  snoozedItems: ActionItem[];
  dismiss: (id: string) => void;
  changes: Change[];
  previewTomorrow: () => void;
  resolveComment: (prId: string, id: string) => void;
  updateCodeThread: (prId: string, thread: CodeThread) => void;
  reviewPR: (id: string, verdict: "approved" | "changes", note: string) => void;
  markChangesSeen: () => void;
  theme: ThemePref;
  setTheme: (t: ThemePref) => void;
  fabPaused: boolean;
  setFabPaused: (paused: boolean) => void;
  sim: SimState;
  setSim: (s: SimState) => void;
  project: string;
  setProject: (p: string) => void;
  agentSearch: string;
  setAgentSearch: (value: string) => void;
  ideSearch: string;
  setIdeSearch: (value: string) => void;
  comparisons: Record<string, Comparison>;
  setComparison: (id: string, value: Comparison) => void;
  search: string;
  setSearch: (s: string) => void;
  station: StationId | null;
  setStation: (s: StationId | null) => void;
  jobs: Job[];
  projects: Project[];
  lines: Record<string, ProjectLine>;
  saveLineSettings: (id: string, settings: LineSettings, floor?: Partial<FloorAgents>) => void;
  saveProject: (input: ProjectInput, id?: string) => void;
  deleteProject: (id: string) => void;
  projectName: (id: string) => string;
  /** Jobs after global project filter and simulation state. */
  visibleJobs: Job[];
  activity: ActivityEvent[];
  selectedJobId: string | null;
  selectedRunId: string | null;
  openJob: (id: string | null, runId?: string) => void;
  approve: (id: string) => void;
  requestChanges: (id: string, note: string) => void;
  grantPermission: (id: string) => void;
  denyPermission: (id: string) => void;
  decisions: Record<string, { kind: "approved" | "changes"; note?: string; time: string }>;
  /** True when sample work may animate (connected, fresh data). */
  motionAllowed: boolean;
}

const Ctx = createContext<FabriekState | null>(null);

const nowLabel = () => "11:03";

export function FabriekProvider({ children }: { children: ReactNode }) {
  const [defaultFloor, setDefaultFloor] = useState(initialFloor);
  const [models, setModels] = useState(initialModels);
  const [library, updateAgentLibrary] = useReducer(libraryReducer, initialLibrary);
  const [reviews, setReviews] = useState<Record<string, ReviewState>>(() => {
    const initial: Record<string, ReviewState> = { [planningJob]: initialReview };
    const first = (text: string) => [
      { text, author: "Scribe", summary: "Initial draft", threads: [] },
    ];
    for (const [id, { spec, plan }] of Object.entries(jobDetails)) {
      initial[id] = { files: { "spec.md": first(spec), "plan.md": first(plan) }, chats: {} };
    }
    return initial;
  });
  function updateReview(jobId: string, action: ReviewAction) {
    setReviews((prev) => {
      const review = prev[jobId];
      return review ? { ...prev, [jobId]: reviewReducer(review, action) } : prev;
    });
  }
  const [theme, setThemeState] = useState<ThemePref>("system");
  const [fabPaused, setFabPaused] = useState(false);
  const [sim, setSim] = useState<SimState>("live");
  const [project, setProject] = useState("all");
  const [agentSearch, setAgentSearch] = useState("");
  const [ideSearch, setIdeSearch] = useState("");
  const [comparisons, setComparisons] = useState<Record<string, Comparison>>({});
  const [search, setSearch] = useState("");
  const [station, setStation] = useState<StationId | null>(null);
  const [rawJobs, setJobs] = useState<Job[]>(seedJobs);
  const [projects, setProjects] = useState<Project[]>(seedProjects);
  const [activity, setActivity] = useState<ActivityEvent[]>(seedActivity);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const openJob = useCallback((id: string | null, runId?: string) => {
    setSelectedJobId(id);
    setSelectedRunId(runId ?? null);
  }, []);
  const [decisions, setDecisions] = useState<FabriekState["decisions"]>({});

  const [selectedWorker, setSelectedWorker] = useState<string | null>(null);
  const [selectedPR, openPR] = useState<string | null>(null);
  const [snoozes, setSnoozes] = useState<Record<string, Snooze>>({});
  const [revisions, setRevisions] = useState<Record<string, number>>({});

  const [offset, setOffset] = useState(0);
  const [clock, setClock] = useState(0);
  const [requests, setRequests] = useState(pullRequests);
  const [seen, setSeen] = useState<Record<string, string>>({});
  const [dismissed, setDismissed] = useState<string[]>([]);
  // A deadline is independent of animation preferences and survives background tabs.
  useEffect(() => {
    const next = Math.min(
      ...Object.values(snoozes)
        .map((s) => s.until ?? Infinity)
        .filter((t) => t > clock),
    );
    if (!Number.isFinite(next)) return;
    const refresh = () => setClock(Date.now() + offset);
    const timer = window.setTimeout(refresh, Math.max(0, next - Date.now() - offset));
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [snoozes, clock, offset]);

  function bump(id: string) {
    setRevisions((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
    setDismissed((prev) => prev.filter((item) => item !== id));
  }
  function changePR(id: string, update: (pr: PullRequest) => PullRequest) {
    setRequests((prev) => prev.map((pr) => (pr.id === id ? updateReadiness(update(pr)) : pr)));
    bump(id);
  }
  const paused = sim === "empty" || sim === "loading";
  const prs = paused
    ? []
    : requests.flatMap((pr) => {
        const project = projects.find((p) => p.id === pr.project);
        return project ? [applySizeLimit(pr, project.lineSettings)] : [];
      });
  const lines = useMemo(
    () => Object.fromEntries(projects.map((p) => [p.id, projectLine(p, rawJobs, requests)])),
    [projects, rawJobs, requests],
  );
  const jobs = useMemo(
    () =>
      rawJobs.map((job) => {
        const line = lines[job.project];
        if (job.lifecycle !== "queued" || !line?.held) return job;
        return {
          ...job,
          work: "blocked" as const,
          lineHold: [line.label, ...line.reasons].join(" · "),
        };
      }),
    [rawJobs, lines],
  );
  const version = (id: string) => itemVersion(id, jobs, revisions);
  const isSnoozed = (id: string) => isSnoozeActive(snoozes[id], version(id), clock);
  const actions = paused
    ? []
    : buildQueue(jobs, projects, prs).filter((i) => !dismissed.includes(i.id));
  const queue = actions.filter((i) => !isSnoozed(i.id));
  // The initial sample represents activity since the previous visit. Acknowledge
  // a specific version so later transitions of the same item surface again.
  const changes: Change[] = [];
  for (const item of queue) {
    const blocked = item.blocked;
    const ready = item.lane === "Ready to merge";
    if (!blocked && !ready) continue;
    const changeVersion = ready
      ? String(prs.find((pr) => pr.id === item.id)?.readyRevision ?? 0)
      : version(item.id);
    if (seen[item.id] === changeVersion) continue;
    changes.push({
      ...item,
      version: changeVersion,
      detail: ready ? "Ready to merge" : `Blocked · ${item.reason}`,
    });
  }
  if (!paused)
    for (const job of jobs) {
      if (job.lifecycle === "completed" && job.completedToday && seen[job.id] !== version(job.id))
        changes.push({
          id: job.id,
          project: job.project,
          kind: "job",
          version: version(job.id),
          title: job.title,
          detail: "Completed",
          completed: true,
        });
    }

  // Read the stored theme after hydration.
  useEffect(() => {
    const stored = localStorage.getItem("fabriek-theme") as ThemePref | null;
    if (stored === "light" || stored === "dark" || stored === "system") setThemeState(stored);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && mq.matches);
      document.documentElement.classList.toggle("dark", dark);
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  const setTheme = useCallback((t: ThemePref) => {
    setThemeState(t);
    localStorage.setItem("fabriek-theme", t);
  }, []);

  const pushEvent = (e: Omit<ActivityEvent, "id" | "time">) =>
    setActivity((prev) => [{ ...e, id: `local-${Date.now()}`, time: nowLabel() }, ...prev]);

  const approve = useCallback((id: string) => {
    setJobs((prev) =>
      prev.map((j) =>
        j.id === id
          ? {
              ...j,
              lifecycle: "ready",
              stages: ["integrate"],
              work: "idle",
              attention: undefined,
              integration: "approved-awaiting",
              updated: "just now",
              updatedMin: 0,
              stateMin: 0,
            }
          : j,
      ),
    );
    setDecisions((d) => ({ ...d, [id]: { kind: "approved", time: nowLabel() } }));
    pushEvent({
      jobId: id,
      kind: "decision",
      actor: "You",
      text: "approved integration · awaiting integrator",
    });
  }, []);

  const requestChanges = useCallback((id: string, note: string) => {
    setJobs((prev) =>
      prev.map((j) =>
        j.id === id
          ? {
              ...j,
              lifecycle: "active",
              stages: ["impl"],
              work: "idle",
              attention: { kind: "changes", reason: "You requested changes" },
              updated: "just now",
              updatedMin: 0,
              stateMin: 0,
            }
          : j,
      ),
    );
    setDecisions((d) => ({ ...d, [id]: { kind: "changes", note, time: nowLabel() } }));
    pushEvent({
      jobId: id,
      kind: "decision",
      actor: "You",
      text: note ? `requested changes: “${note}”` : "requested changes",
    });
  }, []);

  function resolvePermission(id: string, decision: "allowed" | "denied") {
    if (
      sim === "disconnected" ||
      !jobs.some((j) => j.id === id && j.attention?.kind === "permission")
    )
      return;
    setJobs((prev) =>
      prev.map((j) =>
        j.id === id
          ? {
              ...j,
              toolDecision: decision,
              work: "running",
              attention: undefined,
              updated: "just now",
              updatedMin: 0,
            }
          : j,
      ),
    );
    pushEvent({
      jobId: id,
      kind: "permission",
      actor: "You",
      text:
        decision === "allowed"
          ? "allowed tool use once: cargo add toml_edit"
          : "denied tool use: cargo add toml_edit",
    });
  }

  const visibleJobs = useMemo(() => {
    if (sim === "empty" || sim === "loading") return [];
    return jobs.filter((j) => project === "all" || j.project === project);
  }, [jobs, project, sim]);

  const value: FabriekState = {
    defaultFloor,
    setDefaultFloor,
    preferredModel: (id) => models[id] ?? "GPT-5",
    setPreferredModel: (id, model) => setModels((prev) => ({ ...prev, [id]: model })),
    agentFiles: library.files,
    agentDefinitions: library.items,
    agentChats: library.chats,
    updateAgentLibrary,
    reviews,
    updateReview,
    queue,
    openAction: (item) => {
      if (item.kind === "job") openJob(item.id);
      else if (item.kind === "pr") openPR(item.id);
      else setSelectedWorker(item.id);
    },
    selectedWorker,
    closeWorker: () => setSelectedWorker(null),
    prs,
    selectedPR,
    openPR,
    snoozes,
    isSnoozed,
    snoozedItems: actions.filter((i) => isSnoozed(i.id)),
    dismiss: (id) => setDismissed((prev) => [...prev, id]),
    snooze: (id, mode) => {
      const now = Date.now() + offset;
      setClock(now);
      setSnoozes((prev) => ({
        ...prev,
        [id]: { until: snoozeDeadline(mode, now), version: version(id) },
      }));
    },
    wake: (id) =>
      setSnoozes((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      }),
    simulateUpdate: (id, event) => {
      if (event) {
        const commentId = crypto.randomUUID();
        changePR(id, (pr) => previewUpdate(pr, event, commentId));
      } else {
        bump(id);
        setJobs((prev) =>
          prev.map((j) =>
            j.id === id && j.attention
              ? {
                  ...j,
                  work: "blocked",
                  updated: "just now",
                  updatedMin: 0,
                  attention: {
                    ...j.attention,
                    reason:
                      "Worker followed up · " +
                      j.attention.reason.replace(/^Worker followed up · /, ""),
                  },
                }
              : j,
          ),
        );
      }
    },
    previewTomorrow: () => {
      const now = new Date(Date.now() + offset);
      now.setDate(now.getDate() + 1);
      now.setHours(12, 0, 0, 0);
      setClock(now.getTime());
      setOffset(now.getTime() - Date.now());
    },
    resolveComment: (prId, id) =>
      changePR(prId, (pr) => {
        const thread = pr.comments.find((t) => t.id === id);
        return thread ? saveCodeThread(pr, { ...thread, resolved: true }) : pr;
      }),
    updateCodeThread: (prId, thread) => changePR(prId, (pr) => saveCodeThread(pr, thread)),
    reviewPR: (id, verdict, note) =>
      changePR(id, (pr) => ({
        ...pr,
        note,
        reviewers: [
          ...pr.reviewers.filter((r) => !r.startsWith("You ·")),
          verdict === "approved" ? "You · approved" : "You · changes requested",
        ],
      })),
    changes,
    markChangesSeen: () =>
      setSeen((prev) => ({
        ...prev,
        ...Object.fromEntries(changes.map((c) => [c.id, c.version])),
      })),
    projects,
    lines,
    saveLineSettings: (id, settings, floor) => {
      if (sim !== "live" || !validSettings(settings)) return;
      setProjects((prev) =>
        prev.map((p) =>
          p.id === id
            ? { ...p, lineSettings: { ...settings }, ...(floor && { floorAgents: floor }) }
            : p,
        ),
      );
    },
    projectName: (id) => projects.find((p) => p.id === id)?.name ?? id,
    saveProject: (input, id) => {
      const fields = projectFields(input);
      setProjects((prev) =>
        id
          ? prev.map((p) => (p.id === id ? { ...p, ...fields } : p))
          : [
              ...prev,
              {
                ...fields,
                id: crypto.randomUUID(),
                branch: "main",
                createdAt: new Date().toISOString(),
              },
            ],
      );
    },
    deleteProject: (id) => {
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setJobs((prev) => prev.filter((j) => j.project !== id));
      if (project === id) {
        setProject("all");
        setStation(null);
      }
    },
    theme,
    setTheme,
    fabPaused,
    setFabPaused,
    sim,
    setSim,
    project,
    setProject,
    agentSearch,
    setAgentSearch,
    ideSearch,
    setIdeSearch,
    comparisons,
    setComparison: (id, value) => setComparisons((all) => ({ ...all, [id]: value })),
    search,
    setSearch,
    station,
    setStation,
    jobs,
    visibleJobs,
    activity: sim === "empty" ? [] : activity,
    selectedJobId,
    selectedRunId,
    openJob,
    approve,
    requestChanges,
    grantPermission: (id) => resolvePermission(id, "allowed"),
    denyPermission: (id) => resolvePermission(id, "denied"),
    decisions,
    motionAllowed: sim === "live",
  };

  const [drafts] = useState(() => new Map<string, string>());
  return (
    <Ctx.Provider value={value}>
      <DraftMemory.Provider value={drafts}>{children}</DraftMemory.Provider>
    </Ctx.Provider>
  );
}

export function useFabriek() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useFabriek must be used inside FabriekProvider");
  return v;
}

interface Comparison {
  commits: string[];
  path?: string;
}
