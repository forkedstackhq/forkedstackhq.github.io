// Savings calculator: pick subscriptions, fork the stack, share the receipt.
(() => {
  const HOME = "https://forkedstackhq.github.io/";
  const EXAMPLE = ["icloud", "elevenlabs", "figma", "acrobat", "chatgpt"];
  const subs = new Map(window.FORKEDSTACK_SUBS.map((sub) => [sub.id, sub]));
  const tools = new Map(window.FORKEDSTACK_TOOLS.map((tool) => [tool.id, tool]));

  /* ---------- Sums and links, checked by stack.test.cjs ---------- */

  const parse = (search) =>
    [...new Set((new URLSearchParams(search).get("stack") || "").split(","))].filter((id) => subs.has(id));
  const total = (ids) => ids.reduce((sum, id) => sum + subs.get(id).year, 0);
  const money = (amount, ids = []) =>
    (ids.some((id) => subs.get(id).approx) ? "≈" : "") + "$" + amount.toLocaleString("en-US");
  const toolIds = (ids) => [...new Set(ids.map((id) => subs.get(id).tool))];
  const shareLink = (ids) => `${HOME}?stack=${ids.join(",")}&utm_source=receipt&utm_medium=share`;

  if (typeof document === "undefined") {
    window.FORKEDSTACK_MATH = { parse, total, money, toolIds, shareLink };
    return;
  }

  /* ---------- State ---------- */

  const $ = (id) => document.getElementById(id);
  const icon = (name) => `<svg class="i" aria-hidden="true"><use href="#${name}"/></svg>`;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const track = (name, data) => document.dispatchEvent(new CustomEvent("fs:track", { detail: { name, data } }));
  const toolOf = (id) => tools.get(subs.get(id).tool);
  const stage = $("stage");
  const stack = $("stack");
  const checked = new Date(`${window.FORKEDSTACK_CHECKED}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  let picks = parse(location.search);
  let shared = picks.length > 0;
  let forked = false;
  const current = () => (picks.length ? picks : EXAMPLE);

  /* ---------- The 3D stack: paid app on the front of each slab, free tool on its back ---------- */

  function makeSlab(id) {
    const tool = toolOf(id);
    const free = tool.terms ? "" : "good";
    const slab = document.createElement("div");
    slab.className = "slab";
    slab.dataset.sub = id;
    slab.innerHTML = `
      <div class="face front"><i class="bad"></i><span>${subs.get(id).name}</span><b class="bad">${money(subs.get(id).year, [id])}</b></div>
      <div class="face back"><i class="${free}"></i><span>${tool.name}</span><b class="${free}">$0</b></div>
      <div class="face left"></div><div class="face right"></div><div class="face top"></div>`;
    return slab;
  }

  function drawStack() {
    const ids = current();
    const old = new Map([...stack.querySelectorAll(".slab:not(.is-out)")].map((slab) => [slab.dataset.sub, slab]));
    stack.style.setProperty("--n", ids.length);
    ids.forEach((id, i) => {
      const slab = old.get(id) || makeSlab(id);
      slab.style.setProperty("--i", i);
      if (!old.delete(id)) stack.append(slab);
    });
    for (const slab of old.values()) {
      slab.classList.add("is-out");
      setTimeout(() => slab.remove(), reduced.matches ? 0 : 240);
    }
  }

  // Odometer: one cell per character of the biggest possible amount, unused cells fold away
  const longest = [...money(total([...subs.keys()]), [...subs.keys()])];
  function roll(box, text) {
    if (!box.firstChild) {
      const cells = longest.map((char, i) =>
        /\d/.test(char)
          ? `<span class="reel" style="--d:0;--k:${longest.length - 1 - i}"></span>`
          : `<span${char === "," ? ' class="thin"' : ""}>${char}</span>`,
      );
      box.innerHTML = `<span class="sr-only"></span><span class="reels" aria-hidden="true">${cells.join("")}</span>`;
      void box.offsetWidth; // so the first amount rolls up from zero
    }
    box.firstChild.textContent = text;
    const digits = text.replace(/[≈$]/g, "").padStart(longest.length);
    [...box.lastChild.children].forEach((cell, i) => {
      const char = /[≈$]/.test(longest[i]) ? (text.includes(longest[i]) ? longest[i] : " ") : digits[i];
      cell.toggleAttribute("data-off", char === " ");
      if (cell.className === "reel") cell.style.setProperty("--d", Number(char));
    });
  }

  function drawBill() {
    const ids = current();
    const count = toolIds(ids).length;
    const mine = shared ? "Shared stack" : "Your stack";
    $("sum-label").textContent = `${picks.length ? mine : "Example stack"}${forked ? ", forked" : ", per year"}`;
    $("sum").classList.toggle("good", forked);
    roll($("sum"), forked ? "$0" : money(total(ids), ids));
    $("note-sum").hidden = !forked && !picks.length;
    roll($("note-sum"), money(forked ? total(ids) : Math.round(total(ids) / 12), ids));
    $("note-text").textContent = forked
      ? " a year you could stop paying. Hardware, electricity and your time aren't included."
      : picks.length
        ? " a month. Fork it to see the free tool behind each app."
        : "Tap the apps you pay for, or fork this one to see how it works.";
    $("fork").hidden = forked;
    $("receipt-open").hidden = !forked || !picks.length;
    $("see-tools").hidden = $("unfork").hidden = !forked;
    $("see-tools").textContent = `See ${count} ${count === 1 ? "tool" : "tools"}`;
    for (const chip of $("chips").children) chip.setAttribute("aria-pressed", String(picks.includes(chip.dataset.sub)));
  }

  function setForked(next) {
    forked = next;
    stack.classList.toggle("is-forked", forked);
    drawBill();
    if (!forked) return;
    const ids = current();
    $("announce").textContent = ids.map((id) => `${subs.get(id).name}: ${toolOf(id).name}`).join(", ");
    track("stack_fork", { apps: ids.length, per_year: total(ids), example: String(!picks.length) });
  }

  function toggle(id) {
    picks = picks.includes(id) ? picks.filter((pick) => pick !== id) : [...picks, id];
    shared = false;
    const url = new URL(location.href);
    if (url.searchParams.has("stack")) {
      // The address no longer matches what is on screen
      url.searchParams.delete("stack");
      history.replaceState(history.state, "", url.href);
    }
    drawStack();
    if (picks.length) drawBill();
    else setForked(false);
  }

  /* ---------- Tap to fork, drag to look behind; past a quarter turn it stays there ---------- */

  let grab = null;
  const spin = (deg) => stack.style.setProperty("--spin", `${deg}deg`);
  stage.addEventListener("pointerdown", (event) => {
    if (event.button) return;
    grab = event.clientX;
    stage.setPointerCapture(event.pointerId);
    stack.dataset.hold = "";
  });
  stage.addEventListener("pointermove", (event) => {
    if (grab !== null) return spin((event.clientX - grab) * 0.6);
    if (event.pointerType !== "mouse" || reduced.matches) return;
    const box = stage.getBoundingClientRect();
    stack.style.setProperty("--tilt-y", `${((event.clientX - box.left) / box.width - 0.5) * 14}deg`);
    stack.style.setProperty("--tilt-x", `${((event.clientY - box.top) / box.height - 0.5) * -8}deg`);
  });
  const release = (event) => {
    if (grab === null) return;
    const deg = (event.clientX - grab) * 0.6;
    const done = event.type === "pointerup";
    grab = null;
    if (done && Math.abs(deg) > 90) {
      // Half a turn of the whole stack looks the same as half a turn of every slab, so swap one for the other
      setForked(!forked);
      spin(deg - 180 * Math.sign(deg));
    }
    void stack.offsetWidth;
    delete stack.dataset.hold;
    spin(0);
    if (done && Math.abs(deg) < 2) setForked(!forked);
  };
  stage.addEventListener("pointerup", release);
  stage.addEventListener("pointercancel", release);
  stage.addEventListener("pointerleave", () => {
    stack.style.removeProperty("--tilt-x");
    stack.style.removeProperty("--tilt-y");
  });

  /* ---------- Receipt: 1080 x 1920, clear of the Stories controls at the top and bottom ---------- */

  async function drawReceipt(ids) {
    const mono = (size, weight = 500) => `${weight} ${size}px "JetBrains Mono", monospace`;
    const display = (size) => `700 ${size}px "Space Grotesk", sans-serif`;
    await Promise.all([mono(30), mono(30, 700), display(60)].map((font) => document.fonts.load(font))).catch(() => {});

    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const c = canvas.getContext("2d");
    const [ink, soft] = ["#111318", "#5b626e"];
    const text = (value, x, y, font, color = ink, align = "left") => {
      c.font = font;
      c.fillStyle = color;
      c.textAlign = align;
      c.fillText(value, x, y);
      return c.measureText(value).width;
    };
    const dashes = (y) => {
      c.strokeStyle = "rgba(17,19,24,0.35)";
      c.lineWidth = 2;
      c.setLineDash([10, 9]);
      c.beginPath();
      c.moveTo(170, y);
      c.lineTo(910, y);
      c.stroke();
      c.setLineDash([]);
    };

    c.fillStyle = "#0a0d12";
    c.fillRect(0, 0, 1080, 1920);
    c.fillStyle = "rgba(255,255,255,0.04)";
    for (let at = 36; at < 1920; at += 72) {
      c.fillRect(0, at, 1080, 2);
      c.fillRect(at, 0, 2, 1920);
    }

    const row = Math.min(132, 800 / ids.length);
    const height = 632 + row * ids.length;
    const top = Math.round(Math.max(230, 930 - height / 2));

    // Paper with torn edges
    c.save();
    c.shadowColor = "rgba(0,0,0,0.65)";
    c.shadowBlur = 70;
    c.shadowOffsetY = 34;
    c.fillStyle = "#f4f3ef";
    c.beginPath();
    c.moveTo(110, top);
    for (let x = 110; x < 970; x += 20) {
      c.lineTo(x + 10, top - 11);
      c.lineTo(x + 20, top);
    }
    for (let x = 970; x > 110; x -= 20) {
      c.lineTo(x, top + height);
      c.lineTo(x - 10, top + height + 11);
    }
    c.lineTo(110, top + height);
    c.fill();
    c.restore();

    if (top > 400) text("What are you still paying for?", 540, top - 80, display(58), "#f8fafc", "center");
    text("ForkedStack", 170, top + 92, display(58));
    text("Subscriptions, per year", 170, top + 138, mono(26), soft);
    text(checked, 910, top + 138, mono(26), soft, "right");
    dashes(top + 172);

    const size = Math.min(38, row * 0.36);
    ids.forEach((id, i) => {
      const { name, plan, year } = subs.get(id);
      const tool = toolOf(id);
      const y = top + 172 + row * (i + 0.5);
      const wide = text(`${name} ${plan.split(",")[0]}`, 170, y, mono(size), soft);
      c.fillRect(170, y - size * 0.34, wide, 2);
      text(money(year, [id]), 910, y, mono(size), soft, "right");
      text(`→ ${tool.name}${tool.limit ? ` (${tool.limit.toLowerCase()})` : ""}`, 170, y + size * 1.22, mono(size, 700));
      text("$0", 910, y + size * 1.22, mono(size, 700), tool.terms ? ink : "#047857", "right");
    });

    const end = top + 196 + row * ids.length;
    dashes(end);
    text("Was", 170, end + 62, mono(32), soft);
    const was = text(money(total(ids), ids), 910, end + 62, mono(32), soft, "right");
    c.fillRect(910 - was, end + 51, was, 2);
    text("Now", 170, end + 178, mono(32, 700));

    // The selection box from the Shorts
    c.font = display(128);
    const zero = c.measureText("$0").width;
    const [x, y, w, h] = [886 - zero - 18, end + 94, zero + 36, 128];
    c.fillStyle = "#34d399";
    c.fillRect(x, y, w, h);
    text("$0", 886, end + 202, display(128), ink, "right");
    c.strokeStyle = "#ff4d00";
    c.fillStyle = "#f4f3ef";
    c.lineWidth = 4;
    c.strokeRect(x, y, w, h);
    for (const [px, py] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
      c.fillRect(px - 9, py - 9, 18, 18);
      c.strokeRect(px - 9, py - 9, 18, 18);
    }

    text("Subscription fees only. Hardware,", 170, end + 286, mono(24), soft);
    text("electricity and your time are extra.", 170, end + 320, mono(24), soft);
    text("forkedstackhq.github.io", 170, end + 386, mono(34, 700));

    return new Promise((done) => canvas.toBlob(done, "image/png"));
  }

  let receipt = null; // { file, link }
  async function openReceipt() {
    const ids = current();
    const blob = await drawReceipt(ids);
    receipt = { file: new File([blob], "forkedstack-receipt.png", { type: "image/png" }), link: shareLink(ids) };
    const image = $("receipt-image");
    URL.revokeObjectURL(image.src);
    image.src = URL.createObjectURL(blob);
    await image.decode().catch(() => {}); // otherwise the dialog can open blank for a moment
    image.alt = `${ids.map((id) => `${subs.get(id).name} to ${toolOf(id).name}`).join(", ")}. Was ${money(total(ids), ids)} a year, now $0 in subscription fees.`;
    $("receipt-save").href = image.src;
    $("receipt-link").textContent = receipt.link;
    $("receipt-share").hidden = !navigator.canShare?.({ files: [receipt.file] });
    $("receipt-save").classList.toggle("key--primary", $("receipt-share").hidden);
    $("receipt").showModal();
  }

  async function shareReceipt() {
    try {
      await navigator.share({ files: [receipt.file], text: `What are you still paying for? ${receipt.link}` });
      track("stack_share", { method: "share" });
    } catch {} // the visitor closed the share sheet; image and link are still on screen
  }

  /* ---------- Wiring ---------- */

  $("chips").innerHTML = [...subs.values()]
    .map(
      (sub) =>
        `<button class="chip" type="button" data-sub="${sub.id}"><span class="tick">${icon("plus")}${icon("check")}</span>${sub.name}</button>`,
    )
    .join("");
  $("prices").innerHTML = `
    <p>US prices without tax, read on ${checked}. ≈ marks a price from a third-party page, because the official one didn't show US dollars.</p>
    <table>
      <thead><tr><th scope="col">Plan</th><th scope="col">Price</th><th scope="col">A year</th></tr></thead>
      <tbody>${[...subs.values()]
        .map(
          (sub) =>
            `<tr><th scope="row"><a href="${sub.source}" target="_blank" rel="noopener">${sub.name}</a> ${sub.plan}</th><td>${sub.basis}</td><td>${money(sub.year, [sub.id])}</td></tr>`,
        )
        .join("")}</tbody>
    </table>`;

  $("chips").addEventListener("click", (event) => {
    const chip = event.target.closest("button");
    if (chip) toggle(chip.dataset.sub);
  });
  $("fork").addEventListener("click", () => {
    setForked(true);
    $(picks.length ? "receipt-open" : "see-tools").focus({ preventScroll: true });
  });
  $("unfork").addEventListener("click", () => {
    setForked(false);
    $("fork").focus({ preventScroll: true });
  });
  $("see-tools").addEventListener("click", () =>
    document.dispatchEvent(new CustomEvent("fs:tools", { detail: toolIds(current()) })),
  );
  $("receipt-open").addEventListener("click", openReceipt);
  $("receipt-share").addEventListener("click", shareReceipt);
  $("receipt-save").addEventListener("click", () => track("stack_share", { method: "image" }));
  $("receipt").addEventListener("click", (event) => {
    if (event.target === $("receipt")) $("receipt").close(); // the backdrop
    else if (event.target.closest(".copy")) track("stack_share", { method: "link" });
  });

  drawStack();
  drawBill();
})();
