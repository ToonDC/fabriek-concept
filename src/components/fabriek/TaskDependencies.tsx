import { GitBranch } from "lucide-react";
import { useFabriek } from "@/lib/fabriek/store";
import { prerequisites, downstream, impactLabel } from "@/lib/fabriek/action-center";
import { Button } from "@/components/ui/button";
export function TaskDependencies({ id }: { id: string }) {
  const { jobs, openJob } = useFabriek();
  const upstream = prerequisites(id, jobs);
  const impact = downstream(id, jobs);
  if (!upstream.length && !impact.length) return null;
  return (
    <section aria-label="Task dependencies" className="rounded-md border bg-muted/20 p-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <GitBranch className="size-4 text-primary" />
        Dependencies & impact
      </h3>

      {upstream.length ? (
        <div className="mt-3">
          <p className="text-xs font-medium">Blocked by</p>
          {upstream.map((j) => (
            <Button
              key={j.id}
              variant="link"
              className="h-auto whitespace-normal p-0 text-left text-xs"
              onClick={() => openJob(j.id)}
            >
              {j.id} · {j.title}
            </Button>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">No prerequisite tasks.</p>
      )}
      <p className="mt-3 text-xs font-medium">
        {impact.length ? impactLabel(impact.length) : "No downstream tasks"}
      </p>
      <ul className="mt-1 space-y-1">
        {impact.map((j) => (
          <li key={j.id}>
            <Button
              variant="link"
              className="h-auto whitespace-normal p-0 text-left text-xs"
              onClick={() => openJob(j.id)}
            >
              {j.id} · {j.title}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
