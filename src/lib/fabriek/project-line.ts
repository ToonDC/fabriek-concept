import type { Job, Project } from "./data";
import type { PullRequest } from "./project-prs";

export interface LineSettings {
  paused: boolean;
  maxAgents: number;
  maxOpenPRs: number;
  maxChangedLines: number;
  includeDrafts: boolean;
  holdOnFailure: boolean;
}

export const defaultLineSettings: LineSettings = {
  paused: false,
  maxAgents: 4,
  maxOpenPRs: 5,
  maxChangedLines: 400,
  includeDrafts: true,
  holdOnFailure: false,
};

export function validLimit(value: number) {
  return Number.isSafeInteger(value) && value > 0;
}

export function validSettings(settings: LineSettings) {
  return [settings.maxAgents, settings.maxOpenPRs, settings.maxChangedLines].every(validLimit);
}

export function changedLines(pr: PullRequest) {
  return pr.files.reduce((sum, file) => sum + file.added + file.removed, 0);
}

export function projectLine(
  project: Project,
  jobs: Job[],
  prs: PullRequest[],
  settings = project.lineSettings ?? defaultLineSettings,
) {
  const active = jobs.filter(
    (j) => j.project === project.id && j.work === "running" && j.lifecycle === "active",
  );
  const agents = new Set(active.map((j) => j.agent)).size;
  const queued = jobs.filter((j) => j.project === project.id && j.lifecycle === "queued").length;
  const open = prs.filter(
    (pr) => pr.project === project.id && (settings.includeDrafts || pr.state !== "Draft"),
  );
  const largest = open.reduce((max, pr) => Math.max(max, changedLines(pr)), 0);
  const oversized = open.filter((pr) => changedLines(pr) > settings.maxChangedLines);
  const failed = open.filter((pr) => pr.ci === "Failed");
  const reasons: string[] = [];
  if (agents >= settings.maxAgents)
    reasons.push("Agent limit reached (" + agents + "/" + settings.maxAgents + ")");
  if (open.length >= settings.maxOpenPRs)
    reasons.push("Open PR limit reached (" + open.length + "/" + settings.maxOpenPRs + ")");
  if (oversized.length)
    reasons.push(
      "Over " +
        settings.maxChangedLines +
        (settings.maxChangedLines === 1 ? " changed line in " : " changed lines in ") +
        oversized.map((pr) => pr.ref).join(", "),
    );
  if (settings.holdOnFailure && failed.length)
    reasons.push("CI failed on " + failed.map((pr) => pr.ref).join(", "));
  const held = settings.paused || reasons.length > 0;
  const label = settings.paused ? "Line paused" : held ? "Line blocked" : "Line open";
  return { agents, queued, open: open.length, largest, held, label, reasons, settings };
}
export type ProjectLine = ReturnType<typeof projectLine>;

// Only the derived view is gated. Removing a limit restores the original review snapshot.
export function applySizeLimit(pr: PullRequest, settings = defaultLineSettings): PullRequest {
  if (pr.state === "Draft" || changedLines(pr) <= settings.maxChangedLines) return pr;
  return { ...pr, state: "Over size limit", sizeLimit: settings.maxChangedLines };
}
