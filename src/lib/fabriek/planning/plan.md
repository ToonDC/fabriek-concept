# Implementation plan

Deliver the rotation workflow in **three independently testable steps**. Each step includes its own verification.

## 1. Build the preview

- [ ] Add a read-only preview to `src/rotation/preview.ts`.
- [ ] List affected workspaces and count active sessions.
- [ ] Test an empty workspace and a workspace with existing sessions.

## 2. Add confirmation

Require the operator to type the workspace name. If the preview has changed, return to step one and show what changed.

~~~text
Preview → Confirm → Verify → Receipt
            ↳ Stale preview → Refresh
~~~

## 3. Verify the result

- [ ] Check that an existing session can still sync.
- [ ] Show the audit entry and receipt in the operator console.
- [ ] Exercise the retry path with an interrupted request.

> Stop the rollout if a previously active session is interrupted.
