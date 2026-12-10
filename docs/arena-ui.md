# Arena selection UI preview

Run `npm ci` and `npm run dev`, then open `/arena-preview.html`. The production build includes this page alongside the existing game.

This page demonstrates the ten-arena expansion plan. Selecting a fighter, arena, or mode changes the preview using placeholder data from `src/ui/arena-catalog.ts`.

## Direction contract

**Thesis**

Extend Sikdo's selection layout with ten home arenas and eleven choices, including Random.

**Visual system**

Use Sikdo's existing CSS tokens, display lettering, portrait tiles, rectangular controls, and komiks backgrounds.

**Interaction**

Browse a fighter, identify their home, then inspect an arena. Manual choices stay selected when browsing fighters. Arcade and Survival illustrate home arena previews. Online guest illustrates a locked picker.

**Layout**

A compact wordmark and mode selector sit above a fighter panel and wide arena image. The full arena picker and a selection summary follow. Portrait layouts stack in reading order and scroll vertically.

**Form**

Expand the existing selection composition for eleven options, following the requested Sikdo design system.

**Verification**

Check desktop, minimum desktop, portrait and small landscape layouts, native keyboard selection, locked controls, and reduced motion.

## Placeholder boundaries

The five new themes use tinted existing arena images as temporary references, with the source named in the preview. Theme colors, scene descriptions and ownership match the plan. Random shows a neutral preview for the full arena pool.

When integrating later, replace this catalog with authoritative presentation data, supply the five final backgrounds, and connect the components to selection events. Update stage IDs, Arcade length, Survival, epilogues, renderer, audio and online validation together in that later task.
