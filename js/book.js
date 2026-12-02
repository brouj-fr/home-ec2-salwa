/* عارض الكتاب — صفحات الكتاب الأصلية (115 صفحة) من ملفات محلية: assets/pages/pNNN.jpg
   يعمل دون اتصال عبر file:// وعلى الإنترنت، باللمس والماوس ولوحة المفاتيح (شاشة تفاعلية / آيفون / حاسوب). */
(function () {
  "use strict";
  var TOTAL = 115, RATIO = 1100 / 1415, MAXZ = 4, MINZ = 1;
  var S = window.SITE || { chapters: [] };
  var root, st = { n: 1, z: 1 }, el = {}, built = false, swipe = null, ptrs = {}, pinch = null, lastTap = 0;

  function pad(n) { n = String(n); while (n.length < 3) n = "0" + n; return n; }
  function src(n) { return "assets/pages/p" + pad(n) + ".jpg"; }
  function thumb(n) { return "assets/pages/thumbs/t" + pad(n) + ".jpg"; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  var CH = [{ id: "cover", title: "الغلاف وصفحة العنوان", pdf: 1, printed: null }].concat(S.chapters || []);
  function chapterOf(n) { var c = CH[0]; for (var i = 0; i < CH.length; i++) if (CH[i].pdf <= n) c = CH[i]; return c; }
  function printedOf(n) { return n >= 13 ? n - 2 : null; }
  function recipesAt(n) {
    var rs = (window.KitchenSim && window.KitchenSim.recipes) || [];
    return rs.filter(function (r) { return r.page + 2 === n; });
  }

  function build() {
    root.innerHTML =
      '<div class="bv" id="bv" dir="rtl">' +
        '<div class="bv-bar">' +
          '<button type="button" class="bv-btn" id="bvTocBtn" aria-expanded="false" aria-controls="bvToc">☰ الفهرس</button>' +
          '<div class="bv-grp bv-nav">' +
            '<button type="button" class="bv-btn bv-big" id="bvPrev" aria-label="الصفحة السابقة">→ السابقة</button>' +
            '<label class="bv-pg">صفحة <input type="number" id="bvIn" min="1" max="' + TOTAL + '" inputmode="numeric" dir="ltr" aria-label="رقم الصفحة"> <span dir="ltr">/ ' + TOTAL + '</span></label>' +
            '<button type="button" class="bv-btn bv-big" id="bvNext" aria-label="الصفحة التالية">التالية ←</button>' +
          '</div>' +
          '<div class="bv-grp bv-zoom">' +
            '<button type="button" class="bv-btn" id="bvZo" aria-label="تصغير">−</button>' +
            '<span class="bv-zl" id="bvZl" dir="ltr">100%</span>' +
            '<button type="button" class="bv-btn" id="bvZi" aria-label="تكبير">+</button>' +
            '<button type="button" class="bv-btn bv-fit" id="bvFit">ملاءمة</button>' +
          '</div>' +
          '<div class="bv-grp">' +
            '<button type="button" class="bv-btn" id="bvGridBtn">▦ كل الصفحات</button>' +
            '<button type="button" class="bv-btn" id="bvFs" aria-label="ملء الشاشة">⛶</button>' +
          '</div>' +
        '</div>' +
        '<div class="bv-main">' +
          '<aside class="bv-toc" id="bvToc" aria-label="فهرس الكتاب"></aside>' +
          '<div class="bv-center">' +
            '<div class="bv-cap"><b id="bvCh"></b><span id="bvPr"></span><span id="bvRec"></span></div>' +
            '<div class="bv-stage" id="bvStage" tabindex="0" aria-label="صفحة الكتاب">' +
              '<div class="bv-scroll" id="bvScroll"><img class="bv-img" id="bvImg" alt="" draggable="false"></div>' +
              '<div class="bv-err" id="bvErr" hidden>تعذّر تحميل صورة الصفحة.</div>' +
            '</div>' +
            '<div class="bv-strip" id="bvStrip" role="list" aria-label="مصغّرات الصفحات"></div>' +
          '</div>' +
        '</div>' +
        '<div class="bv-grid-bg" id="bvGrid" hidden><div class="bv-grid-box"><div class="bv-grid-h"><b>كل صفحات الكتاب (' + TOTAL + ' صفحة)</b><button type="button" class="bv-btn" id="bvGridX">✕ إغلاق</button></div><div class="bv-grid" id="bvGridList"></div></div></div>' +
      '</div>';
    ["bv", "bvTocBtn", "bvPrev", "bvIn", "bvNext", "bvZo", "bvZl", "bvZi", "bvFit", "bvGridBtn", "bvFs", "bvToc", "bvCh", "bvPr", "bvRec", "bvStage", "bvScroll", "bvImg", "bvErr", "bvStrip", "bvGrid", "bvGridX", "bvGridList"].forEach(function (id) { el[id] = root.querySelector("#" + id); });

    /* الفهرس */
    var h = "<h3>فهرس الكتاب</h3>";
    CH.forEach(function (c) {
      h += '<button type="button" class="bv-ti" data-p="' + c.pdf + '"><span>' + esc(c.title) + "</span><small>" + (c.printed ? "ص " + c.printed : "ص 1") + "</small></button>";
    });
    el.bvToc.innerHTML = h;
    el.bvToc.addEventListener("click", function (e) {
      var b = e.target.closest(".bv-ti"); if (!b) return;
      go(+b.getAttribute("data-p")); if (window.innerWidth < 900) toc(false);
    });
    /* الشريط السفلي للمصغّرات */
    var sh = "";
    for (var i = 1; i <= TOTAL; i++) sh += '<button type="button" class="bv-th" role="listitem" data-p="' + i + '" aria-label="صفحة ' + i + '"><img loading="lazy" src="' + thumb(i) + '" alt=""><i>' + i + "</i></button>";
    el.bvStrip.innerHTML = sh;
    el.bvStrip.addEventListener("click", function (e) { var b = e.target.closest(".bv-th"); if (b) go(+b.getAttribute("data-p")); });
    /* شبكة كل الصفحات */
    el.bvGridList.innerHTML = sh.replace(/bv-th/g, "bv-gt").replace(/ role="listitem"/g, "");
    el.bvGridList.addEventListener("click", function (e) { var b = e.target.closest(".bv-gt"); if (b) { go(+b.getAttribute("data-p")); grid(false); } });
    el.bvGridBtn.addEventListener("click", function () { grid(true); });
    el.bvGridX.addEventListener("click", function () { grid(false); });
    el.bvGrid.addEventListener("click", function (e) { if (e.target === el.bvGrid) grid(false); });

    el.bvTocBtn.addEventListener("click", function () { toc(!el.bv.classList.contains("toc-open")); });
    el.bvPrev.addEventListener("click", function () { go(st.n - 1); });
    el.bvNext.addEventListener("click", function () { go(st.n + 1); });
    el.bvIn.addEventListener("change", function () { go(parseInt(el.bvIn.value, 10) || st.n); });
    el.bvIn.addEventListener("keydown", function (e) { if (e.key === "Enter") { go(parseInt(el.bvIn.value, 10) || st.n); el.bvIn.blur(); } e.stopPropagation(); });
    el.bvZi.addEventListener("click", function () { zoomBy(1.35); });
    el.bvZo.addEventListener("click", function () { zoomBy(1 / 1.35); });
    el.bvFit.addEventListener("click", function () { setZoom(1); });
    el.bvFs.addEventListener("click", fullscreen);
    el.bvImg.addEventListener("load", function () { el.bvErr.hidden = true; el.bvImg.style.visibility = "visible"; layout(); });
    el.bvImg.addEventListener("error", function () { el.bvErr.hidden = false; });
    el.bvRec.addEventListener("click", function (e) { var b = e.target.closest("[data-cook]"); if (b) location.hash = "#sim/" + b.getAttribute("data-cook") + "/1"; });

    /* لمس / ماوس: تمرير للصفحات (يسار = التالية) · قرص للتكبير · سحب للتحريك عند التكبير · نقر مزدوج */
    var sc = el.bvScroll;
    sc.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      try { sc.setPointerCapture(e.pointerId); } catch (x) {}
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (ids.length === 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: st.z }; swipe = null;
      } else if (ids.length === 1) {
        swipe = { x: e.clientX, y: e.clientY, t: Date.now(), sl: sc.scrollLeft, stp: sc.scrollTop, moved: false };
      }
    });
    sc.addEventListener("pointermove", function (e) {
      var p = ptrs[e.pointerId]; if (!p) return;
      p.x = e.clientX; p.y = e.clientY;
      var ids = Object.keys(ptrs);
      if (ids.length === 2 && pinch) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        setZoom(pinch.z * d / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      } else if (swipe) {
        var dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) swipe.moved = true;
        if (st.z > 1.02) { sc.scrollLeft = swipe.sl - dx; sc.scrollTop = swipe.stp - dy; }
      }
    });
    function up(e) {
      var s = swipe, had = ptrs[e.pointerId];
      delete ptrs[e.pointerId];
      if (Object.keys(ptrs).length < 2) pinch = null;
      if (!had || !s) { if (!Object.keys(ptrs).length) swipe = null; return; }
      swipe = null;
      var dx = e.clientX - s.x, dy = e.clientY - s.y, dt = Date.now() - s.t;
      if (st.z <= 1.02 && Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4 && dt < 800) { go(dx < 0 ? st.n + 1 : st.n - 1); return; }
      if (!s.moved && dt < 350) {
        var now = Date.now();
        if (now - lastTap < 380) { lastTap = 0; setZoom(st.z > 1.3 ? 1 : 2.4, e.clientX, e.clientY); }
        else lastTap = now;
      }
    }
    sc.addEventListener("pointerup", up);
    sc.addEventListener("pointercancel", function (e) { delete ptrs[e.pointerId]; pinch = null; swipe = null; });
    sc.addEventListener("wheel", function (e) {
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(st.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e.clientX, e.clientY); }
      else if (st.z <= 1.02) { e.preventDefault(); go(st.n + (e.deltaY > 0 ? 1 : -1)); }
    }, { passive: false });
    /* لوحة المفاتيح: ← التالية، → السابقة (اتجاه عربي) */
    document.addEventListener("keydown", function (e) {
      if (!root || root.closest("[hidden]")) return;
      var t = e.target && e.target.tagName; if (t === "INPUT" || t === "SELECT" || t === "TEXTAREA") return;
      var k = e.key;
      if (k === "ArrowLeft" || k === "PageDown") { go(st.n + 1); e.preventDefault(); }
      else if (k === "ArrowRight" || k === "PageUp") { go(st.n - 1); e.preventDefault(); }
      else if (k === "Home") go(1); else if (k === "End") go(TOTAL);
      else if (k === "+" || k === "=") zoomBy(1.35); else if (k === "-") zoomBy(1 / 1.35); else if (k === "0") setZoom(1);
      else if (k === "Escape") { grid(false); }
    });
    window.addEventListener("resize", function () { if (root && !root.closest("[hidden]")) layout(); });
    document.addEventListener("fullscreenchange", function () { setTimeout(layout, 120); });
    built = true;
  }

  function toc(open) { el.bv.classList.toggle("toc-open", !!open); el.bvTocBtn.setAttribute("aria-expanded", open ? "true" : "false"); setTimeout(layout, 220); }
  function grid(open) { el.bvGrid.hidden = !open; if (open) { var c = el.bvGridList.querySelector('[data-p="' + st.n + '"]'); if (c) c.scrollIntoView({ block: "center" }); } }
  function fullscreen() {
    var d = document, r = el.bv;
    try {
      if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); }
      else { (r.requestFullscreen || r.webkitRequestFullscreen).call(r); }
    } catch (e) {}
  }

  /* حجم الصورة: ملاءمة داخل المنطقة × معامل التكبير */
  function fitSize() {
    var w = el.bvScroll.clientWidth - 12, h = el.bvScroll.clientHeight - 12;
    var iw = Math.min(w, h * RATIO);
    return { w: Math.max(80, iw), h: Math.max(80, iw / RATIO) };
  }
  function layout() {
    if (!built) return;
    var f = fitSize();
    el.bvImg.style.width = Math.round(f.w * st.z) + "px";
    el.bvImg.style.height = Math.round(f.h * st.z) + "px";
    el.bvScroll.classList.toggle("zoomed", st.z > 1.02);
    el.bvZl.textContent = Math.round(st.z * 100) + "%";
  }
  function setZoom(z, cx, cy) {
    z = clamp(z, MINZ, MAXZ);
    var sc = el.bvScroll, f = fitSize(), oldW = f.w * st.z, oldH = f.h * st.z;
    var r = sc.getBoundingClientRect();
    var px = (cx == null ? r.left + r.width / 2 : cx) - r.left, py = (cy == null ? r.top + r.height / 2 : cy) - r.top;
    var fx = (sc.scrollLeft + px) / Math.max(oldW, 1), fy = (sc.scrollTop + py) / Math.max(oldH, 1);
    st.z = z; layout();
    if (z > 1.02) { sc.scrollLeft = fx * f.w * z - px; sc.scrollTop = fy * f.h * z - py; }
    else { sc.scrollLeft = 0; sc.scrollTop = 0; }
  }
  function zoomBy(m) { setZoom(+(st.z * m).toFixed(3)); }

  function go(n, silent) {
    n = clamp(parseInt(n, 10) || 1, 1, TOTAL);
    st.n = n;
    el.bvImg.style.visibility = "hidden";
    el.bvImg.alt = "صفحة " + n + " من كتاب الغذاء والتغذية";
    el.bvImg.src = src(n);
    el.bvIn.value = n;
    st.z = 1; el.bvScroll.scrollLeft = 0; el.bvScroll.scrollTop = 0; layout();
    var c = chapterOf(n), p = printedOf(n);
    el.bvCh.textContent = c.title;
    el.bvPr.textContent = p ? "ترقيم الكتاب: ص " + p : "غلاف / مطلع الكتاب";
    var rs = recipesAt(n);
    el.bvRec.innerHTML = rs.map(function (r) { return '<button type="button" class="bv-cook" data-cook="' + esc(r.id) + '">طبّق «' + esc(r.short || r.name) + '» في المطبخ ←</button>'; }).join("");
    Array.prototype.forEach.call(el.bvToc.querySelectorAll(".bv-ti"), function (b) { b.classList.toggle("on", +b.getAttribute("data-p") === c.pdf); });
    Array.prototype.forEach.call(el.bvStrip.children, function (b) { b.classList.toggle("on", +b.getAttribute("data-p") === n); });
    var cur = el.bvStrip.querySelector(".on");
    if (cur && el.bvStrip.scrollTo) { el.bvStrip.scrollTo({ left: cur.offsetLeft - el.bvStrip.clientWidth / 2 + cur.clientWidth / 2, behavior: "auto" }); }
    el.bvPrev.disabled = n <= 1; el.bvNext.disabled = n >= TOTAL;
    [n + 1, n - 1, n + 2].forEach(function (k) { if (k >= 1 && k <= TOTAL) { var im = new Image(); im.src = src(k); } });
    if (!silent) { try { history.replaceState(null, "", "#book/" + n); } catch (e) {} }
  }

  window.BookViewer = {
    mount: function (container, n) {
      root = container; if (!built) build();
      if (window.innerWidth >= 900) { el.bv.classList.add("toc-open"); el.bvTocBtn.setAttribute("aria-expanded", "true"); }
      var go0 = clamp(parseInt(n, 10) || st.n || 1, 1, TOTAL);
      setTimeout(function () { layout(); go(go0); }, 0);
    },
    go: go, state: function () { return { n: st.n, z: st.z }; }, total: TOTAL
  };
})();
