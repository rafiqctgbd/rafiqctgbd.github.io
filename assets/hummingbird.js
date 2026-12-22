/* Hummingbird that hovers about an inch above the mouse. Decoration only.
   - Mouse users only: nothing is created on phones and tablets.
   - Never blocks clicks (pointer-events: none), hidden from screen readers.
   - Sleeps: no script runs once it has caught up, and it fades out after
     IDLE_MS without mouse movement so it does not sit on top of the text.
   - Respects "reduce motion" unless the script tag has data-always.      */
(function () {
  "use strict";
  var me = document.currentScript, always = !!(me && me.hasAttribute("data-always"));
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (!always && matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var LOOK = 38, SIDE = 44;   /* degrees it leans towards the pointer; px it hangs back so the beak aims at it */
  var GAP = 96, EASE = 0.13, IDLE_MS = 3500, W = 92, H = 72;

  var css = document.createElement("style");
  css.textContent =
    "#hb{position:fixed;left:0;top:0;width:92px;height:72px;margin:-36px 0 0 -46px;pointer-events:none;z-index:950;opacity:0;visibility:hidden;transition:opacity .35s,visibility 0s .35s;contain:layout style}" +
    "#hb.on{opacity:1;visibility:visible;transition:opacity .35s}" +
    "#hb svg{display:block;width:100%;height:100%;overflow:visible}" +
    "#hb .w{transform-origin:66px 54px;animation:hbflap .1s ease-in-out infinite alternate!important;animation-play-state:paused!important}" +
    "#hb .w2{animation-delay:-.03s!important}" +
    "#hb.on .w{animation-play-state:running!important}" +
    "@keyframes hbflap{from{transform:rotate(38deg)}to{transform:rotate(-52deg) scaleY(.86)}}";
  document.head.appendChild(css);

  var el = document.createElement("div");
  el.id = "hb";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML =
    '<svg viewBox="0 0 140 110"><defs>' +
    '<linearGradient id="hbB" x1=".15" y1=".1" x2=".8" y2=".95"><stop offset="0" stop-color="#6ee7b7"/><stop offset=".5" stop-color="#10b981"/><stop offset="1" stop-color="#0e7490"/></linearGradient>' +
    '<linearGradient id="hbG" x2="1" y2="1"><stop offset="0" stop-color="#fb7185"/><stop offset="1" stop-color="#be123c"/></linearGradient>' +
    '<linearGradient id="hbW" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e0f2fe" stop-opacity=".95"/><stop offset="1" stop-color="#38bdf8" stop-opacity=".4"/></linearGradient></defs>' +
    '<path class="w w2" opacity=".55" fill="url(#hbW)" d="M68 54C58 24 38 10 22 12 30 28 46 44 64 57Z"/>' +
    '<path fill="#0f766e" d="M45 60 12 76 18 82 47 68Z"/><path fill="#14b8a6" d="M46 64 20 85 27 88 50 69Z"/>' +
    '<path fill="url(#hbB)" d="M42 61C50 48 66 45 78 43 84 38 96 40 97 50 97 59 88 66 78 68 66 71 52 69 46 67 42 66 40 64 42 61Z"/>' +
    '<path fill="#ecfdf5" opacity=".75" d="M54 66C64 70 76 68 85 62 76 63 64 65 54 66Z"/>' +
    '<path fill="url(#hbG)" d="M82 56C87 57 93 55 97 52 97 59 90 65 82 64 80 61 80 58 82 56Z"/>' +
    '<path fill="#cbd5e1" stroke="#475569" stroke-width=".6" d="M96 47.5 131 51 96 51.5Z"/>' +
    '<circle cx="89.5" cy="47.5" r="2.4" fill="#0f172a"/><circle cx="90.3" cy="46.7" r=".9" fill="#fff"/>' +
    '<path class="w" fill="url(#hbW)" stroke="#e0f2fe" stroke-width=".8" d="M69 53C61 20 39 5 22 8 29 25 45 42 63 57Z"/></svg>';
  document.body.appendChild(el);

  var ax = 0, mx = 0, my = 0, x = 0, y = 0, dir = 1, sx = 1, tilt = 0;
  var raf = 0, last = 0, idle = 0, shown = false;

  function hide() { shown = false; el.classList.remove("on"); }

  function frame(t) {
    var dt = Math.min(48, t - last) / 16.67, k = 1 - Math.pow(1 - EASE, dt);
    last = t;
    var below = my - GAP < H / 2 + 6;
    var tx = Math.max(W / 2, Math.min(innerWidth - W / 2, mx - SIDE * dir));
    var ty = below ? my + GAP : my - GAP;   /* near the top edge: fly below */
    var vx = (tx - x) * k, vy = (ty - y) * k;
    x += vx; y += vy;
    sx += (dir - sx) * Math.min(1, 0.25 * dt);
    var want = (below ? -LOOK : LOOK) + Math.max(-10, Math.min(10, vx / dt * dir * 0.7));
    tilt += (want - tilt) * Math.min(1, 0.2 * dt);
    el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" + (tilt * sx).toFixed(1) + "deg) scaleX(" + sx.toFixed(2) + ")";
    var busy = Math.abs(tx - x) + Math.abs(ty - y) > 0.4 || Math.abs(dir - sx) > 0.02 || Math.abs(want - tilt) > 0.2;
    raf = busy ? requestAnimationFrame(frame) : 0;
  }

  addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    /* turn only after a clear move, so a shaky hand does not flip it */
    if (Math.abs(e.clientX - ax) > 12) { dir = e.clientX > ax ? 1 : -1; ax = e.clientX; }
    mx = e.clientX; my = e.clientY;
    if (!shown) {
      shown = true; el.classList.add("on");
      if (!raf) { x = mx - 70 * dir; y = my - GAP - 40; }   /* swoop in */
    }
    clearTimeout(idle); idle = setTimeout(hide, IDLE_MS);
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", hide);
})();
