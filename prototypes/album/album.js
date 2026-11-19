/* =========================================================
   SakDev — album prototype
   - Smooth spring-interpolated 3D rotation (CSS 3D, no libraries)
   - Rotates ONLY when user grabs & drags; returns smoothly to original rest pose on release
   - Music via official YouTube embed, loaded only on first Play
   ========================================================= */

(() => {
  "use strict";

  const CONFIG = {
    videoId: "aDJBA_phjKU",     // Tena — Love Is Singular [Official Audio], @Tena_Khimphun
    dragSpeed: 0.42,            // degrees per pixel dragged
    keyStep: 18,                // degrees per arrow press
    maxTiltX: 65,               // clamp up/down rotation
    dragSmoothing: 16,          // higher = tighter follow while dragging (frame-rate independent)
    returnSmoothing: 5.5,       // smooth spring speed returning to original position on release
    restX: -8,                  // original resting pose X
    restY: -18,                 // original resting pose Y
  };

  const $ = (sel) => document.querySelector(sel);
  const root = document.documentElement;
  const album = $("#album");
  const faceFront = $("#faceFront");
  const faceBack = $("#faceBack");
  const playBtn = $("#playBtn");
  const flipBtn = $("#flipBtn");
  const npState = $("#npState");
  const npTime = $("#npTime");
  const source = $("#source");
  const sourceError = $("#sourceError");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------------- Rotation state ---------------- */
  const state = {
    // Current rendered angles
    rotX: CONFIG.restX,
    rotY: CONFIG.restY,
    // Target angles
    targetX: CONFIG.restX,
    targetY: CONFIG.restY,
    // Base rest orientation (0 = front, 180 = flipped to tracklist)
    baseOffsetY: 0,
    dragging: false,
    startX: 0,
    startY: 0,
    dragBaseX: CONFIG.restX,
    dragBaseY: CONFIG.restY,
    rafId: null,
    lastTime: 0,
  };

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  function restTargetY() {
    return (state.baseOffsetY === 0 ? CONFIG.restY : 180 - CONFIG.restY);
  }

  function isBackFacing() {
    const y = ((state.rotY % 360) + 360) % 360;
    return y > 90 && y < 270;
  }

  // Only the visible face is interactive / exposed to assistive tech.
  let lastBack = null;
  function syncFaces() {
    const back = isBackFacing();
    if (back === lastBack) return;
    lastBack = back;
    faceBack.inert = !back;
    faceFront.inert = back;
    flipBtn.textContent = back ? "Show front" : "Show tracklist";
  }

  function applyTransform() {
    album.style.transform =
      `rotateX(${state.rotX.toFixed(3)}deg) rotateY(${state.rotY.toFixed(3)}deg)`;
    syncFaces();
  }

  function step(now) {
    const dt = Math.min((now - state.lastTime) / 1000, 0.064);
    state.lastTime = now;

    if (!state.dragging) {
      state.targetX = CONFIG.restX;
      state.targetY = restTargetY();
    }

    if (reducedMotion.matches && !state.dragging) {
      state.rotX = state.targetX;
      state.rotY = state.targetY;
    } else {
      const rate = state.dragging ? CONFIG.dragSmoothing : CONFIG.returnSmoothing;
      const alpha = 1 - Math.exp(-rate * dt);
      state.rotX += (state.targetX - state.rotX) * alpha;
      state.rotY += (state.targetY - state.rotY) * alpha;
    }

    applyTransform();

    const settled =
      !state.dragging &&
      Math.abs(state.targetX - state.rotX) < 0.02 &&
      Math.abs(state.targetY - state.rotY) < 0.02;

    if (settled) {
      state.rotX = state.targetX;
      state.rotY = state.targetY;
      applyTransform();
      state.rafId = null;
    } else {
      state.rafId = requestAnimationFrame(step);
    }
  }

  function wake() {
    if (state.rafId === null) {
      state.lastTime = performance.now();
      state.rafId = requestAnimationFrame(step);
    }
  }

  /* ---------------- Pointer: grab & drag to rotate ---------------- */
  album.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button")) return;   // let tracklist links work
    if (e.button !== undefined && e.button !== 0) return;

    state.dragging = true;
    state.startX = e.clientX;
    state.startY = e.clientY;
    // Anchor drag from current rendered angle so grabbing mid-return is seamless
    state.dragBaseX = state.rotX;
    state.dragBaseY = state.rotY;
    state.targetX = state.rotX;
    state.targetY = state.rotY;

    album.setPointerCapture(e.pointerId);
    wake();
  });

  album.addEventListener("pointermove", (e) => {
    if (!state.dragging) return;
    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    state.targetY = state.dragBaseY + dx * CONFIG.dragSpeed;
    state.targetX = clamp(
      state.dragBaseX - dy * CONFIG.dragSpeed,
      -CONFIG.maxTiltX,
      CONFIG.maxTiltX
    );
    wake();
  });

  function endDrag() {
    if (!state.dragging) return;
    state.dragging = false;
    // Normalize current rotY close to restTargetY so it unwinds along the shortest smooth path
    const goalY = restTargetY();
    const diff = ((state.rotY - goalY + 180) % 360 + 360) % 360 - 180;
    state.rotY = goalY + diff;
    state.targetX = CONFIG.restX;
    state.targetY = goalY;
    wake();
  }

  album.addEventListener("pointerup", endDrag);
  album.addEventListener("pointercancel", endDrag);
  album.addEventListener("lostpointercapture", endDrag);

  /* ---------------- Flip button & Keyboard ---------------- */
  function flip() {
    state.baseOffsetY = state.baseOffsetY === 0 ? 180 : 0;
    state.targetY = restTargetY();
    state.targetX = CONFIG.restX;
    wake();
  }

  album.addEventListener("keydown", (e) => {
    const k = CONFIG.keyStep;
    switch (e.key) {
      case "ArrowLeft":  state.rotY -= k; break;
      case "ArrowRight": state.rotY += k; break;
      case "ArrowUp":    state.rotX = clamp(state.rotX + k, -CONFIG.maxTiltX, CONFIG.maxTiltX); break;
      case "ArrowDown":  state.rotX = clamp(state.rotX - k, -CONFIG.maxTiltX, CONFIG.maxTiltX); break;
      case "f": case "F": flip(); return;
      case "Home":
        state.baseOffsetY = 0;
        state.targetX = CONFIG.restX;
        state.targetY = restTargetY();
        wake();
        return;
      default: return;
    }
    e.preventDefault();
    wake();
  });

  flipBtn.addEventListener("click", flip);

  /* =========================================================
     Music — official YouTube embed
     ========================================================= */
  let player = null;
  let playerReady = false;
  let timer = null;

  const fmt = (s) => {
    if (!isFinite(s) || s <= 0) return "--:--";
    const m = Math.floor(s / 60);
    return `${String(m).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  };

  function setPlaying(on) {
    root.classList.toggle("is-playing", on);
    playBtn.setAttribute("aria-pressed", String(on));
    playBtn.querySelector(".btn__icon").textContent = on ? "❚❚" : "▶";
    playBtn.querySelector(".btn__text").textContent = on ? "Pause" : "Play";
    npState.textContent = on ? "Now playing" : (player ? "Paused" : "Not playing");
    clearInterval(timer);
    if (on) timer = setInterval(updateTime, 500);
    updateTime();
  }

  function updateTime() {
    if (!playerReady) return;
    npTime.textContent = `${fmt(player.getCurrentTime())} / ${fmt(player.getDuration())}`;
  }

  function loadYouTubeAPI() {
    return new Promise((resolve, reject) => {
      if (window.YT && window.YT.Player) return resolve();
      window.onYouTubeIframeAPIReady = resolve;
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function showError(msg) {
    sourceError.hidden = false;
    sourceError.innerHTML =
      `${msg} <a href="https://www.youtube.com/watch?v=${CONFIG.videoId}" target="_blank" rel="noopener">Open on YouTube ↗</a>`;
  }

  async function createPlayer() {
    playBtn.disabled = true;
    playBtn.querySelector(".btn__text").textContent = "Loading…";
    source.hidden = false;
    try {
      await loadYouTubeAPI();
    } catch {
      playBtn.disabled = false;
      setPlaying(false);
      showError("Couldn't load the player (offline or blocked).");
      return;
    }
    player = new YT.Player("ytPlayer", {
      host: "https://www.youtube-nocookie.com",
      videoId: CONFIG.videoId,
      playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
      events: {
        onReady: (e) => {
          playerReady = true;
          playBtn.disabled = false;
          e.target.playVideo();
          setTimeout(() => {
            if (player.getPlayerState() !== YT.PlayerState.PLAYING) setPlaying(false);
          }, 1500);
        },
        onStateChange: (e) => {
          if (e.data === YT.PlayerState.PLAYING) setPlaying(true);
          else if (e.data === YT.PlayerState.PAUSED || e.data === YT.PlayerState.ENDED) setPlaying(false);
        },
        onError: () => {
          playBtn.disabled = false;
          setPlaying(false);
          showError("This video can't be played here.");
        },
      },
    });
  }

  playBtn.addEventListener("click", () => {
    if (!player) return createPlayer();
    if (!playerReady) return;
    const playing = player.getPlayerState() === YT.PlayerState.PLAYING;
    playing ? player.pauseVideo() : player.playVideo();
  });

  // Initial render at original resting pose
  applyTransform();

  /* =========================================================
     Section 01 — The Collection (Option 1)
     ========================================================= */
  const WORKS = [
    { index: "01 / 01", name: "Calculator", meta: "Python · / 2026", hasNotes: true },
    { index: "02 / --", name: "In Progress", meta: "Queued · / 2026", hasNotes: false },
  ];

  const worksSection = $("#works");
  const worksIndex = $("#worksIndex");
  const worksName = $("#worksName");
  const worksMeta = $("#worksMeta");
  const prevWorkBtn = $("#prevWorkBtn");
  const nextWorkBtn = $("#nextWorkBtn");
  const inspectBtn = $("#inspectBtn");
  const linerNotes = $("#linerNotes");
  const cards = Array.from(document.querySelectorAll(".project-card"));

  let activeWork = 0;

  function setActiveWork(idx) {
    activeWork = clamp(idx, 0, WORKS.length - 1);
    const item = WORKS[activeWork];

    worksIndex.textContent = item.index;
    worksName.textContent = item.name;
    worksMeta.textContent = item.meta;
    prevWorkBtn.disabled = activeWork === 0;
    nextWorkBtn.disabled = activeWork === WORKS.length - 1;

    cards.forEach((card, i) => {
      card.classList.toggle("is-active", i === activeWork);
      card.classList.toggle("is-queued", i !== activeWork);
    });

    if (!item.hasNotes) {
      linerNotes.hidden = true;
      inspectBtn.disabled = true;
      inspectBtn.setAttribute("aria-expanded", "false");
      inspectBtn.textContent = "↳ Coming soon";
    } else {
      inspectBtn.disabled = false;
      const open = !linerNotes.hidden;
      inspectBtn.setAttribute("aria-expanded", String(open));
      inspectBtn.textContent = open ? "↳ Hide liner notes" : "↳ View liner notes";
    }
  }

  function toggleLinerNotes() {
    if (!WORKS[activeWork].hasNotes) return;
    const open = linerNotes.hidden;
    linerNotes.hidden = !open;
    inspectBtn.setAttribute("aria-expanded", String(open));
    inspectBtn.textContent = open ? "↳ Hide liner notes" : "↳ View liner notes";
  }

  prevWorkBtn.addEventListener("click", () => setActiveWork(activeWork - 1));
  nextWorkBtn.addEventListener("click", () => setActiveWork(activeWork + 1));
  inspectBtn.addEventListener("click", toggleLinerNotes);

  cards.forEach((card) => {
    const idx = Number(card.dataset.index);
    card.addEventListener("click", () => {
      if (idx !== activeWork) setActiveWork(idx);
      else toggleLinerNotes();
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        card.click();
      }
    });
  });

  // Subtle scroll-linked 3D tilt on the active project card
  function updateCardTilt() {
    if (reducedMotion.matches || !worksSection) return;
    const rect = worksSection.getBoundingClientRect();
    const centerOffset = (rect.top + rect.height * 0.5 - window.innerHeight * 0.5) / window.innerHeight;
    const tilt = clamp(centerOffset * -10, -8, 8);
    worksSection.style.setProperty("--card-tilt", `${tilt.toFixed(2)}deg`);
  }
  window.addEventListener("scroll", updateCardTilt, { passive: true });
  updateCardTilt();

  // Interactive Python Calculator test pad
  const calcForm = $("#calcForm");
  const calcA = $("#calcA");
  const calcB = $("#calcB");
  const calcOp = $("#calcOp");
  const calcResult = $("#calcResult");

  function runCalculator() {
    const a = parseFloat(calcA.value);
    const b = parseFloat(calcB.value);
    const op = calcOp.value;
    if (Number.isNaN(a) || Number.isNaN(b)) {
      calcResult.textContent = "= Enter valid numbers";
      return;
    }
    let res;
    if (op === "+") res = a + b;
    else if (op === "-") res = a - b;
    else if (op === "*") res = a * b;
    else if (op === "/") res = b === 0 ? "Error: division by zero" : a / b;
    calcResult.textContent = `= ${typeof res === "number" ? Number(res.toPrecision(10)) : res}`;
  }

  calcForm.addEventListener("submit", (e) => {
    e.preventDefault();
    runCalculator();
  });
})();
