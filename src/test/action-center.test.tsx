import { act, renderHook, render, screen, fireEvent, within } from "@testing-library/react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { FabriekProvider, useFabriek } from "@/lib/fabriek/store";
import { downstream, prerequisites, snoozeDeadline } from "@/lib/fabriek/action-center";
import { projectPRs } from "@/lib/fabriek/project-prs";
import { jobs } from "@/lib/fabriek/data";
import { ActionCenter } from "@/components/fabriek/ActionCenter";
import { AttentionRail } from "@/components/fabriek/AttentionRail";
import { WorkerPrompt } from "@/components/fabriek/WorkerPrompt";
import { PRWorkspace } from "@/components/fabriek/PRWorkspace";
import { JobDetail } from "@/components/fabriek/JobDetail";
import { TooltipProvider } from "@/components/ui/tooltip";

function setup() {
  return renderHook(() => useFabriek(), { wrapper: FabriekProvider }).result;
}

describe("Cross-project actions", () => {
  afterEach(() => {
    vi.useRealTimers();
  });
  it("prioritizes blockers, accounts for indirect dependencies and skips finished branches", () => {
    const state = setup();
    expect(new Set(state.current.queue.map((item) => item.project)).size).toBe(5);
    expect(state.current.queue[0]).toMatchObject({
      id: "FB-1047",
      lane: "Do next",
      reason: expect.stringContaining("Unblocks 3 tasks"),
    });
    expect(state.current.queue.find((i) => i.id === "FB-1029")).toMatchObject({
      lane: "Waiting on others",
      reason: expect.stringContaining("Blocked by FB-1046"),
    });
    expect(prerequisites("FB-1051", jobs).map((j) => j.id)).toEqual(["FB-1044"]);
    const completed = jobs.map((j) =>
      j.id === "FB-1044" ? { ...j, lifecycle: "completed" as const } : j,
    );
    expect(downstream("FB-1047", completed).map((j) => j.id)).toEqual(["FB-1045"]);
  });
  it("wakes at the deadline even when a change happened during a timed snooze", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 1, 1, 23, 59));
    const state = setup();
    expect(new Date(snoozeDeadline("tomorrow", Date.now())!)).toEqual(new Date(2026, 1, 2, 9));
    act(() => {
      state.current.snooze("gh-910", "hour");
      state.current.snooze("FB-1047", "tomorrow");
    });
    act(() => state.current.simulateUpdate("gh-910", "failed"));
    expect(state.current.snoozedItems).toHaveLength(2);
    act(() => vi.advanceTimersByTime(3600000));
    expect(state.current.snoozedItems.map((i) => i.id)).toEqual(["FB-1047"]);
    act(() => vi.advanceTimersByTime(9 * 3600000));
    expect(state.current.snoozedItems).toHaveLength(0);
  });
  it.each(["comment", "failed", "review"] as const)(
    "resurfaces on %s and reclassifies the PR",
    (event) => {
      const state = setup();
      act(() => state.current.snooze("gh-483", "change"));
      act(() => state.current.previewTomorrow());
      expect(state.current.queue.some((i) => i.id === "gh-483")).toBe(false);
      act(() => state.current.simulateUpdate("gh-483", event));
      expect(state.current.queue.find((i) => i.id === "gh-483")?.lane).toBe(
        event === "review" ? "Ready to merge" : "Do next",
      );
    },
  );
  it("tracks checked transitions and shares CI, reviewer and comment state across views", () => {
    const state = setup();
    act(() => state.current.markChangesSeen());
    expect(state.current.changes).toEqual([]);
    act(() => state.current.reviewPR("gh-903", "approved", "Looks good"));
    expect(state.current.changes).toEqual([]);
    act(() => {
      state.current.resolveComment("gh-903", "903-1");
      state.current.resolveComment("gh-903", "903-2");
    });
    expect(state.current.changes.map((c) => c.id)).toEqual(["gh-903"]);
    expect(projectPRs(state.current.prs, "atlas")).toMatchObject({ comments: 0, readyToMerge: 2 });
    act(() => state.current.markChangesSeen());
    act(() => state.current.simulateUpdate("gh-903", "review"));
    expect(state.current.changes).toEqual([]);
    act(() => state.current.simulateUpdate("gh-903", "failed"));
    expect(state.current.changes).toEqual([]);
    act(() => state.current.simulateUpdate("gh-903", "passed"));
    expect(state.current.changes.map((c) => c.id)).toEqual(["gh-903"]);
    act(() => state.current.deleteProject("atlas"));
    expect(state.current.queue.some((i) => i.project === "atlas")).toBe(false);
    expect(state.current.changes.some((c) => c.project === "atlas")).toBe(false);
  });
  it("supports manual wake, worker updates and preview states without losing the queue", () => {
    const state = setup();
    act(() => state.current.markChangesSeen());
    act(() => state.current.snooze("FB-1047", "change"));
    act(() => state.current.simulateUpdate("FB-1047"));
    expect(state.current.changes.map((c) => c.id)).toEqual(["FB-1047"]);
    act(() => state.current.snooze("gh-910", "tomorrow"));
    act(() => state.current.setSim("empty"));
    expect(state.current.queue).toEqual([]);
    expect(state.current.changes).toEqual([]);
    expect(state.current.snoozedItems).toEqual([]);
    act(() => state.current.setSim("live"));
    expect(state.current.snoozedItems.map((i) => i.id)).toEqual(["gh-910"]);
    act(() => state.current.wake("gh-910"));
    expect(state.current.queue.some((i) => i.id === "gh-910")).toBe(true);
  });
  it("opens linked tasks and real review controls from the dashboard", () => {
    render(
      <FabriekProvider>
        <TooltipProvider>
          <ActionCenter />
          <AttentionRail />
          <JobDetail />
          <PRWorkspace />
          <WorkerPrompt />
        </TooltipProvider>
      </FabriekProvider>,
    );
    const queue = within(screen.getByRole("region", { name: "Prioritized action queue" }));
    fireEvent.click(queue.getByText("Claude Code asks to run migrations"));
    fireEvent.click(screen.getByRole("button", { name: "Allow once" }));
    expect(queue.queryByText("Claude Code asks to run migrations")).toBeNull();
    fireEvent.click(queue.getByText("Migrate settings to TOML"));
    const task = within(screen.getByRole("dialog"));
    fireEvent.click(task.getByText(/FB-1044 · Validate/));
    expect(task.getByText("Blocked by")).toBeVisible();
    fireEvent.click(task.getByText("Close"));
    fireEvent.click(within(screen.getByRole("complementary")).getByText(/#903 Migrate/));
    const review = within(screen.getByRole("dialog"));
    expect(review.getByText("Latest changes")).toBeVisible();
    expect(review.getByText("CI passed")).toBeVisible();
    for (const button of review.getAllByRole("button", { name: "Resolve" }))
      fireEvent.click(button);
    fireEvent.click(review.getByRole("button", { name: "Approve" }));
    expect(review.getByRole("status")).toHaveTextContent("Ready to merge");
  });
});
