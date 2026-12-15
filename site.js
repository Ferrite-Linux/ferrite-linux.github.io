// Ferrite website: the desktop preview, the app browser and the download picker.
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Swap an <img> with a short crossfade once the new picture has loaded.
  function swap(img, src, alt) {
    if (img.getAttribute("src") === src) return;
    const next = new Image();
    next.src = src;
    const show = () => {
      if (reduce) { img.src = src; if (alt) img.alt = alt; return; }
      img.classList.add("out");
      setTimeout(() => {
        img.src = src;
        if (alt) img.alt = alt;
        requestAnimationFrame(() => img.classList.remove("out"));
      }, 180);
    };
    next.decode ? next.decode().then(show, show) : (next.onload = show);
  }

  // Radio-like groups: click and arrow keys.
  function group(buttons, attr, onPick) {
    const pick = (b, focus) => {
      buttons.forEach(x => x.setAttribute(attr, String(x === b)));
      buttons.forEach(x => (x.tabIndex = x === b ? 0 : -1));
      if (focus) b.focus();
      onPick(b);
    };
    buttons.forEach((b, i) => {
      b.tabIndex = b.getAttribute(attr) === "true" ? 0 : -1;
      b.addEventListener("click", () => pick(b));
      b.addEventListener("keydown", e => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        pick(buttons[(i + d + buttons.length) % buttons.length], true);
      });
    });
    return pick;
  }

  // ---- the desktop preview ----
  const shot = $("#shot");
  const scenes = {
    desktop: "The Ferrite desktop: two terminal windows, an update notification, and the panel along the bottom.",
    launcher: "The launcher open over the desktop: search, favourite apps, recent files and all apps.",
    quick: "Quick settings: volume and brightness sliders, and tiles for Wi-Fi, Bluetooth, night light and more.",
    calendar: "The calendar, with notification history and do not disturb.",
    power: "The power menu: suspend, log out, restart and shut down.",
  };
  let scene = "desktop";
  let style = "dark";
  const showScene = () => swap(shot, `assets/shell/${scene}-${style}.png`, scenes[scene]);

  group($$(".scenes button"), "aria-selected", b => { scene = b.dataset.scene; showScene(); });

  const setStyle = s => {
    style = s;
    root.dataset.theme = s;
    $('meta[name="theme-color"]').content = s === "dark" ? "#161312" : "#f6f1ec";
    showScene();
    try { localStorage.setItem("ferrite-style", s); } catch {}
  };
  const pickStyle = group($$(".segmented button"), "aria-checked", b => setStyle(b.dataset.style));

  const setAccent = (b) => {
    root.style.setProperty("--accent", b.dataset.accent);
    $("#accent-name").textContent = b.getAttribute("aria-label");
    try { localStorage.setItem("ferrite-accent", b.dataset.accent); } catch {}
  };
  const swatches = $$(".swatches button");
  const pickAccent = group(swatches, "aria-checked", setAccent);

  // Remember the visitor's choice; otherwise follow their system's style.
  try {
    const s = localStorage.getItem("ferrite-style") ||
      (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    const sb = $(`.segmented [data-style="${s}"]`);
    if (sb && s !== "dark") pickStyle(sb);
    const a = localStorage.getItem("ferrite-accent");
    const ab = a && swatches.find(x => x.dataset.accent === a);
    if (ab) pickAccent(ab);
  } catch {}

  // Warm the cache for the other pictures once the page is idle.
  const idle = window.requestIdleCallback || (f => setTimeout(f, 1500));
  idle(() => {
    for (const k of Object.keys(scenes)) for (const s of ["dark", "light"]) new Image().src = `assets/shell/${k}-${s}.png`;
  });

  // ---- the app browser ----
  const appShot = $("#app-shot");
  group($$(".app-list button"), "aria-selected", b => {
    const w = +b.dataset.w, h = +b.dataset.h;
    $("#app-title").textContent = b.dataset.title;
    $("#app-tile").textContent = b.dataset.title[0];
    appShot.width = w; appShot.height = h;
    appShot.classList.toggle("narrow", w < 900);
    swap(appShot, b.dataset.src, b.dataset.alt);
  });

  // ---- downloads ----
  let release = { tag: "v0.3.1", assets: {} };
  const gb = n => (n / 1e9).toFixed(1) + " GB";
  const base = () => `https://github.com/Ferrite-Linux/ferrite/releases/download/${release.tag}/`;
  let arch = "x86_64";
  const showArch = () => {
    const parts = Object.keys(release.assets)
      .filter(n => n.startsWith(`ferrite-${arch}.iso`)).sort();
    const names = parts.length ? parts : [`ferrite-${arch}.iso.part0`, `ferrite-${arch}.iso.part1`];
    const fallback = { x86_64: ["2.0 GB", "1.7 GB"], aarch64: ["2.0 GB", "1.5 GB"] }[arch];
    ["part0", "part1"].forEach((id, i) => {
      const a = $("#" + id);
      a.hidden = !names[i];
      if (!names[i]) return;
      a.href = base() + names[i];
      $("#sz" + i).textContent = release.assets[names[i]] ? gb(release.assets[names[i]]) : fallback[i];
    });
    $("#sums").href = base() + "SHA256SUMS";
    $("#join-cmd").textContent =
      `cat ferrite-${arch}.iso.part* > ferrite-${arch}.iso\nsha256sum -c SHA256SUMS --ignore-missing`;
  };
  const archButtons = $$(".arch button");
  const pickArch = group(archButtons, "aria-checked", b => { arch = b.dataset.arch; showArch(); });
  // A good first guess at the visitor's machine.
  const ua = (navigator.userAgentData?.platform || "") + " " + navigator.userAgent;
  if (/arm|aarch64/i.test(ua) && !/Windows|Mac/i.test(ua)) pickArch(archButtons[1]);

  // The newest release, when GitHub answers; the page works without it.
  fetch("https://api.github.com/repos/Ferrite-Linux/ferrite/releases/latest")
    .then(r => (r.ok ? r.json() : Promise.reject()))
    .then(j => {
      release = { tag: j.tag_name, assets: Object.fromEntries(j.assets.map(a => [a.name, a.size])) };
      const v = j.tag_name.replace(/^v/, "");
      $$("[data-version]").forEach(el => (el.textContent = v));
      showArch();
    })
    .catch(() => {});

  // ---- copy ----
  $$(".copy").forEach(b => b.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("#" + b.dataset.copy).textContent);
      b.textContent = "Copied";
    } catch { b.textContent = "Select and copy"; }
    setTimeout(() => (b.textContent = "Copy"), 1800);
  }));
})();
