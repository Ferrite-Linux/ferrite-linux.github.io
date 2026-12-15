# ferrite-linux.github.io

The website for [Ferrite](https://github.com/Ferrite-Linux/ferrite), served by GitHub Pages
at https://ferrite-linux.github.io.

Plain HTML, CSS and a little JavaScript; no build step. Open `index.html`, or run
`python3 -m http.server` here and visit http://localhost:8000.

- `assets/shots/<style>-<accent>/<wallpaper>/` desktop scenes; `assets/shots/<style>-<accent>/` app windows
- `assets/wallpapers/`, `assets/icons/` Ferrite's own wallpapers and app icons
- Screenshots come from the apps' own `--screenshot` renders in the Ferrite repository.
- `sha256.js` checks the two ISO parts when they're dropped on the page; `site.js` then joins them.
  GitHub doesn't let web pages read release files, so the page can't fetch the parts itself.
- The download section asks GitHub for the latest release and links its ISO parts;
  without an answer it falls back to the release written in `site.js`.
