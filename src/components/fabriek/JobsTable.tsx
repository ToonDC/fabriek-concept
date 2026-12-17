import { fabStatus } from "@/lib/fabriek/fab-status";
import { FabHeader } from "./DashboardFab";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  ProjectSelect,
  useProjectScope,
  useMobileNavigation,
  useScreenState,
} from "./mobile-navigation";
import {
  Dialog,
  DialogHeader,
  DialogContent,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { ArrowDownWideNarrow, ArrowUpNarrowWide } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFabriek } from "@/lib/fabriek/store";
import {
  agentName,
  stationName,
  stations,
  type Job,
  type Lifecycle,
  type StationId,
} from "@/lib/fabriek/data";
import { AttentionBadge, LifecycleBadge, Pill, workMeta } from "./Status";
import { EmptyState, LoadingRows, PageHeader, StateBanner } from "./StateViews";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const lifecycles: Lifecycle[] = ["queued", "active", "ready", "completed", "cancelled"];

type SortKey = "updated" | "id";

export function JobsTable() {
  const { href } = useMobileNavigation();
  return <JobResults key={href} href={href} />;
}
const defaultOptions = {
  station: null as StationId | null,
  lifecycle: "all" as "all" | Lifecycle,
  sortKey: "updated" as SortKey,
  sortAsc: true,
};
const defaults = { ...defaultOptions, project: "all" };
function JobResults({ href }: { href: string }) {
  const mobile = useIsMobile();
  const store = useFabriek();
  const { setStation, openJob, sim, projectName } = store;
  const params = new URLSearchParams(href.split("?")[1]);
  const [project, setScope] = useProjectScope(
    params.has("project") ? null : "jobs.project",
    params.get("project") ?? "all",
  );
  const [options, setOptions] = useScreenState(params.has("project") ? null : "jobs.filters", {
    ...defaultOptions,
    station: stations.find((s) => s.id === params.get("station"))?.id ?? null,
  });
  const filters = { ...options, project };
  function setFilters(next: typeof filters) {
    const { project, ...rest } = next;
    setScope(project);
    setOptions(rest);
  }
  const [draft, setDraft] = useState(filters);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useScreenState(params.has("project") ? null : "jobs.search", "");
  const { sortKey, sortAsc, lifecycle } = filters;
  const station = mobile ? filters.station : store.station;
  const search = mobile ? query : store.search;
  const visibleJobs = mobile
    ? store.jobs.filter(
        (j) => sim !== "empty" && (filters.project === "all" || filters.project === j.project),
      )
    : store.visibleJobs;
  const setSortAsc = (fn: (v: boolean) => boolean) =>
    setFilters({ ...filters, sortAsc: fn(sortAsc) });
  const setLifecycle = (value: typeof lifecycle) => setFilters({ ...filters, lifecycle: value });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = visibleJobs.filter((j) => {
      if (lifecycle !== "all" && j.lifecycle !== lifecycle) return false;
      if (station && !j.stages.includes(station)) return false;
      if (q) {
        const hay =
          `${j.id} ${j.title} ${agentName(j.agent)} ${projectName(j.project)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    list = [...list].sort((a, b) => {
      const cmp = sortKey === "updated" ? a.updatedMin - b.updatedMin : a.id.localeCompare(b.id);
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [visibleJobs, search, station, lifecycle, sortKey, sortAsc, projectName]);

  const scope = mobile ? project : store.project;
  const pose = fabStatus({ ...store, jobs: rows }, scope === "all" ? undefined : scope);
  const title = rows.length + (rows.length === 1 ? " job" : " jobs");
  const heading = mobile ? (
    <FabHeader pose={pose}>
      <div className="fab-compact flex items-center justify-between gap-2">
        <div className="min-w-0 text-xs text-muted-foreground">
          <strong className="block text-base text-foreground">
            {sim === "loading" ? "Jobs" : title}
          </strong>
          <div className="truncate">
            {project === "all" ? "All projects" : projectName(project)}
          </div>
        </div>
        {sim !== "loading" && (
          <Button
            className="h-11"
            variant="outline"
            onClick={() => {
              setDraft(filters);
              setOpen(true);
            }}
          >
            <SlidersHorizontal />
            Filters
          </Button>
        )}
      </div>
    </FabHeader>
  ) : (
    <PageHeader
      pose={pose}
      title="Jobs"
      description="Every job on the line. Click a row to open its evidence, reviews and decisions."
    />
  );
  if (sim === "loading")
    return (
      <>
        {heading}
        <LoadingRows rows={8} />
      </>
    );
  if (mobile)
    return (
      <div>
        {heading}
        <StateBanner />
        <Input
          type="search"
          aria-label="Search jobs"
          className="min-w-0 h-11 bg-card"
          placeholder="Search jobs…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="flex flex-wrap gap-2 items-center text-xs text-muted-foreground my-3">
          {(["project", "station", "lifecycle"] as const).map(
            (k) =>
              filters[k] !== defaults[k] && (
                <button
                  key={k}
                  className="rounded-full bg-accent px-3 py-2 text-primary"
                  onClick={() => setFilters({ ...filters, [k]: defaults[k] })}
                >
                  {k === "project"
                    ? projectName(filters.project)
                    : k === "station"
                      ? stationName(filters.station!)
                      : lifecycle}{" "}
                  ×
                </button>
              ),
          )}
        </div>
        <div className="mobile-list">
          {rows.length === 0 && (
            <EmptyState
              title="No jobs match"
              body="Try clearing search or changing your filters."
            />
          )}
          {rows.map((j) => (
            <button
              className="block text-left w-full px-3.5 py-3"
              key={j.id}
              aria-label={`Open ${j.id} ${j.title}`}
              onClick={() => openJob(j.id)}
            >
              <span className="flex items-center flex-wrap gap-1.5 text-xs text-muted-foreground">
                <strong className="font-mono text-primary">{j.id}</strong> ·{" "}
                {projectName(j.project)}
                <span className="ml-auto">
                  {j.attention ? (
                    <AttentionBadge kind={j.attention.kind} />
                  ) : (
                    <LifecycleBadge lifecycle={j.lifecycle} />
                  )}
                </span>
              </span>
              <span className="block text-[15px] font-semibold my-1">{j.title}</span>
              <span className="flex gap-2 justify-between text-xs text-muted-foreground">
                <span>{j.stages.map(stationName).join(" · ")}</span>
                <span className="shrink-0">{j.updated}</span>
              </span>
            </button>
          ))}
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent aria-describedby={undefined}>
            <DialogHeader>
              <DialogTitle>Filters</DialogTitle>
            </DialogHeader>
            <div className="p-4 space-y-4 text-sm font-medium [&>label]:grid [&>label]:gap-1">
              <label>
                Project
                <ProjectSelect
                  value={draft.project}
                  onChange={(project) => setDraft({ ...draft, project })}
                />
              </label>
              <label>
                Lifecycle
                <select
                  className="mobile-select"
                  value={draft.lifecycle}
                  onChange={(e) =>
                    setDraft({ ...draft, lifecycle: e.target.value as typeof lifecycle })
                  }
                >
                  <option value="all">All lifecycles</option>
                  {lifecycles.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </label>
              <label>
                Station
                <select
                  className="mobile-select"
                  value={draft.station ?? ""}
                  onChange={(e) =>
                    setDraft({ ...draft, station: (e.target.value as StationId) || null })
                  }
                >
                  <option value="">All stations</option>
                  {stations.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Sort by
                <select
                  className="mobile-select"
                  value={draft.sortKey}
                  onChange={(e) => setDraft({ ...draft, sortKey: e.target.value as SortKey })}
                >
                  <option value="updated">Last update</option>
                  <option value="id">Job ID</option>
                </select>
              </label>
              <label>
                Order
                <select
                  className="mobile-select"
                  value={String(draft.sortAsc)}
                  onChange={(e) => setDraft({ ...draft, sortAsc: e.target.value === "true" })}
                >
                  <option value="true">
                    {draft.sortKey === "id" ? "Ascending" : "Newest first"}
                  </option>
                  <option value="false">
                    {draft.sortKey === "id" ? "Descending" : "Oldest first"}
                  </option>
                </select>
              </label>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDraft(defaults)}>
                Reset
              </Button>
              <Button
                onClick={() => {
                  setFilters(draft);
                  setOpen(false);
                }}
              >
                Apply
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );

  return (
    <>
      {heading}
      <StateBanner />
      <div className="panel">
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <Select value={lifecycle} onValueChange={(v) => setLifecycle(v as "all" | Lifecycle)}>
            <SelectTrigger className="h-8 w-[150px]" aria-label="Filter by lifecycle">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All lifecycles</SelectItem>
              {lifecycles.map((l) => (
                <SelectItem key={l} value={l} className="capitalize">
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={station ?? "all"}
            onValueChange={(v) => setStation(v === "all" ? null : (v as StationId))}
          >
            <SelectTrigger className="h-8 w-[170px]" aria-label="Filter by station">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All stations</SelectItem>
              {stations.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <button
            onClick={() => setSortAsc((a) => !a)}
            className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-md border bg-card px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            aria-label={`Sort by ${sortKey === "updated" ? "last update" : "job ID"}, currently ${sortAsc ? "ascending" : "descending"}`}
          >
            {sortAsc ? (
              <ArrowUpNarrowWide className="size-3.5" />
            ) : (
              <ArrowDownWideNarrow className="size-3.5" />
            )}
            {sortKey === "updated" ? "Recently updated" : "Job ID"}
          </button>
          <span className="text-xs text-muted-foreground">
            {rows.length} of {visibleJobs.length} jobs
          </span>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            title="No jobs match"
            body="Try clearing the search or the lifecycle and station filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[90px]">Job</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead className="hidden md:table-cell">Project</TableHead>
                  <TableHead>Lifecycle</TableHead>
                  <TableHead className="hidden lg:table-cell">Station</TableHead>
                  <TableHead className="hidden sm:table-cell">Work</TableHead>
                  <TableHead className="hidden xl:table-cell">Agent</TableHead>
                  <TableHead className="text-right">Updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((j) => {
                  const w = workMeta[j.work];
                  return (
                    <TableRow
                      key={j.id}
                      onClick={() => openJob(j.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") openJob(j.id);
                      }}
                      tabIndex={0}
                      className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                      aria-label={`Open ${j.id} ${j.title}`}
                    >
                      <TableCell className="font-mono text-xs font-semibold">{j.id}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{j.title}</span>
                          {j.attention && <AttentionBadge kind={j.attention.kind} />}
                        </div>
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground md:table-cell">
                        {projectName(j.project)}
                      </TableCell>
                      <TableCell>
                        <LifecycleBadge lifecycle={j.lifecycle} />
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {j.stages.map((s) => (
                            <Pill key={s} tone="neutral" className="h-5 text-[11px]">
                              {stationName(s)}
                            </Pill>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 text-xs",
                            j.work === "blocked" && "font-medium text-danger",
                          )}
                        >
                          <w.icon className="size-3.5" aria-hidden="true" />
                          {w.label}
                        </span>
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground xl:table-cell">
                        {agentName(j.agent)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                        {j.updated}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </>
  );
}
