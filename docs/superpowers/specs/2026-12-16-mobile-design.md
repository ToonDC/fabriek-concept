# Fabriek in an embedded mobile view

**Design for review · 16 December 2026**

A user opening Fabriek inside another app needs to see what requires action, inspect the evidence, make a decision and return to the same place without browser controls. The phone layout should also make it easy to check on a project without working through a queue first.

This design covers all ten existing screens, the attention queue and the popups they open. It preserves the fictional, local prototype, its existing actions, its light and dark themes and its desktop layout. It adds no live integrations, host bridge, account system or new persistence. A decision in the concept stays a simulation.

## Approaches and decisions

The selected column records the walkthrough choices. The rest of the document describes how those choices fit together. Details marked **Proposed** are design recommendations for review.

| Area | Selected | Alternative and tradeoff |
| --- | --- | --- |
| Navigation | Bottom tabs | A header menu saves height but adds a tap to switch sections. |
| Projects | Project list first | An Up next card makes one action prominent but pushes projects down. |
| Factory floor | All eight stages in order | Hiding empty stages shortens the page but obscures the progression. |
| Jobs | Compact rows | Larger cards expose the agent and more context but fit fewer jobs. |
| Agents | Individual runs | Grouping by definition shows shared instructions but repeats headings for single runs. |
| Planning review | Inline comment previews | Markers keep text together but hide feedback until tapped. |
| Reviews & approvals | Separate tabs with counts | A single list shows all categories but makes later sections harder to reach. |
| Review IDE | One file at a time | A continuous diff supports one long read but makes file boundaries easier to miss. |
| Activity | Group by job | A chronological feed shows event order across jobs but repeats busy jobs. |
| Factory chat | Hide tabs while typing | Keeping the tabs makes switching easier but takes space from the conversation. |
| Settings | Section menu | One scrolling page saves a tap but places common settings beyond a long form. |
| Needs your attention | Group by project | Priority across all projects surfaces urgent items together but splits each project's work. |
| Popups | Full screen with × and fixed bottom actions | Placing actions after the content frees space but requires scrolling to reach them. |

## Moving through the app

```text
Projects                          Bell 10     ←  Jobs                    Bell 10
Find a project…         New project           Search jobs…                Filters
Atlas Editor                    ›  ⚙          FB-1047 · Ledger CLI     Permission
Waiting on you                                Migrate settings to TOML
2 running · 3 open PRs                        Implementation           1 min ago

Projects   Jobs   Reviews   Chat   More       Projects   Jobs   Reviews   Chat   More
```

- **Proposed viewport rule.** Use the width of the embedded web view. Below 900 CSS pixels, use the mobile shell, full-screen panels and one-column workspaces. This matches the width where the existing attention rail drops below the content. Keep larger layouts unchanged. Resizing must retain the current work, selection and drafts.
- The sticky header contains Back, the screen title and the attention bell. Projects is the root with the Fabriek mark in place of Back. Both `/` and `/projects` represent this root. Put search and filters on the screens that use them. Move theme and prototype controls into Settings.
- The bottom bar contains **Projects, Jobs, Reviews, Chat, More**. The project floor belongs to Projects. More opens a full-screen menu for Agents, Planning review, Review IDE, Activity and Settings. Selecting a destination replaces the menu. Closing it returns to the previous screen. Hide the desktop sidebar, attention rail and floating chat launcher on mobile.
- **Proposed navigation rule.** Keep an in-app record of visited screens and open panels. Back restores the previous screen, including the originating panel when appropriate. × closes just the top panel. Neither requires browser history or leaves the embed. Remember each tab's current screen, filters and scroll position during the session. Selecting Projects returns to the portfolio. Reselecting Jobs, Reviews or Chat returns to its root. More always opens the menu. Filters, sorting and local tabs do not create Back steps.
- Direct entry opens the requested view. Without an in-app predecessor, return a child to its parent, then to Projects. Examples include an agent definition returning to Agents and a project floor returning to Projects. A missing project offers Back and View projects. Errors and empty states must always have a working exit.
- **Proposed filter rule.** A bottom tab restores its own last project and filters, initially All projects. An explicit link from a project opens a temporary view scoped to its target. For example, tapping Jobs from the Atlas floor restores a previously selected Ledger filter. Tapping the Atlas testing station’s jobs link opens Atlas testing jobs with unrelated filters cleared. Back restores the floor, and the saved Jobs view still shows Ledger. Apply this distinction to Activity and linked PRs too. Show the effective scope on each filtered list. Opening an item in the global queue must never silently select a different item because of a filter.

## Needs your attention

```text
Needs your attention                         ×
10 actionable                    All sources ▾
[ Actionable 10 ]  [ Waiting 7 ]  [ Snoozed 0 ]

Ledger CLI                                   3
Fabriek · Migrate settings to TOML            ›
Review tool permission · Unblocks 3 tasks
Snooze
```

The bell opens this full-screen overlay from every main screen, including reading and editing workspaces when no modal is open. It replaces the duplicate mobile queues in the portfolio and below the page.

**Proposed count rule.** Use the same queue that powers Your next moves. Count unsnoozed, undismissed **Do next** and **Ready to merge** items across all projects, once per item ID. The initial example has 8 next actions and 2 ready PRs, giving a badge of 10. The other 7 items are waiting. Never add review-tab counts to the bell. Show a quiet zero when clear and a loading state while the count is unknown.

- Default to Actionable. Keep Waiting and Snoozed one tap away. Show project headings with counts, a ready-to-merge label where applicable, the source, title, reason and impact. Preserve the existing queue order within each project. Order projects by their highest-ranked item. Hide empty groups.
- Filter by All sources, Fabriek, herdr or GitHub. Section and group counts follow the filter. The bell and the explicitly labeled all-project total stay global. Distinguish an empty filter result from an empty queue.
- Tap an item to open its job, worker prompt or PR. Return to the same section, filter and place. If an item has moved, anchor to the next available item or the group heading. Opening or reading an item does not clear it.
- Support one-hour, tomorrow at 9 AM and until-status-changes snoozes, with Undo and Bring back now. Keep Dismiss for worker and PR items only. Reflect queue changes immediately, including wake, status changes, permission grants, decisions and project deletion. A waiting item never increases the badge just because it was restored.

## Screen-by-screen design

### 1. Projects

Lead with totals, New project, project search and compact cards. Each card shows name, status, workload and a short PR summary. Tapping the card opens its factory floor. Give project settings a separate target and retain access to edit and delete. Keep completed work expandable below the list. Retain the existing Since you last checked summary and Mark as checked in a collapsed section below the projects. Acknowledging updates leaves pending actions intact.

### 2. Factory floor

Show the project, settings, line status, pause or resume, capacity, running and blocked counts, today's integrations and a shortcut to pending decisions. Explain held work near the line status. Stack the stages in production order.

```text
01 Specification     02 Planning        03 Implementation   04 Testing
05 Parallel reviews  06 Validation      07 Human decision   08 Integration
```

Render these as eight stacked rows. Empty stations use one compact row. Expand a station for assignments, models and a route to its filtered jobs. Show job status, timing and a large detail target. Keep the code, security and UI/UX review filters within stage five. Count a job in multiple reviews once. Respect a station deep link, keep access to Floor agents and open Activity scoped to this project.

### 3. Jobs

Replace the narrow table with tappable rows showing ID, project, title, station, current status or attention reason and last update. Keep agent and lifecycle in details. Search covers titles, IDs, agents and projects. The full-screen Filters view includes project, lifecycle, station and sort by update or ID in either direction. Show result counts and removable filters. Apply commits the selection, Reset clears the form and × cancels pending filter edits.

### 4. Agents

Keep Runs and Definitions separate. List individual runs with health, last report, work, project and job link. Each run links to its shared definition. Preserve search and project/status filters. The definition screen exposes goal, skills, preferred model, related runs and the task, personality, rules and memory files. Keep history, diff, editing, discussions, AI suggestions and preview reachable. New agent opens a full-screen form.

### 5. Planning review

Keep Specification and Plan, revision selection, Read, Source and Diff accessible above the document. Show a short preview beneath each commented passage in reading and source views. Keep previews attached to the correct file, revision and line range. Tap to open a full-screen discussion with the excerpt, reply and resolution controls. Keep the thread index with open and resolved filters. View lines returns to the selected passage. Tap a line number, then another to extend the range. Preserve commenting, asking AI, revision editing, preview and comparison. Closing an editor or discussion restores the reading position.

### 6. Reviews & approvals

Provide Decisions, Permissions and PRs with counts for the selected project scope. The sample starts at 2, 1 and 8 across all projects. Include renewals in Decisions, with a clear evidence warning. Only a job eligible for a decision can offer Approve integration. Keep Planning review and recent verdicts under Decisions without adding them to the count. Permissions shows the worker, exact requested action and scope of Allow once. PRs lists non-drafts with CI, reviewers, readiness and comments. Keep the existing rules for snoozed work and label snoozed PRs.

### 7. Review IDE

Show one file at a time with a unified diff by default. Keep the current path, position, change counts and previous/next controls visible. Disable navigation at the ends. Open Commits & files full screen to choose a comparison against main or jump to a file. Show when no commits are selected. Keep PR search, selection, optional split comparison, before/after line selection and open/resolved discussions accessible. A comment jump restores its file, comparison and line. Back from Open in IDE returns to the same PR, including the draft. Reopening its review must not create a navigation loop.

### 8. Activity

Group by job and sort groups by their newest event. Show project, ID, title, latest actor, time and event. Expand earlier events newest first. Keep events without job links visible as standalone entries. Make linked events tappable. Restore scope, expanded groups and scroll position after closing a job. **Proposed data rule.** Use the existing activity stream. The walkthrough adds older sample job history to illustrate grouping. Avoid duplicating those entries in the product.

### 9. Factory chat

Use the Chat tab for the full conversation. Keep the editable composer above the keyboard and scroll messages independently. Hide bottom tabs while typing and restore them when the keyboard closes. Preserve drafts and messages through navigation. Keep suggestions, links to projects and decisions, and New conversation. Confirm before clearing an existing conversation or draft. Keep the simulation notice visible.

### 10. Settings

Show a short menu with current values for Appearance, Default factory line, Preview states and About. Each section has Back. Support light, dark and system themes. Show the eight default stages, preferred models and editable parallel reviewers, with at least one reviewer and a human decision step. Keep defaults separate from project overrides. Default changes apply immediately to future runs. Project settings retains explicit Save and Cancel. All five preview states remain reachable.

## Full-screen panels and editing

```text
Job details                                  ×
Atlas Editor · FB-1031
Improve keyboard navigation
[ Overview ]  [ Verification ]  [ Progress ]
           Independently scrolling evidence
[ Request changes ]    [ Approve integration ]
```

Use Project settings as the model. Pin the title and a labeled × at the top. Scroll the content between the header and a fixed action bar. Hide bottom tabs. Only show the bar when actions are available. Keep short selectors native or inline. Use full-screen panels for dialogs, sheets, forms, confirmations and interactive popups including snooze and timing. Move essential hover-only information into tappable controls or inline text.

- Job details open directly in the expanded mobile layout. Keep the available Overview, Verification and Progress sections. Preserve dependencies, evidence, documents and history. Show decision controls only when eligible. Keep permission grants, integration approvals and PR verdicts distinct.
- Project creation, editing, deletion, settings, agent creation, worker prompts, PR reviews, discussions, revision editors and AI panels share the frame. Use specific action labels. Keep validation errors visible. A destructive action requires its explicit confirmation.
- ×, Cancel, Escape and any supported host Back dismiss one layer. Closing a dirty editor opens Keep editing or Discard. × on that confirmation keeps the draft. Only explicit discard or successful submission clears it. Preserve existing per-document and per-PR draft recovery. Opening a linked screen temporarily must retain the draft.
- Trap focus in the topmost dialog, block background scrolling and restore focus to the opener or nearest surviving item. Give icon controls accessible names. Use text alongside status colors. **Proposed sizing.** Aim for 44 CSS pixel touch targets, allow labels to wrap, honor safe-area insets, accommodate the visible keyboard and keep the last content reachable at enlarged text sizes.

## Verification and implementation boundaries

**Proposed host assumption.** Target a responsive web view without host-specific APIs. Measure the viewport available to Fabriek, account for any safe-area and keyboard insets the host exposes, and avoid applying the same inset twice. Use in-app buttons even when the host offers no navigation events. No specific native shell or iframe harness is present in this repository.

Use the existing routes, React components and simulated store. Keep one source for the queue, approval eligibility and draft state. The builder chooses the component boundaries, navigation storage mechanism and exact spacing. Avoid introducing a separate mobile copy of the domain logic.

Verify the web implementation with the following scenarios. Record verification in a host app separately when a target is available.

- At 320, 390, 430 and 768 CSS pixels, navigate every screen without browser controls or page-wide horizontal scrolling. Check a short landscape viewport, text zoom, light and dark themes, reduced motion and keyboard-only use. Verify the transition at 900 pixels and wider desktop layouts.
- Open Projects → Atlas Editor → a job → a document. Close each layer and return to the original search and scroll position. Repeat from a direct link. Verify the Ledger and Atlas filter example above.
- Open the bell from an unrelated project. Snooze one next action, verify 10 becomes 9, then restore it. Snooze a waiting item and verify the count stays unchanged. Test source filters, an empty section and zero actionable items.
- Open a PR from the queue, type a note, inspect another file in the IDE, return and check the note. Test Keep editing and Discard independently. Confirm the same behavior for a change request and a revision.
- Verify reviews with expired evidence, a one-time tool request, a paused line and parallel reviewers. Check that the labels and available actions reflect the correct state.
- Test live, loading, empty, stale and disconnected previews. Preserve warning banners, disabled actions and recovery controls. Keep Settings reachable even when work is unavailable.
- Check keyboard opening, dismissal and focus restoration in the actual embedded view. A simulated keyboard can only illustrate the layout.
