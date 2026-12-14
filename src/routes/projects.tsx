import { createFileRoute } from "@tanstack/react-router";
import { ProjectPortfolio } from "@/components/fabriek/ProjectPortfolio";

export const Route = createFileRoute("/projects")({
  head: () => ({ meta: [
    { title: "Project portfolio · Fabriek" },
    { name: "description", content: "Manage Fabriek projects, working directories and Jira references." },
    { property: "og:title", content: "Project portfolio · Fabriek" },
    { property: "og:description", content: "Manage projects and see their production progress at a glance." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ProjectPortfolio,
});
