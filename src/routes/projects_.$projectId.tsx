import { Link } from "@tanstack/react-router";
import { useIsMobile } from "@/hooks/use-mobile";
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Gavel, Loader, ListChecks, Settings2 } from "lucide-react";
import { useFabriek } from "@/lib/fabriek/store";
import { PageHeader, StateBanner } from "@/components/fabriek/StateViews";
import { ProjectSettings, ProjectLineBar } from "@/components/fabriek/ProjectSettings";
import { Button } from "@/components/ui/button";
import { FactoryFloor } from "@/components/fabriek/FactoryFloor";
import { ActivityPanel } from "@/components/fabriek/ActivityFeed";
import { stations } from "@/lib/fabriek/data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/projects_/$projectId")({
  validateSearch: (search: Record<string, unknown>): { station?: string | undefined } =>
    typeof search["station"] === "string" ? { station: search["station"] } : {},
  head: ({ params }) => ({
    meta: [
      { title: `Project ${params.projectId} · Fabriek` },
      {
        name: "description",
        content:
          "The Fabriek factory floor: watch coding agents move jobs through specification, planning, implementation, testing, reviews and integration.",
      },
      { property: "og:title", content: `Project ${params.projectId} · Fabriek` },
      {
        property: "og:description",
        content:
          "Watch coding agents move jobs down a local production line, and approve integrations before they merge.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Overview,
});

function Stat({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: typeof Loader;
  tone?: "running" | "danger" | "success" | "info";
}) {
  return (
    <div className="panel flex items-center gap-3 px-4 py-3">
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-md",
          tone === "running" && "bg-running-soft text-running",
          tone === "danger" && "bg-danger-soft text-danger",
          tone === "success" && "bg-success-soft text-success",
          tone === "info" && "bg-info-soft text-info",
          !tone && "bg-secondary text-secondary-foreground",
        )}
      >
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <div className="font-mono text-xl font-semibold leading-none tabular-nums">{value}</div>
        <div className="mt-1 truncate text-xs text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

function Overview() {
  const mobile = useIsMobile();
  const { visibleJobs, sim, setProject, setStation, projects } = useFabriek();
  const { projectId } = Route.useParams();
  const { station: selectedStation } = Route.useSearch();
  const [settings, setSettings] = useState<"agents" | "limits" | null>(null);
  const currentProject = projects.find((p) => p.id === projectId);
  useEffect(() => {
    setProject(projectId);
    setStation(stations.find((s) => s.id === selectedStation)?.id ?? null);
  }, [projectId, selectedStation, setProject, setStation]);
  if (!currentProject)
    return (
      <div className="py-12 text-center">
        Project not found
        <Link className="block p-3 text-primary" to="/">
          View projects
        </Link>
      </div>
    );
  const onLine = visibleJobs.filter(
    (j) => j.lifecycle !== "completed" && j.lifecycle !== "cancelled",
  );
  const running = onLine.filter((j) => j.work === "running").length;
  const blocked = onLine.filter((j) => j.work === "blocked").length;
  const attention = visibleJobs.filter((j) => j.attention && j.lifecycle !== "completed").length;
  const integratedToday = visibleJobs.filter((j) => j.completedToday).length;

  return (
    <div className="space-y-5 max-[900px]:space-y-3">
      {mobile ? (
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-bold text-xl [overflow-wrap:anywhere]">{currentProject.name}</h1>
          <Button
            className="size-11"
            aria-label="Project settings"
            variant="outline"
            onClick={() => setSettings("limits")}
          >
            <Settings2 />
          </Button>
        </div>
      ) : (
        <PageHeader
          eyebrow="Project overview"
          title={currentProject.name}
          actions={
            <Button
              variant="outline"
              aria-haspopup="dialog"
              disabled={sim === "loading" || sim === "empty"}
              onClick={() => setSettings("limits")}
            >
              <Settings2 />
              Project settings
            </Button>
          }
          description={currentProject.repo || "No working directory"}
        />
      )}
      <StateBanner />
      {sim !== "loading" && sim !== "empty" && <ProjectLineBar project={currentProject} />}
      {settings && (
        <ProjectSettings
          key={currentProject.id}
          project={currentProject}
          initialTab={settings}
          close={() => setSettings(null)}
        />
      )}

      {sim === "loading" ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="panel h-[68px] animate-pulse bg-muted/40" />
          ))}
        </div>
      ) : mobile ? (
        <div className="mobile-list flex flex-wrap justify-around items-center p-2 text-xs gap-2 text-muted-foreground">
          {[
            ["Running", running],
            ["Blocked", blocked],
            ["Integrated today", integratedToday],
          ].map(([label, count]) => (
            <span className="text-center" key={label}>
              <strong className="block text-lg text-foreground">{count}</strong>
              {label}
            </span>
          ))}
          <Link to="/reviews" search={{ project: projectId }} className="text-center text-primary">
            <strong className="block text-lg">
              {
                visibleJobs.filter((j) => ["decision", "renewal"].includes(j.attention?.kind ?? ""))
                  .length
              }
            </strong>
            Decisions
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5" aria-label="Line summary">
          <Stat label="Jobs on the line" value={onLine.length} icon={ListChecks} />
          <Stat label="Running now" value={running} icon={Loader} tone="running" />
          <Stat label="Blocked" value={blocked} icon={AlertTriangle} tone="danger" />
          <Stat label="Needs your attention" value={attention} icon={Gavel} tone="info" />
          <Stat
            label="Integrated today"
            value={integratedToday}
            icon={CheckCircle2}
            tone="success"
          />
        </div>
      )}

      <FactoryFloor project={currentProject} editAgents={() => setSettings("agents")} />

      {!mobile && <ActivityPanel />}
    </div>
  );
}
