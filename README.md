# ferrite-linux.github.io

The website for [Ferrite](https://github.com/Ferrite-Linux/ferrite), served by GitHub Pages
at https://ferrite-linux.github.io.

Plain HTML, CSS and a little JavaScript; no build step. Open `index.html`, or run
`python3 -m http.server` here and visit http://localhost:8000.

- `assets/shell/` desktop screenshots, `<scene>-dark.png` and `<scene>-light.png`
- `assets/apps/` app screenshots
- Screenshots come from the apps' own `--screenshot` renders in the Ferrite repository.
- The download section asks GitHub for the latest release and links its ISO parts;
  without an answer it falls back to the version written in `index.html`.
