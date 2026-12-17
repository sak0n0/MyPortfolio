# DECISION_LOG.md

Format: each decision has an ID, date, status (Proposed / Approved / Rejected / Superseded), the decision, reasoning, and rejected alternatives.

---

## D-001 — Project process and documentation
- **Date:** 2026-11-09
- **Status:** Approved (per owner's master instructions)
- **Decision:** Follow an 8-phase, approval-gated workflow. Maintain `GEMINI.md`, `PROJECT_CONTEXT.md`, `DESIGN_SYSTEM.md`, `SITE_STRUCTURE.md`, `DECISION_LOG.md`.
- **Reasoning:** Prevents premature implementation and undocumented drift in design decisions.

## D-002 — No code until design direction approved
- **Date:** 2026-11-09
- **Status:** Approved (per owner's master instructions)
- **Decision:** No website code is written during Phases 1–5.

## D-003 — Site name
- **Date:** 2026-11-10
- **Status:** Approved (owner)
- **Decision:** The site is branded **SakDev**.

## D-004 — Hosting target
- **Date:** 2026-11-10
- **Status:** Approved (owner)
- **Decision:** Static hosting on Vercel or Netlify (free tier). No custom domain for now. Final choice deferred to Phase 5.

## D-005 — Core concept: a growing collection
- **Date:** 2026-11-10
- **Status:** Proposed
- **Decision:** The site is structured as a collection that grows over time, designed to look complete with 1 entry and scale to many.
- **Reasoning:** Owner's stated purpose (store and display projects as a collection) + current content is minimal and honest.

## D-007 — Site language
- **Date:** 2026-11-10
- **Status:** Approved (owner)
- **Decision:** English only.

## D-008 — Primary visual reference
- **Date:** 2026-11-10
- **Status:** Approved (owner) — reference R-01 (see `PROJECT_CONTEXT.md`). Principles to adopt vs. drop: **Proposed**, awaiting owner review.

## D-009 — Hero focal object: interactive 3D album
- **Date:** 2026-11-10
- **Status:** Concept **Approved** (owner). Interaction details & tech: **Proposed**.
- **Decision:** Replace the reference's rotating icosahedron with a floating 3D album that plays music and can be moved/rotated by the user.
- **Reasoning:** Unlike the reference's decorative shape, this object carries real meaning — music is central to the owner's identity. Proposed: the album's back cover holds the project tracklist, linking the hero to the collection.
- **Proposed details:** CSS 3D transforms + vanilla JS (no Three.js); rotates ONLY on pointer grab-and-drag (no idle bobbing or hover tilt) with frame-rate-independent spring interpolation; smoothly returns to its original resting pose immediately on release; soft dim white ambient backlight behind the sleeve to separate it from the dark background; play via a real `<button>`; no autoplay; audio loads only on first play; reduced-motion fallback.
- **Rejected alternatives:** Generic geometric 3D shape (meaningless); no object (owner prefers interactive centerpiece).

## D-010 — Music source: official YouTube embed
- **Date:** 2026-11-10
- **Status:** Approved (owner) — option (c)
- **Decision:** The album plays Tena — "Love Is Singular" via the **official YouTube embed** from the artist's own channel (Official Audio, video ID `aDJBA_phjKU`, channel @Tena_Khimphun). No audio file is hosted on the site.
- **Reasoning:** Legal (artist-provided embed), no hosting cost, owner doesn't want to manage music files.
- **Constraints:** YouTube API terms require the player to stay **visible (min 200×200 px)** — it cannot be hidden behind the album. Loaded only after the visitor presses Play (privacy + performance), via `youtube-nocookie.com`.
- **Rejected:** self-hosting the m4a (copyright), royalty-free music (owner preference), Spotify (30 s previews for logged-out visitors).

## D-011 — Contact / call to action
- **Date:** 2026-11-10
- **Status:** Approved (owner)
- **Decision:** Primary action = **email** (clickable `mailto:`). Phone shown as placeholder `xxxxxxxxxxxx`.
- **Open:** actual email address `[TODO]`.

## D-012 — Stack: plain HTML / CSS / JS
- **Date:** 2026-11-10
- **Status:** Approved (owner)
- **Decision:** Drop the "Python as Markdown" idea. Site is hand-written HTML, CSS, vanilla JS.

## D-018 — Slot 01 Replaced with 3D Retro CD Boombox & Nearby CD Collection (Supersedes D-009)
- **Date:** 2026-11-22
- **Status:** Approved (owner) & Implemented
- **Decision:** Replace the Slot `01` 3D Vinyl Album sleeve with a 3D walnut-and-charcoal tabletop CD Boombox inspired by the owner's reference image (dual perforated speaker grilles, recessed CD platter, brushed brass tonearm & volume knob, hinged clear dust cover lid) paired with a nearby CD Collection shelf (`CD_COLLECTION` in `js/main.js`).
- **Behavior:** Selecting any CD smoothly lifts the clear lid, glides the chosen CD onto the platter spindle, swings the brass tonearm over, spins the disc, pulses the speakers subtly, and plays the track via the lazy-loaded official YouTube dock.

## D-017 — 3D Calculator Replaces Track 01 Card in The Collection
- **Date:** 2026-11-22
- **Status:** Approved (owner) & Implemented
- **Decision:** Replace the flat Track 01 typographic card in Section `01 — The Collection` (`#works`) with the interactive, working 3D Calculator model (with its own smooth grab-to-rotate + `↻ Flip 3D` controls), leaving the Hero showcase with 5 personal objects (`01` Album, `02` Noodles, `03` ME, `04` Chrome Dino, `05` Chess Board).

## D-016 — Full Production Portfolio Assembly (6-Slot Showcase + Full Scroll Flow)
- **Date:** 2026-11-19
- **Status:** Approved (owner) & Implemented
- **Decision:** Integrate the 3D Album (`01`) and all 5 functional 3D objects (`02` Calculator, `03` Noodles, `04` ME, `05` Chrome Dino Game, `06` Chess Board) into one unified 6-slot hero stage at the top of the production single-page site (`index.html`, `css/styles.css`, `js/main.js`).
- **Scroll UX Rules:** Vertical scrolling is never hijacked on the hero stage; switching objects uses buttons, slot tabs (`01–06`), or keys `1–6`. Hero height (`~92svh`) lets Section `01 — The Collection` peek cleanly, and the YouTube music dock stays visible in the bottom-right while scrolling so playback continues uninterrupted.

## D-015 — 3D Objects Test Space & Invisible Item Bar (`prototypes/objects/`)
- **Date:** 2026-11-17
- **Status:** Approved (owner) — upgraded to interactive functional models
- **Decision:** Build a dedicated test sandbox in `prototypes/objects/` featuring an invisible hotbar-style 3D object switcher where each of the 4 models has real working functionality:
  1. **Calculator** — Working 3D calculator keypad & OLED screen (click buttons or type to compute)
  2. **Noodles** — 3D sealed instant noodle packet; clicking tears open the top seal to reveal the noodle cake peeking out at the top
  3. **ME** — Enhanced 3D SakDev Student/Creator Pass (hardware clip, registration marks, `[TODO: PHOTO]` frame, barcode, telemetry back; click to flip)
  4. **Chrome Dino Game** — Playable 3D voxel T-Rex runner with animated legs, spawning 3D cacti, collision detection, and `HI` score tracking
  5. **Chess Board** — 3D tilted chess board with 12 real 3D-geometry pieces (cylinders, spheres, boxes, crowns/crenellations) tumbling and orbiting at varied radii and Kepler-style speeds like an asteroid belt; clicking **PLAY** flings the orbiting belt outward and flattens the board into a 2D top-down chess game with full legal rules (castling, en passant, promotion, check, checkmate, stalemate) and wooden move/capture/check SFX.
- **Sound Effects (`SFX`):** Built-in procedural Web Audio API sound synthesizer (zero external audio files needed) providing tactile mechanical clicks/chimes on the Calculator, foil crinkle/pop on the Noodle Pack, card flip whoosh on ME, 8-bit jump/milestone/crash sounds on the Dino Game, subtle ticks on slot switches, and a `Sound: On / Off` mute toggle.
- **Reasoning:** Every 3D object has genuine interactive purpose beyond visual rotation. Pure CSS 3D + vanilla JS, zero external dependencies.
- **Date:** 2026-11-13
- **Status:** Approved (owner)
- **Decision:** Add Section `01 — The Collection` below the Hero, featuring the horizontal index readout (`01 / 01`), centered 3D sleeved project cards (`01 Calculator` + queued `02 In Progress`), and an expandable Liner Notes & Interactive Calculator Tester panel.

## D-013 — Album interaction prototype
- **Date:** 2026-11-10
- **Status:** Approved (owner)
- **Decision:** Build a throwaway prototype of the album only, in `prototypes/album/`, to validate feel before committing. Styles in the prototype are **provisional**, not the design system.

## D-006 — Creative direction & Phases 2–5 Plan
- **Date:** 2026-11-11
- **Status:** Proposed — awaiting owner approval to enter Phase 6 (Implementation).
- **Decision:** Adopt the *Tracklist & Liner Notes* editorial direction documented in `DESIGN_SYSTEM.md` and `SITE_STRUCTURE.md`:
  - **Phase 2 (Creative Direction):** Dark carbon stage (`#0E0F11`) with dim white aura behind the 3D album, transitioning on scroll to warm archival paper (`#F4F1EA`) for reading sections; editorial sans + italic serif accent + uppercase monospace metadata; vermilion accent (`#E5533D`).
  - **Phase 3 (Information Architecture):** Single-page layout (so music never cuts out while browsing) with 5 sections: `00 Hero (3D Album)`, `01 The Collection (Python Calculator + In-Progress slot)`, `02 Liner Notes (Python, SQL, HTML learning notes)`, `03 About (ACLEDA Data Science, Sports, Music)`, and `04 Contact (Email CTA + xxxxxxxxxxxx phone)`.
  - **Phase 4 (UX/UI):** Reference R-01's 4-column hairline grid, edge markers, and `01 / 01` horizontal project readout paired with the approved grab-to-rotate 3D album.
  - **Phase 5 (Technical Plan):** Zero dependencies. Semantic `index.html`, `css/styles.css`, and `js/main.js`, ready for instant static deploy to Vercel or Netlify.

---

## Open questions
| # | Topic | Phase |
|---|---|---|
| Q1 | Primary audience and concrete call to action ("inspire" needs an action) | 1 |
| Q3 | Reference sites — none provided yet | 1 |
| Q4 | Personality / tone of the site | 2 |
| Q5 | Creative direction choice | 2 |
| Q6 | Meaning of "Python as Markdown" in stack preference | 5 |
| Q9 | Hero focal element: replace the 3D object? (A/B/C in chat) | 2 |
| Q10 | Light/dark theme shift on scroll — keep? | 2 |
| Q11 | 3D/scroll effects may need a library (e.g. Three.js) — requires approval | 5 |
| Q12 | ~~Music rights~~ — resolved by D-010 | — |
| Q13 | Album cover art: SakDev-designed cover vs. song artwork | 2 |
| Q14 | Single-page vs multi-page — affects whether music keeps playing across navigation | 3 |
| Q8 | Contact channels (email, GitHub, etc.) | 1 |
