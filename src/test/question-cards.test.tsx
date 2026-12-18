import { it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { withReplies } from "@/lib/fabriek/run-activity";
import { TraceCard } from "../components/fabriek/TraceCard";
vi.mock("use-stick-to-bottom", () => ({
  useStickToBottomContext: () => ({ stopScroll: vi.fn() }),
}));
it("reflects replies across turns, renders notes, preserves commas and never submits", () => {
  const entries = withReplies([
    {
      kind: "questions",
      questions: [
        { title: "Scope?", options: ["Source, tests", "All files"] },
        { title: "Checks?", options: ["Unit", "Browser"], multiple: true },
        { title: "Other?", options: [] },
      ],
    },
    {
      kind: "answers",
      answers: [
        { question: "Scope?", answer: "Source, tests" },
        {
          question: "Checks?",
          answer: "Unit\nLint",
          values: ["Unit", "Lint"],
          note: "<b>cold</b>",
        },
        { question: "Other?", answer: "Before merge" },
      ],
    },
  ]);
  const card = entries[0]!;
  if (card.kind !== "questions") throw Error();
  render(<TraceCard {...card} />);
  expect(screen.getByRole("radio", { name: "Source, tests" })).toBeChecked();
  expect(screen.queryByRole("radio", { name: "All files" })).toBeNull();
  fireEvent.click(screen.getAllByText("2 options")[0]!);
  expect(screen.getByRole("radio", { name: "All files" })).not.toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Unit" })).toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Lint" })).toBeChecked();
  expect(screen.getByText("<b>cold</b>")).toBeVisible();
  expect(screen.getByText("Before merge")).toBeVisible();
  const selected = screen.getByRole("radio", { name: "All files" });
  expect(selected).toBeEnabled();
  fireEvent.click(selected);
  expect(selected).toBeChecked();
  expect(screen.getByRole("radio", { name: "Source, tests" })).not.toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Add a note" }));
  fireEvent.change(screen.getByLabelText("Your note"), {
    target: { value: "local only" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Show all options for Checks?" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Browser" }));
  expect(screen.getByRole("checkbox", { name: "Unit" })).toBeChecked();
  fireEvent.click(screen.getAllByRole("button", { name: "Add my own option" }).at(-1)!);
  fireEvent.change(screen.getByLabelText("Your option"), {
    target: { value: "Accessibility" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Preview answers" }));
  expect(screen.getByText("Accessibility")).toBeVisible();
  expect(screen.getByText("local only")).toBeVisible();
  expect(screen.getByText("Preview only · Nothing sent")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Reset preview" }));
  expect(screen.getByRole("radio", { name: "Source, tests" })).toBeChecked();
  expect(screen.queryByText("local only")).toBeNull();
  expect(screen.queryByText("Accessibility")).toBeNull();
});
it("does not imply a default choice and supports collapsing", () => {
  render(<TraceCard kind="questions" questions={[{ title: "Choose", options: ["a", "b"] }]} />);
  expect(screen.getByRole("radio", { name: "a" })).not.toBeChecked();
  fireEvent.click(screen.getByText("2 options"));
  expect(screen.queryByRole("radio")).toBeNull();
});
