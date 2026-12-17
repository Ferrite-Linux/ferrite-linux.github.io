# ferrite-linux.github.io

The website for [Ferrite](https://github.com/Ferrite-Linux/ferrite), served by GitHub Pages
at https://ferrite-linux.github.io.

Plain HTML, CSS and a little JavaScript; no build step. Open `index.html`, or run
`python3 -m http.server` here and visit http://localhost:8000.

- `assets/shots/<style>-<accent>/<wallpaper>/` desktop scenes; `assets/shots/<style>-<accent>/` app windows
- `assets/wallpapers/`, `assets/icons/` Ferrite's own wallpapers and app icons
- Screenshots come from the apps' own `--screenshot` renders in the Ferrite repository.
- The download button goes to a small Cloudflare Worker, which sends the ISO parts of the
  newest GitHub release that has an ISO as one file. Its address is on `#iso` in `index.html`.
- The download section asks GitHub for the releases and shows the newest version, and the sizes and
  parts of the newest ISO. Update-only releases have no ISO, so the two can differ;
  without an answer it falls back to the release written in `site.js`.
