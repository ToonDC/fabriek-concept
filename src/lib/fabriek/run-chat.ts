import type { FileUIPart } from "ai";
import { useCallback, useEffect, useState } from "react";
import type { Job } from "./data";
import { stories, type ChatRun, type Story } from "./run-stories";
import type { ChatOptions } from "./chat-models";

// Fictional transcripts for the concept. Provider identity belongs to this
// attempt, independent of changes to the agent definition's preferred model.
type Sample = {
  provider: "Claude Code" | "Codex";
  message: string;
  command?: string;
  output?: string[];
  next?: string;
};

const samples: Record<string, Sample> = {
  "forge-2": {
    provider: "Codex",
    message:
      "I found the file walker. I’ll reuse its ignore rules and run the indexer in a worker to keep the interface responsive.",
    command: "npm test -- search",
    output: [
      "✓ Skips ignored files",
      "✓ Matches partial filenames",
      "Indexing 10,000 files…",
      "✓ Search stays responsive",
      "3 tests passed",
    ],
    next: "I’m checking how the index handles files that change during a search.",
  },
  "forge-4": {
    provider: "Claude Code",
    message:
      "The current serializer strips comments. I’d like to use toml_edit to preserve them during the migration.",
  },
  scribe: {
    provider: "Claude Code",
    message:
      "I’m drafting the key rotation plan. The dry run should report how many sessions would be affected.",
    command: "Update plan.md",
    output: ["✓ Inventory active keys", "✓ Define the dry run", "Drafting rollback steps…"],
    next: "I’ll include a rollback check before the old key is revoked.",
  },
  tessel: {
    provider: "Codex",
    message: "I’m comparing the current benchmark results with the baseline.",
    command: "cargo bench",
    output: ["12 / 22   Parse settings", "13 / 22   Load workspace", "14 / 22   Restore session"],
    next: "I’ll check the remaining timings for regressions.",
  },
  splice: {
    provider: "Codex",
    message: "I’m rebasing the candidate branch onto main before the integration checks.",
    command: "git rebase main",
    output: ["Applying commit 1 of 7", "Applying commit 2 of 7", "Applying commit 3 of 7"],
    next: "I’ll check for conflicts before continuing the rebase.",
  },
  probe: {
    provider: "Codex",
    message:
      "The rerun finished with three failures. I’ll keep the failing checks visible for review.",
    command: "Test rerun",
    output: ["3 failures", "Exit code 1"],
  },
  sentinel: {
    provider: "Claude Code",
    message: "I requested changes to the session expiry handling.",
  },
};

export function sampleFor(run: ChatRun, job: Job): Sample {
  if (run.discussion)
    return {
      provider: "Claude Code",
      message: stories[job.id]?.answer ?? job.title,
    };
  const sample = samples[run.id] ?? {
    provider: "Claude Code",
    message: run.lastActivity,
  };
  if (!job.toolDecision || job.agent !== run.id) return sample;
  if (job.toolDecision === "denied")
    return {
      ...sample,
      next: "I’ll look for a migration path using the existing dependencies.",
    };
  return {
    ...sample,
    command: "cargo add toml_edit",
    output: ["Updating registry index…", "Checking compatible versions…", "Updated Cargo.toml"],
    next: "I’ll check that existing comments survive the migration.",
  };
}

export const runKey = (run: ChatRun) => run.job + "/" + run.id;

function reply(story: Story, text: string, effort: string) {
  const tests = story.checks?.map(([name, result]) => name + " — " + result).join("\n");
  let answer = story.answer;
  const source = story.files[0]!.join(" — ");
  if (/plan|step|progress|status|next/i.test(text))
    answer = story.plan.map((step, i) => (i < story.done ? "✓ " : "○ ") + step).join("\n");
  else if (/file|source|evidence|reference/i.test(text))
    answer = story.files.map(([file, summary]) => file + " — " + summary).join("\n");
  else if (/test|check|verify|fail/i.test(text) && tests) answer = tests;
  else if (/trace|timeout/i.test(text) && story.trace) answer = story.trace.join("\n");
  else if (/review|risk/i.test(text) && story.review) answer = story.review.join(" · ");
  else if (/summary|summarize|overview/i.test(text)) answer = story.brief;
  if (effort === "High") return answer + "\n\n" + (answer.includes(source) ? story.brief : source);
  return effort === "Low" ? answer.split(/(?<=\.) |\n/)[0]! : answer;
}

type Turn = {
  files: FileUIPart[];
  message: string;
  answer: string;
  step: number;
  options: ChatOptions;
};
type Session = {
  draft: string;
  turns: Turn[];
  lines: number;
  total: number;
  options?: ChatOptions;
};
const empty: Session = { draft: "", turns: [], lines: 0, total: 0 };
const done = 8;
export function isResponding(session: Session) {
  return (session.turns.at(-1)?.step ?? done) < done;
}
export function displayedAnswer(turn: Turn) {
  return turn.answer.slice(
    0,
    Math.ceil((turn.answer.length * Math.max(0, turn.step - 3)) / (done - 3)),
  );
}

// The root JobDetail stays mounted when the sheet closes. Keep the stream
// there so navigation never redirects a late reply to the next visible job.
export function useRunChats(live: boolean) {
  const [sessions, setSessions] = useState<Record<string, Session>>({});
  const streaming = Object.values(sessions).some((s) => s.lines < s.total || isResponding(s));
  useEffect(() => {
    if (!live || !streaming) return;
    const timer = window.setInterval(() => {
      setSessions((previous) => {
        const next = { ...previous };
        for (const [id, s] of Object.entries(previous)) {
          if (s.lines < s.total) next[id] = { ...s, lines: s.lines + 1 };
          if (isResponding(s)) {
            const turn = s.turns.at(-1)!;
            next[id] = {
              ...next[id]!,
              turns: [...s.turns.slice(0, -1), { ...turn, step: turn.step + 1 }],
            };
          }
        }
        return next;
      });
    }, 350);
    return () => window.clearInterval(timer);
  }, [streaming, live]);

  function update(id: string, change: (s: Session) => Session) {
    setSessions((prev) => ({ ...prev, [id]: change(prev[id] ?? empty) }));
  }
  const follow = useCallback((id: string, total: number) => {
    update(id, (s) => ({
      ...s,
      total,
      lines: s.total === total ? s.lines : Math.min(1, total),
    }));
  }, []);
  function send(
    id: string,
    story: Story,
    value: string,
    options: ChatOptions,
    files: FileUIPart[] = [],
  ) {
    const message = value;
    if (!live || (!message.trim() && !files.length)) return;
    update(id, (s) =>
      isResponding(s)
        ? s
        : {
            ...s,
            draft: s.draft === value ? "" : s.draft,
            turns: [
              ...s.turns,
              {
                files,
                message,
                answer:
                  files.length && !message.trim()
                    ? "Attachment preview only. Files stay on this device."
                    : reply(story, message, options.effort),
                options,
                step: 0,
              },
            ],
          },
    );
  }
  return {
    get: (id: string) => sessions[id] ?? empty,
    follow,
    send,
    configure: (id: string, options: ChatOptions) => update(id, (s) => ({ ...s, options })),
    edit: (id: string, draft: string) => update(id, (s) => ({ ...s, draft })),
  };
}
export type RunChats = ReturnType<typeof useRunChats>;
