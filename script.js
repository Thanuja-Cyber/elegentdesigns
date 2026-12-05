const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
$("#yr").textContent = new Date().getFullYear();

// mobile menu
const burger = $("#burger"), nav = $("#nav");
burger.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  burger.setAttribute("aria-expanded", open);
});

// menu jump: a glass shutter covers the screen while we hop straight to the section
const shutter = $("#shutter"), secs = $$(".sec"), links = $$(".nav a");
$$(".nav a, [data-go]").forEach(a => a.addEventListener("click", e => {
  const target = $(a.getAttribute("href"));
  if (!target) return;
  e.preventDefault();
  nav.classList.remove("open");
  burger.setAttribute("aria-expanded", "false");
  shutter.classList.remove("go"); void shutter.offsetWidth; shutter.classList.add("go");
  // "instant" so the page does not glide through (and play) the sections in between
  setTimeout(() => { target.scrollIntoView({ behavior: "instant" }); history.replaceState(null, "", a.getAttribute("href")); }, 340);
}));

// scroll-linked entrances: every section owns a progress value --p (0 = just entering, 1 = settled).
// It follows the scroll, so scrolling down plays a section's animation and scrolling up plays it back.
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const state = secs.map(el => ({ el, cur: reduce ? 1 : 0, tgt: reduce ? 1 : 0 }));
const paint = s => s.el.style.setProperty("--p", s.cur.toFixed(4));
state.forEach(paint);
let live = false, raf = 0, last = 0;
const measure = () => {
  const vh = innerHeight;
  state.forEach(s => { s.tgt = Math.min(1, Math.max(0, (vh * .9 - s.el.getBoundingClientRect().top) / (vh * .6))); });
};
const frame = now => {
  raf = 0;
  const dt = Math.min((now - last) / 1000, .05), k = 1 - Math.exp(-dt * 5.5); last = now;
  let busy = false;
  state.forEach(s => {
    const d = s.tgt - s.cur;
    if (Math.abs(d) < .0008) { if (s.cur !== s.tgt) { s.cur = s.tgt; paint(s); } return; }
    s.cur += d * k; busy = true; paint(s);
  });
  if (busy) raf = requestAnimationFrame(frame);
};
const kick = () => { if (!live) return; measure(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
const startSections = () => { live = !reduce; kick(); };

// menu follows the scroll
const follow = () => {
  let cur = secs[0];
  secs.forEach(s => { if (s.getBoundingClientRect().top <= innerHeight * .4) cur = s; });
  links.forEach(l => l.classList.toggle("on", l.getAttribute("href") === "#" + cur.id));
};
addEventListener("scroll", () => { follow(); kick(); }, { passive: true });
addEventListener("resize", () => { follow(); kick(); });
follow();

// scroll progress bar
const bar = $("#bar");
addEventListener("scroll", () => {
  const h = document.documentElement;
  bar.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + "%";
}, { passive: true });

// software icons: hover on PC, tap on phones (animation replays on every touch)
$$(".tool").forEach(t => {
  const play = () => { t.classList.remove("hit"); void t.offsetWidth; t.classList.add("hit"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("hit"), 1300); };
  t.addEventListener("touchstart", play, { passive: true });
  t.addEventListener("click", play);
});

// welcome loader: counts up, lights the tool chips, then opens like a shutter
(() => {
  const L = $("#loader"), fill = $("#ldFill"), pct = $("#ldPct"), txt = $("#ldTxt"), chips = $$(".ld-chips span", L);
  const words = ["Preparing canvas", "Loading designs", "Compiling code", "Rendering motion", "Welcome"];
  const MIN = 2600, t0 = performance.now(); let loaded = document.readyState === "complete", p = 0, closed = false;
  addEventListener("load", () => loaded = true);
  const close = () => {
    if (closed) return; closed = true;
    L.classList.add("done"); document.body.classList.remove("loading");
    setTimeout(startSections, 500);
    setTimeout(() => L.remove(), 1700);
  };
  const tick = now => {
    const t = Math.min((now - t0) / MIN, 1), target = loaded ? 100 : 92;
    p = Math.min(Math.max(p, t * 100), target);
    const v = Math.round(p);
    fill.style.width = v + "%"; pct.textContent = v + "%";
    txt.textContent = words[Math.min(Math.floor(v / 21), 4)];
    chips.forEach((c, i) => c.classList.toggle("on", v >= (i + 1) * 24));
    if (v >= 100) return setTimeout(close, 350);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  setTimeout(close, 8000); // safety: never block the site
})();

// ---- deterrents: right-click, drag, save and dev-tool shortcuts ----
// These only discourage casual copying. A browser always has to download the page and its
// images to show them, so a determined person can still reach them.
(() => {
  const stop = e => e.preventDefault();
  addEventListener("contextmenu", stop);
  addEventListener("dragstart", stop);
  addEventListener("selectstart", stop);
  addEventListener("copy", stop);
  addEventListener("keydown", e => {
    const mod = e.ctrlKey || e.metaKey, k = e.code;
    const block =
      k === "F12" ||
      (mod && e.shiftKey && ["KeyI", "KeyJ", "KeyC", "KeyK", "KeyM"].includes(k)) || // Chrome/Edge/Firefox tools
      (e.metaKey && e.altKey && ["KeyI", "KeyJ", "KeyC", "KeyU"].includes(k)) ||     // Safari/Chrome on Mac
      (mod && ["KeyU", "KeyS"].includes(k));                                          // view source, save page
    if (block) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  $$("img").forEach(i => { i.draggable = false; });
})();
