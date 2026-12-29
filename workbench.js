// Hardware Workbench interactions: synthesized SFX, oscilloscope, X-Ray inspector, command palette and phone reveal.
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const tools = window.FORKEDSTACK_TOOLS || [];
  const subs = window.FORKEDSTACK_SUBS || [];
  const episodes = window.FORKEDSTACK_EPISODES || {};
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const icon = (name) => `<svg class="i" aria-hidden="true"><use href="#${name}"/></svg>`;

  /* ---------- 0. Scroll-reactive Dock, Sliding Hardware Thumbs & 3D Spring Solver ---------- */

  const syncDock = () => document.documentElement.toggleAttribute("data-scrolled", window.scrollY > 16);
  addEventListener("scroll", syncDock, { passive: true });
  syncDock();

  function springTilt(zone, apply) {
    if (!zone || reduced.matches || !finePointer.matches) return () => {};
    let x = 0, y = 0, tx = 0, ty = 0, vx = 0, vy = 0, raf = 0, last = 0;
    const step = (now) => {
      const dt = Math.min((now - last) / 1000 || 0.016, 0.032);
      last = now;
      vx = (vx + (tx - x) * 150 * dt) * Math.exp(-16 * dt);
      vy = (vy + (ty - y) * 150 * dt) * Math.exp(-16 * dt);
      x += vx * dt;
      y += vy * dt;
      if (Math.abs(tx - x) + Math.abs(ty - y) + (Math.abs(vx) + Math.abs(vy)) * 0.08 > 0.004) {
        apply(x, y, false);
        raf = requestAnimationFrame(step);
      } else {
        x = tx;
        y = ty;
        vx = vy = raf = last = 0;
        apply(x, y, x === 0 && y === 0);
      }
    };
    const wake = () => {
      if (!raf && !reduced.matches) {
        last = 0;
        raf = requestAnimationFrame(step);
      }
    };
    zone.addEventListener(
      "pointermove",
      (e) => {
        const r = zone.getBoundingClientRect();
        if (!r.width || !r.height) return;
        tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
        ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
        wake();
      },
      { passive: true },
    );
    zone.addEventListener("pointerleave", () => {
      tx = 0;
      ty = 0;
      wake();
    });
    return (ix = 0, iy = 0) => {
      if (reduced.matches) return;
      vx += ix;
      vy += iy;
      wake();
    };
  }

  function wireSlidingThumbs() {
    const groups = ["dock-views", "stage-set", "categories", "xray-tools", "studio-seg"].map($).filter(Boolean);
    const sync = (group, snap = false) => {
      const active = group.querySelector('[aria-pressed="true"], [aria-current], [data-active]');
      if (!active || !active.offsetWidth) {
        delete group.dataset.thumb;
        return;
      }
      group.style.setProperty("--tx", `${active.offsetLeft}px`);
      group.style.setProperty("--ty", `${active.offsetTop}px`);
      group.style.setProperty("--tw", `${active.offsetWidth}px`);
      group.style.setProperty("--th", `${active.offsetHeight}px`);
      if (snap || !group.dataset.thumb) {
        group.dataset.thumb = "ready";
        requestAnimationFrame(() => {
          if (group.dataset.thumb === "ready") group.dataset.thumb = "live";
        });
      }
    };
    for (const group of groups) {
      sync(group, true);
      new MutationObserver(() => sync(group, false)).observe(group, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["aria-pressed", "aria-current", "data-active"],
      });
      if (window.ResizeObserver) new ResizeObserver(() => sync(group, true)).observe(group);
    }
    if (document.fonts?.ready) document.fonts.ready.then(() => groups.forEach((g) => sync(g, true)));
  }

  function wireDockSpy() {
    const nav = $("dock-views");
    if (!nav) return;
    const epLink = nav.querySelector('[data-go="episodes"]');
    const toolsLink = nav.querySelector('[data-go="tools"]');
    const studioLink = nav.querySelector('[data-to="pilot-video"]');
    const update = () => {
      if (document.body.dataset.view !== "home") {
        epLink?.removeAttribute("data-active");
        toolsLink?.removeAttribute("data-active");
        studioLink?.removeAttribute("data-active");
        return;
      }
      const y = window.scrollY + window.innerHeight * 0.62;
      const stories = $("stories");
      const st = $("pilot-video");
      const inStudio = st && y >= st.getBoundingClientRect().top + window.scrollY;
      const inEps = !inStudio && window.scrollY > 180 && stories && y >= stories.getBoundingClientRect().top + window.scrollY;
      if (epLink) epLink.toggleAttribute("data-active", Boolean(inEps));
      toolsLink?.removeAttribute("data-active");
      if (studioLink) studioLink.toggleAttribute("data-active", Boolean(inStudio));
    };
    addEventListener("scroll", update, { passive: true });
    new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ["data-view"] });
    update();
  }

  /* ---------- 1. Studio Foley Web Audio Synthesizer (zero external files, mastered bus) ---------- */

  let sfxOn = !reduced.matches;
  try {
    const saved = localStorage.getItem("forkedstack-sfx");
    if (saved === "off") sfxOn = false;
    else if (saved === "on") sfxOn = true;
  } catch {}
  let ctx = null;
  let master = null;
  let noise = null;

  function openAudio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      comp.attack.value = 0.002;
      comp.release.value = 0.12;
      master = ctx.createGain();
      master.gain.value = 0.82;
      master.connect(comp).connect(ctx.destination);

      noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.045), ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 1.8;
    }
  }
  // Opening the sound output can block the page for 0.2 s: do it once with the load, not in the first click.
  addEventListener("load", () => sfxOn && window.AudioContext && openAudio(), { once: true });

  function audio() {
    openAudio();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function routeOut(c, pan = 0) {
    if (!c.createStereoPanner) return master;
    const p = c.createStereoPanner();
    p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
    p.connect(master);
    return p;
  }

  // Lubed mechanical studio micro-switch ("thock")
  function keySwitch(at = 0, pitch = 1, level = 1, pan = 0) {
    const c = audio();
    const t = c.currentTime + at;
    const out = routeOut(c, pan);
    const p = pitch * (0.975 + Math.random() * 0.05);

    const src = c.createBufferSource();
    src.buffer = noise;
    const band = c.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 2500 * p;
    band.Q.value = 1.6;
    const g = c.createGain();
    g.gain.setValueAtTime(0.24 * level, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.016);
    src.connect(band).connect(g).connect(out);
    src.start(t);

    const body = c.createOscillator();
    body.type = "triangle";
    body.frequency.setValueAtTime(360 * p, t);
    body.frequency.exponentialRampToValueAtTime(115 * p, t + 0.028);
    const bg = c.createGain();
    bg.gain.setValueAtTime(0.18 * level, t);
    bg.gain.exponentialRampToValueAtTime(0.0008, t + 0.032);
    body.connect(bg).connect(out);
    body.start(t);
    body.stop(t + 0.036);
  }

  // Modal synthesis of glazed porcelain tile (inharmonic Chladni plate ratios 1 : 2.18 : 3.91)
  function ceramicTile(at = 0, pitch = 1, level = 1, pan = 0) {
    const c = audio();
    const t = c.currentTime + at;
    const out = routeOut(c, pan);

    const hit = c.createBufferSource();
    hit.buffer = noise;
    const hp = c.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.value = 3800 * pitch;
    hp.Q.value = 2.4;
    const hg = c.createGain();
    hg.gain.setValueAtTime(0.22 * level, t);
    hg.gain.exponentialRampToValueAtTime(0.0008, t + 0.011);
    hit.connect(hp).connect(hg).connect(out);
    hit.start(t);

    const modes = [
      [760, 0.15, 0.055, "sine"],
      [1655, 0.105, 0.036, "triangle"],
      [2970, 0.06, 0.021, "sine"],
    ];
    for (const [freq, amp, dur, type] of modes) {
      const o = c.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(freq * pitch, t);
      o.frequency.exponentialRampToValueAtTime(freq * pitch * 0.96, t + dur);
      const og = c.createGain();
      og.gain.setValueAtTime(amp * level, t);
      og.gain.exponentialRampToValueAtTime(0.0006, t + dur);
      o.connect(og).connect(out);
      o.start(t);
      o.stop(t + dur + 0.005);
    }

    if (level > 0.65) {
      const sub = c.createOscillator();
      sub.frequency.setValueAtTime(132 * pitch, t);
      sub.frequency.exponentialRampToValueAtTime(58, t + 0.05);
      const sg = c.createGain();
      sg.gain.setValueAtTime(0.16 * level, t);
      sg.gain.exponentialRampToValueAtTime(0.0008, t + 0.055);
      sub.connect(sg).connect(out);
      sub.start(t);
      sub.stop(t + 0.06);
    }
  }

  // Studio Xenon Lamp Power-Up (Light) vs Velvet Blackout Relay (Dark)
  function themeSwitch(toLight = true, pan = 0) {
    const c = audio();
    const t = c.currentTime;
    ceramicTile(0, toLight ? 1.12 : 0.86, 0.85, pan);

    if (toLight) {
      const notes = [440, 659.25, 987.77, 1318.51];
      notes.forEach((freq, i) => {
        const start = t + 0.018 + i * 0.024;
        const out = routeOut(c, pan + (i % 2 ? 0.24 : -0.24));
        const o = c.createOscillator();
        o.type = i < 2 ? "triangle" : "sine";
        o.frequency.setValueAtTime(freq * 0.985, start);
        o.frequency.exponentialRampToValueAtTime(freq, start + 0.07);
        const lp = c.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(1100, start);
        lp.frequency.exponentialRampToValueAtTime(5200, start + 0.22);
        const g = c.createGain();
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.075 / (1 + i * 0.28), start + 0.022);
        g.gain.exponentialRampToValueAtTime(0.0006, start + 0.34);
        o.connect(lp).connect(g).connect(out);
        o.start(start);
        o.stop(start + 0.36);
      });
    } else {
      [
        [523.25, 196, -0.18, "triangle", 0.11],
        [261.63, 98, 0.18, "sine", 0.14],
      ].forEach(([f0, f1, pOff, type, amp]) => {
        const out = routeOut(c, pan + pOff);
        const o = c.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(f0, t + 0.012);
        o.frequency.exponentialRampToValueAtTime(f1, t + 0.28);
        const lp = c.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(2600, t + 0.012);
        lp.frequency.exponentialRampToValueAtTime(320, t + 0.28);
        const g = c.createGain();
        g.gain.setValueAtTime(amp, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0006, t + 0.3);
        o.connect(lp).connect(g).connect(out);
        o.start(t + 0.012);
        o.stop(t + 0.32);
      });
      keySwitch(0.13, 0.76, 0.45, pan);
    }
  }

  const sounds = {
    key: (opts) => keySwitch(0, opts?.pitch || 1, 0.95, opts?.pan || 0),
    flap: (opts) => {
      const p = opts?.pitch || 1;
      const pan = opts?.pan || 0;
      keySwitch(0, p, 1, pan);
      ceramicTile(0.052, p * 1.18, 0.34, pan * 0.5 + 0.12);
      ceramicTile(0.108, p * 1.32, 0.26, pan * 0.5 - 0.08);
    },
    layer: (opts) => ceramicTile(0, 1.28 + (Number(opts?.layer) || 0) * 0.18, 0.32, opts?.pan || 0),
    wall: (opts) => {
      const p0 = opts?.pan || 0;
      ceramicTile(0, 0.96, 1.05, p0);
      const steps = [
        [0.028, 1.05, 0.56, -0.14],
        [0.058, 1.13, 0.48, 0.16],
        [0.092, 1.22, 0.41, -0.28],
        [0.131, 1.31, 0.34, 0.32],
        [0.175, 1.41, 0.28, -0.44],
        [0.225, 1.5, 0.22, 0.48],
        [0.282, 1.61, 0.16, -0.58],
        [0.346, 1.72, 0.11, 0.62],
      ];
      for (const [at, pitch, lvl, spread] of steps) ceramicTile(at, pitch, lvl, p0 * 0.5 + spread);
    },
    theme: (opts) => themeSwitch(Boolean(opts?.toLight), opts?.pan || 0),
    copy: (opts) => {
      ceramicTile(0, 1.35, 0.55, opts?.pan || 0);
      ceramicTile(0.055, 1.78, 0.48, opts?.pan || 0);
    },
    fork: (opts) => {
      const p0 = opts?.pan || 0;
      ceramicTile(0, 0.62, 1.25, p0);
      for (let i = 1; i <= 10; i++) keySwitch(0.08 + i * 0.058, 1.35 + i * 0.03, 0.36, p0);
      ceramicTile(0.68, 1.32, 0.55, p0 - 0.15);
      ceramicTile(0.74, 1.76, 0.62, p0 + 0.15);
    },
  };

  function playSfx(name, opts) {
    if (!sfxOn || !sounds[name]) return;
    try {
      sounds[name](opts);
    } catch {}
  }

  window.FORKEDSTACK_SFX = playSfx;
  document.addEventListener("fs:sfx", (event) => {
    const d = event.detail;
    if (typeof d === "string") playSfx(d);
    else if (d?.name) playSfx(d.name, d);
  });

  document.addEventListener("click", (event) => {
    const el = event.target.closest("[data-sfx]");
    if (!el || el.getAttribute("aria-disabled") === "true") return;
    const pan = window.innerWidth ? ((event.clientX || window.innerWidth / 2) / window.innerWidth) * 1.3 - 0.65 : 0;
    const pitch = Number(el.dataset.pitch) || 1;
    playSfx(el.dataset.sfx, { pan, pitch });
  });

  const sfxToggle = $("sfx-toggle");
  if (sfxToggle) {
    sfxToggle.setAttribute("aria-pressed", String(sfxOn));
    sfxToggle.addEventListener("click", () => {
      sfxOn = !sfxOn;
      sfxToggle.setAttribute("aria-pressed", String(sfxOn));
      try {
        localStorage.setItem("forkedstack-sfx", sfxOn ? "on" : "off");
      } catch {}
      if (sfxOn) playSfx("copy");
    });
  }

  /* ---------- 2. Oscilloscope (runs rAF only while decaying after a pulse) ---------- */

  const scope = $("scope");
  if (scope) {
    const sc = scope.getContext("2d");
    let width = 0;
    let height = 0;
    let energy = 0;
    let phase = 0;
    let raf = 0;

    function resizeScope() {
      const rect = scope.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      scope.width = Math.round(width * dpr);
      scope.height = Math.round(height * dpr);
      sc.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawScope();
    }

    function drawScope() {
      if (!width || !height) return;
      sc.clearRect(0, 0, width, height);
      const mid = height / 2;
      sc.fillStyle = "rgba(255, 255, 255, 0.11)";
      for (let i = 1; i < 12; i++) {
        const tx = Math.round((width * i) / 12);
        sc.fillRect(tx, Math.round(mid - (i % 3 === 0 ? 4 : 2)), 1, i % 3 === 0 ? 9 : 5);
      }
      const color = getComputedStyle(scope).color;
      if (energy > 0.02) {
        sc.save();
        sc.globalAlpha = 0.28 * energy;
        sc.strokeStyle = color;
        sc.lineWidth = 1.25;
        sc.beginPath();
        for (let x = 0; x <= width; x += 3) {
          const u = x / width - 0.5;
          const env = Math.exp(-(u * u) / 0.055);
          const y = mid - energy * env * Math.sin(x * 0.085 - phase * 0.8) * height * 0.28;
          if (x === 0) sc.moveTo(x, y);
          else sc.lineTo(x, y);
        }
        sc.stroke();
        sc.restore();
      }
      sc.save();
      sc.strokeStyle = color;
      sc.lineWidth = 1.6;
      if (energy > 0.02) {
        sc.shadowColor = color;
        sc.shadowBlur = 10 * energy;
      }
      sc.beginPath();
      for (let x = 0; x <= width; x += 2) {
        const u = x / width - 0.5;
        const env = Math.exp(-(u * u) / 0.04);
        const y = mid + energy * env * (Math.sin(x * 0.12 + phase) * height * 0.42 + Math.sin(x * 0.031 + phase * 0.6) * height * 0.12);
        if (x === 0) sc.moveTo(x, y);
        else sc.lineTo(x, y);
      }
      sc.stroke();
      sc.restore();
    }

    function stepScope() {
      raf = 0;
      phase += 0.35;
      energy *= 0.9;
      if (energy <= 0.01) {
        energy = 0;
        drawScope();
        return;
      }
      drawScope();
      raf = requestAnimationFrame(stepScope);
    }

    if (window.ResizeObserver) new ResizeObserver(resizeScope).observe(scope);
    else addEventListener("resize", resizeScope);
    new MutationObserver(drawScope).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    document.addEventListener("fs:pulse", (event) => {
      if (reduced.matches) {
        drawScope();
        return;
      }
      energy = Math.min(1, energy + (Number(event.detail) || 0.5));
      if (!raf) raf = requestAnimationFrame(stepScope);
    });
    resizeScope();
  }

  /* ---------- 3. X-Ray Inspector ---------- */

  const xray = $("xray");
  if (xray) {
    const PRESETS = ["kokoro-82m", "xtts-v2", "freefall"];
    const xrayToggle = $("xray-toggle");
    const xrayStack = $("xray-stack");
    const xrayTools = $("xray-tools");
    const xrayLabels = $("xray-labels");
    const safe = (license) => /^(MIT|Apache-2\.0)$/.test(license || "");
    const state = { tool: "kokoro-82m", on: false };

    function layersFor(tool) {
      const codeVal = tool.codeLicense || tool.license;
      const codeTone = !tool.terms && safe(codeVal) ? "good" : "";
      const mid = tool.weights
        ? {
            name: "Weights",
            value: `${tool.license}${tool.nonCommercial ? " · Non-commercial" : ""}`,
            tone: tool.nonCommercial ? "bad" : safe(tool.license) ? "good" : "",
          }
        : {
            name: "Catch",
            value: tool.nonCommercial ? `${tool.license} · Non-commercial` : tool.limit || tool.catchTag || tool.license,
            tone: tool.nonCommercial ? "bad" : "",
          };
      return [
        { name: "Code", value: codeVal, tone: codeTone },
        mid,
        { name: "Runtime", value: tool.platforms, tone: "" },
      ];
    }

    function renderXray() {
      const tool = tools.find((item) => item.id === state.tool) || tools[0];
      if (!tool) return;
      const layers = layersFor(tool); // [top, mid, bottom]
      const plates = [...xrayStack.querySelectorAll(".plate")];
      layers.forEach((layer, idx) => {
        const i = 2 - idx; // top=2, mid=1, bottom=0
        const plate = plates.find((el) => Number(el.style.getPropertyValue("--i")) === i);
        if (plate) {
          plate.dataset.layer = String(i);
          if (layer.tone) plate.dataset.tone = layer.tone;
          else delete plate.dataset.tone;
          plate.querySelector("span").textContent = layer.name;
        }
      });
      xrayLabels.innerHTML = layers
        .map(
          (layer, idx) =>
            `<li style="--i:${2 - idx}" data-layer="${2 - idx}" tabindex="0"${layer.tone ? ` data-tone="${layer.tone}"` : ""}><span>${layer.name}</span><b>${layer.value}</b></li>`,
        )
        .join("");

      const shownIds = PRESETS.includes(tool.id) ? PRESETS : [...PRESETS, tool.id];
      xrayTools.innerHTML = shownIds
        .map((id) => {
          const item = tools.find((t) => t.id === id);
          return item
            ? `<button class="seg-btn" type="button" data-xray="${item.id}" data-sfx="key" aria-pressed="${item.id === tool.id}">${item.name}</button>`
            : "";
        })
        .join("");

      $("xray-replaces").textContent = `Replaces ${tool.replacesApp}`;
      $("xray-name").textContent = tool.name;
      $("xray-catch").textContent = tool.catch;
      $("xray-cmd-label").textContent = tool.installCmd ? "Install" : "Source";
      $("xray-cmd").textContent = tool.installCmd || `git clone ${tool.repoUrl}`;
      const out = (label, url, cls = "") =>
        `<a class="key ${cls}" href="${url}" target="_blank" rel="noopener">${label}${icon("out")}</a>`;
      $("xray-links").innerHTML = [
        out("GitHub Repo", tool.repoUrl, "key--primary"),
        tool.guideUrl ? out(tool.guideLabel || "Guide", tool.guideUrl) : "",
        tool.modelUrl ? out("Model Card", tool.modelUrl) : "",
      ].join("");

      xray.classList.toggle("is-open", state.on);
      xrayToggle.setAttribute("aria-pressed", String(state.on));
    }

    const xraySide = xray.querySelector(".xray-side");
    const nudgeXray = springTilt(xrayStack.parentElement, (x, y, rest) => {
      if (rest) {
        xrayStack.style.transform = "";
        xrayStack.style.removeProperty("--gx");
        xrayStack.style.removeProperty("--gy");
      } else {
        xrayStack.style.transform = `rotateX(${(60 - y * 7).toFixed(2)}deg) rotateZ(${(-40 + x * 9).toFixed(2)}deg)`;
        xrayStack.style.setProperty("--gx", `${(40 + x * 30).toFixed(1)}%`);
        xrayStack.style.setProperty("--gy", `${(30 + y * 28).toFixed(1)}%`);
      }
    });

    function pulseScan() {
      if (reduced.matches) return;
      delete xrayStack.dataset.scan;
      void xrayStack.offsetWidth;
      xrayStack.dataset.scan = "1";
      nudgeXray(0.9, -1.3);
      xraySide?.animate(
        [
          { opacity: 0.35, filter: "blur(3px)", transform: "translateY(4px)" },
          { opacity: 1, filter: "blur(0px)", transform: "none" },
        ],
        { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
    }

    function setOpen(next) {
      state.on = next;
      xray.classList.toggle("is-open", state.on);
      xrayToggle.setAttribute("aria-pressed", String(state.on));
      nudgeXray(0, next ? -1.4 : 1.1);
    }

    xrayToggle.addEventListener("click", () => setOpen(!state.on));
    // The plates come apart once, when the visitor gets here
    new IntersectionObserver(
      ([entry], observer) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setOpen(true);
      },
      { threshold: 0.6 },
    ).observe(xrayStack.parentElement);
    xrayStack.addEventListener("click", () => {
      playSfx("key");
      setOpen(!state.on);
    });
    const stageEl = xrayStack.parentElement;
    let hotLayer = "";
    const focusLayer = (next) => {
      if (next === hotLayer) return;
      hotLayer = next;
      if (next) {
        xrayStack.dataset.focus = next;
        xrayLabels.dataset.focus = next;
        if (state.on) playSfx("layer", { layer: next, pan: -0.2 });
      } else {
        delete xrayStack.dataset.focus;
        delete xrayLabels.dataset.focus;
      }
    };
    stageEl.addEventListener("pointerover", (e) => {
      const hit = e.target.closest("[data-layer]");
      if (hit && state.on) focusLayer(hit.dataset.layer);
    });
    stageEl.addEventListener("pointerleave", () => focusLayer(""));
    stageEl.addEventListener("focusin", (e) => {
      const hit = e.target.closest("[data-layer]");
      if (hit && state.on) focusLayer(hit.dataset.layer);
    });
    stageEl.addEventListener("focusout", () => focusLayer(""));
    xrayTools.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-xray]");
      if (!btn || btn.dataset.xray === state.tool) return;
      state.tool = btn.dataset.xray;
      state.on = true;
      renderXray();
      pulseScan();
    });
    document.addEventListener("fs:inspect", (event) => {
      if (document.body.dataset.view !== "tools" && xray.hidden)
        document.dispatchEvent(new CustomEvent("fs:go", { detail: "tools" }));
      state.tool = event.detail;
      state.on = true;
      renderXray();
      pulseScan();
      xray.scrollIntoView({ block: "start", behavior: reduced.matches ? "auto" : "smooth" });
    });

    renderXray();
  }

  /* ---------- 4. Command Palette (Cmd/Ctrl+K and /) ---------- */

  const palette = $("palette");
  if (palette) {
    const palInput = $("palette-input");
    const palList = $("palette-list");
    const searchKbd = $("search-kbd");
    if (searchKbd) searchKbd.textContent = /Mac|iPhone|iPad/.test(navigator.platform || "") ? "⌘K" : "Ctrl K";

    let items = [];
    let active = 0;

    function buildItems(query) {
      const forked = document.body.classList.contains("is-forked");
      const actions = [
        {
          group: "Actions",
          label: "Switch theme",
          hint: document.documentElement.dataset.theme === "light" ? "Dark" : "Light",
          keys: "theme dark light mode",
          run: () => $("theme-toggle")?.click(),
        },
        {
          group: "Actions",
          label: "Toggle sound effects",
          hint: sfxOn ? "On" : "Off",
          keys: "sfx sound audio click mute",
          run: () => sfxToggle?.click(),
        },
        {
          group: "Actions",
          label: forked ? "Undo fork" : "Fork selected stack",
          hint: forked ? "Restore" : "Run",
          keys: "fork stack undo receipt calculate",
          run: () => {
            if (document.body.dataset.view !== "tools") document.dispatchEvent(new CustomEvent("fs:go", { detail: "tools" }));
            const btn = $(forked ? "unfork" : "fork");
            if (btn) btn.click();
            document.querySelector(".chassis")?.scrollIntoView({ block: "start", behavior: reduced.matches ? "auto" : "smooth" });
          },
        },
        {
          group: "Actions",
          label: "Show all tools",
          hint: "Catalog",
          keys: "all tools reset catalog",
          run: () => document.dispatchEvent(new CustomEvent("fs:go", { detail: "tools" })),
        },
        {
          group: "Actions",
          label: "Open X-Ray inspector",
          hint: "Layers",
          keys: "xray license weights inspect",
          run: () => {
            if (document.body.dataset.view !== "tools") document.dispatchEvent(new CustomEvent("fs:go", { detail: "tools" }));
            $("xray")?.scrollIntoView({ block: "start", behavior: reduced.matches ? "auto" : "smooth" });
          },
        },
      ];

      const epItems = Object.entries(episodes).map(([id, ep]) => ({
        group: "Episodes",
        label: `EP ${id} · ${ep.title}`,
        hint: ep.label,
        keys: `episode ep${id} ${ep.label} ${ep.summary}`,
        run: () => document.dispatchEvent(new CustomEvent("fs:go", { detail: id })),
      }));

      const toolItems = tools.map((tool) => {
        const subNames = subs
          .filter((s) => s.tool === tool.id)
          .map((s) => s.name)
          .join(" ");
        return {
          group: "Tools",
          label: tool.name,
          hint: `Replaces ${tool.replacesApp}`,
          keys: `${tool.name} ${tool.replacesApp} ${tool.license} ${tool.summary} ${subNames}`,
          run: () => document.dispatchEvent(new CustomEvent("fs:open-tool", { detail: tool.id })),
        };
      });

      const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const pool = [...epItems, ...toolItems, ...actions];
      const matches = tokens.length
        ? pool.filter((item) => {
            const hay = `${item.label} ${item.hint} ${item.keys}`.toLowerCase();
            return tokens.every((tok) => hay.includes(tok));
          })
        : [...epItems.slice(0, 6), ...actions, ...toolItems.slice(0, 6)];

      if (query.trim()) {
        const raw = query.trim();
        matches.push({
          group: "Search",
          label: `Search catalog for “${raw}”`,
          hint: "Filter",
          keys: raw,
          run: () => {
            if (document.body.dataset.view !== "tools") document.dispatchEvent(new CustomEvent("fs:go", { detail: "tools" }));
            const catInput = $("search-input");
            if (catInput) {
              catInput.value = raw;
              catInput.dispatchEvent(new Event("input"));
            }
            $("tools")?.scrollIntoView({ block: "start", behavior: reduced.matches ? "auto" : "smooth" });
          },
        });
      }
      return matches;
    }

    function paintActive() {
      const opts = [...palList.children];
      opts.forEach((opt, i) => opt.setAttribute("aria-selected", String(i === active)));
      if (opts[active]) {
        palInput.setAttribute("aria-activedescendant", opts[active].id);
        opts[active].scrollIntoView({ block: "nearest" });
      } else {
        palInput.removeAttribute("aria-activedescendant");
      }
    }

    function escapeHtml(text) {
      return text.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
    }

    function renderPalette() {
      items = buildItems(palInput.value);
      active = 0;
      palList.innerHTML = items.length
        ? items
            .map(
              (item, i) =>
                `<li role="option" id="pal-${i}" aria-selected="${i === 0}" data-idx="${i}"><span>${escapeHtml(item.label)}</span><small>${escapeHtml(item.hint)}</small></li>`,
            )
            .join("")
        : `<li class="palette-empty" role="presentation">No matches. Try a paid app like Figma or Adobe.</li>`;
      paintActive();
    }

    function runItem(idx) {
      const item = items[idx];
      if (!item) return;
      palette.close();
      item.run();
    }

    function openPalette() {
      for (const dlg of document.querySelectorAll("dialog[open]")) {
        if (dlg !== palette) dlg.close();
      }
      palInput.value = "";
      renderPalette();
      if (!palette.open) palette.showModal();
      palInput.focus();
    }

    palInput.addEventListener("input", renderPalette);
    palInput.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" && items.length) {
        event.preventDefault();
        active = (active + 1) % items.length;
        paintActive();
      } else if (event.key === "ArrowUp" && items.length) {
        event.preventDefault();
        active = (active - 1 + items.length) % items.length;
        paintActive();
      } else if (event.key === "Enter" && items.length) {
        event.preventDefault();
        runItem(active);
      }
    });

    palList.addEventListener("click", (event) => {
      const opt = event.target.closest("[data-idx]");
      if (opt) runItem(Number(opt.dataset.idx));
    });
    palList.addEventListener("pointermove", (event) => {
      const opt = event.target.closest("[data-idx]");
      if (!opt) return;
      const idx = Number(opt.dataset.idx);
      if (idx !== active) {
        active = idx;
        paintActive();
      }
    });
    palette.addEventListener("click", (event) => {
      if (event.target === palette) palette.close();
    });

    $("search-open")?.addEventListener("click", openPalette);

    document.addEventListener("keydown", (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (palette.open) palette.close();
        else openPalette();
        return;
      }
      if (
        event.key === "/" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !event.target.closest("input, textarea, select, [contenteditable]") &&
        !document.querySelector("dialog[open]")
      ) {
        event.preventDefault();
        openPalette();
      }
    });
  }

  /* ---------- 5. Studio 9:16 Phone Reveal & Sample Switcher ---------- */

  const phone = $("phone");
  const studioReel = $("studio-reel");
  const studioSeg = $("studio-seg");
  const player = $("sample-player");
  const sample = player.querySelector("video");
  for (const link of document.querySelectorAll("[data-sample]")) {
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const wide = link.hasAttribute("data-wide");
      $("sample-title").textContent = wide ? "TikTok’s AI terms · 16:9" : link.textContent.trim();
      sample.poster = link.href.replace(/\.mp4$/, ".jpg");
      sample.querySelector("track").src = wide ? "./media/terms.vtt" : "./media/studio-styles.vtt";
      sample.src = link.href;
      player.showModal();
      sample.play().catch(() => {}); // Native controls remain available.
    });
  }
  player.addEventListener("close", () => {
    sample.removeAttribute("src");
    sample.load();
  });
  const nudgePhone = springTilt(phone?.parentElement, (x, y, rest) => {
    if (!phone.classList.contains("is-live")) return;
    if (rest) {
      delete phone.dataset.tilt;
      phone.style.transform = "";
      phone.style.removeProperty("--gx");
      phone.style.removeProperty("--gy");
    } else {
      phone.dataset.tilt = "1";
      phone.style.transform = `perspective(1200px) rotateY(${(-12 + x * 10).toFixed(2)}deg) rotateX(${(6 - y * 8).toFixed(2)}deg) rotateZ(${(1 + x * 1.3).toFixed(2)}deg)`;
      phone.style.setProperty("--gx", `${(50 + x * 36).toFixed(1)}%`);
      phone.style.setProperty("--gy", `${(28 + y * 30).toFixed(1)}%`);
    }
  });

  if (phone) {
    if (reduced.matches || !window.IntersectionObserver) {
      phone.classList.add("is-live");
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              phone.classList.add("is-live");
              if (studioReel) studioReel.play().catch(() => {});
            } else if (studioReel) {
              studioReel.pause();
            }
          }
        },
        { threshold: 0.35 },
      );
      io.observe(phone);
    }
  }

  if (studioSeg && studioReel) {
    let swapTimer = 0;
    studioSeg.addEventListener("click", (event) => {
      const btn = event.target.closest("button[data-src]");
      if (!btn || btn.getAttribute("aria-pressed") === "true") return;
      for (const b of studioSeg.querySelectorAll("button")) {
        b.setAttribute("aria-pressed", String(b === btn));
      }
      clearTimeout(swapTimer);
      nudgePhone(2.2, -0.8);
      const settle = () => {
        clearTimeout(swapTimer);
        studioReel.classList.remove("is-swapping");
      };
      if (!reduced.matches) studioReel.classList.add("is-swapping");
      studioReel.pause();
      studioReel.poster = btn.dataset.poster || "";
      studioReel.src = btn.dataset.src;
      studioReel.addEventListener("loadeddata", settle, { once: true });
      swapTimer = setTimeout(settle, 240);
      studioReel.load();
      if (!reduced.matches) studioReel.play().catch(settle);
    });
  }

  wireDockSpy();
  wireSlidingThumbs();
})();
