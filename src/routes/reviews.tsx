import { planningJob } from "@/lib/fabriek/planning/review";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Gavel, KeyRound } from "lucide-react";
import { useFabriek } from "@/lib/fabriek/store";
import { PageHeader, StateBanner, EmptyState, LoadingRows } from "@/components/fabriek/StateViews";
import { AttentionBadge, LifecycleBadge } from "@/components/fabriek/Status";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/reviews")({
  head: () => ({
    meta: [
      { title: "Reviews & approvals · Fabriek" },
      { name: "description", content: "Review verdicts and decisions waiting on you." },
      { property: "og:title", content: "Reviews & approvals · Fabriek" },
      { property: "og:description", content: "Review verdicts and decisions waiting on you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const {
    visibleJobs,
    activity,
    decisions,
    openJob,
    sim,
    projectName,
    prs,
    openPR,
    project,
    isSnoozed,
  } = useFabriek();

  const planning = visibleJobs.find((j) => j.id === planningJob);
  const reviewable = prs.filter(
    (pr) => pr.state !== "Draft" && (project === "all" || project === pr.project),
  );
  const active = visibleJobs.filter((j) => !isSnoozed(j.id));
  const waiting = active.filter(
    (j) => j.attention?.kind === "decision" || j.attention?.kind === "renewal",
  );
  const permissions = active.filter((j) => j.attention?.kind === "permission");
  const verdicts = activity.filter((e) => e.kind === "review" || e.kind === "decision");
  const decided = Object.entries(decisions);

  return (
    <div>
      <PageHeader
        title="Reviews & approvals"
        description="Nothing merges without your approval. Tool permissions are listed separately — they are not integration approvals."
      />
      <StateBanner />

      {sim === "loading" ? (
        <div className="panel">
          <LoadingRows rows={4} />
        </div>
      ) : (
        <div className="space-y-5">
          {planning && (
            <Link
              to="/planning"
              className="panel flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-muted"
            >
              <span>
                <strong>Planning review</strong>
                <span className="block text-xs text-muted-foreground">
                  {projectName(planning.project)} · {planning.id} · {planning.title}
                </span>
              </span>
              <span className="flex items-center gap-2 text-sm text-primary">
                Review spec and plan <ArrowRight className="size-4" />
              </span>
            </Link>
          )}
          <section className="panel" aria-label="Pull requests">
            <h2 className="flex items-center border-b px-4 py-3 text-base font-semibold">
              Pull requests{" "}
              <span className="ml-1 font-mono text-xs text-muted-foreground">
                {reviewable.length}
              </span>
              <Link
                to="/ide"
                className="ml-auto flex items-center gap-2 text-sm font-medium text-primary"
              >
                Review IDE <ArrowRight className="size-4" />
              </Link>
            </h2>
            <ul className="divide-y">
              {reviewable.map((pr) => (
                <li key={pr.id}>
                  <button
                    className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-muted"
                    onClick={() => openPR(pr.id)}
                  >
                    <span className="min-w-0 flex-1 basis-56 text-sm font-medium">
                      {pr.ref} {pr.title}
                      <span className="block text-xs font-normal text-muted-foreground">
                        {projectName(pr.project)} · CI {pr.ci.toLowerCase()} · {pr.comments.length}{" "}
                        open {pr.comments.length === 1 ? "comment" : "comments"}
                        {isSnoozed(pr.id) ? " · Snoozed" : ""}
                      </span>
                    </span>
                    <span className="flex items-center gap-2 text-xs text-primary">
                      {pr.state}
                      <ArrowRight className="size-4" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {!reviewable.length && (
              <p className="p-4 text-sm text-muted-foreground">No pull requests to review.</p>
            )}
          </section>
          <section className="panel" aria-labelledby="waiting-title">
            <div className="flex items-center gap-2 border-b px-4 py-3">
              <Gavel className="size-4 text-info" aria-hidden="true" />
              <h2 id="waiting-title" className="text-base font-semibold">
                Waiting on your decision
              </h2>
              <span className="font-mono text-xs text-muted-foreground">{waiting.length}</span>
            </div>
            {waiting.length === 0 ? (
              <EmptyState
                variant="success"
                title="No pending decisions"
                body="When a job passes validation, it lands here for your approval before integration."
              />
            ) : (
              <ul className="divide-y">
                {waiting.map((j) => (
                  <li key={j.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{j.title}</span>
                        <span className="font-mono text-xs text-muted-foreground">{j.id}</span>
                        {j.attention && <AttentionBadge kind={j.attention.kind} />}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {projectName(j.project)} · {j.attention?.reason}
                      </div>
                    </div>
                    <Button size="sm" onClick={() => openJob(j.id)}>
                      Review &amp; decide <ArrowRight />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel" aria-labelledby="perm-title">
            <div className="flex items-center gap-2 border-b px-4 py-3">
              <KeyRound className="size-4 text-warning" aria-hidden="true" />
              <h2 id="perm-title" className="text-base font-semibold">
                Tool permission requests
              </h2>
              <span className="font-mono text-xs text-muted-foreground">{permissions.length}</span>
            </div>
            {permissions.length === 0 ? (
              <p className="px-4 py-6 text-sm text-muted-foreground">
                No agent is waiting for a tool permission.
              </p>
            ) : (
              <ul className="divide-y">
                {permissions.map((j) => (
                  <li key={j.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{j.title}</span>
                        <span className="font-mono text-xs text-muted-foreground">{j.id}</span>
                      </div>
                      <div className="mt-0.5 font-mono text-xs text-foreground/80">
                        cargo add toml_edit
                      </div>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => openJob(j.id)}>
                      View request
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel" aria-labelledby="verdicts-title">
            <div className="border-b px-4 py-3">
              <h2 id="verdicts-title" className="text-base font-semibold">
                Recent verdicts &amp; decisions
              </h2>
            </div>
            {verdicts.length === 0 && decided.length === 0 ? (
              <p className="px-4 py-6 text-sm text-muted-foreground">No review activity yet.</p>
            ) : (
              <ol className="divide-y">
                {decided.map(([jobId, d]) => (
                  <li key={jobId} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <span className="w-10 shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                      {d.time}
                    </span>
                    <p className="min-w-0 flex-1 text-sm">
                      <span className="font-semibold">You</span>{" "}
                      <span className="text-foreground/85">
                        {d.kind === "approved" ? "approved integration" : "requested changes"}
                        {d.note ? `: “${d.note}”` : ""}
                      </span>{" "}
                      <button
                        onClick={() => openJob(jobId)}
                        className="font-mono text-[11px] text-primary underline-offset-2 hover:underline"
                      >
                        {jobId}
                      </button>
                    </p>
                    <LifecycleBadge lifecycle="ready" />
                  </li>
                ))}
                {verdicts.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <span className="w-10 shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                      {e.time}
                    </span>
                    <p className="min-w-0 flex-1 text-sm">
                      <span className="font-semibold">{e.actor}</span>{" "}
                      <span className="text-foreground/85">{e.text}</span>{" "}
                      {e.jobId && (
                        <button
                          onClick={() => openJob(e.jobId!)}
                          className="font-mono text-[11px] text-primary underline-offset-2 hover:underline"
                        >
                          {e.jobId}
                        </button>
                      )}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
