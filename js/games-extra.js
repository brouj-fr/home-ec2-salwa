/* ألعاب الموقع السابق الأربع (تصنيف الخضروات والفواكه، اللحوم، الحبوب والبقول، الحساء والصلصات) — تُعرض ضمن صفحة الألعاب بجانب ألعاب نسخة جوجل.
   معرّفاتها x1…x4 كي لا تتعارض مع g1…g4. */
(function () {
  "use strict";
  var S = window.SITE;
  var root = null;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function num(n) { return String(n); }
  function shuffle(arr) { var a = arr.slice(), i, j, t; for (i = a.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function KA() { return window.KArt; }
  function kart(spec, cls, label) { return KA() ? KA().html(spec, cls, label) : ""; }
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
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function gameArt(g, cls) { return '<img class="' + (cls || "g-art") + ' gx-img" src="' + esc(g.img) + '" alt="' + esc(g.title) + '">'; }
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
        root.innerHTML = gameShell(g, '<div class="score-board">النتيجة: <bdi dir="ltr">' + num(score) + " / " + num(qs.length) + "</bdi></div>" +
          '<button type="button" class="btn terra" id="again">إعادة اللعبة</button>');
        $("#again", root).addEventListener("click", function () { renderQuizGame(g); });
        return;
      }
      var q = qs[i];
      var btns = q.options.map(function (o) {
        return '<button type="button" class="choice" data-i="' + o.i + '">' + esc(o.t) + "</button>";
      }).join("");
      root.innerHTML = gameShell(g, '<div class="score-board">سؤال <bdi dir="ltr">' + num(i + 1) + " / " + num(qs.length) + "</bdi> · الدرجة <bdi dir='ltr'>" + num(score) + "</bdi></div>" +
        '<div class="quiz-q">' + kart("stage:" + (KA() ? KA().artFor(q.q, g.id === "g2" ? "steak" : "potSoup") : "potSoup"), "qz-art") + "<h3>" + esc(q.q) + "</h3></div>" + '<div class="quiz-opts">' + btns + '</div><div class="feedback" id="fb" hidden></div>');
      $$(".choice", root).forEach(function (b) {
        b.addEventListener("click", function () {
          if (b.closest(".game-wrap").getAttribute("data-lock") === "1") return;
          b.closest(".game-wrap").setAttribute("data-lock", "1");
          var pick = +b.getAttribute("data-i");
          $$(".choice", root).forEach(function (c) { if (+c.getAttribute("data-i") === q.a) c.classList.add("correct"); });
          var fb = $("#fb", root); fb.hidden = false;
          if (pick === q.a) { score++; b.classList.add("correct"); fb.className = "feedback ok"; fb.textContent = "إجابة صحيحة."; sndOk(); }
          else { b.classList.add("wrong"); fb.className = "feedback bad"; fb.textContent = "ليست الصحيحة. راجع الدرس ثم تابع."; sndWarn(); }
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
    root.innerHTML = gameShell(g, '<div class="score-board" id="gs">صَنِّف المكوّنات بالسحب أو بالضغط ثم اختيار المجموعة</div>' +
      '<div class="pool" id="pool">' + pool + "</div>" +
      '<div class="drop-grid">' + bins + "</div>" +
      '<div class="feedback" id="fb" hidden></div>' +
      '<div class="btn-row"><button type="button" class="btn terra" id="check">تحقّق من التصنيف</button><button type="button" class="btn ghost" id="againSort">إعادة اللعبة</button></div>');
    var selected = null;
    function bindChips() {
      $$("[data-dragitem]", root).forEach(function (ch) {
        ch.addEventListener("click", function (e) {
          e.stopPropagation();
          var home = ch.closest(".bin");
          if (selected && selected !== ch && home) {
            home.querySelector(".slot").appendChild(selected);
            selected.style.outline = "";
            selected = null;
            return;
          }
          $$("[data-dragitem]", root).forEach(function (x) { x.style.outline = ""; });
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
    $$(".bin", root).forEach(function (bin) {
      bin.addEventListener("click", function () {
        if (selected) {
          bin.querySelector(".slot").appendChild(selected);
          selected.style.outline = "";
          selected = null;
        }
      });
    });
    $("#againSort", root).addEventListener("click", function () { renderSortGame(g); });
    $("#check", root).addEventListener("click", function () {
      var ok = 0, total = g.items.length;
      $$(".bin", root).forEach(function (bin) {
        var bid = bin.getAttribute("data-bin");
        var bad = false;
        $$("[data-dragitem]", bin).forEach(function (ch) {
          if (ch.getAttribute("data-bin") === bid) ok++;
          else bad = true;
        });
        bin.classList.toggle("ok", !bad && $$("[data-dragitem]", bin).length);
        bin.classList.toggle("bad", bad);
      });
      var left = $$("#pool [data-dragitem]", root).length;
      var fb = $("#fb", root); fb.hidden = false;
      if (left) { fb.className = "feedback bad"; fb.textContent = "ما زالت عناصر في القائمة. ضعها في مجموعاتها."; sndWarn(); }
      else { fb.className = "feedback ok"; fb.textContent = "النتيجة: " + num(ok) + " / " + num(total); if (ok === total) sndOk(); else sndWarn(); }
      $("#gs", root).innerHTML = "النتيجة: <bdi dir='ltr'>" + num(ok) + " / " + num(total) + "</bdi>";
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
      root.innerHTML = gameShell(g, '<div class="score-board">المطابقات الصحيحة: <bdi dir="ltr">' + num(score) + " / " + num(g.pairs.length) + "</bdi></div>" +
        '<div class="drop-grid match-grid"><div><h4 class="mg-h">العبارة</h4>' + L + '</div><div><h4 class="mg-h">ما يناسبها</h4>' + R + "</div></div>" +
        '<div class="feedback" id="fb" hidden></div>');
      $$(".choice", root).forEach(function (b) {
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
          var fb = $("#fb", root); fb.hidden = false;
          if (pick.i === ix) {
            used[ix] = true; score++;
            b.classList.add("correct"); pick.el.classList.add("correct");
            fb.className = "feedback ok"; fb.textContent = "مطابقة صحيحة.";
            sndOk();
            pick = null;
            if (score === g.pairs.length) fb.textContent = "أحسنت! أكملت جميع المطابقات.";
            else setTimeout(paint, 500);
          } else {
            b.classList.add("wrong"); pick.el.classList.add("wrong");
            fb.className = "feedback bad"; fb.textContent = "ليستا زوجاً صحيحاً، حاول مرة أخرى.";
            sndWarn();
            setTimeout(function () { pick = null; paint(); }, 700);
          }
        });
      });
    }
    paint();
  }

  /* واجهة التكامل مع صفحة الألعاب */
  window.HecGames = {
    list: function () { return (S.games || []).map(function (g, i) { return { id: "x" + (i + 1), title: g.title, intro: g.intro, img: g.img }; }); },
    play: function (el, xid) {
      root = el; var g = (S.games || [])[parseInt(String(xid).slice(1), 10) - 1];
      if (!g) return false;
      if (g.kind === "quiz") renderQuizGame(g); else if (g.kind === "sort") renderSortGame(g); else renderMatchGame(g);
      if (KA()) KA().hydrate(el);
      return true;
    }
  };
})();
