# Album prototype (throwaway)

Purpose: test the **feel** of the interactive 3D album before it goes into the real site (D-013).
Styles here are **provisional** — they are not the approved design system.

## Run it
YouTube embeds don't work from `file://`, so use a local server:

```bash
cd prototypes/album
python3 -m http.server 5173
```

Open http://localhost:5173

## What to test
- Drag the album (mouse or finger) — does rotation feel natural? Too fast / slow?
- Let go — it drifts, then settles back to a 3/4 view. Good or annoying?
- Press **Play** — vinyl slides out and spins; YouTube player appears bottom-right.
- **Show tracklist** / press `F` — back cover with projects.
- Keyboard: Tab to the album, arrows rotate, `F` flips, `Home` resets.
- Turn on *Reduce motion* (macOS: System Settings → Accessibility → Display) — floating and spinning should stop.

## Tuning
All feel parameters are in `CONFIG` at the top of `album.js`.
