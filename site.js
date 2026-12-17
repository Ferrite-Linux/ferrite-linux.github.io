// Ferrite website: the look (style and accent, shared by everything on the
// page), the desktop preview, the app browser and the download picker.
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Ferrite's accents, as Settings names them (ferrite-config ACCENTS).
  const ACCENTS = {
    rust: ["Rust", "#df6a2b"], amber: ["Amber", "#c9962a"], moss: ["Moss", "#5f9a4e"],
    teal: ["Teal", "#2f9c94"], ocean: ["Ocean", "#3d7fc4"], violet: ["Violet", "#8a63c9"],
    rose: ["Rose", "#c4507a"],
  };

  // ---- the look, shared by every part of the page ----
  const listeners = [];
  const look = {
    style: "dark",
    accent: "rust",
    wallpaper: null,
    ACCENTS,
    shot: (name, style = look.style, accent = look.accent) => `assets/shots/${style}-${accent}/${name}.webp`,
    on(fn) { listeners.push(fn); },
    set(change, from) {
      Object.assign(look, change);
      root.dataset.theme = look.style;
      root.style.setProperty("--accent", ACCENTS[look.accent][1]);
      const tc = $('meta[name="theme-color"]');
      if (tc) tc.content = look.style === "dark" ? "#161312" : "#f6f1ec";
      try {
        localStorage.setItem("ferrite-style", look.style);
        localStorage.setItem("ferrite-accent", look.accent);
      } catch {}
      listeners.forEach(fn => fn(look, from));
    },
  };

  // Swap an <img> with a short crossfade once the new picture has loaded.
  function swap(img, src, alt) {
    if (img.getAttribute("src") === src) { if (alt) img.alt = alt; return; }
    const next = new Image();
    next.src = src;
    const show = () => {
      if (img.dataset.want !== src) return; // a newer choice came in
      if (reduce) { img.src = src; if (alt) img.alt = alt; return; }
      img.classList.add("out");
      setTimeout(() => {
        img.src = src;
        if (alt) img.alt = alt;
        img.classList.remove("out");
      }, 160);
    };
    img.dataset.want = src;
    next.decode ? next.decode().then(show, show) : (next.onload = show);
  }

  // Radio-like groups: click and arrow keys.
  function group(buttons, attr, onPick) {
    const mark = b => {
      buttons.forEach(x => x.setAttribute(attr, String(x === b)));
      buttons.forEach(x => (x.tabIndex = x === b ? 0 : -1));
    };
    const pick = (b, focus) => { mark(b); if (focus) b.focus(); onPick(b); };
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
    return { pick, mark };
  }

  // ---- the hero: Ferrite's own screens, in the chosen style and accent ----
  const shot = $("#shot");
  const paintImg = $("#paint");
  const screen = $(".screen");
  const scenes = {
    desktop: "The Ferrite desktop: a Files window, a terminal, an update notification, and the panel along the bottom.",
    launcher: "The launcher open over the desktop: search, favourite apps, recent files and all apps.",
    quick: "Quick settings: volume and brightness sliders, and tiles for Wi-Fi, Bluetooth, night light and more.",
    calendar: "The calendar, with notification history and do not disturb.",
    power: "The power menu: suspend, log out, restart and shut down.",
  };
  let scene = "desktop";
  // Each accent brings the wallpaper that suits it, until one is picked.
  const MATCH = {
    dark: { rust: "ember", amber: "ember", moss: "patina", teal: "patina", ocean: "aurora", violet: "dusk", rose: "dusk" },
    light: { rust: "dawn", amber: "dawn", moss: "lagoon", teal: "lagoon", ocean: "lagoon", violet: "lagoon", rose: "dawn" },
  };
  const wallpaper = (accent = look.accent) => look.wallpaper || MATCH[look.style][accent];
  const heroSrc = (s = scene, accent = look.accent, wp = wallpaper(accent)) => look.shot(`${wp}/${s}`, look.style, accent);

  // A new look washes over the picture like fresh paint.
  let painting = null;
  function paint(src) {
    if (!shot) return;
    if (reduce || !paintImg) return swap(shot, src);
    if (painting) { shot.src = painting; screen.classList.remove("painting"); }
    if (shot.getAttribute("src") === src) { painting = null; return; }
    painting = src;
    const next = new Image();
    next.src = src;
    const go = () => {
      if (painting !== src) return;
      paintImg.src = src;
      screen.classList.remove("painting");
      void screen.offsetWidth; // restart the animation
      screen.classList.add("painting");
    };
    next.decode ? next.decode().then(go, go) : (next.onload = go);
  }
  if (paintImg) paintImg.addEventListener("animationend", () => {
    if (!painting) return;
    shot.src = painting;
    shot.alt = scenes[scene];
    painting = null;
    requestAnimationFrame(() => screen.classList.remove("painting"));
  });

  if (shot) group($$(".scenes button"), "aria-selected", b => {
    scene = b.dataset.scene;
    if (painting) { painting = null; screen.classList.remove("painting"); } // the new view wins
    swap(shot, heroSrc(), scenes[scene]);
  });

  const styleGroup = group($$(".look .segmented button"), "aria-checked", b => look.set({ style: b.dataset.style, wallpaper: null }, "hero"));
  const swatches = $$(".look .swatches button");
  const accentGroup = group(swatches, "aria-checked", b => look.set({ accent: b.dataset.accent, wallpaper: null }, "hero"));

  // ---- the wallpaper wall: Ferrite's seven wallpapers, drifting by ----
  const WALLPAPERS = ["Ember", "Aurora", "Patina", "Dusk", "Graphite", "Dawn", "Lagoon"];
  const wall = $("#wall");
  if (wall) {
    const tiles = [];
    for (const copy of [0, 1]) for (const name of WALLPAPERS) {
      const key = name.toLowerCase();
      const b = document.createElement("button");
      b.type = "button";
      b.className = "wp";
      b.dataset.wp = key;
      b.style.backgroundImage = `url(assets/wallpapers/${key}.webp)`;
      b.innerHTML = `<span>${name}</span>`;
      if (copy) { b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); }
      else b.setAttribute("aria-label", `Show the desktop on ${name}`);
      const choose = () => { if (wallpaper() !== key) look.set({ wallpaper: key }, "wall"); };
      b.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") choose(); });
      b.addEventListener("focus", choose);
      b.addEventListener("click", choose);
      tiles.push(b);
      wall.append(b);
    }
    look.on(() => tiles.forEach(t => t.classList.toggle("on", t.dataset.wp === wallpaper())));
  }

  // Keep the hero's controls, picture and app shots in step with the look,
  // whoever changed it.
  look.on((l, from) => {
    const sb = $(`.segmented [data-style="${l.style}"]`);
    if (sb) styleGroup.mark(sb);
    const ab = swatches.find(x => x.dataset.accent === l.accent);
    if (ab) accentGroup.mark(ab);
    const name = $("#accent-name");
    if (name) name.textContent = ACCENTS[l.accent][0];
    if (from === "start") { if (shot) shot.src = heroSrc(); } else paint(heroSrc());
    showApp();
  });

  // ---- the app browser ----
  const appShot = $("#app-shot");
  const peek = $("#peek");
  let appButton = $(".app-list button");
  function showApp() {
    if (!appShot || !appButton) return;
    const b = appButton;
    const w = +b.dataset.w, h = +b.dataset.h;
    const files = b.dataset.shot === "files", peeking = files && peek?.getAttribute("aria-pressed") === "true";
    if (peek) peek.hidden = !files;
    $("#app-title").textContent = b.dataset.title;
    $("#app-icon").src = `assets/icons/${b.dataset.icon}.svg`;
    appShot.width = w; appShot.height = h;
    appShot.classList.toggle("narrow", w < 900);
    if (peeking) swap(appShot, look.shot("files-preview"), "Files showing a large preview of a photo over the folder.");
    else swap(appShot, look.shot(b.dataset.shot), b.dataset.alt);
  }
  // Space previews the selected file in Files; here it's a button, so the
  // Space key works on it too.
  peek?.addEventListener("click", () => {
    const on = peek.getAttribute("aria-pressed") !== "true";
    peek.setAttribute("aria-pressed", String(on));
    $("span", peek).textContent = on ? "Close the preview" : "Preview holiday.jpg";
    showApp();
  });
  group($$(".app-list button"), "aria-selected", b => { appButton = b; showApp(); });

  // ---- "just say it": Ferrite's launcher search, compiled to WebAssembly ----
  const askQ = $("#ask-q");
  if (askQ) {
    const list = $("#ask-r"), askShot = $("#ask-shot");
    const apps = Object.fromEntries($$(".app-list button").map(b => [b.dataset.title, b.dataset]));
    const ICON = { firefox: "firefox.webp" };
    const NAMES = {
      gimp: "GIMP", krita: "Krita", libreoffice: "LibreOffice", onlyoffice: "ONLYOFFICE", kdenlive: "Kdenlive", shotcut: "Shotcut",
      bottles: "Bottles", wine: "Wine", steam: "Steam", "heroic games launcher": "Heroic",
    };
    let search = null, rows = [], at = 0, touched = false;

    async function load() {
      const module = await WebAssembly.compile(await (await fetch("assets/search.wasm")).arrayBuffer());
      // Rust's standard library asks for system calls the search never makes.
      const none = {};
      for (const i of WebAssembly.Module.imports(module)) (none[i.module] ??= {})[i.name] = () => 0;
      const { memory, room, find } = (await WebAssembly.instantiate(module, none)).exports;
      search = query => {
        const q = new TextEncoder().encode(query);
        const p = room(q.length);
        new Uint8Array(memory.buffer, p, q.length).set(q);
        const out = find(p, q.length);
        const size = new DataView(memory.buffer).getUint32(out, true);
        const text = new TextDecoder().decode(new Uint8Array(memory.buffer, out + 4, size));
        return text ? text.split("\n").map(l => l.split("\t")) : [];
      };
    }

    const iconOf = ([kind, , , icon]) =>
      kind === "setting" ? `assets/icons/set/${icon}.webp`
        : kind === "apps" ? "assets/icons/osmium.svg"
          : `assets/icons/${ICON[icon] || icon + ".svg"}`;

    // What opens: the real Settings page, or the app.
    function open() {
      const row = rows[at];
      if (!row) return;
      const [kind, name, where, extra] = row;
      let app, shot, alt;
      if (kind === "setting") { app = apps.Settings; shot = `set/${extra}`; alt = `Settings open at ${where.split("›").pop().trim()}.`; }
      else {
        app = apps[kind === "apps" ? "Osmium" : kind === "sum" ? "Calculator" : name];
        if (app) ({ shot, alt } = app);
      }
      $("#ask-title").textContent = app ? app.title : name;
      $("#ask-icon").src = app ? `assets/icons/${app.icon}.svg` : iconOf(row);
      const body = askShot.parentElement;
      body.dataset.say = kind === "apps" ? "Osmium looks for " + extra.split(", ").map(n => NAMES[n] || n).join(" and ")
        : app ? "" : `${name} opens here`;
      body.classList.toggle("bare", !app);
      if (shot) swap(askShot, look.shot(shot), alt);
    }

    function draw() {
      list.replaceChildren(...rows.slice(0, 6).map((row, i) => {
        const d = document.createElement("div");
        d.className = "res"; d.id = `res-${i}`;
        d.setAttribute("role", "option");
        d.setAttribute("aria-selected", String(i === at));
        const img = new Image(32, 32); img.alt = ""; img.src = iconOf(row);
        const b = document.createElement("b"), s = document.createElement("span");
        b.textContent = row[1]; s.textContent = row[2];
        d.append(img, b, s);
        d.addEventListener("click", () => { at = i; draw(); open(); });
        return d;
      }));
      if (!rows.length) {
        const p = document.createElement("p");
        p.className = "none";
        const b = document.createElement("b");
        b.textContent = askQ.value.trim() ? "No results" : "Type something";
        p.append(b, "Try an app, a setting or a task.");
        list.append(p);
      }
      rows.length ? askQ.setAttribute("aria-activedescendant", `res-${at}`) : askQ.removeAttribute("aria-activedescendant");
    }
    const run = () => { if (!search) return; rows = search(askQ.value); at = 0; draw(); open(); };

    askQ.addEventListener("focus", () => (touched = true));
    askQ.addEventListener("input", run);
    askQ.addEventListener("keydown", e => {
      const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      at = Math.max(0, Math.min(Math.min(rows.length, 6) - 1, at + d));
      draw(); open();
    });
    $$(".tries button").forEach(b => b.addEventListener("click", () => {
      touched = true; askQ.value = b.textContent; run();
    }));
    look.on(() => { rows.length ? open() : (askShot.src = look.shot("set/power")); });

    // Load it when it comes near, and type the first question once it's seen.
    new IntersectionObserver((es, io) => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect();
      load().then(run, () => { askQ.disabled = true; });
    }, { rootMargin: "600px" }).observe(askQ);
    if (!reduce) new IntersectionObserver((es, io) => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect();
      const words = askQ.value;
      let n = 0;
      (function type() {
        if (touched || !search) return;
        askQ.value = words.slice(0, ++n);
        rows = search(askQ.value); at = 0; draw();
        if (n < words.length) setTimeout(type, 55); else open();
      })();
    }, { threshold: 1 }).observe(askQ);
  }

  // ---- make it yours: the three panels, and the pointer ----
  const desk = $("#panel-desk");
  if (desk) {
    const NOTES = {
      ferrite: "Windows with their names, next to the workspaces.",
      classic: "A Start button, for anyone coming from Windows.",
      dock: "Just the icons, in the middle.",
    };
    const bar = $("#panel-bar");
    let panel = "ferrite";
    const show = () => {
      if (panel !== "ferrite") bar.src = look.shot(`panel-${panel}`);
      bar.hidden = panel === "ferrite";
      $("#panel-note").textContent = NOTES[panel];
    };
    group($$(".panel-pick button"), "aria-checked", b => { panel = b.dataset.panel; show(); });
    look.on(() => { swap(desk, heroSrc("desktop")); show(); });

    // A second set of colours, where the pointer is.
    const more = $("#swatches-2");
    const second = Object.entries(ACCENTS).map(([key, [name, hex]]) => {
      const b = document.createElement("button");
      b.type = "button"; b.dataset.accent = key;
      b.setAttribute("role", "radio"); b.setAttribute("aria-label", name); b.setAttribute("aria-checked", "false");
      b.style.setProperty("--c", hex);
      more.append(b);
      return b;
    });
    const g = group(second, "aria-checked", b => look.set({ accent: b.dataset.accent, wallpaper: null }, "pointer"));
    look.on(() => g.mark(second.find(b => b.dataset.accent === look.accent)));
    const shapes = ["default", "pointer", "text", "grab", "ew", "nwse", "crosshair", "wait"].map(n => {
      const i = new Image(); i.alt = ""; i.loading = "lazy"; i.dataset.n = n;
      $("#shapes").append(i);
      return i;
    });
    look.on(() => shapes.forEach(i => (i.src = `assets/cursors/${look.accent}-${i.dataset.n}-big.webp`)));
  }

  // Ferrite's pointer, in the accent, on every page.
  let pointer = true;
  try { pointer = localStorage.getItem("ferrite-pointer") !== "off"; } catch {}
  const usePointer = () => {
    root.classList.toggle("pointer", pointer);
    if (!pointer) return;
    for (const [name, x, y] of [["default", 5, 5], ["pointer", 9, 5], ["text", 8, 13]]) {
      const url = s => `url("${new URL(`assets/cursors/${look.accent}-${name}-${s}x.png`, location.href).href}")`;
      const sharp = `image-set(${url(1)} 1x, ${url(2)} 2x) ${x} ${y}`;
      root.style.setProperty(`--cur-${name}`, CSS.supports("cursor", `${sharp}, auto`) ? sharp : `${url(1)} ${x} ${y}`);
    }
  };
  look.on(usePointer);
  const pointerOn = $("#pointer-on");
  if (pointerOn) {
    pointerOn.checked = pointer;
    pointerOn.addEventListener("change", () => {
      pointer = pointerOn.checked;
      try { localStorage.setItem("ferrite-pointer", pointer ? "on" : "off"); } catch {}
      usePointer();
    });
  }

  // Remember the visitor's choice; otherwise follow their system's style.
  const start = { style: "dark", accent: "rust" };
  try {
    const s = localStorage.getItem("ferrite-style");
    const a = localStorage.getItem("ferrite-accent");
    start.style = s === "light" || s === "dark" ? s : (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    if (a && ACCENTS[a]) start.accent = a;
  } catch {}
  look.set(start, "start");

  // Warm the cache for the hero's other pictures once the page is idle.
  const idle = window.requestIdleCallback || (f => setTimeout(f, 1500));
  if (shot) idle(() => {
    const warm = [
      ...Object.keys(scenes).map(k => heroSrc(k)),
      ...Object.keys(ACCENTS).map(a => heroSrc(scene, a)),
      ...WALLPAPERS.map(w => heroSrc(scene, look.accent, w.toLowerCase())),
    ];
    for (const src of new Set(warm)) new Image().src = src;
  });

  // ---- the guide's tabs: start on the visitor's own system ----
  const how = $$(".how button");
  if (how.length) {
    const tabs = group(how, "aria-selected", b => how.forEach(x => ($("#" + x.getAttribute("aria-controls")).hidden = x !== b)));
    const os = navigator.userAgentData?.platform || navigator.userAgent;
    const id = location.hash.slice(1) || (/win/i.test(os) ? "win" : /mac|iphone|ipad/i.test(os) ? "mac" : /linux/i.test(os) && !/android/i.test(os) ? "lin" : "mac");
    tabs.pick($(`#t-${CSS.escape(id)}`) || how[0]);
  }

  // ---- what's new: the release notes, from GitHub ----
  const news = $("#news");
  if (news) queueMicrotask(() => showNews(news)); // after the rest of this script

  // Turn a release's Markdown into elements (never into HTML text).
  function inline(to, text) {
    const re = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g;
    let last = 0;
    for (const m of text.matchAll(re)) {
      to.append(text.slice(last, m.index));
      const el = document.createElement(m[1] ? "code" : m[2] ? "b" : "a");
      el.textContent = m[1] || m[2] || m[3];
      if (m[4]) el.href = m[4];
      to.append(el);
      last = m.index + m[0].length;
    }
    to.append(text.slice(last));
    return to;
  }
  // How to download and install is the same every time, and has its own page.
  const SKIP = /^(download|before installing|install|checksums)/i;
  const SAME = /^(\*\*Ferrite [\d.]+ Home\*\* is|Ferrite v[\d.]+ installer ISOs|Large ISOs come|Write the ISO|the installer\. The system image|Open \*\*Osmium|Already using Ferrite|This release has no new ISO)/;
  function notes(md) {
    const out = [];
    let skip = 0, code = false, ul = null, para = [];
    const el = (tag, text) => inline(document.createElement(tag), text);
    const flush = () => { const t = para.join(" "); if (t && !SAME.test(t)) out.push(el("p", t)); para = []; };
    for (const line of md.replace(/\r/g, "").split("\n")) {
      if (line.startsWith("```")) { flush(); code = !code; continue; }
      if (code) continue;
      const h = line.match(/^(#{1,6})\s+(.*)/);
      if (h) {
        flush(); ul = null;
        if (skip && h[1].length > skip) continue;
        skip = SKIP.test(h[2]) ? h[1].length : 0;
        if (!skip && !/^what's changed$/i.test(h[2])) out.push(el("h3", h[2]));
        continue;
      }
      if (skip) continue;
      const li = line.match(/^\s*[-*]\s+(.*)/);
      if (li) { flush(); if (!ul) out.push((ul = document.createElement("ul"))); ul.append(el("li", li[1])); }
      else if (!line.trim()) { flush(); if (ul && ul.childElementCount) ul = null; }
      else if (ul && /^\s+/.test(line)) inline(ul.lastElementChild, " " + line.trim());
      else { ul = null; para.push(line.trim()); }
    }
    flush();
    return out;
  }
  // The first releases' notes only say how to download them.
  function older(tag) {
    const list = {
      "v0.4.1": ["A compact portrait music player, with the album art on top."],
      "v0.4.0": ["A Drivers page in Osmium: NVIDIA, Broadcom Wi-Fi, firmware and firmware updates.", "Screen recording with Super+Shift+R.", "Trackpad gestures.", "Signed system images.", "Firmware for Intel Wi-Fi and laptop sound.", "Firefox is included, and updates download in the background."],
      "v0.3.1": ["A graphical boot splash on every machine.", "GNOME and Flatpak apps follow Ferrite's light or dark style and accent."],
      "v0.3.0": ["A light style, new wallpapers, icons and animations.", "Windows tile into quarters.", "Copy and paste between Wayland and X11 apps.", "Package changes work without a restart."],
      "v0.2.0": ["The first release you could download and install."],
    }[tag] || [];
    if (!list.length) return [];
    const ul = document.createElement("ul");
    ul.append(...list.map(t => inline(document.createElement("li"), t)));
    return [ul];
  }
  async function showNews(box) {
    const repo = "https://github.com/Ferrite-Linux/ferrite/releases";
    try {
      let all;
      try { all = JSON.parse(sessionStorage.getItem("ferrite-news")); } catch {}
      if (!all || Date.now() - all.at > 10 * 60_000) {
        const r = await fetch("https://api.github.com/repos/Ferrite-Linux/ferrite/releases?per_page=50");
        if (!r.ok) throw new Error(r.status);
        all = { at: Date.now(), list: (await r.json()).filter(x => !x.draft && !x.prerelease).map(x => ({ tag: x.tag_name, body: x.body || "", date: x.published_at, iso: x.assets.some(a => /\.iso(\.part0)?$/.test(a.name)) })) };
        try { sessionStorage.setItem("ferrite-news", JSON.stringify(all)); } catch {}
      }
      box.replaceChildren(...all.list.map((x, i) => {
        const a = document.createElement("article");
        const side = document.createElement("header"), body = document.createElement("div");
        const h = document.createElement("h2"), time = document.createElement("time"), kind = document.createElement("p");
        h.textContent = x.tag.replace(/^v/, "");
        time.dateTime = x.date;
        time.textContent = new Date(x.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
        kind.textContent = x.iso ? "With a new installer" : "Update only";
        side.append(h, time, kind);
        let text = notes(x.body);
        if (!text.length) text = older(x.tag);
        body.append(...text);
        const link = document.createElement("a");
        link.href = `${repo}/tag/${encodeURIComponent(x.tag)}`;
        link.className = "src"; link.textContent = `Ferrite ${h.textContent} on GitHub`;
        body.append(link);
        a.append(side, body);
        if (!i) a.className = "latest";
        return a;
      }));
    } catch {
      const p = inline(document.createElement("p"), `GitHub isn't answering right now. You can read the release notes [on its own page](${repo}).`);
      box.replaceChildren(p);
    }
    box.removeAttribute("aria-busy");
  }

  // ---- downloads ----
  if ($("#iso")) (() => {
  // 0.5.1's files, until GitHub says what the newest ISO is.
  let release = { tag: "v0.5.1", sizes: {
    "ferrite-aarch64.iso.part0": 1992294400,
    "ferrite-aarch64.iso.part1": 1992294400,
    "ferrite-aarch64.iso.part2": 637782016,
    "ferrite-x86_64.iso.part0": 1992294400,
    "ferrite-x86_64.iso.part1": 1992294400,
    "ferrite-x86_64.iso.part2": 325398528,
  } };
  const gb = n => (n / 1e9).toFixed(1) + " GB";
  const partName = (a, i) => `ferrite-${a}.iso.part${i}`;
  const url = name => `https://github.com/Ferrite-Linux/ferrite/releases/download/${release.tag}/${name}`;
  let arch = "x86_64";
  const showArch = () => {
    // However many parts this release has.
    const sizes = [];
    for (let s; (s = release.sizes[partName(arch, sizes.length)]); ) sizes.push(s);
    $("#parts").replaceChildren(...sizes.flatMap((size, i) => {
      const a = document.createElement("a");
      a.href = url(partName(arch, i));
      a.textContent = `part ${i + 1}`;
      return [i ? ", " : "", a, ` (${gb(size)})`];
    }));
    // A small Cloudflare Worker sends all the parts as one file.
    // Without a version in the address it picks the newest ISO itself.
    $("#iso").href = new URL(`${release.live ? "/" + release.tag : ""}/ferrite-${arch}.iso`, $("#iso").href).href;
    $("#sz-all").textContent = gb(sizes.reduce((a, b) => a + b, 0));
    $("#sums").href = url("SHA256SUMS");
    $("#join-cmd").textContent = `cat ferrite-${arch}.iso.part* > ferrite-${arch}.iso\nsha256sum -c SHA256SUMS --ignore-missing`;
  };
  const archGroup = group($$(".arch button"), "aria-checked", b => { arch = b.dataset.arch; showArch(); });
  const ua = (navigator.userAgentData?.platform || "") + " " + navigator.userAgent;
  if (/arm|aarch64/i.test(ua) && !/Windows|Mac/i.test(ua)) archGroup.pick($('.arch [data-arch="aarch64"]'));

  // Some releases only update installed systems, so the newest ISO can be older than the newest Ferrite.
  fetch("https://api.github.com/repos/Ferrite-Linux/ferrite/releases?per_page=50")
    .then(r => (r.ok ? r.json() : Promise.reject()))
    .then(all => {
      const stable = all.filter(r => !r.draft && !r.prerelease)
        .map(r => ({ tag: r.tag_name, live: true, sizes: Object.fromEntries(r.assets.map(a => [a.name, a.size])) }));
      const iso = stable.find(r => r.sizes[partName("x86_64", 0)] && r.sizes[partName("aarch64", 0)]);
      if (!iso) return; // packaged differently: keep the links that work
      release = iso;
      const number = r => r.tag.replace(/^v/, "");
      $$("[data-version]").forEach(el => (el.textContent = number(stable[0])));
      $("#iso-version").textContent = number(iso);
      $("#iso-note").hidden = stable[0] === iso;
      showArch();
    })
    .catch(() => {});
  })();

  // ---- copy ----
  $$(".copy").forEach(b => b.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("#" + b.dataset.copy).textContent);
      b.textContent = "Copied";
    } catch { b.textContent = "Select and copy"; }
    setTimeout(() => (b.textContent = "Copy"), 1800);
  }));
})();

// ---- the boot-up intro: the Fe hexagon glows, then the desktop rises ----
(() => {
  const root = document.documentElement;
  if (!root.classList.contains("booting")) return;
  const done = () => {
    if (!root.classList.contains("booting")) return;
    root.classList.remove("booting");
    root.classList.add("booted");
  };
  setTimeout(done, 1900);
  document.getElementById("boot")?.addEventListener("click", done);
  addEventListener("keydown", done, { once: true });
})();
