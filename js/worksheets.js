/* أوراق العمل — قابلة للحل على الشاشة وللطباعة (نسختان في صفحة A4). تعمل دون اتصال. */
(function () {
  "use strict";
  var S = window.SITE;
  var root = null;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function num(n) { return String(n); }
  function shuffle(arr) { var a = arr.slice(), i, j, t; for (i = a.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function KA() { return window.KArt; }
  function kart(spec, cls, label) { return KA() ? KA().html(spec, cls, label) : ""; }
  function banner(scene, title, sub) {
    return '<div class="kitchen-banner">' + kart("scene:" + scene, "kb-art") + '<div class="kb-cap"><h2 class="section-title">' + esc(title) + "</h2>" + (sub ? "<p>" + esc(sub) + "</p>" : "") + "</div></div>";
  }
  var ac = null;
  function beep(f, d, type, v) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!ac) ac = new AC(); if (ac.state === "suspended") ac.resume();
      var o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d);
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + d + 0.02);
    } catch (e) {}
  }
  function sndOk() { beep(520, 0.12, "sine", 0.1); }
  function sndWarn() { beep(160, 0.14, "square", 0.06); }
  var WS_ICON = { w1: "plate", w2: "cups", w3: "vegBasket", w4: "steak", w5: "milk", w6: "potSoup" };
  function renderWorksheets() {
    var cards = S.worksheets.map(function (w) {
      return '<a class="card ws-card" href="#worksheet/' + w.id + '">' + kart("scene:ws", "ws-art") + kart("badge:" + (WS_ICON[w.id] || "paper"), "ws-medal") + "<h3>" + esc(w.title) + "</h3>" +
        '<p class="muted" style="font-weight:700">' + esc(w.unit) + " · ص " + esc(w.pages) + "</p>" +
        "<p style='margin-top:8px;font-weight:700'>قابلة للحل على الشاشة وللطباعة: نسختان في صفحة A4 مع خط القص.</p></a>";
    }).join("");
    root.innerHTML = '<p class="crumb"><a href="#home">الرئيسية</a> · أوراق العمل</p>' +
      banner("ws", "أوراق العمل", "ست أوراق قابلة للحل على الشاشة وللطباعة نسختين في صفحة A4.") +
      '<div class="ws-grid">' + cards + "</div>";
  }
  function wsFields() {
    return '<div class="ws-fields"><label>الاسم<input type="text" autocomplete="name"></label><label>الصف<input type="text"></label><label>التاريخ<input type="text"></label></div>';
  }
  function renderWsQuestions(w, mode) {
    /* mode: solve (shuffled, interactive) or print (shuffled once, with blank choices) */
    var qs = w._shuffled;
    if (!qs) {
      qs = w.questions.map(function (q) {
        var copy = { type: q.type, q: q.q, a: q.a };
        if (q.options) {
          copy.options = q.options.map(function (t, i) { return { t: t, i: i }; });
          copy.options = shuffle(copy.options);
        }
        return copy;
      });
      qs = shuffle(qs);
      w._shuffled = qs;
    }
    return qs.map(function (q, i) {
      var body = "";
      if (q.type === "tf") {
        body = '<button type="button" class="choice" data-v="1">صواب (✓)</button>' +
          '<button type="button" class="choice" data-v="0">خطأ (x)</button>';
      } else if (q.type === "mc") {
        body = q.options.map(function (o) {
          return '<button type="button" class="choice" data-i="' + o.i + '">' + esc(o.t) + "</button>";
        }).join("");
      } else {
        body = '<input type="text" class="ws-fill" style="width:100%;border:0;border-bottom:1.5px solid var(--wood);padding:4px;background:transparent;color:var(--ink);font-weight:700" placeholder="اكتب الإجابة هنا">';
      }
      return '<div class="ws-q" data-type="' + q.type + '" data-a="' + esc(String(q.a)) + '" data-n="' + i + '"><b>' + num(i + 1) + ". " + esc(q.q) + "</b><div>" + body + '</div><div class="feedback" hidden></div></div>';
    }).join("");
  }
  function wsHeader(w) {
    return '<div class="ws-head"><img src="assets/img/logo-hd.png" alt="شعار ثانوية سلوى"><div class="meta">' +
      "<h2>" + esc(w.title) + "</h2>" +
      '<div class="muted" style="font-weight:700">ثانوية سلوى — نظام المسارات · الاقتصاد المنزلي — الغذاء والتغذية · ' + esc(w.unit) + " · ص " + esc(w.pages) + "</div></div></div>";
  }
  function bindWs(root) {
    $$(".ws-q", root).forEach(function (box) {
      var type = box.getAttribute("data-type");
      var ans = box.getAttribute("data-a");
      $$(".choice", box).forEach(function (b) {
        b.addEventListener("click", function () {
          if (box.getAttribute("data-done") === "1") return;
          var ok = false;
          if (type === "tf") ok = String(+b.getAttribute("data-v") ? true : false) === ans || (ans === "true" && b.getAttribute("data-v") === "1") || (ans === "false" && b.getAttribute("data-v") === "0");
          else ok = String(b.getAttribute("data-i")) === ans;
          $$(".choice", box).forEach(function (c) { c.classList.remove("correct", "wrong"); });
          if (type === "mc") {
            $$(".choice", box).forEach(function (c) { if (c.getAttribute("data-i") === ans) c.classList.add("correct"); });
          }
          var fb = box.querySelector(".feedback");
          fb.hidden = false;
          if (ok) { b.classList.add("correct"); fb.className = "feedback ok"; fb.textContent = "إجابة صحيحة."; sndOk(); }
          else { b.classList.add("wrong"); fb.className = "feedback bad"; fb.textContent = "راجع الدرس في الكتاب."; sndWarn(); }
          box.setAttribute("data-done", "1");
        });
      });
      var inp = box.querySelector(".ws-fill");
      if (inp) {
        inp.addEventListener("change", function () {
          var fb = box.querySelector(".feedback");
          fb.hidden = false;
          var v = (inp.value || "").trim();
          if (!v) { fb.className = "feedback"; fb.textContent = ""; return; }
          if (v.indexOf(ans) >= 0 || ans.indexOf(v) >= 0) { fb.className = "feedback ok"; fb.textContent = "إجابة موفّقة."; sndOk(); }
          else { fb.className = "feedback"; fb.textContent = "قارن إجابتك بدرس الكتاب بعد الإنهاء."; }
        });
      }
    });
  }
  function renderWorksheet(id) {
    var w = byId(S.worksheets, id);
    if (!w) { renderWorksheets(); return; }
    w._shuffled = null;
    var qhtml = renderWsQuestions(w);
    var copy = '<section class="ws-copy">' + wsHeader(w) + wsFields() + qhtml +
      '<p class="muted" style="margin-top:8px;font-weight:700">إعداد: أ. بروج م. شعيب · ثانوية سلوى — نظام المسارات</p></section>';
    root.innerHTML = '<p class="crumb no-print"><a href="#home">الرئيسية</a> · <a href="#worksheets">أوراق العمل</a> · ' + esc(w.title) + "</p>" +
      '<div class="btn-row no-print"><button type="button" class="btn terra" id="printBtn">طباعة نسختين في صفحة A4</button>' +
      '<a class="btn ghost" href="#worksheets">كل الأوراق</a></div>' +
      '<div class="print-root card" id="wsRoot">' + copy +
      '<div class="cut-line">✂ &nbsp; خط القص &nbsp; ✂</div>' +
      '<section class="ws-copy" id="wsCopy2"></section></div>';
    /* second copy for print: clone without interactive state */
    var c2 = $("#wsCopy2", root);
    c2.innerHTML = wsHeader(w) + wsFields() + qhtml +
      '<p class="muted" style="margin-top:8px;font-weight:700">إعداد: أ. بروج م. شعيب · ثانوية سلوى — نظام المسارات</p>';
    bindWs($("#wsRoot", root));
    $("#printBtn", root).addEventListener("click", function () { window.print(); });
  }


  
  window.HecWorksheets = {
    render: function (el, id) { root = el; if (id) renderWorksheet(id); else renderWorksheets(); if (KA()) KA().hydrate(el); },
    unmount: function () { root = null; }
  };
})();
