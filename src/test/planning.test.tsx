import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  compare,
  excerpt,
  initialReview,
  replaceRange,
  reviewReducer,
} from "@/lib/fabriek/planning/review";
import { PlanningReview } from "@/components/fabriek/planning/PlanningReview";
import { FabriekProvider, useFabriek } from "@/lib/fabriek/store";
import { JobDetail } from "@/components/fabriek/JobDetail";
import { TooltipProvider } from "@/components/ui/tooltip";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
function JobLauncher({ id = "FB-1031" }: { id?: string }) {
  const { openJob } = useFabriek();
  return <button onClick={() => openJob(id)}>Inspect job</button>;
}

describe("Planning review", () => {
  it("tracks original and new line numbers including blank lines and duplicates", () => {
    const text = "Heading\n\nA\nB\nA";
    expect(excerpt(text, { start: 3, end: 4 })).toBe("A\nB");
    const next = replaceRange(text, { start: 3, end: 4 }, "C");
    expect(next).toBe("Heading\n\nC\nA");
    const rows = compare(text, next);
    expect(
      rows
        .filter((row) => row.before)
        .map((r) => r.text)
        .join("\n"),
    ).toBe(text);
    expect(
      rows
        .filter((row) => row.after)
        .map((r) => r.text)
        .join("\n"),
    ).toBe(next);
    expect(rows.at(-1)).toEqual({ before: 5, after: 4, text: "A" });
  });
  it("creates an immutable document snapshot and resolves feedback only on its original revision", () => {
    const original = initialReview.files["spec.md"][2]!;
    const action = {
      type: "revision",
      file: "spec.md",
      version: 3,
      text: "Revised",
      summary: "Applied feedback",
      resolve: "s1",
    } as const;
    const next = reviewReducer(initialReview, action);
    expect(next.files["plan.md"]).toBe(initialReview.files["plan.md"]);
    expect(next.files["spec.md"][2]!.text).toBe(original.text);
    expect(original.threads[0]!.resolved).toBe(false);
    expect(next.files["spec.md"][2]!.threads[0]!.resolved).toBe(true);
    expect(next.files["spec.md"][3]).toMatchObject({ text: "Revised", threads: [] });
    expect(reviewReducer(next, action)).toBe(next);
  });
  it("protects the draft on Escape and only discards it after confirmation", () => {
    render(
      <FabriekProvider>
        <PlanningReview />
      </FabriekProvider>,
    );
    const escape = () => fireEvent.keyDown(document, { key: "Escape" });
    click("Comment on line 3");
    escape();
    expect(screen.queryByLabelText("Comment text")).toBeNull();
    click("Comment on line 3");
    fireEvent.change(screen.getByLabelText("Comment text"), { target: { value: "Testing" } });
    escape();
    expect(screen.getByRole("alertdialog")).toBeVisible();
    click("Keep editing");
    expect(screen.getByLabelText("Comment text")).toHaveValue("Testing");
    click("Close discussion");
    click("Discard");
    expect(screen.queryByLabelText("Comment text")).toBeNull();
  });
  it("creates, edits, resolves, reopens and deletes a multi-line discussion", () => {
    render(
      <FabriekProvider>
        <PlanningReview />
      </FabriekProvider>,
    );
    click("Comment on line 3");
    const composer = screen.getByRole("region", { name: "Inline discussion" });
    expect(composer.previousElementSibling).toHaveAttribute("id", "review-line-3");
    expect(composer.nextElementSibling).toHaveAttribute("id", "review-line-4");
    fireEvent.change(screen.getByLabelText("Comment text"), { target: { value: "Draft" } });
    expect(within(composer).queryByRole("combobox")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Comment on line 5" }), { shiftKey: true });
    expect(composer.previousElementSibling).toHaveAttribute("id", "review-line-5");
    expect(composer.nextElementSibling).toHaveAttribute("id", "review-line-6");
    expect(screen.getByLabelText("Comment text")).toHaveValue("Draft");
    click("Please elaborate");
    click("Add comment");
    expect(within(screen.getByLabelText("Inline discussion")).getByText("Lines 3–5")).toBeVisible();
    click("Edit comment");
    fireEvent.change(screen.getByLabelText("Edit comment text"), {
      target: { value: "Can you quantify this?" },
    });
    click("Save edit");
    expect(
      within(screen.getByLabelText("Inline discussion")).getByText("Can you quantify this?"),
    ).toBeVisible();
    click("Resolve");
    click("Reopen");
    click("Delete comment");
    click("Delete");
    expect(screen.queryByText("Can you quantify this?")).toBeNull();
    expect(screen.queryByLabelText("Open discussion on line 3")).toBeNull();
  });
  it("keeps revisions separate across files and exposes a diff after saving", () => {
    render(
      <FabriekProvider>
        <PlanningReview />
      </FabriekProvider>,
    );
    click("plan.md");
    click("Comment on line 3");
    click("Revise lines");
    fireEvent.change(screen.getByLabelText("Revision Markdown"), {
      target: { value: "New wording" },
    });
    click("Preview diff");
    expect(screen.getByText("+1 added")).toBeVisible();
    click("Save v3");
    expect(screen.getByLabelText("Compare from")).toHaveValue("2");
    click("Read");
    expect(screen.getByText("New wording")).toBeVisible();
    click("spec.md");
    expect(screen.queryByText("New wording")).toBeNull();
  });
  it("expands the selected file and protects an inline draft before leaving its review", () => {
    render(
      <FabriekProvider>
        <TooltipProvider>
          <JobLauncher id="FB-1038" />
          <JobDetail />
        </TooltipProvider>
      </FabriekProvider>,
    );
    click("Inspect job");
    click("Expand specification");
    expect(screen.getByLabelText("Jump to section")).toHaveTextContent("Acceptance checks");
    click("Edit & review");
    expect(screen.getByRole("button", { name: "Revision diff" })).toBeDisabled();
    click("Comment on line 1");
    fireEvent.change(screen.getByLabelText("Comment text"), {
      target: { value: "Confirm timing" },
    });
    fireEvent.keyDown(document, { key: "Escape" });
    click("Keep editing");
    expect(screen.getByLabelText("Comment text")).toHaveValue("Confirm timing");
    click("Back to job");
    click("Discard");
    expect(screen.getByRole("button", { name: "Expand specification" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Back to job" })).toBeNull();
  });
  it("keeps the edited revision and comments with the right file and job", () => {
    render(
      <FabriekProvider>
        <TooltipProvider>
          <JobLauncher id="FB-1031" />
          <JobLauncher id="FB-1038" />
          <JobDetail />
        </TooltipProvider>
      </FabriekProvider>,
    );
    const inspect = (index: number) =>
      fireEvent.click(screen.getAllByRole("button", { name: "Inspect job" })[index]!);
    inspect(0);
    click("Expand plan");
    click("Edit & review");
    click("Comment on line 2");
    click("Agree");
    click("Add comment");
    click("Revise lines");
    fireEvent.change(screen.getByLabelText("Revision Markdown"), {
      target: { value: "2. Check **keyboard** focus" },
    });
    click("Save v2");
    expect(screen.getByLabelText("Compare from")).toHaveValue("1");
    click("Return to reader");
    expect(within(screen.getByRole("region", { name: "Plan" })).getByText("keyboard").tagName).toBe(
      "STRONG",
    );
    click("Back to job");
    expect(screen.getByRole("region", { name: "Plan" })).toHaveTextContent("Check keyboard focus");
    expect(screen.getByRole("region", { name: "Specification" })).not.toHaveTextContent(
      "Check keyboard focus",
    );
    click("Close");
    inspect(1);
    click("Expand plan");
    click("Edit & review");
    expect(screen.getByLabelText("View revision")).toHaveValue("1");
    expect(screen.queryByText("I agree.")).toBeNull();
    click("Back to job");
    click("Close");
    inspect(0);
    click("Expand plan");
    click("Edit & review");
    expect(screen.getByLabelText("View revision")).toHaveValue("2");
    fireEvent.change(screen.getByLabelText("View revision"), { target: { value: "1" } });
    click("Open discussion on line 2");
    expect(within(screen.getByLabelText("Inline discussion")).getByText("I agree.")).toBeVisible();
  });
  it("keeps the Beacon Markdown viewers independent across job layouts", () => {
    render(
      <FabriekProvider>
        <TooltipProvider>
          <JobLauncher id="FB-1038" />
          <JobDetail />
        </TooltipProvider>
      </FabriekProvider>,
    );
    click("Inspect job");
    const viewer = (name: string) => screen.getByRole("region", { name });
    for (const name of ["Specification", "Plan"]) {
      expect(viewer(name)).toHaveAttribute("tabindex", "0");
      expect(viewer(name)).toHaveClass("overflow-auto");
    }
    expect(within(viewer("Specification")).getByText("30 minutes").tagName).toBe("STRONG");
    click("Specification source");
    expect(viewer("Specification")).toHaveTextContent("**30 minutes**");
    expect(within(viewer("Plan")).getAllByRole("checkbox")).toHaveLength(3);
    click("Expand to full screen");
    expect(viewer("Specification")).toHaveTextContent("**30 minutes**");
    click("Specification preview");
    click("Plan source");
    expect(viewer("Plan")).toHaveTextContent("1. **Server-side idle timer**");
    click("Restore sidebar");
    click("Plan preview");
    expect(within(viewer("Plan")).getByText("Silent refresh in client").tagName).toBe("STRONG");
  });
  it("renders Markdown in the Ledger specification and plan in both job layouts", () => {
    render(
      <FabriekProvider>
        <TooltipProvider>
          <JobLauncher id="FB-1047" />
          <JobDetail />
        </TooltipProvider>
      </FabriekProvider>,
    );
    click("Inspect job");
    function checkDocuments() {
      const spec = within(screen.getByRole("region", { name: "Specification" }));
      expect(spec.getByText("settings.toml").tagName).toBe("CODE");
      expect(spec.getByText("settings.ini").tagName).toBe("CODE");
      expect(spec.getByText("once").tagName).toBe("STRONG");
      const plan = within(screen.getByRole("region", { name: "Plan" }));
      expect(plan.getByRole("list").tagName).toBe("OL");
      expect(plan.getAllByRole("listitem")).toHaveLength(4);
      expect(plan.getByText("toml_edit").tagName).toBe("CODE");
    }
    checkDocuments();
    click("Expand to full screen");
    checkDocuments();
  });
  it("retains a decision draft across full-screen and sidebar layouts", () => {
    render(
      <FabriekProvider>
        <TooltipProvider>
          <JobLauncher />
          <JobDetail />
        </TooltipProvider>
      </FabriekProvider>,
    );
    click("Inspect job");
    click("Request changes");
    fireEvent.change(screen.getByLabelText("Change request note"), {
      target: { value: "Check keyboard shortcuts" },
    });
    click("Expand to full screen");
    expect(screen.getByRole("heading", { name: "Verification" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Progress" })).toBeVisible();
    click("Restore sidebar");
    expect(screen.getByLabelText("Change request note")).toHaveValue("Check keyboard shortcuts");
  });
});
