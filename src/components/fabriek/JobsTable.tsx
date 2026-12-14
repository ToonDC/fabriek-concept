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
import { EmptyState, LoadingRows } from "./StateViews";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  const { visibleJobs, search, station, setStation, openJob, sim, projectName } = useFabriek();
  const [lifecycle, setLifecycle] = useState<"all" | Lifecycle>("all");
  const [sortKey, setSortKey] = useState<SortKey>("updated");
  const [sortAsc, setSortAsc] = useState(true);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = visibleJobs.filter((j) => {
      if (lifecycle !== "all" && j.lifecycle !== lifecycle) return false;
      if (station && !j.stages.includes(station)) return false;
      if (q) {
        const hay = `${j.id} ${j.title} ${agentName(j.agent)} ${projectName(j.project)}`.toLowerCase();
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

  if (sim === "loading") return <LoadingRows rows={8} />;

  return (
    <div>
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
          {sortAsc ? <ArrowUpNarrowWide className="size-3.5" /> : <ArrowDownWideNarrow className="size-3.5" />}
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
                      <span className={cn("inline-flex items-center gap-1.5 text-xs", j.work === "blocked" && "font-medium text-danger")}>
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
  );
}
