# contriDeck Landing Page QA & Verification

## Verification Checklist
- **TypeScript & Lint**: `npm run typecheck` and `npm run lint`
- **Production Build**: `npm run build`
- **Unit & Integration Tests**: `npm test`
- **Browser E2E & Visual Inspection**: `npm run test:e2e` across desktop (`1280px`+) and mobile (`390px`) viewports, plus `prefers-reduced-motion` emulation.

## Functional Coverage Verified
- GitHub OAuth / local desktop CLI pairing flow preserved in `Home.tsx`
- Live `/api/public?login=...` lookup in `ProfileExplorer.tsx` with validation, error, and empty-state handling
- Contribution Router interactive filtering, selection, organization toggle, and blocker resolution simulation
- PR Lifecycle horizontal scrubber and alternate outcome branches
- Analytics `outcomes()` calculations on sample cohorts
- Legal routes (`/privacy`, `/terms`, `/help`, `/changelog`) preserved
