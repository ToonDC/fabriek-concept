import { createFileRoute } from "@tanstack/react-router";
import { PlanningReview } from "@/components/fabriek/planning/PlanningReview";

export const Route = createFileRoute("/planning")({
  head: () => ({
    meta: [
      { title: "Planning review · Fabriek" },
      {
        name: "description",
        content:
          "Review a specification and implementation plan, discuss selected lines and compare revisions.",
      },
    ],
  }),
  component: PlanningReview,
});
