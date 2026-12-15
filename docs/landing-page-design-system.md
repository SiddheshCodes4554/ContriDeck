# contriDeck Landing Page Design System

## Color Tokens
| Token | Hex | Role |
| --- | --- | --- |
| `--bg` | `#F5F4EE` | Primary warm technical paper canvas |
| `--bg-2` | `#EAE9E2` | Secondary paper surface / subtle pills |
| `--surface` | `#FFFFFF` | Interactive cards, panels, and controls |
| `--ink` | `#151614` | Primary typography and structural borders |
| `--muted` | `#5E605A` | Secondary copy and metadata |
| `--accent` | `#E9431F` | Signal orange primary CTA and active route |
| `--line` | `#D4D4CB` | Hairline editorial grid dividers |
| `--dark-bg` | `#101110` | Contrasting ink-black interactive bands |
| `--dark-panel` | `#191A18` | Dark workbench panels |

## Typography
- **Display & UI**: `'Space Grotesk', system-ui, sans-serif` — fluid hero headline `clamp(48px, 7.2vw, 114px)` with `-0.048em` tracking.
- **Technical Metadata**: `'IBM Plex Mono', Consolas, monospace` — used for repository slugs, PR numbers, timestamps, and engine state labels.

## Brand Mark
- Constructed in [BrandMark.tsx](file:///d:/Contri-Desk/src/landing/components/BrandMark.tsx) and [deck.svg](file:///d:/Contri-Desk/public/deck.svg): three parallel repository branches converging into a stacked personal deck with an active `#E9431F` merge node.
