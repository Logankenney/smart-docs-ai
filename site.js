// Smart Docs Ai site script (moved out of index.html 2026-12-04 so the page can carry a strict Content-Security-Policy:
// script-src 'self', no inline code). Tabs, hash pages, and the two canvas animations.
(function () {
  'use strict';
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

  // Tabs (What it does): arrow keys move between tabs, one panel shows at a time
  var tabs = $$('[role="tab"]');
  function select(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t); });
    t.addEventListener('keydown', function (e) {
      var step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!step) return;
      e.preventDefault(); select(tabs[(i + step + tabs.length) % tabs.length]);
    });
  });

  // Pages: show the one named in the hash; the logo is the home page. The tab title comes from the nav link's own text,
  // and after a navigation focus moves to the new page's heading so screen readers announce it.
  var pages = $$('.page'), links = $$('nav.primary a');
  function show(moved) {
    var id = (location.hash || '#home').slice(1), page = document.getElementById(id), name = '';
    if (!page || !page.classList.contains('page')) page = document.getElementById(id = 'home');
    pages.forEach(function (p) { p.classList.toggle('active', p === page); });
    links.forEach(function (a) {
      if (a.getAttribute('href') === '#' + id) { a.setAttribute('aria-current', 'page'); name = a.textContent; }
      else a.removeAttribute('aria-current');
    });
    document.title = name ? 'Smart Docs Ai · ' + name : 'Smart Docs Ai';
    requestAnimationFrame(function () {
      window.scrollTo(0, 0);
      var h = moved && page.querySelector('h1, h2');
      if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    });
  }
  window.addEventListener('hashchange', function () { show(true); });
  show(false);

  // Home animation (2026-11-26, rev 2): wireframe. The scene opens already drawn: manila folders lie scattered all round a
  // filing cabinet. Its top drawer slides out comically far, the folders fly in and stand in order, the drawer shuts, and
  // the camera pushes in as the cabinet becomes an AI server. Then Doxie pops out beside it: the Smart Docs Ai visual agent, wired
  // to the server, who knows every document inside. Loops every 12.5 s; a pause control under the canvas; a finished frame under reduced motion.
  (function () {
    var cv = document.getElementById('docs-logo'); if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d'), W = 600, H = 600;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var paper = '247,245,239', manila = '233,201,127', green = '31,138,91', blue = '95,143,214', pink = '255,150,190', ink = '23,32,42';
    // Perspective: x right, y up, z into the scene; the camera sits above the floor looking slightly down.
    var F = 420, CAMY = 170, HORIZ = 215;
    function P(p) { var s = F / (F + p[2]); return { x: 300 + p[0] * s, y: HORIZ + (CAMY - p[1]) * s }; }
    function rgba(c, a) { return 'rgba(' + c + ',' + a + ')'; }
    function line(a, b, col, alpha, w) { var p = P(a), q = P(b); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.strokeStyle = rgba(col, alpha); ctx.lineWidth = w || 3; ctx.lineCap = 'round'; ctx.stroke(); }
    function poly(pts, col, alpha, w) { for (var i = 0; i < pts.length; i++) line(pts[i], pts[(i + 1) % pts.length], col, alpha, w); }
    function dot(p, col, alpha, r) { var q = P(p); ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 6.283); ctx.fillStyle = rgba(col, alpha); ctx.fill(); }
    function ease(t0, dur, t) { var v = Math.max(0, Math.min(1, (t - t0) / dur)); return v * v * (3 - 2 * v); }
    function back(t0, dur, t) { var v = Math.max(0, Math.min(1, (t - t0) / dur)), c = 2.2; return v <= 0 ? 0 : 1 + (c + 1) * Math.pow(v - 1, 3) + c * Math.pow(v - 1, 2); } // overshoot, for the pop
    function lerp(a, b, u) { return a + (b - a) * u; }
    // The cabinet stands in the middle, turned so its front faces down-left; d points out of the front, e runs along the front.
    var C = [40, 0, 170], d = [-.75, 0, -.66], e = [.66, 0, -.75];
    var CW = 50, CD = 90, CH = 150, DH = 50, LONG = 300;
    function cab(u, y, v) { return [C[0] + e[0] * u + d[0] * v, y, C[2] + e[2] * u + d[2] * v]; } // u along the front, y up, v out of the front
    // Folder: a rectangle with a tab, lying flat in local space; placed by position, yaw (turn on the floor) and pitch (lift / stand up).
    var FW = 34, FD = 24, STAND_YAW = Math.atan2(.75, .66);
    function folderPts(tr) { var pts = [[-FW, 0, -FD], [-FW, 0, -FD - 8], [-FW + 21, 0, -FD - 8], [-FW + 21, 0, -FD], [FW, 0, -FD], [FW, 0, FD], [-FW, 0, FD]];
      var cy = Math.cos(tr.yaw), sy = Math.sin(tr.yaw), cp = Math.cos(tr.pitch), sp = Math.sin(tr.pitch), out = [];
      for (var i = 0; i < pts.length; i++) { var x = pts[i][0], y = pts[i][1], z = pts[i][2];
        var y1 = y * cp - z * sp, z1 = y * sp + z * cp, x2 = x * cy + z1 * sy, z2 = -x * sy + z1 * cy;
        out.push([x2 + tr.x, y1 + tr.y, z2 + tr.z]); } return out; }
    // Ten folders dropped all round the cabinet: angle (deg, 270 = in front), distance, yaw, tilt, height. Fixed, so the mess is the same every visit.
    var mid = cab(0, 0, -CD / 2), ring = [[268, 165, .9, .12, 0], [228, 205, -.4, 0, 4], [305, 200, 2.3, 0, 0], [192, 215, 1.2, .22, 0], [340, 210, -.8, 0, 6], [155, 220, .3, 0, 0], [15, 215, 2.8, .16, 0], [110, 170, -1.6, 0, 8], [62, 190, 1.9, 0, 0], [248, 120, .6, .2, 12]];
    var scatter = ring.map(function (r) { var a = r[0] * Math.PI / 180; return [mid[0] + r[1] * 1.25 * Math.cos(a), mid[2] + r[1] * .75 * Math.sin(a), r[2], r[3], r[4]]; });
    var NF = scatter.length;
    function cabinetBox(alpha) {
      poly([cab(-CW, 0, 0), cab(CW, 0, 0), cab(CW, CH, 0), cab(-CW, CH, 0)], paper, alpha, 3);
      poly([cab(-CW, 0, -CD), cab(CW, 0, -CD), cab(CW, CH, -CD), cab(-CW, CH, -CD)], paper, alpha * .45, 2);
      [[-CW, 0], [CW, 0], [CW, CH], [-CW, CH]].forEach(function (c) { line(cab(c[0], c[1], 0), cab(c[0], c[1], -CD), paper, alpha * .45, 2); }); }
    function drawerFace(y0, y1, v, alpha) { poly([cab(-CW + 4, y0, v), cab(CW - 4, y0, v), cab(CW - 4, y1, v), cab(-CW + 4, y1, v)], paper, alpha, 3);
      line(cab(-14, (y0 + y1) / 2, v), cab(14, (y0 + y1) / 2, v), blue, alpha, 4); }
    function drawerBody(v, alpha) { // the open drawer: rails from the cabinet front out to the drawer front, a hanging rail down the middle
      if (v < 1) return; var y0 = CH - DH + 4;
      line(cab(-CW + 4, y0, v), cab(-CW + 4, y0, 0), paper, alpha * .8, 2); line(cab(CW - 4, y0, v), cab(CW - 4, y0, 0), paper, alpha * .8, 2);
      line(cab(-CW + 4, CH - 4, v), cab(-CW + 4, CH - 4, 0), paper, alpha * .35, 2); line(cab(CW - 4, CH - 4, v), cab(CW - 4, CH - 4, 0), paper, alpha * .35, 2);
      line(cab(0, CH - 6, v - 6), cab(0, CH - 6, 0), blue, alpha * .6, 2); }
    function floor(alpha) {
      for (var i = -6; i <= 6; i++) line([i * 60, 0, -70], [i * 60, 0, 400], paper, alpha * .3, 1.5);
      for (var j = 0; j <= 8; j++) line([-360, 0, -70 + j * 60], [360, 0, -70 + j * 60], paper, alpha * .3, 1.5); }

    // Doxie, the Smart Docs Ai visual agent (a Mee agent, like Albert and the Noodle Chef), comes from Jarvis: Jarvis Mee Agents is the
    // control copy, published here as mee/doxie.js (window.MeeDoxie; see mee/SOURCE.json). Change her in Jarvis, never in this site.
    var Doxie = window.MeeDoxie; // undefined if mee/doxie.js did not load: the scene still plays, without her
    function sk(col, a, w) { ctx.strokeStyle = rgba(col, a); ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
    function fl(col, a) { ctx.fillStyle = rgba(col, a); ctx.fill(); }

    // Timeline (s): opens drawn, close in · camera pulls back .7–1.8 · drawer out 1–2 · folders fly 2–4.9 · drawer shuts 5–6 · server and push-in 6.2–7.8 · Doxie 8.1 on · loop at 22.
    // Pace: the story (folders to server) plays at SPEED x; from Doxie's entrance on, time runs at normal speed so her wave and blink stay natural.
    var SPEED = 2, ENTER = 8.1, REAL = 12.5, LAND = 2, FX = 400, FY = 432;
    function sceneT(r) { return r < ENTER / SPEED ? r * SPEED : ENTER + (r - ENTER / SPEED); }
    var CYCLE = sceneT(REAL);
    function draw(t, firstRun) {
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = Math.min(firstRun ? 1 : ease(0, .4, t), 1 - ease(CYCLE - .6, .6, t));
      var morph = ease(6.2, 1.6, t), pull = ease(.7, 1.1, t); // opens close on the mess, pulls back as the drawer comes out, pushes in on the server
      var cc = P(cab(0, CH * .5, -CD / 2)), z = lerp(lerp(1.3, 1, pull), 1.6, morph), tx = lerp(lerp(300, cc.x, pull), 215, morph), ty = lerp(lerp(330, cc.y, pull), 285, morph), ox = tx - z * cc.x, oy = ty - z * cc.y;
      function S(p) { var q = P(p); return { x: ox + z * q.x, y: oy + z * q.y }; } // a scene point on screen, after the push-in
      ctx.save(); ctx.translate(ox, oy); ctx.scale(z, z);
      floor(1 - .7 * morph); cabinetBox(1);
      var open = ease(1, 1, t) - ease(5, 1, t), v = LONG * open; // how far the top drawer is out
      if (morph < 1) { var a0 = 1 - morph; drawerFace(CH - DH + 4, CH - 4, v, a0); drawerBody(v, a0); drawerFace(4, DH - 4, 0, a0); drawerFace(DH + 4, 2 * DH - 4, 0, a0); }
      for (var i = 0; i < NF; i++) { var sc = scatter[i];
        var fly = ease(LAND + i * .22, .9, t), slotV = v - 22 - i * 26, slot = cab(0, 0, slotV); // lands standing up, front to back, one slot each
        var tr = { x: lerp(sc[0], slot[0], fly), z: lerp(sc[1], slot[2], fly), yaw: lerp(sc[2], STAND_YAW, fly), pitch: lerp(sc[3], -Math.PI / 2, fly), y: lerp(sc[4], CH - DH + FD, fly) + Math.sin(Math.PI * fly) * 170 };
        var alpha = 1; if (fly >= 1 && slotV < 12) alpha = Math.max(0, (slotV + 18) / 30); // slides out of sight as the drawer shuts
        if (morph > 0) alpha = Math.min(alpha, 1 - morph); if (alpha <= 0) continue;
        poly(folderPts(tr), manila, alpha, 3);
        if (fly <= 0) { var sh = folderPts({ x: tr.x + 6, z: tr.z + 10, yaw: tr.yaw, pitch: tr.pitch, y: tr.y + 2 }); line(sh[4], sh[5], paper, .45, 2); line(sh[5], sh[6], paper, .45, 2); } // a loose sheet sticking out
      }
      if (morph > 0) { // the front becomes six rack units with lights; the Ai core pulses; signal arcs rise from the top
        for (var u = 0; u < 6; u++) { var yy = lerp([4, 46, 54, 96, 104, 146][u], 6 + u * 23.5, morph);
          line(cab(-CW + 4, yy, 0), cab(CW - 4, yy, 0), paper, morph * (u % 2 ? .9 : .5), u % 2 ? 2.5 : 1.5);
          var on = Math.sin(t * 3.1 + u * 1.7) > .2 ? 1 : .25; dot(cab(CW - 12, yy + 11, 1), u % 3 ? green : blue, morph * on, 3.2); }
        var c = P(cab(-8, CH * .5, 1)), pr = ((t - 6.2) % 2.4) / 2.4;
        ctx.beginPath(); ctx.arc(c.x, c.y, 13, 0, 6.283); ctx.strokeStyle = rgba(green, morph); ctx.lineWidth = 3; ctx.stroke();
        ctx.beginPath(); ctx.arc(c.x, c.y, 3.5, 0, 6.283); ctx.fillStyle = rgba(green, morph); ctx.fill();
        if (morph >= 1) { ctx.beginPath(); ctx.arc(c.x, c.y, 13 + 24 * pr, 0, 6.283); ctx.strokeStyle = rgba(green, .6 * (1 - pr)); ctx.lineWidth = 2; ctx.stroke(); }
        var top = P(cab(0, CH + 14, -CD / 2));
        for (var k = 0; k < 3; k++) { var ra = Math.max(0, Math.min(1, morph * 3 - k)); if (ra <= 0) break;
          ctx.beginPath(); ctx.arc(top.x, top.y, 12 + k * 11, Math.PI * 1.2, Math.PI * 1.8); ctx.strokeStyle = rgba(green, ra * (.9 - k * .25)); ctx.lineWidth = 2.5; ctx.stroke(); }
      }
      ctx.restore();
      // Doxie pops out beside the server; a dashed data line runs from the server to her antenna, with packets travelling along it.
      var pop = back(8.1, .55, t); if (pop > 0) { var ft = t - 8.1, fa = Math.min(1, ease(8.1, .25, t)), bob = Math.sin(ft * 2.2) * 3;
        var from = S(cab(CW, CH - 10, 0)), to = { x: FX + 9 * .95, y: FY + bob - 198 * .95 }, link = ease(8.5, .6, t);
        if (link > 0) { var lx = lerp(from.x, to.x, link), ly = lerp(from.y, to.y, link), mx = (from.x + lx) / 2, my = Math.min(from.y, ly) - 40;
          ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.quadraticCurveTo(mx, my, lx, ly); ctx.setLineDash([5, 7]); ctx.lineDashOffset = -t * 30; sk(green, fa * .7, 2); ctx.setLineDash([]);
          if (link >= 1) for (var n = 0; n < 2; n++) { var f = ((t * .7 + n * .5) % 1), bx = (1 - f) * (1 - f) * from.x + 2 * (1 - f) * f * mx + f * f * lx, by = (1 - f) * (1 - f) * from.y + 2 * (1 - f) * f * my + f * f * ly;
            ctx.beginPath(); ctx.arc(bx, by, 3, 0, 6.283); fl(n ? blue : green, fa); } }
        ctx.save(); ctx.translate(FX, FY + bob); ctx.scale(.95 * pop, .95 * pop); if (Doxie) Doxie.draw(ctx, ft, fa, {}); ctx.restore(); }
      ctx.globalAlpha = 1;
    }
    // Meet Doxie: a portrait on the About page, drawn with the same function on its own small canvas. Waves, thinks, answers, loops every 7 s.
    var pv = document.getElementById('doxie-portrait'), pctx = pv && pv.getContext ? pv.getContext('2d') : null;
    function portrait(t) { if (!pctx || !Doxie) return; pctx.clearRect(0, 0, 360, 360);
      pctx.save(); pctx.translate(152, 318 + Math.sin(t * 2.2) * 3); Doxie.draw(pctx, t, 1, { out: 6.4 }); pctx.restore(); }
    if (reduce) { draw(REAL, true); portrait(3); return; }
    // One animation loop at a time: it stops while the tab is hidden or paused and resumes where it stopped.
    // (Before 2026-12-04 each return to the tab started a second loop beside the first, so CPU use grew with every tab switch.)
    var raf = 0, start = null, first = true, paused = false, el = 0, pbtn = document.getElementById('anim-toggle');
    function frame(now) { if (start === null) start = now - el * 1000;
      el = (now - start) / 1000; if (el >= REAL) first = false;
      draw(sceneT(el % REAL), first); portrait(el % 7); raf = requestAnimationFrame(frame); }
    function run() { if (!raf && !paused && !document.hidden) { start = null; raf = requestAnimationFrame(frame); } }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    // Pause control (WCAG 2.2.2): stops both animations; play resumes where they stopped.
    if (pbtn) { pbtn.hidden = false; pbtn.addEventListener('click', function () { paused = !paused;
      pbtn.setAttribute('aria-pressed', paused ? 'true' : 'false'); pbtn.textContent = paused ? 'Play animation' : 'Pause animation';
      if (paused) stop(); else run(); }); }
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else run(); });
    run();
  })();
})();
