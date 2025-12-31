---
title: Fix Unclickable Welcome Overlay & Cursor Issues
description: Resolve the issue where the custom cursor prevents clicking on the Welcome Overlay and other UI elements.
status: open
priority: critical
---

## Analysis
The user reports being unable to close the `WelcomeOverlay` using their mouse because of the cursor. This likely means:
1.  A custom cursor layer (e.g., `CursorPreview` or `CollaboratorCursors`) is sitting on top of the UI with `pointer-events: auto`, blocking clicks.
2.  Or, the native cursor is hidden (`cursor: none`) and the custom cursor visual doesn't align with the actual click target or isn't triggering events.
3.  Or, the `WelcomeOverlay` z-index (5000) is lower than some invisible canvas layer.

## Investigation Steps
- [ ] Check `components/canvas/infinite-canvas.tsx` for component order and z-indices.
- [ ] Check `components/canvas/cursor-preview.tsx` for `pointer-events` (should be `none`).
- [ ] Check `components/canvas/welcome-overlay.tsx` for cursor styling (should force `cursor: auto` or `default`).

## Proposed Changes
1.  **Force Native Cursor on Overlay**: Update `WelcomeOverlay` to enforce `cursor: default` (or `auto`) on its container, ensuring the user sees their real mouse pointer when interacting with it.
2.  **Fix Z-Index/Pointer Events**: Ensure all custom cursor/drawing layers have `pointer-events: none` unless they are explicitly capturing input for drawing (which shouldn't happen over the overlay).
3.  **Restore Native Cursor API**: Ensure that when the overlay is open, we explicitly set the body/canvas cursor to `default`.

## Validation
- Validate that the "Close" and "Enter the Studio" buttons are clickable.
- Validate that the native cursor is visible over the overlay.
