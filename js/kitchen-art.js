/* رسوم المطبخ المشتركة للموقع — بنفس أسلوب محاكاة المطبخ (Canvas 2D، دون أي ملفات خارجية) */
(function () {
  "use strict";
  var KA = window.KitchenArt;
  if (!KA) return;
  var A = KA.ART, WH = KA.WHOLE, H = KA.h, TAU = H.TAU, ell = H.ell, rrect = H.rrect, radial = H.radial, gloss = H.gloss, seeded = H.seeded, clamp = H.clamp;

  function spr(g, type, x, y, s, rot, v) { if (!A[type]) return; g.save(); g.translate(x, y); if (rot) g.rotate(rot); A[type](g, s, v); g.restore(); }
  function whole(g, name, x, y, L, rot) { var w = WH[name]; if (!w) return; g.save(); g.translate(x, y); if (rot) g.rotate(rot); w.draw(g, L); g.restore(); }
  function shadow(g, x, y, rx, ry, a) { g.fillStyle = "rgba(60,30,10," + (a || 0.22) + ")"; ell(g, x, y, rx, ry); g.fill(); }
  function leaf(g, x, y, len, wid, rot, col) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; H.leafPath(g, len, wid); g.fill(); g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = Math.max(0.6, wid * 0.08); g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.85, 0); g.stroke(); g.restore(); }

  /* ---------- عناصر إضافية مرسومة ---------- */
  var P = {};
  P.apple = function (g, s) {
    var r = s * 0.42; shadow(g, s * 0.04, r * 0.95, r * 0.9, r * 0.2);
    g.fillStyle = radial(g, 0, 0, r * 1.1, "#F2675A", "#A81E22", -r * 0.35, -r * 0.35);
    g.beginPath(); g.moveTo(0, -r * 0.7); g.bezierCurveTo(r * 0.7, -r * 1.15, r * 1.25, -r * 0.2, r * 0.85, r * 0.55); g.bezierCurveTo(r * 0.55, r * 1.05, r * 0.15, r * 0.95, 0, r * 0.85);
    g.bezierCurveTo(-r * 0.15, r * 0.95, -r * 0.55, r * 1.05, -r * 0.85, r * 0.55); g.bezierCurveTo(-r * 1.25, -r * 0.2, -r * 0.7, -r * 1.15, 0, -r * 0.7); g.fill();
    gloss(g, -r * 0.42, -r * 0.3, r * 0.18, r * 0.3, 0.55);
    g.strokeStyle = "#6B4423"; g.lineWidth = s * 0.05; g.lineCap = "round"; g.beginPath(); g.moveTo(0, -r * 0.65); g.quadraticCurveTo(r * 0.05, -r * 1.0, r * 0.18, -r * 1.12); g.stroke();
    leaf(g, r * 0.12, -r * 0.95, r * 0.6, r * 0.3, -0.5, "#4E9A3A");
  };
  P.orange = function (g, s) {
    var r = s * 0.4; shadow(g, s * 0.04, r * 0.98, r * 0.9, r * 0.2);
    g.fillStyle = radial(g, 0, 0, r * 1.1, "#FFC060", "#E06A12", -r * 0.3, -r * 0.35); ell(g, 0, 0, r, r * 0.96); g.fill();
    g.fillStyle = "rgba(170,70,10,.18)"; var rr = seeded(5); for (var i = 0; i < 30; i++) { var a = rr() * TAU, d = Math.sqrt(rr()) * r * 0.9; ell(g, Math.cos(a) * d, Math.sin(a) * d, s * 0.012, s * 0.012); g.fill(); }
    gloss(g, -r * 0.35, -r * 0.38, r * 0.25, r * 0.16, 0.6);
    g.fillStyle = "#5C7A2A"; ell(g, 0, -r * 0.9, r * 0.1, r * 0.07); g.fill();
    leaf(g, r * 0.04, -r * 0.92, r * 0.62, r * 0.28, -0.35, "#3F8A3A");
  };
  P.strawberry = function (g, s) {
    var r = s * 0.4; shadow(g, s * 0.03, r * 0.95, r * 0.7, r * 0.16);
    g.fillStyle = radial(g, 0, 0, r * 1.2, "#FF5A5A", "#B3121E", -r * 0.3, -r * 0.4);
    g.beginPath(); g.moveTo(0, r * 0.95); g.bezierCurveTo(-r * 0.6, r * 0.6, -r * 1.0, -r * 0.1, -r * 0.75, -r * 0.55); g.quadraticCurveTo(0, -r * 0.85, r * 0.75, -r * 0.55); g.bezierCurveTo(r * 1.0, -r * 0.1, r * 0.6, r * 0.6, 0, r * 0.95); g.fill();
    g.fillStyle = "#FFE48A"; var rr = seeded(9); for (var i = 0; i < 22; i++) { var x = (rr() - 0.5) * r * 1.35, y = (rr() - 0.4) * r * 1.2; if (Math.abs(x) > r * (0.85 - (y + r) * 0.25)) continue; ell(g, x, y, s * 0.014, s * 0.022); g.fill(); }
    gloss(g, -r * 0.35, -r * 0.2, r * 0.14, r * 0.25, 0.5);
    for (i = 0; i < 5; i++) leaf(g, 0, -r * 0.62, r * 0.5, r * 0.2, -Math.PI / 2 + (i - 2) * 0.62, "#3E8A33");
  };
  P.lemon = function (g, s) {
    var r = s * 0.42; shadow(g, s * 0.03, r * 0.7, r * 0.95, r * 0.18);
    g.fillStyle = radial(g, 0, 0, r * 1.1, "#FFF07A", "#E0B416", -r * 0.3, -r * 0.3);
    g.beginPath(); g.moveTo(-r * 1.05, 0); g.bezierCurveTo(-r * 0.8, -r * 0.8, r * 0.8, -r * 0.8, r * 1.05, 0); g.bezierCurveTo(r * 0.8, r * 0.75, -r * 0.8, r * 0.75, -r * 1.05, 0); g.fill();
    gloss(g, -r * 0.3, -r * 0.3, r * 0.3, r * 0.12, 0.6);
  };
  P.beet = function (g, s) {
    var r = s * 0.34; shadow(g, 0, r * 1.05, r * 0.9, r * 0.18);
    for (var i = 0; i < 3; i++) { g.strokeStyle = "#9C2448"; g.lineWidth = s * 0.03; g.beginPath(); g.moveTo(0, -r * 0.8); g.quadraticCurveTo((i - 1) * r * 0.3, -r * 1.3, (i - 1) * r * 0.7, -r * 1.65); g.stroke(); leaf(g, (i - 1) * r * 0.6, -r * 1.5, r * 0.85, r * 0.42, -Math.PI / 2 + (i - 1) * 0.6, "#3F8A3A"); }
    g.fillStyle = radial(g, 0, 0, r * 1.1, "#C2386A", "#5E0D2E", -r * 0.35, -r * 0.3);
    g.beginPath(); g.moveTo(0, -r * 0.85); g.bezierCurveTo(r * 1.15, -r * 0.85, r * 1.0, r * 0.75, 0, r * 0.95); g.bezierCurveTo(-r * 1.0, r * 0.75, -r * 1.15, -r * 0.85, 0, -r * 0.85); g.fill();
    g.strokeStyle = "#7A1A3E"; g.lineWidth = s * 0.025; g.beginPath(); g.moveTo(0, r * 0.9); g.quadraticCurveTo(r * 0.1, r * 1.3, -r * 0.05, r * 1.55); g.stroke();
    gloss(g, -r * 0.35, -r * 0.25, r * 0.15, r * 0.25, 0.4);
  };
  P.cucumber = function (g, s) {
    var L = s * 0.9, w = s * 0.2; shadow(g, s * 0.03, w * 0.95, L * 0.48, w * 0.3);
    g.save(); g.rotate(-0.25);
    var gr = g.createLinearGradient(0, -w, 0, w); gr.addColorStop(0, "#7FB84A"); gr.addColorStop(0.5, "#3E7A2A"); gr.addColorStop(1, "#24521C");
    g.fillStyle = gr; rrect(g, -L / 2, -w / 2, L, w, w / 2); g.fill();
    g.fillStyle = "rgba(220,240,180,.55)"; var rr = seeded(3); for (var i = 0; i < 16; i++) { ell(g, -L * 0.42 + rr() * L * 0.84, (rr() - 0.5) * w * 0.7, s * 0.012, s * 0.012); g.fill(); }
    g.fillStyle = "#C9DD8A"; ell(g, L / 2 - w * 0.08, 0, w * 0.12, w * 0.42); g.fill();
    gloss(g, -L * 0.1, -w * 0.22, L * 0.3, w * 0.08, 0.5);
    g.restore();
  };
  P.parsley = function (g, s) {
    var rr = seeded(12);
    g.strokeStyle = "#5E9A3A"; g.lineWidth = s * 0.025; g.lineCap = "round";
    for (var i = 0; i < 7; i++) { var a = -Math.PI / 2 + (i - 3) * 0.22, ex = Math.cos(a) * s * 0.38, ey = Math.sin(a) * s * 0.36; g.beginPath(); g.moveTo(0, s * 0.4); g.quadraticCurveTo(ex * 0.3, s * 0.05, ex, ey); g.stroke(); }
    for (i = 0; i < 26; i++) { var b = -Math.PI / 2 + (rr() - 0.5) * 1.8, d = s * (0.22 + rr() * 0.2), x = Math.cos(b) * d, y = Math.sin(b) * d; g.fillStyle = rr() < 0.5 ? "#3E9A3E" : "#2F7A30"; ell(g, x, y, s * 0.07, s * 0.06); g.fill(); }
    g.fillStyle = "rgba(160,220,120,.5)"; for (i = 0; i < 10; i++) { ell(g, (rr() - 0.5) * s * 0.5, -s * 0.2 - rr() * s * 0.2, s * 0.03, s * 0.02); g.fill(); }
    g.fillStyle = "#C9473A"; rrect(g, -s * 0.06, s * 0.2, s * 0.12, s * 0.06, 2); g.fill();
  };
  P.egg = function (g, s, brown) {
    var r = s * 0.32; shadow(g, s * 0.03, r * 1.2, r * 0.9, r * 0.2);
    g.fillStyle = radial(g, 0, 0, r * 1.4, brown ? "#F4D2A8" : "#FFFDF6", brown ? "#C48A52" : "#DCCDB4", -r * 0.3, -r * 0.4);
    g.beginPath(); g.moveTo(0, -r * 1.3); g.bezierCurveTo(r * 0.95, -r * 1.25, r * 1.05, r * 1.15, 0, r * 1.15); g.bezierCurveTo(-r * 1.05, r * 1.15, -r * 0.95, -r * 1.25, 0, -r * 1.3); g.fill();
    gloss(g, -r * 0.35, -r * 0.5, r * 0.18, r * 0.3, 0.7);
  };
  P.eggs = function (g, s) { P.egg(g, s * 0.62); g.save(); g.translate(-s * 0.26, s * 0.06); P.egg(g, s * 0.56, true); g.restore(); g.save(); g.translate(s * 0.26, s * 0.08); P.egg(g, s * 0.54); g.restore(); };
  P.friedEgg = function (g, s) {
    shadow(g, s * 0.03, s * 0.08, s * 0.44, s * 0.2);
    g.fillStyle = "#FFFDF8"; g.beginPath(); var rr = seeded(4); for (var i = 0; i <= 14; i++) { var a = i / 14 * TAU, d = s * (0.38 + rr() * 0.08); g.lineTo(Math.cos(a) * d, Math.sin(a) * d * 0.7); } g.closePath(); g.fill();
    g.fillStyle = radial(g, 0, 0, s * 0.16, "#FFD45A", "#F09A12", -s * 0.04, -s * 0.05); ell(g, s * 0.03, -s * 0.02, s * 0.15, s * 0.13); g.fill();
    gloss(g, -s * 0.02, -s * 0.07, s * 0.05, s * 0.03, 0.8);
  };
  P.cheese = function (g, s) {
    shadow(g, s * 0.03, s * 0.25, s * 0.42, s * 0.12);
    g.fillStyle = "#E9B53A"; g.beginPath(); g.moveTo(-s * 0.42, s * 0.22); g.lineTo(s * 0.42, s * 0.22); g.lineTo(s * 0.42, -s * 0.02); g.lineTo(-s * 0.42, s * 0.0); g.closePath(); g.fill();
    g.fillStyle = "#FBD86A"; g.beginPath(); g.moveTo(-s * 0.42, s * 0.0); g.lineTo(s * 0.42, -s * 0.02); g.lineTo(s * 0.1, -s * 0.3); g.closePath(); g.fill();
    g.fillStyle = "#D99A22"; [[-0.2, 0.1, 0.05], [0.1, 0.14, 0.04], [0.28, 0.08, 0.03], [0.05, -0.1, 0.035]].forEach(function (h) { ell(g, h[0] * s, h[1] * s, h[2] * s, h[2] * s * 0.8); g.fill(); });
  };
  P.milkGlass = function (g, s) {
    var w = s * 0.34, h = s * 0.6; shadow(g, s * 0.03, h * 0.52, w * 0.7, s * 0.06);
    g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w * 0.42, h / 2); g.lineTo(-w * 0.42, h / 2); g.closePath();
    g.fillStyle = "rgba(225,240,245,.6)"; g.fill();
    g.save(); g.clip(); g.fillStyle = "#FFFFFF"; g.fillRect(-w, -h * 0.32, w * 2, h); g.fillStyle = "rgba(230,225,215,.6)"; g.fillRect(-w, -h * 0.34, w * 2, h * 0.04); g.restore();
    g.strokeStyle = "rgba(120,150,160,.8)"; g.lineWidth = s * 0.02; g.stroke(); gloss(g, -w * 0.25, 0, w * 0.06, h * 0.3, 0.6);
  };
  P.milk = function (g, s) { KA.drawJug(g, s, "#FFFFFF", true, 0); };
  P.oil = function (g, s) { KA.drawBottle(g, s, "rgba(214,170,40,.92)", 0); };
  P.spiceT = function (g, s) { KA.drawSpiceJar(g, s, "#E3A51C", 0); };
  P.spiceC = function (g, s) { KA.drawSpiceJar(g, s, "#9C6A35", 0); };
  P.spiceP = function (g, s) { KA.drawSpiceJar(g, s, "#C8452C", 0); };
  P.spices = function (g, s) { g.save(); g.translate(-s * 0.3, s * 0.05); P.spiceT(g, s * 0.5); g.restore(); g.save(); g.translate(s * 0.3, s * 0.05); P.spiceP(g, s * 0.5); g.restore(); g.save(); g.translate(0, -s * 0.02); P.spiceC(g, s * 0.58); g.restore(); };
  P.ghee = function (g, s) { KA.drawGheeJar(g, s); };
  P.steak = function (g, s) {
    shadow(g, s * 0.04, s * 0.18, s * 0.42, s * 0.12);
    g.fillStyle = "#F2E4D4"; g.beginPath(); g.moveTo(-s * 0.45, 0); g.bezierCurveTo(-s * 0.42, -s * 0.34, s * 0.3, -s * 0.36, s * 0.45, -s * 0.06); g.bezierCurveTo(s * 0.5, s * 0.24, -s * 0.1, s * 0.3, -s * 0.45, 0); g.fill();
    g.fillStyle = radial(g, 0, 0, s * 0.5, "#D9454A", "#8E1C22", -s * 0.1, -s * 0.12);
    g.beginPath(); g.moveTo(-s * 0.4, 0); g.bezierCurveTo(-s * 0.37, -s * 0.29, s * 0.26, -s * 0.31, s * 0.39, -s * 0.06); g.bezierCurveTo(s * 0.43, s * 0.2, -s * 0.1, s * 0.25, -s * 0.4, 0); g.fill();
    g.strokeStyle = "rgba(255,230,220,.6)"; g.lineWidth = s * 0.018; g.lineCap = "round";
    for (var i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-s * 0.3 + i * s * 0.12, -s * 0.15 + (i % 2) * s * 0.06); g.quadraticCurveTo(-s * 0.24 + i * s * 0.12, -s * 0.05, -s * 0.28 + i * s * 0.13, s * 0.08); g.stroke(); }
    gloss(g, -s * 0.1, -s * 0.15, s * 0.16, s * 0.05, 0.4);
  };
  P.kofta = function (g, s) {
    for (var i = 0; i < 4; i++) { var x = (i % 2 - 0.5) * s * 0.36, y = (Math.floor(i / 2) - 0.5) * s * 0.26, r = s * 0.17; shadow(g, x + s * 0.02, y + r * 0.8, r, r * 0.35, 0.2); g.fillStyle = radial(g, x, y, r, "#A8643A", "#5A2E14", -r * 0.3, -r * 0.4); ell(g, x, y, r, r * 0.92); g.fill(); g.fillStyle = "rgba(60,120,40,.7)"; ell(g, x + r * 0.2, y - r * 0.1, r * 0.1, r * 0.08); g.fill(); gloss(g, x - r * 0.35, y - r * 0.4, r * 0.25, r * 0.12, 0.45); }
  };
  P.wheat = function (g, s) {
    g.strokeStyle = "#C99A3E"; g.lineWidth = s * 0.025; g.lineCap = "round";
    for (var k = -1; k <= 1; k++) {
      g.save(); g.rotate(k * 0.25);
      g.beginPath(); g.moveTo(0, s * 0.45); g.lineTo(0, -s * 0.2); g.stroke();
      for (var i = 0; i < 6; i++) { var y = -s * 0.18 - i * s * 0.05; [-1, 1].forEach(function (d) { g.save(); g.translate(d * s * 0.03, y); g.rotate(d * 0.5); g.fillStyle = radial(g, 0, 0, s * 0.05, "#F5D27A", "#C48A2A"); ell(g, 0, 0, s * 0.028, s * 0.055); g.fill(); g.restore(); }); }
      g.fillStyle = "#E8BE5A"; ell(g, 0, -s * 0.5, s * 0.025, s * 0.05); g.fill();
      g.restore();
    }
  };
  P.flask = function (g, s) {
    var w = s * 0.5, h = s * 0.7; shadow(g, 0, h * 0.5, w * 0.6, s * 0.05);
    g.beginPath(); g.moveTo(-w * 0.15, -h / 2); g.lineTo(w * 0.15, -h / 2); g.lineTo(w * 0.15, -h * 0.15); g.lineTo(w / 2, h * 0.42); g.quadraticCurveTo(w / 2, h / 2, w * 0.4, h / 2); g.lineTo(-w * 0.4, h / 2); g.quadraticCurveTo(-w / 2, h / 2, -w / 2, h * 0.42); g.lineTo(-w * 0.15, -h * 0.15); g.closePath();
    g.fillStyle = "rgba(225,240,245,.6)"; g.fill(); g.save(); g.clip(); g.fillStyle = "rgba(90,170,90,.85)"; g.fillRect(-w, h * 0.12, w * 2, h); g.restore();
    g.strokeStyle = "rgba(110,140,150,.9)"; g.lineWidth = s * 0.02; g.stroke();
    g.fillStyle = "rgba(255,255,255,.7)"; [[-0.1, 0.3, 0.03], [0.08, 0.22, 0.02], [0.02, 0.38, 0.025]].forEach(function (b) { ell(g, b[0] * s, b[1] * h * 1.1, b[2] * s, b[2] * s); g.fill(); });
    gloss(g, -w * 0.22, h * 0.15, w * 0.05, h * 0.18, 0.6);
  };
  P.cups = function (g, s) {
    [[-0.3, 0.06, 0.42], [0.06, 0.1, 0.34], [0.36, 0.14, 0.26]].forEach(function (c) {
      var x = c[0] * s, y = c[1] * s, w = c[2] * s, h = w * 0.7;
      shadow(g, x + s * 0.02, y + h * 0.55, w * 0.55, s * 0.04);
      var gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); gr.addColorStop(0, "#9AA4AB"); gr.addColorStop(0.4, "#F2F5F7"); gr.addColorStop(1, "#7E8990");
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - w / 2, y - h / 2); g.lineTo(x + w / 2, y - h / 2); g.lineTo(x + w * 0.38, y + h / 2); g.lineTo(x - w * 0.38, y + h / 2); g.closePath(); g.fill();
      g.fillStyle = "#5E676D"; ell(g, x, y - h / 2, w / 2, w * 0.1); g.fill(); g.fillStyle = "#F6EBD6"; ell(g, x, y - h / 2 + 1, w * 0.44, w * 0.075); g.fill();
      g.strokeStyle = "#8C969D"; g.lineWidth = s * 0.035; g.lineCap = "round"; g.beginPath(); g.moveTo(x + w * 0.45, y - h * 0.35); g.lineTo(x + w * 0.8, y - h * 0.5); g.stroke();
    });
  };
  P.book = function (g, s) {
    var w = s * 0.9, h = s * 0.56; shadow(g, s * 0.03, h * 0.45, w * 0.5, s * 0.06);
    g.fillStyle = "#4A7C59"; rrect(g, -w / 2 - s * 0.02, -h / 2 + s * 0.03, w + s * 0.04, h, s * 0.04); g.fill();
    ["#FFFDF8", "#FBF4E8"].forEach(function (c, i) { var sg = i ? 1 : -1; g.fillStyle = c; g.beginPath(); g.moveTo(0, -h / 2 + s * 0.04); g.quadraticCurveTo(sg * w * 0.25, -h / 2 - s * 0.03, sg * w * 0.48, -h / 2); g.lineTo(sg * w * 0.48, h / 2 - s * 0.02); g.quadraticCurveTo(sg * w * 0.25, h / 2 - s * 0.06, 0, h / 2); g.closePath(); g.fill(); });
    g.strokeStyle = "rgba(140,110,80,.35)"; g.lineWidth = s * 0.012;
    for (var i = 0; i < 6; i++) [-1, 1].forEach(function (sg) { var y = -h * 0.28 + i * h * 0.11; g.beginPath(); g.moveTo(sg * w * 0.08, y); g.lineTo(sg * w * 0.4, y - s * 0.01); g.stroke(); });
    g.fillStyle = "#D97736"; ell(g, -w * 0.25, -h * 0.05, s * 0.06, s * 0.05); g.fill();
    g.strokeStyle = "rgba(90,60,40,.35)"; g.beginPath(); g.moveTo(0, -h / 2 + s * 0.04); g.lineTo(0, h / 2); g.stroke();
    g.fillStyle = "#C45C3A"; g.fillRect(w * 0.26, -h / 2 - s * 0.02, s * 0.05, h * 0.5);
  };
  P.paper = function (g, s) {
    var w = s * 0.62, h = s * 0.8; shadow(g, s * 0.04, h * 0.46, w * 0.55, s * 0.05);
    g.save(); g.rotate(-0.06); g.fillStyle = "#FFFDF8"; rrect(g, -w / 2, -h / 2, w, h, s * 0.03); g.fill(); g.strokeStyle = "#E8D7C1"; g.lineWidth = s * 0.012; g.stroke();
    g.fillStyle = "#4A7C59"; rrect(g, -w / 2, -h / 2, w, h * 0.12, s * 0.03); g.fill();
    g.strokeStyle = "rgba(140,110,80,.35)"; for (var i = 0; i < 6; i++) { var y = -h * 0.24 + i * h * 0.11; g.beginPath(); g.moveTo(-w * 0.36, y); g.lineTo(w * 0.36, y); g.stroke(); g.strokeStyle = i % 2 ? "rgba(140,110,80,.35)" : "rgba(217,119,54,.45)"; }
    g.fillStyle = "#4A7C59"; [0, 2].forEach(function (k) { rrect(g, -w * 0.38, -h * 0.28 + k * h * 0.22, w * 0.07, w * 0.07, 2); g.fill(); });
    g.restore();
    g.save(); g.translate(w * 0.3, h * 0.12); g.rotate(-0.8);
    g.fillStyle = "#F2B33D"; g.fillRect(-s * 0.04, -s * 0.3, s * 0.08, s * 0.48); g.fillStyle = "#E9C79A"; g.beginPath(); g.moveTo(-s * 0.04, s * 0.18); g.lineTo(s * 0.04, s * 0.18); g.lineTo(0, s * 0.28); g.closePath(); g.fill();
    g.fillStyle = "#2C221E"; g.beginPath(); g.moveTo(-s * 0.013, s * 0.25); g.lineTo(s * 0.013, s * 0.25); g.lineTo(0, s * 0.28); g.fill(); g.fillStyle = "#D9534F"; g.fillRect(-s * 0.04, -s * 0.36, s * 0.08, s * 0.07);
    g.restore();
  };
  /* أوعية */
  P.bowl = function (g, s, fill) {
    var rx = s * 0.44, ry = s * 0.13, bh = s * 0.26; fill = fill || "lentilRed";
    shadow(g, s * 0.03, bh + ry * 0.2, rx * 0.95, ry * 0.7);
    var bg = g.createLinearGradient(-rx, 0, rx, 0); bg.addColorStop(0, "#E9DDCB"); bg.addColorStop(0.35, "#FFFDF8"); bg.addColorStop(1, "#D8CAB4");
    g.fillStyle = bg; g.beginPath(); g.moveTo(-rx, 0); g.bezierCurveTo(-rx, bh * 1.1, rx, bh * 1.1, rx, 0); g.closePath(); g.fill();
    g.fillStyle = "#4A7C59"; g.beginPath(); g.moveTo(-rx * 0.96, bh * 0.25); g.bezierCurveTo(-rx * 0.9, bh * 0.4, rx * 0.9, bh * 0.4, rx * 0.96, bh * 0.25); g.lineTo(rx * 0.93, bh * 0.36); g.bezierCurveTo(rx * 0.85, bh * 0.52, -rx * 0.85, bh * 0.52, -rx * 0.93, bh * 0.36); g.closePath(); g.fill();
    g.fillStyle = "#F4ECE0"; ell(g, 0, 0, rx, ry); g.fill(); g.strokeStyle = "rgba(150,120,90,.4)"; g.lineWidth = s * 0.012; g.stroke();
    var col = { lentilRed: ["#F08A48", "#C2541E"], lentilBrown: ["#B8864A", "#7A5022"], riceGrain: ["#FFF9EC", "#E8DCC0"], pea: ["#8CC65A", "#3F8A2A"], soup: ["#F2A85A", "#C66A22"], milkSoup: ["#FBF0D8", "#E8D2A6"], rice: ["#FFF9EC", "#E8DCC0"], maadas: ["#E8C172", "#B98A3A"], sauce: ["#FFFBF0", "#EFE2C6"], tomato: ["#E2502E", "#A82A14"] }[fill] || ["#F2A85A", "#C66A22"];
    g.save(); ell(g, 0, ry * 0.1, rx * 0.9, ry * 0.8); g.clip();
    g.fillStyle = radial(g, 0, 0, rx, col[0], col[1], -rx * 0.2, -ry * 0.3); g.fillRect(-rx, -ry, rx * 2, ry * 2);
    var rr = seeded(fill.length * 7 + 3), sp = { lentilRed: "lentilRed", lentilBrown: "lentilBrown", riceGrain: "riceGrain", rice: "riceGrain", pea: "pea", maadas: "lentilBrown" }[fill];
    if (sp) for (var i = 0; i < 40; i++) spr(g, sp, (rr() - 0.5) * rx * 1.7, (rr() - 0.5) * ry * 1.4, s * (sp === "riceGrain" ? 0.07 : 0.055), rr() * TAU);
    if (fill === "maadas") for (i = 0; i < 26; i++) spr(g, "riceGrain", (rr() - 0.5) * rx * 1.7, (rr() - 0.5) * ry * 1.4, s * 0.07, rr() * TAU);
    if (fill === "soup") { for (i = 0; i < 8; i++) spr(g, i % 2 ? "carrotRound" : "potatoCube", (rr() - 0.5) * rx * 1.3, (rr() - 0.5) * ry * 1.1, s * 0.09, rr() * TAU); spr(g, "parsleyBit", rx * 0.1, -ry * 0.1, s * 0.12, 0.4); }
    if (fill === "milkSoup") { for (i = 0; i < 8; i++) spr(g, ["broccoliFloret", "carrotDice", "pea"][i % 3], (rr() - 0.5) * rx * 1.3, (rr() - 0.5) * ry * 1.1, s * 0.08, rr() * TAU); }
    if (fill === "sauce") { g.strokeStyle = "rgba(220,200,160,.7)"; g.lineWidth = s * 0.012; g.beginPath(); for (i = 0; i < 30; i++) { var a = i / 30 * TAU * 2, d = rx * (0.7 - i / 60); g.lineTo(Math.cos(a) * d, Math.sin(a) * d * 0.3); } g.stroke(); }
    if (fill === "tomato") { for (i = 0; i < 4; i++) spr(g, "parsleyBit", (rr() - 0.5) * rx, (rr() - 0.5) * ry, s * 0.1, rr() * TAU); }
    gloss(g, -rx * 0.3, -ry * 0.25, rx * 0.3, ry * 0.18, 0.35);
    g.restore();
  };
  P.potSoup = function (g, s, fill, steam) {
    var rx = s * 0.4, ry = s * 0.12, bh = s * 0.34;
    shadow(g, s * 0.04, bh + ry * 0.4, rx * 1.1, ry * 0.8, 0.26);
    [-1, 1].forEach(function (d) { var hg = g.createLinearGradient(0, -s * 0.06, 0, s * 0.03); hg.addColorStop(0, "#E8995A"); hg.addColorStop(1, "#7A3416"); g.fillStyle = hg; rrect(g, d > 0 ? rx - s * 0.02 : -rx - s * 0.12, bh * 0.12, s * 0.14, s * 0.06, s * 0.03); g.fill(); });
    var cg = g.createLinearGradient(-rx, 0, rx, 0); cg.addColorStop(0, "#7A3416"); cg.addColorStop(0.22, "#C9672E"); cg.addColorStop(0.45, "#F6C08A"); cg.addColorStop(0.62, "#D9874A"); cg.addColorStop(1, "#6E2E12");
    g.fillStyle = cg; g.beginPath(); g.moveTo(-rx, 0); g.lineTo(-rx * 0.96, bh); g.bezierCurveTo(-rx * 0.9, bh + ry * 1.1, rx * 0.9, bh + ry * 1.1, rx * 0.96, bh); g.lineTo(rx, 0); g.closePath(); g.fill();
    g.fillStyle = "rgba(255,240,210,.35)"; g.fillRect(-rx * 0.42, bh * 0.1, rx * 0.1, bh * 0.8);
    g.fillStyle = "#4A7C59"; g.fillRect(-rx * 0.97, bh * 0.55, rx * 1.94, bh * 0.08);
    g.fillStyle = "#F0A86A"; ell(g, 0, 0, rx, ry); g.fill(); g.strokeStyle = "#8A3E1E"; g.lineWidth = s * 0.012; g.stroke();
    g.fillStyle = "#5A2410"; ell(g, 0, ry * 0.08, rx * 0.9, ry * 0.78); g.fill();
    if (fill !== "empty") {
      g.save(); ell(g, 0, ry * 0.12, rx * 0.88, ry * 0.72); g.clip();
      var c = fill === "milk" ? ["#FBF0D8", "#E4CFA2"] : fill === "sauce" ? ["#FFFBF0", "#EADBB8"] : fill === "kofta" ? ["#E2502E", "#9A2A14"] : ["#F2A85A", "#C66A22"];
      g.fillStyle = radial(g, 0, 0, rx, c[0], c[1], -rx * 0.2, -ry * 0.2); g.fillRect(-rx, -ry, rx * 2, ry * 2);
      var rr = seeded(21);
      if (fill === "kofta") { for (var i = 0; i < 5; i++) { var x = (rr() - 0.5) * rx * 1.3, y = (rr() - 0.5) * ry * 0.9, r0 = s * 0.06; g.fillStyle = radial(g, x, y, r0, "#A8643A", "#5A2E14", -r0 * 0.3, -r0 * 0.3); ell(g, x, y, r0, r0 * 0.75); g.fill(); } }
      else if (fill !== "sauce") for (i = 0; i < 9; i++) spr(g, ["carrotRound", "potatoCube", "pea", "zucchiniCoin"][i % 4], (rr() - 0.5) * rx * 1.4, (rr() - 0.5) * ry * 1.0, s * 0.075, rr() * TAU);
      g.restore();
    }
    if (steam !== false) {
      g.save(); g.lineCap = "round";
      for (var k = 0; k < 3; k++) { g.strokeStyle = "rgba(255,255,255," + (0.55 - k * 0.12) + ")"; g.lineWidth = s * 0.03; var x0 = (k - 1) * rx * 0.4; g.beginPath(); g.moveTo(x0, -ry * 0.6); g.bezierCurveTo(x0 - s * 0.08, -s * 0.2, x0 + s * 0.08, -s * 0.28, x0 - s * 0.02, -s * 0.44); g.stroke(); }
      g.restore();
    }
  };
  P.skillet = function (g, s, v) {
    var rx = s * 0.36, ry = s * 0.2;
    shadow(g, s * 0.04, ry * 0.7, rx * 1.1, ry * 0.7, 0.28);
    g.save(); g.rotate(-0.15); var hg = g.createLinearGradient(0, -s * 0.03, 0, s * 0.03); hg.addColorStop(0, "#5E4A3C"); hg.addColorStop(1, "#231A14"); g.fillStyle = hg; rrect(g, rx * 0.9, -s * 0.03, s * 0.36, s * 0.065, s * 0.03); g.fill(); g.restore();
    g.fillStyle = "#1E1A18"; ell(g, 0, ry * 0.12, rx, ry); g.fill();
    g.fillStyle = radial(g, 0, 0, rx, "#4A4340", "#1A1614", -rx * 0.2, -ry * 0.3); ell(g, 0, 0, rx * 0.92, ry * 0.86); g.fill();
    g.fillStyle = "rgba(240,190,60,.28)"; ell(g, 0, ry * 0.05, rx * 0.8, ry * 0.7); g.fill();
    spr(g, "breast", -rx * 0.28, -ry * 0.1, s * 0.32, -0.2, v == null ? 0.9 : v);
    spr(g, "breast", rx * 0.3, ry * 0.18, s * 0.3, 0.3, v == null ? 0.7 : v);
    g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = s * 0.012; ell(g, 0, 0, rx * 0.95, ry * 0.9); g.stroke();
  };
  P.saucepan = function (g, s) {
    g.save(); g.translate(-s * 0.08, s * 0.05); P.potSoup(g, s * 0.78, "sauce", false); g.restore();
    g.save(); g.translate(s * 0.15, -s * 0.12); g.rotate(0.5);
    g.strokeStyle = "#B7C0C6"; g.lineWidth = s * 0.012; for (var i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(0, -s * 0.05); g.bezierCurveTo(i * s * 0.05, s * 0.06, i * s * 0.05, s * 0.18, 0, s * 0.22); g.stroke(); }
    g.fillStyle = "#8A5A33"; rrect(g, -s * 0.02, -s * 0.3, s * 0.04, s * 0.26, s * 0.02); g.fill();
    g.restore();
  };
  P.board = function (g, s) {
    var w = s * 0.9, h = s * 0.55;
    KA.drawBoard(g, { x: 0, y: 0, w: w, h: h });
    whole(g, "carrot", -w * 0.1, -h * 0.05, w * 0.5, 0.05);
    for (var i = 0; i < 3; i++) spr(g, "carrotRound", w * 0.22 + i * s * 0.05, h * 0.12, s * 0.08, i);
    spr(g, "parsleyBit", -w * 0.32, h * 0.18, s * 0.1, 0.3);
    KA.drawKnife(g, w * 0.32, -h * 0.02, -1.25, s * 0.0016, 0.2, 0);
  };
  P.plate = function (g, s) {
    var r = s * 0.46;
    shadow(g, s * 0.04, r * 0.75, r * 1.0, r * 0.32, 0.25);
    g.fillStyle = radial(g, 0, 0, r, "#FFFFFF", "#E2D8C8", -r * 0.3, -r * 0.3); ell(g, 0, 0, r, r * 0.62); g.fill();
    g.strokeStyle = "#D97736"; g.lineWidth = s * 0.012; ell(g, 0, 0, r * 0.92, r * 0.57); g.stroke();
    var secs = [["#E7F1DE", 0], ["#FFF4DA", 1], ["#FBE3D8", 2], ["#FFEFD6", 3]];
    secs.forEach(function (sc) { g.fillStyle = sc[0]; g.beginPath(); g.moveTo(0, 0); g.ellipse(0, 0, r * 0.84, r * 0.52, 0, sc[1] * Math.PI / 2 - Math.PI / 2, (sc[1] + 1) * Math.PI / 2 - Math.PI / 2); g.closePath(); g.fill(); });
    g.strokeStyle = "rgba(160,130,100,.5)"; g.lineWidth = s * 0.008; g.beginPath(); g.moveTo(-r * 0.84, 0); g.lineTo(r * 0.84, 0); g.moveTo(0, -r * 0.52); g.lineTo(0, r * 0.52); g.stroke();
    var rr = seeded(8);
    for (var i = 0; i < 4; i++) spr(g, "broccoliFloret", r * (0.2 + rr() * 0.45), -r * (0.1 + rr() * 0.3), s * 0.09, rr() * TAU);
    spr(g, "carrotRound", r * 0.45, -r * 0.12, s * 0.07, 0);
    for (i = 0; i < 18; i++) spr(g, "riceGrain", -r * (0.15 + rr() * 0.55), -r * (0.08 + rr() * 0.35), s * 0.05, rr() * TAU);
    spr(g, "sliceBreast", -r * 0.42, r * 0.25, s * 0.15, 0.2); spr(g, "sliceBreast", -r * 0.2, r * 0.3, s * 0.13, -0.3);
    g.save(); g.translate(r * 0.4, r * 0.24); g.scale(0.5, 0.5); P.apple(g, s * 0.5); g.restore();
    spr(g, "lemonWedge", r * 0.2, r * 0.32, s * 0.1, 0.4);
  };
  P.vegBasket = function (g, s) {
    whole(g, "broccoli", -s * 0.22, -s * 0.1, s * 0.3, -0.2);
    whole(g, "carrot", s * 0.05, s * 0.08, s * 0.48, -0.35);
    whole(g, "tomato", s * 0.27, -s * 0.06, s * 0.24, 0);
    whole(g, "redPepper", -s * 0.02, -s * 0.15, s * 0.26, 0.3);
    whole(g, "onion", -s * 0.32, s * 0.12, s * 0.2, 0);
  };
  P.legumes = function (g, s) { g.save(); g.translate(-s * 0.2, s * 0.05); P.bowl(g, s * 0.55, "lentilRed"); g.restore(); g.save(); g.translate(s * 0.22, s * 0.08); P.bowl(g, s * 0.55, "lentilBrown"); g.restore(); g.save(); g.translate(0, -s * 0.12); P.bowl(g, s * 0.45, "pea"); g.restore(); };
  P.grains = function (g, s) { g.save(); g.translate(s * 0.28, -s * 0.02); P.wheat(g, s * 0.6); g.restore(); g.save(); g.translate(-s * 0.12, s * 0.1); P.bowl(g, s * 0.62, "rice"); g.restore(); };
  P.mindmap = function (g, s) {
    var pts = [[0, -0.3], [0.34, -0.1], [0.26, 0.28], [-0.26, 0.28], [-0.34, -0.1]];
    g.strokeStyle = "#8A5A33"; g.lineWidth = s * 0.025; g.lineCap = "round";
    pts.forEach(function (p) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(p[0] * s * 0.3, p[1] * s * 0.7, p[0] * s, p[1] * s); g.stroke(); });
    var cols = ["#D97736", "#4A7C59", "#F2B33D", "#C45C3A", "#6A9E5A"];
    pts.forEach(function (p, i) { g.fillStyle = cols[i]; ell(g, p[0] * s, p[1] * s, s * 0.09, s * 0.09); g.fill(); g.fillStyle = "rgba(255,255,255,.5)"; ell(g, p[0] * s - s * 0.025, p[1] * s - s * 0.03, s * 0.03, s * 0.02); g.fill(); });
    g.fillStyle = "#FFFDF8"; ell(g, 0, 0, s * 0.16, s * 0.16); g.fill(); g.strokeStyle = "#D97736"; g.lineWidth = s * 0.03; g.stroke();
    g.save(); g.scale(0.32, 0.32); P.potSoup(g, s * 0.8, "soup", false); g.restore();
  };
  P.chicken = function (g, s) { spr(g, "breast", 0, 0, s * 0.78, -0.15, 0.2); };
  P.chickenCooked = function (g, s) { spr(g, "breast", 0, 0, s * 0.78, -0.15, 0.95); };
  P.loomi = function (g, s) { whole(g, "loomi", 0, 0, s * 0.8, 0); };
  P.butter = function (g, s) { spr(g, "butterPat", 0, 0, s * 0.6, -0.1); };
  P.knife = function (g, s) { KA.drawKnife(g, 0, -s * 0.1, -0.9, s * 0.0028, 0.2, 0); };
  P.spoon = function (g, s) { KA.drawSpoon(g, -s * 0.32, s * 0.12, -0.5, s * 0.0034, false, null); };
  P.fruits = function (g, s) { g.save(); g.translate(-s * 0.22, s * 0.05); P.orange(g, s * 0.5); g.restore(); g.save(); g.translate(s * 0.2, s * 0.06); P.apple(g, s * 0.5); g.restore(); g.save(); g.translate(0, s * 0.18); P.strawberry(g, s * 0.34); g.restore(); };
  ["carrot", "zucchini", "potato", "onion", "tomato", "broccoli", "spinach", "garlic", "redPepper"].forEach(function (n) {
    P[n] = function (g, s) { var w = WH[n], L = s * 0.86 / Math.max(1, w.h * 1.15); g.fillStyle = "rgba(60,30,10,.18)"; ell(g, s * 0.03, L * w.h * 0.5, L * 0.42, L * w.h * 0.14 + 2); g.fill(); w.draw(g, L); };
  });

  /* ---------- الخلفية المطبخية المشمسة ---------- */
  function backdrop(g, W, Hh, seed) {
    var rr = seeded(seed || 7), wallH = Hh * 0.5;
    var wg = g.createLinearGradient(0, 0, 0, wallH); wg.addColorStop(0, "#F7EEDC"); wg.addColorStop(1, "#EADCC2"); g.fillStyle = wg; g.fillRect(0, 0, W, wallH);
    var ts = Math.max(14, Hh * 0.12), cols = Math.ceil(W / ts) + 1, rows = Math.ceil(wallH / ts);
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      var sage = (i + j * 2) % 5 === 1, x = i * ts, y = j * ts;
      var tg = g.createLinearGradient(x, y, x + ts, y + ts); tg.addColorStop(0, sage ? "#BCD2B5" : "#FFFBF1"); tg.addColorStop(1, sage ? "#98B591" : "#EFE5D2");
      g.fillStyle = tg; rrect(g, x + 1, y + 1, ts - 2, ts - 2, 2); g.fill();
    }
    /* نافذة مشمسة */
    var wx = W * 0.66, ww = W * 0.3, wy = Hh * 0.04, wh = wallH * 0.82;
    g.fillStyle = "#FFFDF6"; rrect(g, wx - 4, wy - 4, ww + 8, wh + 8, 6); g.fill();
    var sky = g.createLinearGradient(0, wy, 0, wy + wh); sky.addColorStop(0, "#BFE3F2"); sky.addColorStop(1, "#E9F6E4"); g.fillStyle = sky; g.fillRect(wx, wy, ww, wh);
    for (i = 0; i < 9; i++) { g.fillStyle = ["#6FAF5A", "#4E9445", "#8CC46A"][i % 3]; ell(g, wx + rr() * ww, wy + wh * (0.55 + rr() * 0.45), ww * (0.12 + rr() * 0.1), wh * (0.14 + rr() * 0.14)); g.fill(); }
    g.fillStyle = "rgba(255,250,220,.55)"; ell(g, wx + ww * 0.78, wy + wh * 0.2, ww * 0.12, ww * 0.12); g.fill();
    g.fillStyle = "#FFFDF6"; g.fillRect(wx + ww / 2 - 2, wy, 4, wh); g.fillRect(wx, wy + wh * 0.45, ww, 4);
    g.fillStyle = "#E7D9C2"; g.fillRect(wx - 8, wy + wh + 2, ww + 16, 5);
    /* سطح خشبي */
    var cy = wallH, cg = g.createLinearGradient(0, cy, 0, Hh); cg.addColorStop(0, "#E6BA80"); cg.addColorStop(1, "#C08650"); g.fillStyle = cg; g.fillRect(0, cy, W, Hh - cy);
    for (i = 0; i < 18; i++) { var yy = cy + 6 + rr() * (Hh - cy), amp = 1 + rr() * 3; g.strokeStyle = "rgba(120,66,28," + (0.06 + rr() * 0.12).toFixed(3) + ")"; g.lineWidth = 0.6 + rr() * 1.2; g.beginPath(); for (var x2 = 0; x2 <= W + 10; x2 += 10) { var yv = yy + Math.sin(x2 * 0.02 + i) * amp; if (!x2) g.moveTo(x2, yv); else g.lineTo(x2, yv); } g.stroke(); }
    g.fillStyle = "#8A5A33"; g.fillRect(0, cy - 3, W, 4); g.fillStyle = "rgba(255,235,200,.4)"; g.fillRect(0, cy + 1, W, 1.5);
    /* أشعة الشمس */
    g.save(); g.globalCompositeOperation = "screen";
    [[0.7, 0.12], [0.84, 0.08], [0.98, 0.1]].forEach(function (b, n) { var x0 = W * b[0], wd = W * b[1] + 10, bg = g.createLinearGradient(x0, 0, x0 - Hh, Hh); bg.addColorStop(0, "rgba(255,244,214," + (0.3 - n * 0.05) + ")"); bg.addColorStop(1, "rgba(255,244,214,0)"); g.fillStyle = bg; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + wd, 0); g.lineTo(x0 + wd - Hh, Hh); g.lineTo(x0 - Hh, Hh); g.closePath(); g.fill(); });
    g.restore();
    var vg = g.createRadialGradient(W / 2, Hh * 0.55, Math.min(W, Hh) * 0.3, W / 2, Hh * 0.55, Math.max(W, Hh) * 0.75); vg.addColorStop(0, "rgba(60,30,10,0)"); vg.addColorStop(1, "rgba(60,30,10,.2)"); g.fillStyle = vg; g.fillRect(0, 0, W, Hh);
  }

  /* ---------- مشاهد البطاقات (إحداثيات افتراضية 320×200) ---------- */
  function put(g, name, x, y, s, arg) { if (!P[name]) return; g.save(); g.translate(x, y); P[name](g, s, arg); g.restore(); }
  var SCENES = {
    "game-sort": function (g) { put(g, "vegBasket", 118, 146, 200); put(g, "fruits", 246, 150, 130); put(g, "parsley", 34, 150, 70); },
    "game-meat": function (g) { put(g, "skillet", 128, 150, 230); put(g, "kofta", 262, 158, 84); put(g, "parsley", 300, 128, 50); put(g, "spices", 30, 140, 66); },
    "game-grain": function (g) { put(g, "grains", 94, 146, 170); put(g, "legumes", 226, 156, 150); put(g, "loomi", 300, 172, 50); },
    "game-soup": function (g) { put(g, "potSoup", 110, 140, 190, "soup"); put(g, "bowl", 232, 166, 120, "soup"); put(g, "saucepan", 290, 126, 80); },
    "u1": function (g) { put(g, "plate", 128, 158, 220); put(g, "flask", 258, 146, 74); put(g, "milkGlass", 298, 156, 60); },
    "u2": function (g) { put(g, "plate", 112, 160, 200); put(g, "cups", 244, 158, 130); put(g, "spices", 296, 128, 52); },
    "u3": function (g) { put(g, "vegBasket", 86, 150, 160); put(g, "steak", 196, 168, 104); put(g, "grains", 276, 146, 100); },
    "u4": function (g) { put(g, "milk", 86, 136, 140); put(g, "eggs", 184, 168, 100); put(g, "cheese", 270, 170, 86); put(g, "friedEgg", 266, 126, 62); },
    "u5": function (g) { put(g, "potSoup", 100, 140, 180, "soup"); put(g, "bowl", 220, 168, 116, "soup"); put(g, "saucepan", 290, 130, 78); },
    "sim": function (g) { put(g, "board", 112, 150, 190); put(g, "potSoup", 252, 140, 136, "soup"); },
    "book": function (g) { put(g, "book", 136, 140, 186); put(g, "spoon", 262, 160, 140); put(g, "lemon", 276, 126, 50); },
    "ws": function (g) { put(g, "paper", 132, 126, 146); put(g, "apple", 246, 166, 72); put(g, "carrot", 280, 128, 74); },
    "maps": function (g) { put(g, "mindmap", 134, 116, 200); put(g, "spices", 282, 156, 70); }
  };
  var LESSON_SCENE = { l1: "u1", l2: "u1", l3: "u1", l4: "u2", l5: "u2", l6: "game-sort", l7: "game-meat", l8: "game-grain", l9: "u4", l10: "u4", l11: "u5", l12: "u5" };
  var LESSON_ICON = { l1: "plate", l2: "flask", l3: "plate", l4: "spices", l5: "cups", l6: "vegBasket", l7: "steak", l8: "grains", l9: "milk", l10: "eggs", l11: "potSoup", l12: "saucepan" };
  var UNIT_ICON = { u1: "plate", u2: "cups", u3: "vegBasket", u4: "milk", u5: "potSoup" };
  var ICON_ARG = { potSoup: "soup", bowl: "soup" };

  /* اختيار رسم مناسب لنص (أسئلة الألعاب) */
  var KEYS = [
    ["الكفتة", "kofta"], ["صدور الدجاج", "skillet"], ["الدجاج", "chicken"], ["الكولاجين", "steak"], ["اللحم", "steak"], ["اللحوم", "steak"],
    ["البشاميل", "saucepan"], ["الصلصة", "saucepan"], ["الصلصات", "saucepan"], ["حليب", "milk"], ["الحليب", "milk"],
    ["حساء العدس", "bowl:soup"], ["الحساء", "potSoup"], ["العدس", "bowl:lentilRed"], ["البقول", "legumes"], ["الماش", "bowl:pea"], ["المموش", "bowl:pea"],
    ["المعدس", "bowl:maadas"], ["الأرز", "grains"], ["طحين", "wheat"], ["القمح", "wheat"], ["الليمون", "lemon"], ["بروتين", "legumes"],
    ["البيض", "eggs"], ["بيضة", "eggs"], ["الخضروات", "vegBasket"], ["الفواكه", "fruits"]
  ];
  function artFor(text, def) { text = String(text || ""); for (var i = 0; i < KEYS.length; i++) if (text.indexOf(KEYS[i][0]) >= 0) return KEYS[i][1]; return def || "potSoup"; }

  /* ---------- صور مرسومة جاهزة (خرائط / ألعاب / دروس فقط؛ المحاكاة تبقى كما هي) ---------- */
  var ART_BASE = "assets/art/";
  var SCENE_SRC = {
    u1: ART_BASE + "scenes/u1.webp",
    u2: ART_BASE + "scenes/u2.webp",
    u3: ART_BASE + "scenes/u3.webp",
    u4: ART_BASE + "scenes/u4.webp",
    u5: ART_BASE + "scenes/u5.webp",
    maps: ART_BASE + "scenes/maps.webp",
    "game-sort": ART_BASE + "scenes/game-sort.webp",
    "game-meat": ART_BASE + "scenes/game-meat.webp",
    "game-grain": ART_BASE + "scenes/game-grain.webp",
    "game-soup": ART_BASE + "scenes/game-soup.webp"
  };
  var ICON_SRC = {
    plate: "plate", flask: "flask", cups: "cups", spices: "spices", vegBasket: "vegBasket", steak: "steak",
    grains: "grains", milk: "milk", eggs: "eggs", potSoup: "potSoup", saucepan: "saucepan", kofta: "kofta",
    skillet: "skillet", chicken: "chicken", bowl: "bowl", legumes: "legumes", wheat: "wheat", lemon: "lemon",
    fruits: "fruits", milkGlass: "milkGlass", cheese: "cheese", friedEgg: "friedEgg", spinach: "spinach",
    parsley: "parsley", carrot: "carrot", beet: "beet", potato: "potato", tomato: "tomato", cucumber: "cucumber",
    apple: "apple", orange: "orange", strawberry: "strawberry", mindmap: "mindmap",
    "bowl:soup": "bowl_soup", "bowl:lentilRed": "bowl_lentilRed", "bowl:pea": "bowl_pea", "bowl:maadas": "bowl_maadas"
  };
  var STAGE_SCENE = {
    steak: "game-meat", kofta: "game-meat", skillet: "game-meat", chicken: "game-meat",
    potSoup: "game-soup", saucepan: "game-soup", bowl: "game-soup",
    grains: "game-grain", wheat: "game-grain", legumes: "game-grain",
    vegBasket: "game-sort", fruits: "game-sort", apple: "game-sort", orange: "game-sort", strawberry: "game-sort",
    spinach: "game-sort", parsley: "game-sort", carrot: "game-sort", beet: "game-sort", potato: "game-sort",
    tomato: "game-sort", cucumber: "game-sort", lemon: "game-sort",
    milk: "u4", eggs: "u4", cheese: "u4", friedEgg: "u4", milkGlass: "u4",
    plate: "u1", flask: "u1", cups: "u2", spices: "u2", mindmap: "maps"
  };
  var SKIP_CLS = " nav-ic rp-ic ws-art ws-medal ";
  var _imgCache = {}, _imgQ = {}, _hydT = null;
  function iconPath(name, arg) {
    var key = arg ? name + ":" + arg : name, file = ICON_SRC[key] || ICON_SRC[name];
    return file ? ART_BASE + "icons/" + file + ".webp" : null;
  }
  function skipImg(cv) {
    var c = " " + (cv.className || "") + " ";
    for (var i = 0, parts = SKIP_CLS.trim().split(" "); i < parts.length; i++) {
      if (c.indexOf(" " + parts[i] + " ") >= 0) return true;
    }
    return false;
  }
  function loadImg(src, cb) {
    if (!src) return null;
    var hit = _imgCache[src];
    if (hit && hit.complete && hit.naturalWidth) { if (cb) cb(hit); return hit; }
    if (_imgQ[src]) { if (cb) _imgQ[src].push(cb); return null; }
    var im = new Image();
    _imgQ[src] = cb ? [cb] : [];
    im.onload = function () {
      _imgCache[src] = im;
      var q = _imgQ[src] || []; _imgQ[src] = null;
      for (var i = 0; i < q.length; i++) q[i](im);
      clearTimeout(_hydT);
      _hydT = setTimeout(function () { hydrate(document); }, 40);
    };
    im.onerror = function () { _imgQ[src] = null; };
    im.src = src;
    return null;
  }
  var SCENE_FY = { u1: 0.7, u2: 0.7, u3: 0.68, u4: 0.7, u5: 0.55, maps: 0.86,
    "game-sort": 0.8, "game-meat": 0.52, "game-grain": 0.7, "game-soup": 0.55 };
  function drawCover(g, im, w, h, fy) {
    var ir = im.naturalWidth / im.naturalHeight, r = w / h, sx, sy, sw, sh;
    if (fy == null) fy = (r >= 2.3) ? 0.75 : 0.62;
    if (ir > r) { sh = im.naturalHeight; sw = sh * r; sx = (im.naturalWidth - sw) / 2; sy = 0; }
    else { sw = im.naturalWidth; sh = sw / r; sx = 0; sy = Math.max(0, (im.naturalHeight - sh) * fy); }
    g.drawImage(im, sx, sy, sw, sh, 0, 0, w, h);
  }
  function drawIcon(g, im, w, h) {
    var inset = 0.08, sx = im.naturalWidth * inset, sy = im.naturalHeight * inset;
    var sw = im.naturalWidth * (1 - 2 * inset), sh = im.naturalHeight * (1 - 2 * inset);
    g.save();
    g.beginPath();
    g.arc(w / 2, h / 2, Math.min(w, h) / 2 - 0.4, 0, Math.PI * 2);
    g.closePath();
    g.clip();
    g.drawImage(im, sx, sy, sw, sh, 0, 0, w, h);
    g.restore();
  }
  function paintWithImage(cv, g, w, h, kind, name, arg) {
    if (skipImg(cv)) return false;
    var src = null, asIcon = false;
    if (kind === "scene") src = SCENE_SRC[name] || null;
    else if (kind === "stage") {
      src = SCENE_SRC[STAGE_SCENE[name] || ""] || iconPath(name, arg);
    } else if (kind === "badge" || kind === "icon" || kind === "") {
      src = iconPath(name, arg); asIcon = !!src;
    }
    if (!src) return false;
    var im = loadImg(src);
    if (!im) return "pending";
    if (asIcon) drawIcon(g, im, w, h); else drawCover(g, im, w, h, kind === "scene" ? SCENE_FY[name] : SCENE_FY[STAGE_SCENE[name] || ""] );
    return true;
  }
  function preloadArt() {
    var srcs = [], k;
    for (k in SCENE_SRC) if (SCENE_SRC.hasOwnProperty(k)) srcs.push(SCENE_SRC[k]);
    for (k in ICON_SRC) if (ICON_SRC.hasOwnProperty(k)) srcs.push(ART_BASE + "icons/" + ICON_SRC[k] + ".webp");
    for (k = 0; k < srcs.length; k++) loadImg(srcs[k]);
  }
  if (document.readyState === "complete") preloadArt();
  else window.addEventListener("load", preloadArt);

  /* ---------- الرسم داخل عناصر canvas ---------- */
  function paint(cv, opts) {
    var spec = cv.getAttribute("data-art") || "", w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    var dpr = Math.min(3, window.devicePixelRatio || 1);
    if (cv._pw === w && cv._ph === h && cv._spec === spec && cv._dpr === dpr) return;
    cv._pw = w; cv._ph = h; cv._spec = spec; cv._dpr = dpr;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    var parts = spec.split(":"), kind = parts[0], name = parts[1], arg = parts[2];
    var used = paintWithImage(cv, g, w, h, kind, name, arg);
    if (used === true) return;
    if (used === "pending") { cv._pw = cv._ph = cv._spec = null; cv._dpr = null; }
    try {
      if (kind === "scene") {
        /* مساحة افتراضية لا تقل عن 320×200 وتمتد مع شكل الإطار (عريض أو طويل) */
        var sc = Math.min(w / 320, h / 200), VW = w / sc, VH = h / sc;
        if (VW / VH > 2.2) { sc = h / 200; VW = w / sc; VH = 200; }
        else if (VW > 320 && VH > 200) { sc = Math.max(w / 320, h / 200); VW = w / sc; VH = h / sc; }
        g.save(); g.scale(sc, sc);
        backdrop(g, VW, VH, name.length * 13);
        var ox = 0, oy = VH - 200;
        if (VW > 420) {
          ox = opts && opts.right ? VW - 330 : 10;
          var rr = seeded(name.length * 5 + 1), extra = ["spices", "parsley", "lemon", "eggs", "apple", "tomato", "carrot", "milkGlass", "orange", "garlic"];
          for (var x = (ox < 20 ? 360 : 30), k = 0; x < (ox < 20 ? VW - 20 : VW - 360); x += 78 + rr() * 30, k++) put(g, extra[(k + name.length) % extra.length], x + 20, oy + 150 + rr() * 14, 46 + rr() * 16);
        } else ox = (VW - 320) / 2;
        g.translate(ox, oy);
        (SCENES[name] || SCENES.sim)(g);
        g.restore();
      } else if (kind === "stage") {
        var VW2 = 320, VH2 = 200, sc2 = Math.max(w / VW2, h / VH2);
        g.save(); g.translate((w - VW2 * sc2) / 2, (h - VH2 * sc2) / 2); g.scale(sc2, sc2);
        backdrop(g, VW2, VH2, name.length * 17);
        g.restore();
        var s2 = Math.min(w * 0.62, h * 0.95);
        g.save(); g.translate(w / 2, h * 0.6); if (P[name]) P[name](g, s2, arg || ICON_ARG[name]); g.restore();
      } else if (kind === "badge") {
        var r = Math.min(w, h) / 2;
        var bg = g.createRadialGradient(w / 2 - r * 0.3, h / 2 - r * 0.35, r * 0.1, w / 2, h / 2, r);
        bg.addColorStop(0, "#FFFDF6"); bg.addColorStop(0.75, "#F6E7CF"); bg.addColorStop(1, "#E3C79F");
        g.fillStyle = bg; ell(g, w / 2, h / 2, r - 1, r - 1); g.fill();
        g.strokeStyle = arg || "#D97736"; g.lineWidth = Math.max(1.5, r * 0.07); ell(g, w / 2, h / 2, r - r * 0.06, r - r * 0.06); g.stroke();
        g.save(); g.translate(w / 2, h / 2 + r * 0.06); P[name] && P[name](g, r * 1.45, ICON_ARG[name]); g.restore();
      } else {
        var s = Math.min(w, h);
        g.save(); g.translate(w / 2, h / 2 + s * 0.04); if (P[name]) P[name](g, s * 0.98, arg || ICON_ARG[name]); g.restore();
      }
    } catch (e) { if (window.console) console.warn("kitchen-art", spec, e); }
  }
  function hydrate(root) {
    var list = (root || document).querySelectorAll("canvas[data-art]");
    for (var i = 0; i < list.length; i++) paint(list[i]);
  }
  var rT = null;
  window.addEventListener("resize", function () { clearTimeout(rT); rT = setTimeout(function () { hydrate(document); }, 120); });
  function html(spec, cls, label) { return '<canvas class="kart ' + (cls || "") + '" data-art="' + spec + '"' + (label ? ' role="img" aria-label="' + label + '"' : ' aria-hidden="true"') + "></canvas>"; }
  window.KArt = { P: P, paint: paint, hydrate: hydrate, html: html, artFor: artFor, LESSON_SCENE: LESSON_SCENE, LESSON_ICON: LESSON_ICON, UNIT_ICON: UNIT_ICON, backdrop: backdrop };
})();
