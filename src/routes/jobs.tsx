import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, StateBanner } from "@/components/fabriek/StateViews";
import { JobsTable } from "@/components/fabriek/JobsTable";

export const Route = createFileRoute("/jobs")({
  head: () => ({
    meta: [
      { title: "Jobs · Fabriek" },
      { name: "description", content: "Every job on the line, with lifecycle, station, work state and agent." },
      { property: "og:title", content: "Jobs · Fabriek" },
      { property: "og:description", content: "Every job on the line, with lifecycle, station, work state and agent." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader
        title="Jobs"
        description="Every job on the line. Click a row to open its evidence, reviews and decisions."
      />
      <StateBanner />
      <div className="panel">
        <JobsTable />
      </div>
    </div>
  );
}
