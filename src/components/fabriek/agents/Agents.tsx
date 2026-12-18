import { FabHeader } from "../DashboardFab";
import { runPose } from "@/lib/fabriek/fab-status";
import { useIsMobile } from "@/hooks/use-mobile";
import { useScreenState, useProjectScope, ProjectSelect } from "../mobile-navigation";
import { Input } from "@/components/ui/input";
import { Emblem } from "./Emblem";

import { Activity, ChevronRight, FileStack } from "lucide-react";
import { agents, type Agent } from "@/lib/fabriek/data";
import {
  definitionId,
  type AgentDefinition,
  type DefinitionFile,
} from "@/lib/fabriek/agent-definitions";
import { useFabriek } from "@/lib/fabriek/store";
import { cn } from "@/lib/utils";
import { PageHeader, StateBanner, LoadingRows, EmptyState } from "../StateViews";
import { Pill, agentStatusMeta, telemetryMeta } from "../Status";
import { NewAgent } from "./NewAgent";
import { DefinitionWorkspace } from "./DefinitionWorkspace";

type Navigate = (id?: string, file?: DefinitionFile) => void;
function DefinitionList({
  items,
  selected,
  navigate,
  compact,
}: {
  items: AgentDefinition[];
  selected?: string | undefined;
  navigate: Navigate;
  compact: boolean;
}) {
  const { agentFiles, preferredModel } = useFabriek();
  return (
    <nav
      className={cn("panel min-w-0 self-start", compact && "hidden lg:block")}
      aria-label="Agent definitions"
    >
      <h2 className="flex items-center gap-2 border-b px-4 py-3.5 text-sm font-semibold">
        <FileStack className="size-4 text-primary" />
        Definitions{" "}
        <span className="ml-auto font-mono text-xs text-muted-foreground">{items.length}</span>
      </h2>
      {!compact && (
        <p className="border-b bg-muted/40 px-4 py-3 text-xs leading-5 text-muted-foreground">
          Edit the task, personality, rules and memory shared by each agent’s runs.
        </p>
      )}
      {items.map((d) => {
        const revised = Object.values(agentFiles[d.id]!).some((history) => history.length > 1);
        return (
          <button
            key={d.id}
            aria-current={selected === d.id}
            onClick={() => navigate(d.id)}
            className="flex w-full items-center gap-3 border-l-[3px] border-l-transparent px-3 py-2.5 text-left hover:bg-muted aria-[current=true]:border-l-primary aria-[current=true]:bg-accent/50"
          >
            <Emblem id={d.id} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{d.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{d.role}</span>
              {!compact && (
                <span className="mt-1 block truncate text-[11px] font-medium text-primary">
                  {preferredModel(d.id)}
                </span>
              )}
            </span>
            {revised && (
              <span className="size-2 rounded-full bg-primary" title="Updated in this session" />
            )}
            <ChevronRight className="size-4 text-muted-foreground" />
          </button>
        );
      })}
      {!items.length && (
        <p className="p-4 text-sm text-muted-foreground">No matching definitions.</p>
      )}
    </nav>
  );
}

function Runs({
  runs,
  shown,
  filter,
  setFilter,
  navigate,
}: {
  runs: Agent[];
  shown: Agent[];
  filter: string;
  setFilter: (value: string) => void;
  navigate: Navigate;
}) {
  const { projectName, openJob, jobs } = useFabriek();
  return (
    <section className="panel min-w-0 self-start">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Activity className="size-4 text-primary" />
          {filter === "working" ? "Running agents" : "Agent runs"}
        </h2>
        <select
          aria-label="Filter runs"
          className="rounded-md border bg-card px-2 py-1.5 text-xs"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {[
            ["working", "Running"],
            ["waiting", "Waiting"],
            ["idle", "Idle"],
            ["unknown", "Unknown"],
            ["all", "All runs"],
          ].map(([value, label]) => (
            <option value={value} key={value}>
              {label} ({runs.filter((r) => value === "all" || value === r.status).length})
            </option>
          ))}
        </select>
      </div>
      {!shown.length && (
        <EmptyState title="No runs match this view" body="Try another status or project." />
      )}
      <ul className="divide-y">
        {shown.map((run) => {
          const status = agentStatusMeta[run.status],
            health = telemetryMeta[run.telemetry];
          const job = jobs.find((j) => j.id === run.job);
          return (
            <li key={run.id} className="space-y-3 max-[900px]:space-y-1 p-4 sm:px-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 max-[900px]:gap-x-2">
                <Emblem id={definitionId(run.id)} />
                <div>
                  <h3 className="font-semibold">{run.name}</h3>
                  <span className="block text-xs text-muted-foreground">{run.role}</span>
                </div>
                <span className="max-[900px]:hidden">
                  <Pill tone={status.tone} icon={status.icon} tip={status.tip}>
                    {status.label}
                  </Pill>
                </span>
                <button
                  onClick={() => navigate(definitionId(run.id))}
                  aria-label={"Open definition for " + run.name}
                  className="ml-auto max-[900px]:min-h-11 flex items-center gap-1 rounded-md border px-2 py-1.5 text-xs font-medium text-primary hover:bg-accent"
                >
                  <FileStack className="size-3.5" />
                  Definition
                  <ChevronRight className="size-3.5" />
                </button>
              </div>
              <div className="space-y-1.5 sm:ml-12">
                <button
                  className="max-[900px]:min-h-11 max-[900px]:content-center flex flex-wrap items-baseline gap-x-2 text-left text-sm font-medium hover:underline"
                  onClick={() => openJob(run.job, run.id)}
                >
                  <span className="text-xs text-muted-foreground">{projectName(run.project)}</span>
                  <code className="text-xs text-primary">{run.job}</code>
                  {job?.title}
                </button>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                  <span className="[overflow-wrap:anywhere]">{run.lastActivity}</span>
                  <span className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="min-[900px]:hidden">
                      <Pill tone={status.tone} icon={status.icon}>
                        {status.label}
                      </Pill>
                    </span>
                    <Pill tone={health.tone} icon={health.icon} tip={health.tip}>
                      {health.label}
                    </Pill>
                    {run.observed}
                  </span>
                </div>
                {run.attention && (
                  <p className="text-xs font-medium text-warning">{run.attention}</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Agents({
  selected,
  file,
  navigate,
}: {
  selected: string | undefined;
  file: DefinitionFile;
  navigate: Navigate;
}) {
  const {
    projects,
    project: desktopProject,
    setAgentSearch,
    projectName,
    agentSearch: search,
    sim,
    jobs,
    agentDefinitions,
    defaultFloor,
  } = useFabriek();
  const mobile = useIsMobile();
  const [scope, setScope] = useProjectScope("agents.project", "all");
  const project = mobile ? scope : desktopProject;
  const [definitions, setDefinitions] = useScreenState("agents.definitions", false);
  const q = search.trim().toLowerCase();
  const matches = (...fields: string[]) => fields.some((f) => f.toLowerCase().includes(q));
  const observed = agents
    .map((run) => {
      const decision = jobs.find((job) => job.id === run.job && job.agent === run.id)?.toolDecision;
      if (!decision) return run;
      const { attention, ...current } = run;
      return {
        ...current,
        status: "working" as const,
        lastActivity:
          decision === "allowed"
            ? "Checking dependency compatibility"
            : "Looking for an alternative without the dependency",
        observed: "just now",
        observedSec: 0,
      };
    })
    .filter(
      (run) =>
        projects.some((p) => p.id === run.project) &&
        (project === "all" || project === run.project),
    );
  const runs =
    sim === "empty"
      ? []
      : observed.filter((run) =>
          matches(
            run.name,
            run.role,
            run.job,
            run.lastActivity,
            projectName(run.project),
            jobs.find((j) => j.id === run.job)?.title ?? "",
          ),
        );
  const assigned = Object.values({
    ...defaultFloor,
    ...projects.find((p) => p.id === project)?.floorAgents,
  }).flat();
  const items = agentDefinitions.filter(
    (d) =>
      runs.some((r) => definitionId(r.id) === d.id) ||
      ((project === "all" ||
        d.id.startsWith("custom-") ||
        assigned.some((a) => a.agent === d.id) ||
        observed.some((r) => definitionId(r.id) === d.id)) &&
        matches(d.name, d.role, d.task, d.goal, ...d.skills)),
  );
  const missing = selected && !agentDefinitions.some((d) => d.id === selected);
  const active =
    selected && !missing
      ? mobile
        ? agentDefinitions.find((d) => d.id === selected)
        : (items.find((d) => d.id === selected) ?? items[0])
      : undefined;
  const [filter, setFilter] = useScreenState("runs.filter", "working");
  const shown = runs.filter((run) => filter === "all" || run.status === filter);
  const relatedRuns =
    active && sim !== "empty" ? observed.filter((r) => definitionId(r.id) === active.id) : [];
  const pose = selected
    ? active
      ? runPose(relatedRuns)
      : "warning"
    : mobile && definitions
      ? "idle"
      : runPose(shown);
  const runList = (
    <Runs runs={runs} shown={shown} filter={filter} setFilter={setFilter} navigate={navigate} />
  );
  const newAgent = <NewAgent onCreated={(id) => navigate(id, "task.md")} />;
  const picker = active && (
    <select
      aria-label="Agent definition"
      className="w-full rounded-md border bg-card p-3 text-sm lg:hidden"
      value={active.id}
      onChange={(e) => navigate(e.target.value)}
    >
      {(mobile && !items.includes(active) ? [active, ...items] : items).map((d) => (
        <option key={d.id} value={d.id}>
          {d.name} · {d.role}
        </option>
      ))}
    </select>
  );
  return (
    <div className="mx-auto max-w-[1480px] pb-10">
      <div className="agent-heading">
        {mobile ? (
          <FabHeader pose={pose}>
            {selected ? (
              picker || <strong>Agent unavailable</strong>
            ) : (
              <div className="fab-compact flex items-center justify-between gap-2">
                <strong className="text-sm">
                  {definitions
                    ? items.length + " definitions"
                    : shown.length + (shown.length === 1 ? " run" : " runs")}
                </strong>
                {newAgent}
              </div>
            )}
          </FabHeader>
        ) : (
          <PageHeader
            pose={pose}
            title="Agents"
            description={
              selected
                ? "Review the instructions shared by each agent’s runs. Changes stay in this session."
                : "Track current work and inspect the definitions behind each run."
            }
            actions={
              <div className="flex flex-wrap max-[900px]:w-full items-center gap-2">
                <div className="flex rounded-lg border bg-muted p-1">
                  {[
                    { id: undefined, label: "Runs", icon: Activity },
                    {
                      id: active?.id ?? items[0]?.id ?? "forge",
                      label: "Definitions",
                      icon: FileStack,
                    },
                  ].map(({ id, label, icon: Icon }) => (
                    <button
                      key={label}
                      aria-pressed={!!id === !!selected}
                      onClick={() => {
                        if (!!id !== !!selected) navigate(id);
                      }}
                      className="flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm"
                    >
                      <Icon className="size-4" />
                      {label}
                    </button>
                  ))}
                </div>
                {newAgent}
              </div>
            }
          />
        )}
        {mobile && !selected && (
          <>
            <div className="segments mb-2">
              {["Runs", "Definitions"].map((label, i) => (
                <button
                  key={label}
                  aria-pressed={definitions === !!i}
                  onClick={() => setDefinitions(!!i)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="grid gap-2 grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
              <Input
                className="min-w-0 bg-card h-11"
                type="search"
                aria-label="Search runs and definitions"
                placeholder="Search agents…"
                value={search}
                onChange={(e) => setAgentSearch(e.target.value)}
              />
              <ProjectSelect value={project} onChange={setScope} />
            </div>
          </>
        )}
      </div>
      <StateBanner />
      {sim === "loading" ? (
        <LoadingRows />
      ) : selected ? (
        active ? (
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[215px_minmax(0,1fr)] xl:grid-cols-[232px_minmax(0,1fr)]">
            <DefinitionList items={items} compact selected={active.id} navigate={navigate} />
            {!mobile && picker}
            <DefinitionWorkspace
              key={active.id + file}
              definition={active}
              file={file}
              runs={relatedRuns}
              changeFile={(name) => navigate(active.id, name)}
            />
          </div>
        ) : missing ? (
          <EmptyState
            title="Agent unavailable"
            body="Custom agents last for this session. Choose another definition or create a new agent."
            action={
              <button className="text-sm font-medium text-primary" onClick={() => navigate()}>
                Back to agents
              </button>
            }
          />
        ) : (
          <EmptyState title="No matching definitions" body="Try another project or search." />
        )
      ) : mobile ? (
        definitions ? (
          <DefinitionList items={items} compact={false} navigate={navigate} />
        ) : (
          runList
        )
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_260px] xl:grid-cols-[minmax(0,1fr)_340px]">
          {runList}
          <DefinitionList items={items} compact={false} navigate={navigate} />
        </div>
      )}
    </div>
  );
}
