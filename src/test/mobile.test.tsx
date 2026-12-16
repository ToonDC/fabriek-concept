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
