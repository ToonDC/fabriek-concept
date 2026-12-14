import { webcrypto } from "node:crypto";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useReviewDraft } from "@/lib/fabriek/use-review-draft";

afterEach(() => {
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

it("recovers encrypted drafts only at the matching location and forgets discarded text", async () => {
  vi.stubGlobal("crypto", webcrypto);
  const scope = ["job-private", "private-spec.md", 3, 11, 15];
  const draft = "Confidential review 📝";
  const first = renderHook(() => useReviewDraft([...scope, "comment"]));
  act(() => first.result.current.change(draft));
  first.unmount();
  const next = renderHook(() => ({
    comment: useReviewDraft([...scope, "comment"]),
    question: useReviewDraft([...scope, "question"]),
    another: useReviewDraft(["another-job", ...scope.slice(1), "comment"]),
  }));
  await waitFor(() => expect(next.result.current.comment.value).toBe(draft));
  expect(next.result.current.question.value).toBe("");
  expect(next.result.current.another.value).toBe("");
  for (const field of ["job-private", "private-spec.md", "comment", draft]) {
    expect(JSON.stringify(sessionStorage)).not.toContain(field);
  }
  act(() => {
    next.result.current.comment.change("Updated");
    next.result.current.comment.clear();
  });
  next.unmount();
  await waitFor(() =>
    expect(Object.keys(sessionStorage).filter((key) => !key.endsWith(":key"))).toEqual([]),
  );
});
