/* الخرائط التفاعلية — خرائط ذهنية مطبخية لوحدات الكتاب الخمس (من بيانات الموقع فقط، دون اتصال) */
(function () {
  "use strict";
  var S = window.SITE;
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function strip(h) { return String(h || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/\s+([،.:؛])/g, "$1").trim(); }
  function takeaway(text, max) {
    max = max || 260; if (text.length <= max) return text;
    var cut = text.slice(0, max), k = Math.max(cut.lastIndexOf("."), cut.lastIndexOf("؛"));
    if (k > max * 0.45) return cut.slice(0, k + 1);
    k = cut.lastIndexOf("،"); if (k > max * 0.5) return cut.slice(0, k) + "…";
    return cut.replace(/\s+\S*$/, "") + "…";
  }
  function firstPage(p) { var m = String(p).match(/\d+/); return m ? +m[0] : null; }
  function art() { return window.KArt; }
  function icon(spec, cls) { return art() ? art().html("icon:" + spec, cls || "mm-ic") : ""; }

  /* ---------- بناء بيانات الخريطة من محتوى الموقع ---------- */
  function buildUnit(u) {
    var K = art(), nodes = [], edges = [];
    var center = { id: "c", type: "center", title: u.title, sub: u.sub, ic: (K && K.UNIT_ICON[u.id]) || "potSoup", unit: u };
    nodes.push(center);
    u.lessons.forEach(function (lid, li) {
      var L = byId(S.lessons, lid); if (!L) return;
      var lic = (K && K.LESSON_ICON[L.id]) || "plate";
      var ln = { id: L.id, type: "lesson", title: L.title, page: L.pages, pdf: L.pdf, ic: lic, lesson: L, idx: li,
        text: (L.tips && L.tips[0]) || "", goals: L.goals || [] };
      nodes.push(ln); edges.push(["c", ln.id]);
      L.sections.forEach(function (sc, si) {
        var pm = String(sc.h).match(/ص\s*(\d+)/), printed = pm ? +pm[1] : firstPage(L.pages);
        var txt = strip(sc.html);
        var cn = { id: L.id + "s" + si, type: "concept", title: sc.h.replace(/\s*—\s*ص\s*\d+/, ""), page: printed, pdf: printed + 2, lesson: L,
          text: takeaway(txt), ic: K ? K.artFor(sc.h + " " + txt.slice(0, 80), lic) : lic, parent: ln.id };
        nodes.push(cn); edges.push([ln.id, cn.id]);
      });
      (S.recipes || []).forEach(function (r) {
        var a = firstPage(L.pages), b = +(String(L.pages).split(/[–-]/)[1] || a);
        if (r.page >= a && r.page <= b) {
          var rn = { id: L.id + "r" + r.id, type: "recipe", title: r.name, page: r.page, pdf: r.page + 2, lesson: L, recipe: r,
            text: r.blurb || "", ic: K ? K.artFor(r.name, "potSoup") : "potSoup", parent: ln.id };
          nodes.push(rn); edges.push([ln.id, rn.id]);
        }
      });
    });
    return { unit: u, nodes: nodes, edges: edges };
  }

  /* ---------- التخطيط ---------- */
  function sizeOf(n, narrow) {
    if (n.type === "center") return narrow ? { w: 250, h: 150 } : { w: 210, h: 186 };
    if (n.type === "lesson") return narrow ? { w: 320, h: 60 } : { w: 196, h: 66 };
    return narrow ? { w: 166, h: 68 } : { w: 168, h: 56 };
  }
  function layout(M, narrow) {
    var nodes = M.nodes, byid = {}, W, Hh;
    nodes.forEach(function (n) { byid[n.id] = n; var s = sizeOf(n, narrow); n.w = s.w; n.h = s.h; });
    var lessons = nodes.filter(function (n) { return n.type === "lesson"; });
    if (narrow) {
      W = 360; var y = 62, c = byid.c; c.x = W / 2; c.y = y + c.h / 2; y += c.h + 26;
      lessons.forEach(function (ln) {
        ln.x = W / 2; ln.y = y + ln.h / 2; y += ln.h + 18;
        var kids = nodes.filter(function (n) { return n.parent === ln.id; });
        kids.forEach(function (k, i) { var col = i % 2; k.x = col ? 90 : 270; k.y = y + k.h / 2 + Math.floor(i / 2) * (k.h + 12); });
        y += Math.ceil(kids.length / 2) * (68 + 12) + 22;
      });
      Hh = y + 10;
    } else {
      W = 1180; Hh = 780; var cx = W / 2, cy = Hh / 2, n = lessons.length;
      byid.c.x = cx; byid.c.y = cy;
      lessons.forEach(function (ln, i) {
        var a = -Math.PI / 2 + (i + 0.5) * 2 * Math.PI / n, Rx = n === 2 ? 270 : 300, Ry = n === 2 ? 40 : 205;
        ln.a = a; ln.x = cx + Math.cos(a) * Rx; ln.y = cy + Math.sin(a) * Ry;
        var kids = nodes.filter(function (k) { return k.parent === ln.id; }), m = kids.length;
        var spread = n === 2 ? Math.min(0.58, 2.6 / Math.max(1, m)) : Math.min(0.5, 1.9 / Math.max(1, m));
        kids.forEach(function (k, j) { var b = a + (j - (m - 1) / 2) * spread; k.x = ln.x + Math.cos(b) * 215; k.y = ln.y + Math.sin(b) * (n === 2 ? 210 : 150); });
      });
      /* فكّ التداخل */
      for (var it = 0; it < 140; it++) {
        var moved = false;
        for (var i = 0; i < nodes.length; i++) for (var j = i + 1; j < nodes.length; j++) {
          var A = nodes[i], B = nodes[j], ox = (A.w + B.w) / 2 + 14 - Math.abs(A.x - B.x), oy = (A.h + B.h) / 2 + 12 - Math.abs(A.y - B.y);
          if (ox > 0 && oy > 0) {
            moved = true;
            var fa = A.type === "center" ? 0 : (B.type === "center" ? 1 : 0.5), fb = 1 - fa;
            if (ox < oy) { var sx = A.x < B.x ? -1 : 1; A.x += sx * ox * fa; B.x -= sx * ox * fb; }
            else { var sy = A.y < B.y ? -1 : 1; A.y += sy * oy * fa; B.y -= sy * oy * fb; }
          }
        }
        nodes.forEach(function (q) { if (q.type === "center") return; q.x = Math.max(q.w / 2 + 8, Math.min(W - q.w / 2 - 8, q.x)); q.y = Math.max(q.h / 2 + 8, Math.min(Hh - q.h / 2 - 8, q.y)); });
        if (!moved) break;
      }
      /* شدّ المحتوى حول المركز */
      var minY = 1e9, maxY = -1e9; nodes.forEach(function (q) { minY = Math.min(minY, q.y - q.h / 2); maxY = Math.max(maxY, q.y + q.h / 2); });
      var dy = 16 - minY; nodes.forEach(function (q) { q.y += dy; }); Hh = maxY - minY + 32;
    }
    M.W = W; M.H = Hh; M.byid = byid; M.narrow = narrow;
  }
  function edgePath(p, c, narrow) {
    if (narrow) {
      var x0 = p.x, y0 = p.y + p.h / 2, x1 = c.x, y1 = c.y - c.h / 2;
      if (p.type === "center") { x0 = p.x; y0 = p.y + p.h / 2; }
      var my = (y0 + y1) / 2;
      return "M" + x0 + "," + y0 + " C" + x0 + "," + my + " " + x1 + "," + my + " " + x1 + "," + y1;
    }
    var mx = (p.x + c.x) / 2;
    return "M" + p.x + "," + p.y + " C" + mx + "," + p.y + " " + mx + "," + c.y + " " + c.x + "," + c.y;
  }

  /* ---------- العرض ---------- */
  var cur = null;
  function tag(n) { return n.type === "lesson" ? "درس" : n.type === "recipe" ? "وصفة تطبيقية" : n.type === "center" ? "الوحدة" : "مفهوم رئيس"; }
  function nodeHtml(n) {
    var cls = "mm-node mm-" + n.type;
    var st = "left:" + n.x + "px;top:" + n.y + "px;width:" + n.w + "px;min-height:" + n.h + "px";
    if (n.type === "center") {
      return '<button type="button" class="' + cls + '" data-id="c" style="' + st + '">' + (art() ? art().html("badge:" + n.ic, "mm-medal") : "") +
        "<b>" + esc(n.title) + "</b><small>" + esc(n.sub) + "</small></button>";
    }
    return '<button type="button" class="' + cls + '" data-id="' + n.id + '" style="' + st + '">' + icon(n.ic) +
      '<span class="mm-t"><b>' + esc(n.title) + "</b><small>" + (n.type === "lesson" ? "ص " + esc(n.page) : tag(n) + " · ص " + n.page) + "</small></span></button>";
  }
  function drawerHtml(n) {
    var M = cur.M, u = M.unit;
    if (!n || n.type === "center") {
      var lis = M.nodes.filter(function (q) { return q.type === "lesson"; }).map(function (q) { return '<li><button type="button" data-go="' + q.id + '">' + esc(q.title) + ' <span>ص ' + esc(q.page) + "</span></button></li>"; }).join("");
      return '<div class="mm-dh">' + (art() ? art().html("badge:" + M.byid.c.ic, "mm-dbadge") : "") + '<div><span class="mm-tag">الوحدة</span><h3>' + esc(u.title) + "</h3></div></div>" +
        '<p class="mm-take">' + esc(u.sub) + "</p><p class=\"mm-hint\">اضغطي على أي فرع في الخريطة لعرض الفكرة الرئيسة ورقم صفحة الكتاب.</p><ul class=\"mm-list\">" + lis + "</ul>";
    }
    var L = n.lesson, goals = "";
    if (n.type === "lesson" && n.goals.length) goals = '<h4>أهداف الدرس</h4><ul class="mm-goals">' + n.goals.slice(0, 3).map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("") + "</ul>";
    var acts = '<a class="btn terra" href="#lesson/' + L.id + '">افتحي الدرس</a><a class="btn sage" href="#book/' + n.pdf + '">افتحي صفحة الكتاب (ص ' + n.page + ")</a>";
    if (n.type === "recipe") acts = '<a class="btn terra" href="#sim/' + n.recipe.id + '/1">جرّبي الوصفة في المحاكاة</a>' + acts;
    return '<div class="mm-dh">' + icon(n.ic, "mm-dic") + '<div><span class="mm-tag ' + n.type + '">' + tag(n) + "</span><h3>" + esc(n.title) + "</h3></div></div>" +
      '<p class="mm-meta">' + esc(L.title) + " · ص " + esc(n.type === "lesson" ? n.page : n.page) + "</p>" +
      (n.text ? '<div class="mm-take"><b>الفكرة الرئيسة</b>' + esc(n.text) + "</div>" : "") + goals +
      '<div class="mm-acts">' + acts + "</div>";
  }
  function select(id) {
    var M = cur.M, root = cur.root, n = M.byid[id] || null;
    var path = {}; if (n) { path[n.id] = 1; if (n.parent) path[n.parent] = 1; path.c = 1; }
    var on = n && n.type !== "center";
    root.querySelector(".mm-stage").classList.toggle("mm-focus", !!on);
    Array.prototype.forEach.call(root.querySelectorAll(".mm-node"), function (el) {
      var nid = el.getAttribute("data-id"), q = M.byid[nid];
      var lit = on && (path[nid] || (n.type === "lesson" && q.parent === n.id));
      el.classList.toggle("on", !!lit); el.classList.toggle("sel", nid === id);
    });
    Array.prototype.forEach.call(root.querySelectorAll(".mm-edges path"), function (p) {
      var a = p.getAttribute("data-a"), b = p.getAttribute("data-b");
      var lit = on && ((path[a] && path[b]) || (n.type === "lesson" && a === n.id));
      p.classList.toggle("on", !!lit);
    });
    var dr = root.querySelector(".mm-drawer");
    dr.innerHTML = '<button type="button" class="mm-x" aria-label="إغلاق">×</button>' + drawerHtml(n);
    dr.classList.add("open"); dr.scrollTop = 0;
    if (art()) art().hydrate(dr);
    cur.sel = id;
    if (n && cur.narrow && n.type !== "center") ensureVisible(n);
  }
  function applyT() { var T = cur.T; cur.stage.style.transform = "translate(" + T.x + "px," + T.y + "px) scale(" + T.s + ")"; cur.root.querySelector(".mm-zoomv").textContent = Math.round(T.s / cur.fitS * 100) + "%"; }
  function fit() {
    var vp = cur.vp, w = vp.clientWidth, h = vp.clientHeight, M = cur.M;
    var s = cur.narrow ? w / M.W : Math.min(w / M.W, h / M.H);
    cur.fitS = s; cur.T = { s: s, x: (w - M.W * s) / 2, y: cur.narrow ? 0 : (h - M.H * s) / 2 }; applyT();
  }
  function zoomAt(k, px, py) {
    var T = cur.T, ns = Math.max(cur.fitS * 0.6, Math.min(cur.fitS * 3.2, T.s * k)); k = ns / T.s;
    T.x = px - (px - T.x) * k; T.y = py - (py - T.y) * k; T.s = ns; clampT(); applyT();
  }
  function clampT() {
    var T = cur.T, w = cur.vp.clientWidth, h = cur.vp.clientHeight, cw = cur.M.W * T.s, ch = cur.M.H * T.s, m = 60;
    T.x = cw < w ? Math.max(-m, Math.min(w - cw + m, T.x)) : Math.max(w - cw - m, Math.min(m, T.x));
    T.y = ch < h ? Math.max(-m, Math.min(h - ch + m, T.y)) : Math.max(h - ch - m, Math.min(m, T.y));
  }
  function ensureVisible(n) {
    var T = cur.T, h = cur.vp.clientHeight, y = n.y * T.s + T.y;
    if (y < 40 || y > h * 0.5) { T.y = h * 0.28 - n.y * T.s; clampT(); applyT(); }
  }

  function render(app, unitId) {
    unmount();
    var u = byId(S.units, unitId) || S.units[0];
    var narrow = (app.clientWidth || window.innerWidth) < 760;
    var M = buildUnit(u); layout(M, narrow);
    var tabs = S.units.map(function (x, i) {
      return '<a class="mm-utab' + (x.id === u.id ? " on" : "") + '" href="#maps/' + x.id + '">' + (art() ? art().html("badge:" + (art().UNIT_ICON[x.id] || "plate"), "mm-ubadge") : "") +
        "<span><small>الوحدة " + (i + 1) + "</small><b>" + esc(x.title) + "</b></span></a>";
    }).join("");
    var edges = M.edges.map(function (e) { var p = M.byid[e[0]], c = M.byid[e[1]]; return '<path class="mm-e ' + (p.type === "center" ? "main" : "sub") + '" data-a="' + e[0] + '" data-b="' + e[1] + '" d="' + edgePath(p, c, narrow) + '"/>'; }).join("");
    var nodes = M.nodes.map(nodeHtml).join("");
    app.innerHTML =
      '<p class="crumb"><a href="#home">الرئيسية</a> · الخرائط التفاعلية</p>' +
      '<div class="mm-head kitchen-banner">' + (art() ? art().html("scene:maps", "kb-art") : "") +
        '<div class="kb-cap"><h2 class="section-title">الخرائط التفاعلية</h2><p>خريطة ذهنية لكل وحدة من «الغذاء والتغذية»: الدروس ومفاهيمها الرئيسة وأرقام صفحات الكتاب.</p></div></div>' +
      '<nav class="mm-units" aria-label="وحدات الكتاب">' + tabs + "</nav>" +
      '<section class="mm-wrap card' + (narrow ? " narrow" : "") + '" id="mmRoot">' +
        '<div class="mm-tools"><button type="button" data-z="in" aria-label="تكبير">+</button><span class="mm-zoomv" dir="ltr">100%</span><button type="button" data-z="out" aria-label="تصغير">−</button><button type="button" data-z="fit" class="wide">ملاءمة</button></div>' +
        '<div class="mm-vp" tabindex="0" aria-label="خريطة ' + esc(u.title) + '"><div class="mm-stage" style="width:' + M.W + "px;height:" + M.H + 'px">' +
          '<svg class="mm-edges" width="' + M.W + '" height="' + M.H + '" viewBox="0 0 ' + M.W + " " + M.H + '" aria-hidden="true">' + edges + "</svg>" + nodes +
        "</div></div>" +
        '<aside class="mm-drawer" aria-live="polite"></aside>' +
      "</section>";
    var root = app.querySelector("#mmRoot"), vp = root.querySelector(".mm-vp"), stage = root.querySelector(".mm-stage");
    cur = { root: root, vp: vp, stage: stage, M: M, narrow: narrow, lastW: vp.clientWidth, T: { s: 1, x: 0, y: 0 }, fitS: 1, ls: [], ptrs: {}, sel: null };
    if (art()) art().hydrate(app);
    fit();
    select("c");
    function on(el, ev, fn, o) { el.addEventListener(ev, fn, o); cur.ls.push([el, ev, fn, o]); }
    var drag = null;
    on(vp, "pointerdown", function (e) {
      cur.ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(cur.ptrs);
      if (ids.length === 1) drag = { x: e.clientX, y: e.clientY, tx: cur.T.x, ty: cur.T.y, moved: false, node: e.target.closest(".mm-node") };
      else if (ids.length === 2) { var a = cur.ptrs[ids[0]], b = cur.ptrs[ids[1]]; drag = { pinch: Math.hypot(a.x - b.x, a.y - b.y), s: cur.T.s, moved: true }; }
      try { vp.setPointerCapture(e.pointerId); } catch (x) {}
    });
    on(vp, "pointermove", function (e) {
      if (!cur.ptrs[e.pointerId] || !drag) return;
      cur.ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(cur.ptrs), rc = vp.getBoundingClientRect();
      if (drag.pinch && ids.length >= 2) {
        var a = cur.ptrs[ids[0]], b = cur.ptrs[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
        zoomAt((drag.s * d / drag.pinch) / cur.T.s, (a.x + b.x) / 2 - rc.left, (a.y + b.y) / 2 - rc.top);
      } else if (!drag.pinch) {
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
        if (drag.moved) { cur.T.x = drag.tx + dx; cur.T.y = drag.ty + dy; clampT(); applyT(); vp.classList.add("panning"); }
      }
      e.preventDefault();
    });
    function up(e) {
      if (!cur.ptrs[e.pointerId]) return;
      delete cur.ptrs[e.pointerId];
      if (drag && !drag.moved && drag.node && e.type === "pointerup") select(drag.node.getAttribute("data-id"));
      if (!Object.keys(cur.ptrs).length) { drag = null; vp.classList.remove("panning"); }
      else if (drag && drag.pinch) drag = { x: 0, y: 0, tx: cur.T.x, ty: cur.T.y, moved: true, pinchEnd: true };
    }
    on(vp, "pointerup", up); on(vp, "pointercancel", up);
    on(vp, "click", function (e) { e.preventDefault(); });
    on(vp, "keydown", function (e) {
      var t = e.target.closest && e.target.closest(".mm-node");
      if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(t.getAttribute("data-id")); }
    });
    on(vp, "wheel", function (e) { e.preventDefault(); var rc = vp.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - rc.left, e.clientY - rc.top); }, { passive: false });
    on(root, "click", function (e) {
      var z = e.target.closest("[data-z]");
      if (z) { var w = vp.clientWidth / 2, h = vp.clientHeight / 2, k = z.getAttribute("data-z"); if (k === "fit") fit(); else zoomAt(k === "in" ? 1.25 : 0.8, w, h); return; }
      if (e.target.closest(".mm-x")) { select("c"); if (cur.narrow) root.querySelector(".mm-drawer").classList.remove("open"); return; }
      var go = e.target.closest("[data-go]"); if (go) select(go.getAttribute("data-go"));
    });
    var rt = null;
    on(window, "resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (!cur) return; var nn = (app.clientWidth || window.innerWidth) < 760; if (nn !== cur.narrow) render(app, u.id); else if (cur.vp.clientWidth !== cur.lastW) { cur.lastW = cur.vp.clientWidth; fit(); } }, 150); });
    window.__MM = { select: select, state: function () { return cur && { sel: cur.sel, T: cur.T, W: cur.M.W, H: cur.M.H, n: cur.M.nodes.length, narrow: cur.narrow }; },
      pt: function (id) { var el = cur && cur.root.querySelector('.mm-node[data-id="' + id + '"]'); if (!el) return null; var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } };
  }
  function unmount() {
    if (!cur) return;
    cur.ls.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
    cur = null;
  }
  window.HecMaps = { render: render, unmount: unmount, build: buildUnit };
})();
