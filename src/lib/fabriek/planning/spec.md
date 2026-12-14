# Signing key rotation

Rotate the signing key for **Beacon Sync** without interrupting active sessions or forcing anyone to sign in again.

## Goals

- Keep existing sessions valid during the transition.
- Give operators a **dry run** before they confirm a rotation.
- Record every rotation in the workspace audit log.

## Operator experience

The operator starts with `rotate --preview`. The preview shows the current key ID, the proposed replacement and the affected workspaces.

> No changes are made until the operator explicitly confirms the preview.

### Confirmation

1. Show the number of active sessions that still use the previous key.
2. Ask the operator to confirm the workspace name.
3. Display a receipt with the rotation time and a link to the audit log.

## Failure handling

If validation fails, keep the current key active. Show a short explanation and let the operator retry from the preview.

## Acceptance criteria

- [ ] A dry run leaves workspace settings unchanged.
- [ ] Active sessions continue to sync throughout a rotation.
- [ ] Repeating a confirmed request returns the same receipt.
- [ ] The audit log shows who confirmed the change and when.
