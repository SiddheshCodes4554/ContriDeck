# contriDeck Landing Page Research & Live Site Review

## 1. Live Deployment Review (`https://contri-deck.vercel.app/`)
Reviewed at `1440×900` and `390×844`:
- **CSP Font Fallback Bug**: `index.html` requested Google Fonts (`fonts.googleapis.com`), which was blocked by the site's Content Security Policy (`style-src 'self' 'unsafe-inline'`), forcing fallback to generic system sans-serif. Fix: self-host `@fontsource/barlow-condensed`, `@fontsource/instrument-sans`, and `@fontsource/ibm-plex-mono` WOFF2 bundles.
- **Page Bloat & Repetitive Rhythm**: Total height reached `7,516px` on desktop and `12,453px` on mobile, repeating the same `CHAPTER 0X` eyebrow → `h2` → muted paragraph → box-within-box hairline card pattern across 9 sections.
- **Weak Narrative Continuity**: Each section introduced separate UI widgets instead of following one concrete contribution from opening to resolution.

## 2. Reference Board
1. **Zhenya Rynzhuk — M. Editorial** (`https://dribbble.com/zhenyary/projects/2097134-M-Editorial`): Heading-to-margin relationships shift across a sequence while anchoring on a recurring object. Applied by tracking `vercel/next.js #72841` from opening spread → scattered repo list → prioritized inbox → lifecycle → closing resolution.
2. **9damns — Bold Editorial** (`https://dribbble.com/shots/26222237-Bold-Editorial-Typography-Action-Design`): Clear separation between a quiet reading column and one expressive focal area using scale and asymmetry.
3. **Pinterest Visual Identity & Swiss Grid** (`https://guide.pinterest.com/design/visual-identity-example/`): Narrow palette and consistent type system across light/dark surfaces using straight rules and monospace metadata.
4. **The Pudding — This is a teenager** (`https://pudding.cool/2024/03/teenagers/`): Starts with one focal subject before widening to the full cohort. Applied by opening on one PR (`#72841`), then widening to 4 repositories.
5. **Stripe — Connect front-end experience** (`https://stripe.com/blog/connect-front-end-experience`): Animation demonstrates a real workflow and respects `prefers-reduced-motion`.
6. **Awwwards / SiteInspire Editorial Storytelling**: Confirmed restrained grid-driven layouts, kinetic text, and chapter pacing without decorative SaaS chrome.
