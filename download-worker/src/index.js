// Ferrite's one-click ISO.
//
// GitHub limits a release file to 2 GB, so each ISO is released in parts.
// This hands them out as one file: it reads the parts from GitHub in order
// and passes them straight through. Nothing is stored here.
//
//   /ferrite-x86_64.iso          the newest release that has it (redirects to the next form)
//   /v0.3.1/ferrite-x86_64.iso   that release, with pausing and resuming
const REPO = "https://github.com/Ferrite-Linux/ferrite";
const SITE = "https://ferrite-linux.github.io/#download";
const PATH = /^\/(?:(v\d[\w.-]*)\/)?(ferrite-(?:x86_64|aarch64)\.iso)$/;

// Remembered for as long as this copy of the script runs.
const parts = new Map();
const newest = new Map();

// The newest stable release that has this ISO. Some releases only update
// installed systems and have none.
async function newestTag(iso) {
  const known = newest.get(iso);
  if (known?.until > Date.now()) return known.tag;
  // The feed lists releases newest first, ten at a time, and unlike GitHub's
  // API it has no hourly limit. Previews have a dash in their tag.
  let after = "", left = 15; // Cloudflare limits how much one request may look up
  while (left > 0) {
    const r = await fetch(`${REPO}/releases.atom${after && `?after=${after}`}`);
    if (!r.ok) throw new Error(`GitHub answered ${r.status} for the list of releases`);
    const tags = [...(await r.text()).matchAll(/\/releases\/tag\/([\w.-]+)"/g)].map(m => m[1]);
    if (!tags.length) break;
    for (const tag of tags) {
      if (!/^v\d[\d.]*$/.test(tag)) continue;
      if (left-- <= 0) break;
      if (!(await findParts(tag, iso)).length) continue;
      newest.set(iso, { tag, until: Date.now() + 5 * 60_000 });
      return tag;
    }
    after = tags.at(-1);
  }
  throw new Error(`no release has ${iso}`);
}

// The files that make up an ISO, with their sizes: .part0, .part1, ... or
// the .iso itself if a release ever fits in one file.
async function findParts(tag, iso) {
  const key = `${tag}/${iso}`;
  if (parts.has(key)) return parts.get(key);
  const size = async name => {
    const url = `${REPO}/releases/download/${tag}/${name}`;
    const r = await fetch(url, { method: "HEAD" });
    if (r.status === 404) return null;
    const n = Number(r.headers.get("content-length"));
    if (!r.ok || !n) throw new Error(`GitHub answered ${r.status} for ${name}`);
    return { url, size: n };
  };
  const list = [];
  for (let i = 0; i < 10; i++) {
    const p = await size(`${iso}.part${i}`);
    if (!p) break;
    list.push(p);
  }
  if (!list.length) {
    const whole = await size(iso);
    if (whole) list.push(whole);
  }
  if (list.length) parts.set(key, list);
  return list;
}

// "bytes=a-b", "bytes=a-" or "bytes=-n". Null: send everything.
// False: outside the file.
function readRange(header, total) {
  const m = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) return null;
  let [start, end] = m[1] ? [Number(m[1]), m[2] ? Number(m[2]) : total - 1] : [Math.max(0, total - Number(m[2])), total - 1];
  end = Math.min(end, total - 1);
  return start > end ? false : { start, end };
}

// The pieces of each part that cover start..end.
function slices(list, start, end) {
  const out = [];
  let at = 0;
  for (const p of list) {
    const from = Math.max(start - at, 0), to = Math.min(end - at, p.size - 1);
    if (from < p.size && to >= from) out.push({ url: p.url, from, to, whole: from === 0 && to === p.size - 1 });
    at += p.size;
  }
  return out;
}

async function open(s) {
  const r = await fetch(s.url, s.whole ? {} : { headers: { range: `bytes=${s.from}-${s.to}` } });
  if (r.status !== (s.whole ? 200 : 206)) throw new Error(`GitHub answered ${r.status}`);
  return r.body;
}

async function send(todo, first, writable) {
  try {
    for (let i = 0; i < todo.length; i++) {
      await (i ? await open(todo[i]) : first).pipeTo(writable, { preventClose: true });
    }
    await writable.close();
  } catch (e) {
    // Cut the download off, so the browser reports it and can resume.
    await writable.abort(e).catch(() => {});
  }
}

const text = (status, body, headers = {}) => new Response(body + "\n", { status, headers: { "content-type": "text/plain; charset=utf-8", ...headers } });

export default {
  async fetch(request, env, ctx) {
    if (request.method !== "GET" && request.method !== "HEAD") return text(405, "Only downloads here.", { allow: "GET, HEAD" });
    const url = new URL(request.url);
    if (url.pathname === "/") return Response.redirect(SITE, 302);
    const m = url.pathname.match(PATH);
    if (!m) return text(404, `There's nothing here. Ferrite's downloads are at ${SITE}`);
    const [, tag, iso] = m;
    try {
      if (!tag) {
        return new Response(null, { status: 302, headers: { location: `${url.origin}/${await newestTag(iso)}/${iso}`, "cache-control": "no-store" } });
      }
      const list = await findParts(tag, iso);
      if (!list.length) return text(404, `Ferrite ${tag} has no ${iso}. See ${REPO}/releases`);
      const total = list.reduce((n, p) => n + p.size, 0);
      const etag = `"${tag}-${iso}-${total}"`;
      const headers = new Headers({
        "content-type": "application/octet-stream",
        "content-disposition": `attachment; filename="${iso}"`,
        "accept-ranges": "bytes",
        "cache-control": "no-store, no-transform",
        etag,
      });
      const ifRange = request.headers.get("if-range");
      const range = ifRange && ifRange !== etag ? null : readRange(request.headers.get("range"), total);
      if (range === false) return text(416, "That part of the file doesn't exist.", { "content-range": `bytes */${total}` });
      const { start, end } = range || { start: 0, end: total - 1 };
      if (range) headers.set("content-range", `bytes ${start}-${end}/${total}`);
      const status = range ? 206 : 200, length = end - start + 1;
      if (request.method === "HEAD") {
        headers.set("content-length", String(length));
        return new Response(null, { status, headers });
      }
      const todo = slices(list, start, end);
      const first = await open(todo[0]); // before answering, so a failure is a clear error
      const { readable, writable } = new FixedLengthStream(length);
      ctx.waitUntil(send(todo, first, writable));
      return new Response(readable, { status, headers });
    } catch (e) {
      console.error(e);
      return text(502, `GitHub isn't answering right now. Try again in a minute, or get the parts from ${REPO}/releases`, { "retry-after": "60" });
    }
  },
};
