# ferrite-linux.github.io

The website for [Ferrite](https://github.com/Ferrite-Linux/ferrite), served by GitHub Pages
at https://ferrite-linux.github.io.

Plain HTML, CSS and a little JavaScript; no build step. Open `index.html`, or run
`python3 -m http.server` here and visit http://localhost:8000.

- `index.html` the site, `try.html` the guide, `news.html` the release notes (read from GitHub when opened)
- `assets/shots/<style>-<accent>/<wallpaper>/` desktop scenes; `assets/shots/<style>-<accent>/` app windows,
  with every Settings page in `set/` and the Classic and Dock panels as `panel-*.webp`
- `assets/cursors/` Ferrite's pointer in every accent, and `assets/icons/set/` the Settings icons, both drawn by ferrite-ui
- `assets/wallpapers/`, `assets/icons/` Ferrite's own wallpapers and app icons
- Screenshots come from the apps' own `--screenshot` renders in the Ferrite repository.
- The download button goes to a small Cloudflare Worker, which sends the ISO parts of the
  newest GitHub release that has an ISO as one file. Its address is on `#iso` in `index.html`.
- The download section asks GitHub for the releases and shows the newest version, and the sizes and
  parts of the newest ISO. Update-only releases have no ISO, so the two can differ;
  without an answer it falls back to the release written in `site.js`.

## The launcher search

"Just say it" runs Ferrite's own search code as WebAssembly (`assets/search.wasm`). `search-demo/` holds its
source: `search.rs` and `eval.rs` are copies from Ferrite 0.5.3, and `lib.rs` orders the results like the launcher.
After copying newer versions in:

```sh
cd search-demo && cargo test
RUSTFLAGS="-C link-arg=--skip-wit-component --remap-path-prefix=$HOME=/build" cargo build --release --target wasm32-wasip2
cp target/wasm32-wasip2/release/ferrite_search_demo.wasm ../assets/search.wasm
```

## The download Worker

`download-worker/` is the Cloudflare Worker behind the download button. `npx wrangler deploy` there publishes
it, and `./test.sh <address> [tag]` checks a running copy.
