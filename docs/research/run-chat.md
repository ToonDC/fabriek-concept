# Follow and message a Fabriek run

[Try the offline run chat study](./run-chat.html) · [Open the shadcn AI Elements guide](https://ui.shadcn.com/docs/ai-elements)

**Recommendation** — Put **Run chat** immediately to the left of **Expand**. It follows the selected worker and lets the user send guidance to that same worker. Keep the existing Factory chat and definition assistant separate. Start with runs launched by Fabriek. Offer history or a link back to the original tool for external runs until their owner provides a verified live connection.

**Scope** — This is a design study and documentation review. The [current prototype](../../README.md) simulates all worker activity. The standalone HTML uses sample conversations, local interactions and timed delivery receipts. It neither contacts providers nor executes commands. The provider assignments in the study are illustrative.

## How to try it

1. Open the HTML. **Forge-2 · Codex** shows a command and its output. Type a draft, expand the panel and send it. Scroll up while new activity arrives, then jump back to the latest message.
2. Select **Forge-4 · Claude Code**. Approve once or deny the sample dependency change. Send a message to see the queued state. Switch back to Forge-2 to verify the two conversations stay separate.
3. At phone width, toggle the speech bubble beside **Close**. The job and chat share one full-screen panel. Closing and reopening a job retains the demo conversation until the page reloads.

## Where it fits in Fabriek

The [Agent runs list](../../src/components/fabriek/agents/Agents.tsx) calls `openJob(run.job)`. [JobPanel](../../src/components/fabriek/JobDetail.tsx) owns both the sidebar and the expanded sheet. That is the run dialog assumed here. The standalone [worker prompt](../../src/components/fabriek/WorkerPrompt.tsx) is a different surface for external notices.

| Surface | Proposed behavior |
| --- | --- |
| Sidebar | Place **Run chat**, **Expand**, **Close** in that order. Reserve room so a long title wraps clear of the buttons. The chat icon replaces the body with the conversation. Press again to return to the same job position. |
| Expanded | Keep **Run chat** left of **Restore**. Show job context and a resizable conversation side by side where space allows. Preserve draft, selected run, transcript position and connection across size changes. |
| Mobile | Place the same control immediately left of **Close**. Use one view at a time, a 44 px touch target, and a composer above the keyboard. In-app Back returns from chat to job. Keep existing decision buttons out of the composer area. |
| Several runs | Pass an explicit run identifier from the row into the sheet. When opening from Jobs, let the user choose a worker and attempt. Never silently send to another reviewer or retry. |
| No live run | Show saved output with a reason if available. Otherwise disable chat with “No run yet”. When disconnected, keep the draft, show last update time and reconnect before enabling Send. |

**Why the identifier matters** — [The sample data](../../src/lib/fabriek/data.ts) assigns both Lens and Pixel to FB-1036, while Forge-2 and Forge-4 share the Forge definition but work on different jobs. A job ID, model choice or definition ID cannot safely address a conversation. Bind each attempt to its own `runId`, project, job, worker, provider, session or thread ID and active turn. Derive writable permissions on the server.

## Which AI Elements to use

[shadcn describes AI Elements as copyable UI patterns](https://ui.shadcn.com/docs/ai-elements). Fabriek already has adapted [Conversation](../../src/components/ai-elements/conversation.tsx), [Message](../../src/components/ai-elements/message.tsx) and [PromptInput](../../src/components/ai-elements/prompt-input.tsx) components. Keep them for the first iteration. The existing [Factory chat](../../src/components/fabriek/FactoryChat.tsx) stores local strings and one draft, so reuse its components with a separate run-scoped data source. The offline mockup illustrates behavior using plain HTML.

| User need | UI recommendation |
| --- | --- |
| Follow output | Use [Chat and Message Scroller](https://ui.shadcn.com/docs/ai-elements/base/chat) behavior. Follow at the live edge only. Preserve the reader’s position when they scroll up. Show a jump button and an unread indicator when hidden. |
| Understand what happened | Interleave user and agent messages with collapsed [Tool](https://ui.shadcn.com/docs/ai-elements/base/tool) rows. Show command, elapsed time, exit status and bounded [Terminal](https://ui.shadcn.com/docs/ai-elements/base/terminal) output on demand. Surface failures. Display public assistant output and observable actions only. |
| Guide the run | Use [Prompt Input](https://ui.shadcn.com/docs/ai-elements/base/prompt-input) with the recipient and delivery hint always visible. Enter sends, Shift+Enter adds a line. Preserve text on failure. |
| Respond to a permission request | Show the precise action, workspace and choices in a [Confirmation](https://ui.shadcn.com/docs/ai-elements/base/confirmation) card. Resolve the same request from the attention overlay or chat. Answering once disables the other surface. Never infer approval from a chat message. |

## What Claude Code and Codex support

Both can accept additional instructions while working. I recommend a **Send** button that delivers a message to the selected run at the next available opportunity. Keep **Stop** separate. Show **Queued** while waiting for delivery. An accepted message does not prove that the agent acted on it.

| Action | Claude Code with the TypeScript Agent SDK | Codex with App Server |
| --- | --- | --- |
| Start and follow | Keep one `query()` open with an async generator of user messages. Store the returned session ID with the run. [Streaming input](https://code.claude.com/docs/en/agent-sdk/streaming-vs-single-mode) | Run `codex app-server` on the worker over stdio. Send `initialize`, then `initialized`. Save the `thread.id` from `thread/start` and the active turn ID from `turn/start`. [Protocol and lifecycle](https://developers.openai.com/codex/app-server/) |
| Show text and tools | Enable `includePartialMessages`. Reconcile `stream_event` deltas with completed assistant blocks so text appears once. Render tool calls, progress and results. A `tool_progress` heartbeat alone provides no terminal text. [Streaming output](https://code.claude.com/docs/en/agent-sdk/streaming-output) · [Tool progress](https://code.claude.com/docs/en/agent-sdk/typescript#sdktoolprogressmessage) | Render `item/agentMessage/delta` and `item/commandExecution/outputDelta` separately. Group by item ID, reconcile on `item/completed` and track `turn/completed`. Show edits from file-change items or `turn/diff/updated`. [App Server events](https://developers.openai.com/codex/app-server/) |
| Send while working | Default `priority: "next"` delivers after current tool calls finish, or starts the next turn if this one ends first. `"later"` waits until the turn ends. Avoid defaulting to `"now"`, which can interrupt work depending on version and message origin. [Message priority](https://code.claude.com/docs/en/agent-sdk/typescript#sdkusermessage) | Send `turn/steer` with `threadId`, `expectedTurnId` and text input. It adds input to the current turn. If that turn ended or changed, preserve the draft and offer to send it again for the current state. [Steer an active turn](https://developers.openai.com/codex/app-server/#steer-an-active-turn) |
| Follow up or stop | Feed another user message to the same generator. Reserve `interrupt()` for an explicit stop. Pending messages can still arrive afterward. [Interrupt behavior](https://code.claude.com/docs/en/agent-sdk/streaming-vs-single-mode) | When idle, start another turn on the same thread. For Stop, request `turn/interrupt` and wait for the terminal status. [Turn lifecycle](https://developers.openai.com/codex/app-server/) |
| Resolve a request | Render permission requests and `AskUserQuestion` separately. Return the decision through the pending `canUseTool` callback. [Approvals and input](https://code.claude.com/docs/en/agent-sdk/user-input) | Respond to the specific command, file-change or permission approval request by JSON-RPC ID. Clear it on `serverRequest/resolved`. [Approvals](https://developers.openai.com/codex/app-server/#approvals) |

### Returning to a run

**When Fabriek owns the running worker**, reopen the existing stream through that worker. The UI can detach without stopping the agent. Keep one writer per run and replay missed events from Fabriek’s own log. Opening the panel must never send a prompt or launch another agent.

**After a worker exits**, Claude’s `getSessionMessages()` reads saved history. Use explicit `resume` with the original session ID and accessible transcript when continuing. For Codex, `thread/read` reads metadata without subscribing. Use `thread/turns/list` and `thread/items/list` for history and `thread/resume` to continue a stored thread. Verify supported methods against the installed versions. [Claude sessions](https://code.claude.com/docs/en/agent-sdk/sessions) · [Codex threads](https://developers.openai.com/codex/app-server/)

**For a run started elsewhere**, show history only until a live connection to the owning process is confirmed. Claude Code documents `claude agents --json`, `claude logs` and terminal-based `claude attach` for background sessions. A session ID alone does not establish a writable SDK connection. Codex’s TypeScript SDK offers `runStreamed()` and `resumeThread()`. OpenAI recommends App Server for custom interactive clients. [Claude CLI](https://code.claude.com/docs/en/cli-reference) · [Codex TypeScript SDK](https://github.com/openai/codex/blob/main/sdk/typescript/README.md) · [OpenAI integration guidance](https://developers.openai.com/codex/sdk/)

## How the live connection would work

```text
JobPanel → RunChat → authenticated Fabriek API → worker that owns this run
                       ↑                           ├─ Claude Agent SDK
                       └─ ordered, redacted events └─ Codex App Server
```

Keep the provider process and session credentials on the machine that runs the job. The [existing server entry](../../src/server.ts) forwards web requests. Put the long-lived agent process in a worker with workspace isolation, independent of the web request and the browser. See [Anthropic’s hosting guide](https://code.claude.com/docs/en/agent-sdk/hosting), [deployment safeguards](https://code.claude.com/docs/en/agent-sdk/secure-deployment) and [OpenAI’s App Server protocol](https://developers.openai.com/codex/app-server/).

**Proposed interface** — These are Fabriek endpoints to build. They keep the UI independent of the two provider protocols.

| Request | Responsibility |
| --- | --- |
| `GET /runs/:id` | Return authorized history, current turn, a sequence cursor, pending requests and capabilities such as follow, send, steer and approve. |
| `GET /runs/:id/events?after=N` | Replay events after the snapshot and follow live updates with [server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events). Use the event sequence as the SSE ID. On reconnect, deduplicate repeats, fill gaps or fetch a fresh snapshot if history expired. |
| `POST /runs/:id/messages` | Send text, a unique client message ID and the expected attempt and turn. Deduplicate retries. On a stale target, refresh and ask before resending. Show **Queued** or **Accepted** only when supported by a worker receipt. Preserve ambiguous deliveries for reconciliation. |
| `POST /runs/:id/requests/:requestId` | Validate the actor, run, pending request and permitted response. Reject duplicate or expired answers. Store an audit event. |

Use an ordered event envelope with `runId`, `seq`, `turnId`, `itemId`, `kind`, timestamp and a typed payload. Persist the final text or tool result against the same item as its streamed deltas. Treat provider output as untrusted. Redact secrets before persistence and streaming, limit output size, and authorize viewing, sending and approving independently. A read-only viewer must not acquire write access from a session ID. Never expose a raw shell or provider control socket to the browser.

## First implementation and verification

1. **Concept** — Wire the existing sheet to a fake event source with one active run, one approval, one disconnected session and two reviewers on a job. Verify keyboard focus, 320 px layout, expansion, scroll anchoring, separate drafts and closing without stopping the run.
2. **Read-only pilot** — Start one disposable workspace per provider. Capture actual event sequences and version information. Open two viewers, drop one connection, reconnect and verify transcript ordering and that the worker ran only once.
3. **Two-way pilot** — Send guidance during a slow tool. Observe the actual delivery point and subsequent output. Race a Codex turn ending, close a Claude session with an outstanding message, and answer an approval from two views. Verify no duplicate prompt, no unintended new turn and no cross-run delivery.
4. **External workers** — Decide whether existing terminal sessions must be interactive. The current [external examples](../../src/lib/fabriek/external.ts) provide pane references and notifications. Prove a supported callback to their owning worker before enabling input. Avoid keystroke injection into a terminal pane.

**Decision to make before live integration** — Will Fabriek launch the workers, or must it also control independently launched CLI sessions? For the first release, I recommend two-way chat for Fabriek-owned workers and read-only external history where available.
