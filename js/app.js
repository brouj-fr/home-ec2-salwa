/* محاكاة المطبخ — الاقتصاد المنزلي (يعمل دون اتصال، بلا fetch) */
(function () {
  "use strict";
  var S = window.SITE;
  var app = document.getElementById("app");
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function esc(t) {
    return String(t == null ? "" : t)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function num(n) { return String(n); }
  function pad(n, w) {
    var s = String(n);
    while (s.length < w) s = "0" + s;
    return s;
  }
  function shuffle(arr) {
    var a = arr.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function byId(list, id, key) {
    key = key || "id";
    for (var i = 0; i < list.length; i++) if (list[i][key] === id) return list[i];
    return null;
  }
  function lessonById(id) { return byId(S.lessons, String(id) === id ? id : String(id)) || byId(S.lessons, id); }
  function recipeById(id) { return byId(S.recipes, id); }
  function unitOf(lesson) { return byId(S.units, lesson.unit); }
  function KA() { return window.KArt; }
  function kart(spec, cls, label) { return KA() ? KA().html(spec, cls, label) : ""; }
  function banner(scene, title, sub) {
    return '<div class="kitchen-banner">' + kart("scene:" + scene, "kb-art") + '<div class="kb-cap"><h2 class="section-title">' + esc(title) + "</h2>" + (sub ? "<p>" + esc(sub) + "</p>" : "") + "</div></div>";
  }
  var GAME_SCENE = { g1: "game-sort", g2: "game-meat", g3: "game-grain", g4: "game-soup" };
  function gameArt(g, cls) { return kart("scene:" + (GAME_SCENE[g.id] || "sim"), cls || "g-art", g.title); }
  function pageSrc(n) { return "assets/pages/p" + pad(n, 3) + ".jpg"; }

  var cleanupFns = [];
  function onCleanup(fn) { cleanupFns.push(fn); }
  function cleanup() {
    var i;
    for (i = 0; i < cleanupFns.length; i++) {
      try { cleanupFns[i](); } catch (e) {}
    }
    cleanupFns = [];
    document.body.classList.remove("sim-on");
    document.documentElement.classList.remove("sim-on");
    document.body.classList.remove("is-dragging");
  }

  function setNav(view) {
    $$("#nav a").forEach(function (a) {
      var key = a.getAttribute("data-nav");
      var on = (key === view) ||
        (view === "lesson" && key === "lessons") ||
        (view === "game" && key === "games") ||
        (view === "worksheet" && key === "worksheets") ||
        (view === "simstage" && key === "sim");
      a.classList.toggle("on", !!on);
    });
  }
  function parseHash() {
    var h = (location.hash || "#home").replace(/^#/, "");
    if (!h) h = "home";
    var p = h.split("/");
    return { view: p[0], a: p[1] || "", b: p[2] || "" };
  }

  /* ---------- Web Audio (optional, no files) ---------- */
  var audioCtx = null;
  var muted = false;
  try { muted = localStorage.getItem("hec2_mute") === "1"; } catch (e) {}
  function ctx() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }
  function beep(freq, dur, type, vol) {
    if (muted) return;
    var c = ctx();
    if (!c) return;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || "triangle";
    o.frequency.setValueAtTime(freq, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.35), c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur + 0.02);
  }
  function sndChop() { beep(220, 0.09, "triangle", 0.14); }
  function sndDrop() { beep(420, 0.07, "sine", 0.08); }
  function sndOk() { beep(520, 0.12, "sine", 0.1); }
  function sndWarn() { beep(160, 0.14, "square", 0.06); }
  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem("hec2_mute", muted ? "1" : "0"); } catch (e) {}
    var b = document.getElementById("muteBtn");
    if (b) b.textContent = muted ? "🔇" : "🔊";
  }

  /* ---------- HOME ---------- */
  function renderHome() {
    var recs = S.recipes.map(function (r) {
      return '<a class="rp" href="#sim/' + r.id + '/1">' + kart("icon:" + (KA() ? KA().artFor(r.name, "potSoup") : "potSoup"), "rp-ic") + "<span class='rp-t'><b>ص " + num(r.page) + " · " + esc(r.group) + "</b><span>" + esc(r.name) + "</span></span></a>";
    }).join("");
    var units = S.units.map(function (u, i) {
      return '<a href="#lessons/' + u.id + '">' + kart("badge:" + ((KA() && KA().UNIT_ICON[u.id]) || "plate"), "u-badge") + "<span><small>الوحدة " + (i + 1) + "</small>" + esc(u.title) + "</span></a>";
    }).join("");
    var games = S.games.map(function (g) {
      return '<a class="g" href="#game/' + g.id + '">' + gameArt(g) + "<i>" + esc(g.title) + "</i></a>";
    }).join("");
    app.innerHTML =
      '<div class="home-grid">' +
        '<div class="col-stack">' +
          '<section class="card"><h3>محاكاة المطبخ — وصفات الكتاب</h3>' +
          '<p class="muted" style="margin-bottom:8px;font-weight:700">منظور الطالبة: اسحبي المكوّنات والأدوات بالماوس أو باللمس.</p>' +
          '<div class="recipe-list">' + recs + "</div>" +
          '<div class="btn-row"><a class="btn terra" href="#sim">افتحي محطة الطبخ</a></div></section>' +
          '<section class="card"><h3>وحدات الكتاب</h3><div class="units-mini">' + units + "</div></section>" +
          '<a class="card feature-maps" href="#maps">' + kart("scene:maps", "fm-art") + '<span><b>الخرائط التفاعلية</b><small>خريطة ذهنية لكل وحدة: اضغطي على الفروع لتظهر الفكرة الرئيسة وصفحة الكتاب.</small></span></a>' +
        "</div>" +
        '<section class="hero"><img src="assets/img/hec_hero_kitchen.jpg" alt="مطبخ مدرسي مشمس بأدوات الطبخ والخضروات الطازجة">' +
          '<div class="hero-cap"><div class="kicker">ثانوية سلوى — نظام المسارات</div>' +
          "<h1>محاكاة المطبخ والطبخ</h1>" +
          "<p>الاقتصاد المنزلي — الغذاء والتغذية · الصف العاشر · نظام المسارات</p>" +
          '<div class="hero-acts">' +
            '<a class="btn terra" href="#sim/lentil/1">ابدئي حساء العدس بالخضروات</a>' +
            '<a class="btn wood" href="#lessons">شرح الدروس</a>' +
          "</div></div></section>" +
        '<div class="col-stack">' +
          '<aside class="card"><h3>عارض الكتاب — من صفحات المقرر</h3>' +
            '<div class="book-spread">' +
              '<img src="assets/pages/p094.jpg" alt="صفحة حساء العدس بالخضروات من الكتاب">' +
              '<div class="spine"></div>' +
              '<img src="assets/img/hec_toc.jpg" alt="محتويات الكتاب">' +
            "</div>" +
            '<div class="tools">' +
              '<a href="#book">عارض الكتاب</a>' +
              '<a href="#book/90">تطبيقات الحساء</a>' +
              '<a href="#maps">الخرائط التفاعلية</a>' +
              '<a href="#games">الألعاب المصوّرة</a>' +
              '<a href="#worksheets">أوراق العمل</a>' +
            "</div></aside>" +
          '<section class="card" style="flex:1"><h3>ألعاب مصوّرة</h3><div class="games">' + games + "</div></section>" +
        "</div></div>";
  }

  /* ---------- LESSONS ---------- */
  function renderLessons(unitId) {
    var units = unitId ? S.units.filter(function (u) { return u.id === unitId; }) : S.units;
    var cards = units.map(function (u) {
      var lis = u.lessons.map(function (id) {
        var L = byId(S.lessons, id);
        return "<li><a href='#lesson/" + L.id + "'>" + kart("icon:" + ((KA() && KA().LESSON_ICON[L.id]) || "plate"), "li-ic") + "<span>" + esc(L.title) + " <span class='muted'>ص " + esc(L.pages) + "</span></span></a></li>";
      }).join("");
      var ui = S.units.indexOf(u);
      return '<div class="card unit-card">' + '<a class="uh-art" href="#lessons/' + u.id + '">' + kart("scene:" + u.id, "unit-art") + kart("badge:" + ((KA() && KA().UNIT_ICON[u.id]) || "plate"), "unit-medal") + "</a>" +
        '<div class="uh"><small>الوحدة ' + (ui + 1) + "</small><b>" + esc(u.title) + "</b><span>" + esc(u.sub) + "</span></div><ul class='lesson-list'>" + lis + "</ul>" +
        '<div class="uc-acts"><a class="btn ghost" href="#maps/' + u.id + '">خريطة الوحدة</a></div></div>';
    }).join("");
    app.innerHTML = '<p class="crumb"><a href="#home" >الرئيسية</a> · شرح الدروس</p>' +
      banner("u5", "شرح دروس الكتاب", "خمس وحدات واثنا عشر درساً من كتاب الغذاء والتغذية، مع تحقّق تفاعلي في كل درس.") +
      (unitId ? '<div class="btn-row"><a class="btn ghost" href="#lessons">كل الوحدات</a></div>' : "") +
      '<div class="units">' + cards + "</div>";
  }

  function renderLesson(id) {
    var L = byId(S.lessons, id);
    if (!L) { location.hash = "#lessons"; return; }
    var u = unitOf(L);
    var secs = L.sections.map(function (s) {
      return "<h3>" + esc(s.h) + "</h3>" + s.html;
    }).join("");
    var tips = (L.tips || []).map(function (t) {
      return '<div class="callout sage"><b>معلومة من الكتاب</b>' + esc(t) + "</div>";
    }).join("");
    var qs = shuffle(L.questions).map(function (q, i) {
      var opts = q.options.map(function (o, j) { return { t: o, i: j }; });
      opts = shuffle(opts);
      var btns = opts.map(function (o) {
        return '<button type="button" class="choice" data-q="' + i + '" data-i="' + o.i + '">' + esc(o.t) + "</button>";
      }).join("");
      return '<div class="ex" data-ans="' + q.a + '"><h4>تحقّقي: ' + esc(q.q) + "</h4>" + btns + '<div class="feedback" hidden></div></div>';
    }).join("");
    app.innerHTML =
      '<p class="crumb"><a href="#home">الرئيسية</a> · <a href="#lessons">شرح الدروس</a> · ' + esc(u.title) + "</p>" +
      '<article class="card lesson-card">' + '<div class="lesson-art">' + kart("scene:" + ((KA() && KA().LESSON_SCENE[L.id]) || "sim"), "la-art") + kart("badge:" + ((KA() && KA().LESSON_ICON[L.id]) || "plate"), "la-medal") + "</div>" + '<div class="banner-row">' +
        '<span class="tag">' + esc(u.title) + "</span>" +
        '<span class="tag terra" >ص ' + esc(L.pages) + "</span>" +
        '<a class="tag sage" href="#book/' + L.pdf + '">افتحي صفحة الكتاب</a>' +
      "</div><h2 class='section-title' style='margin-top:4px'>" + esc(L.title) + "</h2>" +
      (L.goals && L.goals.length ? "<h3>يتوقع من المتعلمة أن تكون قادرة على</h3><ul>" + L.goals.map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("") + "</ul>" : "") +
      '<div class="prose">' + secs + "</div>" + tips +
      "<h3>تحقّق تفاعلي من الكتاب</h3>" + qs +
      '<div class="btn-row"><a class="btn terra" href="#sim">محاكاة المطبخ</a><a class="btn sage" href="#maps/' + u.id + '">خريطة الوحدة التفاعلية</a><a class="btn ghost" href="#worksheets">أوراق العمل</a></div></article>';
    $$(".ex .choice").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var box = btn.closest(".ex");
        if (box.getAttribute("data-done") === "1") return;
        var ans = +box.getAttribute("data-ans");
        var pick = +btn.getAttribute("data-i");
        var fb = box.querySelector(".feedback");
        $$(".choice", box).forEach(function (c) {
          if (+c.getAttribute("data-i") === ans) c.classList.add("correct");
        });
        if (pick === ans) {
          btn.classList.add("correct");
          fb.hidden = false; fb.className = "feedback ok"; fb.textContent = "إجابة صحيحة — أحسنتِ.";
          sndOk();
        } else {
          btn.classList.add("wrong");
          fb.hidden = false; fb.className = "feedback bad"; fb.textContent = "ليست الصحيحة، راجعي الشرح في الأعلى ثم حاولي مرة أخرى في السؤال التالي.";
          sndWarn();
        }
        box.setAttribute("data-done", "1");
      });
    });
  }

  /* ---------- KITCHEN SIM (Canvas 2D — js/kitchen.js) ---------- */
  function renderKitchen(rid, stage) {
    document.body.classList.add("sim-on");
    document.documentElement.classList.add("sim-on");
    if (!window.KitchenSim) { app.innerHTML = "<p class='card'>تعذّر تحميل محاكاة المطبخ.</p>"; return; }
    window.KitchenSim.mount(app, { recipe: rid || "lentil", stage: +stage || 1 });
    onCleanup(function () { window.KitchenSim.unmount(); });
  }

  /* ---------- INTERACTIVE MAPS (js/maps.js) ---------- */
  function renderMaps(unitId) {
    if (!window.HecMaps) { app.innerHTML = "<p class='card'>تعذّر تحميل الخرائط.</p>"; return; }
    window.HecMaps.render(app, unitId || "u1");
    onCleanup(function () { window.HecMaps.unmount(); });
  }

  /* ---------- GAMES ---------- */
  function renderGames() {
    var cards = S.games.map(function (g) {
      return '<a class="g" href="#game/' + g.id + '">' + gameArt(g) + "<i>" + esc(g.title) + "<small>" + esc(g.intro) + "</small></i></a>";
    }).join("");
    app.innerHTML = '<p class="crumb"><a href="#home">الرئيسية</a> · الألعاب المصوّرة</p>' +
      banner("game-sort", "الألعاب المصوّرة", "أربع ألعاب من دروس الكتاب برسوم مطبخ المحاكاة نفسها.") +
      '<div class="games-hub">' + cards + "</div>";
  }

  function renderGame(id) {
    var g = byId(S.games, id);
    if (!g) { renderGames(); return; }
    if (g.kind === "quiz") renderQuizGame(g);
    else if (g.kind === "sort") renderSortGame(g);
    else renderMatchGame(g);
  }
  function gameShell(g, body) {
    return '<p class="crumb"><a href="#home">الرئيسية</a> · <a href="#games">الألعاب</a> · ' + esc(g.title) + "</p>" +
      '<div class="game-wrap card"><div class="game-hero">' + gameArt(g, "gh-art") +
      "<div><h2 class='section-title' style='margin:0'>" + esc(g.title) + "</h2><p class='muted' style='font-weight:700'>" + esc(g.intro) + "</p></div></div>" +
      body + '<div class="btn-row"><a class="btn ghost" href="#games">الألعاب الأخرى</a></div></div>';
  }
  function renderQuizGame(g) {
    var qs = shuffle(g.questions).map(function (q) { return { q: q.q, a: q.a, options: shuffle(q.options.map(function (t, i) { return { t: t, i: i }; })) }; });
    var i = 0, score = 0;
    function paint() {
      if (i >= qs.length) {
        app.innerHTML = gameShell(g, '<div class="score-board">النتيجة: <bdi dir="ltr">' + num(score) + " / " + num(qs.length) + "</bdi></div>" +
          '<button type="button" class="btn terra" id="again">إعادة اللعبة</button>');
        $("#again").addEventListener("click", function () { renderQuizGame(g); });
        return;
      }
      var q = qs[i];
      var btns = q.options.map(function (o) {
        return '<button type="button" class="choice" data-i="' + o.i + '">' + esc(o.t) + "</button>";
      }).join("");
      app.innerHTML = gameShell(g, '<div class="score-board">سؤال <bdi dir="ltr">' + num(i + 1) + " / " + num(qs.length) + "</bdi> · الدرجة <bdi dir='ltr'>" + num(score) + "</bdi></div>" +
        '<div class="quiz-q">' + kart("stage:" + (KA() ? KA().artFor(q.q, g.id === "g2" ? "steak" : "potSoup") : "potSoup"), "qz-art") + "<h3>" + esc(q.q) + "</h3></div>" + '<div class="quiz-opts">' + btns + '</div><div class="feedback" id="fb" hidden></div>');
      $$(".choice").forEach(function (b) {
        b.addEventListener("click", function () {
          if (b.closest(".game-wrap").getAttribute("data-lock") === "1") return;
          b.closest(".game-wrap").setAttribute("data-lock", "1");
          var pick = +b.getAttribute("data-i");
          $$(".choice").forEach(function (c) { if (+c.getAttribute("data-i") === q.a) c.classList.add("correct"); });
          var fb = $("#fb"); fb.hidden = false;
          if (pick === q.a) { score++; b.classList.add("correct"); fb.className = "feedback ok"; fb.textContent = "إجابة صحيحة."; sndOk(); }
          else { b.classList.add("wrong"); fb.className = "feedback bad"; fb.textContent = "ليست الصحيحة. راجعي الدرس ثم تابعي."; sndWarn(); }
          setTimeout(function () { i++; paint(); }, 850);
        });
      });
    }
    paint();
  }
  var BIN_ICON = { leaf: "spinach", root: "carrot", tuber: "potato", fruitv: "tomato", fruit: "apple" };
  var ITEM_ICON = { spinach: "spinach", parsley: "parsley", carrot: "carrot", beet: "beet", potato: "potato", tomato: "tomato", cucumber: "cucumber", apple: "apple", orange: "orange", strawberry: "strawberry" };
  function renderSortGame(g) {
    var items = shuffle(g.items);
    var bins = g.bins.map(function (b) {
      return '<div class="bin" data-bin="' + b.id + '"><h4>' + kart("icon:" + (BIN_ICON[b.id] || "vegBasket"), "bin-ic") + esc(b.name) + '</h4><div class="slot"></div></div>';
    }).join("");
    var pool = items.map(function (it) {
      return '<span class="chip" draggable="false" data-dragitem="' + it.id + '" data-bin="' + it.bin + '">' + kart("icon:" + (ITEM_ICON[it.id] || "vegBasket"), "chip-ic") + "<span>" + esc(it.name) + "</span></span>";
    }).join("");
    app.innerHTML = gameShell(g, '<div class="score-board" id="gs">صَنّفي المكوّنات بالسحب أو بالضغط ثم اختيار المجموعة</div>' +
      '<div class="pool" id="pool">' + pool + "</div>" +
      '<div class="drop-grid">' + bins + "</div>" +
      '<div class="feedback" id="fb" hidden></div>' +
      '<div class="btn-row"><button type="button" class="btn terra" id="check">تحقّقي من التصنيف</button></div>');
    var selected = null;
    function bindChips() {
      $$("[data-dragitem]").forEach(function (ch) {
        ch.addEventListener("click", function () {
          $$("[data-dragitem]").forEach(function (x) { x.style.outline = ""; });
          selected = ch;
          ch.style.outline = "2px solid #c45c3a";
        });
        ch.style.touchAction = "none";
        var sx, sy, ghost, moving;
        ch.addEventListener("pointerdown", function (e) {
          if (e.button) return;
          e.preventDefault();
          try { ch.setPointerCapture(e.pointerId); } catch (err) {}
          sx = e.clientX; sy = e.clientY; moving = false;
          ghost = document.createElement("div");
          ghost.className = "drag-ghost";
          ghost.innerHTML = ch.innerHTML;
          document.body.appendChild(ghost);
          ghost.style.left = e.clientX + "px"; ghost.style.top = e.clientY + "px";
        });
        ch.addEventListener("pointermove", function (e) {
          if (!ghost) return;
          if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 6) moving = true;
          ghost.style.left = e.clientX + "px"; ghost.style.top = e.clientY + "px";
        });
        ch.addEventListener("pointerup", function (e) {
          if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
          ghost = null;
          if (!moving) return;
          var el = document.elementFromPoint(e.clientX, e.clientY);
          var bin = el && el.closest(".bin");
          if (bin) bin.querySelector(".slot").appendChild(ch);
        });
      });
    }
    bindChips();
    $$(".bin").forEach(function (bin) {
      bin.addEventListener("click", function () {
        if (selected) {
          bin.querySelector(".slot").appendChild(selected);
          selected.style.outline = "";
          selected = null;
        }
      });
    });
    $("#check").addEventListener("click", function () {
      var ok = 0, total = g.items.length;
      $$(".bin").forEach(function (bin) {
        var bid = bin.getAttribute("data-bin");
        var bad = false;
        $$("[data-dragitem]", bin).forEach(function (ch) {
          if (ch.getAttribute("data-bin") === bid) ok++;
          else bad = true;
        });
        bin.classList.toggle("ok", !bad && $$("[data-dragitem]", bin).length);
        bin.classList.toggle("bad", bad);
      });
      var left = $$("#pool [data-dragitem]").length;
      var fb = $("#fb"); fb.hidden = false;
      if (left) { fb.className = "feedback bad"; fb.textContent = "ما زالت عناصر في القائمة. ضعيها في مجموعاتها."; sndWarn(); }
      else { fb.className = "feedback ok"; fb.textContent = "النتيجة: " + num(ok) + " / " + num(total); if (ok === total) sndOk(); else sndWarn(); }
      $("#gs").innerHTML = "النتيجة: <bdi dir='ltr'>" + num(ok) + " / " + num(total) + "</bdi>";
    });
  }
  function renderMatchGame(g) {
    var left = shuffle(g.pairs.map(function (p, i) { return { t: p.l, i: i }; }));
    var right = shuffle(g.pairs.map(function (p, i) { return { t: p.r, i: i }; }));
    var pick = null, score = 0, used = {};
    function paint() {
      var L = left.map(function (p) {
        return '<button type="button" class="choice m-choice" data-side="l" data-i="' + p.i + '"' + (used[p.i] ? " disabled" : "") + ">" + kart("icon:" + (KA() ? KA().artFor(p.t, "grains") : "grains"), "m-ic") + "<span>" + esc(p.t) + "</span></button>";
      }).join("");
      var R = right.map(function (p) {
        return '<button type="button" class="choice m-choice" data-side="r" data-i="' + p.i + '"' + (used[p.i] ? " disabled" : "") + ">" + "<span>" + esc(p.t) + "</span></button>";
      }).join("");
      app.innerHTML = gameShell(g, '<div class="score-board">المطابقات الصحيحة: <bdi dir="ltr">' + num(score) + " / " + num(g.pairs.length) + "</bdi></div>" +
        '<div class="drop-grid match-grid"><div><h4 class="mg-h">العبارة</h4>' + L + '</div><div><h4 class="mg-h">ما يناسبها</h4>' + R + "</div></div>" +
        '<div class="feedback" id="fb" hidden></div>');
      $$(".choice").forEach(function (b) {
        if (b.disabled) b.classList.add("correct");
        b.addEventListener("click", function () {
          var side = b.getAttribute("data-side");
          var ix = +b.getAttribute("data-i");
          if (!pick) {
            pick = { side: side, i: ix, el: b };
            b.style.outline = "2px solid #c45c3a";
            return;
          }
          if (pick.side === side) {
            pick.el.style.outline = "";
            pick = { side: side, i: ix, el: b };
            b.style.outline = "2px solid #c45c3a";
            return;
          }
          var fb = $("#fb"); fb.hidden = false;
          if (pick.i === ix) {
            used[ix] = true; score++;
            b.classList.add("correct"); pick.el.classList.add("correct");
            fb.className = "feedback ok"; fb.textContent = "مطابقة صحيحة.";
            sndOk();
            pick = null;
            if (score === g.pairs.length) fb.textContent = "أحسنتِ! أكملتِ جميع المطابقات.";
            else setTimeout(paint, 500);
          } else {
            b.classList.add("wrong"); pick.el.classList.add("wrong");
            fb.className = "feedback bad"; fb.textContent = "ليستا زوجاً صحيحاً، حاولي مرة أخرى.";
            sndWarn();
            setTimeout(function () { pick = null; paint(); }, 700);
          }
        });
      });
    }
    paint();
  }

  /* ---------- BOOK VIEWER ---------- */
  var bookZoom = false;
  function renderBook(page) {
    var n = parseInt(page, 10) || 1;
    if (n < 1) n = 1;
    if (n > S.bookPages) n = S.bookPages;
    var printed = n >= 13 ? (n - 2) : null;
    var opts = S.chapters.map(function (c) {
      return '<option value="' + c.pdf + '"' + (c.pdf === n ? " selected" : "") + ">ص " + num(c.printed) + " — " + esc(c.title) + "</option>";
    }).join("");
    var from = Math.max(1, n - 8), to = Math.min(S.bookPages, n + 8);
    var thumbs = "";
    for (var i = from; i <= to; i++) {
      thumbs += '<img src="' + pageSrc(i) + '" alt="صفحة ' + num(i) + '" data-p="' + i + '" class="' + (i === n ? "on" : "") + '">';
    }
    app.innerHTML = '<p class="crumb"><a href="#home">الرئيسية</a> · عارض الكتاب</p>' +
      banner("book", "عارض الكتاب — الاقتصاد المنزلي", "صفحات الكتاب الأصلية كاملة (" + num(S.bookPages) + " صفحة) مع القفز إلى الفصول.") +
      '<div class="viewer card">' +
        '<div class="pager">' +
          '<a class="btn ghost" href="#book/' + num(Math.max(1, n - 1)) + '">الصفحة السابقة</a>' +
          '<label>صفحة الملف <input id="pageIn" type="number" min="1" max="' + S.bookPages + '" value="' + num(n) + '" dir="ltr"></label>' +
          '<span class="muted" style="font-weight:800">' + (printed ? ("ترقيم الكتاب: ص " + num(printed)) : "غلاف / مطلع الكتاب") + " · <bdi dir='ltr'>" + num(n) + " / " + num(S.bookPages) + "</bdi></span>" +
          '<a class="btn ghost" href="#book/' + num(Math.min(S.bookPages, n + 1)) + '">الصفحة التالية</a>' +
          '<select id="chapJump">' + opts + "</select>" +
          '<button type="button" class="btn wood" id="zoomBtn">' + (bookZoom ? "عرض عادي" : "تكبير") + "</button>" +
        "</div>" +
        '<div class="zoom-wrap"><img class="page' + (bookZoom ? " zoomed" : "") + '" id="bookPage" src="' + pageSrc(n) + '" alt="صفحة الكتاب ' + num(n) + '"></div>' +
        '<div class="thumbs" id="thumbs">' + thumbs + "</div></div>";
    $("#pageIn").addEventListener("change", function () {
      var v = parseInt(this.value, 10) || 1;
      location.hash = "#book/" + v;
    });
    $("#chapJump").addEventListener("change", function () { location.hash = "#book/" + this.value; });
    $("#zoomBtn").addEventListener("click", function () { bookZoom = !bookZoom; renderBook(n); });
    $$("#thumbs img").forEach(function (im) {
      im.addEventListener("click", function () { location.hash = "#book/" + im.getAttribute("data-p"); });
    });
  }

  /* ---------- WORKSHEETS ---------- */
  var WS_ICON = { w1: "plate", w2: "cups", w3: "vegBasket", w4: "steak", w5: "milk", w6: "potSoup" };
  function renderWorksheets() {
    var cards = S.worksheets.map(function (w) {
      return '<a class="card ws-card" href="#worksheet/' + w.id + '">' + kart("scene:ws", "ws-art") + kart("badge:" + (WS_ICON[w.id] || "paper"), "ws-medal") + "<h3>" + esc(w.title) + "</h3>" +
        '<p class="muted" style="font-weight:700">' + esc(w.unit) + " · ص " + esc(w.pages) + "</p>" +
        "<p style='margin-top:8px;font-weight:700'>قابلة للحل على الشاشة وللطباعة: نسختان في صفحة A4 مع خط القص.</p></a>";
    }).join("");
    app.innerHTML = '<p class="crumb"><a href="#home">الرئيسية</a> · أوراق العمل</p>' +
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
        body = '<input type="text" class="ws-fill" style="width:100%;border:0;border-bottom:1.5px solid var(--wood);padding:4px;background:transparent;color:var(--ink);font-weight:700" placeholder="اكتبي الإجابة هنا">';
      }
      return '<div class="ws-q" data-type="' + q.type + '" data-a="' + esc(String(q.a)) + '" data-n="' + i + '"><b>' + num(i + 1) + ". " + esc(q.q) + "</b><div>" + body + '</div><div class="feedback" hidden></div></div>';
    }).join("");
  }
  function wsHeader(w) {
    return '<div class="ws-head"><img src="assets/img/logo.png" alt="شعار ثانوية سلوى"><div class="meta">' +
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
          else { b.classList.add("wrong"); fb.className = "feedback bad"; fb.textContent = "راجعي الدرس في الكتاب."; sndWarn(); }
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
          else { fb.className = "feedback"; fb.textContent = "قارني إجابتك بدرس الكتاب بعد الإنهاء."; }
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
    app.innerHTML = '<p class="crumb no-print"><a href="#home">الرئيسية</a> · <a href="#worksheets">أوراق العمل</a> · ' + esc(w.title) + "</p>" +
      '<div class="btn-row no-print"><button type="button" class="btn terra" id="printBtn">طباعة نسختين في صفحة A4</button>' +
      '<a class="btn ghost" href="#worksheets">كل الأوراق</a></div>' +
      '<div class="print-root card" id="wsRoot">' + copy +
      '<div class="cut-line">✂ &nbsp; خط القص &nbsp; ✂</div>' +
      '<section class="ws-copy" id="wsCopy2"></section></div>';
    /* second copy for print: clone without interactive state */
    var c2 = $("#wsCopy2");
    c2.innerHTML = wsHeader(w) + wsFields() + qhtml +
      '<p class="muted" style="margin-top:8px;font-weight:700">إعداد: أ. بروج م. شعيب · ثانوية سلوى — نظام المسارات</p>';
    bindWs($("#wsRoot"));
    $("#printBtn").addEventListener("click", function () { window.print(); });
  }


  /* ---------- ROUTER ---------- */
  function route() {
    cleanup();
    var p = parseHash();
    var v = p.view;
    if (v === "home") { setNav("home"); renderHome(); }
    else if (v === "lessons") { setNav("lessons"); renderLessons(p.a); }
    else if (v === "lesson") { setNav("lesson"); renderLesson(p.a); }
    else if (v === "sim") {
      setNav("sim"); renderKitchen(p.a, p.b || "1");
    }
    else if (v === "maps") { setNav("maps"); renderMaps(p.a); }
    else if (v === "games") { setNav("games"); renderGames(); }
    else if (v === "game") { setNav("game"); renderGame(p.a); }
    else if (v === "book") { setNav("book"); renderBook(p.a); }
    else if (v === "worksheets") { setNav("worksheets"); renderWorksheets(); }
    else if (v === "worksheet") { setNav("worksheet"); renderWorksheet(p.a); }
    else { setNav("home"); renderHome(); }
    window.scrollTo(0, 0);
    if (KA()) KA().hydrate(document);
  }
  window.addEventListener("hashchange", route);
  /* رسم لوحات المطبخ تلقائياً كلما تغيّر محتوى الصفحة (الألعاب تعيد الرسم داخلياً) */
  if (window.MutationObserver) {
    var hq = false;
    new MutationObserver(function () {
      if (hq) return; hq = true;
      (window.requestAnimationFrame || setTimeout)(function () { hq = false; if (KA()) KA().hydrate(app); });
    }).observe(app, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", route);
  else route();
})();
