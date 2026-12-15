# Design direction

Start with the contributor's next decision. Overview answers “where should I look?” The inbox explains urgency. Source-specific lists provide the wider context. Repository, analytics and preparation views support longer-term decisions.

## Visual hierarchy

Use quiet neutral surfaces, restrained accent color, Lucide line icons and thin dividers. Reserve saturated colors for meaning. Pair every state with text or a recognizable icon. A purple merged state and green passing check must remain distinguishable in grayscale. Keep item titles more prominent than identifiers, timestamps and secondary controls.

Aim for 13–14 px list text, 11–12 px metadata, 18–20 px section headings and 24–28 px workspace headings. Use compact 4 px spacing increments. Marketing can use a larger scale. Avoid adding a decorative panel around each metric when one shared comparison surface works.

## Review checklist

- Navigate with Tab, Enter and Escape. Verify visible focus, dialog containment and focus return. Ignore shortcuts in text fields.
- At phone width, prioritize title, repository and action. Keep full evidence accessible on demand. Test long repository names and zoom to 200%.
- Inspect muted text, focus rings, selection and disabled controls independently in both themes. Measure ordinary text against a 4.5:1 target.
- Keep hover changes brief and panel movement under a quarter second. Respect reduced motion.
- Use charts for comparison. Provide labels or data equivalents, include the period and distinguish unavailable data from zero.
- Test blank, partial, stale and rate-limited states with realistic evidence. A failed request must never display sample work as a fallback.

## Landing page research and decisions

- [Linear](https://linear.app/) shows the workspace early. On contriDeck, try the same contribution in Recent activity and Action inbox. The first shows what changed across projects. The second identifies work that needs a response. Both use the same sample records and rules as the demo.
- [Raycast](https://www.raycast.com/) lets visitors explore individual tools. Each feature on this page links to the matching demo view so visitors can try a specific workflow before connecting GitHub.
- [Stripe's Connect animation breakdown](https://stripe.com/blog/connect-front-end-experience) explains how to choose between CSS and per-frame rendering and how to suspend work outside the viewport. Here CSS handles entrances and feedback. A canvas draws meteors, reflected light and fireflies over a single local WebP. It stops drawing when hidden, paused or out of view.
- [WCAG guidance on pausing motion](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) informed the visible landscape control. Reduced motion starts the scene paused and disables the CSS transitions. Visitors can still explore every tab and open a contribution.

The night scene gives the home page a recognizable silhouette. On narrow screens the moon moves below the sign-in controls so the illuminated sky never becomes the background for the main copy. The dashboard retains the compact layout and status colors of the signed-in workspace.
