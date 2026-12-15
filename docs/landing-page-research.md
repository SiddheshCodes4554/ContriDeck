# contriDeck Landing Page Research

## 1. Developer Product References
- **Linear (`https://linear.app`)**: Demonstrates strict typographic hierarchy, restraint in color usage, and spatial continuity where list transitions and detail views share physical spring-like timing. Key takeaway for contriDeck: use functional status colors exclusively for real contribution states rather than decorative gradients.
- **Raycast (`https://www.raycast.com`)**: Keyboard-first mental model (`⌘K`), dense metadata paired with clear primary focus, and crisp visual feedback on state changes. Key takeaway: provide keyboard shortcuts (`/` or `⌘K`) for public profile lookup and interactive triage controls.
- **GitButler (`https://gitbutler.com`) & Graphite (`https://graphite.dev`)**: Both treat Git mechanics (branches, stacked PRs, commit routing) as the primary visual language rather than abstract SaaS cards. Key takeaway: make Git branches, PR lifecycles, and repository routing the signature visual asset of contriDeck.
- **Warp (`https://www.warp.dev`) & Zed (`https://zed.dev`)**: High-speed editorial framing paired with monospace technical metadata (`JetBrains Mono` / `IBM Plex Mono`) for repository paths, hashes, and timestamps.
- **Vercel (`https://vercel.com`) & Resend (`https://resend.com`)**: Interactive product sandboxes embedded directly in the narrative flow rather than static screenshots.

## 2. Creative Studios & Editorial References
- **Studio Freight & Basement Studio**: Expressive typographic scale, asymmetrical grid compositions, and custom SVG/canvas telemetry instruments that feel engineered rather than templated.
- **Locomotive & Obys Agency**: Editorial chapter numbering (`01`, `02`, `03`), dramatic negative space, masked line reveals, and contrasting light/dark narrative bands that pace the reading experience.
- **Awwwards / Godly / Siteinspire / Hoverstat.es / Lapa.ninja**: Confirmed that off-white technical paper palettes (`#F5F4EE`) paired with near-black typography (`#151614`) and a single high-contrast signal accent (`#E9431F`) stand out sharply against the sea of dark-purple developer SaaS pages.

## 3. Motion & Typography Findings
- **Display + Monospace Pairing**: `Space Grotesk` (or `Bricolage Grotesque`) for expressive editorial display headings (`clamp(2.75rem, 6vw, 5.75rem)` with tight `-0.04em` tracking) paired with `IBM Plex Mono` / `JetBrains Mono` for repository names (`vercel/next.js`), PR numbers (`#4821`), and timestamps.
- **Choreography**: Use `cubic-bezier(0.22, 1, 0.36, 1)` for entrances, `cubic-bezier(0.16, 1, 0.3, 1)` for mechanical routing, and SVG `stroke-dashoffset` + FLIP-style state transitions for the Contribution Router. Every animation must respect `prefers-reduced-motion: reduce`.
