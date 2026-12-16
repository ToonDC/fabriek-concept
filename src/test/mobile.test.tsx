import { expect, it, afterEach, vi } from "vitest";
import { JobDetail } from "@/components/fabriek/JobDetail";
import { parentRoute } from "@/components/fabriek/mobile-navigation";
import { act, renderHook, render, screen, fireEvent, cleanup } from "@testing-library/react";
import { FabriekProvider, useFabriek } from "@/lib/fabriek/store";
import { attentionCount } from "@/lib/fabriek/action-center";
import { TooltipProvider } from "@/components/ui/tooltip";
import { JobsTable } from "@/components/fabriek/JobsTable";
import { PlanningReview } from "@/components/fabriek/planning/PlanningReview";
import { ReviewIDE } from "@/components/fabriek/ide/ReviewIDE";
import { FactoryChatProvider, FactoryChatSurface } from "@/components/fabriek/FactoryChat";
import { MobileAttention } from "@/components/fabriek/MobileAttention";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.innerWidth = 1024;
});
it("provides an in-app parent for embedded deep links", () => {
  expect(parentRoute("/projects/atlas")).toBe("/");
  expect(parentRoute("/agents?definition=forge")).toBe("/agents");
  expect(parentRoute("/settings?section=appearance")).toBe("/settings");
  expect(parentRoute("/jobs")).toBe("/");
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
});

it("keeps Undo inside the attention dialog after a row disappears", () => {
  window.innerWidth = 390;
  render(
    <FabriekProvider>
      <MobileAttention />
    </FabriekProvider>,
  );
  fireEvent.click(screen.getByLabelText(/Needs your attention, 10/));
  fireEvent.click(screen.getByLabelText(/Snooze Migrate settings/));
  fireEvent.click(screen.getByText("For one hour"));
  expect(screen.getByText(/9 actionable across/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  expect(screen.getByText(/10 actionable across/)).toBeVisible();
});

it("retains a change request when a job moves between the sheet and mobile layout", () => {
  const listeners = new Set<() => void>();
  const media = window.matchMedia("(width < 900px)");
  vi.stubGlobal("matchMedia", () => ({
    ...media,
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  }));
  function resize(width: number) {
    act(() => {
      window.innerWidth = width;
      listeners.forEach((listener) => listener());
    });
  }
  window.innerWidth = 390;
  render(
    <FabriekProvider>
      <TooltipProvider>
        <JobsTable />
        <JobDetail />
      </TooltipProvider>
    </FabriekProvider>,
  );
  fireEvent.click(screen.getByLabelText(/^Open FB-1031/));
  fireEvent.click(screen.getByText("Request changes"));
  fireEvent.change(screen.getByLabelText("Change request note"), {
    target: { value: "Please add a test." },
  });
  for (const width of [900, 320]) {
    resize(width);
    expect(screen.getByLabelText("Change request note")).toHaveValue("Please add a test.");
  }
});
