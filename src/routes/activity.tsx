import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, EmptyState } from "@/components/fabriek/StateViews";
import { ActivityList } from "@/components/fabriek/ActivityFeed";
export const Route = createFileRoute("/activity")({
  head: () => ({
    meta: [
      { title: "Activity · Fabriek" },
      { name: "description", content: "Fictional event stream from stations and agents." },
      { property: "og:title", content: "Activity · Fabriek" },
      { property: "og:description", content: "Fictional event stream from stations and agents." },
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
          title="Activity"
          description="Fictional event stream from stations and agents."
        />
      </div>
      <div className="min-[900px]:panel">
        <ActivityList />
      </div>
    </div>
  );
}
