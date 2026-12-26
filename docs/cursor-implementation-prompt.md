# Cursor Prompt — Apply DROP's Design Reference System

Use the following skills if they are available in this workspace:

- `/website-reference-forensics` — inspect the reference and compare the existing UI against it.
- `/taste-skill` — make disciplined visual decisions and maintain a coherent design language.
- `/emil-design-eng` — implement the design with strong frontend engineering practices.
- `/frontend-implementation` — implement reusable production-quality UI.
- `/website-qa` — verify visual consistency, responsiveness and interactions.

If a skill is not installed or cannot be activated, say so. Do not pretend to have used it. The most useful pair for implementation is `/taste-skill` + `/emil-design-eng`; use reference forensics before implementation and QA afterward.

## Task

Read these documents first:

- `docs/reference-audit.md`
- `docs/design-reference-system.md`

Use the Vanta Ride Dribbble reference:
https://dribbble.com/shots/27476428-Vanta-Ride-Ride-Sharing-Mobile-App

Apply DROP's dark, rich gradient design system consistently across **all DROP pages that already exist** in this project.

## Required workflow

1. Inspect the repository structure, installed dependencies, existing design tokens, routes and all current pages.
2. Produce a short inventory of the existing pages and shared components. Do not create new pages as part of this task.
3. Inspect the supplied Vanta Ride screenshot in the browser or attached image. If the image is unavailable, state that limitation and use the documented palette and clearly marked design recommendations; do not invent exact screenshot measurements.
4. Read the existing DROP PRD/product rules and preserve them. DROP is a Nigerian keke ride-request product, not a car-rental app. Do not copy car-only or unsupported shared-ride features.
5. Introduce shared theme tokens and reusable styles based on `design-reference-system.md`.
6. Apply the dark gradient foundation and consistent surfaces, typography, spacing, borders, buttons, inputs, navigation and states to every existing DROP page.
7. Keep the gradients rich but restrained. Prioritise text contrast, map clarity and fast ride decisions. Avoid purple, excessive glow, overused glass effects and decorative UI that harms usability.
8. Preserve all existing routes, business logic, ride-request behaviour, state management, API calls, backend contracts and working interactions. Do not refactor unrelated functionality.
9. Check passenger and driver screens independently. Do not assume they share the same workflow.
10. Run the available checks, then capture screenshots at phone and desktop/tablet widths. Compare every existing page and fix inconsistencies before finishing.

## Constraints

- Do not delete working code or change the app architecture unnecessarily.
- Do not add unrequested product features or fake data.
- Do not claim a visual comparison was completed unless screenshots were actually captured and inspected.
- Prefer reuse, then adapt, then create.
- If the screenshot reference and DROP's product requirements conflict, preserve the DROP requirement and adapt the visual pattern.

## Completion report

When finished, report:

- every existing page updated;
- shared components/tokens changed;
- functionality explicitly preserved;
- tests and screenshot comparisons completed;
- remaining visual gaps or blockers.

Start by inspecting the project and listing the pages. Then proceed with the implementation; do not stop after producing a report.
