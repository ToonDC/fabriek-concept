import { createFileRoute } from "@tanstack/react-router";
import { Agents } from "@/components/fabriek/agents/Agents";
import { definitionFiles, type DefinitionFile } from "@/lib/fabriek/agent-definitions";

export const Route = createFileRoute("/agents")({
  validateSearch: (search): { definition?: string; file?: DefinitionFile } => {
    const definition = search["definition"];
    const file = definitionFiles.find((name) => name === search["file"]);
    return typeof definition === "string" ? { definition, ...(file ? { file } : {}) } : {};
  },
  head: () => ({
    meta: [
      { title: "Agents · Fabriek" },
      { name: "description", content: "Track agent runs and review reusable agent definitions." },
      { property: "og:title", content: "Agents · Fabriek" },
      {
        property: "og:description",
        content: "Track agent runs and review reusable agent definitions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { definition, file } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <Agents
      selected={definition}
      file={file ?? "task.md"}
      navigate={(id, name) =>
        navigate({ search: id ? { definition: id, ...(name ? { file: name } : {}) } : {} })
      }
    />
  );
}
