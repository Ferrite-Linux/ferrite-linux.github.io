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
    desktop: "The Ferrite desktop: two terminal windows, an update notification, and the panel along the bottom.",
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

  const styleGroup = group($$(".segmented button"), "aria-checked", b => look.set({ style: b.dataset.style, wallpaper: null }, "hero"));
  const swatches = $$(".swatches button");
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
  let appButton = $(".app-list button");
  function showApp() {
    if (!appShot || !appButton) return;
    const b = appButton;
    const w = +b.dataset.w, h = +b.dataset.h;
    $("#app-title").textContent = b.dataset.title;
    $("#app-icon").src = `assets/icons/${b.dataset.icon}.svg`;
    appShot.width = w; appShot.height = h;
    appShot.classList.toggle("narrow", w < 900);
    swap(appShot, look.shot(b.dataset.shot), b.dataset.alt);
  }
  group($$(".app-list button"), "aria-selected", b => { appButton = b; showApp(); });

  // Remember the visitor's choice; otherwise follow their system's style.
  const start = { style: "dark", accent: "rust" };
  try {
    const s = localStorage.getItem("ferrite-style");
    const a = localStorage.getItem("ferrite-accent");
    start.style = s || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    if (a && ACCENTS[a]) start.accent = a;
  } catch {}
  look.set(start, "start");

  // Warm the cache for the hero's other pictures once the page is idle.
  const idle = window.requestIdleCallback || (f => setTimeout(f, 1500));
  idle(() => {
    const warm = [
      ...Object.keys(scenes).map(k => heroSrc(k)),
      ...Object.keys(ACCENTS).map(a => heroSrc(scene, a)),
      ...WALLPAPERS.map(w => heroSrc(scene, look.accent, w.toLowerCase())),
    ];
    for (const src of new Set(warm)) new Image().src = src;
  });

  // ---- downloads ----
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
