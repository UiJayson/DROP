---
name: web-interface-guidelines
description: Vercel Web Interface Guidelines for passenger UI review. Use when refining web layout, focus, forms, motion, or accessibility.
---

# Web Interface Guidelines

Source: https://github.com/vercel-labs/web-interface-guidelines

Apply these when changing DROP passenger web UI:

- Icon buttons need an accessible name. Keep visible focus.
- Honour `prefers-reduced-motion` and `prefers-reduced-transparency`.
- Animate transform and opacity only. Do not use `transition: all`.
- Touch targets stay at least 44px. Use a 4/8 spacing grid.
- Loading copy ends with an ellipsis character.
- Destructive actions need confirmation.
- Do not disable zoom.
