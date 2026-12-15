# contriDeck Landing Page Motion System

## Motion Tokens (`src/landing/motion/useMotion.ts`)
- `--ease-out`: `cubic-bezier(0.22, 1, 0.36, 1)` — button presses, reveals, and surface hovers
- `--ease-precise`: `cubic-bezier(0.16, 1, 0.3, 1)` — line-mask hero entrances and brand mark node feedback
- `--ease-mechanical`: `cubic-bezier(0.76, 0, 0.24, 1)` — SVG Bézier branch rerouting in the Contribution Router

## Choreography
1. **Initial Load**: Hero display lines enter via `line-mask` vertical reveal (`0ms`, `80ms`, `160ms` stagger). Content remains immediately readable.
2. **Contribution Router**: Switching between scattered and organized states animates SVG branch paths (`d` and `opacity` transitions) and reorders records by `assess().score`.
3. **Scroll Reveals**: `useRevealObserver` marks `[data-reveal]` sections visible as they enter the viewport.
4. **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` disables all non-essential animations and renders `[data-reveal]` sections immediately at full opacity.
