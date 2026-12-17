---
name: Inline Data Center previews and signed Service Order
overview: Preview both agreements inside the authorized deployment page and use the signed original for every Service Order preview and download.
created_at: 2026-12-17T03:13:29Z
author: 1252b752f0ef2be507005cca63cf247f883fece30f24ebaa3b8da3f1147924ee
machine: local
todos:
- id: signed
  content: Store and verify the signed original privately and update the Service Order mapping.
  status: completed
- id: preview
  content: Implement accessible inline document switching and retain both downloads.
  status: completed
- id: verify
  content: Verify rendering, switching, file identity and access controls, then submit for merge.
  status: in_progress
---

# Inline Data Center previews and signed Service Order

Preview both agreements inside the authorized deployment page and use the signed original for every Service Order preview and download.

## Todos

- [x] Store and verify the signed original privately and update the Service Order mapping.
- [x] Implement accessible inline document switching and retain both downloads.
- [~] Verify rendering, switching, file identity and access controls, then submit for merge.

<!-- end of generated header: edit below -->

## Signed original and access
The existing route checks the active share and verifies file contents against `src/features/deployments/dataCenter.ts`. Upload the signed original unchanged to the same private store, verify its SHA-256 on readback and replace only the Service Order digest. Keep the MSA, document keys and authorization unchanged. Do not commit PDFs or expose storage URLs.

## Inline selection
Replace the new-tab links in `src/app/shared/deployments/[token]/page.tsx` with a client component in `src/features/deployments/SharedDataCenter.tsx`. Pass only permitted labels and same-origin document URLs. Default to the signed Service Order, provide keyboard-accessible selectors with visible selection and reuse `SharedPdf` keyed by URL to reset the viewer when switching. Use `src/features/deployments/shared.module.css` for responsive controls and a flexible preview area. Keep both Export downloads pointed at the same protected routes.

## Verification and delivery
Check rendered PDF pages, switching in both directions, errors and download hashes at desktop and mobile widths. Check unrelated and invalid shares remain denied. Run `scripts/check-data-center.mjs`, typecheck and focused lint, then submit with `git_ship`. Distinguish local checks from any live verification.
