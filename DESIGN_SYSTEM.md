# DESIGN_SYSTEM.md

> **Status: Approved & Implemented (v1 in `css/styles.css`).**

## 1. Visual Principles & Creative Direction
**Direction:** *Tracklist & Liner Notes (Editorial Precision)*
- **Identity:** Combines the structural clarity of a data-science coordinate grid with the tactile intimacy of a vinyl record collection and handwritten study notes.
- **Hierarchy:** One primary focal point per viewport. Oversized editorial display typography paired with quiet, tabular monospace metadata.
- **Negative Space:** Generous open canvas around focal objects; the 4-column hairline grid provides structure so open space feels intentional, even with 1 completed project.
- **Restrained Color:** Monochrome dark-to-warm-paper shift on scroll, with a single vermilion accent (`#E5533D`) reserved strictly for active states (vinyl center label, active indicators, focus outlines, interactive hover accents).
- **Purposeful Motion:** Every animation communicates physical state or spatial transition (grabbing/releasing the 3D album, sliding out the vinyl on play, theme transition between dark stage and light reading sections). Strictly honors `prefers-reduced-motion`.

---

## 2. Color System & Scroll Theme Transition
The site uses semantic CSS custom properties that transition smoothly when scrolling from the **Stage** (Hero + Works Showcase, dark mode) into the **Reading** sections (Project Liner Notes, Notebook, About, Contact — warm paper light mode).

### Dark Stage Theme (Default / Hero & Works Showcase)
| Token | Hex / Value | Role | WCAG Contrast (vs `--bg`) |
|---|---|---|---|
| `--bg` | `#0E0F11` | Primary background (deep carbon) | — |
| `--bg-elevated` | `#16171A` | Elevated surface / card back / code block | — |
| `--fg` | `#EDEAE3` | Primary text & display headlines (warm bone) | **16.2 : 1** (AAA) |
| `--muted` | `#94918A` | Secondary text & monospace labels | **6.1 : 1** (AA) |
| `--line` | `rgba(237, 234, 227, 0.09)` | Structural 4-column grid hairlines & borders | Decorative / structural |
| `--accent` | `#E5533D` | Interactive accent, vinyl label, focus ring | **5.0 : 1** (AA Large/UI) |

### Warm Paper Theme (Triggered on scroll into Liner Notes & About)
| Token | Hex / Value | Role | WCAG Contrast (vs `--bg`) |
|---|---|---|---|
| `--bg` | `#F4F1EA` | Primary background (archival warm paper) | — |
| `--bg-elevated` | `#EAE6DC` | Code blocks & note cards | — |
| `--fg` | `#141413` | Primary text & headlines (deep ink) | **16.4 : 1** (AAA) |
| `--muted` | `#5C5953` | Secondary text & monospace metadata | **6.4 : 1** (AA) |
| `--line` | `rgba(20, 20, 19, 0.10)` | Structural 4-column grid hairlines & borders | Decorative / structural |
| `--accent` | `#C83E2B` | Darker vermilion for AA contrast on light paper | **5.1 : 1** (AA) |

---

## 3. Typography
Zero external font-blocking requests by default: uses a curated system editorial stack with optional self-hosted/Google Fonts progressive enhancement (`Inter` / `Instrument Serif` / `JetBrains Mono`) if approved.

| Role | Token | Stack | Scale (`clamp`) | Line Height | Tracking |
|---|---|---|---|---|---|
| **Display Hero** | `--font-sans` | `"Helvetica Neue", Helvetica, Inter, Arial, sans-serif` | `clamp(3.5rem, 9.5vw, 8.5rem)` | `0.92` | `-0.04em` |
| **Display Accent** | `--font-serif` | `"Iowan Old Style", "Instrument Serif", Georgia, serif` (italic) | Inherits display size | `0.92` | `-0.02em` |
| **Section Title (H2)** | `--font-sans` | Sans Regular (400) | `clamp(2.25rem, 5.5vw, 4.75rem)` | `0.96` | `-0.035em` |
| **Project Title (H3)** | `--font-sans` | Sans Regular (400) | `clamp(1.35rem, 2.2vw, 2rem)` | `1.15` | `-0.02em` |
| **Body Copy** | `--font-sans` | Sans Regular (400) | `clamp(1rem, 1.1vw, 1.125rem)` | `1.65` | `-0.005em` |
| **Micro Metadata** | `--font-mono` | `ui-monospace, "SF Mono", Menlo, Consolas, monospace` | `0.72rem` (`11.5px`) | `1.6` | `+0.08em` (uppercase) |
| **Code Block** | `--font-mono` | Monospace | `0.875rem` (`14px`) | `1.65` | `0` |

---

## 4. Spacing & Modular Scale
Exposed as CSS custom properties:
- `--space-2xs`: `0.25rem` (4px)
- `--space-xs`: `0.5rem` (8px)
- `--space-sm`: `0.75rem` (12px)
- `--space-md`: `1.25rem` (20px)
- `--space-lg`: `2rem` (32px)
- `--space-xl`: `clamp(2.5rem, 5vw, 4.5rem)`
- `--space-2xl`: `clamp(4.5rem, 10vw, 9rem)` (section vertical rhythm)
- `--pad`: `clamp(1.25rem, 3vw, 2.5rem)` (viewport outer gutter)

---

## 5. Grid & Layout Architecture
- **4-Column Structural Grid:** Full-viewport fixed vertical hairlines (`repeat(4, 1fr)` inside `--pad` gutters) with tiny square edge markers (`4px × 4px`) aligned to key horizontal axes.
- **Responsive Collapse:**
  - **Desktop (`> 1024px`):** 4 columns (`repeat(4, 1fr)`).
  - **Tablet (`761px – 1024px`):** 2 columns (`repeat(2, 1fr)`).
  - **Mobile (`≤ 760px`):** 1 primary content column with 2 subtle background guide lines so the architectural feel remains intact without cramping text.

---

## 6. Core Components
1. **Top Index Bar / Navigation:** Minimal corner navigation embedded into the 4-column grid (`SakDev` home anchor, section jump links `01 Works`, `02 Notes`, `03 About`, `04 Contact`, and `↳ Email me`).
2. **Interactive 3D Album (`Vol. 01`):**
   - Dim white radial ambient aura behind the sleeve.
   - Grab-and-drag 3D rotation with smooth exponential damping (`1 - Math.exp(-rate * dt)`) and automatic return to resting pose on release.
   - Flip control (`Show tracklist` / `F` key) revealing the back-cover project tracklist.
   - Vinyl disc slides out and spins when playing Tena — *Love Is Singular* via lazy-loaded official YouTube embed.
3. **Collection Showcase (`Our Works` / `The Collection`):**
   - Inspired by R-01: pinned section header, fixed horizontal index readout (`01 / 01 · Calculator · Python · / 2026 · ↳ View Liner Notes`), and a centered typographic **Sleeved Project Card** that tilts subtly and expands into the full Liner Notes + interactive Python Calculator demo & source inspect.
   - Includes a quiet secondary card slot (`02 / -- · Next Investigation · In Progress`) so the collection feels honest and ready to grow.
4. **Liner Notes / Project Case Study Drawer:**
   - Displays the real Python Calculator code with clean syntax formatting, an interactive live calculator test pad so visitors can actually try the logic in the browser, and Sak's learning notes (what it does, how functions were structured, what's next).
5. **Field Notes (Learning Log):**
   - Structured like dated notebook entries (`NOTE 01 · PYTHON BASICS`, `NOTE 02 · HTML & STRUCTURE`, `NOTE 03 · SQL FOUNDATIONS`) reflecting Sak's habit of taking notes to memorize concepts.
6. **About & Identity Matrix:**
   - Editorial bio (Data Science student at ACLEDA University of Business) paired with a structured 4-column table for **Skills (Honest Level)**, **Sports (Football, Volleyball, Badminton, Swimming)**, and **Life Battery (Music)**.

---

## 7. Accessibility & Motion Standards
- **Keyboard Support:** Every interactive element is reachable via `Tab` with a high-visibility `2px solid var(--accent)` focus ring (`outline-offset: 4px`).
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` disables vinyl spinning, smooth transitions, and scroll-linked card transforms.
- **Performance:** Zero external JS libraries; YouTube IFrame script loads only after the user explicitly clicks **Play**.
