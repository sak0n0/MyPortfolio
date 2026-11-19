# SITE_STRUCTURE.md

> **Status: Proposed for Owner Approval (Phase 3 — Information Architecture & Phase 5 — Technical Architecture).**

## 1. Architectural Approach: Single-Page Experience with Persistent Audio
Because the hero features a live music player (YouTube embed), **a single-page architecture with deep-linkable section anchors** is strongly recommended over separate HTML page reloads:
- **Benefit:** When a visitor plays the album in the hero and scrolls down to explore your Python Calculator project, read your learning notes, or check your About section, **the music keeps playing uninterrupted**.
- **Growth-Ready:** Projects are stored in a clean, structured data array / semantic HTML template so adding Project #02, #03, etc. takes only a few lines of text without touching layout code.

---

## 2. Section-by-Section Content Hierarchy

### Header — Grid-Aligned Wayfinding
- **Col 1:** `SakDev` brand mark
- **Col 2:** `01 Collection` · `02 Notes` · `03 About`
- **Col 3:** `ACLEDA University · Data Science`
- **Col 4:** `↳ Email me` (`mailto:` action)

---

### Section 00 — Hero (`#top`, Dark Stage Theme)
- **Display Headline:** `Code, data, and the music that keeps me *moving*.` (or `Sak*Dev*` oversized editorial lockup with statement subtitle).
- **Centerpiece:** Interactive 3D Album (`SakDev — Vol. 01`) with dim white ambient aura, grab-to-rotate physics, and back-cover project tracklist.
- **Left Axis Readout:** `VOL. 01 — THE COLLECTION`
- **Right Axis Readout:** Live playback status (`NOT PLAYING` / `NOW PLAYING · TENA — LOVE IS SINGULAR · 00:00 / 05:00`).
- **Bottom Controls:** `▶ Play`, `Show tracklist`, keyboard/drag hint, and lazy-loaded official YouTube source frame (bottom-right when active).

---

### Section 01 — The Collection / Works (`#works`, Dark Stage Theme)
Adapted from Reference R-01 (`Our Works`) for an honest 1-project-and-growing portfolio:
- **Section Header:** Large `Selected Works` / `The Collection` title.
- **Horizontal Index Readout Row (with edge square markers):**
  - Col 1: `01 / 01` (with toggle to preview upcoming `02 / --`)
  - Col 2: `Calculator`
  - Col 3: `Python · / 2026`
  - Col 4: `↳ Inspect project`
- **Centerpiece Card Stack:**
  - **Card 01 (Active):** Typographic sleeve cover for `01 — Python Calculator Function`, with an interactive **Inspect Code & Try Calculator** panel right below/inside so visitors can view your real Python function and test the calculator.
  - **Card 02 (Queued behind in stack):** `02 — In Progress · Data Science Experiment [TODO]` — shows visitors that the collection is actively growing.

---

### Section 02 — Liner Notes & Learning Log (`#notes`, Warm Paper Theme)
*(Scrolling into this section smoothly shifts the page background from Dark Carbon `#0E0F11` to Warm Archival Paper `#F4F1EA` — matching the dark-to-light shift in Reference R-01.)*
- **Purpose:** Reflects your habit of writing notes to memorize concepts and documents your honest beginner-to-builder journey.
- **Entries (Honest current topics):**
  - `NOTE 01 · PYTHON` — Writing functions, handling inputs/operators in the calculator, and control flow.
  - `NOTE 02 · SQL` — Learning how structured queries filter and organize tabular data.
  - `NOTE 03 · HTML & WEB` — Structuring semantic documents and building SakDev from scratch.

---

### Section 03 — About & Identity (`#about`, Warm Paper Theme)
- **Editorial Statement:** University student majoring in **Data Science at ACLEDA University of Business**. Building a personal archive of code and experiments from the ground up.
- **4-Column Identity Index:**
  1. **Discipline:** Data Science (ACLEDA University of Business)
  2. **Technical Foundations:** Python (Basic), HTML (Beginner), SQL (Beginner)
  3. **Off the Screen (Sport):** Football, Volleyball, Badminton, Swimming
  4. **Life Battery (Music):** "Without music I can't live on" — linked back to the Vol. 01 player.

---

### Section 04 — Contact / Footer (`#contact`, Warm Paper Theme)
- **Primary Call to Action:** Large editorial link `↳ Send an email` (`mailto:[TODO: your-email@example.com]`)
- **Phone Readout:** `TEL — xxxxxxxxxxxx` (exact placeholder requested by owner)
- **Footer Metadata:** `SakDev · Vol. 01 · Built with semantic HTML, CSS & vanilla JS · Hosted on Vercel / Netlify`

---

## 3. Phase 5 — Technical Architecture & File Structure

### Technology Choices
- **HTML5:** Single semantic `index.html` with landmarks (`<header>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<footer>`), ARIA labels, and `inert` management on hidden 3D faces.
- **CSS3 (`styles.css`):** Custom properties for colors/spacing/type, CSS Grid for the 4-column architecture, CSS 3D transforms for the album and project card stack, and `IntersectionObserver`-driven theme switching.
- **Vanilla JavaScript (`main.js`):** Modular, zero-dependency script organized into 4 clean sections:
  1. `Album3D` (grab-and-drag spring rotation + flip)
  2. `MusicPlayer` (lazy YouTube IFrame API integration)
  3. `WorksCollection` (switching between Track 01 Calculator & Track 02 In Progress, plus the interactive Calculator demo)
  4. `ThemeObserver` (smooth dark-to-light scroll transition from Reference R-01)

### Production File Tree
```text
/Users/tespanhasak/Downloads/sakportfolio/
├── index.html              # Main production portfolio
├── css/
│   └── styles.css          # Complete design system & responsive layout
├── js/
│   └── main.js             # 3D album, YouTube player, collection switcher, scroll theme
├── prototypes/
│   └── album/              # Throwaway prototype (kept for reference or removed on request)
├── GEMINI.md
├── PROJECT_CONTEXT.md
├── DESIGN_SYSTEM.md
├── SITE_STRUCTURE.md
└── DECISION_LOG.md
```
