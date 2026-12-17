# Dashboard Fab implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal** Place one status-aware Fab across each dashboard header edge.

**Architecture** A shared React component uses the existing store and a pure status selector. The header reserves a corner for the image and a short strip below the border. Serve only the relevant compact WebP and use stills for reduced motion.

**Tech stack** React, TypeScript, CSS, WebP, Vitest and Chromium.

**Spec** [Approved dashboard placement](../specs/2026-12-16-dashboard-fab.md)

## Global constraints

Both dashboard layouts. No obstruction of actions. No changes to the status or approval rules. Keep the original playground independent.

## Review focus

- Cross-project leakage from the global filter.
- Paused or stale snapshots that appear live.
- Queued work incorrectly showing as completed.
- The robot overlapping buttons or the first station at narrow widths.
- Oversized assets and motion when reduced motion is enabled.

### Task 1 — Status and artwork

- [x] Test scoping, priority and reduced motion in `src/test/dashboard-fab.test.tsx`. Run `npm test -- dashboard-fab` and confirm failure first.
- [x] Produce compact motion and static equivalents under `public/fab` from the approved rig. Implement `src/lib/fabriek/fab-status.ts` and `src/components/fabriek/DashboardFab.tsx`. Use the live jobs, line holds and simulation state. Include a way to pause the animation.
- [x] Verify every state and asset, rerun focused tests, commit by path.

### Task 2 — Place and verify

- [x] Test the shared component on Projects and Factory floor. Observe the missing placements first.
- [x] Update `ProjectPortfolio.tsx`, `FactoryFloor.tsx` and `src/styles.css`. Reserve room beside New project and Floor agents. Extend the pedestal over the lower border without intercepting other controls.
- [x] Verify overlap and click targets at phone and desktop sizes on port 8080, including reduced motion. Capture screenshots. Run the full tests, typecheck, build and lint, then commit by path and review.
