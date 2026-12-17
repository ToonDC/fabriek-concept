import {
  createRootRoute,
  createRoute,
  createMemoryHistory,
  createRouter,
  RouterProvider,
  Outlet,
  useNavigate,
} from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MobileNavigation, useMobileNavigation } from "@/components/fabriek/mobile-navigation";
import { FabriekProvider } from "@/lib/fabriek/store";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ReviewIDE } from "@/components/fabriek/ide/ReviewIDE";
import { MobileAttention } from "@/components/fabriek/MobileAttention";
import { PRWorkspace } from "@/components/fabriek/PRWorkspace";

function Shell() {
  const { back } = useMobileNavigation();
  const navigate = useNavigate();
  return (
    <>
      <button onClick={back}>Back</button>
      <button onClick={() => navigate({ to: "/jobs" })}>Jobs tab</button>
      <MobileAttention />
      <Outlet />
      <PRWorkspace onOpenIDE={(pr) => navigate({ to: "/ide", search: { pr } })} />
    </>
  );
}
function setup(path: string) {
  window.innerWidth = 390;
  vi.stubGlobal("scrollTo", vi.fn());
  const root = createRootRoute({
    component: () => (
      <FabriekProvider>
        <TooltipProvider>
          <MobileNavigation>
            <Shell />
          </MobileNavigation>
        </TooltipProvider>
      </FabriekProvider>
    ),
  });
  const jobs = createRoute({
    getParentRoute: () => root,
    path: "/jobs",
    component: () => <h1>All jobs</h1>,
  });
  const ide = createRoute({
    getParentRoute: () => root,
    path: "/ide",
    validateSearch: (s): { pr?: string } => (typeof s["pr"] === "string" ? { pr: s["pr"] } : {}),
    component: function IDE() {
      const { pr } = ide.useSearch();
      const navigate = ide.useNavigate();
      return <ReviewIDE prId={pr} onSelect={(id) => navigate({ search: id ? { pr: id } : {} })} />;
    },
  });
  const router = createRouter({
    routeTree: root.addChildren([jobs, ide]),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(<RouterProvider router={router} />);
  return router;
}
afterEach(() => {
  cleanup();
  window.innerWidth = 1024;
  vi.unstubAllGlobals();
});
const click = async (name: string | RegExp) =>
  fireEvent.click(await screen.findByRole("button", { name }));
it("opens another PR from the bell and restores the filtered IDE on Back", async () => {
  const router = setup("/ide");
  await click("Filters");
  fireEvent.change(screen.getByLabelText("Project filter"), { target: { value: "ledger" } });
  const original = (screen.getByLabelText("Choose pull request") as HTMLSelectElement).value;
  await click(/Needs your attention/);
  await click(/GitHub #903/);
  await click("Open in IDE");
  await waitFor(() => expect(router.state.location.href).toBe("/ide?pr=gh-903"));
  expect(screen.getByLabelText("Choose pull request")).toHaveValue("gh-903");
  await click("Back");
  await screen.findByRole("button", { name: "Open in IDE" });
  await click("Close");
  await click("Close");
  expect(screen.getByLabelText("Project filter")).toHaveValue("ledger");
  expect(screen.getByLabelText("Choose pull request")).toHaveValue(original);
});
it("does not restore the bell when returning through the Jobs tab", async () => {
  setup("/jobs");
  await click(/Needs your attention/);
  await click(/GitHub #482/);
  await click("Open in IDE");
  await screen.findByLabelText("Choose pull request");
  await click("Jobs tab");
  await screen.findByText("All jobs");
  expect(screen.queryByRole("dialog")).toBeNull();
});
