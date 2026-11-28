/* محاكاة المطبخ التفاعلية — Canvas 2D (تعمل دون اتصال، بلا ملفات خارجية)
   الاقتصاد المنزلي — الغذاء والتغذية · ثانوية سلوى — نظام المسارات · إعداد: أ. بروج م. شعيب */
(function () {
  "use strict";
  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function mixc(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function rgba(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + (a == null ? 1 : a) + ")"; }
  function shade(c, k) { return k >= 0 ? mixc(c, [255, 255, 255], k) : mixc(c, [0, 0, 0], -k); }
  function hex(h) { h = h.replace("#", ""); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function seeded(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function ell(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); }
  function rrect(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  var FONT = "Tajawal, Cairo, Tahoma, sans-serif";

  /* ================= Web Audio — مؤثرات مطبخ مولّدة ================= */
  var AU = { ctx: null, master: null, noise: null, muted: false, loop: null, loopGain: null, loopFilt: null, lastSwish: 0, lastBlip: 0 };
  try { AU.muted = localStorage.getItem("hec2_mute") === "1"; } catch (e) {}
  function auInit() {
    if (AU.ctx) { if (AU.ctx.state === "suspended") AU.ctx.resume(); return AU.ctx; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { AU.ctx = new AC(); } catch (e) { return null; }
    var c = AU.ctx;
    AU.master = c.createGain(); AU.master.gain.value = AU.muted ? 0 : 0.9; AU.master.connect(c.destination);
    var len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    AU.noise = buf;
    /* simmer / sizzle loop */
    var src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    AU.loopFilt = c.createBiquadFilter(); AU.loopFilt.type = "lowpass"; AU.loopFilt.frequency.value = 700;
    AU.loopGain = c.createGain(); AU.loopGain.gain.value = 0;
    src.connect(AU.loopFilt); AU.loopFilt.connect(AU.loopGain); AU.loopGain.connect(AU.master);
    src.start(); AU.loop = src;
    if (c.state === "suspended") c.resume();
    return c;
  }
  function auNoise(dur, ftype, f0, f1, vol, q, delay) {
    var c = AU.ctx; if (!c || AU.muted) return;
    var t = c.currentTime + (delay || 0);
    var s = c.createBufferSource(); s.buffer = AU.noise; s.playbackRate.value = 1;
    var f = c.createBiquadFilter(); f.type = ftype; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    var g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.012, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(AU.master);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
  function auTone(f0, f1, dur, type, vol, delay) {
    var c = AU.ctx; if (!c || AU.muted) return;
    var t = c.currentTime + (delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + 0.05);
  }
  var SFX = {
    chop: function () { auTone(190, 70, 0.09, "sine", 0.35); auNoise(0.05, "bandpass", 2600, 1400, 0.25, 1.2); auNoise(0.03, "highpass", 5000, 4000, 0.06, 0.7, 0.01); },
    plop: function (big) { auTone(big ? 520 : 760, big ? 140 : 210, big ? 0.16 : 0.11, "sine", 0.22); auNoise(big ? 0.32 : 0.18, "lowpass", 3200, 400, big ? 0.22 : 0.12, 0.8, 0.02); },
    clink: function () { auTone(1900, 1500, 0.12, "triangle", 0.06); },
    pour: function (dur) { auNoise(dur, "bandpass", 900, 600, 0.18, 0.9); auNoise(dur * 0.8, "lowpass", 1400, 500, 0.08, 0.7, 0.1); },
    shake: function () { for (var i = 0; i < 4; i++) auNoise(0.05, "highpass", 4200, 3000, 0.07, 1, i * 0.09); },
    swish: function () { var c = AU.ctx; if (!c) return; var n = c.currentTime; if (n - AU.lastSwish < 0.28) return; AU.lastSwish = n; auNoise(0.26, "bandpass", 500, 1700, 0.1, 1.4); },
    chime: function () { auTone(880, 870, 0.9, "sine", 0.12); auTone(1320, 1310, 0.8, "sine", 0.07, 0.07); auTone(1760, 1750, 0.6, "sine", 0.04, 0.12); },
    served: function () { [523, 659, 784, 1047].forEach(function (f, i) { auTone(f, f * 0.995, 0.9, "sine", 0.11, i * 0.11); }); },
    sprinkle: function () { for (var i = 0; i < 3; i++) auNoise(0.04, "highpass", 6000, 5000, 0.05, 1, i * 0.05); },
    flip: function () { auNoise(0.12, "bandpass", 1500, 800, 0.12, 1); auTone(300, 120, 0.1, "sine", 0.12, 0.05); },
    tick: function () { auTone(1400, 1300, 0.04, "square", 0.04); },
    blip: function () { auTone(rnd(260, 420), rnd(500, 700), 0.06, "sine", 0.035); }
  };
  function auLoop(level, sizzle) {
    if (!AU.ctx || !AU.loopGain) return;
    var c = AU.ctx, t = c.currentTime;
    var v = AU.muted ? 0 : clamp(level, 0, 1) * (sizzle ? 0.2 : 0.11);
    AU.loopGain.gain.setTargetAtTime(v, t, 0.25);
    AU.loopFilt.type = sizzle ? "highpass" : "lowpass";
    AU.loopFilt.frequency.setTargetAtTime(sizzle ? 2600 : 520 + level * 300, t, 0.3);
  }
  function auMute(m) {
    AU.muted = m;
    try { localStorage.setItem("hec2_mute", m ? "1" : "0"); } catch (e) {}
    if (AU.master && AU.ctx) AU.master.gain.setTargetAtTime(m ? 0 : 0.9, AU.ctx.currentTime, 0.05);
  }

  /* ================= رسومات المكوّنات (مرسومة بالكامل على Canvas) ================= */
  function gloss(g, x, y, rx, ry, a) {
    var gr = g.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
    gr.addColorStop(0, "rgba(255,255,255," + a + ")"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; ell(g, x, y, rx, ry); g.fill();
  }
  function radial(g, x, y, r, c0, c1, ox, oy) {
    var gr = g.createRadialGradient(x + (ox || -r * 0.35), y + (oy || -r * 0.35), r * 0.05, x, y, r);
    gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr;
  }
  function leafPath(g, len, wid) {
    g.beginPath(); g.moveTo(-len / 2, 0);
    g.quadraticCurveTo(-len * 0.1, -wid, len / 2, 0);
    g.quadraticCurveTo(-len * 0.1, wid, -len / 2, 0); g.closePath();
  }
  var ART = {
    carrotRound: function (g, s) {
      var r = s / 2;
      g.fillStyle = radial(g, 0, 0, r, "#FFAE4F", "#D9621A"); ell(g, 0, 0, r, r * 0.94); g.fill();
      g.strokeStyle = "#B4500F"; g.lineWidth = s * 0.04; g.stroke();
      g.fillStyle = "rgba(255,190,110,.75)"; ell(g, 0, 0, r * 0.6, r * 0.56); g.fill();
      g.fillStyle = "#F7B86A"; ell(g, 0, 0, r * 0.3, r * 0.28); g.fill();
      g.strokeStyle = "rgba(200,90,20,.35)"; g.lineWidth = s * 0.025;
      for (var i = 0; i < 8; i++) { var a = i / 8 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.3); g.lineTo(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.54); g.stroke(); }
      gloss(g, -r * 0.35, -r * 0.4, r * 0.35, r * 0.2, 0.45);
    },
    carrotDice: function (g, s) { ART._cube(g, s * 0.78, "#F7A24A", "#E5781F", "#C25E14"); },
    potatoCube: function (g, s) { ART._cube(g, s * 0.85, "#FBF0CC", "#EBD49A", "#CFB377"); },
    _cube: function (g, s, top, left, right) {
      var h = s / 2;
      g.fillStyle = left; g.beginPath(); g.moveTo(-h, -h * 0.35); g.lineTo(0, h * 0.05); g.lineTo(0, h); g.lineTo(-h, h * 0.6); g.closePath(); g.fill();
      g.fillStyle = right; g.beginPath(); g.moveTo(h, -h * 0.35); g.lineTo(0, h * 0.05); g.lineTo(0, h); g.lineTo(h, h * 0.6); g.closePath(); g.fill();
      g.fillStyle = top; g.beginPath(); g.moveTo(0, -h * 0.75); g.lineTo(h, -h * 0.35); g.lineTo(0, h * 0.05); g.lineTo(-h, -h * 0.35); g.closePath(); g.fill();
      g.strokeStyle = "rgba(90,60,30,.25)"; g.lineWidth = s * 0.03; g.lineJoin = "round";
      g.beginPath(); g.moveTo(0, -h * 0.75); g.lineTo(h, -h * 0.35); g.lineTo(h, h * 0.6); g.lineTo(0, h); g.lineTo(-h, h * 0.6); g.lineTo(-h, -h * 0.35); g.closePath(); g.stroke();
      gloss(g, -h * 0.1, -h * 0.4, h * 0.4, h * 0.18, 0.5);
    },
    onionSlice: function (g, s) {
      var r = s / 2;
      g.fillStyle = "#9C3F72"; ell(g, 0, 0, r, r * 0.92); g.fill();
      g.fillStyle = "#F7EEF0"; ell(g, 0, 0, r * 0.86, r * 0.79); g.fill();
      g.strokeStyle = "rgba(170,90,140,.55)"; g.lineWidth = s * 0.05;
      [0.66, 0.46, 0.27].forEach(function (k) { ell(g, 0, 0, r * k, r * k * 0.92); g.stroke(); });
      g.fillStyle = "rgba(255,255,255,.55)"; ell(g, 0, 0, r * 0.12, r * 0.11); g.fill();
      gloss(g, -r * 0.3, -r * 0.4, r * 0.4, r * 0.2, 0.5);
    },
    onionStrip: function (g, s, v) {
      var raw = [244, 232, 214], cook = [176, 104, 38];
      var c = mixc(raw, cook, clamp(v || 0, 0, 1));
      g.lineCap = "round";
      g.strokeStyle = rgba(shade(c, -0.25)); g.lineWidth = s * 0.26;
      g.beginPath(); g.arc(0, s * 0.35, s * 0.55, -2.4, -0.75); g.stroke();
      g.strokeStyle = rgba(c); g.lineWidth = s * 0.18; g.stroke();
      g.strokeStyle = (v || 0) < 0.4 ? "rgba(160,70,130,.6)" : "rgba(120,60,20,.5)"; g.lineWidth = s * 0.05;
      g.beginPath(); g.arc(0, s * 0.35, s * 0.62, -2.35, -0.8); g.stroke();
      g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = s * 0.04;
      g.beginPath(); g.arc(0, s * 0.35, s * 0.5, -2.2, -1.2); g.stroke();
    },
    tomatoChunk: function (g, s) {
      var r = s / 2;
      g.fillStyle = "#C9301F"; g.beginPath(); g.moveTo(-r, r * 0.55); g.quadraticCurveTo(-r * 0.9, -r * 0.9, 0, -r * 0.95); g.quadraticCurveTo(r * 0.95, -r * 0.8, r, r * 0.55); g.quadraticCurveTo(0, r * 0.85, -r, r * 0.55); g.fill();
      g.fillStyle = "#F06A4E"; g.beginPath(); g.moveTo(-r * 0.75, r * 0.4); g.quadraticCurveTo(-r * 0.6, -r * 0.6, 0, -r * 0.7); g.quadraticCurveTo(r * 0.7, -r * 0.55, r * 0.75, r * 0.4); g.quadraticCurveTo(0, r * 0.6, -r * 0.75, r * 0.4); g.fill();
      g.fillStyle = "rgba(255,160,120,.8)"; ell(g, 0, 0, r * 0.42, r * 0.3); g.fill();
      g.fillStyle = "#F6D774"; for (var i = 0; i < 5; i++) { ell(g, -r * 0.28 + i * r * 0.14, (i % 2 ? 0.08 : -0.06) * r, r * 0.07, r * 0.045); g.fill(); }
      gloss(g, -r * 0.4, -r * 0.5, r * 0.35, r * 0.15, 0.55);
    },
    zucchiniCoin: function (g, s) {
      var r = s / 2;
      g.fillStyle = "#2F6B2F"; ell(g, 0, 0, r, r * 0.95); g.fill();
      g.fillStyle = radial(g, 0, 0, r * 0.88, "#F0F5CF", "#CDE09A", 0, 0); ell(g, 0, 0, r * 0.87, r * 0.82); g.fill();
      g.fillStyle = "rgba(170,195,110,.9)";
      for (var i = 0; i < 9; i++) { var a = i / 9 * TAU; ell(g, Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.4, r * 0.08, r * 0.05); g.fill(); }
      g.strokeStyle = "rgba(120,160,70,.45)"; g.lineWidth = s * 0.03; ell(g, 0, 0, r * 0.55, r * 0.52); g.stroke();
      gloss(g, -r * 0.35, -r * 0.4, r * 0.35, r * 0.2, 0.4);
    },
    broccoliFloret: function (g, s) {
      var r = s / 2;
      g.fillStyle = "#A9CF78"; g.beginPath(); g.moveTo(-r * 0.18, 0); g.lineTo(r * 0.18, 0); g.lineTo(r * 0.12, r * 0.9); g.lineTo(-r * 0.12, r * 0.9); g.closePath(); g.fill();
      var pts = [[0, -0.35, 0.42], [-0.45, -0.1, 0.34], [0.45, -0.1, 0.34], [-0.25, -0.6, 0.3], [0.28, -0.6, 0.3], [0, 0.05, 0.3], [-0.6, -0.45, 0.22], [0.6, -0.45, 0.22]];
      pts.forEach(function (p) { g.fillStyle = radial(g, p[0] * r, p[1] * r, p[2] * r, "#5FA04C", "#245A26"); ell(g, p[0] * r, p[1] * r, p[2] * r, p[2] * r); g.fill(); });
      g.fillStyle = "rgba(160,210,120,.6)"; pts.forEach(function (p) { ell(g, (p[0] - 0.08) * r, (p[1] - 0.1) * r, p[2] * r * 0.25, p[2] * r * 0.2); g.fill(); });
    },
    pea: function (g, s) { var r = s / 2; g.fillStyle = radial(g, 0, 0, r, "#A6DC6A", "#3F8A2A"); ell(g, 0, 0, r, r); g.fill(); gloss(g, -r * 0.35, -r * 0.4, r * 0.35, r * 0.25, 0.6); },
    spinachBit: function (g, s) {
      g.fillStyle = "#2E6B30"; leafPath(g, s, s * 0.45); g.fill();
      g.strokeStyle = "rgba(160,210,130,.7)"; g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(-s * 0.45, 0); g.lineTo(s * 0.4, 0); g.stroke();
      gloss(g, -s * 0.1, -s * 0.12, s * 0.2, s * 0.08, 0.35);
    },
    garlicMince: function (g, s) {
      var r = s / 2; g.fillStyle = "#F8F0DA"; g.strokeStyle = "#D8C79F"; g.lineWidth = s * 0.06;
      g.beginPath(); g.moveTo(-r, -r * 0.3); g.lineTo(-r * 0.2, -r * 0.9); g.lineTo(r * 0.8, -r * 0.4); g.lineTo(r, r * 0.5); g.lineTo(-r * 0.3, r * 0.8); g.closePath(); g.fill(); g.stroke();
    },
    pepperDice: function (g, s) { var h = s * 0.4; g.fillStyle = "#D8352A"; rrect(g, -h, -h, h * 2, h * 2, h * 0.4); g.fill(); g.fillStyle = "#F07060"; rrect(g, -h * 0.7, -h * 0.75, h * 1.2, h * 0.5, h * 0.25); g.fill(); },
    lentilRed: function (g, s) { var r = s / 2; g.fillStyle = radial(g, 0, 0, r, "#FF9A55", "#D9561F"); ell(g, 0, 0, r, r * 0.78); g.fill(); gloss(g, -r * 0.3, -r * 0.3, r * 0.4, r * 0.25, 0.6); },
    lentilBrown: function (g, s) { var r = s / 2; g.fillStyle = radial(g, 0, 0, r, "#D9A65A", "#8E5F24"); ell(g, 0, 0, r, r * 0.8); g.fill(); gloss(g, -r * 0.3, -r * 0.3, r * 0.4, r * 0.25, 0.5); },
    riceGrain: function (g, s) { var r = s / 2; g.fillStyle = "#FFFBF0"; g.strokeStyle = "rgba(200,185,150,.9)"; g.lineWidth = s * 0.07; ell(g, 0, 0, r, r * 0.36); g.fill(); g.stroke(); },
    butterPat: function (g, s) {
      var w = s * 0.9, h = s * 0.62;
      g.fillStyle = "#E7B93C"; rrect(g, -w / 2, -h / 2 + s * 0.08, w, h, s * 0.12); g.fill();
      g.fillStyle = "#FBE07E"; rrect(g, -w / 2, -h / 2, w, h * 0.86, s * 0.12); g.fill();
      gloss(g, -w * 0.15, -h * 0.2, w * 0.3, h * 0.15, 0.7);
    },
    loomiHalf: function (g, s) {
      var r = s / 2;
      g.fillStyle = "#4A2A12"; ell(g, 0, 0, r, r * 0.95); g.fill();
      g.fillStyle = "#7A4A22"; ell(g, 0, 0, r * 0.82, r * 0.78); g.fill();
      g.strokeStyle = "#B4783E"; g.lineWidth = s * 0.05;
      for (var i = 0; i < 8; i++) { var a = i / 8 * TAU; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.76); g.stroke(); }
      g.fillStyle = "#C48A4A"; ell(g, 0, 0, r * 0.12, r * 0.12); g.fill();
    },
    breast: function (g, s, v) {
      v = v || 0;
      var raw = [244, 196, 178], gold = [214, 150, 62], dark = [110, 62, 26];
      var c = v < 1 ? mixc(raw, gold, v) : mixc(gold, dark, clamp((v - 1) / 0.5, 0, 1));
      var L = s, W = s * 0.6;
      g.save(); g.beginPath(); g.moveTo(-L / 2, 0); g.bezierCurveTo(-L / 2, -W * 0.75, L * 0.25, -W * 0.65, L / 2, -W * 0.05);
      g.bezierCurveTo(L * 0.3, W * 0.6, -L / 2, W * 0.7, -L / 2, 0); g.closePath();
      var gr = g.createLinearGradient(0, -W / 2, 0, W / 2); gr.addColorStop(0, rgba(shade(c, 0.15))); gr.addColorStop(1, rgba(shade(c, -0.15)));
      g.fillStyle = gr; g.fill(); g.strokeStyle = rgba(shade(c, -0.3)); g.lineWidth = s * 0.02; g.stroke();
      g.clip();
      if (v > 0.25) { g.fillStyle = rgba(shade(c, -0.25), clamp(v - 0.2, 0, 0.7)); for (var i = 0; i < 9; i++) { ell(g, -L * 0.35 + i * L * 0.09, ((i * 37) % 7 - 3) * W * 0.06, L * 0.06, W * 0.1); g.fill(); } }
      g.restore();
      g.strokeStyle = "#3F7D3A"; g.lineWidth = W * 0.16; g.lineCap = "round";
      g.beginPath(); g.moveTo(-L * 0.36, W * 0.05); g.quadraticCurveTo(-L * 0.05, -W * 0.15, L * 0.28, W * 0.02); g.stroke();
      g.strokeStyle = "#D8352A"; g.lineWidth = W * 0.06; g.beginPath(); g.moveTo(-L * 0.3, W * 0.05); g.quadraticCurveTo(-L * 0.05, -W * 0.12, L * 0.2, W * 0.03); g.stroke();
      g.strokeStyle = "#C99A5E"; g.lineWidth = W * 0.06; g.beginPath(); g.moveTo(-L * 0.12, -W * 0.42); g.lineTo(L * 0.02, W * 0.4); g.stroke();
      gloss(g, -L * 0.15, -W * 0.25, L * 0.25, W * 0.1, 0.35);
    },
    parsleyBit: function (g, s) {
      g.fillStyle = "#3E9A3E"; for (var i = 0; i < 3; i++) { g.save(); g.rotate(i * 2.1); g.translate(s * 0.18, 0); leafPath(g, s * 0.5, s * 0.3); g.fill(); g.restore(); }
      g.fillStyle = "#6CC25A"; ell(g, 0, 0, s * 0.08, s * 0.08); g.fill();
    },
    lemonWedge: function (g, s) {
      var r = s / 2;
      g.fillStyle = "#E6AE12"; g.beginPath(); g.arc(0, r * 0.3, r, Math.PI, 0); g.closePath(); g.fill();
      g.fillStyle = "#FBE7A0"; g.beginPath(); g.arc(0, r * 0.3, r * 0.86, Math.PI, 0); g.closePath(); g.fill();
      g.fillStyle = "#F7D54A"; for (var i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, r * 0.25); g.arc(0, r * 0.3, r * 0.78, Math.PI + i * Math.PI / 4 + 0.06, Math.PI + (i + 1) * Math.PI / 4 - 0.06); g.closePath(); g.fill(); }
    },
    crispyOnion: function (g, s) {
      g.lineCap = "round"; g.strokeStyle = "#7A3E12"; g.lineWidth = s * 0.2;
      g.beginPath(); g.moveTo(-s * 0.45, s * 0.1); g.bezierCurveTo(-s * 0.2, -s * 0.4, s * 0.1, s * 0.4, s * 0.45, -s * 0.15); g.stroke();
      g.strokeStyle = "#C27A30"; g.lineWidth = s * 0.12; g.stroke();
    },
    crouton: function (g, s) { ART._cube(g, s * 0.75, "#F1C46E", "#D49A45", "#B57A2E"); },
    cheeseShred: function (g, s) { g.lineCap = "round"; g.strokeStyle = "#E9C95A"; g.lineWidth = s * 0.2; g.beginPath(); g.moveTo(-s * 0.4, -s * 0.1); g.quadraticCurveTo(0, s * 0.25, s * 0.4, 0); g.stroke(); g.strokeStyle = "#FBE79A"; g.lineWidth = s * 0.1; g.stroke(); },
    sliceBreast: function (g, s) { /* شريحة مقطوعة من الصدر المحشي */
      var r = s / 2;
      g.fillStyle = "#C88A3C"; ell(g, 0, 0, r, r * 0.8); g.fill();
      g.fillStyle = "#F6E6D2"; ell(g, 0, 0, r * 0.84, r * 0.66); g.fill();
      g.strokeStyle = "#3F7D3A"; g.lineWidth = r * 0.22; g.beginPath(); g.arc(0, 0, r * 0.38, 0.3, TAU - 0.5); g.stroke();
      g.fillStyle = "#D8352A"; ell(g, r * 0.05, 0, r * 0.14, r * 0.12); g.fill();
    }
  };

  /* المكوّنات الكاملة على لوح التقطيع — مرسومة أفقياً بطول L */
  var WHOLE = {
    carrot: { h: 0.24, inner: "#F7A64F", core: "#F9C27A", prof: function (u) { return clamp(1 - (u + 0.5) * 0.75, 0.15, 1); },
      draw: function (g, L) {
        var H = L * 0.24;
        g.strokeStyle = "#3F7F35"; g.lineCap = "round";
        for (var i = 0; i < 6; i++) { g.lineWidth = L * 0.018; g.beginPath(); g.moveTo(-L * 0.42, 0); g.quadraticCurveTo(-L * 0.52, (i - 2.5) * H * 0.25, -L * 0.62, (i - 2.5) * H * 0.55); g.stroke(); }
        g.fillStyle = "#4F9A3E"; for (i = 0; i < 6; i++) { g.save(); g.translate(-L * 0.6, (i - 2.5) * H * 0.52); g.rotate(-0.4 + i * 0.16); leafPath(g, L * 0.09, L * 0.035); g.fill(); g.restore(); }
        g.beginPath(); g.moveTo(-L * 0.42, -H / 2); g.quadraticCurveTo(L * 0.1, -H * 0.42, L * 0.5, -H * 0.04);
        g.quadraticCurveTo(L * 0.52, 0, L * 0.5, H * 0.04); g.quadraticCurveTo(L * 0.1, H * 0.42, -L * 0.42, H / 2);
        g.quadraticCurveTo(-L * 0.47, 0, -L * 0.42, -H / 2); g.closePath();
        var gr = g.createLinearGradient(0, -H / 2, 0, H / 2); gr.addColorStop(0, "#FFB257"); gr.addColorStop(0.45, "#F07F22"); gr.addColorStop(1, "#C65A12");
        g.fillStyle = gr; g.fill();
        g.strokeStyle = "rgba(170,75,15,.5)"; g.lineWidth = L * 0.008;
        for (i = 0; i < 9; i++) { var x = -L * 0.32 + i * L * 0.09, hh = H * 0.42 * (1 - (i / 11)); g.beginPath(); g.moveTo(x, -hh * 0.5); g.quadraticCurveTo(x + L * 0.01, 0, x, hh * 0.3); g.stroke(); }
        gloss(g, -L * 0.05, -H * 0.24, L * 0.3, H * 0.08, 0.45);
      } },
    zucchini: { h: 0.28, inner: "#E6F0BE", core: "#CFE09A", prof: function () { return 0.95; },
      draw: function (g, L) {
        var H = L * 0.28;
        g.fillStyle = "#B8A070"; rrect(g, L * 0.42, -H * 0.15, L * 0.1, H * 0.3, H * 0.1); g.fill();
        rrect(g, -L * 0.46, -H / 2, L * 0.9, H, H / 2);
        var gr = g.createLinearGradient(0, -H / 2, 0, H / 2); gr.addColorStop(0, "#6FA85A"); gr.addColorStop(0.5, "#3D7A36"); gr.addColorStop(1, "#24501F");
        g.fillStyle = gr; g.fill();
        g.strokeStyle = "rgba(170,210,130,.28)"; g.lineWidth = L * 0.008;
        for (var i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(-L * 0.42, i * H * 0.16); g.quadraticCurveTo(0, i * H * 0.19, L * 0.4, i * H * 0.15); g.stroke(); }
        g.fillStyle = "rgba(220,240,190,.4)"; for (i = 0; i < 10; i++) { ell(g, -L * 0.38 + (i * 0.051) * L, ((i * 53) % 9 - 4) * H * 0.08, L * 0.006, L * 0.004); g.fill(); }
        gloss(g, 0, -H * 0.25, L * 0.35, H * 0.09, 0.45);
      } },
    potato: { h: 0.6, inner: "#F6E9BF", core: "#F1DFA8", prof: function (u) { return Math.sqrt(Math.max(0.05, 1 - Math.pow(u * 2, 2))); },
      draw: function (g, L) {
        var H = L * 0.6;
        g.fillStyle = radial(g, 0, 0, L / 2, "#D8B07A", "#9C7140"); ell(g, 0, 0, L / 2, H / 2); g.fill();
        g.strokeStyle = "rgba(110,70,30,.35)"; g.lineWidth = L * 0.01; ell(g, 0, 0, L / 2, H / 2); g.stroke();
        var rr = seeded(5); g.fillStyle = "rgba(90,55,25,.55)";
        for (var i = 0; i < 7; i++) { ell(g, (rr() - 0.5) * L * 0.7, (rr() - 0.5) * H * 0.6, L * 0.018, L * 0.012); g.fill(); }
        g.fillStyle = "rgba(120,80,40,.25)"; for (i = 0; i < 30; i++) { ell(g, (rr() - 0.5) * L * 0.85, (rr() - 0.5) * H * 0.8, L * 0.006, L * 0.006); g.fill(); }
        gloss(g, -L * 0.15, -H * 0.22, L * 0.2, H * 0.12, 0.35);
      } },
    onion: { h: 0.8, inner: "#F7EEF0", core: "#E8C8D8", prof: function (u) { return Math.sqrt(Math.max(0.05, 1 - Math.pow(u * 2, 2))); },
      draw: function (g, L) {
        var R = L * 0.4;
        g.strokeStyle = "#C9A27A"; g.lineWidth = L * 0.008; for (var i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-R * 0.95, 0); g.lineTo(-R * 1.18, (i - 2.5) * R * 0.1); g.stroke(); }
        g.fillStyle = radial(g, 0, 0, R, "#C2669A", "#6E2550"); ell(g, 0, 0, R, R * 0.95); g.fill();
        g.fillStyle = "#8E3A68"; g.beginPath(); g.moveTo(R * 0.9, -R * 0.12); g.quadraticCurveTo(R * 1.3, 0, R * 0.9, R * 0.12); g.fill();
        g.strokeStyle = "rgba(255,200,230,.35)"; g.lineWidth = L * 0.008;
        for (i = 1; i < 6; i++) { var k = i / 6; g.beginPath(); g.ellipse(0, 0, R, R * 0.95 * Math.abs(Math.cos(k * Math.PI)) + 0.1, 0, -Math.PI / 2, Math.PI / 2, k > 0.5); g.stroke(); }
        gloss(g, -R * 0.35, -R * 0.45, R * 0.35, R * 0.18, 0.45);
      } },
    tomato: { h: 0.82, inner: "#F06C50", core: "#F6A080", prof: function (u) { return Math.sqrt(Math.max(0.05, 1 - Math.pow(u * 2, 2))); },
      draw: function (g, L) {
        var R = L * 0.41;
        g.fillStyle = radial(g, 0, 0, R, "#FF7A5A", "#B9241A"); ell(g, 0, 0, R, R * 0.96); g.fill();
        g.strokeStyle = "rgba(140,20,10,.3)"; g.lineWidth = L * 0.008;
        for (var i = 0; i < 5; i++) { g.beginPath(); g.ellipse(0, 0, R * (0.3 + i * 0.12), R * 0.96, 0, -0.5, 0.5); g.stroke(); }
        g.fillStyle = "#3F8A34"; for (i = 0; i < 5; i++) { g.save(); g.rotate(i / 5 * TAU); g.translate(R * 0.14, 0); leafPath(g, R * 0.32, R * 0.14); g.fill(); g.restore(); }
        g.fillStyle = "#6B5A2A"; ell(g, 0, 0, R * 0.05, R * 0.05); g.fill();
        gloss(g, -R * 0.38, -R * 0.42, R * 0.32, R * 0.2, 0.6);
      } },
    broccoli: { h: 0.75, inner: "#B6D88A", core: "#9CC86A", prof: function () { return 0.9; },
      draw: function (g, L) {
        g.fillStyle = "#9CC46A"; rrect(g, L * 0.05, -L * 0.08, L * 0.42, L * 0.16, L * 0.06); g.fill();
        g.strokeStyle = "rgba(90,140,60,.6)"; g.lineWidth = L * 0.01; g.beginPath(); g.moveTo(L * 0.1, 0); g.lineTo(L * 0.44, 0); g.stroke();
        var pts = [[-0.15, 0, 0.2], [-0.3, -0.18, 0.16], [-0.3, 0.18, 0.16], [-0.05, -0.2, 0.15], [-0.05, 0.2, 0.15], [-0.4, 0, 0.13], [0.06, 0, 0.13], [-0.18, -0.3, 0.1], [-0.18, 0.3, 0.1]];
        pts.forEach(function (p) { g.fillStyle = radial(g, p[0] * L, p[1] * L, p[2] * L, "#62A84E", "#225824"); ell(g, p[0] * L, p[1] * L, p[2] * L, p[2] * L); g.fill(); });
        g.fillStyle = "rgba(170,220,130,.5)"; pts.forEach(function (p) { ell(g, (p[0] - 0.04) * L, (p[1] - 0.04) * L, p[2] * L * 0.3, p[2] * L * 0.22); g.fill(); });
      } },
    spinach: { h: 0.55, inner: "#3F8A3A", core: "#5FA04C", prof: function () { return 0.8; },
      draw: function (g, L) {
        var rr = seeded(9);
        for (var i = 0; i < 6; i++) {
          g.save(); g.translate(-L * 0.05 + (rr() - 0.5) * L * 0.2, (i - 2.5) * L * 0.08); g.rotate((i - 2.5) * 0.14);
          g.strokeStyle = "#8BBF5E"; g.lineWidth = L * 0.014; g.beginPath(); g.moveTo(L * 0.1, 0); g.lineTo(L * 0.48, 0); g.stroke();
          g.fillStyle = i % 2 ? "#2D6A2F" : "#357A35"; leafPath(g, L * 0.62, L * 0.17); g.translate(-L * 0.18, 0); g.fill();
          g.strokeStyle = "rgba(170,220,140,.6)"; g.lineWidth = L * 0.008; g.beginPath(); g.moveTo(-L * 0.28, 0); g.lineTo(L * 0.3, 0); g.stroke();
          g.restore();
        }
      } },
    garlic: { h: 0.72, inner: "#FBF5E4", core: "#EFE3C0", prof: function (u) { return Math.sqrt(Math.max(0.05, 1 - Math.pow(u * 2, 2))); },
      draw: function (g, L) {
        var R = L * 0.38;
        g.fillStyle = radial(g, 0, 0, R, "#FFFDF6", "#D8C9A6"); g.beginPath(); g.moveTo(R * 1.25, 0); g.quadraticCurveTo(R * 0.7, -R, -R * 0.4, -R * 0.9); g.quadraticCurveTo(-R * 1.1, -R * 0.5, -R, 0); g.quadraticCurveTo(-R * 1.1, R * 0.5, -R * 0.4, R * 0.9); g.quadraticCurveTo(R * 0.7, R, R * 1.25, 0); g.fill();
        g.strokeStyle = "rgba(170,140,100,.5)"; g.lineWidth = L * 0.01;
        [-0.5, -0.15, 0.2, 0.55].forEach(function (k) { g.beginPath(); g.moveTo(-R * 0.9, k * R * 0.6); g.quadraticCurveTo(0, k * R * 1.3, R * 1.15, 0); g.stroke(); });
        g.strokeStyle = "#BFAE88"; for (var i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-R, 0); g.lineTo(-R * 1.2, (i - 2) * R * 0.12); g.stroke(); }
        gloss(g, -R * 0.2, -R * 0.4, R * 0.4, R * 0.18, 0.6);
      } },
    redPepper: { h: 0.7, inner: "#F25A48", core: "#F6EEDC", prof: function (u) { return clamp(1.05 - Math.abs(u) * 1.2, 0.2, 1); },
      draw: function (g, L) {
        var R = L * 0.38;
        g.fillStyle = "#3F7D30"; rrect(g, R * 0.85, -R * 0.12, R * 0.4, R * 0.24, R * 0.1); g.fill();
        g.fillStyle = radial(g, 0, 0, R * 1.05, "#FF6A50", "#A8180F");
        g.beginPath(); g.moveTo(R, -R * 0.4); g.bezierCurveTo(R * 1.05, -R * 1.05, -R * 0.4, -R * 1.05, -R * 0.95, -R * 0.45);
        g.quadraticCurveTo(-R * 1.15, 0, -R * 0.95, R * 0.45); g.bezierCurveTo(-R * 0.4, R * 1.05, R * 1.05, R * 1.05, R, R * 0.4); g.quadraticCurveTo(R * 1.1, 0, R, -R * 0.4); g.fill();
        g.strokeStyle = "rgba(120,10,5,.35)"; g.lineWidth = L * 0.012; g.beginPath(); g.moveTo(-R * 0.9, -R * 0.15); g.quadraticCurveTo(0, -R * 0.3, R * 0.95, -R * 0.1); g.moveTo(-R * 0.9, R * 0.2); g.quadraticCurveTo(0, R * 0.32, R * 0.95, R * 0.12); g.stroke();
        gloss(g, -R * 0.1, -R * 0.55, R * 0.55, R * 0.13, 0.7);
      } },
    loomi: { h: 0.7, inner: "#7A4A22", core: "#B4783E", prof: function (u) { return Math.sqrt(Math.max(0.05, 1 - Math.pow(u * 2, 2))); },
      draw: function (g, L) {
        var R = L * 0.35;
        g.fillStyle = radial(g, 0, 0, R, "#8A5A2C", "#3A2010"); ell(g, 0, 0, R, R * 0.96); g.fill();
        g.strokeStyle = "rgba(30,15,5,.45)"; g.lineWidth = L * 0.01; var rr = seeded(3);
        for (var i = 0; i < 9; i++) { g.beginPath(); var a = rr() * TAU; g.arc(0, 0, R * (0.3 + rr() * 0.6), a, a + 0.8); g.stroke(); }
        gloss(g, -R * 0.35, -R * 0.4, R * 0.3, R * 0.16, 0.3);
      } }
  };

  /* حاويات السوائل والتوابل */
  function drawJug(g, s, liquid, glass, tilt) {
    var w = s * 0.62, h = s * 0.78;
    g.save(); g.rotate(tilt || 0);
    g.fillStyle = "rgba(0,0,0,.12)"; ell(g, s * 0.05, h * 0.52, w * 0.55, s * 0.08); g.fill();
    g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w * 0.44, h / 2); g.lineTo(-w * 0.44, h / 2); g.closePath();
    if (glass) {
      g.fillStyle = "rgba(225,240,245,.55)"; g.fill();
      g.save(); g.clip(); g.fillStyle = liquid; g.fillRect(-w, -h * 0.15, w * 2, h); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(-w, -h * 0.17, w * 2, h * 0.04); g.restore();
      g.strokeStyle = "rgba(120,150,160,.8)"; g.lineWidth = s * 0.03; g.stroke();
    } else {
      var gr = g.createLinearGradient(-w / 2, 0, w / 2, 0); gr.addColorStop(0, "#FFFFFF"); gr.addColorStop(0.6, "#F1ECE4"); gr.addColorStop(1, "#D7CFC2");
      g.fillStyle = gr; g.fill(); g.strokeStyle = "rgba(140,120,100,.5)"; g.lineWidth = s * 0.025; g.stroke();
      g.fillStyle = "#4A7C59"; g.fillRect(-w * 0.47, h * 0.12, w * 0.94, h * 0.08);
      g.fillStyle = liquid; ell(g, 0, -h / 2 + s * 0.03, w * 0.42, s * 0.06); g.fill();
    }
    g.beginPath(); g.moveTo(w / 2, -h / 2); g.quadraticCurveTo(w * 0.62, -h * 0.58, w * 0.72, -h * 0.6); g.lineTo(w * 0.5, -h * 0.4); g.closePath(); g.fillStyle = glass ? "rgba(200,225,235,.8)" : "#EEE7DC"; g.fill();
    g.strokeStyle = glass ? "rgba(120,150,160,.8)" : "#D7CFC2"; g.lineWidth = s * 0.07; g.beginPath(); g.moveTo(-w / 2, -h * 0.3); g.bezierCurveTo(-w * 0.95, -h * 0.3, -w * 0.95, h * 0.25, -w * 0.46, h * 0.25); g.stroke();
    gloss(g, -w * 0.2, -h * 0.1, w * 0.1, h * 0.3, 0.5);
    g.restore();
  }
  function drawBottle(g, s, liquid, tilt) {
    var w = s * 0.36, h = s * 0.82;
    g.save(); g.rotate(tilt || 0);
    g.fillStyle = "rgba(0,0,0,.12)"; ell(g, s * 0.04, h * 0.5, w * 0.7, s * 0.07); g.fill();
    rrect(g, -w / 2, -h * 0.2, w, h * 0.7, w * 0.25); g.fillStyle = liquid; g.fill();
    g.beginPath(); g.moveTo(-w / 2, -h * 0.1); g.quadraticCurveTo(-w / 2, -h * 0.32, -w * 0.18, -h * 0.36); g.lineTo(-w * 0.18, -h / 2); g.lineTo(w * 0.18, -h / 2); g.lineTo(w * 0.18, -h * 0.36); g.quadraticCurveTo(w / 2, -h * 0.32, w / 2, -h * 0.1); g.closePath();
    g.fillStyle = "rgba(230,215,150,.6)"; g.fill();
    g.fillStyle = "#2F5740"; g.fillRect(-w * 0.2, -h * 0.56, w * 0.4, h * 0.1);
    g.fillStyle = "#FAF6F0"; rrect(g, -w * 0.42, h * 0.02, w * 0.84, h * 0.24, 3); g.fill();
    g.fillStyle = "#4A7C59"; ell(g, 0, h * 0.14, w * 0.18, w * 0.12); g.fill();
    gloss(g, -w * 0.25, h * 0.0, w * 0.08, h * 0.25, 0.6);
    g.restore();
  }
  function drawSpiceJar(g, s, powder, tilt) {
    var w = s * 0.5, h = s * 0.6;
    g.save(); g.rotate(tilt || 0);
    g.fillStyle = "rgba(0,0,0,.12)"; ell(g, s * 0.04, h * 0.55, w * 0.65, s * 0.07); g.fill();
    rrect(g, -w / 2, -h * 0.25, w, h * 0.75, w * 0.18); g.fillStyle = "rgba(235,245,248,.6)"; g.fill();
    g.save(); rrect(g, -w / 2, -h * 0.25, w, h * 0.75, w * 0.18); g.clip(); g.fillStyle = powder; g.fillRect(-w, -h * 0.05, w * 2, h); 
    g.fillStyle = "rgba(255,255,255,.18)"; for (var i = 0; i < 12; i++) { ell(g, (i % 4 - 1.5) * w * 0.22, h * 0.05 + Math.floor(i / 4) * h * 0.13, w * 0.04, w * 0.03); g.fill(); }
    g.restore();
    g.strokeStyle = "rgba(120,140,150,.7)"; g.lineWidth = s * 0.02; rrect(g, -w / 2, -h * 0.25, w, h * 0.75, w * 0.18); g.stroke();
    var gr = g.createLinearGradient(-w / 2, 0, w / 2, 0); gr.addColorStop(0, "#C27A3E"); gr.addColorStop(0.5, "#F0B27A"); gr.addColorStop(1, "#8A4A25");
    g.fillStyle = gr; rrect(g, -w * 0.55, -h * 0.47, w * 1.1, h * 0.24, 4); g.fill();
    g.fillStyle = "rgba(60,30,10,.35)"; for (i = 0; i < 4; i++) { ell(g, (i - 1.5) * w * 0.25, -h * 0.35, w * 0.04, w * 0.04); g.fill(); }
    gloss(g, -w * 0.25, h * 0.1, w * 0.06, h * 0.2, 0.6);
    g.restore();
  }
  function drawGheeJar(g, s) {
    var w = s * 0.62, h = s * 0.55;
    g.fillStyle = "rgba(0,0,0,.12)"; ell(g, s * 0.04, h * 0.55, w * 0.6, s * 0.07); g.fill();
    rrect(g, -w / 2, -h * 0.3, w, h * 0.8, w * 0.16); g.fillStyle = "rgba(240,248,250,.6)"; g.fill();
    g.save(); rrect(g, -w / 2, -h * 0.3, w, h * 0.8, w * 0.16); g.clip(); g.fillStyle = "#F2C14E"; g.fillRect(-w, -h * 0.1, w * 2, h); g.restore();
    g.strokeStyle = "rgba(120,140,150,.7)"; g.lineWidth = s * 0.02; rrect(g, -w / 2, -h * 0.3, w, h * 0.8, w * 0.16); g.stroke();
    g.fillStyle = "#C9473A"; rrect(g, -w * 0.55, -h * 0.5, w * 1.1, h * 0.24, 5); g.fill();
    g.fillStyle = "#FAF6F0"; for (var i = 0; i < 5; i++) { ell(g, (i - 2) * w * 0.2, -h * 0.38, w * 0.05, w * 0.05); g.fill(); }
    gloss(g, -w * 0.25, h * 0.05, w * 0.07, h * 0.22, 0.6);
  }
  function drawDish(g, r, glaze) {
    g.fillStyle = "rgba(60,35,20,.18)"; ell(g, r * 0.06, r * 0.12, r * 1.02, r * 0.9); g.fill();
    g.fillStyle = radial(g, 0, 0, r, "#FFFFFF", glaze || "#E7DED1", -r * 0.3, -r * 0.4); ell(g, 0, 0, r, r * 0.88); g.fill();
    g.strokeStyle = "rgba(74,124,89,.55)"; g.lineWidth = r * 0.05; ell(g, 0, 0, r * 0.9, r * 0.79); g.stroke();
    g.fillStyle = radial(g, 0, 0, r * 0.75, "#FBF8F3", "#E9E1D5", r * 0.1, r * 0.15); ell(g, 0, r * 0.03, r * 0.74, r * 0.64); g.fill();
  }

  /* ================= الوصفات الأربع من الكتاب ================= */
  var HEAT_NAMES = ["إيقاف", "هادئة", "متوسطة", "عالية"];
  var RECIPES = [
    { id: "lentil", name: "حساء العدس بالخضروات", short: "حساء العدس", page: 92, vessel: "pot", heat: 1, gentle: true,
      prep: [
        { id: "carrot", whole: "carrot", name: "جزر", cuts: 5, piece: "carrotRound", n: 8, len: 250 },
        { id: "potato", whole: "potato", name: "بطاطس", cuts: 4, piece: "potatoCube", n: 7, len: 170 },
        { id: "onion", whole: "onion", name: "بصل", cuts: 4, piece: "onionSlice", n: 6, len: 150 },
        { id: "tomato", whole: "tomato", name: "طماطم", cuts: 3, piece: "tomatoChunk", n: 6, len: 150 }
      ],
      add: [
        { id: "water", name: "ماء / مرق", kind: "liquid", cont: "jug", liq: [205, 228, 232], c: [222, 216, 196], w: 0.4, op: 0.28, level: 0.56 },
        { id: "oil", name: "زيت زيتون", kind: "liquid", cont: "bottle", liq: [214, 178, 60], c: [222, 184, 80], w: 0.12, op: 0.06, level: 0.04 },
        { id: "lentils", name: "عدس أحمر", kind: "solid", piece: "lentilRed", n: 34, size: 9, sink: true, c: [230, 118, 50], w: 2.4, op: 0.42 },
        { id: "carrot", name: "جزر مقطّع", kind: "solid", prep: true, piece: "carrotRound", n: 8, size: 26, c: [238, 140, 60], w: 0.35, op: 0.05 },
        { id: "potato", name: "بطاطس مكعبات", kind: "solid", prep: true, piece: "potatoCube", n: 7, size: 24, c: [236, 214, 168], w: 0.3, op: 0.08 },
        { id: "onion", name: "بصل مقطّع", kind: "solid", prep: true, piece: "onionSlice", n: 6, size: 24, c: [240, 222, 196], w: 0.15, op: 0.03 },
        { id: "tomato", name: "طماطم", kind: "solid", prep: true, piece: "tomatoChunk", n: 6, size: 22, c: [214, 76, 48], w: 0.5, op: 0.06 },
        { id: "cumin", name: "كمون", kind: "spice", powder: "#9A6A35", c: [150, 100, 50], w: 0.25, op: 0.06 },
        { id: "turmeric", name: "كركم", kind: "spice", powder: "#E8A915", c: [232, 168, 30], w: 0.5, op: 0.05 }
      ],
      tint: [236, 128, 40], dish: "bowl",
      garnish: [{ id: "parsley", name: "بقدونس", piece: "parsleyBit" }, { id: "lemon", name: "ليمون", piece: "lemonWedge" }, { id: "crouton", name: "خبز محمّص", piece: "crouton" }],
      nut: { kcal: 230, rows: [["البروتين", "12 غ"], ["الألياف", "9 غ"], ["الحديد", "3.5 ملغ"], ["فيتامين أ", "من الجزر"]] },
      health: "العدس مصدر نباتي غني بالبروتين والحديد والألياف، وإضافة الليمون (فيتامين ج) تساعد على امتصاص الحديد.",
      safety: "الغسيل يجب أن يتم قبل التقطيع وليس بعده حتى لا يُفقد جزء من الفيتامينات والأملاح المعدنية."
    },
    { id: "chicken", name: "صدور الدجاج المحشية", short: "دجاج محشي", page: 66, vessel: "skillet", heat: 3, gentle: false,
      prep: [
        { id: "spinach", whole: "spinach", name: "سبانخ", cuts: 4, piece: "spinachBit", n: 9, len: 220 },
        { id: "pepper", whole: "redPepper", name: "فلفل ملوّن", cuts: 4, piece: "pepperDice", n: 9, len: 160 },
        { id: "garlic", whole: "garlic", name: "ثوم", cuts: 3, piece: "garlicMince", n: 8, len: 120 }
      ],
      add: [
        { id: "oil", name: "زيت زيتون", kind: "liquid", cont: "bottle", liq: [214, 178, 60], c: [226, 182, 70], w: 1, op: 0.5, level: 0.16 },
        { id: "garlic", name: "ثوم مفروم", kind: "solid", prep: true, piece: "garlicMince", n: 8, size: 10, c: [240, 220, 170], w: 0.1, op: 0 },
        { id: "spice", name: "بهارات وفلفل", kind: "spice", powder: "#A0552A", c: [190, 120, 50], w: 0.15, op: 0 },
        { id: "breast", name: "صدور محشية", kind: "breast", n: 2, size: 120, c: [226, 182, 70], w: 0, op: 0 }
      ],
      tint: [214, 160, 64], dish: "plate",
      garnish: [{ id: "lemon", name: "ليمون", piece: "lemonWedge" }, { id: "parsley", name: "بقدونس", piece: "parsleyBit" }, { id: "pepper", name: "فلفل ملوّن", piece: "pepperDice" }],
      nut: { kcal: 320, rows: [["البروتين", "34 غ"], ["الدهون", "14 غ"], ["الحديد", "من السبانخ"], ["فيتامين ج", "من الفلفل"]] },
      health: "الدجاج مصدر ممتاز للبروتين، والحشوة بالخضروات تضيف الألياف والفيتامينات دون دهون زائدة.",
      safety: "يُغسل الدجاج والخضروات جيداً قبل التحضير، ويجب أن ينضج الدجاج تماماً (يمكن إدخاله الفرن على 180 درجة لمدة 20–25 دقيقة)."
    },
    { id: "milksoup", name: "شوربة الخضروات بالحليب", short: "شوربة الحليب", page: 78, vessel: "pot", heat: 2, gentle: false,
      prep: [
        { id: "zucchini", whole: "zucchini", name: "كوسا", cuts: 5, piece: "zucchiniCoin", n: 8, len: 250 },
        { id: "carrot", whole: "carrot", name: "جزر", cuts: 4, piece: "carrotDice", n: 8, len: 230 },
        { id: "broccoli", whole: "broccoli", name: "بروكلي", cuts: 3, piece: "broccoliFloret", n: 5, len: 170 }
      ],
      add: [
        { id: "butter", name: "زبدة", kind: "solid", piece: "butterPat", n: 1, size: 40, melt: true, c: [240, 204, 96], w: 0.25, op: 0.06 },
        { id: "broth", name: "مرق خضار", kind: "liquid", cont: "jug", liq: [228, 214, 170], c: [232, 220, 180], w: 0.6, op: 0.3, level: 0.38 },
        { id: "carrot", name: "جزر مكعبات", kind: "solid", prep: true, piece: "carrotDice", n: 8, size: 20, c: [238, 140, 60], w: 0.15, op: 0.02 },
        { id: "zucchini", name: "كوسا شرائح", kind: "solid", prep: true, piece: "zucchiniCoin", n: 8, size: 26, c: [180, 200, 120], w: 0.1, op: 0.02 },
        { id: "broccoli", name: "بروكلي", kind: "solid", prep: true, piece: "broccoliFloret", n: 5, size: 30, c: [110, 160, 80], w: 0.08, op: 0.02 },
        { id: "peas", name: "بازلاء", kind: "solid", piece: "pea", n: 14, size: 11, c: [120, 180, 70], w: 0.05, op: 0.01 },
        { id: "milk", name: "حليب دافئ", kind: "liquid", cont: "pitcher", liq: [250, 246, 234], c: [252, 242, 220], w: 3.2, op: 0.62, level: 0.3 },
        { id: "salt", name: "ملح", kind: "spice", powder: "#F4F4F2", c: [245, 245, 240], w: 0.03, op: 0 },
        { id: "wpepper", name: "فلفل أبيض", kind: "spice", powder: "#D9CDB0", c: [220, 205, 175], w: 0.05, op: 0 }
      ],
      tint: [250, 234, 196], dish: "bowl",
      garnish: [{ id: "parsley", name: "بقدونس", piece: "parsleyBit" }, { id: "crouton", name: "خبز محمّص", piece: "crouton" }, { id: "cheese", name: "جبن مبشور", piece: "cheeseShred" }],
      nut: { kcal: 190, rows: [["الكالسيوم", "250 ملغ"], ["البروتين", "8 غ"], ["فيتامين أ", "من الجزر"], ["فيتامين د", "من الحليب"]] },
      health: "الحليب مصدر مهم للكالسيوم والبروتين لبناء العظام والأسنان، والخضروات تضيف الألياف والفيتامينات.",
      safety: "تُطهى الشوربة على نار متوسطة مع التحريك المستمر حتى لا يلتصق الحليب أو يفور، وتُقدَّم ساخنة."
    },
    { id: "maadas", name: "المعدس الكويتي", short: "المعدس", page: 72, vessel: "pot", heat: 2, gentle: true, absorb: true,
      prep: [
        { id: "onion", whole: "onion", name: "بصل للحمسة", cuts: 5, piece: "onionStrip", n: 10, len: 160 },
        { id: "loomi", whole: "loomi", name: "لومي", cuts: 2, piece: "loomiHalf", n: 3, len: 110 }
      ],
      add: [
        { id: "ghee", name: "سمن أو زيت", kind: "liquid", cont: "ghee", liq: [236, 190, 70], c: [236, 190, 70], w: 0.8, op: 0.45, level: 0.12 },
        { id: "onion", name: "بصل (حمسة)", kind: "solid", prep: true, piece: "onionStrip", n: 10, size: 30, caramel: true, c: [200, 140, 70], w: 0.2, op: 0.04 },
        { id: "lentils", name: "عدس أصفر", kind: "solid", piece: "lentilBrown", n: 30, size: 9, sink: true, c: [196, 140, 60], w: 1, op: 0.3 },
        { id: "rice", name: "أرز بسمتي", kind: "solid", piece: "riceGrain", n: 46, size: 11, sink: true, c: [245, 236, 210], w: 0.8, op: 0.3 },
        { id: "water", name: "ماء", kind: "liquid", cont: "jug", liq: [205, 228, 232], c: [222, 214, 190], w: 0.35, op: 0.2, level: 0.5 },
        { id: "bhar", name: "بهارات كويتية", kind: "spice", powder: "#8E3E22", c: [160, 74, 40], w: 0.45, op: 0.08 },
        { id: "turmeric", name: "كركم", kind: "spice", powder: "#E8A915", c: [232, 168, 30], w: 0.8, op: 0.06 },
        { id: "loomi", name: "لومي", kind: "solid", prep: true, piece: "loomiHalf", n: 3, size: 26, c: [130, 86, 40], w: 0.12, op: 0.02 }
      ],
      tint: [228, 170, 50], dish: "plate",
      garnish: [{ id: "crispy", name: "بصل محمّر", piece: "crispyOnion" }, { id: "parsley", name: "بقدونس", piece: "parsleyBit" }, { id: "lemon", name: "ليمون", piece: "lemonWedge" }],
      nut: { kcal: 380, rows: [["البروتين", "14 غ"], ["الكربوهيدرات", "62 غ"], ["الألياف", "8 غ"], ["الحديد", "من العدس"]] },
      health: "اجتماع الأرز مع العدس يكمّل البروتين النباتي، والتزيين بالبصل المحمّر يكون بكمية معتدلة لتقليل الدهون.",
      safety: "يُغسل الأرز والعدس جيداً قبل الطهي، ويُقلَّب المعدس برفق بشوكة للمحافظة على حبات الأرز."
    }
  ];
  function recipeById(id) { for (var i = 0; i < RECIPES.length; i++) if (RECIPES[i].id === id) return RECIPES[i]; return null; }

  /* ================= حالة المحاكاة ================= */
  var ST = null;
  var spriteCache = {};
  function spr(type, s, v) {
    var K = ST.dpr * ST.sc;
    var vq = v == null ? 0 : Math.round(clamp(v, 0, 1.6) * 10) / 10;
    var key = type + "|" + Math.round(s * K) + "|" + vq;
    var c = spriteCache[key];
    if (c) return c;
    var S = s * 1.6, px = Math.max(4, Math.ceil(S * K));
    c = document.createElement("canvas"); c.width = px; c.height = px;
    var g = c.getContext("2d"); g.scale(px / S, px / S); g.translate(S / 2, S / 2);
    if (ART[type]) ART[type](g, s, vq);
    c._S = S; spriteCache[key] = c;
    return c;
  }
  function drawSpr(g, type, x, y, s, rot, v, alpha, sy) {
    var c = spr(type, s, v);
    g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sy != null) g.scale(1, sy);
    if (alpha != null) g.globalAlpha *= alpha;
    g.drawImage(c, -c._S / 2, -c._S / 2, c._S, c._S); g.restore();
  }
  function steamSprite() {
    if (spriteCache.steam) return spriteCache.steam;
    var c = document.createElement("canvas"); c.width = c.height = 128; var g = c.getContext("2d");
    var gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,.85)"); gr.addColorStop(0.4, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); spriteCache.steam = c; return c;
  }

  /* ---------- الخلفية: سطح خشبي مشمس ---------- */
  function buildBg() {
    var W = ST.W, H = ST.H, d = ST.dpr;
    var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(W * d)); c.height = Math.max(1, Math.round(H * d));
    var g = c.getContext("2d"); g.scale(d, d);
    var rr = seeded(42);
    var gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#E6BA80"); gr.addColorStop(1, "#C98F55");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    var bh = clamp(H * 0.07, 22, 52);
    var ph = clamp(H / 6.5, 64, 130), y0 = bh;
    for (var y = y0, k = 0; y < H; y += ph, k++) {
      g.fillStyle = k % 2 ? "rgba(255,240,215,.07)" : "rgba(120,70,30,.06)"; g.fillRect(0, y, W, ph);
      for (var i = 0; i < 26; i++) {
        var yy = y + rr() * ph, amp = 1 + rr() * 4, fr = 0.002 + rr() * 0.006, ph0 = rr() * 10;
        g.strokeStyle = "rgba(" + (110 + rr() * 30 | 0) + "," + (62 + rr() * 20 | 0) + ",28," + (0.06 + rr() * 0.14).toFixed(3) + ")";
        g.lineWidth = 0.6 + rr() * 1.6; g.beginPath();
        for (var x = -10; x <= W + 10; x += 14) { var yv = yy + Math.sin(x * fr + ph0) * amp + Math.sin(x * fr * 3.1 + ph0) * amp * 0.3; if (x < 0) g.moveTo(x, yv); else g.lineTo(x, yv); }
        g.stroke();
      }
      if (rr() < 0.7) {
        var kx = rr() * W, ky = y + ph * (0.3 + rr() * 0.4);
        for (var j = 5; j > 0; j--) { g.strokeStyle = "rgba(110,60,25," + (0.05 + j * 0.025) + ")"; g.lineWidth = 1.2; ell(g, kx, ky, 4 + j * 5, 2 + j * 1.6); g.stroke(); }
        g.fillStyle = "rgba(100,55,20,.35)"; ell(g, kx, ky, 4, 2); g.fill();
      }
      g.fillStyle = "rgba(90,50,20,.32)"; g.fillRect(0, y, W, 1.4);
      g.fillStyle = "rgba(255,235,200,.25)"; g.fillRect(0, y + 1.4, W, 1);
    }
    /* شريط البلاط */
    g.fillStyle = "#D9CFBE"; g.fillRect(0, 0, W, bh);
    var ts = bh * 0.92, cols = Math.ceil(W / ts) + 1;
    for (i = 0; i < cols; i++) {
      var tx = i * ts + 1.5, sage = i % 4 === 1;
      var tg = g.createLinearGradient(tx, 0, tx + ts, bh);
      tg.addColorStop(0, sage ? "#B9D0B3" : "#FBF6EA"); tg.addColorStop(1, sage ? "#94B38F" : "#EDE3D0");
      g.fillStyle = tg; rrect(g, tx, 1.5, ts - 3, bh - 5, 3); g.fill();
      if (sage) { g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 1.2; ell(g, tx + ts / 2 - 1.5, bh / 2 - 1, ts * 0.22, ts * 0.22); g.stroke(); }
    }
    var lip = g.createLinearGradient(0, bh - 4, 0, bh + 16); lip.addColorStop(0, "rgba(60,35,15,.45)"); lip.addColorStop(1, "rgba(60,35,15,0)");
    g.fillStyle = lip; g.fillRect(0, bh - 4, W, 20);
    g.fillStyle = "#8A5A33"; g.fillRect(0, bh - 4, W, 4);
    /* ضوء النافذة وأشعة الشمس */
    var sun = g.createRadialGradient(W * 0.88, -H * 0.15, 10, W * 0.88, -H * 0.15, Math.max(W, H) * 1.05);
    sun.addColorStop(0, "rgba(255,240,200,.42)"); sun.addColorStop(0.5, "rgba(255,232,190,.14)"); sun.addColorStop(1, "rgba(255,230,190,0)");
    g.fillStyle = sun; g.fillRect(0, 0, W, H);
    g.save(); g.globalCompositeOperation = "screen";
    var beams = [[0.62, 0.11], [0.78, 0.07], [0.92, 0.13], [1.08, 0.06]];
    beams.forEach(function (b, n) {
      var x0 = W * b[0], wd = W * b[1] + 30;
      var bgd = g.createLinearGradient(x0, 0, x0 - H * 0.9, H);
      bgd.addColorStop(0, "rgba(255,244,214," + (0.22 - n * 0.02) + ")"); bgd.addColorStop(1, "rgba(255,244,214,0)");
      g.fillStyle = bgd; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + wd, 0); g.lineTo(x0 + wd - H * 0.95, H); g.lineTo(x0 - H * 0.95, H); g.closePath(); g.fill();
    });
    g.restore();
    var vg = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.8);
    vg.addColorStop(0, "rgba(60,30,10,0)"); vg.addColorStop(1, "rgba(60,30,10,.22)");
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    ST.bg = c; ST.bh = bh;
  }

  /* ---------- الأدوات ---------- */
  function drawKnife(g, x, y, rot, s, lift, chop) {
    var bl = 200 * s, bw = 40 * s, hl = 110 * s;
    g.save(); g.translate(x, y); g.rotate(rot || 0);
    var so = 4 + (lift || 0) * 12 - (chop || 0) * 10;
    g.save(); g.translate(so * 0.7, so); g.fillStyle = "rgba(50,25,10,.22)";
    g.beginPath(); g.moveTo(-bw * 0.5, -bl / 2); g.lineTo(bw * 0.5, -bl / 2 + bw * 0.2); g.lineTo(bw * 0.5, bl / 2 + hl); g.lineTo(-bw * 0.4, bl / 2 + hl); g.closePath(); g.fill(); g.restore();
    /* blade: spine on the right (x=+bw/2), edge curve on the left */
    g.beginPath(); g.moveTo(bw * 0.5, bl / 2); g.lineTo(bw * 0.5, -bl / 2 + bw * 0.35);
    g.quadraticCurveTo(bw * 0.45, -bl / 2 - bw * 0.05, bw * 0.15, -bl / 2 - bw * 0.25);
    g.quadraticCurveTo(-bw * 0.45, -bl * 0.25, -bw * 0.5, bl * 0.1); g.lineTo(-bw * 0.5, bl / 2); g.closePath();
    var sg = g.createLinearGradient(-bw / 2, 0, bw / 2, 0);
    sg.addColorStop(0, "#F7FAFC"); sg.addColorStop(0.22, "#C9D1D7"); sg.addColorStop(0.55, "#EEF2F5"); sg.addColorStop(1, "#8F9AA3");
    g.fillStyle = sg; g.fill(); g.strokeStyle = "rgba(70,80,90,.55)"; g.lineWidth = 1.2 * s; g.stroke();
    g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 1.4 * s; g.beginPath(); g.moveTo(-bw * 0.36, bl * 0.42); g.quadraticCurveTo(-bw * 0.34, -bl * 0.2, bw * 0.1, -bl / 2 - bw * 0.12); g.stroke();
    g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(-bw * 0.05, -bl * 0.3, bw * 0.12, bl * 0.75);
    g.fillStyle = "#AAB4BC"; rrect(g, -bw * 0.52, bl / 2 - 2 * s, bw * 1.04, 12 * s, 3 * s); g.fill();
    var hg = g.createLinearGradient(-bw / 2, 0, bw / 2, 0); hg.addColorStop(0, "#4A3A32"); hg.addColorStop(0.5, "#2C221E"); hg.addColorStop(1, "#18120F");
    g.fillStyle = hg; rrect(g, -bw * 0.42, bl / 2 + 9 * s, bw * 0.84, hl - 9 * s, 10 * s); g.fill();
    g.fillStyle = "#DDE3E7"; [0.28, 0.55, 0.82].forEach(function (k) { ell(g, 0, bl / 2 + hl * k, 3.6 * s, 3.6 * s); g.fill(); });
    g.fillStyle = "rgba(255,255,255,.18)"; rrect(g, -bw * 0.3, bl / 2 + 14 * s, bw * 0.15, hl - 24 * s, 4 * s); g.fill();
    g.restore();
  }
  function drawSpoon(g, x, y, ang, s, spatula, liquidCol) {
    var len = 200 * s;
    g.save(); g.translate(x, y); g.rotate(ang);
    g.fillStyle = "rgba(50,25,10,.22)"; rrect(g, 6 * s, -5 * s + 10 * s, len, 12 * s, 6 * s); g.fill();
    var wg = g.createLinearGradient(0, -8 * s, 0, 8 * s); wg.addColorStop(0, "#E9BE83"); wg.addColorStop(0.5, "#C98F52"); wg.addColorStop(1, "#9C6832");
    g.fillStyle = wg; g.beginPath(); g.moveTo(14 * s, -6 * s); g.lineTo(len, -5 * s); g.quadraticCurveTo(len + 8 * s, 0, len, 5 * s); g.lineTo(14 * s, 6 * s); g.closePath(); g.fill();
    g.strokeStyle = "rgba(110,60,20,.35)"; g.lineWidth = 1 * s; for (var i = 0; i < 3; i++) { g.beginPath(); g.moveTo(30 * s, (i - 1) * 2.6 * s); g.quadraticCurveTo(len * 0.6, (i - 1) * 3.2 * s, len - 6 * s, (i - 1) * 2 * s); g.stroke(); }
    g.fillStyle = "#7A4A22"; ell(g, len - 14 * s, 0, 3 * s, 3 * s); g.fill();
    if (spatula) {
      g.fillStyle = wg; rrect(g, -30 * s, -20 * s, 48 * s, 40 * s, 8 * s); g.fill();
      g.strokeStyle = "rgba(110,60,20,.4)"; g.lineWidth = 1.2 * s; rrect(g, -30 * s, -20 * s, 48 * s, 40 * s, 8 * s); g.stroke();
      g.fillStyle = "rgba(255,240,210,.35)"; rrect(g, -26 * s, -16 * s, 20 * s, 8 * s, 4 * s); g.fill();
    } else {
      g.fillStyle = radial(g, 0, 0, 26 * s, "#EBC38C", "#A8723A", -8 * s, -6 * s); ell(g, 0, 0, 26 * s, 18 * s); g.fill();
      g.fillStyle = "rgba(120,70,25,.35)"; ell(g, 2 * s, 1 * s, 18 * s, 11 * s); g.fill();
      if (liquidCol) { g.fillStyle = liquidCol; ell(g, 2 * s, 1 * s, 17 * s, 10 * s); g.fill(); }
      g.fillStyle = "rgba(255,245,220,.5)"; ell(g, -8 * s, -7 * s, 8 * s, 3.5 * s); g.fill();
    }
    g.restore();
  }
  function drawBoard(g, b) {
    g.save();
    g.fillStyle = "rgba(60,30,10,.28)"; rrect(g, b.x - b.w / 2 + 10, b.y - b.h / 2 + 16, b.w, b.h, 26); g.fill();
    g.fillStyle = "#A86F3D"; rrect(g, b.x - b.w / 2, b.y - b.h / 2 + 8, b.w, b.h, 24); g.fill();
    var gr = g.createLinearGradient(b.x - b.w / 2, b.y - b.h / 2, b.x + b.w / 2, b.y + b.h / 2);
    gr.addColorStop(0, "#F2CF9C"); gr.addColorStop(0.5, "#E3B67C"); gr.addColorStop(1, "#D3A266");
    g.fillStyle = gr; rrect(g, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 24); g.fill();
    g.save(); rrect(g, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 24); g.clip();
    var rr = seeded(7);
    for (var i = 0; i < 34; i++) {
      var yy = b.y - b.h / 2 + rr() * b.h; g.strokeStyle = "rgba(150,95,45," + (0.06 + rr() * 0.12).toFixed(3) + ")"; g.lineWidth = 0.7 + rr() * 1.3;
      g.beginPath(); for (var x = b.x - b.w / 2; x <= b.x + b.w / 2 + 10; x += 12) { var yv = yy + Math.sin(x * 0.013 + i) * 2.5; if (x === b.x - b.w / 2) g.moveTo(x, yv); else g.lineTo(x, yv); } g.stroke();
    }
    for (i = 0; i < 14; i++) { g.strokeStyle = "rgba(120,70,30,.08)"; g.lineWidth = 1; var cx = b.x + (rr() - 0.5) * b.w * 0.7, cy = b.y + (rr() - 0.5) * b.h * 0.6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 18 + rr() * 30, cy + (rr() - 0.5) * 4); g.stroke(); }
    var sh = g.createLinearGradient(b.x + b.w / 2, b.y - b.h / 2, b.x - b.w / 3, b.y + b.h / 2); sh.addColorStop(0, "rgba(255,250,230,.35)"); sh.addColorStop(0.5, "rgba(255,250,230,0)");
    g.fillStyle = sh; g.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
    g.restore();
    g.strokeStyle = "rgba(140,90,45,.35)"; g.lineWidth = 3; rrect(g, b.x - b.w / 2 + 14, b.y - b.h / 2 + 14, b.w - 28, b.h - 28, 16); g.stroke();
    g.strokeStyle = "rgba(255,240,210,.35)"; g.lineWidth = 1.2; rrect(g, b.x - b.w / 2 + 16, b.y - b.h / 2 + 16, b.w - 32, b.h - 32, 14); g.stroke();
    g.fillStyle = "#8A5A33"; ell(g, b.x - b.w / 2 + 28, b.y - b.h / 2 + 28, 8, 8); g.fill();
    g.fillStyle = "rgba(255,230,200,.35)"; ell(g, b.x - b.w / 2 + 27, b.y - b.h / 2 + 27, 4, 4); g.fill();
    g.restore();
  }
  function label(g, text, x, y, size, opt) {
    opt = opt || {};
    g.save(); g.direction = "rtl"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = (opt.weight || 700) + " " + size + "px " + FONT;
    var w = g.measureText(text).width + size * 1.1, h = size * 1.7;
    if (opt.pill !== false) {
      g.fillStyle = opt.bg || "rgba(250,246,240,.94)"; rrect(g, x - w / 2, y - h / 2, w, h, h / 2); g.fill();
      if (opt.border) { g.strokeStyle = opt.border; g.lineWidth = 1.5; g.stroke(); }
    }
    g.fillStyle = opt.color || "#2C221E"; g.fillText(text, x, y + size * 0.06);
    g.restore(); return w;
  }
  function checkBadge(g, x, y, r) {
    g.fillStyle = "#4A7C59"; ell(g, x, y, r, r); g.fill();
    g.strokeStyle = "#fff"; g.lineWidth = r * 0.28; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(x - r * 0.45, y); g.lineTo(x - r * 0.1, y + r * 0.38); g.lineTo(x + r * 0.5, y - r * 0.35); g.stroke();
  }

  /* ================= التخطيط حسب الشاشة ================= */
  function computeLayout() {
    var P = ST.portrait, s = ST.stage, r = ST.r, L = {};
    if (s === 1) {
      var n = r.prep.length, i;
      if (!P) {
        L.V = { w: 1000, h: 600 };
        L.board = { x: 470, y: 268, w: 460, h: 300 };
        L.knife = { x: 805, y: 285, rot: 0.12, s: 1 };
        L.queue = []; for (i = 0; i < n; i++) L.queue.push({ x: 112, y: n === 1 ? 280 : lerp(n > 3 ? 112 : 150, n > 3 ? 448 : 410, i / Math.max(1, n - 1)), r: n > 3 ? 46 : 52 });
        L.dishes = []; for (i = 0; i < n; i++) L.dishes.push({ x: 470 + (i - (n - 1) / 2) * 118, y: 530, r: 46 });
        L.itemScale = 1;
      } else {
        L.V = { w: 400, h: 660 };
        L.board = { x: 200, y: 262, w: 370, h: 250 };
        L.knife = { x: 214, y: 448, rot: -Math.PI / 2 + 0.06, s: 0.78 };
        L.queue = []; for (i = 0; i < n; i++) L.queue.push({ x: 200 + ((n - 1) / 2 - i) * 92, y: 74, r: 40 });
        L.dishes = []; for (i = 0; i < n; i++) L.dishes.push({ x: 200 + ((n - 1) / 2 - i) * 94, y: 574, r: 42 });
        L.itemScale = 0.8;
      }
    } else if (s === 2) {
      var m = r.add.length, cells = [], j;
      if (!P) {
        L.V = { w: 1000, h: 600 };
        L.pot = { cx: 440, cy: 280, rx: 200, ry: 146, D: r.vessel === "skillet" ? 16 : 58 };
        var rows = Math.ceil(m / 2), ch = Math.min(104, 520 / rows);
        for (j = 0; j < m; j++) cells.push({ x: j % 2 ? 812 : 920, y: 300 - (rows - 1) * ch / 2 + Math.floor(j / 2) * ch, w: 102, h: ch - 6 });
        L.tray = { x: 758, y: 300 - rows * ch / 2 - 10, w: 222, h: rows * ch + 14 };
        L.spoon = { x: 150, y: 320, ang: -1.15, s: 0.95 };
        L.knob = { x: 112, y: 482, r: 38 };
        L.gauge = { x: 112, y: 120, r: 50 };
        L.pieceScale = 1;
      } else {
        L.V = { w: 400, h: 660 };
        L.pot = { cx: 200, cy: 178, rx: 150, ry: 104, D: r.vessel === "skillet" ? 12 : 42 };
        var rows2 = Math.ceil(m / 4), ch2 = Math.min(74, 208 / rows2);
        for (j = 0; j < m; j++) cells.push({ x: 350 - (j % 4) * 100, y: 446 + ch2 / 2 + Math.floor(j / 4) * ch2, w: 96, h: ch2 - 4 });
        L.tray = { x: 4, y: 441, w: 392, h: rows2 * ch2 + 10 };
        L.spoon = { x: 150, y: 386, ang: -0.08, s: 0.72 };
        L.knob = { x: 74, y: 388, r: 26 };
        L.gauge = { x: 340, y: 388, r: 32 };
        L.pieceScale = 0.8;
      }
      L.cells = cells;
    } else {
      var gn = r.garnish.length, k, gc = [];
      if (!P) {
        L.V = { w: 1000, h: 600 };
        L.dish = { cx: 640, cy: 300, rx: 205, ry: 172 };
        for (k = 0; k < gn; k++) gc.push({ x: 912, y: 300 + (k - (gn - 1) / 2) * 140, w: 120, h: 126 });
        L.pieceScale = 1;
      } else {
        L.V = { w: 400, h: 330 };
        L.dish = { cx: 152, cy: 168, rx: 136, ry: 114 };
        for (k = 0; k < gn; k++) gc.push({ x: 342, y: 165 + (k - (gn - 1) / 2) * 98, w: 100, h: 92 });
        L.pieceScale = 0.72;
      }
      L.gcells = gc;
    }
    ST.L = L;
  }
  function resize() {
    if (!ST) return;
    var wrap = ST.wrap, W = Math.max(50, wrap.clientWidth), H = Math.max(50, wrap.clientHeight);
    ST.dpr = Math.min(3, window.devicePixelRatio || 1);
    ST.W = W; ST.H = H;
    ST.portrait = W < 700 || W / H < 0.95;
    ST.root.classList.toggle("narrow", ST.portrait);
    computeLayout();
    var V = ST.L.V;
    ST.sc = Math.min(W / V.w, H / V.h);
    ST.ox = (W - V.w * ST.sc) / 2; ST.oy = (H - V.h * ST.sc) / 2;
    if (ST.stage === 3 && !ST.portrait) { ST.ox = Math.max(ST.ox, W - V.w * ST.sc); }
    ST.cv.width = Math.round(W * ST.dpr); ST.cv.height = Math.round(H * ST.dpr);
    ST.cv.style.width = W + "px"; ST.cv.style.height = H + "px";
    spriteCache = {};
    buildBg();
    if (ST.stage === 2) layoutFloaters();
  }

  /* ================= بداية كل مرحلة ================= */
  function freshRecipeState(r) {
    return {
      prepDone: false, prepSkipped: false, prepIdx: 0,
      cook: null, result: null, serve: null
    };
  }
  function initPrep() {
    var r = ST.r;
    ST.P = {
      items: r.prep.map(function (d, i) { return { def: d, i: i, st: "wait", cuts: [], spread: 1, t: 0, a: 1 }; }),
      cur: -1, knife: { x: 0, y: 0, held: false, back: 0, chop: 0, lastCut: 0 }, dishes: r.prep.map(function () { return { pieces: [], pop: 0 }; }),
      fly: [], wait: 0.45, done: ST.R.prepDone
    };
    if (ST.R.prepDone) { ST.P.items.forEach(function (it, i) { it.st = "done"; fillDish(i); }); }
    var k = ST.L.knife; ST.P.knife.x = k.x; ST.P.knife.y = k.y;
  }
  function fillDish(i) {
    var d = ST.r.prep[i], rr = seeded(i * 31 + 7), arr = ST.P.dishes[i].pieces;
    arr.length = 0;
    for (var k = 0; k < d.n; k++) arr.push({ type: d.piece, dx: (rr() - 0.5) * 1.1, dy: (rr() - 0.5) * 0.8, rot: rr() * TAU });
  }
  function initCook() {
    var r = ST.r;
    if (!ST.R.prepDone) ST.R.prepSkipped = true;
    if (!ST.R.cook) ST.R.cook = {
      used: {}, fl: [], level: 0, levelT: 0, col: [226, 220, 205], op: 0, contents: [], heat: 0, temp: 0, done: 0,
      omega: 0, turns: 0, cookTime: 0, rightTime: 0, overTime: 0, flips: 0, burnt: false, finished: false, sheen: 0,
      pours: [], blots: [], warnT: 0, warn: "", spoon: { held: false, x: 0, y: 0, back: 1 }
    };
    var C = ST.R.cook;
    C.spoon.held = false; C.spoon.back = 1;
    layoutFloaters();
  }
  function layoutFloaters() { /* إعادة حساب المقاسات عند تغيّر الشاشة */
    var C = ST.R && ST.R.cook; if (!C) return;
    var ps = ST.L.pieceScale || 1;
    C.fl.forEach(function (f) { f.s = f.base * ps; });
  }
  function initServe() {
    var R = ST.R;
    if (!R.cook) { initCook(); }
    if (!R.result) R.result = snapshot();
    if (!R.serve) {
      R.serve = { garn: {}, bits: [], fly: [], born: 0 };
      SFX.served();
    }
    var rr = seeded(11);
    ST.dishTex = []; for (var i = 0; i < 140; i++) ST.dishTex.push({ a: rr() * TAU, r: Math.sqrt(rr()) * 0.92, k: rr(), rot: rr() * TAU });
  }
  function snapshot() {
    var C = ST.R.cook, r = ST.r, pieces = [];
    var target = mixc(contentColor(C), r.tint, 0.5);
    var fl = C.fl.filter(function (f) { return !f.sink && !f.gone && f.type !== "breast"; });
    var rr = seeded(5);
    if (!fl.length) r.add.forEach(function (a) { if (a.piece && !a.sink && a.kind === "solid") for (var i = 0; i < Math.min(4, a.n); i++) fl.push({ type: a.piece, base: a.size || 22, cook: 1 }); });
    fl.slice(0, 26).forEach(function (f) { pieces.push({ type: f.type, s: f.base, a: rr() * TAU, r: 0.15 + Math.sqrt(rr()) * 0.7, rot: rr() * TAU, v: f.cook || 0 }); });
    var breasts = C.fl.filter(function (f) { return f.type === "breast"; }).map(function (f) { return Math.min(f.side[0], f.side[1]); });
    return { col: C.op > 0.2 ? mixc(C.col, r.tint, C.done * 0.3) : target, done: C.done, pieces: pieces, breasts: breasts };
  }
  function contentColor(C) {
    var tw = 0, c = [0, 0, 0];
    C.contents.forEach(function (k) { tw += k.w; c[0] += k.c[0] * k.w; c[1] += k.c[1] * k.w; c[2] += k.c[2] * k.w; });
    if (!tw) return [222, 214, 198];
    return [c[0] / tw, c[1] / tw, c[2] / tw];
  }

  /* ================= أدوات مساعدة للقدر ================= */
  function surf() {
    var p = ST.L.pot, C = ST.R.cook, lv = clamp(C.level, 0, 1);
    var sk = ST.r.vessel === "skillet";
    return { cx: p.cx, cy: p.cy + (sk ? 4 : (1 - lv) * p.D * 0.78), rx: p.rx * (sk ? 0.86 : 0.8 + 0.08 * lv), ry: p.ry * (sk ? 0.84 : 0.76 + 0.08 * lv) };
  }
  function insidePot(x, y, k) {
    var p = ST.L.pot; k = k || 1;
    var dx = (x - p.cx) / (p.rx * k), dy = (y - p.cy) / (p.ry * k);
    return dx * dx + dy * dy <= 1;
  }
  function toPolar(x, y) {
    var s = surf(), dx = (x - s.cx) / s.rx, dy = (y - s.cy) / s.ry;
    var r = Math.sqrt(dx * dx + dy * dy);
    return { a: Math.atan2(dy, dx), r: Math.min(r, 0.82) };
  }
  function flPos(f, s) {
    s = s || surf();
    var bob = f.sink ? 0 : Math.sin(ST.t * 2 + f.ph) * 1.6;
    var x = s.cx + Math.cos(f.a) * f.r * s.rx, y = s.cy + Math.sin(f.a) * f.r * s.ry - f.z - bob;
    if (f.from < 1) { var e = easeOut(f.from); x = lerp(f.fx, x, e); y = lerp(f.fy, y, e) - Math.sin(e * Math.PI) * 60; }
    return { x: x, y: y };
  }
  function heatTarget() { return ST.r.heat; }

  /* ================= المرحلة 1: التحضير والتقطيع ================= */
  var SPAN = { carrot: [-0.4, 0.46], zucchini: [-0.44, 0.42], potato: [-0.46, 0.46], onion: [-0.38, 0.38], tomato: [-0.39, 0.39],
    broccoli: [-0.48, 0.44], spinach: [-0.48, 0.4], garlic: [-0.36, 0.46], redPepper: [-0.4, 0.4], loomi: [-0.33, 0.33] };
  function itemLen(it) { return it.def.len * ST.L.itemScale; }
  function itemH(it) { return itemLen(it) * WHOLE[it.def.whole].h; }
  function boardPos() { var b = ST.L.board; return { x: b.x, y: b.y + 6 }; }
  function slotX(it, k) { var sp = SPAN[it.def.whole], N = it.def.cuts; return lerp(sp[0], sp[1], (k + 1) / (N + 1)) * itemLen(it); }
  function curItem() { var P = ST.P; return P.cur >= 0 ? P.items[P.cur] : null; }
  function freeSlots(it) { var a = []; for (var k = 0; k < it.def.cuts; k++) if (it.cuts.indexOf(k) < 0) a.push(k); return a; }

  function cutAt(it, k, fromTap) {
    var P = ST.P;
    if (it.st !== "board" || it.cuts.indexOf(k) >= 0) return;
    if (ST.t - P.knife.lastCut < 0.07) return;
    P.knife.lastCut = ST.t;
    it.cuts.push(k); it.spread = 0.2;
    var bp = boardPos(), x = bp.x + slotX(it, k), H = itemH(it);
    if (fromTap || !P.knife.held) { P.knife.x = x; P.knife.y = bp.y; }
    P.knife.chop = 1;
    SFX.chop();
    var inner = hex(WHOLE[it.def.whole].inner);
    for (var i = 0; i < 9; i++) ST.parts.push({ x: x + rnd(-4, 4), y: bp.y + rnd(-H * 0.4, H * 0.4), vx: rnd(-90, 90), vy: rnd(-160, -40), g: 420, life: 0, max: rnd(0.35, 0.6), s: rnd(2, 4.5), c: rgba(shade(inner, rnd(-0.1, 0.25)), 0.9) });
    for (i = 0; i < 4; i++) ST.parts.push({ x: x, y: bp.y + rnd(-H / 2, H / 2), vx: rnd(-40, 40), vy: rnd(-60, 20), g: 0, life: 0, max: 0.3, s: rnd(1.5, 3), c: "rgba(255,255,255,.95)", star: true });
    if (it.cuts.length >= it.def.cuts) { it.st = "cutdone"; it.t = 0; setTip("أحسنتِ! تقطيع " + it.def.name + " مكتمل — تنتقل القطع إلى طبق التحضير.", false); }
    else setTip("قطعة رائعة! " + it.def.name + ": " + it.cuts.length + " / " + it.def.cuts + " — تابعي سحب السكين فوق المكوّن.", false);
  }
  function startDice(it) {
    var P = ST.P, bp = boardPos(), d = ST.L.dishes[it.i], def = it.def, rr = seeded(it.i * 31 + 7), L = itemLen(it);
    it.st = "dice"; it.t = 0;
    for (var k = 0; k < def.n; k++) {
      P.fly.push({ type: def.piece, x0: bp.x + (rr() - 0.5) * L * 0.8, y0: bp.y + (rr() - 0.5) * 30, dish: it.i, t: -k * 0.04, dur: 0.55, rot: rr() * TAU, s: 22, last: k === def.n - 1 });
    }
  }
  function finishPrep() {
    var P = ST.P; P.done = true; ST.R.prepDone = true;
    SFX.chime();
    setTip("ممتاز! اكتمل التحضير والتقطيع. الغسيل يكون قبل التقطيع وليس بعده للحفاظ على الفيتامينات — انتقلي الآن إلى الطهي.", false);
    updateChrome();
    burst(ST.L.board.x, ST.L.board.y, 26);
  }
  function burst(x, y, n) {
    var cols = ["#D97736", "#4A7C59", "#F2C14E", "#FAF6F0"];
    for (var i = 0; i < n; i++) { var a = rnd(0, TAU), v = rnd(80, 260); ST.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 260, life: 0, max: rnd(0.6, 1.1), s: rnd(2.5, 5), c: cols[i % 4], star: i % 3 === 0 }); }
  }
  function updatePrep(dt) {
    var P = ST.P, L = ST.L, kf = P.knife;
    if (!kf.held) { var e = 1 - Math.exp(-dt * 9); kf.x = lerp(kf.x, L.knife.x, e); kf.y = lerp(kf.y, L.knife.y, e); kf.back = Math.min(1, kf.back + dt * 3); }
    kf.chop = Math.max(0, kf.chop - dt * 6);
    if (P.cur < 0 && !P.done) {
      P.wait -= dt;
      if (P.wait <= 0) {
        var nx = null; for (var i = 0; i < P.items.length; i++) if (P.items[i].st === "wait") { nx = P.items[i]; break; }
        if (nx) { nx.st = "move"; nx.t = 0; P.cur = nx.i; if (nx.i === 0) setTip("اسحبي السكين فوق " + nx.def.name + " (أو اضغطي على المكوّن) لتقطيعه " + nx.def.cuts + " مرات. " + (ST.r.id === "maadas" ? "يُغسل البصل ويُقشَّر قبل التقطيع." : "تُغسل الخضروات قبل التقطيع."), false); else setTip("الآن: " + nx.def.name + " — اسحبي السكين فوقه " + nx.def.cuts + " مرات.", false); }
        else finishPrep();
      }
    }
    P.items.forEach(function (it) {
      if (it.st === "move") { it.t += dt * 2.4; if (it.t >= 1) { it.st = "board"; it.t = 0; } }
      else if (it.st === "board") { it.spread = Math.min(1, it.spread + dt * 4); }
      else if (it.st === "cutdone") { it.spread = Math.min(1, it.spread + dt * 4); it.t += dt; if (it.t > 0.45) startDice(it); }
      else if (it.st === "dice") { it.t += dt * 2.2; if (it.t >= 1) { it.st = "done"; P.cur = -1; P.wait = 0.35; } }
    });
    for (var f = P.fly.length - 1; f >= 0; f--) {
      var fl = P.fly[f]; fl.t += dt / fl.dur;
      if (fl.t >= 1) {
        var dsh = P.dishes[fl.dish], rr = Math.random;
        dsh.pieces.push({ type: fl.type, dx: (rr() - 0.5) * 1.1, dy: (rr() - 0.5) * 0.8, rot: fl.rot }); dsh.pop = 1;
        if (fl.last) { SFX.tick(); SFX.chime(); }
        P.fly.splice(f, 1);
      }
    }
    P.dishes.forEach(function (d) { d.pop = Math.max(0, d.pop - dt * 3); });
  }
  function drawWholeSliced(g, it, x, y, L, alpha) {
    var W = WHOLE[it.def.whole], H = L * W.h;
    g.save(); if (alpha != null) g.globalAlpha = alpha;
    g.fillStyle = "rgba(60,30,10,.22)"; ell(g, x + 8, y + H * 0.42, L * 0.46, H * 0.22 + 6); g.fill();
    var cuts = it.cuts.map(function (k) { return slotX(it, k); }).sort(function (a, b) { return a - b; });
    if (!cuts.length) { g.translate(x, y); W.draw(g, L); g.restore(); return; }
    var b = [-L * 1.2].concat(cuts).concat([L * 1.2]), n = b.length - 1, gap = 10 * ST.L.itemScale * easeOut(it.spread);
    var inner = W.inner, core = W.core;
    for (var k = 0; k < n; k++) {
      var off = (k - (n - 1) / 2) * gap;
      g.save(); g.translate(x + off, y);
      g.beginPath(); g.rect(b[k], -L, b[k + 1] - b[k], L * 2); g.clip();
      W.draw(g, L);
      [k > 0 ? b[k] : null, k < n - 1 ? b[k + 1] : null].forEach(function (bx, side) {
        if (bx == null) return;
        var hh = H * 0.48 * W.prof(bx / L), dx = side === 0 ? 2.2 : -2.2;
        g.fillStyle = inner; ell(g, bx + dx, 0, 4, hh); g.fill();
        g.fillStyle = core; ell(g, bx + dx, 0, 2, hh * 0.45); g.fill();
      });
      g.restore();
    }
    g.restore();
  }
  function drawPrep(g) {
    var P = ST.P, L = ST.L, b = L.board, bp = boardPos(), t = ST.t;
    ST.guide = { kind: P.done ? "next" : "wait" };
    drawBoard(g, b);
    /* طبق المكوّنات الكاملة */
    P.items.forEach(function (it, i) {
      var q = L.queue[i];
      g.save(); g.translate(q.x, q.y); drawDish(g, q.r); g.restore();
      if (it.st === "wait") {
        var sc = (q.r * 1.55) / Math.max(itemLen(it), itemH(it) * 1.25);
        g.save(); g.translate(q.x, q.y + Math.sin(t * 2 + i) * 1.5); g.scale(sc, sc); WHOLE[it.def.whole].draw(g, itemLen(it)); g.restore();
      }
      label(g, it.def.name, q.x, q.y + q.r * 0.88 + 12, ST.portrait ? 13 : 14, { bg: it.st === "wait" ? "rgba(250,246,240,.95)" : "rgba(232,215,193,.9)" });
    });
    /* أطباق القطع الجاهزة */
    P.dishes.forEach(function (d, i) {
      var dp = L.dishes[i], s = 1 + d.pop * 0.08, def = ST.r.prep[i];
      g.save(); g.translate(dp.x, dp.y); g.scale(s, s); g.translate(-dp.x, -dp.y);
      g.save(); g.translate(dp.x, dp.y); drawDish(g, dp.r, "#E2EADF"); g.restore();
      if (!d.pieces.length) { g.setLineDash([5, 5]); g.strokeStyle = "rgba(74,124,89,.55)"; g.lineWidth = 2; ell(g, dp.x, dp.y + 2, dp.r * 0.55, dp.r * 0.45); g.stroke(); g.setLineDash([]); label(g, def.name, dp.x, dp.y + 2, 12, { pill: false, color: "rgba(74,124,89,.9)" }); }
      d.pieces.forEach(function (p) { drawSpr(g, p.type, dp.x + p.dx * dp.r * 0.72, dp.y + p.dy * dp.r * 0.62, 24 * (ST.portrait ? 0.85 : 1), p.rot, ST.r.id === "maadas" ? 0 : null); });
      g.restore();
      if (d.pieces.length >= def.n && P.items[i].st === "done") checkBadge(g, dp.x + dp.r * 0.75, dp.y - dp.r * 0.6, 11);
    });
    if (!ST.portrait) label(g, "أطباق التحضير", L.dishes[0].x + (L.dishes.length > 1 ? (L.dishes[L.dishes.length - 1].x - L.dishes[0].x) / 2 : 0), L.dishes[0].y - L.dishes[0].r - 14, 13, { bg: "rgba(74,124,89,.92)", color: "#FAF6F0" });
    /* المكوّن على اللوح */
    var it = curItem();
    if (P.done && !it) { var pz = 0.6 + 0.4 * Math.sin(t * 3); checkBadge(g, b.x, b.y - 22, 26 + pz * 2); label(g, "اكتمل التحضير والتقطيع", b.x, b.y + 30, 18, { bg: "rgba(74,124,89,.92)", color: "#fff" }); }
    if (it) {
      var Lx = itemLen(it), q = L.queue[it.i];
      if (it.st === "move") {
        var e = easeInOut(it.t), sc0 = (q.r * 1.55) / Math.max(Lx, itemH(it) * 1.25);
        var x = lerp(q.x, bp.x, e), y = lerp(q.y, bp.y, e) - Math.sin(e * Math.PI) * 50, sc = lerp(sc0, 1, e);
        g.save(); g.translate(x, y); g.scale(sc, sc); drawWholeSliced(g, it, 0, 0, Lx); g.restore();
      } else if (it.st === "board" || it.st === "cutdone") {
        guidePrepUnder(g, it, bp);
        drawWholeSliced(g, it, bp.x, bp.y, Lx);
        if (it.st === "board") {
          var H = itemH(it), pulse = 0.35 + 0.25 * Math.sin(t * 4);
          g.save(); g.setLineDash([6, 6]); g.lineDashOffset = -t * 20; g.strokeStyle = "rgba(255,255,255," + pulse + ")"; g.lineWidth = 2;
          freeSlots(it).forEach(function (k) { var sx = bp.x + slotX(it, k); g.beginPath(); g.moveTo(sx, bp.y - H / 2 - 18); g.lineTo(sx, bp.y + H / 2 + 18); g.stroke(); });
          g.restore();
          guidePrepOver(g, it, bp);
        }
      } else if (it.st === "dice") {
        drawWholeSliced(g, it, bp.x, bp.y, Lx * (1 - it.t * 0.3), 1 - it.t);
      }
      /* حلقة التقدّم */
      var rx = b.x + b.w / 2 - 40, ry = b.y - b.h / 2 + 40, pr = it.cuts.length / it.def.cuts;
      g.save();
      g.fillStyle = "rgba(250,246,240,.92)"; ell(g, rx, ry, 26, 26); g.fill();
      g.strokeStyle = "rgba(217,119,54,.18)"; g.lineWidth = 6; ell(g, rx, ry, 20, 20); g.stroke();
      it._pr = lerp(it._pr || 0, pr, 0.2);
      g.strokeStyle = pr >= 1 ? "#4A7C59" : "#D97736"; g.lineCap = "round"; g.beginPath(); g.arc(rx, ry, 20, -Math.PI / 2, -Math.PI / 2 + TAU * it._pr); g.stroke();
      g.restore();
      label(g, it.cuts.length + "/" + it.def.cuts, rx, ry, 13, { pill: false });
      label(g, "تقطيع: " + it.def.name, rx - 60 - it.def.name.length * 3, ry, 14, { bg: "rgba(44,34,30,.82)", color: "#FAF6F0" });
    }
    /* القطع الطائرة */
    P.fly.forEach(function (f) {
      if (f.t < 0) return;
      var dp = L.dishes[f.dish], e = easeInOut(f.t);
      var x = lerp(f.x0, dp.x, e), y = lerp(f.y0, dp.y, e) - Math.sin(e * Math.PI) * 90;
      drawSpr(g, f.type, x, y, f.s * (1 + Math.sin(e * Math.PI) * 0.3), f.rot + e * 4, ST.r.id === "maadas" ? 0 : null);
    });
    /* السكين */
    var kf = P.knife, ks = L.knife.s;
    if (kf.held) drawKnife(g, kf.x, kf.y, 0.0, ks, 1, kf.chop);
    else {
      var e2 = kf.back;
      var rot = lerp(0, L.knife.rot, e2);
      drawKnife(g, kf.x, kf.y, rot, ks, 0.15 + kf.chop, kf.chop);
      if (it && it.st === "board" && !it.cuts.length && !P.done && it.i === 0) {
        var pr2 = 0.5 + 0.5 * Math.sin(t * 4);
        g.save(); g.strokeStyle = "rgba(217,119,54," + (0.4 + pr2 * 0.5) + ")"; g.lineWidth = 3; ell(g, L.knife.x, L.knife.y, 46 + pr2 * 8, 46 + pr2 * 8); g.stroke(); g.restore();
        if (!ST.portrait) label(g, "أمسكي السكين من هنا", L.knife.x - 6, L.knife.y + 190, 14, { bg: "#D97736", color: "#fff" });
      }
    }
  }
  function prepDown(p) {
    var P = ST.P, L = ST.L, kf = P.knife;
    var it = curItem(), onItem = false;
    if (it && it.st === "board") { var bp = boardPos(); onItem = Math.abs(p.x - bp.x) < itemLen(it) / 2 + 20 && Math.abs(p.y - bp.y) < itemH(it) / 2 + 40; }
    var dx = p.x - kf.x, dy = p.y - kf.y, ca = Math.cos(-L.knife.rot), sa = Math.sin(-L.knife.rot);
    var lx = dx * ca - dy * sa, ly = dx * sa + dy * ca, bl = 200 * L.knife.s, hl = 110 * L.knife.s;
    var onKnife = Math.abs(lx) < 40 * L.knife.s && ly > -bl / 2 - 20 && ly < bl / 2 + hl + 20;
    var b = L.board, onBoard = Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.y - b.y) < b.h / 2;
    if (onKnife || onItem || onBoard) {
      ST.drag = { kind: "knife", sx: p.x, sy: p.y, px: p.x, py: p.y, moved: false, onItem: onItem };
      kf.held = true; kf.back = 0; kf.x = p.x; kf.y = p.y; SFX.tick();
      return true;
    }
    return false;
  }
  function prepMove(p) {
    var d = ST.drag, P = ST.P, kf = P.knife; if (!d || d.kind !== "knife") return;
    var px = kf.x, py = kf.y; kf.x = p.x; kf.y = p.y;
    if (Math.abs(p.x - d.sx) + Math.abs(p.y - d.sy) > 10) d.moved = true;
    var it = curItem(); if (!it || it.st !== "board") return;
    var bp = boardPos(), H = itemH(it);
    if (Math.abs(p.y - bp.y) > H / 2 + 60 && Math.abs(py - bp.y) > H / 2 + 60) return;
    var fs = freeSlots(it);
    for (var i = 0; i < fs.length; i++) { var xs = bp.x + slotX(it, fs[i]); if (px !== p.x && (px - xs) * (p.x - xs) <= 0) { cutAt(it, fs[i]); return; } }
    if ((py - bp.y) * (p.y - bp.y) <= 0 && py !== p.y) {
      var best = null, bd = 60; fs.forEach(function (k) { var dd = Math.abs(bp.x + slotX(it, k) - p.x); if (dd < bd) { bd = dd; best = k; } });
      if (best != null) cutAt(it, best);
    }
  }
  function prepUp(p) {
    var d = ST.drag, P = ST.P; if (!d || d.kind !== "knife") return;
    var it = curItem();
    if (!d.moved && d.onItem && it && it.st === "board") {
      var bp = boardPos(), fs = freeSlots(it), best = null, bd = 1e9;
      fs.forEach(function (k) { var dd = Math.abs(bp.x + slotX(it, k) - p.x); if (dd < bd) { bd = dd; best = k; } });
      if (best != null) cutAt(it, best, true);
    }
    P.knife.held = false;
  }

  /* ================= المرحلة 2: الطهي والقدر ================= */
  var SPOUT = { jug: [0.45, -0.47, 1.0], pitcher: [0.45, -0.47, 1.0], bottle: [0, -0.45, 1.55], ghee: [0.25, -0.3, 1.7] };
  function cellSize() { return ST.portrait ? 40 : 58; }
  function addItem(idx, px, py) {
    var C = ST.R.cook, a = ST.r.add[idx], cell = ST.L.cells[idx], p = ST.L.pot;
    if (C.used[a.id]) return;
    C.used[a.id] = true;
    var ps = ST.L.pieceScale;
    if (a.kind === "liquid") {
      C.pours.push({ a: a, t: 0, dur: 1.5, fx: px != null ? px : cell.x, fy: py != null ? py : cell.y, x: p.cx + p.rx * 0.62, y: p.cy - p.ry * 0.78, s: ST.portrait ? 54 : 74, done: false });
      C.contents.push({ c: a.c, w: a.w, op: a.op });
      SFX.pour(1.5);
    } else if (a.kind === "spice") {
      C.pours.push({ a: a, t: 0, dur: 1.1, fx: px != null ? px : cell.x, fy: py != null ? py : cell.y, x: p.cx + p.rx * 0.2, y: p.cy - p.ry * 0.95, s: ST.portrait ? 44 : 58, spice: true });
      C.contents.push({ c: a.c, w: a.w, op: a.op });
      SFX.shake();
    } else if (a.kind === "breast") {
      for (var b = 0; b < a.n; b++) {
        var ang = b === 0 ? Math.PI + 0.12 : 0.12;
        C.fl.push({ type: "breast", base: a.size, s: a.size * ps, a: ang, r: 0.46, z: 90 + b * 20, vz: 0, rot: b ? 0.25 : -0.2 + Math.PI, vrot: 0, ph: b * 2, sink: false, from: px != null ? 1 : 0, fx: cell.x, fy: cell.y, landed: false, side: [0, 0], up: 0, flipT: -1, splash: true, group: idx + "b" + b, id: a.id });
      }
    } else {
      var n = a.n, center;
      if (px != null && insidePot(px, py, 1.05)) center = toPolar(px, py + 60);
      else center = { a: rnd(0, TAU), r: rnd(0.1, 0.45) };
      var c0x = Math.cos(center.a) * center.r, c0y = Math.sin(center.a) * center.r, spread = n > 10 ? 0.38 : 0.26;
      for (var i = 0; i < n; i++) {
        var jx = c0x + rnd(-spread, spread), jy = c0y + rnd(-spread, spread), rr = Math.sqrt(jx * jx + jy * jy);
        C.fl.push({ type: a.piece, base: a.size, s: a.size * ps, a: Math.atan2(jy, jx), r: Math.min(0.82, rr), z: 60 + rnd(0, 40) + (n > 10 ? rnd(0, 60) : i * 6), vz: 0, rot: rnd(0, TAU), vrot: rnd(-2, 2), ph: rnd(0, TAU), sink: !!a.sink, from: px != null ? 1 : 0, fx: cell.x + rnd(-8, 8), fy: cell.y + rnd(-8, 8), landed: false, cook: 0, melt: a.melt ? 0 : null, caramel: !!a.caramel, rh: 0.18 + Math.sqrt(Math.random()) * 0.64, wv: rnd(-0.22, 0.22), splash: n <= 10 || i % 7 === 0, group: idx, first: i === 0, id: a.id });
      }
      C.contents.push({ c: a.c, w: a.w, op: a.op });
    }
    cookTip(true);
  }
  function splashAt(x, y, big, col) {
    var C = ST.R.cook;
    ST.rings.push({ x: x, y: y, r: big ? 6 : 3, max: big ? 46 : 24, life: 0, dur: 0.6 });
    var lc = shade(col || C.col, 0.35);
    for (var i = 0; i < (big ? 9 : 4); i++) ST.parts.push({ x: x, y: y, vx: rnd(-110, 110), vy: rnd(-220, -90), g: 700, life: 0, max: rnd(0.35, 0.6), s: rnd(2, 4), c: rgba(lc, 0.9) });
  }
  function setHeat(i) {
    var C = ST.R.cook; if (C.heat === i) return;
    C.heat = i; SFX.tick(); auInit();
    var tg = heatTarget();
    if (i === 0) setTip("النار مطفأة. اضبطي المفتاح على «" + HEAT_NAMES[tg] + "» كما في الكتاب.", false);
    else if (i === tg) setTip("ممتاز! النار «" + HEAT_NAMES[i] + "» مناسبة لهذه الوصفة كما في الكتاب.", false);
    else if (i > tg) { setTip("انتبهي! النار «" + HEAT_NAMES[i] + "» أعلى من المطلوب، والمطلوب «" + HEAT_NAMES[tg] + "».", true); C.warnT = 3; }
    else setTip("النار «" + HEAT_NAMES[i] + "» أقل من المطلوب، فيبطؤ النضج. المطلوب «" + HEAT_NAMES[tg] + "».", false);
    if (i !== 0) C.tipLock = 2.5;
  }
  function cookTip(force) {
    var C = ST.R.cook, r = ST.r, left = r.add.filter(function (a) { return !C.used[a.id]; }).length;
    if (C.finished) return;
    if (!force && (C.tipLock || 0) > 0) return;
    var vessel = r.vessel === "skillet" ? "المقلاة" : "القدر", msg;
    var anyUsed = left < r.add.length;
    if (!anyUsed) msg = "اسحبي المكوّنات من الصينية إلى " + vessel + " — أو اضغطي على أي مكوّن ليُضاف تلقائياً.";
    else if (C.heat === 0) msg = "أشعلي النار: اضغطي على «" + HEAT_NAMES[r.heat] + "» بجانب مفتاح الموقد. (" + left + " مكوّنات متبقية)";
    else if (r.vessel === "skillet" && C.fl.some(function (f) { return f.type === "breast"; })) msg = "اضغطي على صدر الدجاج لقلبه عندما يصبح ذهبياً، حتى يتحمّر من الجهتين." + (left ? " (" + left + " متبقية)" : "");
    else if (left) msg = "أضيفي بقية المكوّنات: " + left + " متبقية، ثم حرّكي بالملعقة الخشبية بحركة دائرية.";
    else if (C.turns < 1 && r.vessel !== "skillet") msg = "حرّكي بالملعقة الخشبية بحركة دائرية داخل القدر لتسريع النضج — " + (r.gentle ? "مع تقليل التقليب للحفاظ على الفيتامينات." : "التحريك المستمر يجعل القوام ناعماً.");
    else msg = "الطبق ينضج… النضج " + Math.round(C.done * 100) + "%. " + (S_TIPS(r.id) || "");
    setTip(msg, false);
  }
  function S_TIPS(id) { var s = window.SITE && window.SITE.recipes, i; if (!s) return ""; for (i = 0; i < s.length; i++) if (s[i].id === id) return s[i].tips && s[i].tips.heat; return ""; }

  function updateCook(dt) {
    var C = ST.R.cook, r = ST.r, L = ST.L, p = L.pot, sk = r.vessel === "skillet";
    C.tipLock = Math.max(0, (C.tipLock || 0) - dt);
    C.temp += (C.heat / 3 - C.temp) * (1 - Math.exp(-dt * (C.heat / 3 > C.temp ? 0.9 : 0.5)));
    var lvT = C.levelT; if (r.absorb) lvT = C.levelT * (1 - 0.48 * C.done);
    C.level += (lvT - C.level) * (1 - Math.exp(-dt * 1.6));
    var tgt = mixc(contentColor(C), r.tint, clamp((C.fl.length ? 0.14 : 0) + C.done * 0.5, 0, 0.7));
    var e = 1 - Math.exp(-dt * 1.1);
    C.col = mixc(C.col, tgt, e);
    var opT = 0; C.contents.forEach(function (k) { opT += k.op; }); opT = clamp(opT, 0, 0.95);
    if (r.id === "lentil") opT = clamp(opT + C.done * 0.2, 0, 0.96);
    C.op += (opT - C.op) * e;
    C.omega *= Math.exp(-dt * 0.75);
    C.sheen = Math.max(C.sheen, 0);
    var s = surf();
    /* سكب السوائل والتوابل */
    for (var i = C.pours.length - 1; i >= 0; i--) {
      var po = C.pours[i]; po.t += dt;
      var pourStart = 0.55, pourEnd = 0.55 + po.dur;
      if (po.t > pourStart && po.t < pourEnd) {
        if (!po.spice) {
          C.levelT = clamp(C.levelT + po.a.level * dt / po.dur, 0, 0.95);
          if (Math.random() < dt * 20) splashAt(s.cx + s.rx * 0.18 + rnd(-8, 8), s.cy - s.ry * 0.12 + rnd(-6, 6), false, po.a.liq);
        } else {
          var mouth = { x: po.x - po.s * 0.1, y: po.y + po.s * 0.25 };
          for (var k = 0; k < 3; k++) ST.parts.push({ x: mouth.x + rnd(-6, 6), y: mouth.y, vx: rnd(-20, 20), vy: rnd(30, 80), g: 300, life: 0, max: 0.55, s: rnd(1.4, 2.8), c: po.a.powder, dust: true });
          if (Math.random() < dt * 6) C.blots.push({ a: rnd(0, TAU), r: rnd(0.05, 0.5), c: hex(po.a.powder), life: 0, max: 4, size: rnd(0.16, 0.3) });
        }
      }
      if (po.t > pourEnd + 0.5) C.pours.splice(i, 1);
    }
    /* القطع */
    var ps = L.pieceScale, plopDone = {};
    for (i = C.fl.length - 1; i >= 0; i--) {
      var f = C.fl[i];
      if (f.gone) { C.fl.splice(i, 1); continue; }
      if (f.from < 1) { f.from = Math.min(1, f.from + dt * 2.3); continue; }
      if (!f.landed) {
        f.vz += 1500 * dt; f.z -= f.vz * dt;
        if (f.z <= 0) {
          f.z = 0;
          if (!f.bounced && f.vz > 200) {
            var pp = flPos(f, s), liquid = C.level > 0.04 || (sk && C.used.oil);
            if (f.splash) { if (liquid) splashAt(pp.x, pp.y, f.type === "breast" || f.base > 20); }
            if (!plopDone[f.group] && (f.first || f.type === "breast" || f.base > 20)) { plopDone[f.group] = 1; if (liquid) SFX.plop(f.base > 20); else SFX.clink(); }
            if (f.type !== "breast" && (C.contents.length)) C.blots.push({ a: f.a, r: f.r, c: shade(C.col, -0.1), life: 0, max: 2, size: 0.12 });
            f.vz = -f.vz * (f.sink ? 0.15 : 0.3); f.bounced = true;
          } else { f.landed = true; f.vz = 0; }
        }
      } else if (f.type === "breast") {
        f.a += C.omega * 0.12 * dt;
        if (f.flipT >= 0) { var pf = f.flipT; f.flipT += dt * 2.6; if (pf < 0.5 && f.flipT >= 0.5) f.up = 1 - f.up; if (f.flipT >= 1) f.flipT = -1; }
        var down = 1 - f.up, rate = C.temp * 0.17 * (C.used.oil ? 1 : 0.55);
        if (f.flipT < 0) f.side[down] += rate * dt * (f.side[down] > 1 ? 0.45 : 1);
        if (f.side[down] > 1.5 && !C.burnt) { C.burnt = true; setTip("احترق جانب من صدر الدجاج! اقلبيه في الوقت المناسب واخفضي النار قليلاً.", true); C.tipLock = 3; }
      } else {
        var wsw = (1.15 - f.r * 0.5) * (f.sink ? 0.55 : 1);
        f.a += (C.omega * wsw + (f.wv || 0) + Math.sin(ST.t * 0.4 + f.ph) * 0.05) * dt;
        f.r = clamp(f.r + ((f.rh != null ? (f.rh - f.r) * 0.35 : 0) + Math.sin(ST.t * 0.35 + f.ph * 2) * 0.012 + C.omega * C.omega * 0.0035) * dt, 0.02, 0.84);
        f.rot += (f.vrot * 0.08 + C.omega * 0.6) * dt;
        if (f.melt != null && C.temp > 0.12) { f.melt += dt * 0.2 * C.temp * 3; f.s = f.base * ps * Math.max(0.12, 1 - f.melt * 0.88); if (f.melt >= 1) { f.gone = true; C.sheen = 1; C.blots.push({ a: f.a, r: f.r, c: [250, 214, 110], life: 0, max: 5, size: 0.3 }); } }
        if (f.caramel) f.cook = clamp(f.cook + dt * C.temp * (C.level < 0.2 ? 0.22 : 0.05), 0, 1);
        else f.cook = clamp((f.cook || 0) + dt * C.temp * 0.04, 0, 1);
      }
    }
    /* النضج */
    var allUsed = r.add.every(function (a) { return C.used[a.id]; });
    var hasBase = sk ? !!C.used.oil : C.levelT > 0.25;
    var solids = C.fl.some(function (f) { return f.landed; });
    var tg = heatTarget();
    if (sk) {
      var br = C.fl.filter(function (f) { return f.type === "breast"; });
      if (br.length) { var sum = 0; br.forEach(function (f) { sum += (Math.min(1, f.side[0]) + Math.min(1, f.side[1])) / 2; }); C.done = sum / 2; }
      if (C.temp > 0.08 && br.length) { C.cookTime += dt; if (C.heat === tg || C.heat === tg - 1) C.rightTime += dt; }
    } else if (C.temp > 0.06 && hasBase && solids && !C.finished) {
      var hf = C.heat === tg ? 1 : (C.heat < tg ? 0.45 : 1.2);
      var tn = clamp(C.temp / Math.max(0.33, tg / 3), 0, 1.15);
      C.done += hf * tn * (1 + 0.8 * Math.min(1, Math.abs(C.omega) / 3)) / 11 * dt;
      C.cookTime += dt; if (C.heat === tg) C.rightTime += dt;
    }
    if (C.heat > tg && C.temp > 0.3) { C.overTime += dt; C.warnT -= dt; if (C.warnT <= 0) { C.warnT = 6; setTip("الحرارة «" + HEAT_NAMES[C.heat] + "» أعلى من المطلوب — اخفضيها إلى «" + HEAT_NAMES[tg] + "» حتى لا يلتصق الطعام أو يحترق.", true); C.tipLock = 3; } }
    if (!allUsed) C.done = Math.min(C.done, 0.9);
    C.done = Math.min(1, C.done);
    if (!C.finished && allUsed && C.done >= 1) {
      C.finished = true; C.done = 1; SFX.chime(); SFX.served(); burst(p.cx, p.cy - p.ry * 0.4, 30);
      ST.R.result = null;
      setTip("أحسنتِ! نضج الطبق تماماً. انتقلي إلى التقديم والتقييم.", false); updateChrome();
    }
    C._tipT = (C._tipT || 0) - dt; if (C._tipT <= 0) { C._tipT = 0.8; cookTip(false); }
    /* بخار وفقاعات */
    var lv = C.level, hot = C.temp, wet = lv > 0.05;
    C.stAcc = (C.stAcc || 0) + (hot > 0.08 ? 0.3 + hot : 0) * (wet ? 13 : 5) * dt;
    while (C.stAcc > 1) { C.stAcc--; var a0 = rnd(0, TAU), r0 = Math.sqrt(Math.random()) * 0.7; ST.steam.push({ x: s.cx + Math.cos(a0) * r0 * s.rx, y: s.cy + Math.sin(a0) * r0 * s.ry, r: rnd(14, 28) * (ST.portrait ? 0.8 : 1), vy: -rnd(20, 36), vx: rnd(-6, 6), life: 0, max: rnd(2.4, 3.8), ph: rnd(0, TAU) }); }
    C.bAcc = (C.bAcc || 0) + (hot > 0.08 ? 0.35 + hot : 0) * (wet ? (r.id === "maadas" ? 10 : 16) : (sk && C.used.oil ? 26 : 0)) * dt;
    while (C.bAcc > 1) {
      C.bAcc--;
      var bb = { a: rnd(0, TAU), r: Math.sqrt(Math.random()) * 0.8, life: 0, max: rnd(0.45, 1.1), s: rnd(3, 7) * (sk ? 0.55 : 1) };
      if (sk) { var host = C.fl.filter(function (f) { return f.type === "breast" && f.landed; }); if (host.length) { var hh = host[(Math.random() * host.length) | 0]; var hp = flPos(hh, s); var ang2 = rnd(0, TAU); var pol = toPolar(hp.x + Math.cos(ang2) * hh.s * 0.5, hp.y + Math.sin(ang2) * hh.s * 0.3); bb.a = pol.a; bb.r = pol.r; } }
      C.bubbles = C.bubbles || []; C.bubbles.push(bb);
    }
    if (C.bubbles) for (i = C.bubbles.length - 1; i >= 0; i--) { var bu = C.bubbles[i]; bu.life += dt; bu.a += C.omega * dt; if (bu.life > bu.max) { C.bubbles.splice(i, 1); if (Math.random() < 0.08 && hot > 0.3 && wet) SFX.blip(); } }
    for (i = C.blots.length - 1; i >= 0; i--) { var bl = C.blots[i]; bl.life += dt; bl.a += C.omega * 0.9 * dt; if (bl.life > bl.max) C.blots.splice(i, 1); }
    auLoop(hot * (wet || (sk && C.used.oil) ? 1 : 0.25), sk);
    /* الملعقة */
    var sp = C.spoon; if (!sp.held) sp.back = Math.min(1, sp.back + dt * 4);
  }

  function drawStove(g) {
    var p = ST.L.pot, C = ST.R.cook, t = ST.t, sk = ST.r.vessel === "skillet";
    var x = p.cx - p.rx - 36, y = p.cy - p.ry - 32, w = p.rx * 2 + 72, h = p.ry * 2 + p.D + 74;
    g.fillStyle = "rgba(50,25,10,.3)"; rrect(g, x + 8, y + 14, w, h, 30); g.fill();
    var gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, "#4A423E"); gr.addColorStop(0.5, "#2F2926"); gr.addColorStop(1, "#231E1C");
    g.fillStyle = gr; rrect(g, x, y, w, h, 30); g.fill();
    g.strokeStyle = "#7B706A"; g.lineWidth = 3; rrect(g, x + 1.5, y + 1.5, w - 3, h - 3, 29); g.stroke();
    var sh = g.createLinearGradient(x + w, y, x + w * 0.3, y + h); sh.addColorStop(0, "rgba(255,245,225,.22)"); sh.addColorStop(0.45, "rgba(255,245,225,0)");
    g.fillStyle = sh; rrect(g, x, y, w, h, 30); g.fill();
    var by = p.cy + p.D * 0.55;
    if (C.temp > 0.02) {
      var fl = 0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3);
      var gl = g.createRadialGradient(p.cx, by, p.rx * 0.6, p.cx, by, p.rx * 1.45);
      gl.addColorStop(0, "rgba(255,140,50," + (0.55 * C.temp * fl).toFixed(3) + ")"); gl.addColorStop(1, "rgba(255,120,40,0)");
      g.fillStyle = gl; rrect(g, x, y, w, h, 30); g.fill();
    }
    g.strokeStyle = "#141110"; g.lineWidth = 10; g.lineCap = "round";
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (d) {
      g.beginPath(); g.moveTo(p.cx + d[0] * (p.rx + 26), by + d[1] * (p.ry + 22)); g.lineTo(p.cx + d[0] * p.rx * 0.72, by + d[1] * p.ry * 0.72); g.stroke();
    });
    g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 2;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (d) { g.beginPath(); g.moveTo(p.cx + d[0] * (p.rx + 26) - 2, by + d[1] * (p.ry + 22) - 3); g.lineTo(p.cx + d[0] * p.rx * 0.72 - 2, by + d[1] * p.ry * 0.72 - 3); g.stroke(); });
    if (!sk) {
      g.strokeStyle = "#1A1614"; g.lineWidth = 7; ell(g, p.cx, by, p.rx * 1.03, p.ry * 1.03); g.stroke();
    }
    if (C.temp > 0.03) {
      var n = 34, a = clamp(C.temp * 1.8, 0, 1);
      g.save(); g.globalCompositeOperation = "lighter";
      for (var i = 0; i < n; i++) {
        var th = i / n * TAU + 0.05, nx = Math.cos(th), ny = Math.sin(th);
        var bx = p.cx + nx * p.rx * 1.02, byy = by + ny * p.ry * 1.02;
        var len = (10 + 16 * C.temp) * (0.7 + 0.4 * Math.sin(t * 17 + i * 2.3) * Math.sin(t * 9 + i));
        var dx = nx, dy = ny * 0.7 - 0.3, dl = Math.sqrt(dx * dx + dy * dy); dx /= dl; dy /= dl;
        var tx = bx + dx * len, ty = byy + dy * len, wd = 5 + C.temp * 2;
        var fg = g.createLinearGradient(bx, byy, tx, ty);
        fg.addColorStop(0, "rgba(60,120,255," + (0.85 * a).toFixed(3) + ")"); fg.addColorStop(0.5, "rgba(110,160,255," + (0.5 * a).toFixed(3) + ")"); fg.addColorStop(0.8, "rgba(255,160,60," + (0.45 * a).toFixed(3) + ")"); fg.addColorStop(1, "rgba(255,140,40,0)");
        g.fillStyle = fg; g.beginPath(); g.moveTo(bx - dy * wd, byy + dx * wd); g.bezierCurveTo(bx - dy * wd + dx * len * 0.5, byy + dx * wd + dy * len * 0.5, tx - dy * 1.5, ty + dx * 1.5, tx, ty);
        g.bezierCurveTo(tx + dy * 1.5, ty - dx * 1.5, bx + dy * wd + dx * len * 0.5, byy - dx * wd + dy * len * 0.5, bx + dy * wd, byy - dx * wd); g.closePath(); g.fill();
      }
      g.restore();
    }
  }
  function drawPot(g) {
    var p = ST.L.pot, C = ST.R.cook, r = ST.r, t = ST.t, sk = r.vessel === "skillet", s = surf();
    /* ظل */
    g.fillStyle = "rgba(20,10,5,.42)"; ell(g, p.cx + 10, p.cy + p.D + 14, p.rx * 1.0, p.ry * 0.9); g.fill();
    if (sk) {
      var ha = -0.62, hx0 = p.cx + Math.cos(ha) * p.rx * 0.98, hy0 = p.cy + Math.sin(ha) * p.ry * 0.98, hl = ST.portrait ? 70 : 140;
      var hx1 = hx0 + Math.cos(ha) * hl, hy1 = hy0 + Math.sin(ha) * hl * 0.8;
      g.strokeStyle = "rgba(20,10,5,.35)"; g.lineWidth = 22; g.lineCap = "round"; g.beginPath(); g.moveTo(hx0 + 8, hy0 + 14); g.lineTo(hx1 + 8, hy1 + 14); g.stroke();
      g.strokeStyle = "#2B2624"; g.lineWidth = 20; g.beginPath(); g.moveTo(hx0, hy0); g.lineTo(hx1, hy1); g.stroke();
      g.strokeStyle = "#8A5A33"; g.lineWidth = 18; g.beginPath(); g.moveTo(lerp(hx0, hx1, 0.45), lerp(hy0, hy1, 0.45)); g.lineTo(hx1, hy1); g.stroke();
      g.strokeStyle = "rgba(255,230,190,.35)"; g.lineWidth = 4; g.beginPath(); g.moveTo(lerp(hx0, hx1, 0.47), lerp(hy0, hy1, 0.47) - 5); g.lineTo(hx1 - 2, hy1 - 5); g.stroke();
    } else {
      [-1, 1].forEach(function (d) {
        var hx = p.cx + d * (p.rx + 8);
        g.fillStyle = "#8A4A25"; rrect(g, hx - 22 + d * 6, p.cy - 6, 44, 26, 12); g.fill();
        var hg = g.createLinearGradient(0, p.cy - 10, 0, p.cy + 16); hg.addColorStop(0, "#F0B07A"); hg.addColorStop(1, "#A85A2C");
        g.fillStyle = hg; rrect(g, hx - 22 + d * 6, p.cy - 10, 44, 24, 12); g.fill();
        g.fillStyle = "#3A2418"; rrect(g, hx - 12 + d * 8, p.cy - 3, 22, 9, 4.5); g.fill();
      });
    }
    /* جسم القدر */
    g.beginPath(); g.ellipse(p.cx, p.cy, p.rx, p.ry, 0, Math.PI, 0, true);
    g.lineTo(p.cx + p.rx * 0.97, p.cy + p.D); g.ellipse(p.cx, p.cy + p.D, p.rx * 0.97, p.ry * 0.95, 0, 0, Math.PI, false); g.closePath();
    var bg = g.createLinearGradient(p.cx - p.rx, 0, p.cx + p.rx, 0);
    if (sk) { bg.addColorStop(0, "#1C1817"); bg.addColorStop(0.6, "#4A4340"); bg.addColorStop(1, "#1C1817"); }
    else { bg.addColorStop(0, "#2B4E36"); bg.addColorStop(0.3, "#4A7C59"); bg.addColorStop(0.62, "#7FB08B"); bg.addColorStop(0.8, "#4A7C59"); bg.addColorStop(1, "#244330"); }
    g.fillStyle = bg; g.fill();
    if (!sk) { g.strokeStyle = "rgba(255,255,255,.14)"; g.lineWidth = 2; g.beginPath(); g.ellipse(p.cx, p.cy + p.D * 0.55, p.rx * 0.985, p.ry * 0.97, 0, 0.15, Math.PI - 0.15); g.stroke(); }
    /* الحافة النحاسية */
    var rg = g.createLinearGradient(p.cx - p.rx, p.cy - p.ry, p.cx + p.rx, p.cy + p.ry);
    if (sk) { rg.addColorStop(0, "#5E5652"); rg.addColorStop(0.5, "#2C2725"); rg.addColorStop(1, "#6E6560"); }
    else { rg.addColorStop(0, "#F2B27C"); rg.addColorStop(0.35, "#B8693A"); rg.addColorStop(0.6, "#E9A36A"); rg.addColorStop(1, "#8A4A25"); }
    g.fillStyle = rg; ell(g, p.cx, p.cy, p.rx, p.ry); g.fill();
    var ix = p.rx - (sk ? 9 : 11), iy = p.ry - (sk ? 8 : 10);
    /* الداخل */
    g.save(); ell(g, p.cx, p.cy, ix, iy); g.clip();
    var ig = g.createLinearGradient(0, p.cy - iy, 0, p.cy + iy);
    if (sk) { ig.addColorStop(0, "#4A4441"); ig.addColorStop(1, "#1E1B1A"); }
    else { ig.addColorStop(0, "#FBF6EC"); ig.addColorStop(0.55, "#E7DCCB"); ig.addColorStop(1, "#C9B9A2"); }
    g.fillStyle = ig; g.fillRect(p.cx - ix, p.cy - iy, ix * 2, iy * 2);
    var fy = p.cy + (sk ? 4 : p.D * 0.78), frx = p.rx * (sk ? 0.86 : 0.8), fry = p.ry * (sk ? 0.84 : 0.76);
    g.fillStyle = sk ? radial(g, p.cx, fy, frx, "#3A3532", "#211D1B", 0, 0) : radial(g, p.cx, fy, frx, "#EDE3D3", "#CDBEA8", 0, -fry * 0.3);
    ell(g, p.cx, fy, frx, fry); g.fill();
    if (sk) { g.strokeStyle = "rgba(255,255,255,.05)"; g.lineWidth = 1.5; for (var q = 1; q < 6; q++) { ell(g, p.cx, fy, frx * q / 6, fry * q / 6); g.stroke(); } }
    /* القطع الغارقة */
    var dis = r.id === "lentil" ? C.done * 0.65 : (r.id === "maadas" ? C.done * 0.2 : 0);
    C.fl.forEach(function (f) { if (f.sink && f.landed) { var pp = flPos(f, s); drawSpr(g, f.type, pp.x, pp.y, f.s, f.rot, null, 1 - dis); } });
    /* السائل */
    if (C.level > 0.012) {
      var lc = sk ? mixc(C.col, [236, 186, 60], 0.5) : C.col, la = sk ? clamp(0.22 + C.op * 0.25, 0, 0.5) : clamp(0.18 + C.op * 0.85, 0, 0.97);
      var lg = g.createRadialGradient(s.cx - s.rx * 0.2, s.cy - s.ry * 0.3, s.rx * 0.1, s.cx, s.cy, s.rx * 1.05);
      lg.addColorStop(0, rgba(shade(lc, 0.12), la)); lg.addColorStop(1, rgba(shade(lc, -0.12), Math.min(1, la + 0.05)));
      g.fillStyle = lg; ell(g, s.cx, s.cy, s.rx, s.ry); g.fill();
      g.strokeStyle = rgba(shade(lc, -0.3), 0.45); g.lineWidth = 3; ell(g, s.cx, s.cy, s.rx, s.ry); g.stroke();
      /* انعكاس الشمس وتموّجات */
      gloss(g, s.cx + s.rx * 0.32, s.cy - s.ry * 0.38, s.rx * 0.3, s.ry * 0.16, sk ? 0.3 : 0.32);
      if (sk) { for (q = 0; q < 14; q++) { var oa = q * 2.4 + Math.sin(t * 0.7 + q) * 0.2, orr = 0.25 + (q % 5) * 0.14; gloss(g, s.cx + Math.cos(oa) * orr * s.rx, s.cy + Math.sin(oa) * orr * s.ry, 10 + (q % 3) * 5, 3 + (q % 2) * 2, 0.35 + 0.2 * Math.sin(t * 3 + q)); } }
      g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 1.5;
      for (q = 0; q < 2; q++) { var rk = ((t * 0.18 + q * 0.5) % 1); ell(g, s.cx, s.cy, s.rx * (0.25 + rk * 0.7), s.ry * (0.25 + rk * 0.7)); g.globalAlpha = 1 - rk; g.stroke(); g.globalAlpha = 1; }
      if (C.sheen > 0 || C.used.oil || C.used.ghee) {
        g.fillStyle = "rgba(255,226,140,.38)";
        for (q = 0; q < 9; q++) { var sa = q * 0.7 + t * 0.05 + C.omega * t * 0.0, sr = 0.2 + (q % 4) * 0.17; ell(g, s.cx + Math.cos(sa) * sr * s.rx, s.cy + Math.sin(sa) * sr * s.ry, 6 + (q % 3) * 3, 3 + (q % 2) * 2); g.fill(); }
      }
    }
    /* بقع اللون المنتشرة */
    C.blots.forEach(function (b) {
      var k = b.life / b.max, al = Math.sin(clamp(k, 0, 1) * Math.PI) * 0.45, bx = s.cx + Math.cos(b.a) * b.r * s.rx, by = s.cy + Math.sin(b.a) * b.r * s.ry, rr = s.rx * b.size * (0.6 + k * 0.8);
      var bgd = g.createRadialGradient(bx, by, 0, bx, by, rr); bgd.addColorStop(0, rgba(b.c, al)); bgd.addColorStop(1, rgba(b.c, 0));
      g.fillStyle = bgd; ell(g, bx, by, rr, rr * s.ry / s.rx); g.fill();
    });
    /* الدوامة */
    var om = Math.abs(C.omega);
    if (om > 0.2 && C.level > 0.05) {
      g.strokeStyle = "rgba(255,255,255," + Math.min(0.55, om * 0.13).toFixed(3) + ")"; g.lineWidth = 2.5; g.lineCap = "round";
      var dir = C.omega > 0 ? 1 : -1;
      for (var k2 = 0; k2 < 4; k2++) {
        g.beginPath();
        for (var j = 0; j <= 22; j++) { var u = j / 22, ph = (C.spin || 0) + k2 * TAU / 4 + dir * u * 2.4, rad = 0.85 - u * 0.65; var xx = s.cx + Math.cos(ph) * rad * s.rx, yy = s.cy + Math.sin(ph) * rad * s.ry; if (!j) g.moveTo(xx, yy); else g.lineTo(xx, yy); }
        g.stroke();
      }
      g.fillStyle = rgba(shade(C.col, -0.25), Math.min(0.35, om * 0.06)); ell(g, s.cx, s.cy, s.rx * 0.12, s.ry * 0.1); g.fill();
    }
    /* حبوب الأرز على سطح المعدس */
    if (r.absorb && C.done > 0.25) {
      var ga = clamp((C.done - 0.25) * 1.5, 0, 0.95), rr2 = seeded(77);
      for (q = 0; q < 90; q++) { var aa = rr2() * TAU + (C.spin || 0) * 0.3, r3 = Math.sqrt(rr2()) * 0.92; drawSpr(g, q % 5 ? "riceGrain" : "lentilBrown", s.cx + Math.cos(aa) * r3 * s.rx, s.cy + Math.sin(aa) * r3 * s.ry, 10 * ST.L.pieceScale, rr2() * TAU, null, ga); }
    }
    /* الفقاعات */
    (C.bubbles || []).forEach(function (b) {
      var k = b.life / b.max, bx = s.cx + Math.cos(b.a) * b.r * s.rx, by = s.cy + Math.sin(b.a) * b.r * s.ry;
      if (k < 0.85) { var br = b.s * (0.4 + k); g.fillStyle = rgba(shade(C.col, 0.35), 0.55); ell(g, bx, by, br, br * 0.8); g.fill(); g.fillStyle = "rgba(255,255,255,.7)"; ell(g, bx - br * 0.3, by - br * 0.3, br * 0.3, br * 0.25); g.fill(); }
      else { g.strokeStyle = "rgba(255,255,255," + (1 - k) * 3 + ")"; g.lineWidth = 1.2; ell(g, bx, by, b.s * 2, b.s * 1.5); g.stroke(); }
    });
    /* القطع الطافية */
    var list = C.fl.filter(function (f) { return !f.sink && f.from >= 1 && (f.landed || f.z < 14); });
    list.sort(function (a, b) { return Math.sin(a.a) * a.r - Math.sin(b.a) * b.r; });
    list.forEach(function (f) {
      var pp = flPos(f, s);
      if (C.level > 0.04 || sk) { g.fillStyle = "rgba(40,20,10,.16)"; ell(g, pp.x + 2, pp.y + f.s * 0.18 + f.z, f.s * 0.45, f.s * 0.2); g.fill(); }
      if (f.type === "breast") {
        var fs = f.flipT >= 0 ? Math.abs(Math.cos(f.flipT * Math.PI)) : 1, lift = f.flipT >= 0 ? Math.sin(f.flipT * Math.PI) * 30 : 0;
        drawSpr(g, "breast", pp.x, pp.y - lift, f.s, f.rot, f.side[f.up], null, Math.max(0.08, fs));
        if (C.temp > 0.3 && f.landed && Math.random() < 0.3) ST.parts.push({ x: pp.x + rnd(-f.s * 0.45, f.s * 0.45), y: pp.y + rnd(-f.s * 0.2, f.s * 0.2), vx: rnd(-30, 30), vy: rnd(-90, -40), g: 300, life: 0, max: 0.3, s: rnd(1, 2), c: "rgba(255,236,170,.9)" });
      } else drawSpr(g, f.type, pp.x, pp.y, f.s, f.rot, f.caramel ? f.cook : null);
    });
    g.restore();
    /* لمعة الحافة */
    g.strokeStyle = sk ? "rgba(255,255,255,.18)" : "rgba(255,225,180,.75)"; g.lineWidth = 2;
    g.beginPath(); g.ellipse(p.cx, p.cy, p.rx - 2, p.ry - 2, 0, Math.PI * 1.05, Math.PI * 1.75); g.stroke();
    g.strokeStyle = sk ? "rgba(0,0,0,.4)" : "rgba(90,40,15,.55)"; g.lineWidth = 2; ell(g, p.cx, p.cy, ix, iy); g.stroke();
    /* قطع تسقط فوق الحافة */
    C.fl.forEach(function (f) {
      if (f.from < 1 || (!f.landed && f.z >= 14) || (f.sink && !f.landed && f.z >= 14)) {
        var pp = flPos(f, s), sc = 1 + f.z / 260;
        if (f.from >= 1) { g.fillStyle = "rgba(40,20,10,.12)"; ell(g, pp.x, pp.y + f.z, f.s * 0.4, f.s * 0.16); g.fill(); }
        drawSpr(g, f.type, pp.x, pp.y, f.s * sc, f.rot, f.type === "breast" ? 0 : (f.caramel ? f.cook : null));
      }
    });
  }
  function spoutPt(po, tilt) {
    var sp = SPOUT[po.a.cont] || SPOUT.jug, lx = sp[0] * po.s, ly = sp[1] * po.s, c = Math.cos(tilt), sn = Math.sin(tilt);
    return { x: po.cx - (lx * c - ly * sn), y: po.cy + (lx * sn + ly * c) };
  }
  function drawContainer(g, a, s, tilt) {
    var liq = rgba(a.liq || [200, 200, 200], 0.85);
    if (a.cont === "jug") drawJug(g, s, liq, true, tilt);
    else if (a.cont === "pitcher") drawJug(g, s, liq, false, tilt);
    else if (a.cont === "bottle") drawBottle(g, s, rgba(a.liq, 0.92), tilt);
    else if (a.cont === "ghee") { g.save(); g.rotate(tilt || 0); drawGheeJar(g, s); g.restore(); }
  }
  function drawPours(g) {
    var C = ST.R.cook, s = surf();
    C.pours.forEach(function (po) {
      var t = po.t, ps = 0.55, pe = 0.55 + po.dur, mv = easeInOut(t / 0.4);
      var x = lerp(po.fx, po.x, mv), y = lerp(po.fy, po.y, mv) - Math.sin(mv * Math.PI) * 40;
      var maxT = po.spice ? 2.5 : (SPOUT[po.a.cont] || SPOUT.jug)[2];
      var tilt = t < 0.35 ? 0 : t < ps ? maxT * easeInOut((t - 0.35) / 0.2) : t < pe ? maxT + (po.spice ? Math.sin(t * 30) * 0.25 : Math.sin(t * 5) * 0.04) : maxT * (1 - easeInOut((t - pe) / 0.35));
      var fade = t > pe + 0.2 ? 1 - (t - pe - 0.2) / 0.3 : 1;
      po.cx = x; po.cy = y;
      if (!po.spice && t > ps && t < pe) {
        var sp = spoutPt(po, tilt), ix = s.cx + s.rx * 0.18, iy = s.cy - s.ry * 0.12, w = 7 * (ST.portrait ? 0.8 : 1) * Math.min(1, (t - ps) * 5, (pe - t) * 5);
        g.strokeStyle = rgba(po.a.liq, 0.88); g.lineWidth = w; g.lineCap = "round";
        g.beginPath(); g.moveTo(sp.x, sp.y); g.quadraticCurveTo(sp.x - 18 + Math.sin(t * 20) * 2, sp.y + 30, ix, iy); g.stroke();
        g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = w * 0.3; g.stroke();
        g.fillStyle = rgba(shade(po.a.liq, 0.3), 0.6); ell(g, ix, iy, 12 + Math.sin(t * 25) * 3, 5); g.fill();
      }
      g.save(); g.globalAlpha = clamp(fade, 0, 1); g.translate(x, y);
      if (po.spice) { g.scale(-1, 1); drawSpiceJar(g, po.s, po.a.powder, tilt); }
      else { g.scale(-1, 1); drawContainer(g, po.a, po.s, tilt); }
      g.restore();
    });
  }
  function drawCellItem(g, a, x, y, s, alpha) {
    g.save(); g.translate(x, y); if (alpha != null) g.globalAlpha = alpha;
    if (a.kind === "liquid") drawContainer(g, a, s, 0);
    else if (a.kind === "spice") drawSpiceJar(g, s * 0.95, a.powder, 0);
    else {
      drawDish(g, s * 0.52);
      if (a.kind === "breast") { drawSpr(g, "breast", -s * 0.06, -s * 0.06, s * 0.62, -0.3); drawSpr(g, "breast", s * 0.08, s * 0.1, s * 0.62, 0.2); }
      else {
        var rr = seeded(a.id.length * 13 + a.n), n = Math.min(a.n, a.sink ? 16 : 6), ps = clamp((a.size || 20) * 0.8, 8, s * 0.42) * (a.sink ? 1 : 1);
        if (a.melt) drawSpr(g, a.piece, 0, -2, s * 0.62, 0.1);
        else for (var i = 0; i < n; i++) drawSpr(g, a.piece, (rr() - 0.5) * s * 0.55, (rr() - 0.5) * s * 0.4, ps * (ST.portrait ? 0.85 : 1), rr() * TAU, a.caramel ? 0 : null);
      }
    }
    g.restore();
  }
  function drawTray(g) {
    var C = ST.R.cook, L = ST.L, tr = L.tray, s = cellSize(), t = ST.t;
    g.fillStyle = "rgba(60,30,10,.25)"; rrect(g, tr.x + 6, tr.y + 10, tr.w, tr.h, 22); g.fill();
    var tg = g.createLinearGradient(tr.x, tr.y, tr.x, tr.y + tr.h); tg.addColorStop(0, "#C9935A"); tg.addColorStop(1, "#A87240");
    g.fillStyle = tg; rrect(g, tr.x, tr.y, tr.w, tr.h, 22); g.fill();
    g.fillStyle = "rgba(250,246,240,.9)"; rrect(g, tr.x + 7, tr.y + 7, tr.w - 14, tr.h - 14, 16); g.fill();
    var firstFree = -1;
    ST.r.add.forEach(function (a, i) {
      var c = L.cells[i], used = !!C.used[a.id], held = ST.drag && ST.drag.kind === "tray" && ST.drag.idx === i && ST.drag.moved;
      if (!used && firstFree < 0) firstFree = i;
      var bob = used || held ? 0 : Math.sin(t * 2 + i * 0.9) * 1.5;
      g.fillStyle = used ? "rgba(74,124,89,.08)" : "rgba(232,215,193,.55)"; rrect(g, c.x - c.w / 2 + 2, c.y - c.h / 2 + 2, c.w - 4, c.h - 4, 12); g.fill();
      if (!held) drawCellItem(g, a, c.x, c.y - c.h * 0.12 + bob, s, used ? 0.32 : 1);
      label(g, a.name, c.x, c.y + c.h / 2 - (ST.portrait ? 10 : 12), ST.portrait ? 12 : 13, { bg: used ? "rgba(74,124,89,.85)" : "rgba(44,34,30,.82)", color: "#FAF6F0" });
      if (used) checkBadge(g, c.x + c.w / 2 - 14, c.y - c.h / 2 + 14, 9);
    });
    ST._firstFree = firstFree;
  }
  function knobLabelPos(i) {
    var k = ST.L.knob, th = (-135 + 90 * i) * Math.PI / 180, R = k.r * (ST.portrait ? 1.75 : 1.85);
    return { x: k.x + Math.sin(th) * R, y: k.y - Math.cos(th) * R };
  }
  function drawKnob(g) {
    var k = ST.L.knob, C = ST.R.cook, tg = heatTarget();
    C.knobA = lerp(C.knobA == null ? -135 : C.knobA, -135 + 90 * C.heat, 0.25);
    g.fillStyle = "rgba(50,25,10,.25)"; ell(g, k.x + 4, k.y + 7, k.r * 1.32, k.r * 1.32); g.fill();
    g.fillStyle = radial(g, k.x, k.y, k.r * 1.32, "#F4F6F7", "#9AA3A9"); ell(g, k.x, k.y, k.r * 1.3, k.r * 1.3); g.fill();
    for (var i = 0; i < 4; i++) {
      var th = (-135 + 90 * i) * Math.PI / 180;
      g.strokeStyle = i === 0 ? "#6B625C" : ["", "#E8A25A", "#D97736", "#B5432A"][i]; g.lineWidth = 3;
      g.beginPath(); g.moveTo(k.x + Math.sin(th) * k.r * 1.08, k.y - Math.cos(th) * k.r * 1.08); g.lineTo(k.x + Math.sin(th) * k.r * 1.26, k.y - Math.cos(th) * k.r * 1.26); g.stroke();
    }
    g.save(); g.translate(k.x, k.y); g.rotate(C.knobA * Math.PI / 180);
    g.fillStyle = radial(g, 0, 0, k.r, "#4A3F3A", "#16110F"); ell(g, 0, 0, k.r, k.r); g.fill();
    g.fillStyle = "#2C221E"; rrect(g, -k.r * 0.22, -k.r * 0.95, k.r * 0.44, k.r * 1.9, k.r * 0.2); g.fill();
    g.fillStyle = "rgba(255,255,255,.12)"; rrect(g, -k.r * 0.16, -k.r * 0.9, k.r * 0.12, k.r * 1.7, 3); g.fill();
    g.fillStyle = "#D97736"; rrect(g, -k.r * 0.07, -k.r * 0.92, k.r * 0.14, k.r * 0.5, 2); g.fill();
    g.restore();
    if (C.temp > 0.05) { g.fillStyle = "rgba(255,120,40," + (0.5 + 0.3 * Math.sin(ST.t * 6)) + ")"; ell(g, k.x, k.y + k.r * 1.55, 4, 4); g.fill(); }
    for (i = 0; i < 4; i++) {
      var lp = knobLabelPos(i), on = C.heat === i;
      label(g, HEAT_NAMES[i], lp.x, lp.y, ST.portrait ? 12 : 13, { bg: on ? (i === tg ? "#4A7C59" : "#D97736") : "rgba(250,246,240,.95)", color: on ? "#fff" : "#2C221E", border: i === tg && !on ? "#4A7C59" : null });
    }
    if (!ST.portrait) label(g, "مفتاح النار", k.x, k.y - k.r * 2.55, 13, { bg: "rgba(44,34,30,.8)", color: "#FAF6F0" });
  }
  function drawGauge(g) {
    var gg = ST.L.gauge, C = ST.R.cook, r = ST.r;
    g.fillStyle = "rgba(50,25,10,.2)"; ell(g, gg.x + 3, gg.y + 6, gg.r + 8, gg.r + 8); g.fill();
    g.fillStyle = "rgba(250,246,240,.96)"; ell(g, gg.x, gg.y, gg.r + 8, gg.r + 8); g.fill();
    g.strokeStyle = "#E8D7C1"; g.lineWidth = gg.r * 0.2; ell(g, gg.x, gg.y, gg.r * 0.82, gg.r * 0.82); g.stroke();
    C._dd = lerp(C._dd || 0, C.done, 0.15);
    var cg = g.createLinearGradient(gg.x - gg.r, gg.y, gg.x + gg.r, gg.y); cg.addColorStop(0, "#D97736"); cg.addColorStop(1, C.finished ? "#4A7C59" : "#F2A65A");
    g.strokeStyle = C.finished ? "#4A7C59" : cg; g.lineCap = "round"; g.beginPath(); g.arc(gg.x, gg.y, gg.r * 0.82, -Math.PI / 2, -Math.PI / 2 + TAU * C._dd); g.stroke();
    label(g, Math.round(C._dd * 100) + "%", gg.x, gg.y - gg.r * 0.12, ST.portrait ? 16 : 20, { pill: false, color: "#2C221E" });
    label(g, "النضج", gg.x, gg.y + gg.r * 0.36, ST.portrait ? 11 : 13, { pill: false, color: "#6A5648" });
    if (!ST.portrait) {
      var used = r.add.filter(function (a) { return C.used[a.id]; }).length;
      label(g, "المكوّنات " + used + "/" + r.add.length, gg.x, gg.y + gg.r + 30, 13, { bg: "rgba(44,34,30,.8)", color: "#FAF6F0" });
      label(g, "المطلوب: نار " + HEAT_NAMES[r.heat], gg.x, gg.y + gg.r + 60, 13, { bg: "rgba(74,124,89,.9)", color: "#fff" });
    }
  }
  function spoonSeg() {
    var sp = ST.R.cook.spoon, L = ST.L.spoon, len = 200 * L.s;
    return { x0: L.x, y0: L.y, x1: L.x + Math.cos(L.ang) * len, y1: L.y + Math.sin(L.ang) * len };
  }
  function drawSpoonTool(g) {
    var C = ST.R.cook, sp = C.spoon, L = ST.L.spoon, sk = ST.r.vessel === "skillet";
    if (sp.held) {
      var inPot = insidePot(sp.x, sp.y, 0.95);
      drawSpoon(g, sp.x, sp.y, ST.portrait ? -0.75 : -0.95, L.s * 1.05, sk, inPot && C.level > 0.05 && !sk ? rgba(C.col, 0.6) : null);
    } else {
      var e = easeOut(sp.back), x = lerp(sp.x || L.x, L.x, e), y = lerp(sp.y || L.y, L.y, e);
      if (!ST.portrait) { g.fillStyle = "rgba(250,246,240,.9)"; ell(g, L.x, L.y + 2, 34, 26); g.fill(); g.strokeStyle = "rgba(74,124,89,.6)"; g.lineWidth = 2; ell(g, L.x, L.y + 2, 34, 26); g.stroke(); }
      drawSpoon(g, x, y, L.ang, L.s, sk);
    }
  }
  function drawHints(g) {
    var C = ST.R.cook, L = ST.L, t = ST.t, pulse = 0.5 + 0.5 * Math.sin(t * 4), target = null, txt = "";
    if (ST.drag) return;
    var anyUsed = ST.r.add.some(function (a) { return C.used[a.id]; });
    if (!anyUsed && ST._firstFree >= 0) { var c = L.cells[ST._firstFree]; target = { x: c.x, y: c.y - 6, r: 44 }; }
    else if (C.heat === 0 && anyUsed) { target = { x: L.knob.x, y: L.knob.y, r: L.knob.r * 1.5 }; }
    else if (!C.finished && C.turns < 1.2 && ST.r.vessel !== "skillet" && C.temp > 0.1 && !C.spoon.held) { target = { x: L.spoon.x + 30, y: L.spoon.y - 20, r: 46 }; txt = ST.portrait ? "" : "حرّكي بالملعقة"; }
    if (target) {
      g.save(); g.strokeStyle = "rgba(217,119,54," + (0.45 + pulse * 0.5) + ")"; g.lineWidth = 3.5; g.setLineDash([8, 6]); g.lineDashOffset = -t * 30;
      ell(g, target.x, target.y, target.r + pulse * 6, target.r + pulse * 6); g.stroke(); g.restore();
      if (txt) label(g, txt, target.x, target.y + target.r + 22, 13, { bg: "#D97736", color: "#fff" });
    }
  }
  function drawCook(g) {
    drawStove(g); drawPot(g); drawPours(g); drawTray(g); drawKnob(g); drawGauge(g); drawSpoonTool(g); drawGuideCook(g);
    var d = ST.drag;
    if (d && d.kind === "tray" && d.moved) {
      var a = ST.r.add[d.idx], over = insidePot(d.x, d.y, 1.05);
      if (over) { var p = ST.L.pot; g.save(); g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 4; g.setLineDash([10, 8]); g.lineDashOffset = -ST.t * 40; ell(g, p.cx, p.cy, p.rx - 4, p.ry - 4); g.stroke(); g.restore(); }
      g.fillStyle = "rgba(40,20,10,.22)"; ell(g, d.x + 12, d.y + 34, cellSize() * 0.5, cellSize() * 0.2); g.fill();
      drawCellItem(g, a, d.x, d.y, cellSize() * 1.2, 1);
    }
  }

  /* ---------- إدخال المرحلة 2 ---------- */
  function segDist(px, py, s) { var vx = s.x1 - s.x0, vy = s.y1 - s.y0, l2 = vx * vx + vy * vy, u = clamp(((px - s.x0) * vx + (py - s.y0) * vy) / l2, 0, 1); var dx = px - (s.x0 + vx * u), dy = py - (s.y0 + vy * u); return Math.sqrt(dx * dx + dy * dy); }
  function cookDown(p) {
    var C = ST.R.cook, L = ST.L, i;
    for (i = 0; i < L.cells.length; i++) { var c = L.cells[i]; if (Math.abs(p.x - c.x) < c.w / 2 && Math.abs(p.y - c.y) < c.h / 2) { if (C.used[ST.r.add[i].id]) return true; ST.drag = { kind: "tray", idx: i, sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false }; SFX.tick(); return true; } }
    for (i = 0; i < 4; i++) { var lp = knobLabelPos(i); if (Math.abs(p.x - lp.x) < 34 && Math.abs(p.y - lp.y) < 16) { setHeat(i); return true; } }
    var k = L.knob; if (Math.hypot(p.x - k.x, p.y - k.y) < k.r * 1.35) { ST.drag = { kind: "knob", sx: p.x, sy: p.y, moved: false }; return true; }
    if (segDist(p.x, p.y, spoonSeg()) < 28) { startSpoon(p); return true; }
    if (insidePot(p.x, p.y, 0.97)) {
      if (ST.r.vessel === "skillet") {
        var s = surf(), hit = null;
        C.fl.forEach(function (f) { if (f.type === "breast" && f.landed) { var pp = flPos(f, s); if (Math.abs(p.x - pp.x) < f.s * 0.55 && Math.abs(p.y - pp.y) < f.s * 0.38) hit = f; } });
        if (hit) { ST.drag = { kind: "breast", f: hit, sx: p.x, sy: p.y, moved: false }; return true; }
      }
      startSpoon(p); return true;
    }
    return false;
  }
  function startSpoon(p) {
    var C = ST.R.cook, s = surf();
    C.spoon.held = true; C.spoon.x = p.x; C.spoon.y = p.y; C.spoon.back = 0;
    ST.drag = { kind: "spoon", sx: p.x, sy: p.y, moved: false, pa: Math.atan2((p.y - s.cy) / s.ry, (p.x - s.cx) / s.rx), lt: ST.now };
  }
  function cookMove(p) {
    var d = ST.drag, C = ST.R.cook; if (!d) return;
    if (Math.abs(p.x - d.sx) + Math.abs(p.y - d.sy) > 9) d.moved = true;
    if (d.kind === "tray") { d.x = p.x; d.y = p.y; }
    else if (d.kind === "knob") {
      var k = ST.L.knob, ang = Math.atan2(p.x - k.x, -(p.y - k.y)) * 180 / Math.PI;
      if (d.moved && Math.hypot(p.x - k.x, p.y - k.y) > k.r * 0.4) { var best = 0, bd = 1e9; for (var i = 0; i < 4; i++) { var dd = Math.abs(ang - (-135 + 90 * i)); if (dd < bd) { bd = dd; best = i; } } setHeat(best); }
    } else if (d.kind === "breast") { if (d.moved) { d.kind = "spoon"; startSpoon(p); } }
    else if (d.kind === "spoon") {
      C.spoon.x = p.x; C.spoon.y = p.y;
      var s = surf(), nx = (p.x - s.cx) / s.rx, ny = (p.y - s.cy) / s.ry, rr = Math.sqrt(nx * nx + ny * ny);
      var a = Math.atan2(ny, nx), da = a - d.pa; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU;
      var dtm = Math.max(1 / 240, (ST.now - d.lt) / 1000); d.lt = ST.now; d.pa = a;
      if (rr < 1.05 && rr > 0.1) {
        var inst = clamp(da / dtm, -14, 14) * (ST.r.vessel === "skillet" ? 0.4 : 1);
        C.omega = lerp(C.omega, clamp(inst * 0.7, -7, 7), 0.22);
        C.turns += Math.abs(da) / TAU;
        if (Math.abs(inst) > 1.4) { SFX.swish(); if (Math.random() < 0.25 && C.level > 0.05) ST.rings.push({ x: p.x, y: p.y, r: 4, max: 22, life: 0, dur: 0.5 }); }
      }
    }
  }
  function cookUp(p) {
    var d = ST.drag, C = ST.R.cook; if (!d) return;
    if (d.kind === "tray") { if (d.moved && insidePot(d.x, d.y, 1.05)) addItem(d.idx, d.x, d.y); else if (!d.moved) addItem(d.idx, null, null); }
    else if (d.kind === "knob") { if (!d.moved) setHeat((C.heat + 1) % 4); }
    else if (d.kind === "breast") { if (!d.moved && d.f.flipT < 0) { d.f.flipT = 0; C.flips++; SFX.flip(); } }
    else if (d.kind === "spoon") { C.spoon.held = false; C.spoon.back = 0; }
  }

  /* ================= مؤشر الخطوة التالية (يُرسم على الـ Canvas) ================= */
  var GCOL = { amber: "#F29D38", amberGlow: "rgba(242,157,56,.75)", green: "#3E9B5F", greenGlow: "rgba(62,155,95,.75)", cream: "rgba(255,248,232,.95)" };
  function gArrowHead(g, x, y, ux, uy, s, col) {
    var px = -uy, py = ux;
    g.beginPath();
    g.moveTo(x + ux * s * 0.35, y + uy * s * 0.35);
    g.lineTo(x - ux * s + px * s * 0.6, y - uy * s + py * s * 0.6);
    g.lineTo(x - ux * s * 0.5, y - uy * s * 0.5);
    g.lineTo(x - ux * s - px * s * 0.6, y - uy * s - py * s * 0.6);
    g.closePath();
    g.fillStyle = col; g.fill();
    g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,.9)"; g.lineJoin = "round"; g.stroke();
  }
  function gDot(g, x, y, r, col) {
    g.save(); g.shadowColor = col; g.shadowBlur = r * 2.2;
    g.fillStyle = col; ell(g, x, y, r, r); g.fill();
    g.shadowBlur = 0; g.fillStyle = "#FFFDF6"; ell(g, x, y, r * 0.48, r * 0.48); g.fill();
    g.restore();
  }
  function gQuad(x0, y0, cx, cy, x1, y1, u) { var a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u; return { x: a * x0 + b * cx + c * x1, y: a * y0 + b * cy + c * y1 }; }
  /* سهم منحني متحرك من (x0,y0) إلى (x1,y1) */
  function gArc(g, x0, y0, x1, y1, bend, col, glow) {
    var t = ST.t, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
    var nx = -dy / L, ny = dx / L, cx = mx + nx * bend * L, cy = my + ny * bend * L;
    var k = ST.portrait ? 0.85 : 1;
    g.save(); g.lineCap = "round";
    g.strokeStyle = "rgba(255,246,226,.6)"; g.lineWidth = 11 * k;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke();
    g.shadowColor = glow; g.shadowBlur = 14;
    g.setLineDash([14 * k, 10 * k]); g.lineDashOffset = -t * 52;
    g.strokeStyle = col; g.lineWidth = 5 * k; g.stroke(); g.setLineDash([]);
    g.shadowBlur = 0;
    var e = gQuad(x0, y0, cx, cy, x1, y1, 0.97), hx = x1 - e.x, hy = y1 - e.y, hl = Math.hypot(hx, hy) || 1;
    gArrowHead(g, x1, y1, hx / hl, hy / hl, 20 * k, col);
    for (var i = 0; i < 2; i++) { var u = (t * 0.55 + i * 0.5) % 1; var p = gQuad(x0, y0, cx, cy, x1, y1, u * 0.92); g.globalAlpha = Math.sin(u * Math.PI); gDot(g, p.x, p.y, 7 * k, col); }
    g.restore();
  }
  /* حلقة نابضة متوهجة */
  function gRing(g, x, y, rx, ry, col, glow) {
    var t = ST.t, pu = 0.5 + 0.5 * Math.sin(t * 5);
    g.save();
    g.shadowColor = glow; g.shadowBlur = 16 + pu * 10;
    g.strokeStyle = col; g.lineWidth = 4; ell(g, x, y, rx + pu * 4, ry + pu * 4); g.stroke();
    g.shadowBlur = 0;
    var w = (t * 0.9) % 1; g.globalAlpha = 1 - w; g.lineWidth = 3;
    ell(g, x, y, rx + 6 + w * 22, ry + 6 + w * 22 * (ry / rx)); g.stroke();
    g.restore();
  }
  function gRoundRing(g, x, y, w, h, col, glow) {
    var t = ST.t, pu = 0.5 + 0.5 * Math.sin(t * 5), e = 3 + pu * 4;
    g.save(); g.shadowColor = glow; g.shadowBlur = 14 + pu * 10; g.strokeStyle = col; g.lineWidth = 3.5;
    rrect(g, x - w / 2 - e, y - h / 2 - e, w + e * 2, h + e * 2, (h + e * 2) / 2); g.stroke(); g.restore();
  }
  /* سهم مستقيم يرتدّ نحو الهدف؛ (ux,uy) اتجاه الإشارة */
  function gBounce(g, x, y, ux, uy, col, len) {
    var t = ST.t, b = Math.abs(Math.sin(t * 5.2)) * 10, L2 = len || 34;
    var tx = x - ux * (6 + b), ty = y - uy * (6 + b), sx = tx - ux * L2, sy = ty - uy * L2;
    g.save(); g.lineCap = "round";
    g.strokeStyle = "rgba(255,246,226,.85)"; g.lineWidth = 11; g.beginPath(); g.moveTo(sx, sy); g.lineTo(tx - ux * 8, ty - uy * 8); g.stroke();
    g.shadowColor = col; g.shadowBlur = 12; g.strokeStyle = col; g.lineWidth = 6; g.stroke(); g.shadowBlur = 0;
    gArrowHead(g, tx, ty, ux, uy, 18, col);
    g.restore();
  }
  /* سهم دوّار حول دائرة/قطع ناقص */
  function gSwirl(g, cx, cy, rx, ry, col, glow) {
    var t = ST.t, a0 = -t * 2.1, span = TAU * 0.78, n = 48, i;
    g.save(); g.lineCap = "round";
    g.strokeStyle = "rgba(255,246,226,.55)"; g.lineWidth = 10;
    g.beginPath(); for (i = 0; i <= n; i++) { var a = a0 - span * i / n; var x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry; if (!i) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke();
    g.shadowColor = glow; g.shadowBlur = 14; g.setLineDash([12, 9]); g.lineDashOffset = t * 40; g.strokeStyle = col; g.lineWidth = 5; g.stroke(); g.setLineDash([]); g.shadowBlur = 0;
    var ux = Math.sin(a0), uy = -Math.cos(a0) * (ry / rx), ul = Math.hypot(ux, uy) || 1;
    gArrowHead(g, cx + Math.cos(a0) * rx, cy + Math.sin(a0) * ry, ux / ul, uy / ul, 20, col);
    g.restore();
    return { x: cx + Math.cos(a0) * rx, y: cy + Math.sin(a0) * ry, a: a0 };
  }
  function gBadge(g, text, x, y, col) {
    var pu = 1 + 0.06 * Math.sin(ST.t * 6);
    g.save(); g.translate(x, y); g.scale(pu, pu);
    g.shadowColor = "rgba(40,20,10,.35)"; g.shadowBlur = 10; g.shadowOffsetY = 3;
    label(g, text, 0, 0, ST.portrait ? 14 : 16, { bg: col, color: "#fff", weight: 800 });
    g.restore();
  }

  /* --- المرحلة 1 --- */
  function guideNextSlot(it) { var fs = freeSlots(it); return fs.length ? fs[fs.length - 1] : -1; }
  function guidePrepUnder(g, it, bp) {
    if (it.st !== "board") return;
    var L = itemLen(it), H = itemH(it), pu = 0.5 + 0.5 * Math.sin(ST.t * 3.2);
    var gr = g.createRadialGradient(bp.x, bp.y, H * 0.2, bp.x, bp.y, L * 0.75);
    gr.addColorStop(0, "rgba(255,236,180," + (0.5 + pu * 0.25).toFixed(3) + ")"); gr.addColorStop(1, "rgba(255,236,180,0)");
    g.fillStyle = gr; ell(g, bp.x, bp.y, L * 0.75, H * 0.75 + 30); g.fill();
  }
  function guidePrepOver(g, it, bp) {
    if (it.st !== "board" || (ST.drag && ST.drag.moved)) { ST.guide = { kind: "cut-active" }; return; }
    var k = guideNextSlot(it); if (k < 0) return;
    var t = ST.t, L = itemLen(it), H = itemH(it), sx = bp.x + slotX(it, k), pu = 0.5 + 0.5 * Math.sin(t * 5);
    var y0 = bp.y - H / 2 - 30, y1 = bp.y + H / 2 + 30;
    g.save(); g.lineCap = "round";
    g.strokeStyle = "rgba(255,246,226,.75)"; g.lineWidth = 10; g.beginPath(); g.moveTo(sx, y0); g.lineTo(sx, y1); g.stroke();
    g.shadowColor = GCOL.amberGlow; g.shadowBlur = 12 + pu * 12;
    g.setLineDash([10, 8]); g.lineDashOffset = -t * 36; g.strokeStyle = GCOL.amber; g.lineWidth = 4.5; g.stroke(); g.setLineDash([]);
    g.restore();
    var u = (t * 0.9) % 1; g.save(); g.globalAlpha = Math.sin(u * Math.PI); gDot(g, sx, lerp(y0, y1, u), 7, GCOL.amber); g.restore();
    /* أسهم منزلقة فوق المكوّن تشير إلى اتجاه السحب */
    var cy = y0 - 22, xa = bp.x + L / 2 + 34, xb = bp.x - L / 2 - 34;
    g.save();
    for (var i = 0; i < 4; i++) {
      var w = (t * 0.6 + i / 4) % 1, x = lerp(xa, xb, w), al = Math.sin(w * Math.PI);
      g.globalAlpha = al; g.strokeStyle = GCOL.amber; g.lineWidth = 5; g.lineCap = "round"; g.lineJoin = "round";
      g.shadowColor = GCOL.amberGlow; g.shadowBlur = 10;
      g.beginPath(); g.moveTo(x + 7, cy - 11); g.lineTo(x - 5, cy); g.lineTo(x + 7, cy + 11); g.stroke();
    }
    g.restore();
    gBadge(g, ST.portrait ? "اسحبي السكين هنا" : "اسحبي السكين عبر الخط المضيء", sx, y1 + 22, GCOL.amber);
    ST.guide = { kind: "cut", slot: k, x: sx, y: bp.y };
  }

  /* --- المرحلة 2 --- */
  function guideBreastReady() {
    var C = ST.R.cook, s = surf(), out = null;
    C.fl.forEach(function (f) {
      if (out || f.type !== "breast" || !f.landed || f.flipT >= 0) return;
      var down = 1 - f.up;
      if (f.side[down] >= 0.85 && f.side[f.up] < 0.9) out = { f: f, p: flPos(f, s) };
    });
    return out;
  }
  function drawGuideCook(g) {
    var C = ST.R.cook, r = ST.r, L = ST.L, p = L.pot, sk = r.vessel === "skillet";
    ST.guide = { kind: "none" };
    if (ST.drag && (ST.drag.moved || ST.drag.kind === "spoon")) { ST.guide = { kind: "busy" }; return; }
    if (C.finished) { ST.guide = { kind: "next" }; return; }
    var tg = heatTarget(), anyUsed = r.add.some(function (a) { return C.used[a.id]; });
    var nextIdx = -1; for (var i = 0; i < r.add.length; i++) if (!C.used[r.add[i].id]) { nextIdx = i; break; }
    var br = sk ? guideBreastReady() : null;
    if (br) {
      var f = br.f, q = br.p, w = f.s * 0.42, top = q.y - f.s * 0.3;
      g.save(); g.lineCap = "round"; g.shadowColor = GCOL.amberGlow; g.shadowBlur = 14;
      g.strokeStyle = "rgba(255,246,226,.7)"; g.lineWidth = 10; g.beginPath(); g.ellipse(q.x, top, w, w * 0.55, 0, Math.PI, TAU); g.stroke();
      g.setLineDash([11, 8]); g.lineDashOffset = -ST.t * 40; g.strokeStyle = GCOL.amber; g.lineWidth = 5; g.stroke(); g.setLineDash([]); g.restore();
      gArrowHead(g, q.x + w, top + 2, 0.15, 1, 18, GCOL.amber);
      gRing(g, q.x, q.y, f.s * 0.5, f.s * 0.34, GCOL.amber, GCOL.amberGlow);
      gBadge(g, "اقلبي", q.x, top - w * 0.55 - 18, GCOL.amber);
      ST.guide = { kind: "flip", x: q.x, y: q.y };
      return;
    }
    if (C.heat !== tg && (anyUsed || C.heat > 0)) {
      var lp = knobLabelPos(tg), k = L.knob, vx = lp.x - k.x, vy = lp.y - k.y, vl = Math.hypot(vx, vy) || 1;
      g.save(); g.font = "800 " + (ST.portrait ? 12 : 13) + "px " + FONT; var tw = g.measureText(HEAT_NAMES[tg]).width + 18; g.restore();
      var col = C.heat === 0 ? GCOL.amber : GCOL.green, glow = C.heat === 0 ? GCOL.amberGlow : GCOL.greenGlow;
      gRoundRing(g, lp.x, lp.y, tw, ST.portrait ? 21 : 23, col, glow);
      var ux = -vx / vl, uy = -vy / vl;
      gBounce(g, lp.x - ux * (tw / 2 + 4), lp.y - uy * 14, ux, uy, col, ST.portrait ? 26 : 34);
      if (!ST.portrait) gBadge(g, C.heat === 0 ? "أشعلي النار: " + HEAT_NAMES[tg] : "اضبطي النار: " + HEAT_NAMES[tg], k.x, k.y + k.r * 2.55, col);
      ST.guide = { kind: "heat", target: tg, x: lp.x, y: lp.y };
      return;
    }
    if (nextIdx >= 0) {
      var c = L.cells[nextIdx];
      gRoundRing(g, c.x, c.y, c.w - 6, c.h - 6, GCOL.amber, GCOL.amberGlow);
      var tx = p.cx + (ST.portrait ? 30 : 60), ty = p.cy - p.ry * (ST.portrait ? 0.1 : 0.15);
      var sx0 = c.x - (ST.portrait ? 0 : c.w * 0.45), sy0 = c.y - c.h * (ST.portrait ? 0.5 : 0.2);
      gArc(g, sx0, sy0, tx, ty, ST.portrait ? -0.28 : 0.32, GCOL.amber, GCOL.amberGlow);
      if (!ST.portrait) gBadge(g, "التالي: " + r.add[nextIdx].name, (sx0 + tx) / 2, Math.min(sy0, ty) - 60, GCOL.amber);
      ST.guide = { kind: "add", id: r.add[nextIdx].id, x: c.x, y: c.y };
      return;
    }
    if (!sk) {
      var s = surf(), head = gSwirl(g, s.cx, s.cy, s.rx * 0.55, s.ry * 0.55, GCOL.green, GCOL.greenGlow);
      g.save(); g.globalAlpha = 0.55; drawSpoon(g, head.x, head.y, (ST.portrait ? -0.75 : -0.95), ST.L.spoon.s * 0.8, false, null); g.restore();
      var sg = spoonSeg(); gRing(g, lerp(sg.x0, sg.x1, 0.35), lerp(sg.y0, sg.y1, 0.35), 34, 26, GCOL.green, GCOL.greenGlow);
      gBadge(g, "حرّكي بحركة دائرية", s.cx, s.cy - s.ry * 0.95, GCOL.green);
      ST.guide = { kind: "stir" };
      return;
    }
    ST.guide = { kind: "wait" };
  }

  /* --- المرحلة 3 --- */
  function drawGuideServe(g) {
    var S = ST.R.serve, L = ST.L;
    if (!S || Object.keys(S.garn).length) { ST.guide = { kind: "done" }; return; }
    if (ST.drag && ST.drag.moved) { ST.guide = { kind: "busy" }; return; }
    var c = L.gcells[0], d = L.dish;
    gRoundRing(g, c.x, c.y, c.w - 4, c.h - 4, GCOL.amber, GCOL.amberGlow);
    gArc(g, c.x - c.w * 0.45, c.y - c.h * 0.15, d.cx + d.rx * 0.2, d.cy - d.ry * 0.1, ST.portrait ? 0.3 : 0.25, GCOL.amber, GCOL.amberGlow);
    gBadge(g, "زيّني الطبق", d.cx + d.rx * 0.35, d.cy - d.ry * 0.82, GCOL.amber);
    ST.guide = { kind: "garnish" };
  }

  /* --- سهم نحو زر «التالي» (بإحداثيات الشاشة) --- */
  function drawGuideNext(g) {
    var ready = (ST.stage === 1 && ST.R.prepDone) || (ST.stage === 2 && ST.R.cook && ST.R.cook.finished);
    if (!ready) return;
    var nx = ST.root.querySelector("#ksNext"); if (!nx || nx.hidden) return;
    var a = nx.getBoundingClientRect(), b = ST.cv.getBoundingClientRect();
    var x = clamp(a.left + a.width / 2 - b.left, 30, ST.W - 30);
    if (a.bottom > b.top + 4) return;
    gBounce(g, x, 4, 0, -1, GCOL.green, 30);
    ST.guide = { kind: "next" };
  }

  /* ================= المرحلة 3: التقديم والتقييم ================= */
  function well() {
    var d = ST.L.dish, bowl = ST.r.dish === "bowl";
    return { cx: d.cx, cy: d.cy + (bowl ? 6 : 2), rx: d.rx * (bowl ? 0.74 : 0.7), ry: d.ry * (bowl ? 0.7 : 0.66) };
  }
  function drawDishServe(g) {
    var d = ST.L.dish, R = ST.R, res = R.result, r = ST.r, t = ST.t, w = well(), bowl = r.dish === "bowl", ps = ST.L.pieceScale;
    g.fillStyle = "rgba(50,25,10,.3)"; ell(g, d.cx + 14, d.cy + 22, d.rx * 1.02, d.ry * 0.98); g.fill();
    /* مفرش */
    g.save(); g.globalAlpha = 0.95; g.fillStyle = "#4A7C59"; g.translate(d.cx, d.cy); g.rotate(-0.08);
    rrect(g, -d.rx * 1.18, -d.ry * 1.12, d.rx * 2.36, d.ry * 2.24, 26); g.fill();
    g.strokeStyle = "rgba(250,246,240,.5)"; g.lineWidth = 2; g.setLineDash([6, 6]); rrect(g, -d.rx * 1.12, -d.ry * 1.06, d.rx * 2.24, d.ry * 2.12, 22); g.stroke(); g.setLineDash([]);
    g.restore();
    g.fillStyle = "rgba(30,15,5,.3)"; ell(g, d.cx + 8, d.cy + 14, d.rx, d.ry); g.fill();
    var og = g.createRadialGradient(d.cx - d.rx * 0.3, d.cy - d.ry * 0.4, d.rx * 0.1, d.cx, d.cy, d.rx);
    og.addColorStop(0, "#FFFFFF"); og.addColorStop(0.7, "#F4EEE4"); og.addColorStop(1, "#DCD0BF");
    g.fillStyle = og; ell(g, d.cx, d.cy, d.rx, d.ry); g.fill();
    g.strokeStyle = "#D97736"; g.lineWidth = 3; ell(g, d.cx, d.cy, d.rx * 0.93, d.ry * 0.93); g.stroke();
    g.strokeStyle = "rgba(74,124,89,.55)"; g.lineWidth = 1.5; ell(g, d.cx, d.cy, d.rx * 0.89, d.ry * 0.89); g.stroke();
    if (bowl) {
      var ig = g.createLinearGradient(0, w.cy - w.ry, 0, w.cy + w.ry); ig.addColorStop(0, "#D8CCBA"); ig.addColorStop(1, "#F7F2EA");
      g.fillStyle = ig; ell(g, w.cx, w.cy - 4, w.rx * 1.06, w.ry * 1.08); g.fill();
      g.save(); ell(g, w.cx, w.cy, w.rx, w.ry); g.clip();
      var c = res.col;
      var sg = g.createRadialGradient(w.cx - w.rx * 0.25, w.cy - w.ry * 0.3, w.rx * 0.1, w.cx, w.cy, w.rx);
      sg.addColorStop(0, rgba(shade(c, 0.12))); sg.addColorStop(1, rgba(shade(c, -0.15)));
      g.fillStyle = sg; ell(g, w.cx, w.cy, w.rx, w.ry); g.fill();
      ST.dishTex.forEach(function (p, i) { if (i % 2) return; g.fillStyle = i % 4 ? rgba(shade(c, -0.2), 0.18) : rgba(shade(c, 0.3), 0.22); ell(g, w.cx + Math.cos(p.a) * p.r * w.rx, w.cy + Math.sin(p.a) * p.r * w.ry, 2 + p.k * 3, 1.5 + p.k * 2); g.fill(); });
      g.strokeStyle = rgba(shade(c, 0.3), 0.25); g.lineWidth = 2; g.beginPath();
      for (var j = 0; j <= 40; j++) { var u = j / 40, ph = u * 7 + t * 0.15, rad = 0.75 - u * 0.6; var xx = w.cx + Math.cos(ph) * rad * w.rx, yy = w.cy + Math.sin(ph) * rad * w.ry; if (!j) g.moveTo(xx, yy); else g.lineTo(xx, yy); } g.stroke();
      res.pieces.forEach(function (p, i) { var bob = Math.sin(t * 1.5 + i) * 1; drawSpr(g, p.type, w.cx + Math.cos(p.a) * p.r * w.rx * 0.9, w.cy + Math.sin(p.a) * p.r * w.ry * 0.9 + bob, p.s * ps * 1.05, p.rot, p.type === "onionStrip" ? 0.8 : null); });
      gloss(g, w.cx + w.rx * 0.3, w.cy - w.ry * 0.35, w.rx * 0.28, w.ry * 0.12, 0.3);
      g.restore();
      g.strokeStyle = "rgba(120,90,60,.35)"; g.lineWidth = 2; ell(g, w.cx, w.cy, w.rx, w.ry); g.stroke();
    } else if (r.id === "chicken") {
      var rr = seeded(4);
      for (var q = 0; q < 14; q++) drawSpr(g, q % 3 ? "spinachBit" : "pepperDice", w.cx + w.rx * (0.35 + rr() * 0.4), w.cy + (rr() - 0.5) * w.ry * 1.1, 18 * ps, rr() * TAU);
      var brn = res.breasts && res.breasts.length ? res.breasts : [1, 1];
      drawSpr(g, "breast", w.cx - w.rx * 0.25, w.cy - w.ry * 0.32, 150 * ps, -0.15, clamp(brn[0], 0.3, 1.5));
      for (q = 0; q < 4; q++) drawSpr(g, "sliceBreast", w.cx - w.rx * 0.55 + q * w.rx * 0.27, w.cy + w.ry * 0.38 - q * 4, 62 * ps, -0.2 + q * 0.12);
    } else {
      var mg = g.createRadialGradient(w.cx - w.rx * 0.2, w.cy - w.ry * 0.35, w.rx * 0.1, w.cx, w.cy, w.rx * 0.95);
      mg.addColorStop(0, "#F4D27A"); mg.addColorStop(0.7, "#DDAE4C"); mg.addColorStop(1, "#B9862F");
      g.fillStyle = "rgba(90,50,10,.25)"; ell(g, w.cx + 6, w.cy + 10, w.rx * 0.95, w.ry * 0.9); g.fill();
      g.fillStyle = mg; ell(g, w.cx, w.cy, w.rx * 0.92, w.ry * 0.86); g.fill();
      ST.dishTex.forEach(function (p, i) { var x = w.cx + Math.cos(p.a) * p.r * w.rx * 0.88, y = w.cy + Math.sin(p.a) * p.r * w.ry * 0.82; drawSpr(g, i % 6 ? "riceGrain" : "lentilBrown", x, y, (i % 6 ? 12 : 9) * ps, p.rot, null, 0.9); });
      g.fillStyle = "rgba(240,190,60,.28)"; ell(g, w.cx, w.cy, w.rx * 0.9, w.ry * 0.84); g.fill();
      drawSpr(g, "loomiHalf", w.cx + w.rx * 0.35, w.cy - w.ry * 0.25, 30 * ps, 0.4);
      drawSpr(g, "loomiHalf", w.cx - w.rx * 0.45, w.cy + w.ry * 0.2, 26 * ps, 1.2);
      gloss(g, w.cx - w.rx * 0.2, w.cy - w.ry * 0.4, w.rx * 0.35, w.ry * 0.15, 0.35);
    }
    /* التزيين */
    var S = R.serve;
    S.bits.forEach(function (b) {
      var x = w.cx + b.u * w.rx, y = w.cy + b.v * w.ry - b.z;
      if (b.z > 2) { g.fillStyle = "rgba(40,20,10,.12)"; ell(g, x, y + b.z, b.s * 0.35, b.s * 0.14); g.fill(); }
      drawSpr(g, b.type, x, y, b.s * ps * (1 + b.z / 300), b.rot);
    });
  }
  function drawGarnishTray(g) {
    var L = ST.L, S = ST.R.serve, t = ST.t;
    ST.r.garnish.forEach(function (gn, i) {
      var c = L.gcells[i], held = ST.drag && ST.drag.kind === "garn" && ST.drag.idx === i && ST.drag.moved, n = S.garn[gn.id] || 0, sz = ST.portrait ? 34 : 46;
      g.fillStyle = "rgba(250,246,240,.94)"; rrect(g, c.x - c.w / 2, c.y - c.h / 2, c.w, c.h, 16); g.fill();
      g.strokeStyle = n ? "#4A7C59" : "#E8D7C1"; g.lineWidth = 2; g.stroke();
      if (!held) {
        g.save(); g.translate(c.x, c.y - c.h * 0.1 + Math.sin(t * 2 + i) * 1.2); drawDish(g, sz); g.restore();
        var rr = seeded(i * 9 + 3);
        for (var k = 0; k < 6; k++) drawSpr(g, gn.piece, c.x + (rr() - 0.5) * sz * 0.9, c.y - c.h * 0.1 + (rr() - 0.5) * sz * 0.6, (ST.portrait ? 15 : 20), rr() * TAU);
      }
      label(g, gn.name, c.x, c.y + c.h / 2 - 14, ST.portrait ? 12 : 13, { bg: "rgba(44,34,30,.82)", color: "#FAF6F0" });
      if (n) checkBadge(g, c.x + c.w / 2 - 12, c.y - c.h / 2 + 12, 9);
    });
    if (!ST.portrait) label(g, "التزيين", L.gcells[0].x, L.gcells[0].y - L.gcells[0].h / 2 - 18, 14, { bg: "#4A7C59", color: "#fff" });
    var d = ST.drag;
    if (d && d.kind === "garn" && d.moved) { var gn2 = ST.r.garnish[d.idx]; for (var q = 0; q < 5; q++) drawSpr(g, gn2.piece, d.x + Math.cos(q * 1.3) * 12, d.y + Math.sin(q * 1.3) * 9, 22, q); }
  }
  function updateServe(dt) {
    var S = ST.R.serve, w = well();
    S.bits.forEach(function (b) { if (b.z > 0) { b.vz += 900 * dt; b.z = Math.max(0, b.z - b.vz * dt); } });
    S.stAcc = (S.stAcc || 0) + (ST.r.dish === "bowl" ? 7 : 5) * dt;
    while (S.stAcc > 1) { S.stAcc--; var a0 = rnd(0, TAU), r0 = Math.sqrt(Math.random()) * 0.6; ST.steam.push({ x: w.cx + Math.cos(a0) * r0 * w.rx, y: w.cy + Math.sin(a0) * r0 * w.ry, r: rnd(16, 30) * (ST.portrait ? 0.7 : 1), vy: -rnd(16, 28), vx: rnd(-5, 5), life: 0, max: rnd(2.6, 3.8), ph: rnd(0, TAU) }); }
    auLoop(0, false);
  }
  function sprinkle(idx, x, y) {
    var S = ST.R.serve, gn = ST.r.garnish[idx], w = well(), cu = 0, cv = 0;
    if (x != null) { cu = clamp((x - w.cx) / w.rx, -0.6, 0.6); cv = clamp((y - w.cy) / w.ry, -0.6, 0.6); }
    for (var i = 0; i < 9; i++) {
      var u = cu + rnd(-0.35, 0.35), v = cv + rnd(-0.35, 0.35), m = Math.sqrt(u * u + v * v); if (m > 0.82) { u *= 0.82 / m; v *= 0.82 / m; }
      S.bits.push({ type: gn.piece, u: u, v: v, z: 70 + rnd(0, 70), vz: 0, rot: rnd(0, TAU), s: gn.piece === "lemonWedge" ? 30 : (gn.piece === "crouton" ? 20 : 17) });
    }
    if (S.bits.length > 140) S.bits.splice(0, S.bits.length - 140);
    S.garn[gn.id] = (S.garn[gn.id] || 0) + 1;
    SFX.sprinkle(); setTimeout(function () { SFX.sprinkle(); }, 120);
    setTip("رائع! أضفتِ " + gn.name + " للتزيين. " + (ST.r.dish === "bowl" ? "يُقدَّم ساخناً." : "التزيين بكمية معتدلة."), false);
    renderEval();
  }
  function serveDown(p) {
    var L = ST.L;
    for (var i = 0; i < L.gcells.length; i++) { var c = L.gcells[i]; if (Math.abs(p.x - c.x) < c.w / 2 && Math.abs(p.y - c.y) < c.h / 2) { ST.drag = { kind: "garn", idx: i, sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false }; SFX.tick(); return true; } }
    return false;
  }
  function serveMove(p) { var d = ST.drag; if (!d) return; d.x = p.x; d.y = p.y; if (Math.abs(p.x - d.sx) + Math.abs(p.y - d.sy) > 9) d.moved = true; }
  function serveUp(p) {
    var d = ST.drag; if (!d) return;
    var dd = ST.L.dish, dx = (d.x - dd.cx) / dd.rx, dy = (d.y - dd.cy) / dd.ry;
    if (d.moved && dx * dx + dy * dy < 1.1) sprinkle(d.idx, d.x, d.y); else if (!d.moved) sprinkle(d.idx);
  }
  function computeScore() {
    var R = ST.R, C = R.cook, r = ST.r, sk = r.vessel === "skillet";
    var allUsed = C && r.add.every(function (a) { return C.used[a.id]; });
    var heatOk = C && C.cookTime > 0.5 && C.rightTime / C.cookTime >= 0.6;
    var stirOk = C && (sk ? (C.flips >= 2 && !C.burnt) : C.turns >= 1);
    var garn = R.serve ? Object.keys(R.serve.garn).length : 0;
    var crit = [
      { ok: !!R.prepDone && !R.prepSkipped, t: "التحضير والتقطيع بالسكين" },
      { ok: !!(allUsed && C.finished), t: "إضافة كل المكوّنات حتى النضج الكامل" },
      { ok: !!heatOk, t: "نار مناسبة: «" + HEAT_NAMES[r.heat] + "» كما في الكتاب" },
      { ok: !!stirOk, t: sk ? "قلب الصدور دون احتراق" : "التحريك بالملعقة الخشبية" },
      { ok: garn >= 1, t: "التزيين والتقديم" }
    ];
    var stars = crit.filter(function (c) { return c.ok; }).length;
    return { crit: crit, stars: stars };
  }
  function renderEval() {
    var box = ST.root.querySelector(".ks-eval"); if (!box) return;
    if (ST.stage !== 3) { box.hidden = true; return; }
    box.hidden = false;
    var sc = computeScore(), r = ST.r, i, st = "";
    for (i = 0; i < 5; i++) st += '<span class="' + (i < sc.stars ? "on" : "") + '">★</span>';
    var msg = sc.stars === 5 ? "ممتاز! طبق مثالي كما في الكتاب." : sc.stars === 4 ? "أحسنتِ! طبق رائع، بقيت خطوة واحدة للكمال." : sc.stars === 3 ? "جيد! راجعي الخطوات الناقصة لتحسين النتيجة." : "حاولي مرة أخرى واتّبعي خطوات الكتاب خطوة بخطوة.";
    var nut = r.nut.rows.map(function (x) { return '<div class="nc"><small>' + esc(x[0]) + "</small><b>" + esc(x[1]) + "</b></div>"; }).join("");
    box.innerHTML =
      '<div class="ev-h"><h3>تقييم الطبق</h3><span class="ev-pg">' + esc(r.name) + " · ص " + r.page + "</span></div>" +
      '<div class="ev-stars" aria-label="النتيجة ' + sc.stars + ' من 5">' + st + "<b>" + sc.stars + " / 5</b></div>" +
      '<p class="ev-msg">' + msg + "</p>" +
      '<ul class="ev-crit">' + sc.crit.map(function (c) { return '<li class="' + (c.ok ? "ok" : "no") + '"><i>' + (c.ok ? "✓" : "–") + "</i>" + esc(c.t) + "</li>"; }).join("") + "</ul>" +
      '<div class="ev-kcal"><span>السعرات التقديرية للحصة</span><b>' + r.nut.kcal + " <small>سعرة</small></b></div>" +
      '<div class="ev-nut">' + nut + "</div>" +
      '<div class="ev-tip"><b>نصيحة صحية</b><p>' + esc(r.health) + "</p></div>" +
      '<div class="ev-tip safe"><b>سلامة الغذاء — من الكتاب</b><p>' + esc(r.safety) + "</p></div>" +
      '<a class="ev-book" href="#book/' + (r.page + 2) + '">افتحي الوصفة في عارض الكتاب (ص ' + r.page + ")</a>" +
      '<div class="ev-acts"><button type="button" class="ks-btn" data-act="new">وصفة جديدة</button><button type="button" class="ks-btn ghost" data-act="replay">إعادة التجربة</button></div>';
  }

  /* ================= الحلقة الرئيسية ================= */
  function update(dt) {
    if (ST.stage === 1) updatePrep(dt);
    else if (ST.stage === 2) { updateCook(dt); ST.R.cook.spin = (ST.R.cook.spin || 0) + ST.R.cook.omega * dt; }
    else updateServe(dt);
    var i;
    for (i = ST.parts.length - 1; i >= 0; i--) { var p = ST.parts[i]; p.life += dt; if (p.life > p.max) { ST.parts.splice(i, 1); continue; } p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    for (i = ST.rings.length - 1; i >= 0; i--) { var rg = ST.rings[i]; rg.life += dt; if (rg.life > rg.dur) ST.rings.splice(i, 1); }
    for (i = ST.steam.length - 1; i >= 0; i--) { var s = ST.steam[i]; s.life += dt; if (s.life > s.max) { ST.steam.splice(i, 1); continue; } s.y += s.vy * dt; s.x += (s.vx + Math.sin(ST.t * 1.3 + s.ph) * 9) * dt; s.r += dt * 9; }
    if (ST.steam.length > 90) ST.steam.splice(0, ST.steam.length - 90);
    if (ST.parts.length > 400) ST.parts.splice(0, ST.parts.length - 400);
    ST.motes.forEach(function (m) { m.x += m.vx * dt; m.y += m.vy * dt; if (m.y > 1.05) { m.y = -0.05; m.x = Math.random(); } if (m.x < -0.05) m.x = 1.05; if (m.x > 1.05) m.x = -0.05; });
  }
  function draw() {
    var g = ST.g, d = ST.dpr;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(ST.bg, 0, 0);
    g.setTransform(d * ST.sc, 0, 0, d * ST.sc, d * ST.ox, d * ST.oy);
    if (ST.stage === 1) drawPrep(g);
    else if (ST.stage === 2) drawCook(g);
    else { drawDishServe(g); drawGarnishTray(g); drawGuideServe(g); }
    ST.rings.forEach(function (rg) { var k = rg.life / rg.dur; g.strokeStyle = "rgba(255,255,255," + (0.7 * (1 - k)).toFixed(3) + ")"; g.lineWidth = 2; ell(g, rg.x, rg.y, lerp(rg.r, rg.max, easeOut(k)), lerp(rg.r, rg.max, easeOut(k)) * 0.45); g.stroke(); });
    ST.parts.forEach(function (p) {
      var a = 1 - p.life / p.max; g.globalAlpha = clamp(a * (p.dust ? 0.8 : 1), 0, 1); g.fillStyle = p.c;
      if (p.star) { g.save(); g.translate(p.x, p.y); g.rotate(p.life * 4); g.beginPath(); for (var k = 0; k < 8; k++) { var rr = k % 2 ? p.s * 0.35 : p.s * 1.4, an = k / 8 * TAU; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.closePath(); g.fill(); g.restore(); }
      else { ell(g, p.x, p.y, p.s, p.s); g.fill(); }
    });
    g.globalAlpha = 1;
    var sp = steamSprite();
    ST.steam.forEach(function (s) { var k = s.life / s.max; g.globalAlpha = Math.sin(k * Math.PI) * 0.72; g.drawImage(sp, s.x - s.r, s.y - s.r * 1.2, s.r * 2, s.r * 2.4); });
    g.globalAlpha = 1;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = "rgba(255,248,225,.55)";
    ST.motes.forEach(function (m) { var x = m.x * ST.W, y = m.y * ST.H, inBeam = (x + y * 0.95) > ST.W * 0.55; if (!inBeam) return; g.globalAlpha = 0.35 + 0.35 * Math.sin(ST.t * 2 + m.ph); ell(g, x, y, m.s, m.s); g.fill(); });
    g.globalAlpha = 1;
    drawGuideNext(g);
  }
  function frame(ts) {
    if (!ST) return;
    var dt = ST.last ? Math.min(0.05, (ts - ST.last) / 1000) : 0.016;
    ST.last = ts; ST.now = ts; ST.t += dt;
    try { update(dt); draw(); } catch (e) { if (!ST.errLogged) { ST.errLogged = true; if (window.console) console.warn("kitchen", e); } }
    ST.raf = requestAnimationFrame(frame);
  }

  /* ================= الواجهة (HTML) ================= */
  var ICON_SOUND = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5c1.2 1 1.8 2.2 1.8 3.5s-.6 2.5-1.8 3.5M18.5 6c2 1.6 3 3.6 3 6s-1 4.4-3 6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>';
  var ICON_MUTE = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  var ICON_HOME = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 11.5L12 4l9 7.5M5.5 10v9.5h5v-5h3v5h5V10" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  var STEP_NAMES = [["التحضير", " والتقطيع"], ["الطهي", " على الموقد"], ["التقديم", " والتقييم"]];
  function template() {
    var tabs = RECIPES.map(function (r) { return '<button type="button" data-rid="' + r.id + '"><b>' + esc(r.short) + "</b><small>ص " + r.page + "</small></button>"; }).join("");
    var steps = STEP_NAMES.map(function (n, i) { return (i ? '<span class="sep"></span>' : "") + '<button type="button" data-st="' + (i + 1) + '"><i>' + (i + 1) + "</i><span>" + n[0] + '</span><span class="lx">' + n[1] + "</span></button>"; }).join("");
    return '<div class="ks" id="ks" dir="rtl">' +
      '<div class="ks-top">' +
        '<a class="ks-logo" href="#home" aria-label="الرئيسية"><img src="assets/img/logo.png" alt="شعار ثانوية سلوى"></a>' +
        '<div class="ks-title"><b>محاكاة المطبخ</b><span>الاقتصاد المنزلي — الغذاء والتغذية</span></div>' +
        '<div class="ks-tabs" role="tablist" aria-label="وصفات الكتاب">' + tabs + "</div>" +
        '<div class="ks-acts"><button type="button" class="ks-ico" id="ksMute" aria-label="كتم أو تشغيل الصوت" title="كتم / تشغيل الصوت">' + (AU.muted ? ICON_MUTE : ICON_SOUND) + "</button>" +
        '<a class="ks-ico" href="#home" aria-label="العودة للرئيسية" title="الرئيسية">' + ICON_HOME + "</a></div>" +
      "</div>" +
      '<div class="ks-steps">' + steps + "</div>" +
      '<div class="ks-bar" role="status" aria-live="polite"><div class="ks-tip" id="ksTipBox"><b id="ksTipH">الخطوة الحالية</b><p id="ksTip"></p></div><button type="button" class="ks-next" id="ksNext">التالي</button></div>' +
      '<div class="ks-main"><div class="ks-cv"><canvas aria-label="محطة الطبخ التفاعلية"></canvas></div><aside class="ks-eval" hidden></aside></div>' +
      '<div class="ks-foot"><span>ثانوية سلوى — نظام المسارات</span><b>إعداد: أ. بروج م. شعيب</b></div>' +
    "</div>";
  }
  function setTip(text, warn) {
    if (!ST) return;
    var p = ST.root.querySelector("#ksTip"), b = ST.root.querySelector("#ksTipBox"), h = ST.root.querySelector("#ksTipH");
    if (p && p.textContent !== text) p.textContent = text;
    if (b) b.classList.toggle("warn", !!warn);
    if (h) h.textContent = warn ? "تنبيه" : (ST.stage === 1 ? "التحضير والتقطيع" : ST.stage === 2 ? "الطهي" : "التقديم والتزيين");
  }
  function updateChrome() {
    var root = ST.root, st = ST.stage;
    root.querySelectorAll(".ks-tabs button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-rid") === ST.r.id); b.setAttribute("aria-selected", b.getAttribute("data-rid") === ST.r.id ? "true" : "false"); });
    var done = [ST.R.prepDone, ST.R.cook && ST.R.cook.finished, false];
    root.querySelectorAll(".ks-steps button").forEach(function (b) { var n = +b.getAttribute("data-st"); b.classList.toggle("on", n === st); b.classList.toggle("done", n !== st && !!done[n - 1]); });
    root.classList.remove("stage1", "stage2", "stage3"); root.classList.add("stage" + st);
    var nx = root.querySelector("#ksNext");
    if (st === 1) { nx.hidden = false; nx.disabled = !ST.R.prepDone; nx.textContent = "التالي: الطهي ←"; }
    else if (st === 2) { nx.hidden = false; nx.disabled = !(ST.R.cook && ST.R.cook.finished); nx.textContent = "التالي: التقديم ←"; }
    else { nx.hidden = true; }
    nx.classList.toggle("pulse", !nx.hidden && !nx.disabled);
  }
  function setStage(n) {
    ST.stage = n; ST.drag = null; ST.pid = null; ST.parts.length = 0; ST.rings.length = 0; ST.steam.length = 0;
    resize();
    if (n === 1) initPrep(); else if (n === 2) initCook(); else initServe();
    resize();
    updateChrome(); renderEval();
    if (n === 1) setTip(ST.R.prepDone ? "التحضير مكتمل — انتقلي إلى الطهي." : "تُغسل الخضروات قبل التقطيع. سيُوضع أول مكوّن على لوح التقطيع الآن.", false);
    else if (n === 2) { cookTip(true); }
    else setTip("زيّني الطبق: اسحبي " + ST.r.garnish[0].name + " إلى الطبق أو اضغطي عليه، ثم راجعي التقييم.", false);
    try { history.replaceState(null, "", "#sim/" + ST.r.id + "/" + n); } catch (e) {}
  }
  function loadRecipe(id, stage) {
    var r = recipeById(id) || RECIPES[0];
    ST.r = r; ST.R = freshRecipeState(r);
    setStage(stage || 1);
  }
  function vpt(e) { var rc = ST.cv.getBoundingClientRect(); return { x: (e.clientX - rc.left - ST.ox) / ST.sc, y: (e.clientY - rc.top - ST.oy) / ST.sc }; }
  function onDown(e) {
    if (!ST) return;
    if (ST.pid != null && e.pointerId !== ST.pid) return;
    auInit();
    var p = vpt(e), h = ST.stage === 1 ? prepDown(p) : ST.stage === 2 ? cookDown(p) : serveDown(p);
    if (h && ST.drag) { ST.pid = e.pointerId; try { ST.cv.setPointerCapture(e.pointerId); } catch (x) {} }
    if (e.cancelable) e.preventDefault();
  }
  function onMove(e) {
    if (!ST) return;
    if (ST.drag && e.pointerId === ST.pid) {
      var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
      if (!evs || !evs.length) evs = [e];
      for (var i = 0; i < evs.length; i++) { var p = vpt(evs[i]); if (ST.stage === 1) prepMove(p); else if (ST.stage === 2) cookMove(p); else serveMove(p); }
      if (e.cancelable) e.preventDefault();
    }
  }
  function onUp(e) {
    if (!ST || e.pointerId !== ST.pid) return;
    var p = vpt(e);
    if (ST.drag) { if (ST.stage === 1) prepUp(p); else if (ST.stage === 2) cookUp(p); else serveUp(p); }
    ST.drag = null; ST.pid = null;
    try { ST.cv.releasePointerCapture(e.pointerId); } catch (x) {}
  }
  function touchWrap(fn) {
    return function (te) {
      if (te.cancelable) te.preventDefault();
      if (window.PointerEvent) return;
      var t = te.changedTouches[0]; if (!t) return;
      fn({ clientX: t.clientX, clientY: t.clientY, pointerId: 1, cancelable: false, preventDefault: function () {} });
    };
  }
  function mount(container, opts) {
    unmount();
    opts = opts || {};
    container.innerHTML = template();
    var root = container.querySelector("#ks"), cv = root.querySelector("canvas");
    ST = { root: root, wrap: root.querySelector(".ks-cv"), cv: cv, g: cv.getContext("2d"), t: 0, now: 0, last: 0, parts: [], rings: [], steam: [], motes: [], drag: null, pid: null, listeners: [] };
    for (var i = 0; i < 22; i++) ST.motes.push({ x: Math.random(), y: Math.random(), vx: rnd(-0.008, -0.002), vy: rnd(0.004, 0.012), s: rnd(0.8, 2), ph: rnd(0, TAU) });
    function on(el, ev, fn, o) { el.addEventListener(ev, fn, o); ST.listeners.push([el, ev, fn, o]); }
    if (window.PointerEvent) {
      on(cv, "pointerdown", onDown); on(cv, "pointermove", onMove); on(cv, "pointerup", onUp); on(cv, "pointercancel", onUp);
      on(window, "pointerup", onUp);
    } else {
      on(cv, "mousedown", function (e) { onDown({ clientX: e.clientX, clientY: e.clientY, pointerId: 1, cancelable: true, preventDefault: function () { e.preventDefault(); } }); });
      on(window, "mousemove", function (e) { onMove({ clientX: e.clientX, clientY: e.clientY, pointerId: 1 }); });
      on(window, "mouseup", function (e) { onUp({ clientX: e.clientX, clientY: e.clientY, pointerId: 1 }); });
    }
    on(cv, "touchstart", touchWrap(onDown), { passive: false });
    on(cv, "touchmove", touchWrap(onMove), { passive: false });
    on(cv, "touchend", touchWrap(onUp), { passive: false });
    on(cv, "touchcancel", touchWrap(onUp), { passive: false });
    on(cv, "contextmenu", function (e) { e.preventDefault(); });
    on(window, "resize", resize);
    if (window.ResizeObserver) { ST.ro = new ResizeObserver(function () { resize(); }); ST.ro.observe(ST.wrap); }
    on(root, "click", function (e) {
      var t = e.target.closest ? e.target.closest("button") : null; if (!t) return;
      auInit();
      if (t.hasAttribute("data-rid")) { loadRecipe(t.getAttribute("data-rid"), 1); SFX.tick(); }
      else if (t.hasAttribute("data-st")) { setStage(+t.getAttribute("data-st")); SFX.tick(); }
      else if (t.id === "ksNext") { if (ST.stage < 3) setStage(ST.stage + 1); }
      else if (t.id === "ksMute") { auMute(!AU.muted); t.innerHTML = AU.muted ? ICON_MUTE : ICON_SOUND; if (!AU.muted) SFX.chime(); }
      else if (t.getAttribute("data-act") === "new") { var ix = RECIPES.indexOf(ST.r); loadRecipe(RECIPES[(ix + 1) % RECIPES.length].id, 1); }
      else if (t.getAttribute("data-act") === "replay") { loadRecipe(ST.r.id, 1); }
    });
    if (document.fonts && document.fonts.load) { document.fonts.load("700 16px Tajawal").then(function () { spriteCache = {}; }, function () {}); }
    loadRecipe(opts.recipe || "lentil", opts.stage || 1);
    ST.raf = requestAnimationFrame(frame);
  }
  function unmount() {
    if (!ST) return;
    cancelAnimationFrame(ST.raf);
    ST.listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
    if (ST.ro) ST.ro.disconnect();
    auLoop(0, false);
    ST = null; spriteCache = {};
  }
  window.KitchenSim = { mount: mount, unmount: unmount, recipes: RECIPES };
  /* مكتبة الرسوم المشتركة (تستخدمها js/kitchen-art.js لرسوم الموقع والألعاب) */
  window.KitchenArt = {
    ART: ART, WHOLE: WHOLE, drawDish: drawDish, drawJug: drawJug, drawBottle: drawBottle, drawSpiceJar: drawSpiceJar, drawGheeJar: drawGheeJar,
    drawKnife: drawKnife, drawSpoon: drawSpoon, drawBoard: drawBoard,
    h: { TAU: TAU, clamp: clamp, lerp: lerp, ell: ell, rrect: rrect, radial: radial, gloss: gloss, seeded: seeded, hex: hex, rgba: rgba, shade: shade, mixc: mixc, leafPath: leafPath }
  };
  /* أداة فحص (للاختبار فقط) */
  window.__KS = {
    st: function () { return ST; },
    guide: function () { return ST && ST.guide; },
    pt: function (name) {
      if (!ST) return null;
      var rc = ST.cv.getBoundingClientRect(), L = ST.L, v = null, parts = String(name).split(":");
      var key = parts[0], arg = parts[1];
      if (key === "knife") v = { x: L.knife.x, y: L.knife.y };
      else if (key === "board") v = boardPos();
      else if (key === "slot") { var it = curItem(); if (it) { var bp = boardPos(); v = { x: bp.x + slotX(it, +arg), y: bp.y }; } }
      else if (key === "item") { var it2 = curItem(); if (it2) { var bp2 = boardPos(), Lx = itemLen(it2); v = { x: bp2.x + (+arg) * Lx, y: bp2.y }; } }
      else if (key === "pot") { v = { x: L.pot.cx + (arg ? +arg * L.pot.rx : 0), y: L.pot.cy + (parts[2] ? +parts[2] * L.pot.ry : 0) }; }
      else if (key === "spoon") { var sg = spoonSeg(); v = { x: lerp(sg.x0, sg.x1, 0.4), y: lerp(sg.y0, sg.y1, 0.4) }; }
      else if (key === "tray") { for (var i = 0; i < ST.r.add.length; i++) if (ST.r.add[i].id === arg) v = { x: L.cells[i].x, y: L.cells[i].y - 6 }; }
      else if (key === "knob") v = knobLabelPos(+arg);
      else if (key === "garnish") { ST.r.garnish.forEach(function (gn, i) { if (gn.id === arg) v = { x: L.gcells[i].x, y: L.gcells[i].y }; }); }
      else if (key === "dish") v = { x: L.dish.cx, y: L.dish.cy };
      else if (key === "breast") { var b = ST.R.cook.fl.filter(function (f) { return f.type === "breast"; })[+arg]; if (b) v = flPos(b); }
      if (!v) return null;
      return { x: rc.left + ST.ox + v.x * ST.sc, y: rc.top + ST.oy + v.y * ST.sc };
    }
  };
})();
