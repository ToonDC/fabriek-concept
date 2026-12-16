import { useIsMobile } from "@/hooks/use-mobile";
import { useFabriek } from "@/lib/fabriek/store";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/fabriek/StateViews";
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
  const { activity, sim } = useFabriek();
  const mobile = useIsMobile();
  return (
    <div>
      {(!mobile || sim === "loading") && (
        <PageHeader
          pose={activity.length ? "working" : "idle"}
          title="Activity"
          description="Fictional event stream from stations and agents."
        />
      )}
      <div className="min-[900px]:panel">
        <ActivityList />
      </div>
    </div>
  );
}
