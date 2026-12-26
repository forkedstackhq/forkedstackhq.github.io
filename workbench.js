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
    const groups = ["stage-set", "categories", "xray-tools", "studio-seg"].map($).filter(Boolean);
    const sync = (group, snap = false) => {
      const active = group.querySelector('[aria-pressed="true"], [aria-current="true"]');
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
        attributeFilter: ["aria-pressed", "aria-current"],
      });
      if (window.ResizeObserver) new ResizeObserver(() => sync(group, true)).observe(group);
    }
    if (document.fonts?.ready) document.fonts.ready.then(() => groups.forEach((g) => sync(g, true)));
  }

  /* ---------- 1. Synthesized Web Audio SFX (default OFF, no external files) ---------- */

  let sfxOn = false;
  let ctx = null;
  let noise = null;

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.02), ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tick(at = 0, pitch = 1, level = 1) {
    const c = audio();
    const t = c.currentTime + at;
    const src = c.createBufferSource();
    src.buffer = noise;
    const band = c.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 3200 * pitch;
    band.Q.value = 1.2;
    const g = c.createGain();
    g.gain.setValueAtTime(0.3 * level, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.02);
    src.connect(band).connect(g).connect(c.destination);
    src.start(t);

    const o = c.createOscillator();
    o.frequency.setValueAtTime(1400 * pitch, t);
    o.frequency.exponentialRampToValueAtTime(380 * pitch, t + 0.03);
    const og = c.createGain();
    og.gain.setValueAtTime(0.15 * level, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    o.connect(og).connect(c.destination);
    o.start(t);
    o.stop(t + 0.04);
  }

  const sounds = {
    key: () => tick(),
    fork: () => {
      tick(0, 0.55, 1.4);
      for (let i = 1; i <= 10; i++) tick(0.1 + i * 0.064, 1.6, 0.3);
    },
  };

  function playSfx(name) {
    if (!sfxOn || !sounds[name]) return;
    try {
      sounds[name]();
    } catch {}
  }

  document.addEventListener("click", (event) => {
    const el = event.target.closest("[data-sfx]");
    if (!el || el.getAttribute("aria-disabled") === "true") return;
    playSfx(el.dataset.sfx);
  });

  const sfxToggle = $("sfx-toggle");
  if (sfxToggle) {
    sfxToggle.addEventListener("click", () => {
      sfxOn = !sfxOn;
      sfxToggle.setAttribute("aria-pressed", String(sfxOn));
      if (sfxOn) playSfx("key");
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
          if (layer.tone) plate.dataset.tone = layer.tone;
          else delete plate.dataset.tone;
          plate.querySelector("span").textContent = layer.name;
        }
      });
      xrayLabels.innerHTML = layers
        .map(
          (layer, idx) =>
            `<li style="--i:${2 - idx}"${layer.tone ? ` data-tone="${layer.tone}"` : ""}><span>${layer.name}</span><b>${layer.value}</b></li>`,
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
    xrayTools.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-xray]");
      if (!btn || btn.dataset.xray === state.tool) return;
      state.tool = btn.dataset.xray;
      state.on = true;
      renderXray();
      pulseScan();
    });
    document.addEventListener("fs:inspect", (event) => {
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
          run: () => $("xray")?.scrollIntoView({ block: "start", behavior: reduced.matches ? "auto" : "smooth" }),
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

  wireSlidingThumbs();
})();
