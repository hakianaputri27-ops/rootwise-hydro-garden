# Finish and verify Grow School

## Scope
- Fix any current route, build, and PWA issues while preserving the existing botanical design, local-first storage, and five-tab navigation.
- Complete the garden journal with dated measurements, notes, water-change tracking, photo attachments, and per-project history.
- Complete DIY project checklists and completion tracking using the app’s bundled project content.
- Add validated backup import and a confirmed full reset alongside the existing export.
- Run the existing tests, add focused tests for any changed data rules, and verify core flows and desktop/mobile screens.

## Technical approach
- Keep learning content and settings bundled/local; keep garden projects and journal entries in IndexedDB.
- Reuse the current app context and UI patterns; avoid a new backend or external service.
- Check the generated offline worker and its registration guards against the project’s PWA requirements; keep service-worker registration out of development and previews.
