---
name: B300 vendor and silent teaser entry
overview: 'Fill the target teaser’s eighth specification with Vendor: Super Micro. Remove loading copy from shared teaser entry while preserving errors.'
created_at: 2026-12-17T03:05:31Z
author: 1252b752f0ef2be507005cca63cf247f883fece30f24ebaa3b8da3f1147924ee
machine: local
todos:
- id: vendor
  content: Scope the eighth Vendor specification to the confirmed B300 share.
  status: completed
- id: quiet
  content: Remove pending text from shared teaser entry without hiding errors.
  status: completed
- id: verify
  content: Check the PDF, slow entry, errors and Data Center on desktop and mobile; submit for merge.
  status: in_progress
---

# B300 vendor and silent teaser entry

Fill the target teaser’s eighth specification with Vendor: Super Micro. Remove loading copy from shared teaser entry while preserving errors.

## Todos

- [x] Scope the eighth Vendor specification to the confirmed B300 share.
- [x] Remove pending text from shared teaser entry without hiding errors.
- [~] Check the PDF, slow entry, errors and Data Center on desktop and mobile; submit for merge.

<!-- end of generated header: edit below -->

## Scope the vendor to the shared teaser
The screenshot is the four-column PDF grid in `src/features/teasers/pdf.ts`. Reuse the share fingerprint in `src/features/deployments/dataCenter.ts` independently of Blob availability. Pass the vendor only from `src/app/api/shared/deployments/[token]/teaser/route.ts` through `src/features/deployments/docs.ts` for the matching B300 deployment. Append Vendor after Storage in the vacant eighth slot using the existing specification renderer. Leave the BOM, standalone documents and other deployments unchanged.

## Keep slow entry quiet
Use a null Suspense fallback in `src/app/shared/deployments/[token]/page.tsx`. Suppress both the dynamic import placeholder in `src/features/deployments/SharedPdf.tsx` and the pending document message in `src/features/data-room/viewers/PdfViewer.tsx` for the shared teaser only. Keep the preview frame and existing error messages.

## Check the result
Verify PDF text and placement, unrelated share isolation, Data Center navigation and access, and slow direct entry on desktop and mobile. Exercise PDF failure, run typecheck and focused lint, then submit for merge.
