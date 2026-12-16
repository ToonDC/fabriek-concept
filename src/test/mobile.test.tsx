import { expect, it } from "vitest";
import { parentRoute } from "@/components/fabriek/mobile-navigation";
it("provides an in-app parent for embedded deep links", () => {
  expect(parentRoute("/projects/atlas")).toBe("/");
  expect(parentRoute("/agents?definition=forge")).toBe("/agents");
  expect(parentRoute("/settings?section=appearance")).toBe("/settings");
  expect(parentRoute("/jobs")).toBe("/");
});

import { act, renderHook, render, screen, fireEvent, cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { FabriekProvider, useFabriek } from "@/lib/fabriek/store";
import { attentionCount } from "@/lib/fabriek/action-center";
afterEach(() => {
  cleanup();
  window.innerWidth = 1024;
});
it("counts unique actionable items and restores waiting items quietly", () => {
  const { result } = renderHook(useFabriek, { wrapper: FabriekProvider });
  const queue = result.current.queue;
  expect(attentionCount(queue)).toBe(10);
  expect(attentionCount(queue.slice(1))).toBe(9);
  expect(attentionCount([...queue, ...queue])).toBe(10);
  const waiting = queue.find((i) => i.lane === "Waiting on others")!;
  act(() => result.current.snooze(waiting.id, "hour"));
  expect(attentionCount(result.current.queue)).toBe(10);
  act(() => result.current.wake(waiting.id));
  expect(attentionCount(result.current.queue)).toBe(10);
  expect(attentionCount([])).toBe(0);
});

import { TooltipProvider } from "@/components/ui/tooltip";
import { JobsTable } from "@/components/fabriek/JobsTable";
it("applies mobile filters only on Apply", () => {
  window.innerWidth = 390;
  render(
    <FabriekProvider>
      <TooltipProvider>
        <JobsTable />
      </TooltipProvider>
    </FabriekProvider>,
  );
  const filters = () => fireEvent.click(screen.getByRole("button", { name: "Filters" }));
  filters();
  fireEvent.change(screen.getByLabelText("Project filter"), { target: { value: "ledger" } });
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.getByText("Improve keyboard navigation")).toBeVisible();
  filters();
  fireEvent.change(screen.getByLabelText("Project filter"), { target: { value: "ledger" } });
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  expect(screen.queryByText("Improve keyboard navigation")).toBeNull();
  expect(screen.getByText("Migrate settings to TOML")).toBeVisible();
});

import { PlanningReview } from "@/components/fabriek/planning/PlanningReview";
import { vi } from "vitest";
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));
it("opens a revision's inline preview as a full screen discussion", () => {
  window.innerWidth = 390;
  render(
    <FabriekProvider>
      <TooltipProvider>
        <PlanningReview />
      </TooltipProvider>
    </FabriekProvider>,
  );
  fireEvent.click(screen.getByText(/Can we define how long/));
  expect(screen.getByRole("dialog", { name: "Discussion" })).toHaveTextContent("Can we define");
  fireEvent.click(screen.getByRole("button", { name: "View lines" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

import { ReviewIDE } from "@/components/fabriek/ide/ReviewIDE";
it("steps through one file at a time", () => {
  window.innerWidth = 390;
  render(
    <FabriekProvider>
      <TooltipProvider>
        <ReviewIDE prId="gh-482" onSelect={() => {}} />
      </TooltipProvider>
    </FabriekProvider>,
  );
  const previous = () => screen.getByRole("button", { name: "Previous file" });
  expect(previous()).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Next file" }));
  expect(previous()).toBeEnabled();
});

import { FactoryChatProvider, FactoryChatSurface } from "@/components/fabriek/FactoryChat";
it("confirms before clearing the current chat draft", () => {
  window.innerWidth = 390;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  render(
    <FactoryChatProvider>
      <FactoryChatSurface />
    </FactoryChatProvider>,
  );
  fireEvent.click(screen.getByText("Summarize project progress"));
  fireEvent.click(screen.getByLabelText("New conversation"));
  fireEvent.click(screen.getByText("Keep conversation"));
  expect(screen.getByLabelText("Message the factory")).toHaveValue("Summarize project progress");
  vi.unstubAllGlobals();
});
