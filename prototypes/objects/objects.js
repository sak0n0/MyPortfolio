/* =========================================================
   SakDev — Interactive 3D Objects Sandbox
   1. Smooth spring grab-and-rotate physics (returns on release)
   2. Functional 3D Calculator (click keys or type on keyboard)
   3. Noodle Pack (click packet to tear open & reveal noodle top)
   4. ME Creator Pass (click card to flip front/back)
   5. Playable 3D Chrome Dino Game (running legs, cacti, score, HI)
   ========================================================= */

(() => {
  "use strict";

  const CONFIG = {
    dragSpeed: 0.42,
    keyStep: 18,
    maxTiltX: 65,
    dragSmoothing: 16,
    returnSmoothing: 5.5,
    wheelCooldown: 380,
    clickThresholdPx: 6,
  };

  const REST_POSES = [
    { x: -10, y: -18 }, // 01 Calculator
    { x: -12, y: -20 }, // 02 Noodle Pack (closed; tilts to -36 when opened)
    { x: -8,  y: -18 }, // 03 ME Pass
    { x: -14, y: -22 }, // 04 Chrome Dino Game
    { x: 54,  y: -22 }, // 05 3D Chess Board (flattens to 0,0 in 2D PLAY mode)
  ];

  const $ = (sel) => document.querySelector(sel);
  const stage = $("#stage");
  const mount = $("#objectMount");
  const models = Array.from(document.querySelectorAll(".model"));
  const slots = Array.from(document.querySelectorAll(".slot"));
  const objCounter = $("#objCounter");
  const objName = $("#objName");
  const objSub = $("#objSub");
  const prevBtn = $("#prevBtn");
  const nextBtn = $("#nextBtn");
  const flipBtn = $("#flipBtn");
  const actionBtn = $("#actionBtn");
  const soundBtn = $("#soundBtn");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* =========================================================
     0. Procedural Sound Effects (Web Audio API — zero files)
     ========================================================= */
  const SFX = (() => {
    let ctx = null;
    let master = null;
    let enabled = true;
    let noiseBuf = null;

    function ensureContext() {
      if (!enabled) return null;
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
        master = ctx.createGain();
        master.gain.value = 0.85;
        master.connect(ctx.destination);

        const len = ctx.sampleRate * 0.6;
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    // Unlock Web Audio on the very first user gesture
    ["pointerdown", "keydown", "touchstart"].forEach((evt) => {
      window.addEventListener(evt, () => ensureContext(), { capture: true, passive: true });
    });

    function withRunningCtx(fn) {
      const c = ensureContext();
      if (!c) return;
      if (c.state === "running") {
        fn(c);
      } else {
        c.resume().then(() => fn(c)).catch(() => {});
      }
    }

    function tone(type, fStart, fEnd, dur, gainVal = 0.24, delay = 0) {
      withRunningCtx((c) => {
        const t0 = c.currentTime + delay;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(fStart, t0);
        if (fEnd && fEnd !== fStart) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), t0 + dur);
        }
        const hold = Math.min(dur * 0.35, 0.025);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(gainVal, t0 + 0.003);
        g.gain.setValueAtTime(gainVal, t0 + hold);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        osc.connect(g).connect(master);
        osc.start(t0);
        osc.stop(t0 + dur + 0.015);
      });
    }

    function noise(filterType, freq, q, dur, gainVal = 0.2, delay = 0) {
      withRunningCtx((c) => {
        if (!noiseBuf) return;
        const t0 = c.currentTime + delay;
        const src = c.createBufferSource();
        src.buffer = noiseBuf;
        const flt = c.createBiquadFilter();
        flt.type = filterType;
        flt.frequency.setValueAtTime(freq, t0);
        flt.Q.setValueAtTime(q, t0);
        const g = c.createGain();
        const hold = Math.min(dur * 0.35, 0.02);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(gainVal, t0 + 0.003);
        g.gain.setValueAtTime(gainVal, t0 + hold);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        src.connect(flt).connect(g).connect(master);
        src.start(t0);
        src.stop(t0 + dur + 0.015);
      });
    }

    return {
      toggle() {
        enabled = !enabled;
        if (enabled) this.slotSwitch();
        return enabled;
      },
      grab() {
        tone("sine", 420, 260, 0.035, 0.14);
      },
      slotSwitch() {
        tone("triangle", 980, 520, 0.055, 0.24);
      },
      flip() {
        noise("bandpass", 950, 1.4, 0.14, 0.26);
        tone("triangle", 360, 190, 0.09, 0.2, 0.02);
      },
      calcKey(kind) {
        if (kind === "err") {
          tone("sawtooth", 160, 105, 0.22, 0.26);
        } else if (kind === "eq") {
          tone("triangle", 587.33, 587.33, 0.09, 0.28, 0);
          tone("triangle", 880, 880, 0.18, 0.28, 0.065);
        } else if (kind === "op") {
          noise("bandpass", 1600, 2.0, 0.03, 0.2);
          tone("triangle", 540, 210, 0.055, 0.25);
        } else {
          noise("bandpass", 2200, 2.2, 0.025, 0.18);
          tone("triangle", 780, 260, 0.045, 0.24);
        }
      },
      noodlePack(open) {
        if (open) {
          [0, 0.04, 0.085, 0.13].forEach((d, i) => {
            noise("bandpass", 1900 + i * 420, 2.2, 0.065, 0.28, d);
          });
          tone("sine", 260, 560, 0.12, 0.26, 0.14);
        } else {
          [0, 0.045].forEach((d, i) => {
            noise("bandpass", 2400 - i * 500, 2.2, 0.055, 0.24, d);
          });
          tone("triangle", 360, 160, 0.08, 0.24, 0.05);
        }
      },
      dinoJump() {
        tone("square", 185, 580, 0.12, 0.22);
      },
      dinoPoint() {
        tone("square", 987.77, 987.77, 0.085, 0.22, 0);
        tone("square", 1318.51, 1318.51, 0.2, 0.22, 0.08);
      },
      dinoCrash() {
        noise("lowpass", 700, 1.0, 0.22, 0.32);
        tone("sawtooth", 280, 65, 0.26, 0.28);
      },
      chessMove() {
        noise("bandpass", 1100, 1.8, 0.03, 0.24);
        tone("triangle", 310, 140, 0.055, 0.28);
      },
      chessCapture() {
        noise("bandpass", 1500, 1.4, 0.05, 0.3);
        tone("triangle", 420, 150, 0.06, 0.28);
        tone("triangle", 250, 110, 0.075, 0.26, 0.045);
      },
      chessCheck() {
        tone("triangle", 659.25, 659.25, 0.08, 0.26, 0);
        tone("triangle", 880, 880, 0.16, 0.28, 0.07);
      },
    };
  })();

  soundBtn.addEventListener("click", () => {
    const on = SFX.toggle();
    soundBtn.setAttribute("aria-pressed", String(on));
    soundBtn.textContent = on ? "Sound: On" : "Sound: Off";
  });

  /* =========================================================
     1. Voxel Generator (Chrome Dino & Cacti)
     ========================================================= */
  function buildVoxelModel(container, grid, size, depth, classMap, rowOffset = 0) {
    const height = grid.length * size;
    const width = grid[0].length * size;
    if (!container.style.width) container.style.width = `${width}px`;
    if (!container.style.height && rowOffset === 0) container.style.height = `${height}px`;

    const frag = document.createDocumentFragment();

    grid.forEach((row, r) => {
      let c = 0;
      while (c < row.length) {
        const ch = row[c];
        if (ch === "." || !classMap[ch]) {
          c++;
          continue;
        }
        let run = 1;
        while (c + run < row.length && row[c + run] === ch) run++;

        const vx = document.createElement("div");
        vx.className = `vx ${classMap[ch]}`;
        vx.style.left = `${c * size}px`;
        vx.style.top = `${(r + rowOffset) * size}px`;

        const box = document.createElement("div");
        box.className = "box";
        box.style.setProperty("--w", `${run * size}px`);
        box.style.setProperty("--h", `${size}px`);
        box.style.setProperty("--d", `${depth}px`);

        ["front", "back", "right", "left", "top", "bottom"].forEach((face) => {
          const f = document.createElement("div");
          f.className = `box__face box__face--${face}`;
          box.appendChild(f);
        });

        vx.appendChild(box);
        frag.appendChild(vx);
        c += run;
      }
    });

    container.appendChild(frag);
  }

  const DINO_BODY = [
    "........########",
    ".......####E####",
    ".......#########",
    ".......#####....",
    ".......########.",
    "......######....",
    "#.....########..",
    "#....########.#.",
    "##..#########...",
    "#############...",
    ".############...",
    "..##########....",
    "...########.....",
  ];
  const DINO_LEGS_A = [
    "....##..##......",
    "....##...##.....",
    "....###.........",
  ];
  const DINO_LEGS_B = [
    "....##..##......",
    ".....##.##......",
    "........###.....",
  ];

  const CACTUS_TALL = [
    "....##...",
    "....##...",
    ".##.##...",
    ".##.##.##",
    ".##.##.##",
    ".#####.##",
    "....#####",
    "....##...",
    "....##...",
    "....##...",
    "....##...",
  ];
  const CACTUS_DOUBLE = [
    "..##...##..",
    "..##...##..",
    "#.##.#.##.#",
    "#.##.#.##.#",
    "####.####.#",
    "..##...####",
    "..##...##..",
    "..##...##..",
    "..##...##..",
  ];

  const dinoBodyEl = $("#dinoBody");
  const dinoLegsA = $("#dinoLegsA");
  const dinoLegsB = $("#dinoLegsB");
  buildVoxelModel(dinoBodyEl, DINO_BODY, 5, 20, { "#": "vx--bone", E: "vx--eye" });
  buildVoxelModel(dinoLegsA, DINO_LEGS_A, 5, 20, { "#": "vx--bone" }, 13);
  buildVoxelModel(dinoLegsB, DINO_LEGS_B, 5, 20, { "#": "vx--bone" }, 13);

  const cactusAEl = $("#cactusA");
  const cactusBEl = $("#cactusB");
  buildVoxelModel(cactusAEl, CACTUS_TALL, 4, 16, { "#": "vx--cactus" });
  buildVoxelModel(cactusBEl, CACTUS_DOUBLE, 4, 16, { "#": "vx--cactus" });

  /* =========================================================
     2. Smooth Grab-and-Rotate Spring Physics
     ========================================================= */
  let activeIndex = 0;
  let noodleOpen = false;
  let chessPlaying = false;

  const state = {
    rotX: REST_POSES[0].x,
    rotY: REST_POSES[0].y,
    targetX: REST_POSES[0].x,
    targetY: REST_POSES[0].y,
    flipped: false,
    dragging: false,
    startX: 0,
    startY: 0,
    movedMax: 0,
    dragBaseX: 0,
    dragBaseY: 0,
    rafId: null,
    lastTime: 0,
  };

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  function getRestPose() {
    if (activeIndex === 4 && chessPlaying) {
      return { x: 0, y: 0 };
    }
    const base = REST_POSES[activeIndex] || { x: -10, y: -18 };
    const x = activeIndex === 1 && noodleOpen ? -36 : base.x;
    return {
      x,
      y: state.flipped ? 180 - base.y : base.y,
    };
  }

  function applyTransform() {
    mount.style.transform =
      `rotateX(${state.rotX.toFixed(3)}deg) rotateY(${state.rotY.toFixed(3)}deg)`;
  }

  function step(now) {
    const dt = Math.min((now - state.lastTime) / 1000, 0.064);
    state.lastTime = now;

    if (!state.dragging) {
      const rest = getRestPose();
      state.targetX = rest.x;
      state.targetY = rest.y;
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

  mount.addEventListener("pointerdown", (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (activeIndex === 4 && chessPlaying) return; // locked flat in 2D play mode
    const allowChessDrag = activeIndex === 4 && !chessPlaying && e.target.closest(".sq");
    if (e.target.closest("button, a") && !allowChessDrag) return; // let buttons click cleanly

    SFX.grab();
    state.dragging = true;
    state.startX = e.clientX;
    state.startY = e.clientY;
    state.movedMax = 0;
    state.dragBaseX = state.rotX;
    state.dragBaseY = state.rotY;
    state.targetX = state.rotX;
    state.targetY = state.rotY;
    mount.setPointerCapture(e.pointerId);
    wake();
  });

  mount.addEventListener("pointermove", (e) => {
    if (!state.dragging) return;
    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;
    state.movedMax = Math.max(state.movedMax, Math.hypot(dx, dy));
    state.targetY = state.dragBaseY + dx * CONFIG.dragSpeed;
    state.targetX = clamp(
      state.dragBaseX - dy * CONFIG.dragSpeed,
      -CONFIG.maxTiltX,
      CONFIG.maxTiltX
    );
    wake();
  });

  function handleObjectClick(target) {
    if (activeIndex === 1 && target.closest("#noodlePack")) {
      toggleNoodlePack();
    } else if (activeIndex === 2 && target.closest("#mePass")) {
      flipObject();
    } else if (activeIndex === 3 && target.closest("#dinoScene")) {
      dinoJumpOrStart();
    }
  }

  function endDrag(e) {
    if (!state.dragging) return;
    state.dragging = false;
    const wasClick = e && e.type === "pointerup" && state.movedMax < CONFIG.clickThresholdPx;
    const rest = getRestPose();
    const diff = ((state.rotY - rest.y + 180) % 360 + 360) % 360 - 180;
    state.rotY = rest.y + diff;
    state.targetX = rest.x;
    state.targetY = rest.y;
    wake();
    if (wasClick) handleObjectClick(e.target);
  }

  mount.addEventListener("pointerup", endDrag);
  mount.addEventListener("pointercancel", () => endDrag(null));
  mount.addEventListener("lostpointercapture", () => endDrag(null));

  /* =========================================================
     3. Working 3D Calculator (Slot 01)
     ========================================================= */
  const calcExprEl = $("#calcExpr");
  const calcValEl = $("#calcVal");
  const calcKeys = Array.from(document.querySelectorAll(".calc-keys .key"));
  const OP_SYMBOL = { "+": "+", "-": "−", "*": "×", "/": "÷" };

  const calc = {
    display: "0",
    prev: null,
    op: null,
    fresh: false,
    expr: "READY",
  };

  function formatNum(n) {
    if (!isFinite(n)) return "ERR";
    const rounded = Number(n.toPrecision(10));
    return String(rounded).slice(0, 12);
  }

  function compute(a, b, op) {
    if (op === "+") return a + b;
    if (op === "-") return a - b;
    if (op === "*") return a * b;
    if (op === "/") return b === 0 ? NaN : a / b;
    return b;
  }

  function renderCalc() {
    calcValEl.textContent = calc.display;
    calcExprEl.textContent = calc.expr;
  }

  function pressCalcKey(val) {
    if (calc.display === "ERR" && val !== "clear") {
      calc.display = "0";
      calc.prev = null;
      calc.op = null;
      calc.expr = "READY";
    }

    if (val === "clear") {
      calc.display = "0";
      calc.prev = null;
      calc.op = null;
      calc.fresh = false;
      calc.expr = "READY";
    } else if (val === "back") {
      if (calc.fresh) {
        calc.display = "0";
        calc.fresh = false;
      } else {
        calc.display = calc.display.length > 1 ? calc.display.slice(0, -1) : "0";
      }
    } else if (val === "percent") {
      const n = parseFloat(calc.display);
      calc.display = formatNum(n / 100);
      calc.fresh = true;
    } else if (val >= "0" && val <= "9") {
      if (calc.fresh || calc.display === "0") {
        calc.display = val;
        calc.fresh = false;
      } else if (calc.display.length < 12) {
        calc.display += val;
      }
    } else if (val === ".") {
      if (calc.fresh) {
        calc.display = "0.";
        calc.fresh = false;
      } else if (!calc.display.includes(".")) {
        calc.display += ".";
      }
    } else if (val in OP_SYMBOL) {
      const curr = parseFloat(calc.display);
      if (calc.prev !== null && calc.op && !calc.fresh) {
        const res = compute(calc.prev, curr, calc.op);
        calc.display = formatNum(res);
        calc.prev = isFinite(res) ? res : null;
      } else {
        calc.prev = curr;
      }
      calc.op = val;
      calc.fresh = true;
      calc.expr = calc.prev === null ? "ERR" : `${formatNum(calc.prev)} ${OP_SYMBOL[val]}`;
    } else if (val === "=") {
      if (calc.op && calc.prev !== null) {
        const curr = parseFloat(calc.display);
        const res = compute(calc.prev, curr, calc.op);
        calc.expr = `${formatNum(calc.prev)} ${OP_SYMBOL[calc.op]} ${formatNum(curr)} =`;
        calc.display = formatNum(res);
        calc.prev = null;
        calc.op = null;
        calc.fresh = true;
      }
    }
    if (calc.display === "ERR") SFX.calcKey("err");
    else if (val === "=") SFX.calcKey("eq");
    else if (val in OP_SYMBOL || val === "clear" || val === "back" || val === "percent") SFX.calcKey("op");
    else SFX.calcKey("digit");
    renderCalc();
  }

  calcKeys.forEach((btn) => {
    btn.addEventListener("click", () => pressCalcKey(btn.dataset.calc));
  });

  /* =========================================================
     4. Noodle Pack Toggle (Slot 02)
     ========================================================= */
  const noodleModel = $(".model--noodles");
  const noodleStateLabel = $("#noodleStateLabel");

  function toggleNoodlePack(forceState) {
    noodleOpen = typeof forceState === "boolean" ? forceState : !noodleOpen;
    SFX.noodlePack(noodleOpen);
    noodleModel.classList.toggle("is-open", noodleOpen);
    noodleStateLabel.textContent = noodleOpen ? "OPEN — CLICK TO SEAL" : "CLICK TO OPEN";
    if (activeIndex === 1) {
      actionBtn.textContent = noodleOpen ? "Seal Pack" : "Open Pack";
      wake();
    }
  }

  /* =========================================================
     5. Playable 3D Chrome Dino Game (Slot 04)
     ========================================================= */
  const dinoActor = $("#dinoActor");
  const dinoStatus = $("#dinoStatus");
  const dinoScoreEl = $("#dinoScore");
  const dinoHiEl = $("#dinoHi");
  const groundTop = $("#groundTop");

  let hiScore = 0;
  try {
    hiScore = Number(localStorage.getItem("sakdev_dino_hi") || 0);
  } catch { /* ignore storage restrictions */ }

  const game = {
    mode: "idle", // idle | running | gameover
    rafId: null,
    lastTime: 0,
    dinoY: 0,
    velY: 0,
    score: 0,
    speed: 175,
    groundX: 0,
    legTimer: 0,
    legFrame: false,
    obstacles: [
      { el: cactusAEl, x: 310, w: 36, h: 44, active: false },
      { el: cactusBEl, x: 480, w: 44, h: 36, active: false },
    ],
    spawnCooldown: 0.4,
  };

  const pad5 = (n) => String(Math.floor(n)).padStart(5, "0");

  function updateDinoHUD() {
    dinoScoreEl.textContent = pad5(game.score);
    dinoHiEl.textContent = `HI ${pad5(hiScore)}`;
  }

  function resetDinoGame() {
    game.mode = "running";
    game.dinoY = 0;
    game.velY = 0;
    game.score = 0;
    game.speed = 175;
    game.spawnCooldown = 0.25;
    game.obstacles.forEach((o, i) => {
      o.active = i === 0;
      o.x = 290;
      o.el.hidden = !o.active;
      o.el.style.opacity = "0";
    });
    dinoActor.style.transform = "translate3d(0, 0, 0)";
    dinoStatus.hidden = true;
    actionBtn.textContent = "Jump (Space)";
    updateDinoHUD();
    game.lastTime = performance.now();
    cancelAnimationFrame(game.rafId);
    game.rafId = requestAnimationFrame(stepDinoGame);
  }

  function stopDinoGame() {
    cancelAnimationFrame(game.rafId);
    game.rafId = null;
    if (game.mode === "running") {
      game.mode = "idle";
      dinoStatus.textContent = "PRESS SPACE OR CLICK TO RUN";
      dinoStatus.hidden = false;
      actionBtn.textContent = "Start / Jump";
    }
  }

  function dinoJumpOrStart() {
    if (activeIndex !== 3) return;
    if (game.mode === "idle" || game.mode === "gameover") {
      SFX.dinoJump();
      resetDinoGame();
      return;
    }
    if (game.mode === "running" && game.dinoY <= 1) {
      game.velY = 540;
      SFX.dinoJump();
    }
  }

  function stepDinoGame(now) {
    if (game.mode !== "running" || activeIndex !== 3) return;
    const dt = Math.min((now - game.lastTime) / 1000, 0.05);
    game.lastTime = now;

    // Jump physics
    if (game.dinoY > 0 || game.velY > 0) {
      game.dinoY += game.velY * dt;
      game.velY -= 1520 * dt;
      if (game.dinoY <= 0) {
        game.dinoY = 0;
        game.velY = 0;
      }
    }
    dinoActor.style.transform = `translate3d(0, ${(-game.dinoY).toFixed(1)}px, 0)`;

    // Running leg toggle on ground
    if (game.dinoY <= 1) {
      game.legTimer += dt;
      if (game.legTimer > 0.1) {
        game.legTimer = 0;
        game.legFrame = !game.legFrame;
        dinoLegsA.hidden = game.legFrame;
        dinoLegsB.hidden = !game.legFrame;
      }
    } else {
      dinoLegsA.hidden = false;
      dinoLegsB.hidden = true;
    }

    // Track dashes & speed ramp
    game.speed = Math.min(340, 175 + game.score * 0.16);
    game.groundX = (game.groundX - game.speed * dt) % 26;
    groundTop.style.backgroundPositionX = `${game.groundX.toFixed(1)}px`;

    // Score & 100-point milestone chime
    const prevHundred = Math.floor(game.score / 100);
    game.score += dt * 12;
    if (Math.floor(game.score / 100) > prevHundred) {
      SFX.dinoPoint();
    }
    if (game.score > hiScore) {
      hiScore = Math.floor(game.score);
    }
    updateDinoHUD();

    // Spawn / move obstacles
    game.spawnCooldown -= dt;
    if (game.spawnCooldown <= 0) {
      const free = game.obstacles.find((o) => !o.active);
      if (free) {
        free.active = true;
        free.x = 286;
        free.el.hidden = false;
        game.spawnCooldown = 1.0 + Math.random() * 0.8;
      }
    }

    // Dino hitbox (x: 26 + padding, height 72)
    const dLeft = 36;
    const dRight = 72;

    for (const o of game.obstacles) {
      if (!o.active) continue;
      o.x -= game.speed * dt;
      if (o.x < -30) {
        o.active = false;
        o.el.hidden = true;
        continue;
      }

      // Smooth fade/scale at edges of the 300px 3D ground slab
      let vis = 1;
      if (o.x > 255) vis = clamp((286 - o.x) / 31, 0, 1);
      else if (o.x < 12) vis = clamp((o.x + 18) / 30, 0, 1);
      o.el.style.opacity = vis.toFixed(2);
      o.el.style.transform = `translate3d(${o.x.toFixed(1)}px, 0, 0) scale(${(0.75 + vis * 0.25).toFixed(2)})`;

      // AABB collision
      const cLeft = o.x + 6;
      const cRight = o.x + o.w - 6;
      const cTop = o.h - 6;
      if (dRight > cLeft && dLeft < cRight && game.dinoY < cTop) {
        game.mode = "gameover";
        SFX.dinoCrash();
        try { localStorage.setItem("sakdev_dino_hi", String(hiScore)); } catch {}
        dinoStatus.textContent = "GAME OVER — CLICK OR SPACE TO RETRY";
        dinoStatus.hidden = false;
        actionBtn.textContent = "Retry (Space)";
        updateDinoHUD();
        return;
      }
    }

    game.rafId = requestAnimationFrame(stepDinoGame);
  }

  updateDinoHUD();

  /* =========================================================
     5B. 3D Chess Board + Orbiting Pieces + Legal 2D Chess Game (Slot 05)
     ========================================================= */
  const chessModel = $("#chessModel");
  const chessGrid = $("#chessGrid");
  const chessOrbit = $("#chessOrbit");
  const chessHud = $("#chessHud");
  const chessStatus = $("#chessStatus");
  const chessResetBtn = $("#chessResetBtn");

  const PIECE_GLYPH = {
    w: { K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙" },
    b: { K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞", P: "♟" },
  };
  const PIECE_NAME = { K: "King", Q: "Queen", R: "Rook", B: "Bishop", N: "Knight", P: "Pawn" };
  const FILES = "abcdefgh";

  // Crisp Neo-style 2D SVG piece silhouettes (styled via CSS --p-fill / --p-shade / --p-stroke)
  const PIECE_SVG = {
    P: `<svg viewBox="0 0 45 45" class="chess-piece chess-piece--%C%" aria-hidden="true">
      <path d="M22.5 8.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z" fill="var(--p-fill)" stroke="var(--p-stroke)" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M16.5 21.5h12c0 1.4-.9 2.3-2 2.7 1.4 3.4 3.4 6.1 5.8 7.8.9.7 1.4 1.8 1.4 3v2H11.3v-2c0-1.2.5-2.3 1.4-3 2.4-1.7 4.4-4.4 5.8-7.8-1.1-.4-2-1.3-2-2.7z" fill="var(--p-fill)" stroke="var(--p-stroke)" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M22.5 9.6a4.4 4.4 0 0 1 0 8.8c1.5-.8 2.2-2.4 2.2-4.4s-.7-3.6-2.2-4.4zm2.4 15.1c1 3.2 2.8 5.8 5 7.5.7.5 1.1 1.3 1.1 2.2v1.4h-3.8v-1.4c0-1-.4-1.9-1.1-2.5-1.5-1.5-2.6-4.1-3-7.2h1.8z" fill="var(--p-shade)" opacity="0.75"/>
      <path d="M11.3 37h22.4" stroke="var(--p-stroke)" stroke-width="2.1" stroke-linecap="round"/>
    </svg>`,

    R: `<svg viewBox="0 0 45 45" class="chess-piece chess-piece--%C%" aria-hidden="true">
      <path d="M13 10.5h4.2v3.2h3.2v-3.2h4.2v3.2h3.2v-3.2H32v7.2l-2.6 2.3v10.2l2.8 2.5V37H12.8v-4.3l2.8-2.5V20L13 17.7v-7.2z" fill="var(--p-fill)" stroke="var(--p-stroke)" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M29.4 10.5H32v7.2l-2.6 2.3v10.2l2.8 2.5V37h-4.5v-4.3l-2.1-2.5V20l2-2.3v-7.2h1.8z" fill="var(--p-shade)" opacity="0.75"/>
      <path d="M15.6 20h13.8M15.6 30.2h13.8M12.8 33.4h19.4" stroke="var(--p-stroke)" stroke-width="1.9" stroke-linecap="round"/>
    </svg>`,

    N: `<svg viewBox="0 0 45 45" class="chess-piece chess-piece--%C%" aria-hidden="true">
      <path d="M13.5 37v-3.8l3.1-2.7c.7-2.6.2-5.4-1.5-7.4l-.8-.9c-1.5.7-3.4.3-4.3-1-.9-1.2-.7-2.9.4-3.9l4.3-4.1c1.3-1.2 2.4-2.8 3-4.5l.6-1.8 2.7 1.7c2.4-.2 4.8.4 6.8 1.9 3.6 2.7 5.7 7.1 5.7 12.2v8.2l1.8 2.3V37H13.5z" fill="var(--p-fill)" stroke="var(--p-stroke)" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M23.5 9.8c3.9 1.6 7.5 6.3 7.5 12.8v8.4l1.6 2.2v2.6h-5.2v-2.6l-.8-2.2V22.5c0-5-1.4-9.5-3.1-12.7z" fill="var(--p-shade)" opacity="0.75"/>
      <circle cx="16.8" cy="15.2" r="1.4" fill="var(--p-detail)"/>
      <path d="M13.5 33.4h21.8" stroke="var(--p-stroke)" stroke-width="1.9" stroke-linecap="round"/>
    </svg>`,

    B: `<svg viewBox="0 0 45 45" class="chess-piece chess-piece--%C%" aria-hidden="true">
      <circle cx="22.5" cy="8.5" r="2.5" fill="var(--p-fill)" stroke="var(--p-stroke)" stroke-width="2"/>
      <path d="M22.5 11.2c-5.4 3.4-8.2 8.2-6.8 13.8.5 1.9 1.6 3.5 3 4.6l-1.3 3.2-4.2 1.8V37h18.6v-2.4l-4.2-1.8-1.3-3.2c1.4-1.1 2.5-2.7 3-4.6 1.4-5.6-1.4-10.4-6.8-13.8z" fill="var(--p-fill)" stroke="var(--p-stroke)" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M22.5 12.2c3.8 3.2 5.4 7.4 4.2 12.3-.4 1.6-1.3 3-2.5 4l1.2 4.3 3.4 1.6v1.4h-4.4l-.8-1.6-1-4.6c1.1-1.3 1.7-3 1.8-5.1.1-4.5-.6-8.6-1.9-12.3z" fill="var(--p-shade)" opacity="0.75"/>
      <path d="M19.5 18.2l5.8 5.2M18.2 29.6h8.6M13.2 34.4h18.6" stroke="var(--p-stroke)" stroke-width="1.9" stroke-linecap="round"/>
    </svg>`,

    Q: `<svg viewBox="0 0 45 45" class="chess-piece chess-piece--%C%" aria-hidden="true">
      <circle cx="9.5" cy="14" r="2.2" fill="var(--p-fill)" stroke="var(--p-stroke)" stroke-width="1.9"/>
      <circle cx="16" cy="10.5" r="2.2" fill="var(--p-fill)" stroke="var(--p-stroke)" stroke-width="1.9"/>
      <circle cx="22.5" cy="9" r="2.3" fill="var(--p-fill)" stroke="var(--p-stroke)" stroke-width="1.9"/>
      <circle cx="29" cy="10.5" r="2.2" fill="var(--p-fill)" stroke="var(--p-stroke)" stroke-width="1.9"/>
      <circle cx="35.5" cy="14" r="2.2" fill="var(--p-fill)" stroke="var(--p-stroke)" stroke-width="1.9"/>
      <path d="M10.2 16.2l5.1 9.5 1.3-13 5.9 12.2 5.9-12.2 1.3 13 5.1-9.5-3.4 15.3v5.5H13.6v-5.5l-3.4-15.3z" fill="var(--p-fill)" stroke="var(--p-stroke)" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M33.2 18l-3 13.5v4.3h-4.6v-4.3l2.1-15.5 2.5 9.8L33.2 18z" fill="var(--p-shade)" opacity="0.75"/>
      <path d="M13.6 31.5h17.8M13.6 34.5h17.8" stroke="var(--p-stroke)" stroke-width="1.9" stroke-linecap="round"/>
    </svg>`,

    K: `<svg viewBox="0 0 45 45" class="chess-piece chess-piece--%C%" aria-hidden="true">
      <path d="M22.5 7v7.5M19 10.5h7" stroke="var(--p-stroke)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M22.5 14.8c-1.8 0-3.3 1.1-3.9 2.7-2.2-1.8-5.7-1.6-7.6.7-2.1 2.5-1.5 6.3 1.1 8.4l2.1 4.9V37h16.6v-5.5l2.1-4.9c2.6-2.1 3.2-5.9 1.1-8.4-1.9-2.3-5.4-2.5-7.6-.7-.6-1.6-2.1-2.7-3.9-2.7z" fill="var(--p-fill)" stroke="var(--p-stroke)" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M26.6 17.5c1.8-1.4 4.5-1.1 6 .7 1.7 2 1.2 5-1 6.7l-1.9 4.6v6.3h-4.2v-6.3l1.2-5.5c.8-2.4.6-4.7-.1-6.5z" fill="var(--p-shade)" opacity="0.75"/>
      <path d="M14.2 31.5h16.6M14.2 34.5h16.6" stroke="var(--p-stroke)" stroke-width="1.9" stroke-linecap="round"/>
    </svg>`,
  };

  /* ---------- 3D chess pieces (real geometry) orbiting like an asteroid belt ---------- */
  const P3_PALETTE = {
    w: { h: 40, s: 16, lMin: 52, lMax: 95 },  // ivory
    b: { h: 8,  s: 70, lMin: 26, lMax: 62 },  // vermilion
  };
  const LIGHT_ANG = (-40 * Math.PI) / 180;

  function p3Shade(col, t) {
    const p = P3_PALETTE[col];
    const l = p.lMin + (p.lMax - p.lMin) * clamp(t, 0, 1);
    return `hsl(${p.h} ${p.s}% ${l.toFixed(1)}%)`;
  }

  function p3El(cls, parent) {
    const d = document.createElement("div");
    d.className = cls;
    parent.appendChild(d);
    return d;
  }

  function p3Place(node, w, h, transform) {
    node.style.width = `${w}px`;
    node.style.height = `${h}px`;
    node.style.left = `${-w / 2}px`;
    node.style.top = `${-h / 2}px`;
    node.style.transform = transform;
  }

  // Lathe-style cylinder (n flat slats) with optional caps & crown/crenel clipping
  function p3Cylinder(root, col, { r, h, y, sides = 8, top = true, bottom = true, clip = null, clipAlt = null }) {
    const g = p3El("p3", root);
    g.style.transform = `translateY(${y}px)`;
    const w = 2 * r * Math.tan(Math.PI / sides) + 0.6; // slight overlap hides seams
    const open = Boolean(clip || clipAlt);
    for (let i = 0; i < sides; i++) {
      const ang = (i * 360) / sides;
      const f = p3El(open ? "p3-face p3-face--open" : "p3-face", g);
      p3Place(f, w, h, `rotateY(${ang}deg) translateZ(${r}px)`);
      const lit = 0.5 + 0.5 * Math.cos((ang * Math.PI) / 180 - LIGHT_ANG);
      f.style.background = p3Shade(col, 0.12 + lit * 0.78);
      const cp = clipAlt && i % 2 ? clipAlt : clip;
      if (cp) f.style.clipPath = cp;
    }
    const capD = 2 * r * 1.05;
    if (top) {
      const cap = p3El("p3-cap", g);
      p3Place(cap, capD, capD, `translateY(${-h / 2}px) rotateX(90deg)`);
      cap.style.background = p3Shade(col, 0.96);
    }
    if (bottom) {
      const cap = p3El("p3-cap", g);
      p3Place(cap, capD, capD, `translateY(${h / 2}px) rotateX(90deg)`);
      cap.style.background = p3Shade(col, 0.08);
    }
    return g;
  }

  // Sphere approximated by intersecting shaded discs
  function p3Ball(root, col, { r, y, sy = 1 }) {
    const g = p3El("p3", root);
    g.style.transform = `translateY(${y}px) scaleY(${sy})`;
    const fill = `radial-gradient(circle at 36% 30%, ${p3Shade(col, 1)}, ${p3Shade(col, 0.5)} 58%, ${p3Shade(col, 0.12)})`;
    [0, 60, 120].forEach((a) => {
      const d = p3El("p3-disc", g);
      p3Place(d, 2 * r, 2 * r, `rotateY(${a}deg)`);
      d.style.background = fill;
    });
    const eq = p3El("p3-disc", g);
    p3Place(eq, 2 * r, 2 * r, "rotateX(90deg)");
    eq.style.background = fill;
    return g;
  }

  // Rectangular block (knight head, king cross)
  function p3Box(root, col, { w, h, d, x = 0, y = 0, z = 0, rz = 0 }) {
    const g = p3El("p3", root);
    g.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateZ(${rz}deg)`;
    [
      [w, h, `translateZ(${d / 2}px)`, 0.8],
      [w, h, `rotateY(180deg) translateZ(${d / 2}px)`, 0.32],
      [d, h, `rotateY(90deg) translateZ(${w / 2}px)`, 0.58],
      [d, h, `rotateY(-90deg) translateZ(${w / 2}px)`, 0.45],
      [w, d, `rotateX(90deg) translateZ(${h / 2}px)`, 0.96],
      [w, d, `rotateX(-90deg) translateZ(${h / 2}px)`, 0.16],
    ].forEach(([fw, fh, tr, t]) => {
      const f = p3El("p3-face", g);
      p3Place(f, fw, fh, tr);
      f.style.background = p3Shade(col, t);
    });
    return g;
  }

  const CROWN_CLIP = "polygon(0 100%, 0 42%, 50% 0, 100% 42%, 100% 100%)";
  const CRENEL_CLIP = "polygon(0 46%, 100% 46%, 100% 100%, 0 100%)";

  // Piece blueprints — built upright along -Y, base at y = 0. Returns total height.
  const PIECE_BUILDERS = {
    P(g, c) {
      p3Cylinder(g, c, { r: 10, h: 5, y: -2.5 });
      p3Cylinder(g, c, { r: 5, h: 15, y: -12.5 });
      p3Cylinder(g, c, { r: 7.5, h: 2.5, y: -21, sides: 6 });
      p3Ball(g, c, { r: 6.5, y: -28 });
      return 35;
    },
    R(g, c) {
      p3Cylinder(g, c, { r: 11, h: 5, y: -2.5 });
      p3Cylinder(g, c, { r: 7, h: 22, y: -16 });
      p3Cylinder(g, c, { r: 9.5, h: 8, y: -31, top: false, clipAlt: CRENEL_CLIP });
      const floor = p3El("p3-cap", g);
      p3Place(floor, 19, 19, "translateY(-31.3px) rotateX(90deg)");
      floor.style.background = p3Shade(c, 0.7);
      return 35;
    },
    N(g, c) {
      p3Cylinder(g, c, { r: 11, h: 5, y: -2.5 });
      p3Cylinder(g, c, { r: 7.5, h: 6, y: -8 });
      p3Box(g, c, { w: 12, h: 20, d: 10, x: 1, y: -21, rz: -12 });
      p3Box(g, c, { w: 20, h: 9, d: 9, x: -5, y: -32, rz: -22 });
      p3Box(g, c, { w: 3.5, h: 6, d: 3, x: 3, y: -39, z: 2.6, rz: 8 });
      p3Box(g, c, { w: 3.5, h: 6, d: 3, x: 3, y: -39, z: -2.6, rz: 8 });
      return 42;
    },
    B(g, c) {
      p3Cylinder(g, c, { r: 10.5, h: 5, y: -2.5 });
      p3Cylinder(g, c, { r: 5, h: 17, y: -13.5 });
      p3Cylinder(g, c, { r: 7.5, h: 2.5, y: -23, sides: 6 });
      p3Ball(g, c, { r: 6.5, y: -32, sy: 1.35 });
      p3Ball(g, c, { r: 2.3, y: -42.5 });
      return 45;
    },
    Q(g, c) {
      p3Cylinder(g, c, { r: 11.5, h: 5, y: -2.5 });
      p3Cylinder(g, c, { r: 6, h: 23, y: -16.5 });
      p3Cylinder(g, c, { r: 8, h: 2.5, y: -29, sides: 6 });
      p3Cylinder(g, c, { r: 8.5, h: 8, y: -34.3, top: false, clip: CROWN_CLIP, sides: 10 });
      p3Ball(g, c, { r: 3.2, y: -39 });
      return 42;
    },
    K(g, c) {
      p3Cylinder(g, c, { r: 11.5, h: 5, y: -2.5 });
      p3Cylinder(g, c, { r: 6.5, h: 25, y: -17.5 });
      p3Cylinder(g, c, { r: 8.5, h: 2.5, y: -31, sides: 6 });
      p3Cylinder(g, c, { r: 7, h: 6, y: -35.2 });
      p3Box(g, c, { w: 3.6, h: 12, d: 3.6, y: -44 });
      p3Box(g, c, { w: 10, h: 3.6, d: 3.6, y: -45 });
      return 50;
    },
  };

  // Belt layout: radius / height / start angle vary per piece so it reads as loose debris
  const BELT = [
    { c: "w", t: "K", r: 204, z:   6, a0:   0, s: 1.0  },
    { c: "b", t: "P", r: 218, z: -16, a0:  28, s: 0.9  },
    { c: "w", t: "N", r: 200, z:  22, a0:  59, s: 0.95 },
    { c: "b", t: "Q", r: 224, z:  -4, a0:  91, s: 1.0  },
    { c: "w", t: "P", r: 206, z: -20, a0: 119, s: 0.9  },
    { c: "b", t: "R", r: 214, z:  14, a0: 148, s: 0.95 },
    { c: "w", t: "B", r: 210, z:  -8, a0: 178, s: 0.95 },
    { c: "b", t: "K", r: 200, z:  20, a0: 207, s: 1.0  },
    { c: "w", t: "R", r: 222, z:   2, a0: 237, s: 0.95 },
    { c: "b", t: "N", r: 204, z: -18, a0: 268, s: 0.95 },
    { c: "w", t: "Q", r: 216, z:  12, a0: 297, s: 1.0  },
    { c: "b", t: "B", r: 208, z:  -6, a0: 328, s: 0.95 },
  ];

  BELT.forEach((p, i) => {
    const orbit = p3El("rock-orbit", chessOrbit);
    // Kepler-ish: outer rocks travel slower
    orbit.style.setProperty("--a0", `${p.a0}deg`);
    orbit.style.setProperty("--period", `${(24 * Math.pow(p.r / 200, 1.5)).toFixed(2)}s`);

    const pos = p3El("rock-pos", orbit);
    pos.style.setProperty("--r", `${p.r}px`);
    pos.style.setProperty("--z", `${p.z}px`);

    const tumble = p3El("rock-tumble", pos);
    tumble.style.setProperty("--ax", (Math.sin(i * 1.7) || 0.3).toFixed(3));
    tumble.style.setProperty("--ay", Math.cos(i * 2.3).toFixed(3));
    tumble.style.setProperty("--az", (0.35 + 0.3 * Math.sin(i * 0.9)).toFixed(3));
    tumble.style.setProperty("--t0", `${(i * 47) % 360}deg`);
    tumble.style.setProperty("--tperiod", `${9 + ((i * 37) % 8)}s`);
    tumble.style.setProperty("--tdir", i % 2 ? "reverse" : "normal");

    const piece = p3El("piece3d", tumble);
    const height = PIECE_BUILDERS[p.t](piece, p.c);
    piece.style.transform = `scale(${p.s}) translateY(${height / 2}px)`; // center on tumble pivot
  });

  const chess = {
    board: [],
    turn: "w",
    selected: null,      // { r, c }
    legal: [],           // array of legal moves for selected piece
    epTarget: null,      // { r, c } en passant capture square
    lastMove: null,      // { fr, fc, tr, tc }
    gameOver: false,
    note: "",
  };

  function createInitialBoard() {
    const back = ["R", "N", "B", "Q", "K", "B", "N", "R"];
    const b = Array.from({ length: 8 }, () => Array(8).fill(null));
    for (let c = 0; c < 8; c++) {
      b[0][c] = { c: "b", t: back[c], moved: false };
      b[1][c] = { c: "b", t: "P", moved: false };
      b[6][c] = { c: "w", t: "P", moved: false };
      b[7][c] = { c: "w", t: back[c], moved: false };
    }
    return b;
  }

  function cloneBoard(b) {
    return b.map((row) => row.map((p) => (p ? { ...p } : null)));
  }

  const inBounds = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  const enemy = (color) => (color === "w" ? "b" : "w");

  function findKing(b, color) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = b[r][c];
        if (p && p.c === color && p.t === "K") return { r, c };
      }
    }
    return null;
  }

  function isSquareAttacked(b, tr, tc, byColor) {
    // Pawn attacks
    const pawnDir = byColor === "w" ? 1 : -1;
    for (const dc of [-1, 1]) {
      const pr = tr + pawnDir;
      const pc = tc + dc;
      if (inBounds(pr, pc)) {
        const p = b[pr][pc];
        if (p && p.c === byColor && p.t === "P") return true;
      }
    }
    // Knight attacks
    const kn = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    for (const [dr, dc] of kn) {
      const nr = tr + dr, nc = tc + dc;
      if (inBounds(nr, nc)) {
        const p = b[nr][nc];
        if (p && p.c === byColor && p.t === "N") return true;
      }
    }
    // King attacks
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = tr + dr, nc = tc + dc;
        if (inBounds(nr, nc)) {
          const p = b[nr][nc];
          if (p && p.c === byColor && p.t === "K") return true;
        }
      }
    }
    // Orthogonal (Rook / Queen)
    for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      let nr = tr + dr, nc = tc + dc;
      while (inBounds(nr, nc)) {
        const p = b[nr][nc];
        if (p) {
          if (p.c === byColor && (p.t === "R" || p.t === "Q")) return true;
          break;
        }
        nr += dr; nc += dc;
      }
    }
    // Diagonal (Bishop / Queen)
    for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
      let nr = tr + dr, nc = tc + dc;
      while (inBounds(nr, nc)) {
        const p = b[nr][nc];
        if (p) {
          if (p.c === byColor && (p.t === "B" || p.t === "Q")) return true;
          break;
        }
        nr += dr; nc += dc;
      }
    }
    return false;
  }

  function isInCheck(b, color) {
    const k = findKing(b, color);
    return k ? isSquareAttacked(b, k.r, k.c, enemy(color)) : false;
  }

  function applyMoveToBoard(b, mv) {
    const nb = cloneBoard(b);
    const p = nb[mv.fr][mv.fc];
    nb[mv.fr][mv.fc] = null;
    if (mv.ep) {
      nb[mv.fr][mv.tc] = null;
    }
    if (mv.castle === "K") {
      const rook = nb[mv.fr][7];
      nb[mv.fr][7] = null;
      nb[mv.fr][5] = { ...rook, moved: true };
    } else if (mv.castle === "Q") {
      const rook = nb[mv.fr][0];
      nb[mv.fr][0] = null;
      nb[mv.fr][3] = { ...rook, moved: true };
    }
    const movedPiece = { ...p, moved: true };
    if (movedPiece.t === "P" && (mv.tr === 0 || mv.tr === 7)) {
      movedPiece.t = "Q"; // auto-promote to Queen
    }
    nb[mv.tr][mv.tc] = movedPiece;
    return nb;
  }

  function getPseudoMoves(b, r, c, epTarget) {
    const p = b[r][c];
    if (!p) return [];
    const moves = [];
    const opp = enemy(p.c);

    if (p.t === "P") {
      const dir = p.c === "w" ? -1 : 1;
      const startRow = p.c === "w" ? 6 : 1;
      if (inBounds(r + dir, c) && !b[r + dir][c]) {
        moves.push({ fr: r, fc: c, tr: r + dir, tc: c });
        if (r === startRow && !b[r + 2 * dir][c]) {
          moves.push({ fr: r, fc: c, tr: r + 2 * dir, tc: c, doublePawn: true });
        }
      }
      for (const dc of [-1, 1]) {
        const nr = r + dir, nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        if (b[nr][nc] && b[nr][nc].c === opp) {
          moves.push({ fr: r, fc: c, tr: nr, tc: nc, capture: true });
        } else if (epTarget && epTarget.r === nr && epTarget.c === nc) {
          moves.push({ fr: r, fc: c, tr: nr, tc: nc, capture: true, ep: true });
        }
      }
    } else if (p.t === "N") {
      for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
        const nr = r + dr, nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        if (!b[nr][nc] || b[nr][nc].c === opp) {
          moves.push({ fr: r, fc: c, tr: nr, tc: nc, capture: Boolean(b[nr][nc]) });
        }
      }
    } else if (p.t === "B" || p.t === "R" || p.t === "Q") {
      const dirs = [];
      if (p.t !== "R") dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
      if (p.t !== "B") dirs.push([-1,0],[1,0],[0,-1],[0,1]);
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (inBounds(nr, nc)) {
          if (!b[nr][nc]) {
            moves.push({ fr: r, fc: c, tr: nr, tc: nc });
          } else {
            if (b[nr][nc].c === opp) {
              moves.push({ fr: r, fc: c, tr: nr, tc: nc, capture: true });
            }
            break;
          }
          nr += dr; nc += dc;
        }
      }
    } else if (p.t === "K") {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const nr = r + dr, nc = c + dc;
          if (!inBounds(nr, nc)) continue;
          if (!b[nr][nc] || b[nr][nc].c === opp) {
            moves.push({ fr: r, fc: c, tr: nr, tc: nc, capture: Boolean(b[nr][nc]) });
          }
        }
      }
      // Castling
      if (!p.moved && !isInCheck(b, p.c)) {
        const rk = b[r][7];
        if (rk && rk.c === p.c && rk.t === "R" && !rk.moved &&
            !b[r][5] && !b[r][6] &&
            !isSquareAttacked(b, r, 5, opp) && !isSquareAttacked(b, r, 6, opp)) {
          moves.push({ fr: r, fc: c, tr: r, tc: 6, castle: "K" });
        }
        const rq = b[r][0];
        if (rq && rq.c === p.c && rq.t === "R" && !rq.moved &&
            !b[r][1] && !b[r][2] && !b[r][3] &&
            !isSquareAttacked(b, r, 3, opp) && !isSquareAttacked(b, r, 2, opp)) {
          moves.push({ fr: r, fc: c, tr: r, tc: 2, castle: "Q" });
        }
      }
    }
    return moves;
  }

  function getLegalMoves(b, r, c, epTarget) {
    const p = b[r][c];
    if (!p) return [];
    return getPseudoMoves(b, r, c, epTarget).filter((mv) => {
      const nb = applyMoveToBoard(b, mv);
      return !isInCheck(nb, p.c);
    });
  }

  function hasAnyLegalMove(b, color, epTarget) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (b[r][c] && b[r][c].c === color && getLegalMoves(b, r, c, epTarget).length > 0) {
          return true;
        }
      }
    }
    return false;
  }

  function renderChess() {
    chessGrid.innerHTML = "";
    const checkedKing = isInCheck(chess.board, chess.turn) ? findKing(chess.board, chess.turn) : null;
    const frag = document.createDocumentFragment();

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = document.createElement("button");
        sq.type = "button";
        const isLight = (r + c) % 2 === 0;
        let cls = `sq ${isLight ? "sq--light" : "sq--dark"}`;

        if (chess.lastMove &&
            ((chess.lastMove.fr === r && chess.lastMove.fc === c) ||
             (chess.lastMove.tr === r && chess.lastMove.tc === c))) {
          cls += " sq--last";
        }
        if (chess.selected && chess.selected.r === r && chess.selected.c === c) {
          cls += " sq--selected";
        }
        if (checkedKing && checkedKing.r === r && checkedKing.c === c) {
          cls += " sq--check";
        }
        const legalMv = chess.legal.find((m) => m.tr === r && m.tc === c);
        if (legalMv) {
          cls += legalMv.capture ? " sq--capture" : " sq--legal";
        }

        sq.className = cls;
        sq.dataset.r = String(r);
        sq.dataset.c = String(c);
        sq.tabIndex = chessPlaying ? 0 : -1;

        const p = chess.board[r][c];
        const coord = `${FILES[c]}${8 - r}`;
        if (p) {
          sq.innerHTML = PIECE_SVG[p.t].replace("%C%", p.c);
          sq.setAttribute("aria-label", `${coord}, ${p.c === "w" ? "White" : "Black"} ${PIECE_NAME[p.t]}`);
        } else {
          sq.setAttribute("aria-label", `${coord}, empty`);
        }

        frag.appendChild(sq);
      }
    }
    chessGrid.appendChild(frag);

    const turnName = chess.turn === "w" ? "White" : "Black";
    if (chess.note) {
      chessStatus.textContent = chess.note;
      chessStatus.classList.toggle("is-alert", chess.gameOver || Boolean(checkedKing));
    } else {
      chessStatus.textContent = checkedKing ? `${turnName} in Check!` : `${turnName} to move`;
      chessStatus.classList.toggle("is-alert", Boolean(checkedKing));
    }
  }

  function resetChess() {
    chess.board = createInitialBoard();
    chess.turn = "w";
    chess.selected = null;
    chess.legal = [];
    chess.epTarget = null;
    chess.lastMove = null;
    chess.gameOver = false;
    chess.note = "";
    renderChess();
  }

  chessGrid.addEventListener("click", (e) => {
    if (!chessPlaying || chess.gameOver) return;
    const sq = e.target.closest(".sq");
    if (!sq) return;
    const r = Number(sq.dataset.r);
    const c = Number(sq.dataset.c);

    // Execute legal move if target square matches
    const chosen = chess.legal.find((m) => m.tr === r && m.tc === c);
    if (chosen) {
      const movingPiece = chess.board[chosen.fr][chosen.fc];
      const promoted = movingPiece.t === "P" && (chosen.tr === 0 || chosen.tr === 7);
      chess.board = applyMoveToBoard(chess.board, chosen);
      chess.epTarget = chosen.doublePawn ? { r: (chosen.fr + chosen.tr) / 2, c: chosen.fc } : null;
      chess.lastMove = { fr: chosen.fr, fc: chosen.fc, tr: chosen.tr, tc: chosen.tc };
      chess.selected = null;
      chess.legal = [];
      chess.turn = enemy(chess.turn);

      const inChk = isInCheck(chess.board, chess.turn);
      const anyLegal = hasAnyLegalMove(chess.board, chess.turn, chess.epTarget);
      const winner = chess.turn === "w" ? "Black" : "White";

      if (!anyLegal) {
        chess.gameOver = true;
        chess.note = inChk ? `Checkmate — ${winner} wins!` : "Stalemate — Draw";
        SFX.chessCheck();
      } else if (inChk) {
        chess.note = `${chess.turn === "w" ? "White" : "Black"} in Check!`;
        SFX.chessCheck();
      } else {
        chess.note = promoted ? `Promoted to Queen · ${chess.turn === "w" ? "White" : "Black"} to move` : "";
        if (chosen.capture) SFX.chessCapture();
        else SFX.chessMove();
      }
      renderChess();
      return;
    }

    // Select own piece
    const p = chess.board[r][c];
    if (p && p.c === chess.turn) {
      if (chess.selected && chess.selected.r === r && chess.selected.c === c) {
        chess.selected = null;
        chess.legal = [];
      } else {
        chess.selected = { r, c };
        chess.legal = getLegalMoves(chess.board, r, c, chess.epTarget);
        SFX.slotSwitch();
      }
      renderChess();
    } else {
      chess.selected = null;
      chess.legal = [];
      renderChess();
    }
  });

  chessResetBtn.addEventListener("click", () => {
    SFX.slotSwitch();
    resetChess();
  });

  function toggleChessPlay(forceState) {
    const next = typeof forceState === "boolean" ? forceState : !chessPlaying;
    if (next === chessPlaying) return;
    chessPlaying = next;
    state.flipped = false;
    chessModel.classList.toggle("is-playing", chessPlaying);
    chessHud.hidden = !chessPlaying;
    mount.classList.toggle("is-2d-locked", chessPlaying);
    if (!chessPlaying) {
      chess.selected = null;
      chess.legal = [];
    } else {
      SFX.chessCheck();
    }
    renderChess();
    if (activeIndex === 4) {
      objSub.textContent = chessPlaying
        ? "2D Playable Chess · Click a piece to move (Legal Rules)"
        : "3D Orbiting Board · Click PLAY for 2D Chess";
      syncActionButton();
      wake();
    }
  }

  resetChess();

  /* =========================================================
     6. Invisible Item Bar Switcher & Global Controls
     ========================================================= */
  let switchTimer = null;
  let lastWheelTime = 0;

  function syncActionButton() {
    if (activeIndex === 1) {
      actionBtn.hidden = false;
      actionBtn.textContent = noodleOpen ? "Seal Pack" : "Open Pack";
    } else if (activeIndex === 3) {
      actionBtn.hidden = false;
      actionBtn.textContent = game.mode === "running" ? "Jump (Space)" : "Start / Jump";
    } else if (activeIndex === 4) {
      actionBtn.hidden = false;
      actionBtn.textContent = chessPlaying ? "3D View" : "Play";
    } else {
      actionBtn.hidden = true;
    }
  }

  function selectObject(nextIdx) {
    const wrapped = ((nextIdx % models.length) + models.length) % models.length;
    if (wrapped === activeIndex) return;

    if (activeIndex === 3) stopDinoGame();
    if (activeIndex === 4 && chessPlaying) toggleChessPlay(false);

    const current = models[activeIndex];
    const next = models[wrapped];
    activeIndex = wrapped;
    state.flipped = false;
    SFX.slotSwitch();

    clearTimeout(switchTimer);
    current.classList.add("is-switching");

    const swap = () => {
      models.forEach((m, i) => {
        m.hidden = i !== activeIndex;
        m.classList.toggle("is-active", i === activeIndex);
        m.classList.remove("is-switching");
      });

      const rest = getRestPose();
      state.rotX = rest.x;
      state.rotY = rest.y + 16;
      state.targetX = rest.x;
      state.targetY = rest.y;
      wake();
    };

    if (reducedMotion.matches) swap();
    else switchTimer = setTimeout(swap, 140);

    const name = next.dataset.name;
    const sub = next.dataset.sub;
    objCounter.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(models.length).padStart(2, "0")}`;
    objName.textContent = name;
    objSub.textContent = sub;
    mount.setAttribute("aria-label", `${name} — drag to rotate`);
    syncActionButton();

    slots.forEach((slot, i) => {
      const active = i === activeIndex;
      slot.classList.toggle("is-active", active);
      slot.setAttribute("aria-selected", String(active));
    });
  }

  prevBtn.addEventListener("click", () => selectObject(activeIndex - 1));
  nextBtn.addEventListener("click", () => selectObject(activeIndex + 1));
  slots.forEach((slot) => {
    slot.addEventListener("click", () => selectObject(Number(slot.dataset.index)));
  });

  actionBtn.addEventListener("click", () => {
    if (activeIndex === 1) toggleNoodlePack();
    else if (activeIndex === 3) dinoJumpOrStart();
    else if (activeIndex === 4) toggleChessPlay();
  });

  stage.addEventListener("wheel", (e) => {
    if (activeIndex === 4 && chessPlaying) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 12) return;
    e.preventDefault();
    const now = performance.now();
    if (now - lastWheelTime < CONFIG.wheelCooldown) return;
    lastWheelTime = now;
    selectObject(activeIndex + (delta > 0 ? 1 : -1));
  }, { passive: false });

  function flipObject() {
    if (activeIndex === 4 && chessPlaying) return;
    state.flipped = !state.flipped;
    SFX.flip();
    const rest = getRestPose();
    state.targetX = rest.x;
    state.targetY = rest.y;
    wake();
  }
  flipBtn.addEventListener("click", flipObject);

  window.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea, select")) return;

    // Calculator keyboard support when Calculator is focused or active
    if (activeIndex === 0) {
      const calcMap = {
        Enter: "=", "=": "=",
        Backspace: "back",
        Escape: "clear", c: "clear", C: "clear",
        "+": "+", "-": "-", "*": "*", "/": "/", ".": ".", "%": "%",
      };
      const keyVal = (e.key >= "0" && e.key <= "9") ? e.key : calcMap[e.key];
      if (keyVal && (e.target.closest(".model--calc") || !(e.key >= "1" && e.key <= "4"))) {
        e.preventDefault();
        pressCalcKey(keyVal);
        const btn = document.querySelector(`.key[data-calc="${CSS.escape(keyVal)}"]`);
        if (btn) {
          btn.classList.add("is-pressed");
          setTimeout(() => btn.classList.remove("is-pressed"), 110);
        }
        return;
      }
    }

    if (e.key >= "1" && e.key <= String(models.length)) {
      selectObject(Number(e.key) - 1);
      return;
    }
    if (e.key === "f" || e.key === "F") {
      flipObject();
      return;
    }
    if ((e.key === " " || e.key === "ArrowUp") && activeIndex === 3) {
      e.preventDefault();
      dinoJumpOrStart();
      return;
    }
    if (e.key === "ArrowLeft" && document.activeElement !== mount) {
      selectObject(activeIndex - 1);
      return;
    }
    if (e.key === "ArrowRight" && document.activeElement !== mount) {
      selectObject(activeIndex + 1);
    }
  });

  mount.addEventListener("keydown", (e) => {
    const k = CONFIG.keyStep;
    switch (e.key) {
      case "ArrowLeft":  state.rotY -= k; break;
      case "ArrowRight": state.rotY += k; break;
      case "ArrowUp":
        if (activeIndex === 3) { dinoJumpOrStart(); break; }
        state.rotX = clamp(state.rotX + k, -CONFIG.maxTiltX, CONFIG.maxTiltX);
        break;
      case "ArrowDown":  state.rotX = clamp(state.rotX - k, -CONFIG.maxTiltX, CONFIG.maxTiltX); break;
      case "Home":
        state.flipped = false;
        const rest = getRestPose();
        state.targetX = rest.x;
        state.targetY = rest.y;
        break;
      default: return;
    }
    e.preventDefault();
    wake();
  });

  syncActionButton();
  applyTransform();
})();
