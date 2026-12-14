import { createFileRoute } from "@tanstack/react-router";
import { ProjectPortfolio } from "@/components/fabriek/ProjectPortfolio";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Projects · Fabriek" },
    { name: "description", content: "Your Fabriek project portfolio, production stages and tasks needing attention." },
    { property: "og:title", content: "Projects · Fabriek" },
    { property: "og:description", content: "Track progress across projects and review agents and pull requests needing attention." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ProjectPortfolio,
});
