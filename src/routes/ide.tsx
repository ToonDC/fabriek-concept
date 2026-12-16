import { createFileRoute } from "@tanstack/react-router";
import { ReviewIDE } from "@/components/fabriek/ide/ReviewIDE";

export const Route = createFileRoute("/ide")({
  validateSearch: (search): { pr?: string } =>
    typeof search["pr"] === "string" ? { pr: search["pr"] } : {},
  head: () => ({ meta: [{ title: "Review IDE · Fabriek" }] }),
  component: Page,
});

function Page() {
  const { pr } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <ReviewIDE
      prId={pr}
      onSelect={(id) => navigate({ search: id ? { pr: id } : {}, replace: !id })}
    />
  );
}
