# Mobile and keyboard QA

Use a fresh browser profile and demo data only. From the repository root with Node.js 22.15+ and npm, run `npm ci` and then `npm run dev`. Open [the local demo](http://localhost:4173/demo). No GitHub sign-in is needed.

## First visit

- [ ] At 1440 × 900, choose **Skip tour** and reload. The overview appears without reopening the tour.
- [ ] Open **Workspace tour** → **Start tour**. Choose **Next**, then **Back**. The step indicator returns to step 1. Choose **Skip tour** to return to the workspace.

## Navigation and details

Run the checks below in **Light** and **Dark** using **Settings** → **Theme** (`/demo/settings`). Try desktop and phone widths of 390 and 320 CSS pixels at 100% zoom. Keep shortcuts enabled and begin outside text fields.

- [ ] On a phone, open **Toggle navigation**. Press Escape to dismiss the menu, then reopen it and choose **Action inbox**. The menu closes and the inbox is usable.
- [ ] Press G then P in quick succession. Pull requests open at `/demo/pull-requests`. Press G then I to return to `/demo/inbox`. The selected navigation item matches the page.
- [ ] Press J to focus a row. Use ↓ and ↑ to move between rows. The focus indicator stays visible and the focused row scrolls into view.
- [ ] Press Enter. The detail panel matches the selected item. Use Tab and Shift+Tab to reach **Notes**, then Enter to open it. The note field is reachable and focus stays inside the dialog.
- [ ] Press Escape. The panel closes and focus returns to the opening row. Reopen it and check that **Close** also works.
- [ ] Check the inbox, menu and detail panel for cut-off text, hidden controls or sideways page scrolling. Labels and focus outlines should remain readable in both themes.

## Report results

Record browser, viewport, theme and any skipped steps. For a failure, include the route, keys or taps, expected result and actual result. Use only demo screenshots. Run `npm run test:e2e` for automated coverage with Chrome or Chromium configured as described in [Contributing](../CONTRIBUTING.md).
