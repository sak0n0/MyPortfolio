# PROJECT_CONTEXT.md

## Status
- **Current phase:** 6 — Implementation (v1 built in root `index.html`, `css/styles.css`, `js/main.js`) → 7 — Quality Assurance
- **Last updated:** 2026-11-19

## Project
- **Name:** sakportfolio
- **Site name / brand:** **SakDev**
- **Type:** Personal developer portfolio — a growing *collection* of projects and learning
- **Workspace:** `/Users/tespanhasak/Downloads/sakportfolio`

## Owner
| Field | Value |
|---|---|
| Display name | SakDev |
| Study | Data Science, ACLEDA University of Business |
| Year | `[TODO]` |
| Location / timezone | `[TODO]` (local time suggests UTC+7, likely Cambodia) |
| Site language(s) | `[TODO]` — English only, or English + Khmer? |
| Interests | Music ("my life battery"), sport: football, volleyball, badminton, swimming |
| Learning style | Prefers handwritten-style note taking for memory; quick notes on phone/laptop |

## Skill level (honest, as stated by owner)
- Python: basic
- HTML: beginner
- SQL: beginner
- CSS / JS: not stated — assume beginner `[TODO: confirm]`

## Purpose
- A home to **store and display projects as a collection** that grows over time
- Present identity and interests
- Document the learning journey
- Distinctive online presence

## Audience
Not formally defined. Owner's answer suggests the site is currently **for himself first** (a collection/archive), and later for others. `[TODO: confirm — recruiters/internships later?]`

## Primary goal / call to action
Owner answered "inspire from me" — interpreted as: visitors should feel inspired by his journey. `[TODO: confirm meaning; still need a concrete action, e.g. contact / GitHub]`

## Content inventory
| Item | Status |
|---|---|
| Projects | 1 real: Python calculator function. Others in progress. |
| Experiments | In progress |
| Notes / learning log | Owner takes notes regularly — potential content source |
| Skills | Python (basic), HTML (beginner), SQL (beginner) |
| CV | `[TODO]` |
| Photos / visuals | Skipped |
| Contact channels | `[TODO]` |

## References

### R-01 — Agency portfolio video (`portfolio.mp4`, 27 s, provided 2026-11-10)
Built with Lovable (AI site builder). An agency site: "We help brands shine beyond trends".

**Observed**
- Hero: very large neutral grotesk headline with **one italic serif word** ("*shine*", "*simple*").
- Small **uppercase monospace labels** as a metadata layer ("YOUR BRAND, BUT BRIGHTER", "CONTACT US").
- **Visible hairline column grid** (4 columns) and tiny square markers on the edges.
- Centered rotating **3D icosahedron**; background gradient dark navy → teal.
- On scroll the theme **shifts dark → light cream**, same layout.
- Works section: pinned "Our Works" title, **central 3D stack of image cards** that tilt and move as you scroll; a **fixed readout row** updates: `01 / 13 · Oakley · / 2026 · ↳ View project`.

**Principles worth keeping** (proposed)
1. Type contrast: neutral sans + single italic serif accent word.
2. Mono micro-labels as a quiet secondary information layer.
3. Visible structural grid — the system is part of the aesthetic.
4. Index readout (`01 / 13`) — strong wayfinding for a collection.
5. One focal element per screen; lots of negative space.

**Conflicts with project rules** (needs owner decision)
- Generic floating 3D object (icosahedron) — explicitly on the avoid list.
- Decorative gradient background.
- Card stack depends on strong imagery — owner has no project images yet.
- Agency tone ("we help brands") doesn't fit a personal student portfolio.

Owner's full answers to reference questions: only this video provided.

## Constraints
- **Hosting:** Vercel or Netlify (free tier), no custom domain yet
- **Stack preference:** HTML, CSS, JS; Python + Markdown involvement `[TODO: clarify meaning]`
- **Maintenance:** Owner is new; site must be **easy to update without breaking design** — critical requirement
- Deadline: none stated

## Requirements (confirmed)
- Exceptional UX/UI quality; no generic AI aesthetics
- Responsive, accessible (keyboard, contrast, reduced motion), performant
- Semantic HTML, maintainable CSS/JS, minimal dependencies
- No invented content
- Must look complete and intentional with very little content, and scale gracefully as content grows

## Approved decisions
- D-003 Site name: SakDev
- D-004 Hosting target: Vercel or Netlify static hosting
