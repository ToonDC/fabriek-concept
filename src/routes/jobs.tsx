import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, StateBanner } from "@/components/fabriek/StateViews";
import { JobsTable } from "@/components/fabriek/JobsTable";

export const Route = createFileRoute("/jobs")({
  head: () => ({
    meta: [
      { title: "Jobs · Fabriek" },
      {
        name: "description",
        content: "Every job on the line, with lifecycle, station, work state and agent.",
      },
      { property: "og:title", content: "Jobs · Fabriek" },
      {
        property: "og:description",
        content: "Every job on the line, with lifecycle, station, work state and agent.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div>
      <div className="max-[900px]:hidden">
        <PageHeader
          title="Jobs"
          description="Every job on the line. Click a row to open its evidence, reviews and decisions."
        />
      </div>
      <StateBanner />
      <div className="min-[900px]:panel">
        <JobsTable />
      </div>
    </div>
  );
}
