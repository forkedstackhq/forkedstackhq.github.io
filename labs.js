// One small thing to play with per episode. index.html puts the markup next to the video and calls start().
(() => {
  /* ---------- Episode 011: the QR code from the video ---------- */
  const N = 29;
  const ROWS =
    "11111110011110110010101111111 10000010001001101111101000001 10111010001110100100101011101 10111010001101000011001011101 10111010101110010110101011101 10000010000101000000001000001 11111110101010101010101111111 00000000101100100111000000000 00110011101000010000011010000 11001101000000111100011000111 11001010111000111010100111001 11011001111100001011000011011 11001110100011110010011110110 11001101010011100100111010001 10110111011000111111000101101 10110101010110001101011101001 00101011000110010111100110010 00010000101100100011010000110 10011110000000001001111111111 00111101011101100010111000111 01111111010101011001111110010 00000000101110111010100011011 11111110101011010101101011111 10000010001101001000100010001 10111010001111011110111110001 10111010101111010010001011100 10111010111100000101111000101 10000010010100001011001000011 11111110001011100111010001100".split(" ");
  // The order the pieces break in the video. The first 22 fall 11 and 11, and that is the state we scanned.
  const BREAKS = [34, 41, 48, 27, 40, 33, 42, 47, 20, 35, 26, 19, 28, 55, 54, 49, 56, 15, 32, 21, 14, 59, 60];
  const PIECES = 70;
  const LIMIT = 11; // broken pieces each half can repair

  // A version 3 code is read in two-module columns, up and down, from the bottom right. Eight modules make a piece.
  const pieces = (() => {
    const map = Array.from({ length: N }, () => Array(N).fill(-1));
    const fixed = (r, c) =>
      (r < 9 && (c < 9 || c > 20)) || (r > 20 && c < 9) || r === 6 || c === 6 || (r > 19 && r < 25 && c > 19 && c < 25);
    let bit = 0;
    let up = true;
    for (let right = N - 1; right > 0; right -= 2) {
      if (right === 6) right = 5;
      for (let i = 0; i < N; i++) {
        const r = up ? N - 1 - i : i;
        for (const c of [right, right - 1])
          if (!fixed(r, c)) {
            const piece = bit++ >> 3;
            if (piece < PIECES) map[r][c] = piece;
          }
      }
      up = !up;
    }
    return map;
  })();

  function qrState(broken, corner) {
    const halves = [0, 1].map((half) => [...broken].filter((p) => p % 2 === half).length);
    return { halves, reads: !corner && halves.every((n) => n <= LIMIT) };
  }

  function qrSvg() {
    const all = Array.from({ length: PIECES }, () => ["", ""]);
    const corner = ["", ""];
    let frame = "";
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        const cell = `M${c + 4} ${r + 4}h1v1h-1z`;
        const dark = ROWS[r][c] === "1";
        const group = r < 7 && c < 7 ? corner : all[pieces[r][c]];
        if (group) {
          group[0] += cell;
          if (dark) group[1] += cell;
        } else if (dark) frame += cell;
      }
    const g = ([cells, dark], id) => `<g data-piece="${id}" data-sfx="key"><path class="cells" d="${cells}"/><path class="dark" d="${dark}"/></g>`;
    return `<svg class="lab-qr" viewBox="0 0 37 37" shape-rendering="crispEdges" role="img" aria-label="QR code for forkedstackhq.github.io">
      <path fill="#fff" d="M0 0h37v37H0z"/><path fill="#07080b" d="${frame}"/>${all.map(g).join("")}${g(corner, "corner")}</svg>`;
  }

  /* ---------- Episode 007: the color code from the video ---------- */
  const COLORS = [
    ["pink", "#ff5fa8"],
    ["blue", "#1f5bff"],
    ["yellow", "#ffc61a"],
    ["green", "#00b84a"],
    ["white", "#f8fafc"],
  ];
  const GRID = ["ABCDE", "FGHIK", "LMNOP", "QRSTU", "VWXYZ"];
  const letters = (text) => text.toUpperCase().replace(/J/g, "I").replace(/[^A-Z]/g, "").slice(0, 12);
  const encode = (text) =>
    [...letters(text)].map((ch) => {
      const row = GRID.findIndex((line) => line.includes(ch));
      return [row, GRID[row].indexOf(ch)];
    });

  const solved = (word) => btoa(word) === "RklYSVRMQVRFUg==";

  /* ---------- Episode 005 ---------- */
  // Message n makes the model read the n - 1 before it again.
  const reread = (turns, split = turns) => {
    let sum = 0;
    for (let i = 0; i < turns; i++) sum += i % split;
    return sum;
  };

  /* ---------- Episode 004 ---------- */
  function pickModel({ where, job, keep }) {
    if (where === "free") return ["Sonnet 5.6", "It’s the default on the free plan. Opus 5.6 needs a paid one."];
    if (where === "api" && keep === "no")
      return ["Sonnet 5.6", "On self-serve API accounts Anthropic stores Opus 5.6 data for 30 days, so Opus is out."];
    if (job === "hard") return ["Opus 5.6", "Long coding and knowledge work is what it’s best at. It answers slower than Sonnet."];
    return ["Sonnet 5.6", "It’s the faster one, with strong results. Go up to Opus when a job gets long and hard."];
  }
  const apiCost = (input, output) => [4 * input + 20 * output, 2 * input + 10 * output];

  /* ---------- Episode 002 ---------- */
  function recover({ copy, key, test }) {
    if (!copy) return ["bad", "lost", "Gone.", "The only backup was on the server that just died."];
    if (!key) return ["bad", "locked", "Locked out.", "You have the backup, but the master password was only inside the vault."];
    if (!test) return ["warn", "maybe", "Maybe.", "You never tried this backup, so today you find out if it opens."];
    return ["good", "back", "All three logins are back.", "You already knew they would be."];
  }

  /* ---------- Episode 001 ---------- */
  const LICENSES = {
    apache: ["Apache-2.0", "ok"],
    mit: ["MIT", "ok"],
    mpl: ["MPL-2.0", "ok"],
    nc: ["Non-commercial", "no"],
    none: ["I can’t find one", "ask"],
  };
  const VOICES = { "Kokoro-82M": ["apache", "apache"], "XTTS-v2": ["mpl", "nc"], "F5-TTS": ["mit", "nc"] };
  function canEarn(code, weights) {
    const got = [LICENSES[code][1], LICENSES[weights][1]];
    if (got[1] === "no") return ["bad", "No.", "The weights are non-commercial, whatever the code license says."];
    if (got[0] === "no") return ["bad", "No.", "The code is non-commercial."];
    if (got.includes("ask")) return ["warn", "Not yet.", "Without a license you don’t have permission. Ask the author first."];
    return ["good", "Yes.", "Both licenses allow commercial use. Read them for the conditions, such as keeping the notice."];
  }

  /* ---------- Episode 008 ---------- */
  // Made-up walks: step rate, strength, and how strong the second and third wave are
  const WALKS = { A: [3, 20, 0.1, 0], B: [8, 11, 0.15, 0], C: [4, 14, 0.95, 0.15], X: [5.5, 9, 0.2, 1.3] };
  function walkPath(id, shift = 0, noise = 0) {
    const [rate, power, second, third] = WALKS[id];
    let d = "";
    for (let x = 0; x <= 300; x += 3) {
      const t = (x / 300) * Math.PI * 2 * rate + shift;
      const y = Math.sin(t) + second * Math.sin(2 * t + 0.9) + third * Math.sin(2.7 * t);
      d += `${x ? "L" : "M"}${x} ${(32 - y * power * 0.72 + (Math.random() - 0.5) * noise).toFixed(1)}`;
    }
    return d;
  }
  const wave = (d, name) => `<svg viewBox="0 0 300 64" preserveAspectRatio="none" aria-hidden="true"><path class="${name}" d="${d}"/></svg>`;

  /* ---------- Episode 003 ---------- */
  const PLANS = [
    {
      job: "Send the invoice to Nora",
      steps: ["Open Mail", "Attach invoice-0412.pdf", "Send it to: All contacts", "Click Send"],
      wrong: 2,
      oops: "Your whole address book just got Nora’s invoice.",
    },
    {
      job: "Book one seat on the 9:00 train",
      steps: ["Open the train website", "Pick two first-class seats", "Choose the 9:00 departure", "Click Pay"],
      wrong: 1,
      oops: "You’re on the 9:00 train. Twice, in first class.",
    },
    {
      job: "Clean up old screenshots",
      steps: ["Open the Desktop folder", "Select screenshots older than 30 days", "Select the folder “Taxes” too", "Move it all to the Trash"],
      wrong: 2,
      oops: "The screenshots are gone. So is your tax folder.",
    },
  ];

  /* ---------- Episode 010 ---------- */
  const NOT_TESTED = "That’s the one. We only have switch-off results for Samsung and LG, so we can’t say how well it works on this brand.";
  const TVS = {
    Samsung: [
      "Viewing Information Services",
      "maybe",
      "Traffic that looks like tracking still appeared in 41 of 60 antenna tests. It’s encrypted, so nobody outside can tell what’s in it. A 2024 study saw none after opting out.",
    ],
    LG: ["Live Plus", "off", "In the study, the tracking traffic stopped."],
    "Sony, Google TV": ["Samba Interactive TV", "off", NOT_TESTED],
    Vizio: ["Viewing Data", "off", NOT_TESTED],
    Roku: ["Use info from TV inputs", "off", NOT_TESTED],
    "Fire TV": ["Automatic Content Recognition", "off", NOT_TESTED],
  };

  /* ---------- Shared parts ---------- */
  /* ---------- Episode 013: a cat that exists only in motion ---------- */
  // Same noise and same cat as the panel in the video, at half its height: a dot is 1 pixel wide and 3 tall.
  const CAT = { cols: 124, rows: 432, dot: 3, loop: 512 };
  const noise = (seed) =>
    Uint8Array.from({ length: CAT.loop * CAT.cols }, () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) >>> 31;
    });
  const inCat = (x, y) => {
    const u = x - 15.5;
    let d = (1 - Math.hypot(u / 10.42, (y - 20.08) / 8.96)) * 9.6;
    for (const side of [-1, 1]) {
      const lean = 7.2 - u * side;
      d = Math.max(d, Math.min((y - 5.5 - Math.abs(lean) / (lean > 0 ? 0.82 : 0.25)) * 0.45, 17 - y));
      d = Math.min(d, Math.max(Math.abs(u - side * 4) - 1.04, Math.abs(y - 19) - 1.54));
    }
    return d > 0;
  };
  let catData; // made on first use, the other episodes don't need it
  // One still picture: 0 or 1 per pixel, plus 2 inside the cat. `up` and `down` say how far each group has slid.
  const catFrame = (up, down) => {
    const { cols, rows, dot, loop } = CAT;
    catData ??= {
      inside: noise(1303),
      outside: noise(1304),
      mask: Uint8Array.from({ length: 31 * 36 }, (_, i) => inCat((i % 31) + 0.5, Math.floor(i / 31) + 0.5)),
    };
    const { inside, outside, mask } = catData;
    const from = (y) => (((Math.floor(y / dot) % loop) + loop) % loop) * cols;
    const out = new Uint8Array(cols * rows);
    for (let y = 0; y < rows; y++) {
      const a = from(y + up);
      const b = from(y - down);
      const cells = Math.floor(y / 12) * 31;
      for (let x = 0; x < cols; x++) out[y * cols + x] = mask[cells + (x >> 2)] ? inside[a + x] + 2 : outside[b + x];
    }
    return out;
  };
  const drawCat = (canvas, s) => {
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(CAT.cols, CAT.rows);
    const colors = [0xff000000, 0xffffffff, ...(s.color ? [0xff00174d, 0xff004dff] : [0xff000000, 0xffffffff])]; // ABGR
    const px = new Uint32Array(image.data.buffer);
    catFrame(Math.floor(s.up), Math.floor(s.down)).forEach((v, i) => (px[i] = colors[v]));
    ctx.putImageData(image, 0, 0);
  };

  const act = (name, label, main = "") => `<button class="key ${main && "key--primary"}" type="button" data-act="${name}" data-sfx="key">${label}</button>`;
  const seg = (key, label, options) =>
    `<div class="seg" role="group" aria-label="${label}">${options
      .map(([value, text]) => `<button class="seg-btn" type="button" data-key="${key}" data-value="${value}" data-sfx="key">${text}</button>`)
      .join("")}</div>`;
  const onOff = (key, label) =>
    `<button class="lab-switch" type="button" data-toggle="${key}" data-sfx="key"><span>${label}</span><i aria-hidden="true"></i></button>`;
  const range = (key, label, min, max) =>
    `<label class="lab-range"><span>${label}</span><output data-out="${key}"></output><input type="range" data-key="${key}" min="${min}" max="${max}" /></label>`;
  const verdict = `<p class="lab-verdict" data-out="verdict" role="status"></p>`;
  const row = (...parts) => `<div class="lab-row">${parts.join("")}</div>`;
  const num = (n) => n.toLocaleString("en-US");

  // Episode 014, oldest first: [place, does it mention AI or training, what we found]
  const PAPERS = [
    ["Privacy policy, November 2025", true, "<b>Already there.</b> It mentions training machine learning models. This is a separate document from the contract."],
    ["Terms, July 2026", false, "<b>Nothing.</b> We searched for AI, artificial, machine learning, train and algorithm. No hits, though the licence did cover developing the platform."],
    ["New terms, section 4.9", true, "<b>Spelled out.</b> The licence now includes “training, testing and improving our AI products”. It applies from January 14, 2027."],
    ["The short summary under 4.9", false, "<b>Not a word about AI.</b> If you only read the summary of that section, you’d miss it."],
  ];

  // Episode 015: [app, what the phone shows, what the iPhone screenshot shows, why]
  const SHOTS = [
    ["Bluesky", "Follow button", "Bluesky logo", "<b>The button is gone.</b> It sits in a password field, so the iPhone leaves it out and the logo underneath shows."],
    ["Threads", "Plain post", "Post + logo", "<b>A logo appears in the corner.</b> We haven’t seen the code, so we can’t say it’s the same trick."],
    ["Signal", "Recovery key", "No key", "<b>The key is left out.</b> Same password setting, used to protect you."],
    ["Telegram", "Secret chat", "No messages", "<b>The chat is left out.</b> Secret chats, copy-protected chats and login codes do this. Ordinary chats don’t."],
  ];

  // Each lab: state() gives a fresh state, paint(tools, state, changed key) runs after every change, `on` handles its own buttons.
  const labs = {
    "015": {
      title: "Take the screenshot",
      hint: "Pick an app, guess what an iPhone screenshot will change, then take it.",
      state: () => ({ app: "0", shots: new Set() }),
      html: `${seg("app", "App", SHOTS.map(([name], i) => [String(i), name]))}
        <dl class="lab-shots"><div><dt>On the phone</dt><dd data-out="phone"></dd></div><div><dt>In the screenshot</dt><dd data-out="shot"></dd></div></dl>
        ${verdict}
        ${row(act("shoot", "Take a screenshot", "main"), act("reset", "Start over"))}`,
      note: "A simulation, not a real screenshot. Bluesky and Threads are what we saw on an iPhone. Signal and Telegram come from their public code. Checked December 30, 2026.",
      on: {
        shoot: (s) => s.shots.add(s.app),
        reset: (s) => s.shots.clear(),
      },
      paint({ el, out, tone }, s) {
        const [, phone, shot, why] = SHOTS[s.app];
        const taken = s.shots.has(s.app);
        out("phone", phone);
        out("shot", taken ? shot : "?");
        el.querySelector(".lab-shots").toggleAttribute("data-taken", taken);
        tone(taken ? "warn" : "");
        out("verdict", taken ? why : "No screenshot yet. What do you think will change?");
      },
    },

    "014": {
      title: "Search the fine print",
      hint: "Four places, oldest first. Guess which ones mention AI or training, then tap to search them.",
      state: () => ({ open: new Set(), last: -1 }),
      html: `<ol class="lab-steps">${PAPERS.map(([name], i) => `<li><button type="button" data-step="${i}" data-sfx="key">${name}</button></li>`).join("")}</ol>
        ${verdict}
        ${row(act("reset", "Start over"))}`,
      note: "Our reading of TikTok’s documents for the EEA, UK and Switzerland, checked December 27, 2026. Not legal advice.",
      on: {
        step(s, i) {
          s.last = +i;
          s.open.add(s.last);
        },
        reset(s) {
          s.open.clear();
          s.last = -1;
        },
      },
      paint({ el, out, tone }, s) {
        el.querySelectorAll("[data-step]").forEach((b, i) => (b.dataset.mark = s.open.has(i) ? (PAPERS[i][1] ? "found" : "missing") : ""));
        const paper = PAPERS[s.last];
        tone(paper?.[1] ? "warn" : "");
        out("verdict", paper ? paper[2] : "Nothing searched yet. Which one would you check first?");
      },
    },

    "013": {
      title: "Freeze the cat",
      hint: "Set the dots moving, then freeze them. Or leave them moving and take a real screenshot.",
      state: () => ({ on: false, seen: false, same: false, color: false, up: 0, down: 0 }),
      html: `<canvas class="lab-cat" width="${CAT.cols}" height="${CAT.rows}" role="img" aria-label="Panel of black and white dots. A cat appears only while the dots move."></canvas>
        ${verdict}
        ${row(act("go", "Move the dots", "main"))}
        ${onOff("same", "Slide every dot the same way")}
        ${onOff("color", "Color the cat’s dots")}`,
      note: "Drawn live in your browser with the same cat and the same random dots as the video. The pattern flickers while it moves.",
      on: {
        go(s) {
          s.on = !s.on;
          s.seen = true;
        },
      },
      paint({ el, out, tone }, s) {
        const canvas = el.querySelector("canvas");
        // Stop on whole dots, or cut dots along the edge would hint at the shape
        if (!s.on) for (const way of ["up", "down"]) s[way] = Math.round(s[way] / CAT.dot) * CAT.dot;
        drawCat(canvas, s);
        if (s.on && !s.running) {
          s.running = true;
          let last = performance.now();
          const tick = (now) => {
            s.running = s.on && canvas.isConnected; // another episode replaces the canvas
            if (!s.running) return;
            const step = Math.min(Math.max(now - last, 0), 50) * 0.06; // 60 rows a second on any screen
            last = now;
            s.up += s.same ? -step : step;
            s.down += step;
            const { top, bottom } = canvas.getBoundingClientRect();
            if (bottom > 0 && top < innerHeight) drawCat(canvas, s);
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
        el.querySelector("[data-act=go]").textContent = s.on ? "Freeze" : "Move the dots";
        tone(s.color ? "warn" : s.on ? (s.same ? "bad" : "good") : s.seen ? "bad" : "");
        out(
          "verdict",
          s.color
            ? "<b>Now anyone can see it.</b> The color does the job that motion did before."
            : s.on
              ? s.same
                ? "<b>No cat, even in motion.</b> When every dot slides down together, nothing stands out."
                : "<b>There’s the cat.</b> Its dots slide up, all the others slide down."
              : s.seen
                ? "<b>Gone.</b> A still picture can’t show which way a dot was going."
                : "<b>Only noise so far.</b> Something is hiding in there.",
        );
      },
    },

    "011": {
      title: "Break it yourself",
      hint: "This is the real code from the video. Tap pieces to break them and see how much the backup can take.",
      state: () => ({ broken: new Set(), corner: false }),
      html: `${qrSvg()}
        <div class="lab-halves">${["A", "B"]
          .map((half) => `<div><p><span>Half ${half}</span><b data-out="half${half}"></b></p><div class="lab-pips" data-half="${half}" aria-hidden="true">${"<i></i>".repeat(LIMIT)}</div></div>`)
          .join("")}</div>
        ${verdict}
        ${row(act("limit", "Break 22", "main"), act("one", "Break one"), act("corner", "Hit the corner"), act("reset", "Repair"))}`,
      note: "The code is split into two halves, and each can repair 11 broken pieces. Reading this on a phone? Open the page on a second screen and scan it from there.",
      on: {
        one(s) {
          const next = [...BREAKS, ...Array(PIECES).keys()].find((p) => !s.broken.has(p));
          if (next !== undefined) s.broken.add(next);
        },
        limit(s) {
          s.broken = new Set(BREAKS.slice(0, 22));
          s.corner = false;
        },
        corner: (s) => (s.corner = true),
        reset(s) {
          s.broken = new Set();
          s.corner = false;
        },
        piece(s, id) {
          if (id === "corner") s.corner = !s.corner;
          else if (!s.broken.delete(+id)) s.broken.add(+id);
        },
      },
      paint({ el, out, tone }, s) {
        const { halves, reads } = qrState(s.broken, s.corner);
        let i = 0;
        for (const g of el.querySelectorAll("[data-piece]")) {
          const off = g.dataset.piece === "corner" ? s.corner : s.broken.has(+g.dataset.piece);
          if (off && !g.classList.contains("is-broken")) g.style.setProperty("--i", i++);
          g.classList.toggle("is-broken", off);
        }
        halves.forEach((n, half) => {
          const id = "AB"[half];
          out(`half${id}`, `${n} of ${LIMIT}`);
          const pips = el.querySelector(`[data-half="${id}"]`);
          pips.classList.toggle("is-over", n > LIMIT);
          [...pips.children].forEach((pip, k) => pip.classList.toggle("is-on", k < n));
        });
        const total = s.broken.size;
        const over = halves.findIndex((n) => n > LIMIT);
        tone(!reads ? "bad" : total === 22 ? "warn" : "good");
        out(
          "verdict",
          s.corner
            ? "<b>Blind.</b> Scanners use this corner to find the code, and it has no backup. None of the three we tried read it without the corner."
            : over >= 0
              ? `<b>Dead.</b> Half ${"AB"[over]} lost ${halves[over]} pieces and can only repair ${LIMIT}.`
              : total === 22
                ? "<b>Still scans.</b> 22 broken, and all 44 backup pieces are used up. One more and it’s dead."
                : total
                  ? `<b>Still scans.</b> ${total} broken, ${44 - 2 * total} of 44 backup pieces left.`
                  : "<b>Works.</b> 26 pieces hold the link, 44 are backup.",
        );
      },
    },

    "010": {
      title: "Find the switch on your TV",
      hint: "Pick your brand, then turn it off.",
      state: () => ({ tv: "Samsung", on: true }),
      html: `${seg("tv", "TV brand", Object.keys(TVS).map((name) => [name, name]))}
        <div class="lab-tv">
          <p>Settings <span data-out="brand"></span></p>
          ${onOff("on", `<span data-out="setting"></span>`)}
          <div class="lab-wire" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--i:${i}"></i>`).join("")}</div>
        </div>
        ${verdict}`,
      note: "The menu is our illustration. Names vary by model and year, so if yours is missing, try the search in the TV’s settings.",
      paint({ el, out, tone }, s, changed) {
        if (changed === "tv") s.on = true;
        const [setting, off, text] = TVS[s.tv];
        out("brand", s.tv);
        out("setting", setting);
        el.querySelector(".lab-wire").dataset.flow = s.on ? "on" : off;
        tone(s.on ? "bad" : s.tv === "LG" ? "good" : "warn");
        out("verdict", s.on ? "<b>On.</b> If you said yes at setup, the TV can fingerprint what you watch, even what you plug into HDMI." : `<b>Off.</b> ${text}`);
      },
    },

    "008": {
      title: "You be the AI",
      hint: "You’ve learned three walks. Someone just crossed the Wi-Fi. Who was it?",
      state: () => ({ who: "ABCX"[Math.floor(Math.random() * 4)], guess: "", right: 0, played: 0 }),
      html: `<div class="lab-mystery"><p>New signal</p><div data-out="signal"></div></div>
        <div class="lab-walks" role="group" aria-label="Who was it?">
          ${["A", "B", "C"].map((id) => `<button type="button" data-guess="${id}" data-sfx="key">${wave(walkPath(id), "known")}<b>Walker ${id}</b></button>`).join("")}
          <button type="button" data-guess="X" data-sfx="key"><span aria-hidden="true">?</span><b>None of them</b></button>
        </div>
        ${verdict}
        ${row(act("next", "Next person", "main"), `<span class="lab-score" data-out="score"></span>`)}`,
      note: "We made these signals up. The AI in the study learned 161 people and got 99.5% right.",
      on: {
        guess(s, id) {
          if (s.guess) return;
          s.guess = id;
          s.played++;
          if (id === s.who) s.right++;
        },
        next(s) {
          s.who = "ABCX".replace(s.who, "")[Math.floor(Math.random() * 3)];
          s.guess = "";
        },
      },
      paint({ el, out, tone }, s) {
        if (s.drawn !== s.who) out("signal", wave(walkPath((s.drawn = s.who), 1 + Math.random() * 4, 5), "new"));
        for (const b of el.querySelectorAll("[data-guess]")) {
          b.setAttribute("aria-disabled", !!s.guess);
          b.dataset.mark = s.guess && b.dataset.guess === s.who ? "right" : s.guess === b.dataset.guess ? "wrong" : "";
        }
        const hit = s.guess === s.who;
        tone(!s.guess ? "" : hit ? "good" : "bad");
        out("score", s.played ? `${s.right} of ${s.played} right` : "");
        out(
          "verdict",
          !s.guess
            ? "Compare the shape: how fast, how high, how many bumps."
            : `<b>${hit ? "Right" : "No"}, it was ${s.who === "X" ? "a stranger" : `Walker ${s.who}`}.</b> ${s.who === "X" ? "The AI can only name walks it has learned." : ""}`,
        );
      },
    },

    "007": {
      title: "Write your own dress code",
      hint: "Type a word and wear it. Or tap the table to read the dress in the video.",
      state: () => ({ word: "HELLO" }),
      html: `<label class="lab-field"><span>Your word</span><input type="text" data-key="word" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" /></label>
        <div class="lab-dress">
          <svg viewBox="0 0 170 200" role="img" aria-label="A dress and a suit striped in the colors of your word">
            <clipPath id="lab-gown"><path d="M27 8l8 14h10l8-14 5 4-4 38q2 20 24 146H2q22-126 24-146l-4-38z"/></clipPath>
            <clipPath id="lab-suit"><path d="M112 10h12l6 14 6-14h12l18 10v88h-11v88h-22l-3-70-3 70h-22v-88H94V20z"/></clipPath>
            <g clip-path="url(#lab-gown)" data-out="gown"></g><g clip-path="url(#lab-suit)" data-out="suit"></g>
          </svg>
          <table><caption>Dress color picks the row, suit color the column</caption>
            <tr><td></td>${COLORS.map(([name, hex]) => `<th scope="col"><i style="background:${hex}"></i><span class="sr-only">${name} suit</span></th>`).join("")}</tr>
            ${GRID.map(
              (line, r) =>
                `<tr><th scope="row"><i style="background:${COLORS[r][1]}"></i><span class="sr-only">${COLORS[r][0]} dress</span></th>${[...line]
                  .map((ch) => `<td><button type="button" data-letter="${ch}" data-sfx="key">${ch}</button></td>`)
                  .join("")}</tr>`,
            ).join("")}
          </table>
        </div>
        ${verdict}
        ${row(act("back", "Delete last"), act("clear", "Clear"))}`,
      note: "This is our code, not the one the AI agents used. I and J share a square.",
      on: {
        letter: (s, ch) => (s.word += ch),
        back: (s) => (s.word = s.word.slice(0, -1)),
        clear: (s) => (s.word = ""),
      },
      paint({ el, out, tone }, s) {
        s.word = letters(s.word);
        const input = el.querySelector("input");
        if (input.value !== s.word) input.value = s.word;
        const code = encode(s.word);
        const h = 200 / (code.length || 1);
        const bands = (part, x) =>
          code.map((pair, i) => `<rect x="${x}" y="${i * h}" width="85" height="${h + 0.5}" fill="${COLORS[pair[part]][1]}"/>`).join("") ||
          `<rect x="${x}" width="85" height="200" fill="#3a3f4b"/>`;
        out("gown", bands(0, 0));
        out("suit", bands(1, 85));
        for (const b of el.querySelectorAll("[data-letter]")) b.classList.toggle("is-on", s.word.includes(b.dataset.letter));
        const read = solved(s.word);
        const last = code[code.length - 1];
        tone(read ? "good" : "");
        out(
          "verdict",
          read
            ? "<b>You read our dress.</b> Those are the three words from the video."
            : last
              ? `<b>${s.word.slice(-1)}</b> is a ${COLORS[last[0]][0]} dress next to a ${COLORS[last[1]][0]} suit. Read from top to bottom.`
              : "Type a word, or pause the video on the dress and tap the letters you find.",
        );
      },
    },

    "005": {
      title: "How much does it read again?",
      hint: "Drag to make the chat longer. Each bar is one reply, and its height is what the model has to read for it.",
      state: () => ({ turns: 30, split: false }),
      html: `<div class="lab-bars" data-out="bars" aria-hidden="true"></div>
        ${range("turns", "Messages you send", 1, 60)}
        ${onOff("split", "New chat every 10 messages")}
        ${verdict}`,
      note: "We only count messages, as if all were the same length. Apps can cache the part that repeats.",
      paint({ out, tone }, s) {
        const split = s.split ? 10 : s.turns;
        const sum = reread(s.turns, split);
        const whole = reread(s.turns);
        out("turns", s.turns);
        out("bars", Array.from({ length: s.turns }, (_, i) => `<i style="height:${((1 + (i % split)) / 60) * 100}%"></i>`).join(""));
        tone(sum < whole ? "good" : "");
        out(
          "verdict",
          sum < whole
            ? `<b>${num(sum)} instead of ${num(whole)}.</b> That’s how many times an old message gets read again, answer included.`
            : `<b>Old messages read again: ${num(sum)}.</b> ${s.turns > 1 ? `Message ${s.turns} alone brings back all ${s.turns - 1} before it, with their answers.` : "Nothing to repeat yet."}`,
        );
      },
    },

    "004": {
      title: "Which one do you need?",
      hint: "Answer two or three questions.",
      state: () => ({ where: "free", job: "quick", keep: "yes", input: 20, output: 5 }),
      html: `<div class="lab-ask"><p>Where do you use Claude?</p>${seg("where", "Where do you use Claude?", [["free", "App, free"], ["paid", "App, paid"], ["api", "API"]])}</div>
        <div class="lab-ask"><p>What for?</p>${seg("job", "What for?", [["quick", "Everyday tasks"], ["hard", "Long coding or research"]])}</div>
        <div class="lab-api">
          <div class="lab-ask"><p>Can Anthropic keep your data for 30 days?</p>${seg("keep", "Can Anthropic keep your data for 30 days?", [["yes", "Yes"], ["no", "No"]])}</div>
          ${range("input", "Tokens in, millions a month", 1, 200)}
          ${range("output", "Tokens out, millions a month", 1, 100)}
        </div>
        ${verdict}`,
      note: "API costs use Anthropic’s list prices, without caching or batch discounts.",
      paint({ el, out, tone }, s) {
        const api = s.where === "api";
        el.querySelector(".lab-api").hidden = !api;
        out("input", `${s.input}M`);
        out("output", `${s.output}M`);
        const [model, why] = pickModel(s);
        const [opus, sonnet] = apiCost(s.input, s.output);
        tone("good");
        out("verdict", `<b>${model}.</b> ${why}${api ? ` Your month: Sonnet $${num(sonnet)}, Opus $${num(opus)}.` : ""}`);
      },
    },

    "003": {
      title: "Would you catch it?",
      hint: "An AI planned these clicks. One of them is wrong.",
      state: () => ({ plan: 0, ran: false, pick: -1 }),
      html: `<p class="lab-job">You asked: <b data-out="job"></b></p><ol class="lab-steps" data-out="steps"></ol>
        ${verdict}
        ${row(act("run", "Just let it click"), act("next", "Next task"))}`,
      note: "We made these plans up, and this isn’t how Freefall looks. Its Dry-run lets you check each step before it clicks.",
      on: {
        run: (s) => (s.ran = s.pick !== PLANS[s.plan].wrong),
        step(s, i) {
          if (!s.ran && s.pick !== PLANS[s.plan].wrong) s.pick = +i;
        },
        next(s) {
          s.plan = (s.plan + 1) % PLANS.length;
          s.ran = false;
          s.pick = -1;
        },
      },
      paint({ el, out, tone }, s) {
        const plan = PLANS[s.plan];
        const caught = s.pick === plan.wrong;
        out("job", plan.job);
        out("steps", plan.steps.map((step, i) => `<li><button type="button" data-step="${i}" data-sfx="key" style="--i:${i}">${step}</button></li>`).join(""));
        el.querySelectorAll("[data-step]").forEach((b, i) => {
          b.dataset.mark = s.ran ? (i === plan.wrong ? "wrong" : "done") : caught && i === plan.wrong ? "caught" : s.pick === i ? "fine" : "";
          b.setAttribute("aria-disabled", s.ran || caught);
        });
        el.querySelector("[data-act=run]").setAttribute("aria-disabled", s.ran || caught);
        tone(s.ran ? "bad" : caught ? "good" : "");
        out(
          "verdict",
          s.ran
            ? `<b>Too late.</b> ${plan.oops}`
            : caught
              ? "<b>Caught it.</b> Nothing has been clicked yet, so you can still fix the plan. That’s what Dry-run is for."
              : s.pick >= 0
                ? "That step is fine. Read the others again."
                : "Tap the step you’d stop.",
        );
      },
    },

    "002": {
      title: "Pull the plug",
      hint: "Set up your backup the way it is today. Then kill the server.",
      state: () => ({ copy: false, key: false, test: false, dead: false }),
      html: `<div class="lab-server"><p><i class="led" aria-hidden="true"></i><span data-out="server"></span></p>
          <ul>${["Email", "Bank", "Photos"].map((name) => `<li><b>${name}</b><span data-login></span></li>`).join("")}</ul></div>
        ${onOff("copy", "A backup is stored on another machine")}
        ${onOff("key", "I know the master password without the vault")}
        ${onOff("test", "I’ve restored this backup once")}
        ${verdict}
        ${row(act("plug", "Pull the plug", "main"))}`,
      note: "A simulation with made-up logins. For the real thing, do the recovery drill on this page with a test vault.",
      on: { plug: (s) => (s.dead = !s.dead) },
      paint({ el, out, tone }, s, changed) {
        if (changed) s.dead = false;
        const [mood, state, bold, rest] = recover(s);
        el.querySelector(".lab-server").dataset.state = s.dead ? state : "up";
        out("server", s.dead ? "Server is dead" : "Server is running");
        for (const cell of el.querySelectorAll("[data-login]")) cell.textContent = s.dead ? { lost: "Lost", locked: "Locked", maybe: "?", back: "Restored" }[state] : "In the vault";
        tone(s.dead ? mood : "");
        out("verdict", s.dead ? `<b>${bold}</b> ${rest}` : "Three logins, one server. Ready?");
        el.querySelector("[data-act=plug]").textContent = s.dead ? "Plug it back in" : "Pull the plug";
      },
    },

    "001": {
      title: "Can you earn money with it?",
      hint: "Pick a voice, or set the two licenses of any other model.",
      state: () => ({ voice: "Kokoro-82M", code: "apache", weights: "apache" }),
      html: `${seg("voice", "Voice model", Object.keys(VOICES).map((name) => [name, name]))}
        <div class="lab-gates">${[["code", "Code license"], ["weights", "Weights license"]]
          .map(
            ([key, label]) =>
              `<label data-gate="${key}"><span>${label}</span><select data-key="${key}">${Object.entries(LICENSES)
                .map(([id, [name]]) => `<option value="${id}">${name}</option>`)
                .join("")}</select><b data-out="${key}Gate"></b></label>`,
          )
          .join("")}</div>
        ${verdict}`,
      note: "A quick check, not legal advice. The license text always wins.",
      paint({ el, out, tone }, s, changed) {
        if (changed === "voice") [s.code, s.weights] = VOICES[s.voice];
        else if (changed) s.voice = Object.keys(VOICES).find((name) => VOICES[name].join() === `${s.code},${s.weights}`);
        for (const key of ["code", "weights"]) {
          const pass = LICENSES[s[key]][1];
          el.querySelector(`select[data-key=${key}]`).value = s[key];
          el.querySelector(`[data-gate=${key}]`).dataset.pass = pass;
          out(`${key}Gate`, { ok: "Pass", no: "Stop", ask: "Unclear" }[pass]);
        }
        const [mood, bold, rest] = canEarn(s.code, s.weights);
        tone(mood);
        out("verdict", `<b>${bold}</b> ${rest}`);
      },
    },
  };

  // What counts as a result. 001, 004 and 005 answer right away, so they only have a start.
  const DONE = {
    "002": (s) => s.dead,
    "003": (s) => s.ran || s.pick === PLANS[s.plan].wrong,
    "007": (s) => solved(s.word),
    "008": (s) => !!s.guess,
    "010": (s) => !s.on,
    "011": (s) => !qrState(s.broken, s.corner).reads,
    "013": (s) => s.seen && !s.on,
    "014": (s) => s.open.size === PAPERS.length,
    "015": (s) => s.shots.size > 0,
  };

  function start(el, lab, episode) {
    const s = lab.state();
    const track = (name) => document.dispatchEvent(new CustomEvent("fs:track", { detail: { name, data: { episode }, once: true } }));
    const played = () => {
      track("lab_start");
      if (DONE[episode]?.(s)) track("lab_result");
    };
    const tools = {
      el,
      out(name, html) {
        const box = el.querySelector(`[data-out="${name}"]`);
        // Writing the same thing again would drop focus and make screen readers repeat it
        if (box.lastHtml !== html) box.innerHTML = box.lastHtml = html;
      },
      tone: (mood) => (el.querySelector(".lab-verdict").dataset.tone = mood),
    };
    const paint = (changed) => {
      lab.paint(tools, s, changed);
      for (const b of el.querySelectorAll(".seg-btn")) b.setAttribute("aria-pressed", s[b.dataset.key] === b.dataset.value);
      for (const b of el.querySelectorAll("[data-toggle]")) b.setAttribute("aria-pressed", s[b.dataset.toggle]);
    };
    for (const input of el.querySelectorAll("input")) input.value = s[input.dataset.key];
    el.addEventListener("click", (event) => {
      const b = event.target.closest("button, [data-piece]");
      if (!b) return;
      const { key, value, toggle, act: name } = b.dataset;
      if (key) s[key] = value;
      else if (toggle) s[toggle] = !s[toggle];
      else if (name) lab.on[name](s);
      else for (const own of ["piece", "guess", "letter", "step"]) if (own in b.dataset) lab.on[own](s, b.dataset[own]);
      paint(key || toggle);
      played();
    });
    el.addEventListener("input", ({ target }) => {
      s[target.dataset.key] = target.type === "range" ? +target.value : target.value;
      paint(target.dataset.key);
      played();
    });
    paint();
  }

  window.FORKEDSTACK_LABS = Object.fromEntries(Object.entries(labs).map(([id, lab]) => [id, { ...lab, start: (el) => start(el, lab, id) }]));
  // For tools/site_labs.test.cjs in the production repo
  window.FORKEDSTACK_LAB_MATH = { ROWS, BREAKS, pieces, qrState, encode, GRID, reread, pickModel, apiCost, recover, canEarn, CAT, catFrame, DONE };
})();
