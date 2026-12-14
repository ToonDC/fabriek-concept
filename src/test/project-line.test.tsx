import { act, renderHook, render, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FabriekProvider, useFabriek } from "@/lib/fabriek/store";
import { projects, jobs } from "@/lib/fabriek/data";
import { pullRequests } from "@/lib/fabriek/project-prs";
import {
  defaultLineSettings as defaults,
  projectLine,
  changedLines,
  validLimit,
} from "@/lib/fabriek/project-line";
import { DefaultFloorSettings, FloorEditor } from "@/components/fabriek/FloorAgents";
import { ProjectSettings } from "@/components/fabriek/ProjectSettings";

const atlas = projects.find((p) => p.id === "atlas")!;
describe("Project production controls", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  it("shows agent models on the default line and allows overrides only on a project", () => {
    const view = render(<DefaultFloorSettings />, { wrapper: FabriekProvider });
    expect(screen.queryAllByRole("combobox", { name: / model$/i })).toHaveLength(0);
    fireEvent.change(screen.getByLabelText("Implementation agent"), { target: { value: "pixel" } });
    expect(screen.getByLabelText("Implementation model")).toHaveTextContent("Gemini 2.5 Pro");

    const onChange = vi.fn();
    view.rerender(<FloorEditor overrides={{}} onChange={onChange} />);
    const model = screen.getByRole("combobox", { name: "Implementation model" });
    expect(model).toHaveDisplayValue("Auto · Gemini 2.5 Pro");
    fireEvent.change(model, { target: { value: "GPT-5" } });
    expect(onChange).toHaveBeenCalledWith({ impl: [{ agent: "pixel", model: "GPT-5" }] });
    view.rerender(<DefaultFloorSettings />);
    expect(screen.getByLabelText("Implementation model")).toHaveTextContent("Gemini 2.5 Pro");
  });
  it("counts project agents and PRs, optionally excluding drafts, with inclusive capacity limits", () => {
    const preview = (options: Partial<typeof defaults>) =>
      projectLine(atlas, jobs, pullRequests, { ...defaults, ...options });
    expect(preview({})).toMatchObject({ agents: 2, open: 3, queued: 1, held: false });
    expect(preview({ maxAgents: 2 }).held).toBe(true);
    expect(preview({ maxOpenPRs: 3 }).held).toBe(true);
    expect(preview({ maxOpenPRs: 3, includeDrafts: false })).toMatchObject({
      open: 2,
      held: false,
    });
    expect(preview({ holdOnFailure: true }).held).toBe(false);
    for (const value of [0, -1, 0.5, NaN, Infinity]) expect(validLimit(value)).toBe(false);
  });
  it("keeps running jobs active, holds queued jobs locally and re-evaluates limits on resume", () => {
    const { result } = renderHook(() => useFabriek(), { wrapper: FabriekProvider });
    const save = (options: Partial<typeof defaults>) =>
      act(() => result.current.saveLineSettings("atlas", { ...defaults, ...options }));
    const job = (id: string) => result.current.jobs.find((j) => j.id === id)!;
    save({ paused: true, maxAgents: 2 });
    expect(job("FB-1050").lineHold).toContain("Line paused");
    expect(job("FB-1042").work).toBe("running");
    expect(job("FB-1051").work).toBe("idle");
    save({ maxAgents: 2 });
    expect(job("FB-1050").lineHold).toContain("Agent limit reached");
    save({});
    expect(job("FB-1050")).toEqual(jobs.find((j) => j.id === "FB-1050"));
  });
  it("unblocks the line when CI recovers without disturbing a manual pause", () => {
    const { result } = renderHook(() => useFabriek(), { wrapper: FabriekProvider });
    act(() => result.current.saveLineSettings("ledger", { ...defaults, holdOnFailure: true }));
    expect(result.current.lines["ledger"]?.held).toBe(true);
    act(() => result.current.simulateUpdate("gh-482", "passed"));
    expect(result.current.lines["ledger"]?.held).toBe(false);
    act(() =>
      result.current.saveLineSettings("ledger", { ...defaults, paused: true, holdOnFailure: true }),
    );
    act(() => result.current.simulateUpdate("gh-482", "failed"));
    act(() => result.current.simulateUpdate("gh-482", "passed"));
    expect(result.current.lines["ledger"]?.label).toBe("Line paused");
  });
  it("applies additions plus deletions to the full PR and restores the original verdict at the exact limit", () => {
    const { result } = renderHook(() => useFabriek(), { wrapper: FabriekProvider });
    const request = () => result.current.prs.find((p) => p.id === "gh-910")!;
    const size = changedLines(request());
    expect(size).toBeGreaterThan(1);
    const item = () => result.current.queue.find((item) => item.id === "gh-910");
    act(() => result.current.saveLineSettings("atlas", { ...defaults, maxChangedLines: size - 1 }));
    expect(request().state).toBe("Over size limit");
    expect(item()?.lane).toBe("Do next");
    expect(result.current.lines["atlas"]?.reasons.join(" ")).toContain("#910");
    act(() => result.current.saveLineSettings("atlas", { ...defaults, maxChangedLines: size }));
    expect(request().state).toBe("Ready to merge");
    expect(item()?.lane).toBe("Ready to merge");
  });
  it("previews changes, rejects invalid limits and protects unsaved settings on Escape", () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    const close = vi.fn();
    render(
      <FabriekProvider>
        <ProjectSettings project={atlas} close={close} />
      </FabriekProvider>,
    );
    const input = screen.getByRole("spinbutton", { name: "Concurrent agents" });
    fireEvent.change(input, { target: { value: "0" } });
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
    fireEvent.change(input, { target: { value: "2" } });
    expect(screen.getByText("Line blocked")).toBeVisible();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByRole("alertdialog")).toBeVisible();
    fireEvent.click(screen.getByText("Keep editing"));
    expect(input).toHaveValue(2);
    expect(close).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(close).toHaveBeenCalledOnce();
  });
});
