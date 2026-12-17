---
name: Format Toronto node cost with commas
overview: Display 650,000 and other node costs with thousands separators while keeping slider values and financing calculations numeric.
created_at: 2026-12-17T01:17:04Z
author: 8de1ed94955b6e2494fc44f7b624fac0dda508ed65b63518c68f5991d158f81f
machine: local
todos:
- id: field
  content: Add opt-in grouped editing and validation to the shared field.
  status: completed
- id: node
  content: Enable formatting for node cost and preserve existing input styling.
  status: completed
- id: verify
  content: Verify input, slider and financing behavior, run checks and ship.
  status: in_progress
---

# Format Toronto node cost with commas

Display 650,000 and other node costs with thousands separators while keeping slider values and financing calculations numeric.

## Todos

- [x] Add opt-in grouped editing and validation to the shared field.
- [x] Enable formatting for node cost and preserve existing input styling.
- [~] Verify input, slider and financing behavior, run checks and ship.

<!-- end of generated header: edit below -->

## Editing and display
The shared `Field` uses a number input, which cannot display commas. After checking the installed Next.js guidance, add an opt-in grouped input in `src/features/toronto/Field.tsx` and enable it only for node cost in `Assumptions.tsx`. Match the existing number input styling in `sim.module.css`.

Show US thousands separators when idle. Use a plain editable draft on focus to avoid moving the caret. Accept plain or correctly grouped pasted numbers, preserve decimal values and enforce the existing range. Keep invalid drafts out of the model and restore the last valid formatted value on blur. Slider changes continue to use the same numeric value.

## Verification and delivery
Check default and edited formatting, paste, empty and invalid drafts, zero, slider changes and reset. Confirm $650,000 still yields $767,000 with 18% IT. Run the Toronto checks, typecheck and lint, then submit through the merge queue.
