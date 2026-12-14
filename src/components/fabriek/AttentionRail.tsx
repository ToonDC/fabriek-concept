import { useState } from "react";
import { Bot, CheckCircle2, GitPullRequest, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFabriek } from "@/lib/fabriek/store";
import { SnoozeControl } from "./SnoozeControl";
import { cn } from "@/lib/utils";
import { externalItems } from "@/lib/fabriek/external";

const mine = new Set(externalItems.filter((e) => e.kind === "gh-comments").map((e) => e.id));
const requested = new Set(externalItems.filter((e) => e.kind === "gh-review").map((e) => e.id));
export function AttentionRail() {
  const { queue, sim, projectName, dismiss, openAction: open } = useFabriek();
  const [filter, setFilter] = useState("All");
  const shown = queue.filter((i) => filter === "All" || i.source === filter);
  const groups = [
    { title: "Agents", icon: Bot, items: shown.filter((i) => i.kind !== "pr") },
    {
      title: "My PR reviews",
      icon: MessageSquare,
      items: shown.filter((i) => i.kind === "pr" && mine.has(i.id)),
    },
    {
      title: "Requested PR reviews",
      icon: GitPullRequest,
      items: shown.filter((i) => requested.has(i.id)),
    },
    {
      title: "Other pull requests",
      icon: GitPullRequest,
      items: shown.filter((i) => i.kind === "pr" && !mine.has(i.id) && !requested.has(i.id)),
    },
  ];
  return (
    <aside
      aria-label="Needs your attention"
      className="min-w-0 border-t pt-4 pb-16 min-[900px]:sticky min-[900px]:top-[76px] min-[900px]:max-h-[calc(100dvh-96px)] min-[900px]:overflow-y-auto min-[900px]:border-l min-[900px]:border-t-0 min-[900px]:pl-4 min-[900px]:pt-0"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Needs your attention</h2>
        <span className="font-mono text-xs text-muted-foreground">{shown.length}</span>
      </div>
      <div className="my-3 flex flex-wrap gap-1" aria-label="Attention sources">
        {["All", "Fabriek", "herdr", "GitHub"].map((s) => (
          <Button
            key={s}
            size="sm"
            variant={filter === s ? "secondary" : "ghost"}
            className="h-7 px-2 text-[11px]"
            aria-pressed={filter === s}
            onClick={() => setFilter(s)}
          >
            {s}
          </Button>
        ))}
      </div>
      {sim === "loading" ? (
        <p className="text-sm text-muted-foreground">Loading attention…</p>
      ) : (
        groups.map((g) => (
          <section key={g.title} className="mb-5" aria-label={g.title}>
            <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold">
              <g.icon className="size-3.5 text-muted-foreground" />
              {g.title}
              <span className="ml-auto font-mono text-muted-foreground">{g.items.length}</span>
            </h3>
            {!g.items.length ? (
              <p className="flex items-center gap-1.5 py-2 text-xs text-muted-foreground">
                <CheckCircle2 className="size-3.5" />
                All clear
              </p>
            ) : (
              g.items.map((i) => (
                <article key={i.id} className="border-b py-2.5">
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                    <span className="rounded border bg-secondary px-1.5 py-0.5 font-semibold">
                      {i.source}
                    </span>
                    {projectName(i.project)}
                  </div>
                  <button
                    className="my-1 block text-left text-xs font-medium hover:underline"
                    onClick={() => open(i)}
                  >
                    {i.title}
                  </button>
                  <p
                    className={cn(
                      "text-[11px] leading-relaxed",
                      i.blocked
                        ? "text-danger"
                        : i.lane === "Ready to merge"
                          ? "text-success"
                          : "text-muted-foreground",
                    )}
                  >
                    {i.reason}
                  </p>
                  <div className="mt-1 flex items-center justify-between">
                    <SnoozeControl id={i.id} title={i.title} />
                    {i.kind !== "job" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-muted-foreground"
                        onClick={() => dismiss(i.id)}
                      >
                        Dismiss
                      </Button>
                    )}
                  </div>
                </article>
              ))
            )}
          </section>
        ))
      )}
    </aside>
  );
}
