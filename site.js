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
  // 0.3.1's files, until GitHub says what the latest release is.
  let release = { tag: "v0.3.1", assets: {
    "ferrite-aarch64.iso.part0": { size: 1992294400, sha: "5d731d2874e0798e6831135a5ef40e7c8cd50eb5669da3ff9fa709682b01a62b" },
    "ferrite-aarch64.iso.part1": { size: 1524432896, sha: "9d657e74e6624c5c8eff54eec631650c2cb64d1b012bc15e9ad5cd34b32209cd" },
    "ferrite-x86_64.iso.part0": { size: 1992294400, sha: "c2555119ac7f8cea7c1789440e890702420f0d6cd479787dcd0e325b9e07b999" },
    "ferrite-x86_64.iso.part1": { size: 1708179456, sha: "597263dae5508bba97283215b8cb9262c81e31fee7a2d3e6adfb65d56e336545" },
  } };
  const gb = n => (n / 1e9).toFixed(1) + " GB";
  const partName = (a, i) => `ferrite-${a}.iso.part${i}`;
  const url = name => `https://github.com/Ferrite-Linux/ferrite/releases/download/${release.tag}/${name}`;
  let arch = "x86_64";
  const showArch = () => {
    let all = 0;
    for (const i of [0, 1]) {
      const size = release.assets[partName(arch, i)]?.size || 0;
      all += size;
      $("#part" + i).href = url(partName(arch, i));
      $("#sz" + i).textContent = gb(size);
    }
    $("#sz-all").textContent = gb(all);
    $("#sums").href = url("SHA256SUMS");
    $("#join-cmd").textContent = `cat ferrite-${arch}.iso.part* > ferrite-${arch}.iso\nsha256sum -c SHA256SUMS --ignore-missing`;
  };
  const archGroup = group($$(".arch button"), "aria-checked", b => { arch = b.dataset.arch; showArch(); });
  const ua = (navigator.userAgentData?.platform || "") + " " + navigator.userAgent;
  if (/arm|aarch64/i.test(ua) && !/Windows|Mac/i.test(ua)) archGroup.pick($('.arch [data-arch="aarch64"]'));

  // The second download waits until the browser has taken the first.
  $("#both").addEventListener("click", () => {
    const second = $("#part1").href;
    $("#part0").click();
    setTimeout(() => { const a = document.createElement("a"); a.href = second; a.click(); }, 2000);
  });

  fetch("https://api.github.com/repos/Ferrite-Linux/ferrite/releases/latest")
    .then(r => (r.ok ? r.json() : Promise.reject()))
    .then(j => {
      const assets = Object.fromEntries(j.assets.map(a => [a.name, { size: a.size, sha: (a.digest || "").replace("sha256:", "") }]));
      if (!assets[partName("x86_64", 0)] || !assets[partName("x86_64", 1)]) return; // packaged differently: keep the links that work
      release = { tag: j.tag_name, assets };
      $$("[data-version]").forEach(el => (el.textContent = j.tag_name.replace(/^v/, "")));
      showArch();
    })
    .catch(() => {});

  // ---- joining the two parts, right here in the browser ----
  // The parts are checked against GitHub's own SHA-256 of each file, then
  // joined as one Blob. That only points at the files on disk, so it doesn't
  // need 4 GB of memory.
  const drop = $("#drop"), save = $("#save"), msg = $("#drop-msg");
  let parts = [null, null], partsArch = null, run = 0, isoUrl = null;
  const say = (text, state = "") => { msg.textContent = text; drop.dataset.state = state; };
  const fill = (i, f) => $(`[data-half="${i}"] i`).style.setProperty("--f", f);

  const hash = (file, onProgress) => new Promise((ok, fail) => {
    const w = new Worker("sha256.js");
    const end = (fn, v) => { w.terminate(); fn(v); };
    w.onmessage = ({ data }) => {
      if (data.hash) end(ok, data.hash);
      else if (data.error) end(fail, new Error(data.error));
      else onProgress(data.done);
    };
    w.onerror = e => end(fail, e);
    w.postMessage(file);
  });

  async function take(files) {
    if (!files.length) return;
    const mine = ++run;
    save.hidden = true;
    if (isoUrl) { URL.revokeObjectURL(isoUrl); isoUrl = null; }
    let known = 0;
    for (const f of files) {
      const m = f.name.match(/ferrite-(x86_64|aarch64).*\.part([01])/);
      if (!m) continue;
      known++;
      if (partsArch !== m[1]) { parts = [null, null]; partsArch = m[1]; }
      parts[+m[2]] = f;
    }
    parts.forEach((p, i) => { fill(i, 0); $(`[data-half="${i}"]`).classList.toggle("in", !!p); });
    if (!known) return say(`That isn't a Ferrite part. Look for ${partName(arch, 0)} and ${partName(arch, 1)} in your downloads.`, "bad");
    for (const i of [0, 1]) {
      const want = release.assets[partName(partsArch, i)];
      if (parts[i] && want && parts[i].size !== want.size) {
        parts[i] = null;
        $(`[data-half="${i}"]`).classList.remove("in");
        return say(`Part ${i + 1} isn't the size it should be. It may still be downloading, or be from another version. Try again when it's finished.`, "bad");
      }
    }
    if (!parts[0] || !parts[1]) return say(`Got part ${parts[0] ? 1 : 2}. Now add part ${parts[0] ? 2 : 1}.`);

    const [a, b] = parts, isoArch = partsArch, done = [0, 0];
    say("Checking both parts… 0%", "busy");
    try {
      const sums = await Promise.all([a, b].map((p, i) => hash(p, f => {
        if (mine !== run) return;
        done[i] = f;
        fill(i, f);
        msg.textContent = `Checking both parts… ${Math.floor((done[0] * a.size + done[1] * b.size) / (a.size + b.size) * 100)}%`;
      })));
      if (mine !== run) return;
      for (const i of [0, 1]) {
        const want = release.assets[partName(isoArch, i)]?.sha;
        if (want && want !== sums[i]) {
          parts[i] = null;
          $(`[data-half="${i}"]`).classList.remove("in");
          return say(`Part ${i + 1} is damaged. Download it again, then drop it here.`, "bad");
        }
      }
      const checked = [0, 1].every(i => release.assets[partName(isoArch, i)]?.sha);
      isoUrl = URL.createObjectURL(new Blob([a, b], { type: "application/octet-stream" }));
      save.href = isoUrl;
      save.download = `ferrite-${isoArch}.iso`;
      $("#iso-name").textContent = save.download;
      save.hidden = false;
      say(checked ? "Both parts are good, and joined. Save your ISO." : "Joined. Save your ISO.", "done");
    } catch {
      if (mine === run) say("Your browser couldn't read those files. Choose them again, or join them in a terminal.", "bad");
    }
  }
  $("#files").addEventListener("change", e => { take([...e.target.files]); e.target.value = ""; });
  // Drops anywhere in the download box count, and a near miss doesn't make
  // the browser open a 2 GB file.
  addEventListener("dragover", e => {
    if (![...e.dataTransfer.types].includes("Files")) return;
    e.preventDefault();
    drop.classList.toggle("over", !!e.target.closest?.("#download"));
  });
  addEventListener("dragleave", e => { if (!e.relatedTarget) drop.classList.remove("over"); });
  addEventListener("drop", e => {
    if (![...e.dataTransfer.types].includes("Files")) return;
    e.preventDefault();
    drop.classList.remove("over");
    if (e.target.closest?.("#download")) take([...e.dataTransfer.files]);
  });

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
