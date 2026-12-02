
/* محاكاة مقرر الغذاء والتغذية — Canvas 2D (تعمل دون اتصال، بلا ملفات خارجية)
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
      g.strokeStyle = rgba(shade(c, -0.25)); g.lineWidth = s * 0.14;
      g.beginPath(); g.arc(0, s * 0.35, s * 0.55, -2.4, -0.75); g.stroke();
      g.strokeStyle = rgba(c); g.lineWidth = s * 0.09; g.stroke();
      g.strokeStyle = (v || 0) < 0.4 ? "rgba(160,70,130,.6)" : "rgba(120,60,20,.5)"; g.lineWidth = s * 0.03;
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
    },
    appleWedge: function (g, s) {
      g.save(); g.rotate(-0.35);
      g.fillStyle = "#D63A3A"; g.beginPath(); g.moveTo(-s * 0.48, s * 0.14); g.quadraticCurveTo(-s * 0.3, -s * 0.62, s * 0.08, -s * 0.5); g.quadraticCurveTo(s * 0.46, -s * 0.36, s * 0.48, s * 0.14); g.closePath(); g.fill();
      g.fillStyle = "#EE5A4A"; g.beginPath(); g.moveTo(-s * 0.3, -s * 0.12); g.quadraticCurveTo(-s * 0.16, -s * 0.46, s * 0.06, -s * 0.42); g.quadraticCurveTo(s * 0.22, -s * 0.34, s * 0.28, -s * 0.12); g.quadraticCurveTo(0, -s * 0.28, -s * 0.3, -s * 0.12); g.fill();
      g.fillStyle = "#FBF1C9"; g.beginPath(); g.moveTo(-s * 0.48, s * 0.14); g.lineTo(s * 0.48, s * 0.14); g.quadraticCurveTo(s * 0.4, s * 0.42, 0, s * 0.46); g.quadraticCurveTo(-s * 0.4, s * 0.42, -s * 0.48, s * 0.14); g.closePath(); g.fill();
      g.fillStyle = "#6B3A1E"; ell(g, 0, s * 0.15, s * 0.03, s * 0.045); g.fill();
      g.restore();
    },
    bananaSlice: function (g, s) {
      g.fillStyle = "#F6E27A"; ell(g, 0, 0, s * 0.48, s * 0.38); g.fill();
      g.fillStyle = "#FFF6C4"; ell(g, 0, 0, s * 0.34, s * 0.26); g.fill();
      g.fillStyle = "#E8C84A"; ell(g, 0, 0, s * 0.08, s * 0.08); g.fill();
    },
    grape: function (g, s) { var r = s / 2; g.fillStyle = radial(g, -r * 0.2, -r * 0.25, r, "#B46AD0", "#5A2478"); ell(g, 0, 0, r * 0.9, r); g.fill(); gloss(g, -r * 0.3, -r * 0.35, r * 0.3, r * 0.2, 0.65); },
    strawberryBit: function (g, s) {
      g.fillStyle = "#E23A40"; g.beginPath(); g.moveTo(0, s * 0.48); g.quadraticCurveTo(s * 0.48, s * 0.1, s * 0.22, -s * 0.2); g.lineTo(0, -s * 0.48); g.quadraticCurveTo(-s * 0.15, -s * 0.15, -s * 0.42, s * 0.08); g.closePath(); g.fill();
      g.fillStyle = "#3F8A34"; g.beginPath(); g.moveTo(0, -s * 0.48); g.lineTo(s * 0.16, -s * 0.18); g.lineTo(-s * 0.16, -s * 0.18); g.closePath(); g.fill();
      g.fillStyle = "#F6E27A"; for (var i = 0; i < 4; i++) { ell(g, (i - 1.5) * s * 0.12, (i % 2) * s * 0.12, s * 0.035, s * 0.035); g.fill(); }
    },
    kiwiSlice: function (g, s) {
      g.fillStyle = "#7BB24A"; ell(g, 0, 0, s * 0.48, s * 0.48); g.fill();
      g.fillStyle = "#C6E26A"; ell(g, 0, 0, s * 0.38, s * 0.38); g.fill();
      g.fillStyle = "#F4F0D0"; ell(g, 0, 0, s * 0.12, s * 0.12); g.fill();
      g.fillStyle = "#3A2410"; for (var i = 0; i < 10; i++) { var a = i / 10 * TAU; ell(g, Math.cos(a) * s * 0.22, Math.sin(a) * s * 0.22, s * 0.03, s * 0.03); g.fill(); }
    },
    orangeSeg: function (g, s) {
      g.fillStyle = "#F08A2A"; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s * 0.48, -0.7, 0.7); g.closePath(); g.fill();
      g.fillStyle = "#FFC85A"; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s * 0.38, -0.65, 0.65); g.closePath(); g.fill();
    },
    lettuceBit: function (g, s) {
      g.fillStyle = "#7BC24A"; g.beginPath(); g.moveTo(-s * 0.4, s * 0.1); g.quadraticCurveTo(0, -s * 0.5, s * 0.42, s * 0.05); g.quadraticCurveTo(0, s * 0.45, -s * 0.4, s * 0.1); g.fill();
      g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = s * 0.04; g.beginPath(); g.moveTo(0, -s * 0.2); g.quadraticCurveTo(s * 0.1, 0, s * 0.2, s * 0.15); g.stroke();
    },
    cucumberRound: function (g, s) {
      g.fillStyle = "#3F8A3A"; ell(g, 0, 0, s * 0.48, s * 0.48); g.fill();
      g.fillStyle = "#E8F4C8"; ell(g, 0, 0, s * 0.34, s * 0.34); g.fill();
      g.fillStyle = "#D4E8A0"; ell(g, 0, 0, s * 0.1, s * 0.1); g.fill();
    },
    pepperDiceG: function (g, s) { var h = s * 0.4; g.fillStyle = "#3F9A3A"; rrect(g, -h, -h, h * 2, h * 2, h * 0.4); g.fill(); g.fillStyle = "#8ED66A"; rrect(g, -h * 0.7, -h * 0.75, h * 1.2, h * 0.5, h * 0.2); g.fill(); },
    eggplantSlice: function (g, s) {
      g.fillStyle = "#6A3A78"; ell(g, 0, 0, s * 0.5, s * 0.42); g.fill();
      g.fillStyle = "#E8D8F0"; ell(g, 0, 0, s * 0.34, s * 0.28); g.fill();
      g.fillStyle = "#C9A8D4"; ell(g, 0, 0, s * 0.08, s * 0.08); g.fill();
    },
    mushroomSlice: function (g, s) {
      g.fillStyle = "#E8D4B0"; rrect(g, -s * 0.12, -s * 0.05, s * 0.24, s * 0.42, s * 0.08); g.fill();
      g.fillStyle = "#D4B894"; ell(g, 0, -s * 0.18, s * 0.42, s * 0.28); g.fill();
      g.fillStyle = "#F4E6C8"; ell(g, 0, -s * 0.12, s * 0.28, s * 0.14); g.fill();
    },
    gingerCoin: function (g, s) {
      g.fillStyle = "#D9A060"; ell(g, 0, 0, s * 0.46, s * 0.4); g.fill();
      g.fillStyle = "#F3D7A4"; ell(g, 0, 0, s * 0.3, s * 0.26); g.fill();
      g.strokeStyle = "rgba(140,80,30,.4)"; g.lineWidth = s * 0.04; g.beginPath(); g.arc(0, 0, s * 0.18, 0.2, 2.4); g.stroke();
    },
    lemonPeel: function (g, s) {
      g.fillStyle = "#F0D43A"; g.beginPath(); g.moveTo(-s * 0.46, 0); g.quadraticCurveTo(0, -s * 0.4, s * 0.46, 0); g.quadraticCurveTo(0, s * 0.22, -s * 0.46, 0); g.fill();
      g.fillStyle = "#FFF6A8"; g.beginPath(); g.moveTo(-s * 0.32, 0); g.quadraticCurveTo(0, -s * 0.16, s * 0.32, 0); g.stroke();
    },
    meatball: function (g, s, v) {
      var t = v == null ? 0.2 : v, r = s / 2;
      var raw = [214, 120, 110], cok = [120, 62, 36];
      var c = mixc(raw, cok, clamp(t, 0, 1));
      g.fillStyle = radial(g, -r * 0.2, -r * 0.25, r, rgba(shade(c, 0.25), 1), rgba(shade(c, -0.25), 1));
      ell(g, 0, 0, r, r * 0.88); g.fill();
      g.fillStyle = "rgba(60,20,15,.25)"; for (var i = 0; i < 5; i++) { ell(g, (i - 2) * r * 0.22, ((i * 3) % 5 - 2) * r * 0.18, r * 0.07, r * 0.05); g.fill(); }
    },
    breadSlice: function (g, s) {
      g.fillStyle = "#E8C888"; rrect(g, -s * 0.46, -s * 0.36, s * 0.92, s * 0.72, s * 0.12); g.fill();
      g.fillStyle = "#FFF6DC"; rrect(g, -s * 0.34, -s * 0.24, s * 0.68, s * 0.48, s * 0.08); g.fill();
    },
    favaSpread: function (g, s) {
      g.fillStyle = "#C4A24A"; ell(g, 0, 0, s * 0.48, s * 0.28); g.fill();
      g.fillStyle = "#E2C86A"; ell(g, -s * 0.1, -s * 0.06, s * 0.18, s * 0.1); g.fill();
    },
    oatFlake: function (g, s) {
      g.fillStyle = "#E8D2A0"; ell(g, 0, 0, s * 0.48, s * 0.22); g.fill();
      g.strokeStyle = "rgba(160,120,60,.45)"; g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(-s * 0.3, 0); g.lineTo(s * 0.3, 0); g.stroke();
    },
    garlicMince: function (g, s) {
      var rr = seeded(21), i;
      for (i = 0; i < 12; i++) {
        var a = rr() * TAU, d = Math.sqrt(rr()) * s * 0.42, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.8, w = s * (0.07 + rr() * 0.06), r0 = rr() * TAU;
        g.save(); g.translate(x, y); g.rotate(r0);
        g.fillStyle = i % 3 ? "#F8F0DA" : "#EFE2BC"; g.strokeStyle = "rgba(190,165,110,.55)"; g.lineWidth = Math.max(0.8, s * 0.015);
        g.beginPath(); g.moveTo(-w, -w * 0.6); g.lineTo(w * 0.9, -w * 0.8); g.lineTo(w, w * 0.6); g.lineTo(-w * 0.7, w * 0.8); g.closePath(); g.fill(); g.stroke();
        g.restore();
      }
    },
    onionMince: function (g, s, v) {
      var rr = seeded(33), i, cv = clamp(v || 0, 0, 1), cA = rgba(mixc([246, 237, 241], [214, 160, 80], cv)), cB = rgba(mixc([233, 211, 224], [186, 120, 48], cv));
      for (i = 0; i < 16; i++) {
        var a = rr() * TAU, d = Math.sqrt(rr()) * s * 0.44, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.8, w = s * (0.05 + rr() * 0.05), r0 = rr() * TAU;
        g.save(); g.translate(x, y); g.rotate(r0);
        g.fillStyle = i % 4 ? cA : cB; g.strokeStyle = cv > 0.3 ? "rgba(130,80,30,.5)" : "rgba(170,110,150,.5)"; g.lineWidth = Math.max(0.7, s * 0.013);
        rrect(g, -w, -w * 0.8, w * 2, w * 1.6, w * 0.3); g.fill(); g.stroke();
        g.restore();
      }
    },
    onionSliver: function (g, s) {
      g.lineCap = "round";
      [[-0.2, 0.0], [0.0, 0.1], [0.2, -0.05]].forEach(function (q, i) {
        g.strokeStyle = "rgba(170,100,145,.65)"; g.lineWidth = s * 0.075;
        g.beginPath(); g.arc(q[0] * s, s * (0.3 + q[1]), s * 0.62, -2.3, -0.85); g.stroke();
        g.strokeStyle = "#F7EEF1"; g.lineWidth = s * 0.045; g.stroke();
      });
    },
    carrotSliver: function (g, s) {
      g.lineCap = "round";
      [[-0.18, -0.06, 0.1], [0.02, 0.04, -0.05], [0.2, -0.02, 0.15]].forEach(function (q) {
        g.strokeStyle = "#D8731C"; g.lineWidth = s * 0.15;
        g.beginPath(); g.moveTo(q[0] * s - s * 0.3, q[1] * s - s * 0.12); g.lineTo(q[0] * s + s * 0.3, q[1] * s + s * 0.12 + q[2] * s * 0.2); g.stroke();
        g.strokeStyle = "#F7A24A"; g.lineWidth = s * 0.08; g.stroke();
      });
    },
    pepperStrip: function (g, s) { ART._pepperStrips(g, s, "#D8352A", "#F07060"); },
    pepperStripG: function (g, s) { ART._pepperStrips(g, s, "#3F9A3A", "#8ED66A"); },
    _pepperStrips: function (g, s, c1, c2) {
      g.lineCap = "round";
      [[-0.2, -0.1, 0.1], [0.0, 0.08, -0.08], [0.2, -0.04, 0.12]].forEach(function (q) {
        g.strokeStyle = c1; g.lineWidth = s * 0.17;
        g.beginPath(); g.moveTo(q[0] * s - s * 0.3, q[1] * s - s * 0.1); g.lineTo(q[0] * s + s * 0.3, q[1] * s + s * 0.1 + q[2] * s * 0.2); g.stroke();
        g.strokeStyle = c2; g.lineWidth = s * 0.07; g.stroke();
      });
    },
    zucchiniCube: function (g, s) { ART._cube(g, s * 0.74, "#EEF5D0", "#A9C86A", "#82A64C"); },
    tomatoRing: function (g, s) {
      var r = s / 2;
      g.fillStyle = "#C9381F"; ell(g, 0, 0, r, r * 0.92); g.fill();
      g.fillStyle = "#EE6A4A"; ell(g, 0, 0, r * 0.84, r * 0.76); g.fill();
      g.fillStyle = "#F7A58B"; ell(g, 0, 0, r * 0.28, r * 0.25); g.fill();
      g.fillStyle = "#E0452B";
      for (var i = 0; i < 4; i++) { var a = i / 4 * TAU + 0.7; ell(g, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.46, r * 0.22, r * 0.2); g.fill(); }
      g.fillStyle = "#FBE6A8"; for (var j = 0; j < 8; j++) { var b = j / 8 * TAU; ell(g, Math.cos(b) * r * 0.5, Math.sin(b) * r * 0.46, r * 0.045, r * 0.03); g.fill(); }
      gloss(g, -r * 0.3, -r * 0.4, r * 0.35, r * 0.2, 0.5);
    },
    tomatoPulp: function (g, s) {
      var rr = seeded(41), i;
      for (i = 0; i < 9; i++) {
        var a = rr() * TAU, d = Math.sqrt(rr()) * s * 0.3, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.8, w = s * (0.12 + rr() * 0.1);
        g.fillStyle = i % 2 ? "#D8452C" : "#EE6A4A"; ell(g, x, y, w, w * 0.7); g.fill();
        g.fillStyle = "rgba(255,255,255,.35)"; ell(g, x - w * 0.3, y - w * 0.25, w * 0.3, w * 0.15); g.fill();
      }
    },
    celeryBit: function (g, s) {
      g.lineCap = "round";
      g.strokeStyle = "#7FBC4E"; g.lineWidth = s * 0.3; g.beginPath(); g.arc(0, 0, s * 0.24, 0.5, TAU - 0.9); g.stroke();
      g.strokeStyle = "#BBE08A"; g.lineWidth = s * 0.12; g.stroke();
    },
    carrotShred: function (g, s) {
      var rr = seeded(5), i;
      g.lineCap = "round";
      for (i = 0; i < 26; i++) {
        var a = rr() * TAU, d = rr() * s * 0.3, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.8, l = s * (0.16 + rr() * 0.2), r0 = rr() * TAU;
        g.strokeStyle = i % 3 ? "#E8832C" : "#F6A453"; g.lineWidth = Math.max(1.2, s * 0.034);
        g.beginPath(); g.moveTo(x - Math.cos(r0) * l, y - Math.sin(r0) * l); g.quadraticCurveTo(x + Math.sin(r0) * l * 0.5, y - Math.cos(r0) * l * 0.5, x + Math.cos(r0) * l, y + Math.sin(r0) * l); g.stroke();
      }
    },
    zucchiniShred: function (g, s) {
      var rr = seeded(9), i;
      g.lineCap = "round";
      for (i = 0; i < 26; i++) {
        var a = rr() * TAU, d = rr() * s * 0.3, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.8, l = s * (0.16 + rr() * 0.2), r0 = rr() * TAU;
        g.strokeStyle = i % 3 ? "#CFE3A2" : (i % 2 ? "#7DAF45" : "#EDF5D2"); g.lineWidth = Math.max(1.2, s * 0.034);
        g.beginPath(); g.moveTo(x - Math.cos(r0) * l, y - Math.sin(r0) * l); g.quadraticCurveTo(x + Math.sin(r0) * l * 0.5, y - Math.cos(r0) * l * 0.5, x + Math.cos(r0) * l, y + Math.sin(r0) * l); g.stroke();
      }
    },
    vermicelli: function (g, s) {
      g.strokeStyle = "#E8D090"; g.lineWidth = s * 0.1; g.lineCap = "round";
      g.beginPath(); g.moveTo(-s * 0.4, -s * 0.1); g.quadraticCurveTo(0, s * 0.25, s * 0.4, -s * 0.05); g.stroke();
      g.beginPath(); g.moveTo(-s * 0.35, s * 0.12); g.quadraticCurveTo(0, -s * 0.2, s * 0.38, s * 0.1); g.stroke();
    },
    pastaBit: function (g, s) {
      g.strokeStyle = "#E8C86A"; g.lineWidth = s * 0.28; g.lineCap = "round";
      g.beginPath(); g.arc(0, 0, s * 0.28, 0.4, TAU - 0.6); g.stroke();
    },
    beanWhite: function (g, s) { var r = s / 2; g.fillStyle = radial(g, -r * 0.2, -r * 0.25, r, "#FFF8EE", "#D8C8A8"); ell(g, 0, 0, r, r * 0.7); g.fill(); ell(g, r * 0.35, 0, r * 0.12, r * 0.16); g.fill(); },
    mashBean: function (g, s) { var r = s / 2; g.fillStyle = radial(g, -r * 0.2, -r * 0.2, r, "#C6E07A", "#6A8A2A"); ell(g, 0, 0, r * 0.9, r * 0.7); g.fill(); gloss(g, -r * 0.3, -r * 0.3, r * 0.3, r * 0.2, 0.5); },
    walnutBit: function (g, s) {
      g.fillStyle = "#8A5A28"; ell(g, 0, 0, s * 0.42, s * 0.36); g.fill();
      g.strokeStyle = "rgba(50,25,8,.5)"; g.lineWidth = s * 0.06; g.beginPath(); g.moveTo(0, -s * 0.28); g.quadraticCurveTo(s * 0.15, 0, 0, s * 0.28); g.stroke();
    },
    iceCube: function (g, s) { ART._cube(g, s * 0.8, "rgba(220,240,255,.85)", "rgba(170,210,230,.7)", "rgba(120,170,200,.6)"); },
    dateBit: function (g, s) { g.fillStyle = "#6A3A18"; ell(g, 0, 0, s * 0.28, s * 0.48); g.fill(); g.fillStyle = "rgba(255,200,120,.3)"; ell(g, -s * 0.08, -s * 0.12, s * 0.1, s * 0.16); g.fill(); },
    mintBit: function (g, s) {
      /* ورقتا نعناع مسنّنتان بعرق وسطي */
      [[-0.2, -0.45], [0.22, 0.35]].forEach(function (lf) {
        g.save(); g.rotate(lf[1]); g.translate(lf[0] * s * 0.3, 0);
        g.fillStyle = radial(g, -s * 0.05, -s * 0.05, s * 0.4, "#7CCB5E", "#2F8A3E"); g.beginPath();
        g.moveTo(-s * 0.42, 0); g.quadraticCurveTo(-s * 0.1, -s * 0.36, s * 0.42, 0); g.quadraticCurveTo(-s * 0.1, s * 0.36, -s * 0.42, 0); g.closePath(); g.fill();
        g.strokeStyle = "rgba(20,80,30,.55)"; g.lineWidth = s * 0.03; g.beginPath(); g.moveTo(-s * 0.4, 0); g.lineTo(s * 0.36, 0); g.stroke();
        for (var q = -2; q <= 2; q++) { if (!q) continue; g.beginPath(); g.moveTo(q * s * 0.08, 0); g.lineTo(q * s * 0.08 + s * 0.08, (q < 0 ? -1 : 1) * s * 0.17); g.stroke(); }
        g.restore();
      });
    },
    raisin: function (g, s) { g.fillStyle = radial(g, -s * 0.1, -s * 0.1, s * 0.4, "#7A4A2A", "#3A1C10"); ell(g, 0, 0, s * 0.36, s * 0.28); g.fill(); g.strokeStyle = "rgba(255,210,160,.28)"; g.lineWidth = s * 0.03; g.beginPath(); g.moveTo(-s * 0.2, -s * 0.05); g.quadraticCurveTo(0, s * 0.08, s * 0.2, -s * 0.05); g.stroke(); },
    pomegranate: function (g, s) {
      [[-0.18, -0.12], [0.12, -0.2], [0.2, 0.1], [-0.05, 0.16], [-0.24, 0.12]].forEach(function (a) {
        g.fillStyle = radial(g, a[0] * s - s * 0.03, a[1] * s - s * 0.03, s * 0.16, "#FF6A7A", "#A8122E"); ell(g, a[0] * s, a[1] * s, s * 0.13, s * 0.13); g.fill();
        gloss(g, a[0] * s - s * 0.04, a[1] * s - s * 0.04, s * 0.04, s * 0.03, 0.7);
      });
    },
    milkDrop: function (g, s) { g.fillStyle = "#FFFDF6"; ell(g, 0, 0, s * 0.42, s * 0.32); g.fill(); g.fillStyle = "rgba(230,220,200,.5)"; ell(g, -s * 0.1, -s * 0.08, s * 0.14, s * 0.1); g.fill(); },
    eggYolk: function (g, s) { g.fillStyle = "#FFF8E8"; ell(g, 0, 0, s * 0.48, s * 0.4); g.fill(); g.fillStyle = radial(g, 0, 0, s * 0.22, "#F6D24A", "#E09A18"); ell(g, 0, 0, s * 0.22, s * 0.2); g.fill(); }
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
    cheese: { h: 0.5, inner: "#FFE9A0", core: "#F6D56E", prof: function () { return 0.9; },
      draw: function (g, L) {
        var w = L * 0.64, h = L * 0.34;
        g.fillStyle = "#E7B93F"; rrect(g, -w / 2, -h / 2 + h * 0.18, w, h * 0.82, 5); g.fill();
        g.fillStyle = "#FFE08A"; rrect(g, -w / 2, -h / 2, w, h * 0.42, 5); g.fill();
        g.strokeStyle = "rgba(150,110,20,.45)"; g.lineWidth = 1.5; rrect(g, -w / 2, -h / 2, w, h, 5); g.stroke();
        g.fillStyle = "rgba(190,140,30,.5)"; [[-0.28, 0.05, 0.07], [0.05, -0.1, 0.05], [0.26, 0.12, 0.06], [-0.05, 0.2, 0.045]].forEach(function (q) { ell(g, q[0] * w, q[1] * h, q[2] * w, q[2] * w * 0.8); g.fill(); });
      } },
    bread: { h: 0.62, inner: "#F8E7BD", core: "#F1D89B", prof: function () { return 0.92; },
      draw: function (g, L) {
        var w = L * 0.6, h = L * 0.37;
        g.fillStyle = "#B97A35"; rrect(g, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 12); g.fill();
        g.fillStyle = radial(g, -w * 0.15, -h * 0.2, w * 0.7, "#FFF3D2", "#F1D08A"); rrect(g, -w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 9); g.fill();
        g.fillStyle = "rgba(190,140,70,.28)"; [[-0.25, -0.1, 0.03], [0.1, 0.12, 0.025], [0.25, -0.15, 0.03], [-0.05, 0.05, 0.02]].forEach(function (q) { ell(g, q[0] * w, q[1] * h, q[2] * w, q[2] * w * 0.8); g.fill(); });
      } },
    garlic: { h: 0.72, inner: "#FBF5E4", core: "#EFE3C0", prof: function (u) { return Math.sqrt(Math.max(0.05, 1 - Math.pow(u * 2, 2))); },
      draw: function (g, L) {
        var a = L * 0.2, b = L * 0.14;
        [[-1, -0.05, 0.1], [0, 0.07, -0.08], [1, -0.04, 0.05]].forEach(function (c) {
          var x = c[0] * L * 0.28, y = c[1] * L; g.save(); g.translate(x, y); g.rotate(c[2]);
          g.fillStyle = radial(g, -a * 0.2, -b * 0.3, a * 1.1, "#FFFBEA", "#E6D6A2");
          g.strokeStyle = "#C9B67E"; g.lineWidth = L * 0.012;
          g.beginPath(); g.moveTo(a, 0); g.quadraticCurveTo(a * 0.2, -b * 1.1, -a * 0.8, -b * 0.7); g.quadraticCurveTo(-a * 1.25, 0, -a * 0.8, b * 0.7); g.quadraticCurveTo(a * 0.2, b * 1.1, a, 0); g.closePath(); g.fill(); g.stroke();
          g.strokeStyle = "rgba(190,165,100,.45)"; g.beginPath(); g.moveTo(-a * 0.7, -b * 0.1); g.quadraticCurveTo(0, -b * 0.35, a * 0.8, 0); g.stroke();
          gloss(g, -a * 0.2, -b * 0.45, a * 0.5, b * 0.18, 0.6);
          g.restore();
        });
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
      } },
    apple: { h: 0.86, inner: "#F4E2A8", core: "#E8C878", prof: function (u) { return Math.sqrt(Math.max(0.05, 1 - Math.pow(u * 2, 2))); },
      draw: function (g, L) {
        var R = L * 0.36;
        g.fillStyle = "#3A2410"; rrect(g, -L * 0.03, -R * 1.15, L * 0.06, R * 0.4, 2); g.fill();
        g.fillStyle = "#3F8A34"; g.save(); g.translate(R * 0.25, -R * 0.95); g.rotate(0.6); leafPath(g, R * 0.45, R * 0.18); g.fill(); g.restore();
        g.fillStyle = radial(g, -R * 0.2, -R * 0.2, R * 1.2, "#F06A55", "#B01818");
        ell(g, -R * 0.12, 0, R * 0.92, R); g.fill(); ell(g, R * 0.16, 0, R * 0.82, R * 0.96); g.fill();
        gloss(g, -R * 0.35, -R * 0.4, R * 0.3, R * 0.16, 0.5);
      } },
    banana: { h: 0.32, inner: "#FFF4B0", core: "#F0D86A", prof: function () { return 0.85; },
      draw: function (g, L) {
        var H = L * 0.32;
        g.fillStyle = "#F5D44A";
        g.beginPath(); g.moveTo(-L * 0.48, H * 0.15); g.quadraticCurveTo(0, -H * 0.85, L * 0.5, H * 0.05); g.quadraticCurveTo(0, H * 0.55, -L * 0.48, H * 0.15); g.fill();
        g.fillStyle = "#C8A028"; rrect(g, L * 0.42, -H * 0.08, L * 0.1, H * 0.2, 3); g.fill();
        gloss(g, 0, -H * 0.2, L * 0.3, H * 0.1, 0.4);
      } },
    orange: { h: 0.86, inner: "#FFC85A", core: "#F0A020", prof: function (u) { return Math.sqrt(Math.max(0.05, 1 - Math.pow(u * 2, 2))); },
      draw: function (g, L) {
        var R = L * 0.38;
        g.fillStyle = radial(g, -R * 0.2, -R * 0.25, R, "#FFB43A", "#E06A10"); ell(g, 0, 0, R, R); g.fill();
        g.fillStyle = "#3F8A34"; for (var i = 0; i < 5; i++) { g.save(); g.rotate(i / 5 * TAU); g.translate(0, -R * 0.08); leafPath(g, R * 0.22, R * 0.08); g.fill(); g.restore(); }
        gloss(g, -R * 0.3, -R * 0.35, R * 0.28, R * 0.16, 0.45);
      } },
    strawberry: { h: 0.78, inner: "#F06060", core: "#F8E080", prof: function (u) { return clamp(0.95 - Math.abs(u) * 0.5, 0.25, 1); },
      draw: function (g, L) {
        var H = L * 0.78, W = L * 0.42;
        g.fillStyle = "#E23038"; g.beginPath(); g.moveTo(0, H / 2); g.quadraticCurveTo(W, H * 0.1, W * 0.5, -H * 0.28); g.lineTo(0, -H * 0.42); g.quadraticCurveTo(-W, H * 0.05, 0, H / 2); g.fill();
        g.fillStyle = "#3F8A34"; for (var i = -2; i <= 2; i++) { g.save(); g.translate(i * W * 0.18, -H * 0.38); g.rotate(i * 0.3); leafPath(g, L * 0.14, L * 0.05); g.fill(); g.restore(); }
        g.fillStyle = "#F6E27A"; var rr = seeded(4); for (i = 0; i < 12; i++) { ell(g, (rr() - 0.5) * W * 1.3, (rr() - 0.3) * H * 0.6, L * 0.015, L * 0.015); g.fill(); }
      } },
    kiwi: { h: 0.7, inner: "#C6E26A", core: "#F4F0D0", prof: function (u) { return Math.sqrt(Math.max(0.05, 1 - Math.pow(u * 2, 2))); },
      draw: function (g, L) {
        var R = L * 0.34;
        g.fillStyle = "#8A6A3A"; ell(g, 0, 0, R, R * 0.92); g.fill();
        g.fillStyle = "rgba(60,40,20,.35)"; var rr = seeded(2); for (var i = 0; i < 20; i++) { ell(g, (rr() - 0.5) * R * 1.6, (rr() - 0.5) * R * 1.5, L * 0.012, L * 0.012); g.fill(); }
        gloss(g, -R * 0.3, -R * 0.3, R * 0.25, R * 0.14, 0.35);
      } },
    lettuce: { h: 0.7, inner: "#8ED45A", core: "#5FA83A", prof: function () { return 0.85; },
      draw: function (g, L) {
        for (var i = 0; i < 7; i++) {
          g.save(); g.rotate((i - 3) * 0.35); g.translate(0, L * 0.02);
          g.fillStyle = i % 2 ? "#6BB03A" : "#8ED45A"; leafPath(g, L * 0.48, L * 0.16); g.fill();
          g.restore();
        }
      } },
    cucumber: { h: 0.3, inner: "#E8F4C8", core: "#D4E8A0", prof: function () { return 0.92; },
      draw: function (g, L) {
        var H = L * 0.3;
        g.fillStyle = "#B8A070"; rrect(g, L * 0.42, -H * 0.12, L * 0.08, H * 0.24, 3); g.fill();
        rrect(g, -L * 0.46, -H / 2, L * 0.9, H, H / 2);
        var gr = g.createLinearGradient(0, -H / 2, 0, H / 2); gr.addColorStop(0, "#8FCB5A"); gr.addColorStop(0.5, "#3F8A34"); gr.addColorStop(1, "#24501F");
        g.fillStyle = gr; g.fill();
        g.strokeStyle = "rgba(200,230,160,.3)"; g.lineWidth = L * 0.01;
        for (var i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(-L * 0.4, i * H * 0.14); g.lineTo(L * 0.4, i * H * 0.14); g.stroke(); }
        gloss(g, 0, -H * 0.22, L * 0.3, H * 0.08, 0.4);
      } },
    greenPepper: { h: 0.7, inner: "#7BC24A", core: "#F6EEDC", prof: function (u) { return clamp(1.05 - Math.abs(u) * 1.2, 0.2, 1); },
      draw: function (g, L) {
        var R = L * 0.38;
        g.fillStyle = "#2F6A24"; rrect(g, R * 0.85, -R * 0.12, R * 0.4, R * 0.24, R * 0.1); g.fill();
        g.fillStyle = radial(g, 0, 0, R * 1.05, "#7BC24A", "#1E5A18");
        g.beginPath(); g.moveTo(R, -R * 0.4); g.bezierCurveTo(R * 1.05, -R * 1.05, -R * 0.4, -R * 1.05, -R * 0.95, -R * 0.45);
        g.quadraticCurveTo(-R * 1.15, 0, -R * 0.95, R * 0.45); g.bezierCurveTo(-R * 0.4, R * 1.05, R * 1.05, R * 1.05, R, R * 0.4); g.quadraticCurveTo(R * 1.1, 0, R, -R * 0.4); g.fill();
        g.strokeStyle = "rgba(20,60,15,.35)"; g.lineWidth = L * 0.012; g.beginPath(); g.moveTo(-R * 0.9, -R * 0.15); g.quadraticCurveTo(0, -R * 0.3, R * 0.95, -R * 0.1); g.moveTo(-R * 0.9, R * 0.2); g.quadraticCurveTo(0, R * 0.32, R * 0.95, R * 0.12); g.stroke();
        gloss(g, -R * 0.1, -R * 0.55, R * 0.55, R * 0.13, 0.55);
      } },
    eggplant: { h: 0.42, inner: "#E8D8F0", core: "#C9A8D4", prof: function () { return 0.9; },
      draw: function (g, L) {
        var H = L * 0.42;
        g.fillStyle = "#3F7D30"; rrect(g, -L * 0.08, -H * 0.72, L * 0.16, H * 0.28, 4); g.fill();
        g.fillStyle = "#2A6A22"; for (var i = 0; i < 3; i++) { g.save(); g.translate(0, -H * 0.55); g.rotate((i - 1) * 0.7); leafPath(g, L * 0.16, L * 0.06); g.fill(); g.restore(); }
        g.fillStyle = radial(g, -L * 0.1, 0, L * 0.5, "#8A4AA0", "#3A1048");
        ell(g, 0, H * 0.08, L * 0.36, H * 0.48); g.fill();
        gloss(g, -L * 0.12, -H * 0.05, L * 0.16, H * 0.14, 0.45);
      } },
    mushroom: { h: 0.7, inner: "#F4E6C8", core: "#E8D4B0", prof: function (u) { return clamp(0.9 - Math.abs(u) * 0.3, 0.35, 1); },
      draw: function (g, L) {
        var R = L * 0.32;
        g.fillStyle = "#E8D4B0"; rrect(g, -R * 0.28, -R * 0.1, R * 0.56, R * 1.15, R * 0.2); g.fill();
        g.fillStyle = radial(g, 0, -R * 0.3, R * 1.1, "#F0E0C4", "#C4A878");
        ell(g, 0, -R * 0.35, R, R * 0.7); g.fill();
        g.fillStyle = "rgba(140,110,70,.25)"; ell(g, -R * 0.25, -R * 0.45, R * 0.12, R * 0.08); g.fill();
        gloss(g, -R * 0.25, -R * 0.6, R * 0.4, R * 0.14, 0.4);
      } },
    celery: { h: 0.28, inner: "#D4F0A8", core: "#8FCB5A", prof: function () { return 0.8; },
      draw: function (g, L) {
        var H = L * 0.28;
        for (var i = 0; i < 3; i++) {
          g.fillStyle = i === 1 ? "#8FCB5A" : "#6FA83A";
          rrect(g, -L * 0.46, -H * 0.45 + i * H * 0.22, L * 0.9, H * 0.28, H * 0.1); g.fill();
        }
        g.fillStyle = "#3F8A34"; for (i = 0; i < 4; i++) { g.save(); g.translate(-L * 0.42, (i - 1.5) * H * 0.18); g.rotate(-0.8); leafPath(g, L * 0.16, L * 0.05); g.fill(); g.restore(); }
      } },
    ginger: { h: 0.5, inner: "#F3D7A4", core: "#D9A060", prof: function (u) { return clamp(0.85 - Math.abs(u) * 0.2, 0.4, 1); },
      draw: function (g, L) {
        var H = L * 0.5;
        g.fillStyle = "#D9A060";
        rrect(g, -L * 0.4, -H * 0.22, L * 0.7, H * 0.44, H * 0.2); g.fill();
        g.save(); g.translate(L * 0.22, -H * 0.18); g.rotate(-0.6); rrect(g, 0, -H * 0.12, L * 0.28, H * 0.24, H * 0.1); g.fill(); g.restore();
        g.save(); g.translate(L * 0.18, H * 0.16); g.rotate(0.5); rrect(g, 0, -H * 0.1, L * 0.22, H * 0.2, H * 0.08); g.fill(); g.restore();
        g.strokeStyle = "rgba(120,70,20,.3)"; g.lineWidth = L * 0.012; g.beginPath(); g.moveTo(-L * 0.2, -H * 0.1); g.quadraticCurveTo(0, 0, L * 0.2, H * 0.08); g.stroke();
        gloss(g, -L * 0.15, -H * 0.12, L * 0.2, H * 0.08, 0.35);
      } },
    lemon: { h: 0.72, inner: "#FFF6A8", core: "#F0D43A", prof: function (u) { return Math.sqrt(Math.max(0.05, 1 - Math.pow(u * 2, 2))); },
      draw: function (g, L) {
        var R = L * 0.34;
        g.fillStyle = radial(g, -R * 0.2, -R * 0.2, R, "#F8E24A", "#D4B010"); ell(g, 0, 0, R * 0.95, R); g.fill();
        g.fillStyle = "#3F8A34"; rrect(g, -R * 0.08, -R * 1.15, R * 0.16, R * 0.28, 3); g.fill();
        gloss(g, -R * 0.3, -R * 0.35, R * 0.28, R * 0.16, 0.5);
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
      if (ST && ST._pourLv != null) { var lvy = h / 2 - h * 0.68 * clamp(ST._pourLv, 0, 1); g.save(); g.clip(); g.rotate(-(tilt || 0)); g.fillStyle = liquid; g.fillRect(-w * 2, lvy, w * 4, h * 2); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(-w * 2, lvy - h * 0.02, w * 4, h * 0.04); g.restore(); } /* [SPLIT-COT] المستوى ينخفض أثناء السكب */
      else { g.save(); g.clip(); g.fillStyle = liquid; g.fillRect(-w, -h * 0.15, w * 2, h); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(-w, -h * 0.17, w * 2, h * 0.04); g.restore(); }
      g.strokeStyle = "rgba(120,150,160,.8)"; g.lineWidth = s * 0.03; g.stroke();
    } else {
      var gr = g.createLinearGradient(-w / 2, 0, w / 2, 0); gr.addColorStop(0, "#FFFFFF"); gr.addColorStop(0.6, "#F1ECE4"); gr.addColorStop(1, "#D7CFC2");
      g.fillStyle = gr; g.fill(); g.strokeStyle = "rgba(140,120,100,.5)"; g.lineWidth = s * 0.025; g.stroke();
      g.fillStyle = "#4A7C59"; g.fillRect(-w * 0.47, h * 0.12, w * 0.94, h * 0.08);
      var plv = ST && ST._pourLv != null ? clamp(ST._pourLv, 0, 1) : 1; if (plv > 0.03) { g.fillStyle = liquid; ell(g, 0, -h / 2 + s * 0.03 + (1 - plv) * s * 0.05, w * 0.42 * (0.55 + 0.45 * plv), s * 0.06 * (0.55 + 0.45 * plv)); g.fill(); }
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
    if (ST && ST._pourLv != null) { g.save(); rrect(g, -w / 2, -h * 0.2, w, h * 0.7, w * 0.25); g.fillStyle = "rgba(230,225,200,.35)"; g.fill(); g.clip(); g.rotate(-(tilt || 0)); g.fillStyle = liquid; g.fillRect(-w * 3, h * 0.5 - h * 0.7 * clamp(ST._pourLv, 0, 1), w * 6, h * 2); g.restore(); }
    else { rrect(g, -w / 2, -h * 0.2, w, h * 0.7, w * 0.25); g.fillStyle = liquid; g.fill(); }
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
  /* وعاء زجاجي بمنظر علوي: حافة حلقية وقاع فاتح؛ المحتويات تُقصّ داخل القاع بـ bowlIn */
  function drawDish(g, r, glaze) {
    g.fillStyle = "rgba(60,35,20,.2)"; ell(g, r * 0.07, r * 0.1, r * 1.0, r * 1.0); g.fill();
    g.fillStyle = radial(g, 0, 0, r, "#FFFFFF", "#CFE0E6", -r * 0.3, -r * 0.35); ell(g, 0, 0, r, r); g.fill();
    g.strokeStyle = "rgba(95,150,172,.8)"; g.lineWidth = Math.max(1.6, r * 0.045); ell(g, 0, 0, r * 0.97, r * 0.97); g.stroke();
    g.fillStyle = radial(g, 0, 0, r * 0.8, "#FBFDFD", glaze || "#DCE8EC", -r * 0.15, -r * 0.2); ell(g, 0, 0, r * 0.8, r * 0.8); g.fill();
    g.strokeStyle = "rgba(120,155,170,.55)"; g.lineWidth = Math.max(1, r * 0.025); ell(g, 0, 0, r * 0.8, r * 0.8); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = Math.max(1.4, r * 0.05); g.lineCap = "round"; g.beginPath(); g.arc(0, 0, r * 0.89, Math.PI * 1.1, Math.PI * 1.45); g.stroke();
  }
  function bowlIn(g, x, y, r) { g.save(); g.beginPath(); g.arc(x, y, r * 0.78, 0, TAU); g.clip(); }

  /* ================= وصفات الكتاب من ص 56 إلى 102 (25 وصفة طبخ) ================= */
  var HEAT_NAMES = ["إيقاف", "هادئة", "متوسطة", "عالية"];
  var OVEN_NAMES = ["إيقاف", "150°م", "180°م", "220°م"];
  function HN(i) { return (ST && ST.r && ST.r.vessel === "oven" ? OVEN_NAMES : HEAT_NAMES)[i]; }
  var RECIPES = [
    { id: "fruitSalad", name: "سلطة الفواكه", short: "سلطة فواكه", page: 56, vessel: "salad", heat: 0, cold: true, gentle: true, washLabel: "محطة غسيل الفواكه",
      prep: [
        { id: "apple", wash: true, whole: "apple", name: "تفاح", cuts: 4, piece: "appleWedge", n: 8, len: 160 },
        { id: "banana", wash: true, whole: "banana", name: "موز", cuts: 4, piece: "bananaSlice", n: 8, len: 180 },
        { id: "orange", wash: true, whole: "orange", name: "برتقال", cuts: 3, piece: "orangeSeg", n: 6, len: 150 },
        { id: "strawberry", wash: true, whole: "strawberry", name: "فراولة", cuts: 3, piece: "strawberryBit", n: 6, len: 130 },
        { id: "kiwi", wash: true, whole: "kiwi", name: "كيوي", cuts: 3, piece: "kiwiSlice", n: 6, len: 130 },
        { id: "grape", washOnly: true, name: "عنب", piece: "grape", n: 10, len: 140, psize: 16 }
      ],
      add: [
        { id: "apple", name: "تفاح مكعبات", kind: "solid", c: [230, 80, 70], w: 0.2, op: 0.03, prep: true, piece: "appleWedge", n: 8, size: 24 },
        { id: "banana", name: "موز شرائح", kind: "solid", c: [245, 220, 90], w: 0.2, op: 0.03, prep: true, piece: "bananaSlice", n: 8, size: 24 },
        { id: "orange", name: "برتقال", kind: "solid", c: [240, 150, 40], w: 0.2, op: 0.03, prep: true, piece: "orangeSeg", n: 6, size: 22 },
        { id: "strawberry", name: "فراولة", kind: "solid", c: [220, 50, 50], w: 0.15, op: 0.02, prep: true, piece: "strawberryBit", n: 6, size: 20 },
        { id: "kiwi", name: "كيوي", kind: "solid", c: [160, 200, 70], w: 0.15, op: 0.02, prep: true, piece: "kiwiSlice", n: 6, size: 20 },
        { id: "grape", name: "عنب", washAdd: true, kind: "solid", c: [150, 70, 180], w: 0.15, op: 0.02, piece: "grape", n: 10, size: 14 },
        { id: "honey", name: "عسل", kind: "liquid", cont: "bottle", liq: [214, 160, 40], c: [214, 160, 40], w: 0.8, op: 0.2, level: 0.12 },
        { id: "lemonj", name: "عصير ليمون", kind: "liquid", cont: "bottle", liq: [240, 220, 80], c: [240, 220, 80], w: 0.4, op: 0.08, level: 0.06 }
      ],
      tint: [255, 200, 120], dish: "bowl",
      garnish: [
        { id: "chill", kind: "chill", req: true, name: "تبريد 15–30 دقيقة", step: "الخطوة 5: تُبرَّد السلطة في الثلاجة 15–30 دقيقة قبل التقديم", piece: "iceCube" },
        { id: "mint", req: true, after: "chill", name: "أوراق نعناع", piece: "mintBit", step: "الخطوة 6: تُقدَّم باردة وتُزيَّن ببعض أوراق النعناع" },
        { id: "extras", name: "إضافات اختيارية", piece: "pomegranate", pieces: ["pomegranate", "raisin", "walnutBit"], step: "يمكن إضافة الرمان أو المكسرات أو الزبيب" }
      ],
      serveLabel: "تبريد السلطة 15–30 دقيقة ثم تزيينها بأوراق النعناع (ص 56)",
      nut: { kcal: 160, rows: [["فيتامين ج", "من الحمضيات والفراولة"], ["الألياف", "من الفواكه"], ["طاقة طبيعية", "من العسل"], ["ماء", "ترطيب"]] },
      health: "الفواكه مصدر للفيتامينات والألياف، وإضافة الرمان أو المكسرات أو الزبيب — كما يذكر الكتاب — تزيد النكهة والقيمة الغذائية.",
      heatTip: "هذه السلطة تُخلط بدون حرارة، ثم تُبرَّد في الثلاجة 15–30 دقيقة قبل التقديم.",
      safety: "تُغسل جميع الفواكه جيداً وتُقشَّر عند الحاجة، وتُقطع إلى قطع متقاربة الحجم. إعداد السلطة قبل التقديم مباشرة يساعد على الاحتفاظ بقيمتها الغذائية ونضارتها."
    },
    { id: "greenSalad", name: "سلطة خضراء", short: "سلطة خضراء", page: 57, vessel: "salad", heat: 0, cold: true, gentle: true, washLabel: "محطة غسيل الخضروات",
      prep: [
        { id: "lettuce", wash: true, whole: "lettuce", name: "خس", cuts: 4, piece: "lettuceBit", n: 10, len: 200 },
        { id: "cucumber", wash: true, whole: "cucumber", name: "خيار", cuts: 4, piece: "cucumberRound", n: 8, len: 180 },
        { id: "tomato", wash: true, whole: "tomato", name: "طماطم", cuts: 3, piece: "tomatoChunk", n: 6, len: 150 },
        { id: "pepper", wash: true, whole: "greenPepper", name: "فلفل أخضر حلو", cuts: 3, piece: "pepperStripG", n: 6, len: 150 },
        { id: "arugula", wash: true, whole: "lettuce", name: "جرجير", cuts: 3, piece: "lettuceBit", n: 8, len: 160 },
        { id: "parsley", wash: true, whole: "spinach", name: "بقدونس", cuts: 3, piece: "parsleyBit", n: 8, len: 140 }
      ],
      add: [
        { id: "lettuce", name: "خس", kind: "solid", c: [120, 190, 70], w: 0.15, op: 0.03, prep: true, piece: "lettuceBit", n: 10, size: 26 },
        { id: "arugula", name: "جرجير", washAdd: true, kind: "solid", c: [80, 140, 50], w: 0.1, op: 0.02, piece: "lettuceBit", n: 8, size: 22 },
        { id: "cucumber", name: "خيار شرائح", kind: "solid", c: [180, 220, 140], w: 0.12, op: 0.02, prep: true, piece: "cucumberRound", n: 8, size: 24 },
        { id: "tomato", name: "طماطم مكعبات", kind: "solid", c: [214, 76, 48], w: 0.2, op: 0.04, prep: true, piece: "tomatoChunk", n: 6, size: 22 },
        { id: "pepper", name: "فلفل أخضر", kind: "solid", c: [60, 160, 60], w: 0.1, op: 0.02, prep: true, piece: "pepperStripG", n: 6, size: 20 },
        { id: "parsley", name: "بقدونس مفروم", washAdd: true, kind: "solid", c: [60, 140, 50], w: 0.05, op: 0.01, piece: "parsleyBit", n: 8, size: 16 },
        { id: "lemonj", name: "عصير ليمون", kind: "liquid", cont: "bottle", liq: [240, 220, 80], c: [240, 220, 80], w: 0.3, op: 0.06, level: 0.06 },
        { id: "oil", name: "زيت زيتون", kind: "liquid", cont: "bottle", liq: [214, 178, 60], c: [222, 184, 80], w: 0.4, op: 0.08, level: 0.08 },
        { id: "salt", name: "رشة ملح", kind: "spice", c: [245, 245, 240], w: 0.03, op: 0, powder: "#F4F4F2" },
        { id: "pepperS", name: "رشة فلفل أسود", kind: "spice", c: [50, 40, 35], w: 0.03, op: 0, powder: "#3A2A22" }
      ],
      tint: [160, 200, 90], dish: "bowl",
      garnish: [{ id: "mint", name: "نعناع طازج", piece: "mintBit" }],
      nut: { kcal: 90, rows: [["ألياف", "من الأوراق والخيار"], ["فيتامين ج", "من الطماطم والليمون"], ["دهون مفيدة", "من زيت الزيتون"], ["ماء", "من الخضروات"]] },
      health: "الخس والجرجير والخيار مصادر خفيفة للألياف والماء، وزيت الزيتون وعصير الليمون يكوّنان التتبيلة كما في الكتاب.",
      heatTip: "تُخلط التتبيلة في وعاء صغير، وتُسكب على السلطة قبل التقديم مباشرة ثم تُقلَّب برفق.",
      safety: "تُغسل جميع الخضروات جيداً ثم تُصفَّى من الماء. الغسيل يتم قبل التقطيع وليس بعده حتى لا يُفقد جزء من الفيتامينات والأملاح المعدنية."
    },
    { id: "juice", name: "عصير البرتقال والجزر والزنجبيل", short: "عصير البرتقال", page: 58, washLabel: "محطة غسيل الفواكه والخضروات", vessel: "blender", heat: 0, cold: true, gentle: true, blend: true, blendFirst: true,
      prep: [
        { id: "orange", wash: true, whole: "orange", name: "برتقال", cuts: 4, piece: "orangeSeg", n: 8, len: 160 },
        { id: "carrot", wash: true, whole: "carrot", name: "جزر", cuts: 5, piece: "carrotDice", n: 8, len: 200 },
        { id: "ginger", wash: true, whole: "ginger", name: "زنجبيل طازج", cuts: 3, piece: "gingerCoin", n: 5, len: 120 }
      ],
      add: [
        { id: "orange", name: "برتقال", kind: "solid", c: [240, 150, 40], w: 1.2, op: 0.25, prep: true, piece: "orangeSeg", n: 8, size: 40 },
        { id: "carrot", name: "جزر", kind: "solid", c: [238, 140, 60], w: 0.6, op: 0.08, prep: true, piece: "carrotDice", n: 8, size: 34 },
        { id: "ginger", name: "زنجبيل", kind: "solid", c: [200, 150, 80], w: 0.15, op: 0.03, prep: true, piece: "gingerCoin", n: 5, size: 32 },
        { id: "ice", name: "ثلج حسب الرغبة", kind: "solid", c: [225, 238, 248], w: 0.3, op: 0.04, piece: "iceCube", n: 5, size: 34 }
      ],
      tint: [255, 160, 50], dish: "bowl",
      garnish: [],
      serveLabel: "يُقدَّم العصير بارداً مباشرة (ص 58)",
      nut: { kcal: 120, rows: [["فيتامين ج", "من البرتقال"], ["فيتامين أ", "من الجزر"], ["الزنجبيل", "نكهة منعشة"], ["ماء", "ترطيب"]] },
      health: "البرتقال غني بفيتامين ج، والجزر بفيتامين أ، والزنجبيل يضيف نكهة منعشة كما في وصفة الكتاب.",
      heatTip: "تُوضع قطع البرتقال والجزر في الخلاط الكهربائي مع الزنجبيل والثلج حسب الرغبة، ويُخلط حتى يصبح ناعماً ومتجانساً، ويُقدَّم بارداً مباشرة.",
      safety: "يُقشَّر البرتقال ويُقطع الجزر إلى قطع صغيرة قبل وضعهما في الخلاط مع الزنجبيل."
    },
    { id: "kofta", name: "كرات الكفتة بصلصة الطماطم", short: "كفتة", page: 64, washLabel: "محطة غسيل الخضروات", vessel: "pot", heat: 2,
      prep: [
        { id: "onion", whole: "onion", name: "بصل للكفتة", cuts: 4, piece: "onionMince", n: 8, len: 150 },
        { id: "garlic", peel: true, whole: "garlic", name: "ثوم", cuts: 3, piece: "garlicMince", n: 8, len: 120 },
        { id: "parsley", wash: true, whole: "spinach", name: "بقدونس", cuts: 3, piece: "parsleyBit", n: 8, len: 140 },
        { id: "tomato", wash: true, grate: true, whole: "tomato", name: "طماطم مبشورة للصلصة", cuts: 4, piece: "tomatoPulp", n: 8, len: 160 }
      ],
      add: [
        { id: "oil", name: "زيت للقلي", kind: "liquid", cont: "bottle", liq: [214, 178, 60], c: [226, 182, 70], w: 0.8, op: 0.35, level: 0.12 },
        { id: "kofta", name: "كرات الكفتة", kind: "solid", c: [180, 90, 70], w: 0.8, op: 0.08, piece: "meatball", n: 8, size: 28, caramel: true },
        { id: "garlic", name: "ثوم للصلصة", kind: "solid", c: [240, 220, 170], w: 0.1, op: 0, prep: true, piece: "garlicMince", n: 8, size: 10 },
        { id: "tomato", name: "طماطم مبشورة", kind: "solid", c: [214, 76, 48], w: 0.8, op: 0.12, prep: true, piece: "tomatoPulp", n: 8, size: 22 },
        { id: "paste", name: "معجون طماطم", kind: "liquid", cont: "bottle", liq: [160, 40, 30], c: [160, 40, 30], w: 0.5, op: 0.1, level: 0.08 },
        { id: "water", name: "ماء", kind: "liquid", cont: "jug", liq: [205, 228, 232], c: [222, 200, 180], w: 0.4, op: 0.15, level: 0.28 },
        { id: "salt", name: "ملح", kind: "spice", c: [245, 245, 240], w: 0.05, op: 0, powder: "#F4F4F2" },
        { id: "pepper", name: "فلفل أسود", kind: "spice", c: [50, 40, 35], w: 0.05, op: 0, powder: "#3A2A22" },
        { id: "sugar", name: "سكر لتخفيف الحموضة", kind: "spice", c: [250, 245, 230], w: 0.05, op: 0, powder: "#F4F0E0" }
      ],
      tint: [190, 70, 40], dish: "plate",
      garnish: [{ id: "pine", name: "صنوبر للتزيين", piece: "walnutBit" }, { id: "parsley", name: "بقدونس", piece: "parsleyBit" }],
      nut: { kcal: 380, rows: [["بروتين", "من اللحم"], ["حديد", "من اللحم"], ["ليكوبين", "من الطماطم"], ["طاقة", "تقديرية للحصة"]] },
      health: "الكفتة من اللحم المفروم مصدر للبروتين والحديد، وصلصة الطماطم تضيف نكهة كما في تطبيقات الكتاب على اللحوم الحمراء.",
      heatTip: "تُقلى الكرات أو تُخبز حتى تنضج وتتحمّر قليلاً، ثم تُترك في صلصة الطماطم على نار هادئة 10 دقائق. النار المتوسطة تناسب بداية القلي.",
      safety: "يُخلط اللحم مع البصل والثوم والبقدونس والبيض والبقسماط والملح والفلفل والبهارات حتى يتجانس، ثم تُشكَّل كرات متوسطة. تُقدَّم ساخنة مع الأرز أو السلطة."
    },
    { id: "chicken", name: "صدور الدجاج المحشية بالخضروات", short: "دجاج محشي", page: 66, vessel: "skillet", heat: 3, ovenFinish: true, washLabel: "محطة غسيل الخضروات",
      prep: [
        { id: "carrot", wash: true, grate: true, whole: "carrot", name: "جزر مبشور", cuts: 4, piece: "carrotShred", n: 8, len: 200 },
        { id: "pepper", wash: true, whole: "redPepper", name: "فلفل حلو", cuts: 4, piece: "pepperStrip", n: 8, len: 150 },
        { id: "spinach", wash: true, whole: "spinach", name: "سبانخ أو كوسا", cuts: 4, piece: "spinachBit", n: 9, len: 200 },
        { id: "garlic", peel: true, whole: "garlic", name: "ثوم", cuts: 3, piece: "garlicMince", n: 8, len: 120 },
        { id: "parsley", wash: true, whole: "spinach", name: "بقدونس", cuts: 3, piece: "parsleyBit", n: 6, len: 130 }
      ],
      add: [
        { id: "oil", name: "زيت زيتون", kind: "liquid", cont: "bottle", liq: [214, 178, 60], c: [226, 182, 70], w: 1, op: 0.5, level: 0.16 },
        { id: "carrot", name: "جزر مبشور", kind: "solid", c: [238, 140, 60], w: 0.1, op: 0, prep: true, piece: "carrotShred", n: 8, size: 16 },
        { id: "pepper", name: "فلفل شرائح", kind: "solid", c: [216, 60, 50], w: 0.1, op: 0, prep: true, piece: "pepperStrip", n: 8, size: 16 },
        { id: "spinach", name: "سبانخ مفرومة", kind: "solid", c: [70, 130, 50], w: 0.1, op: 0, prep: true, piece: "spinachBit", n: 9, size: 16 },
        { id: "garlic", name: "ثوم مهروس", kind: "solid", c: [240, 220, 170], w: 0.1, op: 0, prep: true, piece: "garlicMince", n: 8, size: 10 },
        { id: "parsley", name: "بقدونس مفروم", washAdd: true, kind: "solid", c: [60, 140, 50], w: 0.05, op: 0, prep: true, piece: "parsleyBit", n: 6, size: 14 },
        { id: "spice", name: "ملح وبهارات", kind: "spice", c: [190, 120, 50], w: 0.15, op: 0, powder: "#A0552A" },
        { id: "breast", name: "صدور محشية", kind: "breast", c: [226, 182, 70], w: 0, op: 0, n: 2, size: 120 }
      ],
      tint: [214, 160, 64], dish: "plate",
      garnish: [{ id: "rice", name: "أرز للتقديم", piece: "riceGrain" }, { id: "parsley2", name: "خضروات أو سلطة", piece: "parsleyBit" }],
      nut: { kcal: 320, rows: [["بروتين", "من صدور الدجاج"], ["فيتامين أ", "من الجزر"], ["ألياف", "من السبانخ والفلفل"], ["حديد", "من الخضار الورقية"]] },
      health: "صدور الدجاج مصدر للبروتين، والحشو بالخضروات (جزر وفلفل وسبانخ أو كوسا وبقدونس وثوم) يزيد القيمة الغذائية كما في الكتاب.",
      heatTip: "تُحمَّر الصدور في المقلاة من الجهتين حتى تأخذ لوناً ذهبياً، ثم يمكن إدخالها إلى الفرن على حرارة 180 درجة لمدة 20–25 دقيقة حتى تنضج تماماً.",
      safety: "تُغسل صدور الدجاج وتُنظَّف وتُفتح من الوسط على شكل جيب دون فصلها، ثم تُحشى بالخضروات وتُغلق بأعواد خشبية أو خيط مطبخ. تُقدَّم ساخنة مع الخضروات أو الأرز أو السلطة.",
      safeNote: "لا تُغسَل الدواجن النيّئة تحت الماء لأن الرذاذ ينشر البكتيريا في المطبخ؛ تُنظَّف بإزالة الدهون الزائدة وتُطهى جيداً، ثم تُغسَل اليدان والأدوات والأسطح بالماء والصابون."
    },
    { id: "foulSandwich", name: "شطيرة الفول بالخضروات المشوية", short: "شطيرة الفول", page: 70, washLabel: "محطة غسيل الخضروات", assembly: "sandwich", vessel: "board", heat: 0, cold: true, gentle: true,
      prep: [
        { id: "zucchini", wash: true, whole: "zucchini", name: "كوسا", cuts: 4, piece: "zucchiniCoin", n: 6, len: 180 },
        { id: "eggplant", wash: true, whole: "eggplant", name: "باذنجان", cuts: 4, piece: "eggplantSlice", n: 6, len: 180 },
        { id: "lettuce", wash: true, whole: "lettuce", name: "خس", cuts: 2, piece: "lettuceBit", n: 4, len: 160 }
      ],
      add: [
        { id: "bread", name: "شريحة الخبز الأولى", kind: "solid", c: [230, 200, 140], w: 0.3, op: 0.05, piece: "breadSlice", n: 1, size: 40 },
        { id: "foul", name: "فول مهروس", kind: "solid", c: [196, 160, 70], w: 0.6, op: 0.15, piece: "favaSpread", n: 4, size: 28 },
        { id: "zucchini", name: "كوسا مشوية", kind: "solid", c: [180, 200, 120], w: 0.2, op: 0.04, prep: true, piece: "zucchiniCoin", n: 3, size: 24 },
        { id: "eggplant", name: "باذنجان مشوي", kind: "solid", c: [140, 80, 160], w: 0.2, op: 0.04, prep: true, piece: "eggplantSlice", n: 3, size: 24 },
        { id: "lettuce", name: "أوراق خس", kind: "solid", c: [120, 190, 70], w: 0.1, op: 0.02, prep: true, piece: "lettuceBit", n: 2, size: 22 },
        { id: "bread2", name: "الشريحة الثانية", kind: "solid", c: [230, 200, 140], w: 0.1, op: 0.02, piece: "breadSlice", n: 1, size: 40 }
      ],
      tint: [200, 170, 90], dish: "plate",
      garnish: [{ id: "parsley", name: "بقدونس", piece: "parsleyBit" }],
      nut: { kcal: 280, rows: [["بروتين نباتي", "من الفول"], ["ألياف", "من الخبز الكامل والخضار"], ["حديد", "من الفول"], ["فيتامينات", "من الخضار المشوية"]] },
      health: "الفول مصدر نباتي للبروتين والألياف، وخبز الحبوب الكاملة مع الكوسا والباذنجان والخس يكوّن وجبة متوازنة كما في الكتاب.",
      heatTip: "شرائح الكوسا والباذنجان في الكتاب مشوية مسبقاً. تُدهن الشطيرة بالفول وتُرتَّب الشرائح والخس ثم تُغلق وتُقدَّم بدون طهي إضافي.",
      safety: "تُدهن شريحتا الخبز بالفول المهروس، وتُرتَّب فوقه شرائح الكوسا والباذنجان ثم أوراق الخس."
    },
    { id: "mamoush", name: "المموش الكويتي", short: "المموش", page: 71, washLabel: "محطة غسيل الأرز والبقول", vessel: "pot", heat: 2, gentle: true, absorb: true,
      prep: [
        { id: "onion", whole: "onion", name: "بصل", cuts: 4, piece: "onionMince", n: 8, len: 150 },
        { id: "mash", washOnly: true, name: "ماش", piece: "mashBean", n: 16, len: 150, psize: 12 },
        { id: "rice", washOnly: true, name: "أرز بسمتي", piece: "riceGrain", n: 16, len: 150, psize: 12 }
      ],
      add: [
        { id: "ghee", name: "زيت نباتي أو سمن", kind: "liquid", cont: "ghee", liq: [236, 190, 70], c: [236, 190, 70], w: 0.8, op: 0.45, level: 0.12 },
        { id: "onion", name: "بصل مفروم", kind: "solid", c: [200, 140, 70], w: 0.2, op: 0.04, prep: true, piece: "onionMince", n: 8, size: 24, caramel: true },
        { id: "mash", name: "ماش منقوع", washAdd: true, kind: "solid", c: [160, 180, 70], w: 1, op: 0.25, piece: "mashBean", n: 30, size: 9, sink: true },
        { id: "water", name: "ماء ساخن", kind: "liquid", cont: "jug", liq: [205, 228, 232], c: [222, 214, 190], w: 0.35, op: 0.2, level: 0.5 },
        { id: "rice", name: "أرز بسمتي منقوع", washAdd: true, kind: "solid", c: [245, 236, 210], w: 0.8, op: 0.3, piece: "riceGrain", n: 46, size: 11, sink: true },
        { id: "cumin", name: "كمون مطحون", kind: "spice", c: [150, 100, 50], w: 0.25, op: 0.05, powder: "#9A6A35" },
        { id: "coriander", name: "كزبرة مطحونة", kind: "spice", c: [140, 130, 50], w: 0.2, op: 0.04, powder: "#8A7A3A" },
        { id: "turmeric", name: "كركم", kind: "spice", c: [232, 168, 30], w: 0.5, op: 0.05, powder: "#E8A915" },
        { id: "salt", name: "ملح", kind: "spice", c: [245, 245, 240], w: 0.05, op: 0, powder: "#F4F4F2" }
      ],
      tint: [210, 180, 80], dish: "plate",
      garnish: [{ id: "crispy", name: "بصل محمر مقرمش", piece: "crispyOnion" }],
      nut: { kcal: 350, rows: [["بروتين نباتي", "من الماش"], ["كربوهيدرات", "من الأرز"], ["ألياف", "من البقول"], ["طاقة", "تقديرية للحصة"]] },
      health: "المموش طبق كويتي من الأرز البسمتي والماش، وهما من مجموعة الحبوب والبقول الغنية بالكربوهيدرات والبروتين النباتي.",
      heatTip: "يُسخَّن الزيت على نار متوسطة ويُقلَّب البصل حتى يصبح ذهبياً. بعد إضافة الماء والماش يُطهى حتى يلين نصف استواء، ثم يُضاف الأرز والبهارات. عندما يبدأ الماء بالجفاف تُخفض النار ويُغطى القدر 20 دقيقة.",
      safety: "الأرز البسمتي مغسول ومنقوع 30 دقيقة، والماش مغسول ومنقوع ساعة كما في الكتاب. يُقلَّب المموش بالشوكة برفق قبل التقديم حتى لا تتكسر الحبات."
    },
    { id: "maadas", name: "المعدس الكويتي", short: "المعدس", page: 72, washLabel: "محطة غسيل الأرز والعدس", vessel: "pot", heat: 2, gentle: true, absorb: true,
      prep: [
        { id: "onion", whole: "onion", name: "بصل", cuts: 5, piece: "onionStrip", n: 12, len: 170 },
        { id: "lentils", washOnly: true, name: "عدس بني أو أسمر", piece: "lentilBrown", n: 16, len: 150, psize: 12 },
        { id: "rice", washOnly: true, name: "أرز بسمتي", piece: "riceGrain", n: 16, len: 150, psize: 12 }
      ],
      add: [
        { id: "ghee", name: "زيت نباتي أو سمن", kind: "liquid", cont: "ghee", liq: [236, 190, 70], c: [236, 190, 70], w: 0.8, op: 0.45, level: 0.12 },
        { id: "onion", name: "بصل شرائح رفيعة", kind: "solid", c: [200, 140, 70], w: 0.2, op: 0.04, prep: true, piece: "onionStrip", n: 12, size: 28, caramel: true },
        { id: "lentils", name: "عدس بني أو أسمر", washAdd: true, kind: "solid", c: [150, 90, 45], w: 1, op: 0.3, piece: "lentilBrown", n: 30, size: 9, sink: true },
        { id: "water", name: "ماء ساخن", kind: "liquid", cont: "jug", liq: [205, 228, 232], c: [222, 214, 190], w: 0.35, op: 0.2, level: 0.5 },
        { id: "rice", name: "أرز بسمتي منقوع", washAdd: true, kind: "solid", c: [245, 236, 210], w: 0.8, op: 0.3, piece: "riceGrain", n: 46, size: 11, sink: true },
        { id: "cumin", name: "كمون مطحون", kind: "spice", c: [150, 100, 50], w: 0.25, op: 0.06, powder: "#9A6A35" },
        { id: "turmeric", name: "كركم", kind: "spice", c: [232, 168, 30], w: 0.8, op: 0.06, powder: "#E8A915" },
        { id: "salt", name: "ملح", kind: "spice", c: [245, 245, 240], w: 0.05, op: 0, powder: "#F4F4F2" }
      ],
      tint: [196, 150, 60], dish: "plate",
      garnish: [{ id: "crispy", name: "بصل محمر محفوظ للتزيين", piece: "crispyOnion" }],
      nut: { kcal: 340, rows: [["بروتين نباتي", "من العدس"], ["كربوهيدرات", "من الأرز"], ["حديد", "من العدس"], ["ألياف", "من البقول"]] },
      health: "المعدس الكويتي يتكون أساساً من الأرز مع عدس بني أو أسمر، وهو من تطبيقات الكتاب على الحبوب والبقول.",
      heatTip: "يُسخَّن الزيت على نار متوسطة ويُقلَّب البصل حتى يصبح ذهبياً محمرّاً، ويُرفع نصفه للتزيين. يُطهى العدس 15–20 دقيقة حتى يلين نصف استواء، ثم يُضاف الأرز والملح والكمون والكركم. عند جفاف الماء تُخفض النار ويُغطى 20 دقيقة.",
      safety: "الأرز مغسول ومنقوع 30 دقيقة، والعدس مغسول كما في الكتاب. يُقلَّب المعدس برفق بشوكة للمحافظة على حبات الأرز، ثم يُزيَّن بالبصل المحمر المحفوظ."
    },
    { id: "milksoup", name: "شوربة الخضروات بالحليب", short: "شوربة الخضروات بالحليب", page: 78, washLabel: "محطة غسيل الخضروات", vessel: "pot", heat: 2,
      prep: [
        { id: "carrot", wash: true, grate: true, whole: "carrot", name: "جزر مبشور", cuts: 4, piece: "carrotShred", n: 8, len: 200 },
        { id: "zucchini", wash: true, grate: true, whole: "zucchini", name: "كوسا مبشورة", cuts: 4, piece: "zucchiniShred", n: 8, len: 200 }
      ],
      add: [
        { id: "butter", name: "زبدة", kind: "solid", c: [240, 204, 96], w: 0.25, op: 0.06, piece: "butterPat", n: 1, size: 40, melt: true },
        { id: "flour", name: "دقيق", kind: "spice", c: [240, 230, 200], w: 0.4, op: 0.08, powder: "#F4EAD0" },
        { id: "milk", name: "حليب", kind: "liquid", cont: "pitcher", liq: [250, 246, 234], c: [252, 242, 220], w: 3.2, op: 0.62, level: 0.5 },
        { id: "carrot", name: "جزر مبشور", kind: "solid", c: [238, 140, 60], w: 0.15, op: 0.02, prep: true, piece: "carrotShred", n: 8, size: 16 },
        { id: "zucchini", name: "كوسا مبشورة", kind: "solid", c: [180, 200, 120], w: 0.1, op: 0.02, prep: true, piece: "zucchiniShred", n: 8, size: 20 },
        { id: "salt", name: "ملح", kind: "spice", c: [245, 245, 240], w: 0.03, op: 0, powder: "#F4F4F2" },
        { id: "pepper", name: "رشة فلفل أسود", kind: "spice", c: [50, 40, 35], w: 0.03, op: 0, powder: "#3A2A22" }
      ],
      tint: [252, 230, 190], dish: "bowl",
      garnish: [{ id: "parsley", name: "بقدونس", piece: "parsleyBit" }],
      nut: { kcal: 190, rows: [["كالسيوم", "من الحليب"], ["بروتين", "من الحليب"], ["فيتامين أ", "من الجزر"], ["ألياف", "من الكوسا"]] },
      health: "الحليب مصدر مهم للكالسيوم والبروتين لبناء العظام والأسنان، والخضروات تضيف الألياف والفيتامينات.",
      heatTip: "تُذاب الزبدة في قدر على نار متوسطة، يُضاف الدقيق ويُحرَّك دقيقة، ثم يُضاف الحليب تدريجياً مع التحريك المستمر. تُضاف الخضروات والملح والفلفل وتُطهى 10–15 دقيقة.",
      safety: "من الأخطاء الشائعة تسخين الحليب على نار عالية فيحترق أو يلتصق، وتركه دون مراقبة حتى يفور، أو غليه فترة طويلة. يُطهى على نار متوسطة مع التحريك المستمر."
    },
    { id: "oatMuhallabia", name: "مهلبية الشوفان بالحليب والعسل", short: "مهلبية الشوفان", page: 79, vessel: "pot", heat: 2, gentle: true,
      prep: [],
      add: [
        { id: "milk", name: "حليب", kind: "liquid", cont: "pitcher", liq: [250, 246, 234], c: [252, 242, 220], w: 3.0, op: 0.6, level: 0.48 },
        { id: "oats", name: "شوفان ناعم", kind: "solid", c: [220, 190, 120], w: 1.0, op: 0.25, piece: "oatFlake", n: 24, size: 14, sink: true },
        { id: "honey", name: "عسل طبيعي", kind: "liquid", cont: "bottle", liq: [214, 160, 40], c: [214, 160, 40], w: 0.6, op: 0.12, level: 0.06 },
        { id: "vanilla", name: "فانيليا", kind: "spice", c: [240, 230, 200], w: 0.08, op: 0, powder: "#F0E6C8" },
        { id: "cinnamon", name: "رشة قرفة اختياري", kind: "spice", c: [160, 80, 40], w: 0.08, op: 0.02, powder: "#A05A2A" }
      ],
      tint: [240, 210, 150], dish: "bowl",
      garnish: [
        { id: "banana", name: "موز للتزيين", piece: "bananaSlice", step: "الخطوة 8: يُزيَّن بالمكسرات أو الفواكه الطازجة (موز / فراولة / لوز)" },
        { id: "strawberry", name: "فراولة", piece: "strawberryBit", step: "الخطوة 8: يُزيَّن بالمكسرات أو الفواكه الطازجة (موز / فراولة / لوز)" },
        { id: "almond", name: "لوز أو مكسرات", piece: "walnutBit", step: "الخطوة 8: يُزيَّن بالمكسرات أو الفواكه الطازجة (موز / فراولة / لوز)" }
      ],
      garnAny: ["banana", "strawberry", "almond"],
      serveLabel: "التزيين بالمكسرات أو الفواكه الطازجة (ص 79)",
      nut: { kcal: 210, rows: [["كالسيوم", "من الحليب"], ["ألياف", "من الشوفان"], ["طاقة طبيعية", "من العسل"], ["بروتين", "من الحليب"]] },
      health: "الشوفان مع الحليب يعطي قواماً كريمياً وأليافاً، والعسل يحلّي المهلبية كما في تطبيقات الكتاب على أصناف الحليب.",
      heatTip: "يُوضع الحليب في قدر على نار متوسطة، يُضاف الشوفان مع التحريك المستمر 8–10 دقائق حتى يتماسك القوام، ثم يُضاف العسل والفانيليا ورشة القرفة، ويُترك دقيقة إضافية حتى يصبح كريمياً.",
      safety: "يُحرَّك الحليب باستمرار حتى لا يلتصق بقاع القدر أو يفور. تُقدَّم دافئة أو تُترك لتبرد حسب الرغبة، وتُزيَّن بالمكسرات أو الفواكه الطازجة (موز / فراولة / لوز) كما في الكتاب."
    },
    { id: "eggTarts", name: "فطائر البيض بالفرن", short: "فطائر البيض", page: 84, washLabel: "محطة غسيل الخضروات", vessel: "oven", heat: 2,
      prep: [
        { id: "cheese", grate: true, whole: "cheese", name: "جبن مبشور", cuts: 4, piece: "cheeseShred", n: 6, len: 150 },
        { id: "spinach", wash: true, whole: "spinach", name: "خضروات مفرومة اختياري", cuts: 3, piece: "spinachBit", n: 8, len: 160 }
      ],
      add: [
        { id: "filledTarts", name: "قوالب الفطائر الجاهزة", kind: "solid", c: [244, 212, 128], w: 1.6, op: 0.45, piece: "eggYolk", n: 1, size: 22 }
      ],
      tint: [240, 210, 140], dish: "plate",
      garnish: [{ id: "parsley", name: "بقدونس", piece: "parsleyBit" }],
      nut: { kcal: 220, rows: [["بروتين", "من البيض والجبن"], ["كالسيوم", "من الحليب والجبن"], ["فيتامينات", "من البيض والخضار"], ["طاقة", "تقديرية للحصة"]] },
      health: "البيض مصدر جيد للبروتين، والجبن المبشور والحليب يضيفان كالسيوماً، ويمكن إضافة خضروات مفرومة حسب الكتاب.",
      heatTip: "يُخفق البيض مع الحليب والملح، تُضاف الخضروات والجبن، يُسكب في قوالب صغيرة ويُخبز في الفرن 15–20 دقيقة حتى ينتفخ.",
      safety: "يُتأكد من صلاحية البيض قبل استخدامه. يُخفق جيداً حتى يتجانس الخليط قبل سكبه في القوالب."
    },
    { id: "sweetCrepe", name: "الكريب الحلو", short: "الكريب", page: 84, washLabel: "محطة غسيل الفواكه", vessel: "skillet", heat: 2,
      prep: [
        { id: "banana", wash: true, whole: "banana", name: "موز للحشوة", cuts: 4, piece: "bananaSlice", n: 8, len: 160 }
      ],
      add: [
        { id: "egg", name: "بيض", kind: "solid", c: [250, 240, 200], w: 0.8, op: 0.15, piece: "eggYolk", n: 2, size: 22 },
        { id: "milk", name: "حليب", kind: "liquid", cont: "pitcher", liq: [250, 246, 234], c: [252, 242, 220], w: 1.2, op: 0.3, level: 0.22 },
        { id: "flour", name: "دقيق", kind: "spice", c: [240, 230, 200], w: 0.5, op: 0.08, powder: "#F4EAD0" },
        { id: "vanilla", name: "فانيليا", kind: "spice", c: [240, 230, 200], w: 0.08, op: 0, powder: "#F0E6C8" },
        { id: "banana", name: "موز أو فواكه للحشوة", kind: "solid", c: [245, 220, 90], w: 0.15, op: 0.02, prep: true, piece: "bananaSlice", n: 8, size: 20 }
      ],
      tint: [245, 220, 150], dish: "plate",
      garnish: [{ id: "date", name: "تمر", piece: "dateBit" }, { id: "strawberry", name: "فراولة", piece: "strawberryBit" }],
      nut: { kcal: 240, rows: [["بروتين", "من البيض والحليب"], ["كربوهيدرات", "من الدقيق"], ["طاقة", "من الحشوة"], ["كالسيوم", "من الحليب"]] },
      health: "الكريب من البيض والحليب والدقيق، ويُحشى حسب الكتاب بالفواكه أو الموز أو التمر أو زبدة الفول السوداني.",
      heatTip: "يُحضَّر خليط الكريب من البيض والحليب والدقيق والفانيليا، ويُطهى كطبقة رقيقة في المقلاة، ثم يُحشى ويُلف ويُقدَّم.",
      safety: "يُطهى الكريب طبقة رقيقة حتى ينضج دون أن يحترق. الحشوة في الكتاب: فواكه أو موز أو تمر أو زبدة فول سوداني."
    },
    { id: "chickenNoodle", name: "شوربة الدجاج بالشعرية", short: "شوربة الشعرية", page: 88, vessel: "pot", heat: 1, gentle: true,
      prep: [],
      add: [
        { id: "fat", name: "دهن", kind: "liquid", cont: "ghee", liq: [236, 190, 70], c: [236, 190, 70], w: 0.6, op: 0.3, level: 0.08 },
        { id: "noodle", name: "شعرية رفيعة أو حروف", kind: "solid", c: [230, 200, 130], w: 0.8, op: 0.15, piece: "vermicelli", n: 20, size: 16, caramel: true },
        { id: "tomatoj", name: "عصير طماطم", kind: "liquid", cont: "bottle", liq: [200, 70, 50], c: [200, 70, 50], w: 0.5, op: 0.15, level: 0.08 },
        { id: "broth", name: "خلاصة ماء سلق دجاج (مرق دجاج)", kind: "liquid", cont: "jug", liq: [228, 214, 170], c: [232, 220, 180], w: 1.2, op: 0.35, level: 0.5 }
      ],
      tint: [230, 170, 90], dish: "bowl",
      garnish: [{ id: "lemon", req: true, name: "عصير الليمون عند التقديم", piece: "lemonWedge", step: "الخطوة 4: يُضاف إليها عصير الليمون عند التقديم" }],
      serveLabel: "إضافة عصير الليمون عند التقديم (ص 88)",
      nut: { kcal: 180, rows: [["بروتين", "من خلاصة الدجاج"], ["كربوهيدرات", "من الشعرية"], ["سوائل", "تعويض السوائل"], ["طاقة", "تقديرية للحصة"]] },
      health: "هذه من نماذج الحساء الخفيف في الكتاب: المادة الأساسية خلاصة سلق الدجاج مع الشعرية.",
      heatTip: "يُوضع الدهن في قدر على نار هادئة حتى ينصهر، تُضاف الشعرية وتُقلَّب حتى يحمر لونها، ثم عصير الطماطم ثم السائل، وتُترك حتى تنضج الشعرية.",
      safety: "تُطهى الشعرية على نار هادئة حتى تنضج. يُضاف عصير الليمون عند التقديم كما في الكتاب."
    },
    { id: "tomatoSoup", name: "شوربة الطماطم", short: "شوربة الطماطم", page: 89, washLabel: "محطة غسيل الخضروات", vessel: "pot", heat: 1, gentle: true, blend: true,
      prep: [
        { id: "tomato", wash: true, whole: "tomato", name: "طماطم", cuts: 5, piece: "tomatoRing", n: 10, len: 180 },
        { id: "onion", whole: "onion", name: "بصل", cuts: 4, piece: "onionSliver", n: 6, len: 140 },
        { id: "carrot", wash: true, whole: "carrot", name: "جزر", cuts: 4, piece: "carrotSliver", n: 8, len: 180 },
        { id: "celery", wash: true, whole: "celery", name: "كرفس", cuts: 3, piece: "celeryBit", n: 6, len: 150 },
        { id: "garlic", peel: true, whole: "garlic", name: "ثوم", cuts: 2, piece: "garlicMince", n: 6, len: 110 },
        { id: "bread", toast: true, whole: "bread", name: "خبز مكعبات للتحميص", cuts: 3, piece: "crouton", n: 6, len: 150 }
      ],
      add: [
        { id: "oil", name: "زيت", kind: "liquid", cont: "bottle", liq: [214, 178, 60], c: [226, 182, 70], w: 0.6, op: 0.25, level: 0.08 },
        { id: "onion", name: "بصل مقطّع رفيعاً", kind: "solid", c: [240, 222, 196], w: 0.15, op: 0.03, prep: true, piece: "onionSliver", n: 6, size: 22 },
        { id: "carrot", name: "جزر مقطّع رفيعاً", kind: "solid", c: [238, 140, 60], w: 0.15, op: 0.02, prep: true, piece: "carrotSliver", n: 8, size: 16 },
        { id: "garlic", name: "ثوم مفروم", kind: "solid", c: [240, 220, 170], w: 0.1, op: 0, prep: true, piece: "garlicMince", n: 6, size: 10 },
        { id: "flour", name: "طحين", kind: "spice", c: [240, 230, 200], w: 0.4, op: 0.08, powder: "#F4EAD0" },
        { id: "tomato", name: "طماطم حلقات", kind: "solid", c: [214, 76, 48], w: 1.2, op: 0.2, prep: true, piece: "tomatoRing", n: 10, size: 22 },
        { id: "celery", name: "كرفس مفروم", kind: "solid", c: [140, 190, 80], w: 0.1, op: 0.02, prep: true, piece: "celeryBit", n: 6, size: 18 },
        { id: "broth", name: "خلاصة لحم أو طيور أو ماء (مرق دجاج)", kind: "liquid", cont: "jug", liq: [228, 214, 170], c: [222, 200, 170], w: 1.0, op: 0.3, level: 0.42 },
        { id: "cream", name: "كريمة", kind: "liquid", cont: "pitcher", liq: [252, 248, 240], c: [252, 246, 230], w: 0.6, op: 0.2, level: 0.1 }
      ],
      tint: [210, 80, 50], dish: "bowl",
      garnish: [
        { id: "parsley", req: true, name: "بقدونس مفروم", piece: "parsleyBit", step: "الخطوة 6: يُغرف في صحن عميق ويُرشّ البقدونس على السطح" },
        { id: "crouton", req: true, after: "parsley", name: "خبز محمص (مكعبات)", piece: "crouton", step: "ويُقدَّم مع مكعبات الخبز المحمص" }
      ],
      serveLabel: "رش البقدونس وتقديمه مع الخبز المحمص (ص 89)",
      nut: { kcal: 200, rows: [["ليكوبين", "من الطماطم"], ["فيتامين أ", "من الجزر"], ["ألياف", "من الخضروات"], ["طاقة", "تقديرية للحصة"]] },
      health: "شوربة الطماطم من الحساء المثخَّن في الكتاب، وتُخفق بالخلاط ثم تُصفَّى وتُضاف إليها الكريمة عند الغليان.",
      heatTip: "يُشوَّح البصل والجزر والثوم في الدهن على نار هادئة، يُضاف الطحين 3 دقائق، ثم الطماطم والكرفس والسائل حتى تنضج الخضروات، يُخفق ويُصفَّى، ويُغلى ثانية فتُضاف الكريمة.",
      safety: "تُغطى الآنية أثناء نضج الخضروات. تُقدَّم في صحن عميق مع رش البقدونس وخبز محمص كما في الكتاب."
    },
    { id: "mushroomSoup", name: "شوربة الفطر", short: "شوربة الفطر", page: 90, washLabel: "محطة غسيل الخضروات", vessel: "pot", heat: 2, gentle: true, blend: true,
      prep: [
        { id: "mushroom", wash: true, whole: "mushroom", name: "فطر", cuts: 5, piece: "mushroomSlice", n: 10, len: 170 }
      ],
      add: [
        { id: "butter", name: "زبدة", kind: "solid", c: [240, 204, 96], w: 0.3, op: 0.08, piece: "butterPat", n: 2, size: 36, melt: true },
        { id: "mushroom", name: "فطر شرائح", kind: "solid", c: [210, 180, 140], w: 0.8, op: 0.1, prep: true, piece: "mushroomSlice", n: 10, size: 24, caramel: true },
        { id: "wpepper", name: "ملح وفلفل أبيض", kind: "spice", c: [220, 205, 175], w: 0.08, op: 0, powder: "#D9CDB0" },
        { id: "broth", name: "خلاصة ماء سلق الدجاج (مرق دجاج)", kind: "liquid", cont: "jug", liq: [228, 214, 170], c: [232, 220, 180], w: 1.0, op: 0.3, level: 0.45 },
        { id: "starch", name: "نشا", kind: "spice", c: [245, 240, 225], w: 0.3, op: 0.06, powder: "#F4F0E4" },
        { id: "milk", name: "حليب بارد لفك النشا", kind: "liquid", cont: "pitcher", liq: [250, 246, 234], c: [252, 242, 220], w: 0.5, op: 0.15, level: 0.1 },
        { id: "cream", name: "كريمة", kind: "liquid", cont: "pitcher", liq: [252, 248, 240], c: [252, 246, 230], w: 0.5, op: 0.15, level: 0.08 }
      ],
      tint: [220, 200, 160], dish: "bowl",
      garnish: [{ id: "mushroom2", name: "شرائح فطر", piece: "mushroomSlice" }],
      nut: { kcal: 210, rows: [["بروتين", "من خلاصة الدجاج"], ["فيتامين د", "من الفطر"], ["كالسيوم", "من الحليب والكريمة"], ["طاقة", "تقديرية للحصة"]] },
      health: "شوربة الفطر من نماذج الحساء المثخَّن، ويُستخدم النشا المفكوك في قليل من الحليب البارد لإعطاء القوام المطلوب كما في الكتاب.",
      heatTip: "يُقطع الفطر شرائح ويُحمَّر في الزبدة مع الملح والفلفل الأبيض. يُرفع نصف المقدار جانباً، تُضاف الخلاصة إلى الباقي حتى ينضج 10 دقائق، يُخفق ويُغلى، يُفك النشا في الحليب البارد ويُضاف، ثم يُعاد باقي الفطر 5 دقائق. تُضاف الكريمة قبل التقديم مباشرة.",
      safety: "يُحرَّك الحساء عند إضافة النشا حتى لا يتكوّن تكتل. يُقدَّم ساخناً."
    },
    { id: "italianSoup", name: "الشوربة الإيطالية", short: "الشوربة الإيطالية", page: 91, washLabel: "محطة غسيل الخضروات", vessel: "pot", heat: 1, gentle: true,
      prep: [
        { id: "beans", boil: true, name: "فاصوليا", cuts: 1, piece: "beanWhite", n: 6, len: 120, pot: "الفاصوليا" },
        { id: "pasta", boil: true, name: "معكرونة", cuts: 1, piece: "pastaBit", n: 6, len: 120, pot: "المعكرونة" },
        { id: "onion", whole: "onion", name: "بصل", cuts: 4, piece: "onionMince", n: 6, len: 140 },
        { id: "garlic", peel: true, whole: "garlic", name: "ثوم", cuts: 2, piece: "garlicMince", n: 6, len: 110 },
        { id: "carrot", wash: true, whole: "carrot", name: "جزر", cuts: 4, piece: "carrotDice", n: 8, len: 180 },
        { id: "zucchini", wash: true, whole: "zucchini", name: "كوسا", cuts: 4, piece: "zucchiniCube", n: 8, len: 180 },
        { id: "cheese", grate: true, whole: "cheese", name: "جبن موزريلا مبشور", cuts: 4, piece: "cheeseShred", n: 6, len: 150 },
        { id: "celery", wash: true, whole: "celery", name: "كرفس", cuts: 3, piece: "celeryBit", n: 6, len: 150 }
      ],
      add: [
        { id: "oil", name: "زيت زيتون", kind: "liquid", cont: "bottle", liq: [214, 178, 60], c: [226, 182, 70], w: 0.6, op: 0.25, level: 0.08 },
        { id: "onion", name: "بصل مفروم", kind: "solid", c: [240, 222, 196], w: 0.15, op: 0.03, prep: true, piece: "onionMince", n: 6, size: 22 },
        { id: "garlic", name: "ثوم مفروم", kind: "solid", c: [240, 220, 170], w: 0.1, op: 0, prep: true, piece: "garlicMince", n: 6, size: 10 },
        { id: "carrot", name: "جزر مكعبات", kind: "solid", c: [238, 140, 60], w: 0.15, op: 0.02, prep: true, piece: "carrotDice", n: 8, size: 18 },
        { id: "zucchini", name: "كوسا مكعبات", kind: "solid", c: [180, 200, 120], w: 0.12, op: 0.02, prep: true, piece: "zucchiniCube", n: 8, size: 20 },
        { id: "celery", name: "كرفس مقطع", kind: "solid", c: [140, 190, 80], w: 0.1, op: 0.02, prep: true, piece: "celeryBit", n: 6, size: 18 },
        { id: "tomatoj", name: "عصير طماطم", kind: "liquid", cont: "bottle", liq: [200, 70, 50], c: [200, 70, 50], w: 0.6, op: 0.15, level: 0.1 },
        { id: "broth", name: "خلاصة لحم أو ماء (مرق لحم)", kind: "liquid", cont: "jug", liq: [228, 214, 170], c: [222, 200, 170], w: 1.0, op: 0.3, level: 0.42 },
        { id: "beans", name: "فاصوليا مسلوقة", kind: "solid", prep: true, c: [245, 236, 214], w: 0.7, op: 0.15, piece: "beanWhite", n: 20, size: 12, sink: true },
        { id: "pasta", name: "معكرونة صغيرة مسلوقة", kind: "solid", prep: true, c: [232, 200, 120], w: 0.5, op: 0.1, piece: "pastaBit", n: 16, size: 16, sink: true },
        { id: "salt", name: "ملح وفلفل", kind: "spice", c: [245, 245, 240], w: 0.05, op: 0, powder: "#F4F4F2" }
      ],
      tint: [200, 100, 50], dish: "bowl",
      garnish: [
        { id: "cheese", req: true, name: "جبن موزريلا مبشور", piece: "cheeseShred", step: "الخطوة 5: يُقدَّم ساخناً ويُرشّ الجبن على السطح قبل التقديم مباشرة" },
        { id: "crouton", name: "خبز محمص (اختياري)", piece: "crouton", step: "يُقدَّم مع الخبز المحمص" },
        { id: "fruit", name: "فاكهة (اختياري)", piece: "appleWedge", pieces: ["appleWedge", "orangeSeg", "grape"], step: "ويُقدَّم مع الفاكهة كوجبة غذائية كاملة" }
      ],
      serveLabel: "رش الجبن على السطح قبل التقديم مباشرة (ص 91)",
      nut: { kcal: 260, rows: [["بروتين نباتي", "من الفاصوليا"], ["كربوهيدرات", "من المعكرونة"], ["ألياف", "من الخضروات والبقول"], ["كالسيوم", "من الجبن"]] },
      health: "الشوربة الإيطالية من الحساء الكثيف في الكتاب، وتُقدَّم مع الخبز المحمص والفاكهة كوجبة غذائية كاملة، ويمكن إضافة أي خضروات أخرى حسب الرغبة.",
      heatTip: "تُنقع الفاصوليا الجافة 3 ساعات ثم تُسلق وتُصفَّى. يُشوَّح البصل بالزيت ثم تُضاف الخضروات وعصير الطماطم 3 دقائق، ثم السائل والملح والفلفل حتى تنضج الخضروات، ثم المعكرونة والفاصوليا 5 دقائق.",
      safety: "تُنقع الفاصوليا الجافة وتُسلق وتُصفَّى من ماء السلق قبل إضافتها. يُرش الجبن على السطح قبل التقديم مباشرة."
    },
    { id: "lentil", name: "حساء العدس بالخضروات", short: "حساء العدس", page: 92, vessel: "pot", heat: 1, gentle: true, blend: true, washLabel: "محطة غسيل الخضروات",
      prep: [
        { id: "carrot", wash: true, whole: "carrot", name: "جزر", cuts: 5, piece: "carrotRound", n: 8, len: 220 },
        { id: "zucchini", wash: true, whole: "zucchini", name: "كوسا", cuts: 4, piece: "zucchiniCoin", n: 8, len: 200 },
        { id: "potato", wash: true, whole: "potato", name: "بطاطس", cuts: 4, piece: "potatoCube", n: 8, len: 180 },
        { id: "tomato", wash: true, whole: "tomato", name: "طماطم", cuts: 3, piece: "tomatoChunk", n: 6, len: 150 },
        { id: "onion", whole: "onion", name: "بصل", cuts: 4, piece: "onionMince", n: 8, len: 150 },
        { id: "garlic", peel: true, whole: "garlic", name: "ثوم", cuts: 2, piece: "garlicMince", n: 6, len: 110 },
        { id: "lentils", washOnly: true, name: "عدس", piece: "lentilRed", n: 16, len: 150, psize: 12 },
        { id: "onion2", wash: true, whole: "onion", name: "بصلة للتحمير", cuts: 4, piece: "onionMince", n: 8, len: 150 }
      ],
      add: [
        { id: "water", name: "ماء", kind: "liquid", cont: "jug", liq: [205, 228, 232], c: [222, 216, 196], w: 0.5, op: 0.28, level: 0.56 },
        { id: "lentils", name: "عدس", washAdd: true, kind: "solid", c: [230, 118, 50], w: 2.4, op: 0.42, piece: "lentilRed", n: 34, size: 9, sink: true },
        { id: "carrot", name: "جزر مقطّع", kind: "solid", c: [238, 140, 60], w: 0.35, op: 0.05, prep: true, piece: "carrotRound", n: 8, size: 26 },
        { id: "zucchini", name: "كوسا", kind: "solid", c: [180, 200, 120], w: 0.15, op: 0.03, prep: true, piece: "zucchiniCoin", n: 8, size: 22 },
        { id: "potato", name: "بطاطس مكعبات", kind: "solid", c: [236, 214, 168], w: 0.3, op: 0.08, prep: true, piece: "potatoCube", n: 8, size: 24 },
        { id: "tomato", name: "طماطم", kind: "solid", c: [214, 76, 48], w: 0.5, op: 0.06, prep: true, piece: "tomatoChunk", n: 6, size: 22 },
        { id: "onion", name: "بصل وثوم", kind: "solid", c: [240, 222, 196], w: 0.15, op: 0.03, prep: true, piece: "onionMince", n: 8, size: 22 },
        { id: "oil", name: "زيت", kind: "liquid", cont: "bottle", liq: [214, 178, 60], c: [222, 184, 80], w: 0.2, op: 0.08, level: 0.04 },
        { id: "onion2", name: "بصلة مفرومة للتحمير", kind: "solid", c: [200, 140, 70], w: 0.15, op: 0.03, piece: "onionMince", n: 8, size: 20, caramel: true },
        { id: "cumin", name: "كمون ناعم وملح", kind: "spice", c: [150, 100, 50], w: 0.25, op: 0.06, powder: "#9A6A35" }
      ],
      tint: [236, 128, 40], dish: "bowl",
      garnish: [{ id: "milk", name: "نصف كوب حليب عند التقديم", piece: "milkDrop" }],
      nut: { kcal: 230, rows: [["بروتين", "من العدس"], ["ألياف", "من العدس والخضار"], ["حديد", "من العدس"], ["فيتامين أ", "من الجزر"]] },
      health: "العدس مصدر نباتي غني بالبروتين والحديد والألياف. يمكن إضافة نصف كوب حليب عند التقديم كما في الكتاب.",
      heatTip: "تُرفع الخضروات والعدس على نار هادئة حتى تنضج حوالي نصف ساعة، يُخفق الخليط بالخلاط ويُصفَّى، تُحمَّر البصلة المفرومة في الزيت ثم يُصب عليها الحساء، ويُتبَّل بالملح والكمون ويُترك ليغلي.",
      safety: "تُغسل الخضروات وتُقشَّر وتُقطع، ويُغسل العدس. الغسيل يتم قبل التقطيع وليس بعده حتى لا يُفقد جزء من الفيتامينات والأملاح المعدنية. يُفضَّل تقليل التقليب أثناء الطهي."
    },
    { id: "bechamel", name: "الصلصة البيضاء (البشاميل)", short: "البشاميل", page: 96, vessel: "pot", heat: 1, gentle: true,
      prep: [],
      add: [
        { id: "butter", name: "زبدة", kind: "solid", c: [240, 204, 96], w: 0.4, op: 0.1, piece: "butterPat", n: 2, size: 36, melt: true },
        { id: "flour", name: "طحين", kind: "spice", c: [240, 230, 200], w: 0.5, op: 0.1, powder: "#F4EAD0" },
        { id: "milk", name: "حليب مغلي", kind: "liquid", cont: "pitcher", liq: [250, 246, 234], c: [252, 242, 220], w: 2.4, op: 0.55, level: 0.45 },
        { id: "salt", name: "ملح وفلفل أبيض أو سكر للحلوة", kind: "spice", c: [245, 245, 240], w: 0.05, op: 0, powder: "#F4F4F2" }
      ],
      tint: [250, 240, 210], dish: "bowl",
      garnish: [], /* لا تزيين في الكتاب: تُقدَّم مع الأطباق */
      nut: { kcal: 160, rows: [["كالسيوم", "من الحليب"], ["طاقة", "من الزبدة"], ["كربوهيدرات", "من الطحين"], ["قوام", "متوسط كما في الكتاب"]] },
      health: "البشاميل من أكثر الصلصات استعمالاً في الكتاب، وتدخل في أطباق مالحة وحلوة مثل المعكرونة بالبشاميل وأنواع السوفليه.",
      heatTip: "تُوضع الزبدة في قدر صغير على نار هادئة حتى تنصهر تماماً، يُضاف الطحين ويُقلَّب 3–5 دقائق دون أن يتغير لونه، يُضاف الحليب المغلي مع التحريك المستمر حتى يتجانس، ويُترك ليغلي 5 دقائق مع الملح والفلفل (أو السكر في الحالة الحلوة).",
      safety: "يُلاحظ ألا يتغير لون الطحين في البشاميل. يُحرَّك باستمرار حتى لا تلتصق الصلصة بقاع الإناء."
    },
    { id: "brownSauce", name: "الصلصة البنية", short: "الصلصة البنية", page: 97, vessel: "pot", heat: 1, gentle: true,
      prep: [],
      add: [
        { id: "butter", name: "زبدة", kind: "solid", c: [240, 204, 96], w: 0.4, op: 0.1, piece: "butterPat", n: 2, size: 36, melt: true },
        { id: "flour", name: "طحين", kind: "spice", c: [240, 230, 200], w: 0.35, op: 0.08, powder: "#F4EAD0" },
        { id: "broth", name: "خلاصة اللحم أو الطيور أو ماء مغلي (مرق دجاج)", kind: "liquid", cont: "jug", liq: [180, 120, 70], c: [160, 100, 55], w: 1.6, op: 0.4, level: 0.42 },
        { id: "paste", name: "معجون طماطم", kind: "liquid", cont: "bottle", liq: [160, 40, 30], c: [160, 40, 30], w: 0.4, op: 0.1, level: 0.06 },
        { id: "sugar", name: "سكر", kind: "spice", c: [250, 245, 230], w: 0.08, op: 0.02, powder: "#F4F0E0" },
        { id: "pepper", name: "قليل من الفلفل", kind: "spice", c: [50, 40, 35], w: 0.04, op: 0, powder: "#3A2A22" }
      ],
      tint: [140, 80, 40], dish: "bowl",
      garnish: [], /* لا تزيين في الكتاب: تُقدَّم مع الأطباق */
      nut: { kcal: 140, rows: [["قوام", "متوسط يغطي ظهر الملعقة"], ["نكهة", "من الخلاصة ومعجون الطماطم"], ["طاقة", "من الزبدة"], ["استعمال", "لحوم وطيور وخضار"]] },
      health: "سُميت بالصلصة البنية لأن لونها النهائي بني مائل للاحمرار، وقوامها متوسط الليونة بحيث يغطي ظهر الملعقة. تُستعمل في تغطية اللحوم والطيور والخضروات أو تُقدَّم في إناء خاص.",
      heatTip: "تُوضع الزبدة على نار هادئة حتى تنصهر، يُضاف الطحين ويُقلَّب حتى يصير لونه بنياً مائلاً للاحمرار، يُضاف السائل ويُقلَّب حتى يتجانس، ثم تُضاف باقي المقادير وتُترك 5 دقائق مع استمرار التقليب.",
      safety: "يُستمر في التقليب حتى لا تلتصق الصلصة بقاع الإناء."
    },
    { id: "tomatoSauce", name: "صلصة الطماطم", short: "صلصة الطماطم", page: 98, washLabel: "محطة غسيل الخضروات", vessel: "pot", heat: 1, gentle: true, blend: true,
      prep: [
        { id: "tomato", wash: true, whole: "tomato", name: "طماطم", cuts: 4, piece: "tomatoChunk", n: 8, len: 170 },
        { id: "onion", whole: "onion", name: "بصل", cuts: 4, piece: "onionSlice", n: 6, len: 140 },
        { id: "carrot", wash: true, whole: "carrot", name: "جزر", cuts: 3, piece: "carrotDice", n: 6, len: 160 },
        { id: "celery", wash: true, whole: "celery", name: "كرفس", cuts: 2, piece: "celeryBit", n: 4, len: 140 }
      ],
      add: [
        { id: "butter", name: "زبدة أو زيت", kind: "solid", c: [240, 204, 96], w: 0.3, op: 0.08, piece: "butterPat", n: 2, size: 32, melt: true },
        { id: "onion", name: "بصل مقطع", kind: "solid", c: [240, 222, 196], w: 0.15, op: 0.03, prep: true, piece: "onionSlice", n: 6, size: 22 },
        { id: "carrot", name: "جزر مقطع", kind: "solid", c: [238, 140, 60], w: 0.12, op: 0.02, prep: true, piece: "carrotDice", n: 6, size: 16 },
        { id: "flour", name: "طحين", kind: "spice", c: [240, 230, 200], w: 0.3, op: 0.06, powder: "#F4EAD0" },
        { id: "tomato", name: "طماطم مقطعة", kind: "solid", c: [214, 76, 48], w: 1.0, op: 0.2, prep: true, piece: "tomatoChunk", n: 8, size: 22 },
        { id: "celery", name: "كرفس وورقة غار", kind: "solid", c: [140, 190, 80], w: 0.08, op: 0.02, prep: true, piece: "celeryBit", n: 4, size: 16 },
        { id: "broth", name: "خلاصة أو ماء (مرق)", kind: "liquid", cont: "jug", liq: [228, 214, 170], c: [200, 80, 50], w: 0.7, op: 0.2, level: 0.28 },
        { id: "sugar", name: "سكر", kind: "spice", c: [250, 245, 230], w: 0.08, op: 0.02, powder: "#F4F0E0" },
        { id: "salt", name: "ملح وفلفل", kind: "spice", c: [245, 245, 240], w: 0.05, op: 0, powder: "#F4F4F2" }
      ],
      tint: [190, 60, 40], dish: "bowl",
      garnish: [], /* لا تزيين في الكتاب: تُقدَّم مع الأطباق */
      nut: { kcal: 130, rows: [["ليكوبين", "من الطماطم"], ["فيتامين أ", "من الجزر"], ["ألياف", "من الخضروات"], ["استعمال", "معكرونة وأرز ولحوم"]] },
      health: "صلصة الطماطم من الصلصات الأساسية التي تُستعمل مع المعكرونة والأرز والطيور واللحوم والخضروات.",
      heatTip: "تُوضع المادة الدهنية في قدر على نار هادئة، يُضاف البصل والجزر 3 دقائق ثم الطحين، ثم باقي المقادير ويُغطى الإناء حتى تنضج الخضروات. تُطحن في الخلاط وتُصفَّى ويُعاد تسخينها عند التقديم.",
      safety: "تُغطى الآنية حتى تنضج الخضروات، ثم تُصفَّى من مصفاة سلك قبل إعادة التسخين."
    },
    { id: "currySauce", name: "صلصة الكاري", short: "صلصة الكاري", page: 99, washLabel: "محطة غسيل الخضروات", vessel: "pot", heat: 1, gentle: true,
      prep: [
        { id: "onion", whole: "onion", name: "بصل", cuts: 4, piece: "onionSlice", n: 8, len: 150 }
      ],
      add: [
        { id: "fat", name: "دهن", kind: "liquid", cont: "ghee", liq: [236, 190, 70], c: [236, 190, 70], w: 0.6, op: 0.3, level: 0.1 },
        { id: "onion", name: "بصل مقطع", kind: "solid", c: [240, 222, 196], w: 0.2, op: 0.04, prep: true, piece: "onionSlice", n: 8, size: 24, caramel: true },
        { id: "flour", name: "طحين", kind: "spice", c: [240, 230, 200], w: 0.35, op: 0.08, powder: "#F4EAD0" },
        { id: "curry", name: "مسحوق كاري", kind: "spice", c: [200, 140, 30], w: 0.5, op: 0.12, powder: "#D4A21A" },
        { id: "broth", name: "خلاصة اللحم أو ماء (مرق لحم)", kind: "liquid", cont: "jug", liq: [228, 214, 170], c: [200, 160, 80], w: 1.2, op: 0.35, level: 0.4 },
        { id: "sugar", name: "سكر", kind: "spice", c: [250, 245, 230], w: 0.08, op: 0.02, powder: "#F4F0E0" },
        { id: "salt", name: "ملح", kind: "spice", c: [245, 245, 240], w: 0.04, op: 0, powder: "#F4F4F2" },
        { id: "lemonj", name: "عصير ليمون", kind: "liquid", cont: "bottle", liq: [240, 220, 80], c: [240, 220, 80], w: 0.3, op: 0.06, level: 0.06 }
      ],
      tint: [200, 140, 40], dish: "bowl",
      garnish: [{ id: "lemon", name: "ليمون", piece: "lemonWedge" }],
      nut: { kcal: 120, rows: [["نكهة حارة", "من مسحوق الكاري"], ["فيتامين ج", "من الليمون"], ["طاقة", "من الدهن"], ["استعمال", "سمك وربيان وطيور ولحوم وأرز"]] },
      health: "صلصة الكاري هندية الأصل، حريفة المذاق، تُقدَّم عادة مع الأسماك والربيان والطيور واللحوم والأرز. يُستعمل فيها مسحوق الكاري حسب الرغبة.",
      heatTip: "يُوضع الدهن على نار هادئة وتُقلَّب البصلة حتى يصفر لونها، يُضاف الطحين ومسحوق الكاري 3 دقائق، ثم السائل والسكر والملح مع التقليب حتى تغلي 5 دقائق. تُرفع عن النار ويُضاف عصير الليمون، ويُعاد تسخينها على نار هادئة عند التقديم.",
      safety: "يُضاف عصير الليمون بعد الرفع عن النار ثم يُعاد التسخين عند التقديم حتى لا تتغير النكهة."
    },
    { id: "walnutSauce", name: "صلصة الجوز (الشركسية)", short: "صلصة الجوز", page: 100, washLabel: "محطة غسيل الخضروات", vessel: "blender", heat: 1, gentle: true, blend: true, blendFirst: true,
      prep: [
        { id: "toast", soak: true, whole: "bread", name: "توست", cuts: 1, piece: "breadSlice", n: 2, len: 120 },
        { id: "garlic", peel: true, whole: "garlic", name: "ثوم", cuts: 3, piece: "garlicMince", n: 6, len: 110 }
      ],
      add: [
        { id: "toast", name: "توست منقوع في الحليب", kind: "solid", prep: true, c: [230, 200, 140], w: 0.3, op: 0.08, piece: "breadSlice", n: 2, size: 28, sink: true },
        { id: "milk", name: "حليب لنقع التوست", kind: "liquid", cont: "pitcher", liq: [250, 246, 234], c: [252, 242, 220], w: 0.8, op: 0.2, level: 0.16 },
        { id: "walnut", name: "جوز مفروم", kind: "solid", c: [140, 90, 40], w: 1.2, op: 0.25, piece: "walnutBit", n: 18, size: 14, sink: true },
        { id: "garlic", name: "ثوم مفروم", kind: "solid", c: [240, 220, 170], w: 0.1, op: 0, prep: true, piece: "garlicMince", n: 6, size: 10 },
        { id: "chili", name: "فلفل أحمر", kind: "spice", c: [200, 70, 40], w: 0.15, op: 0.04, powder: "#C8452C" },
        { id: "broth", name: "خلاصة الدجاج (مرق دجاج)", kind: "liquid", cont: "jug", liq: [228, 214, 170], c: [222, 200, 160], w: 0.8, op: 0.25, level: 0.28 },
        { id: "salt", name: "ملح", kind: "spice", c: [245, 245, 240], w: 0.04, op: 0, powder: "#F4F4F2" }
      ],
      tint: [180, 140, 80], mixBias: [[222, 80, 34], 0.88], dish: "bowl",
      garnish: [{ id: "walnut2", name: "جوز", piece: "walnutBit" }],
      nut: { kcal: 280, rows: [["دهون مفيدة", "من الجوز"], ["بروتين", "من الجوز وخلاصة الدجاج"], ["طاقة", "تقديرية للحصة"], ["استعمال", "مع الدجاج والأرز"]] },
      health: "صلصة الجوز (الشركسية) تُطحن حتى يصبح قوامها سميكاً يغطي ظهر الملعقة، وتُقدَّم مع الدجاج والأرز كما في الكتاب.",
      heatTip: "تُزال أطراف التوست ويُنقع في الحليب، تُخلط جميع المقادير وتُطحن في الخلاط حتى تتجانس، ثم تُرفع على نار هادئة حتى تغلي.",
      safety: "يُنقع التوست بعد إزالة أطرافه في الحليب قبل الخلط حتى يتجانس القوام."
    },
    { id: "chocolateSauce", name: "صلصة الشوكولاتة", short: "صلصة الشوكولاتة", page: 101, vessel: "bainmarie", heat: 1, gentle: true,
      prep: [],
      add: [
        { id: "cocoa", name: "شوكولاتة بودر (كاكاو)", kind: "spice", c: [90, 50, 30], w: 1.2, op: 0.3, powder: "#5A2A18" },
        { id: "sugar", name: "سكر بودرة", kind: "spice", c: [250, 245, 230], w: 0.4, op: 0.08, powder: "#F4F0E0" },
        { id: "condensed", name: "حليب مكثف", kind: "liquid", cont: "pitcher", liq: [250, 236, 200], c: [245, 220, 170], w: 0.8, op: 0.25, level: 0.16 },
        { id: "water", name: "ماء", kind: "liquid", cont: "jug", liq: [205, 228, 232], c: [120, 80, 50], w: 0.5, op: 0.2, level: 0.22 },
        { id: "starch", name: "نشا", kind: "spice", c: [245, 240, 225], w: 0.2, op: 0.05, powder: "#F4F0E4" },
        { id: "butter", name: "زبدة تُضاف بعد الرفع عن النار", kind: "solid", c: [240, 204, 96], w: 0.3, op: 0.08, piece: "butterPat", n: 2, size: 32, melt: true }
      ],
      tint: [90, 50, 30], dish: "bowl",
      garnish: [], /* تُستعمل ساخنة لتغطية الكعك والإكلير (ص 101): لا تزيين مذكور */
      nut: { kcal: 180, rows: [["طاقة", "من السكر والحليب المكثف"], ["كاكاو", "شوكولاتة بودر"], ["قوام", "يُستعمل ساخناً للتغطية"], ["تقديم", "مع الكعك والإكلير"]] },
      health: "صلصة الشوكولاتة من الصلصات المتوسطة القوام في الكتاب، وتُستعمل وهي ساخنة في تغطية الكعك والإكلير وغيرها.",
      heatTip: "تُوضع جميع المقادير ما عدا الزبدة في إناء مستدير القاع على حمام مائي حتى تغلي 5 دقائق مع التقليب المستمر، ثم تُرفع عن النار وتُضاف الزبدة.",
      safety: "تُطبخ على حمام مائي مع التقليب المستمر حتى لا تحترق. الزبدة تُضاف بعد الرفع عن النار."
    },
    { id: "lemonSauce", name: "صلصة الليمون", short: "صلصة الليمون", page: 102, washLabel: "محطة غسيل الليمون", vessel: "pot", heat: 1, gentle: true,
      prep: [
        { id: "lemon", wash: true, whole: "lemon", name: "قشر ليمون", cuts: 4, piece: "lemonPeel", n: 8, len: 140 }
      ],
      add: [
        { id: "water", name: "ماء", kind: "liquid", cont: "jug", liq: [205, 228, 232], c: [230, 230, 180], w: 1.0, op: 0.3, level: 0.4 },
        { id: "sugar", name: "سكر", kind: "spice", c: [250, 245, 230], w: 0.4, op: 0.08, powder: "#F4F0E0" },
        { id: "peel", name: "قشر ليمون شرائح رفيعة", kind: "solid", c: [240, 210, 50], w: 0.15, op: 0.04, prep: true, piece: "lemonPeel", n: 8, size: 16 },
        { id: "starch", name: "نشا مفكوك في ماء بارد", kind: "spice", c: [245, 240, 225], w: 0.3, op: 0.06, powder: "#F4F0E4" },
        { id: "lemonj", name: "عصير ليمون", kind: "liquid", cont: "bottle", liq: [240, 220, 80], c: [240, 220, 80], w: 0.6, op: 0.15, level: 0.12 },
        { id: "cream", name: "كريمة", kind: "liquid", cont: "pitcher", liq: [252, 248, 240], c: [252, 246, 230], w: 0.4, op: 0.12, level: 0.08 }
      ],
      tint: [250, 235, 120], dish: "bowl",
      garnish: [{ id: "lemon", name: "شرائح ليمون", piece: "lemonWedge" }],
      nut: { kcal: 130, rows: [["فيتامين ج", "من الليمون"], ["طاقة", "من السكر"], ["قوام", "من النشا"], ["تقديم", "مع الكيك والحلوى"]] },
      health: "صلصة الليمون في الكتاب صلصة حلوة تُترك حتى تبرد وتُقدَّم مع بعض أصناف الكيك والحلوى وغيرها.",
      heatTip: "يُرفع الماء والسكر وقشر الليمون على النار حتى يغلي 3 دقائق، يُفكك النشا في قليل من الماء البارد ويُضاف حتى يغلي، ثم تُرفع عن النار ويُضاف عصير الليمون والكريمة.",
      safety: "تُزال الطبقة البيضاء الداخلية من قشر الليمون بالسكين ثم يُقطع القشر إلى شرائح رفيعة. يُضاف عصير الليمون والكريمة بعد الرفع عن النار."
    },
    { id: "caesar", name: "صلصة السيزر", short: "صلصة السيزر", page: 102, washLabel: "محطة غسيل الخضروات", vessel: "salad", heat: 0, cold: true, gentle: true,
      prep: [
        { id: "cheese", grate: true, whole: "cheese", name: "جبن بارميزان مبشور", cuts: 4, piece: "cheeseShred", n: 6, len: 150 },
        { id: "garlic", peel: true, whole: "garlic", name: "ثوم", cuts: 3, piece: "garlicMince", n: 6, len: 110 }
      ],
      add: [
        { id: "mayo", name: "مايونيز", kind: "liquid", cont: "jar", dollop: true, liq: [252, 248, 230], c: [252, 246, 220], w: 1.6, op: 0.5, level: 0.3 },
        { id: "cheese", name: "جبن بارميزان مبشور", kind: "solid", c: [233, 201, 90], w: 0.3, op: 0.06, piece: "cheeseShred", n: 10, size: 14 },
        { id: "lemonj", name: "عصير ليمون", kind: "liquid", cont: "bottle", liq: [240, 220, 80], c: [240, 220, 80], w: 0.3, op: 0.08, level: 0.06 },
        { id: "garlic", name: "ثوم مهروس", kind: "solid", c: [240, 220, 170], w: 0.1, op: 0, prep: true, piece: "garlicMince", n: 6, size: 10 },
        { id: "salt", name: "ملح وفلفل أسود", kind: "spice", c: [245, 245, 240], w: 0.04, op: 0, powder: "#F4F4F2" }
      ],
      tint: [250, 240, 200], dish: "bowl",
      garnish: [
        { id: "chill", kind: "chill", req: true, name: "تبريد 15–30 دقيقة", step: "الخطوة 2: تُبرَّد في الثلاجة 15–30 دقيقة قبل التقديم للحصول على أفضل نكهة", piece: "iceCube" },
        { id: "pour", kind: "pour", req: true, after: "chill", name: "صبّ الصلصة على السلطة", step: "عند التقديم تُسكب الصلصة فوق السلطة", piece: "cheeseShred" },
        { id: "lemon", name: "ليمون (اختياري)", piece: "lemonWedge", step: "يمكن التزيين بالليمون" }
      ],
      serveLabel: "تبريد الصلصة 15–30 دقيقة ثم صبّها على السلطة عند التقديم (ص 102)",
      nut: { kcal: 150, rows: [["نكهة", "من الثوم والليمون"], ["كالسيوم", "من البارميزان"], ["قوام", "تتبيلة باردة"], ["تقديم", "بعد التبريد 15–30 دقيقة"]] },
      health: "صلصة السيزر في الكتاب صلصة باردة تُخلط في وعاء دون طهي، وتُبرَّد في الثلاجة 15–30 دقيقة قبل التقديم للحصول على أفضل نكهة.",
      heatTip: "تُخلط جميع المكونات في وعاء بدون حرارة، ثم تُبرَّد في الثلاجة 15–30 دقيقة قبل التقديم.",
      safety: "تُخلط المكونات حتى تتجانس. التبريد قبل التقديم يحسّن النكهة كما في الكتاب."
    }
  ];
  /* ===== مقاس موحّد للقطع: لوح التقطيع ← أطباق التحضير ← وعاء الخلط ← طبق التقديم =====
     القطع كبيرة وقليلة (لا فُتات) وبالمقاس نفسه في كل المراحل؛ مقاس صورة طبق التقديم ≈ 13% من قطر الطبق. */
  var NOUNI = { butterPat: 1, eggYolk: 1, favaSpread: 1, meatball: 1, riceGrain: 1, lentilRed: 1, lentilBrown: 1, mashBean: 1, oatFlake: 1, pastaBit: 1, vermicelli: 1, walnutBit: 1, breast: 1, cheeseShred: 1 };
  var PFAC = { garlicMince: 0.62, parsleyBit: 0.68, lemonPeel: 0.78, spinachBit: 0.88, grape: 0.8, celeryBit: 0.8, pepperDice: 0.88, pepperStrip: 0.95, pepperStripG: 0.95, onionMince: 0.66, onionSliver: 0.95, carrotSliver: 0.9, zucchiniCube: 0.85, tomatoPulp: 0.9 };
  var PCAP = 4; /* أقصى عدد قطع لكل مكوّن */
  function isUni(type) { return !!type && !NOUNI[type]; }
  function pieceU() { return ST && ST.portrait ? 32 : 46; }
  function pieceSize(type) { return pieceU() * (PFAC[type] || 1); }
  RECIPES.forEach(function (r) {
    (r.prep || []).forEach(function (d) { if (isUni(d.piece) && d.n > PCAP) d.n = PCAP; });
    (r.add || []).forEach(function (a) { if (a.kind === "solid" && a.piece && !a.sink && !a.melt && isUni(a.piece) && a.n > PCAP) a.n = PCAP; });
  });
  function recipeById(id) { for (var i = 0; i < RECIPES.length; i++) if (RECIPES[i].id === id) return RECIPES[i]; return null; }
  /* الغسيل: الخضروات والفواكه الطازجة، والحبوب/البقول التي يطلب الكتاب غسلها. صدور الدجاج لا تُغسل في الحوض (سلامة الغذاء). wash=غسل ثم تقطيع، washOnly=غسل دون تقطيع، washAdd=لا يُضاف من الصينية قبل غسله */
  function itemNeedsWash(def) { return !!(def && (def.wash || def.washOnly)); }
  function recipeNeedsWash(r) { return !!(r && r.prep && r.prep.some(itemNeedsWash)); }
  function washLabel(r) { return (r && r.washLabel) || "محطة الغسيل"; }
  function isWashed(id) { return !!(ST && ST.R && ST.R.washed && ST.R.washed[id]); }
  function needsWashNow(it) { return itemNeedsWash(it.def) && !isWashed(it.def.id); }
  /* أسماء مراحل الشريط حسب الوصفة */
  function stepsFor(r) {
    var s1 = r.id === "eggTarts" ? ["تحضير", " القوالب"] : (recipeNeedsWash(r) ? ["الغسيل", " والتقطيع"] : (r.prep.length ? ["التحضير", " والتقطيع"] : ["التحضير", " والمقادير"]));
    var v = r.vessel, s2 = v === "skillet" ? (r.id === "sweetCrepe" ? ["فرد وقلي", " الكريب"] : ["القلي", " في المقلاة"]) : v === "oven" ? ["الخبز", " في الفرن"] : v === "blender" ? (r.cold ? ["الخلط", " في الخلاط"] : ["الخلط", " والطهي"]) :
      v === "bainmarie" ? ["الطهي", " على الحمام المائي"] : v === "salad" ? ["الخلط", " في الوعاء"] : v === "board" ? ["تجهيز", " الشطيرة"] : ["الطهي", " على الموقد"];
    var s3 = r.id === "juice" ? ["سكب العصير", " والتقديم"] : ["التقديم", " والتقييم"];
    return [s1, s2, s3];
  }
  function stepName(n) { var s = stepsFor(ST.r)[n - 1]; return s[0] + s[1]; }

  function vsl() { return (ST && ST.r && ST.r.vessel) || "pot"; }
  function isSkillet() { return vsl() === "skillet"; }
  function isCrepe() { return !!(ST && ST.r && ST.r.id === "sweetCrepe"); }
  function isEggTarts() { return !!(ST && ST.r && ST.r.id === "eggTarts"); }
  function isOven() { return vsl() === "oven"; }
  function isBlender() { return vsl() === "blender"; }
  function isBain() { return vsl() === "bainmarie"; }
  function isSalad() { return vsl() === "salad"; }
  function stationTitle() {
    var r = ST.r, id = r.id, v = vsl();
    if (id === "caesar") return "تحضير صوص السلطة";
    if (v === "board") return "تحضير الشطيرة على اللوح";
    if (v === "salad") return "تحضير " + r.short;
    if (v === "blender") return id === "juice" ? "إعداد العصير بالخلاط" : "الخلط في الخلاط";
    if (v === "bainmarie") return "الطهي على الحمام المائي";
    if (v === "oven") return "الخبز في الفرن";
    if (v === "skillet") return id === "sweetCrepe" ? "فرد الكريب وقلبه في المقلاة" : "القلي في المقلاة";
    return "طهي " + r.short + " في القدر";
  }
  function isBoard() { return vsl() === "board"; }
  function isPot() { return vsl() === "pot"; }
  function isShallow() { return isSkillet() || isBoard() || isOven(); }
  function needsHeat() { return !(ST.r && ST.r.cold); }
  function isSandwich() { return !!(ST && ST.r && ST.r.assembly === "sandwich"); }
  function canStir() { return !isOven() && (!isBoard() || isSandwich()) && !(isBlender() && !(ST.R && ST.R.cook && ST.R.cook.blended && needsHeat())); }
  function hasDial() { return needsHeat() && (isOven() || usesStove()); }
  function usesStove() { return needsHeat() && !isOven() && !(isBlender() && !(ST.R.cook && ST.R.cook.blended)); }
  function vesselLabel() {
    var v = vsl();
    return v === "skillet" ? "المقلاة" : v === "oven" ? "الفرن" : v === "blender" ? "الخلاط" : v === "bainmarie" ? "الحمام المائي" : v === "salad" ? "وعاء السلطة" : v === "board" ? "لوح التحضير" : "القدر";
  }

  /* ================= حالة المحاكاة ================= */
  var ST = null;
  var spriteCache = {};
  var kSpriteCache = {};
  function getKSpr(name) {
    if (!window.KITCHEN_SPRITES || !window.KITCHEN_SPRITES[name]) return null;
    if (!kSpriteCache[name]) { var im = new Image(); im.src = window.KITCHEN_SPRITES[name]; kSpriteCache[name] = im; }
    var img = kSpriteCache[name];
    return (img && img.complete && img.naturalWidth > 0) ? img : null;
  }
  var kBgImg = null;
  function getKBg() {
    if (!window.KITCHEN_BG) return null;
    if (!kBgImg) { kBgImg = new Image(); kBgImg.src = window.KITCHEN_BG; }
    return (kBgImg && kBgImg.complete && kBgImg.naturalWidth > 0) ? kBgImg : null;
  }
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
    var ksp = getKSpr("p_" + type);
    if (ksp) {
      var ksz = s * (isUni(type) ? 1.0 : 1.18);
      g.save(); if (alpha != null) g.globalAlpha = alpha;
      g.translate(x, y); if (rot) g.rotate(rot); if (sy != null) g.scale(1, sy);
      var ar = ksp.naturalWidth / ksp.naturalHeight;
      var dw = ar >= 1 ? ksz : ksz * ar, dh = ar >= 1 ? ksz / ar : ksz;
      g.drawImage(ksp, -dw / 2, -dh / 2, dw, dh);
      g.restore();
      return;
    }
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
    var kimg = getKSpr("knife");
    if (kimg) {
      g.save();
      g.translate(x, y + (chop || 0) * 18);
      g.rotate(rot);
      var kh = 310 * s, kw = kh * (kimg.naturalWidth / kimg.naturalHeight);
      g.shadowColor = "rgba(35,18,8,.28)"; g.shadowBlur = 10 * (lift || 0.3); g.shadowOffsetX = 6; g.shadowOffsetY = 10;
      g.drawImage(kimg, -kw / 2, -kh * 0.55, kw, kh);
      g.restore();
      return;
    }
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
    var simg = getKSpr("spoon");
    if (simg && !spatula) {
      g.save(); g.translate(x, y); g.rotate(ang + Math.PI / 2);
      var sh = 225 * s, sw = sh * (simg.naturalWidth / simg.naturalHeight);
      g.shadowColor = "rgba(40,20,8,.22)"; g.shadowBlur = 8; g.shadowOffsetY = 6;
      g.drawImage(simg, -sw / 2, -sh * 0.14, sw, sh);
      g.restore();
      return;
    }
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
  /* أداة فرد الكريب الخشبية (الماسحة على شكل حرف T) */
  function drawCrepeSpreader(g, x, y, ang, s) {
    var cimg = getKSpr("crepeSpreader");
    if (cimg) {
      g.save(); g.translate(x, y); g.rotate(ang + Math.PI / 2);
      var ch = 210 * s, cw = ch * (cimg.naturalWidth / cimg.naturalHeight);
      g.shadowColor = "rgba(40,20,8,.22)"; g.shadowBlur = 8; g.shadowOffsetY = 6;
      g.drawImage(cimg, -cw / 2, -ch * 0.14, cw, ch);
      g.restore();
      return;
    }
    var len = 188 * s, bar = 72 * s;
    g.save(); g.translate(x, y); g.rotate(ang);
    g.fillStyle = "rgba(50,25,10,.22)";
    rrect(g, 4 * s, -4 * s + 9 * s, len, 10 * s, 5 * s); g.fill();
    rrect(g, -7 * s, -bar / 2 + 9 * s, 14 * s, bar, 6 * s); g.fill();
    var wg = g.createLinearGradient(0, -6 * s, 0, 6 * s);
    wg.addColorStop(0, "#F0CA94"); wg.addColorStop(0.5, "#C98F52"); wg.addColorStop(1, "#9B6630");
    g.fillStyle = wg;
    rrect(g, 0, -5 * s, len, 10 * s, 5 * s); g.fill();
    var bg = g.createLinearGradient(-7 * s, 0, 7 * s, 0);
    bg.addColorStop(0, "#A97138"); bg.addColorStop(0.45, "#F2CF9B"); bg.addColorStop(1, "#8D5A28");
    g.fillStyle = bg;
    rrect(g, -7 * s, -bar / 2, 14 * s, bar, 6 * s); g.fill();
    g.strokeStyle = "rgba(110,60,20,.42)"; g.lineWidth = 1.2 * s;
    rrect(g, -7 * s, -bar / 2, 14 * s, bar, 6 * s); g.stroke();
    g.fillStyle = "rgba(255,244,218,.45)";
    rrect(g, -3 * s, -bar / 2 + 5 * s, 3.5 * s, bar - 10 * s, 2 * s); g.fill();
    g.restore();
  }
  function drawBoard(g, b) {
    var kboard = getKSpr("board");
    if (kboard) {
      g.save();
      g.fillStyle = "rgba(45,25,10,.22)"; rrect(g, b.x - b.w / 2 + 8, b.y - b.h / 2 + 12, b.w, b.h, 24); g.fill();
      g.drawImage(kboard, b.x - b.w * 0.56, b.y - b.h * 0.58, b.w * 1.12, b.h * 1.16);
      g.restore();
      return;
    }
    var bimg = getKitchenAsset("board");
    if (bimg) {
      g.save();
      g.fillStyle = "rgba(45,24,10,.26)"; rrect(g, b.x - b.w / 2 + 10, b.y - b.h / 2 + 14, b.w, b.h, 20); g.fill();
      g.drawImage(bimg, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
      g.restore();
      return;
    }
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
  /* [SPLIT-COT] اسم المكوّن في سطرين قصيرين لا يتجاوزان العرض المتاح فلا تتداخل اللوحات */
  function prepCaption(name) {
    if (name === "خضروات مفرومة اختياري") return ["خضروات مفرومة", "اختياري"];
    if (name === "خضروات مفرومة") return ["خضروات", "مفرومة"];
    return [name];
  }
  function labelPrepName(g, name, x, y, size, opt, maxW) {
    opt = opt || {}; var lines = prepCaption(name), i, tw, w, h, sz = size;
    g.save(); g.direction = "rtl"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = (opt.weight || 700) + " " + sz + "px " + FONT;
    tw = 0; for (i = 0; i < lines.length; i++) tw = Math.max(tw, g.measureText(lines[i]).width);
    if (maxW && tw + sz * 1.1 > maxW) { sz = Math.max(9, sz * maxW / (tw + sz * 1.1)); g.font = (opt.weight || 700) + " " + sz + "px " + FONT; tw = 0; for (i = 0; i < lines.length; i++) tw = Math.max(tw, g.measureText(lines[i]).width); }
    w = tw + sz * 1.15; h = sz * 1.45 * lines.length + sz * 0.2;
    if (opt.pill !== false) { g.fillStyle = opt.bg || "rgba(250,246,240,.94)"; rrect(g, x - w / 2, y - h / 2, w, h, Math.min(h / 2, 10)); g.fill(); }
    g.fillStyle = opt.color || "#2C221E";
    var y0 = y - (lines.length - 1) * sz * 0.72;
    for (i = 0; i < lines.length; i++) g.fillText(lines[i], x, y0 + i * sz * 1.44 + sz * 0.05);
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
        L.queue = [];
        if (n > 5) { var rows = Math.ceil(n / 2); for (i = 0; i < n; i++) L.queue.push({ x: i % 2 ? 72 : 172, y: lerp(110, 440, Math.floor(i / 2) / Math.max(1, rows - 1)), r: 40 }); }
        else for (i = 0; i < n; i++) L.queue.push({ x: 112, y: n === 1 ? 280 : lerp(n > 3 ? 112 : 150, n > 3 ? 448 : 410, i / Math.max(1, n - 1)), r: n > 3 ? 46 : 52 });
        L.dishes = []; for (i = 0; i < n; i++) L.dishes.push({ x: 470 + (i - (n - 1) / 2) * (n > 6 ? 100 : 118), y: 530, r: n > 6 ? 42 : 46 });
        L.itemScale = 1;
        if (recipeNeedsWash(r)) { L.sink = { x: 836, y: 120, w: 300, h: 204 }; L.knife.y = 358; }
      } else {
        L.V = { w: 400, h: 660 };
        L.board = { x: 200, y: 262, w: 370, h: 250 };
        L.knife = { x: 214, y: 448, rot: -Math.PI / 2 + 0.06, s: 0.78 };
        L.queue = []; for (i = 0; i < n; i++) L.queue.push({ x: 200 + ((n - 1) / 2 - i) * 92, y: 74, r: 40 });
        L.dishes = []; for (i = 0; i < n; i++) L.dishes.push({ x: 200 + ((n - 1) / 2 - i) * Math.min(94, 360 / Math.max(1, n)), y: 574, r: n > 4 ? 30 : 42 });
        if (n > 4) for (i = 0; i < n; i++) L.queue[i] = { x: 200 + ((n - 1) / 2 - i) * (360 / n), y: 74, r: 30 };
        L.itemScale = 0.8;
        if (recipeNeedsWash(r)) { L.V = { w: 400, h: 820 }; L.sink = { x: 200, y: 724, w: 344, h: 158 }; }
      }
    } else if (s === 2) {
      var m = r.add.length, cells = [], j;
      if (!P) {
        L.V = { w: 1000, h: 600 };
        var hasSide = !!(r.ovenFinish || (r.blend && r.vessel !== "blender"));
        L.pot = { cx: hasSide ? 496 : 458, cy: 286, rx: 194, ry: 142, D: r.vessel === "skillet" || r.vessel === "board" ? 16 : r.vessel === "oven" ? 24 : r.vessel === "blender" ? 86 : r.vessel === "salad" ? 48 : r.vessel === "bainmarie" ? 52 : 58 };
        var rows = Math.ceil(m / 2), ch = Math.min(98, 496 / rows);
        for (j = 0; j < m; j++) cells.push({ x: j % 2 ? 812 : 920, y: 296 - (rows - 1) * ch / 2 + Math.floor(j / 2) * ch, w: 102, h: ch - 6 });
        L.tray = { x: 758, y: 296 - rows * ch / 2 - 10, w: 222, h: rows * ch + 18 };
        L.spoon = { x: 204, y: 346, ang: -0.95, s: 0.88 };
        L.knob = { x: 96, y: 478, r: 36 };
        L.gauge = { x: 84, y: 88, r: 42 };
        L.pieceScale = r.vessel === "salad" ? 1.75 : 1.52;
      } else {
        L.V = { w: 400, h: 660 };
        L.pot = { cx: 200, cy: 176, rx: 148, ry: 102, D: r.vessel === "skillet" || r.vessel === "board" ? 12 : r.vessel === "oven" ? 18 : r.vessel === "blender" ? 64 : r.vessel === "salad" ? 36 : r.vessel === "bainmarie" ? 40 : 42 };
        var rows2 = Math.ceil(m / 4), ch2 = Math.min(72, 204 / rows2);
        for (j = 0; j < m; j++) cells.push({ x: 350 - (j % 4) * 100, y: 452 + ch2 / 2 + Math.floor(j / 4) * ch2, w: 96, h: ch2 - 4 });
        L.tray = { x: 4, y: 446, w: 392, h: rows2 * ch2 + 12 };
        L.spoon = { x: 162, y: 394, ang: -0.08, s: 0.7 };
        L.knob = { x: 74, y: 400, r: 24 };
        L.gauge = { x: 340, y: 392, r: 30 };
        L.pieceScale = r.vessel === "salad" ? 1.35 : 1.18;
      }
      L.cells = cells;
      if (!P) {
        if (r.blend && r.vessel !== "blender") L.blender = { x: 214, y: 148, s: 88 };
        if (r.ovenFinish) L.ovenBox = { x: 158, y: 80, w: 112, h: 98 };
        if (r.vessel === "salad") { if (r.id === "caesar") { L.pot.rx = 120; L.pot.ry = 112; L.pot.cy = 290; L.dressing = null; } else L.dressing = { x: 148, y: 210, s: 70 }; }
      } else {
        if (r.blend && r.vessel !== "blender") L.blender = { x: 54, y: 312, s: 54 };
        if (r.ovenFinish) L.ovenBox = { x: 310, y: 308, w: 80, h: 70 };
        if (r.vessel === "salad") { if (r.id === "caesar") { L.pot.rx = 92; L.pot.ry = 86; L.dressing = null; } else L.dressing = { x: 54, y: 320, s: 52 }; }
      }
    } else {
      var gn = r.garnish.length, k, gc = [];
      if (!P) {
        L.V = { w: 1000, h: 600 };
        L.dish = { cx: 640, cy: 300, rx: 205, ry: 172 };
        var dyD = Math.min(140, 520 / Math.max(1, gn));
        for (k = 0; k < gn; k++) gc.push({ x: 912, y: 300 + (k - (gn - 1) / 2) * dyD, w: 120, h: Math.min(126, dyD - 10) });
        L.pieceScale = 1.32;
      } else {
        L.V = { w: 400, h: 330 };
        L.dish = { cx: 152, cy: 168, rx: 136, ry: 114 };
        var dyM = Math.min(98, 300 / Math.max(1, gn));
        for (k = 0; k < gn; k++) gc.push({ x: 342, y: 165 + (k - (gn - 1) / 2) * dyM, w: 100, h: Math.min(92, dyM - 6) });
        L.pieceScale = 0.98;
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
      prepDone: false, prepSkipped: false, prepIdx: 0, washed: {},
      cook: null, result: null, serve: null
    };
  }
  function initPrep() {
    var r = ST.r;
    ST.P = {
      items: r.prep.map(function (d, i) { return { def: d, i: i, st: "wait", cuts: [], spread: 1, t: 0, a: 1, peel: 0, gr: 0, goff: 0, gpulse: 0 }; }),
      cur: -1, knife: { x: 0, y: 0, held: false, back: 0, chop: 0, lastCut: 0 }, dishes: r.prep.map(function () { return { pieces: [], pop: 0 }; }),
      fly: [], wait: 0.45, done: ST.R.prepDone,
      egg: r.id === "eggTarts" ? { active: false, step: ST.R.prepDone ? 4 : 0, grease: ST.R.prepDone ? 3 : 0, whisk: ST.R.prepDone ? 3 : 0, vegCheese: ST.R.prepDone ? 2 : 0, poured: ST.R.prepDone ? 3 : 0 } : null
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
      spread: 0, blended: false, blending: false, layers: [], jarLow: 0, blendT: 0, blendWork: 0, inOven: false,
      pours: [], blots: [], warnT: 0, warn: "", spoon: { held: false, x: 0, y: 0, back: 1 }
    };
    var C = ST.R.cook;
    C.spoon.held = false; C.spoon.back = 1;
    layoutFloaters();
  }
  function layoutFloaters() { /* إعادة حساب المقاسات عند تغيّر الشاشة */
    var C = ST.R && ST.R.cook; if (!C) return;
    var ps = ST.L.pieceScale || 1;
    C.fl.forEach(function (f) { f.s = f.uni ? pieceSize(f.type) : f.base * ps; });
  }
  function initServe() {
    var R = ST.R;
    if (!R.cook) { initCook(); }
    if (!R.result) R.result = snapshot();
    if (!R.serve) {
      R.serve = { garn: {}, bits: [], fly: [], born: 0, t0: ST.t };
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
  /* فتحة القدر النحاسي الحقيقية داخل صورة القدر: السائل لا يُرسم إلا داخلها فلا يتجاوز الحافة الأمامية */
  function potOpen() {
    if (!ST || !ST.L || !ST.L.pot || !ST.r || (ST.r.vessel !== "pot" && ST.r.vessel !== "bainmarie" && !(ST.r.vessel === "blender" && ST.R && ST.R.cook && ST.R.cook.blended))) return null;
    var im = getKSpr("copperPot"); if (!im) return null;
    var p = ST.L.pot, W = p.rx * 2.55, H = W * (im.naturalHeight / im.naturalWidth), x0 = p.cx - W / 2, y0 = p.cy - H * 0.42;
    return { cx: x0 + W * 0.515, cy: y0 + H * 0.304, rx: W * 0.352, ry: H * 0.246 };
  }
  /* سطح المقلاة الداخلي من مستطيل صورتها المرسوم فعلاً (نفس معادلة الرسم) فيبقى الزيت والطعام داخلها بأي حجم */
  function panRect() {
    var im = getKSpr("skillet"); if (!im || !ST.L.pot) return null;
    var p = ST.L.pot, W = p.rx * 3.05, H = W * (im.naturalHeight / im.naturalWidth), x0 = p.cx - W * 0.37, y0 = p.cy - H * 0.49;
    return { x0: x0, y0: y0, W: W, H: H, cx: x0 + W * 0.36, cy: y0 + H * 0.585, rx: W * 0.30, ry: H * 0.22 };
  }
  function surf() {
    var p = ST.L.pot, C = ST.R.cook, lv = clamp(C.level, 0, 1);
    var sk = isShallow();
    if (isBlender() && !(C.blended && needsHeat())) { var bj = blenderJar(p.cx, p.cy + 20, Math.max(p.rx, p.ry) * 1.35); return { cx: bj.X(70), cy: bj.Y(150), rx: bj.bw * 0.22, ry: bj.bh * 0.05 }; }
    if (isSkillet()) { var pr = panRect(); if (pr) return { cx: pr.cx, cy: pr.cy, rx: pr.rx, ry: pr.ry }; }
    var po = !sk ? potOpen() : null;
    if (po) { var q = 0.8 + 0.17 * lv; return { cx: po.cx, cy: po.cy + (1 - lv) * po.ry * 0.28, rx: po.rx * q, ry: po.ry * q }; }
    return { cx: p.cx, cy: p.cy + (sk ? 2 : (1 - lv) * p.D * 0.78), rx: p.rx * (sk ? 0.78 : (isBlender() ? 0.7 : 0.8) + 0.08 * lv), ry: p.ry * (sk ? 0.76 : (isBlender() ? 0.62 : 0.76) + 0.08 * lv) };
  }
  function insidePot(x, y, k) {
    var p = ST.L.pot; k = k || 1;
    if (isOven() || isBoard()) return Math.abs(x - p.cx) < p.rx * 1.05 * k && Math.abs(y - p.cy) < p.ry * 1.15 * k;
    var dx = (x - p.cx) / (p.rx * (isBlender() ? 0.72 : 1) * k), dy = (y - p.cy) / (p.ry * k);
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
  /* صلصة الشوكولاتة: بعد الغليان 5 دقائق تُرفع عن النار ثم تُضاف الزبدة (ص 101) */
  function butterPhase() {
    var C = ST.R.cook;
    return ST.r.id === "chocolateSauce" && !C.used.butter && ST.r.add.every(function (a) { return a.id === "butter" || C.used[a.id]; }) && C.done >= 0.9;
  }

  /* ================= المرحلة 1: التحضير والتقطيع ================= */
  var SPAN = { carrot: [-0.4, 0.46], zucchini: [-0.44, 0.42], potato: [-0.46, 0.46], onion: [-0.38, 0.38], tomato: [-0.39, 0.39],
    broccoli: [-0.48, 0.44], spinach: [-0.48, 0.4], garlic: [-0.36, 0.46], redPepper: [-0.4, 0.4], loomi: [-0.33, 0.33],
    apple: [-0.4, 0.4], banana: [-0.44, 0.44], orange: [-0.4, 0.4], strawberry: [-0.36, 0.36], kiwi: [-0.38, 0.38],
    lettuce: [-0.42, 0.42], cucumber: [-0.44, 0.42], greenPepper: [-0.4, 0.4], eggplant: [-0.42, 0.42], mushroom: [-0.36, 0.36],
    celery: [-0.44, 0.42], ginger: [-0.38, 0.38], lemon: [-0.36, 0.36] };
  function itemLen(it) { return it.def.len * ST.L.itemScale; }
  function itemH(it) { var W = WHOLE[it.def.whole]; return itemLen(it) * (W ? W.h : 0.6); }
  function boardPos() { var b = ST.L.board; return { x: b.x, y: b.y + 6 }; }
  function slotX(it, k) { var sp = SPAN[it.def.whole] || [-0.4, 0.4], N = it.def.cuts || 1; return lerp(sp[0], sp[1], (k + 1) / (N + 1)) * itemLen(it); }
  function curItem() { var P = ST.P; return P.cur >= 0 ? P.items[P.cur] : null; }
  /* ===== التقشير والبشر ===== */
  function needsPeelNow(it) { return !!(it && it.def.peel && (it.peel || 0) < 1); }
  function actTip(it) {
    var d = it.def;
    if (needsPeelNow(it)) return "تقشير فص " + d.name + " — افرك الفص على اللوح بالسحب فوقه (أو اضغط عليه مرتين) لإزالة القشرة الورقية، ثم يُفرم بالسكين.";
    if (d.soak) return "التوست (ص 100): تُزال أطراف التوست الأربعة بالضغط عليها، ثم يُنقع في الحليب بالضغط على وعاء الحليب.";
    if (d.boil) return "سلق " + d.name.replace(" للسلق", "") + " — اضغط على القدر لإشعال النار حتى يغلي الماء، ثم أضف المكوّن، وحرّكه، ثم صفِّه كما في الكتاب.";
    if (d.grate) return "بشر " + d.name + " على المبشرة — اسحب المكوّن للأسفل فوق المبشرة ثم للأعلى عدة مرات (أو اضغط عليه) حتى يتحوّل إلى خيوط.";
    return "تقطيع " + d.name + " بسحب السكين فوقه (أو بالضغط على المكوّن) " + d.cuts + " مرات.";
  }
  function grGeom() {
    var b = ST.L.board, bp = boardPos(), H = Math.min(b.h * 0.9, ST.portrait ? 170 : 230), W = H * 0.62;
    return { gx: bp.x - W * 0.55, gy: bp.y, W: W, H: H, st: H * 0.3, px: bp.x + W * 0.78, py: bp.y + H * 0.22, pr: W * 0.62 };
  }
  function drawGraterTool(g, G) {
    var x = G.gx, y = G.gy, w = G.W, h = G.H, tw = w * 0.74;
    g.save();
    g.fillStyle = "rgba(30,15,5,.22)"; ell(g, x + 6, y + h / 2 + 5, w * 0.6, 9); g.fill();
    var gd = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    gd.addColorStop(0, "#AEB8BF"); gd.addColorStop(0.45, "#E4EAEE"); gd.addColorStop(1, "#98A3AB");
    g.fillStyle = gd; g.strokeStyle = "#69747C"; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(x - tw / 2, y - h / 2); g.lineTo(x + tw / 2, y - h / 2); g.lineTo(x + w / 2, y + h / 2); g.lineTo(x - w / 2, y + h / 2); g.closePath(); g.fill(); g.stroke();
    /* مقبض علوي */
    g.strokeStyle = "#69747C"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(x - tw * 0.3, y - h / 2); g.quadraticCurveTo(x, y - h / 2 - 26, x + tw * 0.3, y - h / 2); g.stroke();
    g.strokeStyle = "#D3DAE0"; g.lineWidth = 2.5; g.stroke();
    /* ثقوب البشر */
    var rows = 7, cols = 5, i, j;
    for (i = 0; i < rows; i++) {
      var ry = y - h / 2 + 18 + i * ((h - 34) / (rows - 1)), rw = lerp(tw, w, (ry - (y - h / 2)) / h) * 0.74;
      for (j = 0; j < cols; j++) {
        var cx = x + (j - (cols - 1) / 2) * (rw / (cols - 1));
        g.fillStyle = "#59636A"; ell(g, cx, ry, 5.5, 3.2); g.fill();
        g.fillStyle = "#F4F8FA"; ell(g, cx - 1, ry - 2.2, 4.2, 1.5); g.fill();
      }
    }
    g.restore();
  }
  function drawGrate(g, it, t) {
    var G = grGeom(), def = it.def, gr = clamp(it.gr || 0, 0, 1), i;
    /* طبق الخيوط */
    g.save(); g.translate(G.px, G.py); drawDish(g, G.pr, "#EDE6D8"); g.restore();
    bowlIn(g, G.px, G.py, G.pr);
    var cnt = Math.round(gr * 42) * (it.st === "dice" ? (1 - clamp(it.t, 0, 1)) : 1), rr = seeded(it.i * 17 + 3);
    for (i = 0; i < cnt; i++) {
      var a = rr() * TAU, d = Math.sqrt(rr()) * G.pr * 0.62, ex = it.st === "board" || it.st === "cutdone" ? 1 : 1;
      drawSpr(g, def.piece, G.px + Math.cos(a) * d * 0.8, G.py + Math.sin(a) * d * 0.8, (ST.portrait ? 20 : 26), rr() * TAU);
    }
    g.restore();
    drawGraterTool(g, G);
    if (it.st === "dice") return;
    var Lv = G.H * 0.58 * Math.max(0, 1 - 0.9 * gr);
    if (gr >= 0.985 || Lv < 5) return;
    var off = it.gpulse > 0 ? G.st * Math.sin((1 - it.gpulse) * Math.PI) : (it.goff || 0);
    var top = G.gy - G.H / 2 + 14 + off;
    g.save(); g.translate(G.gx, top + Lv / 2); g.rotate(Math.PI / 2);
    drawWholeSliced(g, it, 0, 0, Lv);
    g.restore();
    label(g, "المبشرة", G.gx, G.gy + G.H / 2 + 20, 13, { bg: "rgba(44,34,30,.82)", color: "#FAF6F0" });
  }
  function guideGrate(g, it) {
    var G = grGeom(), t = ST.t;
    if (ST.drag && ST.drag.moved) { ST.guide = { kind: "cut-active" }; return; }
    var u = (t * 0.8) % 1, y0 = G.gy - G.st / 2 - 8, y1 = G.gy + G.st / 2 + 8, y = lerp(y0, y1, easeInOut(u));
    g.save(); g.lineCap = "round"; g.strokeStyle = GCOL.amber; g.lineWidth = 5; g.shadowColor = GCOL.amberGlow; g.shadowBlur = 10;
    var xa = G.gx + G.W * 0.52;
    g.beginPath(); g.moveTo(xa, y0); g.lineTo(xa, y1 + 12); g.moveTo(xa - 9, y1 + 2); g.lineTo(xa, y1 + 13); g.lineTo(xa + 9, y1 + 2); g.stroke();
    g.restore(); gDot(g, xa, y, 7, GCOL.amber);
    gBadge(g, "اسحب المكوّن للأسفل على المبشرة ثم للأعلى", G.gx, G.gy - G.H / 2 - 34, GCOL.amber);
    ST.guide = { kind: "grate", x: G.gx, y: G.gy };
  }
  function grateAdd(it, f) {
    var G = grGeom(), def = it.def;
    if (ST.t - (it.lastG || 0) > 0.09) { it.lastG = ST.t; SFX.blip(); }
    var inner = hex(WHOLE[def.whole].inner);
    for (var i = 0; i < 2; i++) ST.parts.push({ x: G.gx + rnd(-G.W * 0.25, G.W * 0.25), y: G.gy + G.H / 2 - 6, vx: rnd(-10, 40), vy: rnd(0, 30), g: 520, life: 0, max: rnd(0.3, 0.45), s: rnd(1.6, 3.2), c: rgba(shade(inner, rnd(-0.1, 0.2)), 0.95) });
    it.gr = Math.min(1, (it.gr || 0) + f);
    if (it.gr >= 0.999) { it.st = "cutdone"; it.t = 0; setTip("أحسنت! تم بشر " + def.name + " بالكامل — تنتقل الخيوط إلى طبق التحضير.", false); }
    else setTip("بشر " + def.name + ": " + Math.round(it.gr * 100) + "% — تابع سحب المكوّن على المبشرة للأسفل ثم للأعلى.", false);
  }
  function peelAdd(it, f) {
    var bp = boardPos();
    if (ST.t - (it.lastP || 0) > 0.1) { it.lastP = ST.t; SFX.blip(); }
    for (var i = 0; i < 2; i++) ST.parts.push({ x: bp.x + rnd(-30, 30), y: bp.y + rnd(-12, 14), vx: rnd(-70, 70), vy: rnd(-110, -20), g: 380, life: 0, max: rnd(0.45, 0.8), s: rnd(2, 4), c: "rgba(226,208,176,.95)" });
    it.peel = Math.min(1, (it.peel || 0) + f);
    if (it.peel >= 1) { it.peel = 1; setTip("تم تقشير " + it.def.name + " — الآن: " + actTip(it), false); SFX.chime && 0; }
    else setTip("تقشير " + it.def.name + ": " + Math.round(it.peel * 100) + "% — تابع الفرك.", false);
  }
  function drawPeelSkin(g, it, bp) {
    var L = itemLen(it), H = itemH(it), pe = clamp(it.peel || 0, 0, 1), a = 1 - pe, i;
    var rr = seeded(it.i * 7 + 2), nfl = Math.round(pe * 9);
    for (i = 0; i < nfl; i++) {
      var fx = bp.x + L * (0.5 + rr() * 0.3), fy = bp.y + H * (0.1 + rr() * 0.45), fr = rr() * TAU;
      g.save(); g.translate(fx, fy); g.rotate(fr); g.fillStyle = i % 2 ? "#D9C8A4" : "#C5AE88"; g.strokeStyle = "rgba(120,92,56,.5)"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(-9, -3); g.quadraticCurveTo(0, -9, 10, -2); g.quadraticCurveTo(2, 7, -9, -3); g.fill(); g.stroke(); g.restore();
    }
    if (a <= 0.02) return;
    g.save(); g.globalAlpha = 0.93 * a; g.translate(bp.x, bp.y + H * 0.02);
    var gd = g.createLinearGradient(-L * 0.4, 0, L * 0.4, 0); gd.addColorStop(0, "#B49C78"); gd.addColorStop(0.5, "#DCCBA8"); gd.addColorStop(1, "#A88F69");
    g.fillStyle = gd; ell(g, 0, H * 0.04, L * 0.37, H * 0.5); g.fill();
    g.strokeStyle = "rgba(120,60,100,.45)"; g.lineWidth = 2;
    for (i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * L * 0.05, -H * 0.42); g.quadraticCurveTo(i * L * 0.11, H * 0.02, i * L * 0.045, H * 0.48); g.stroke(); }
    g.fillStyle = "#B49C78"; g.beginPath(); g.moveTo(-L * 0.04, -H * 0.4); g.lineTo(0, -H * 0.66); g.lineTo(L * 0.04, -H * 0.4); g.closePath(); g.fill();
    g.restore();
  }
  function drawToast(g, it, bp) {
    var t = ST.t, tp = clamp(it.tp || 0, 0, 1), held = ST.drag && ST.drag.kind === "toast", i;
    var pw = 250, ph = 120, x = bp.x, y = bp.y;
    g.save();
    g.fillStyle = "rgba(30,15,5,.25)"; ell(g, x + 6, y + ph * 0.45, pw * 0.5, 14); g.fill();
    var pg = g.createLinearGradient(0, y - ph / 2, 0, y + ph / 2); pg.addColorStop(0, "#5A6268"); pg.addColorStop(1, "#2B3034");
    g.fillStyle = pg; rrect(g, x - pw / 2, y - ph / 2, pw, ph, 18); g.fill(); g.strokeStyle = "#8B959B"; g.lineWidth = 3; rrect(g, x - pw / 2, y - ph / 2, pw, ph, 18); g.stroke();
    var rr = seeded(it.i * 5 + 11), col = mixc([248, 228, 170], [208, 140, 52], tp);
    for (i = 0; i < 9; i++) {
      var cx = x + (-0.36 + (i % 5) * 0.18 + (i > 4 ? 0.09 : 0)) * pw, cy = y + (i > 4 ? 0.16 : -0.16) * ph + Math.sin(t * 6 + i) * (held ? 2 : 0), r0 = rr() * 0.5 - 0.25;
      g.save(); g.translate(cx, cy); g.rotate(r0); var s0 = 40; ART._cube(g, s0, rgba(shade(col, 0.1)), rgba(col), rgba(shade(col, -0.18))); g.restore();
    }
    if (held) { g.strokeStyle = "rgba(255,200,120,.55)"; g.lineWidth = 3; g.lineCap = "round"; for (i = 0; i < 3; i++) { var u = (t * 0.6 + i / 3) % 1, sx = x + (i - 1) * 60; g.beginPath(); g.moveTo(sx, y - ph / 2 - u * 30); g.quadraticCurveTo(sx + 8, y - ph / 2 - 10 - u * 30, sx, y - ph / 2 - 24 - u * 30); g.stroke(); } }
    g.restore();
    label(g, held ? "جارٍ التحميص…" : "اضغط مع الاستمرار لتحميص المكعبات", x, y + ph / 2 + 24, 13, { bg: "#D97736", color: "#fff" });
    if (!(ST.drag && ST.drag.moved)) ST.guide = { kind: "toast", x: x, y: y };
  }
  /* ===== التوست لصلصة الجوز (ص 100): تُزال الأطراف ثم يُنقع في الحليب ===== */
  function soakGeom() { var bp = boardPos(), S = ST.portrait ? 92 : 128; return { tx: bp.x - S * 0.75, ty: bp.y, S: S, bx: bp.x + S * 0.95, by: bp.y + 4, br: S * 0.78 }; }
  function soakTap(it) {
    if (it.sk > 0 || (it.kt || 0) > 0) return;
    if (it.tr < 4) { it.kt = 0.001; SFX.chop(); return; }
    it.sk = 0.001; SFX.plop(true); setTip("يُغمس التوست في الحليب حتى يتشرّبه.", false);
  }
  function drawSoak(g, it) {
    var G = soakGeom(), S = G.S, i, sk = it.sk || 0, e = sm(sk / 0.35), t = ST.t;
    /* سكين القطع: يمر على طرف التوست ثم يُزال الشريط البني */
    /* وعاء حليب أزرق من أعلى، والحليب أبيض كريمي ظاهر بداخله */
    g.save();
    g.fillStyle = "rgba(30,15,5,.22)"; ell(g, G.bx + 6, G.by + 8, G.br * 1.06, G.br * 1.0); g.fill();
    var bg0 = g.createRadialGradient(G.bx - G.br * 0.3, G.by - G.br * 0.3, G.br * 0.2, G.bx, G.by, G.br * 1.05); bg0.addColorStop(0, "#7FA3C8"); bg0.addColorStop(1, "#3F6390");
    g.fillStyle = bg0; ell(g, G.bx, G.by, G.br, G.br * 0.94); g.fill();
    g.fillStyle = "#E9EEF2"; ell(g, G.bx, G.by, G.br * 0.86, G.br * 0.8); g.fill();
    var mg = g.createRadialGradient(G.bx - G.br * 0.2, G.by - G.br * 0.25, G.br * 0.05, G.bx, G.by, G.br * 0.8); mg.addColorStop(0, "#FFFFFF"); mg.addColorStop(1, "#F1EADB");
    g.fillStyle = mg; ell(g, G.bx, G.by + 2, G.br * 0.8, G.br * 0.74); g.fill();
    g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 2; g.beginPath(); g.ellipse(G.bx, G.by, G.br * 0.93, G.br * 0.87, 0, Math.PI * 1.1, Math.PI * 1.6); g.stroke();
    g.restore();
    /* شريحة التوست */
    var x = lerp(G.tx, G.bx, e), y = lerp(G.ty, G.by, e), s0 = S * lerp(1, 0.66, e), soft = clamp((sk - 0.12) / 0.45, 0, 1);
    var crumb = mixc([244, 224, 176], [222, 194, 140], soft);
    var cw = s0 * 0.13, inset = [it.tr > 0 ? cw : 0, it.tr > 1 ? cw : 0, it.tr > 2 ? cw : 0, it.tr > 3 ? cw : 0];
    var x0 = -s0 / 2 + inset[3], y0 = -s0 / 2 + inset[0], x1 = s0 / 2 - inset[1], y1 = s0 / 2 - inset[2];
    if (e < 0.98) { g.save(); g.translate(x, y); g.rotate(-0.08 + e * 0.25); g.fillStyle = "rgba(30,15,5,.2)"; g.fillRect(x0 + 4, y0 + 5, x1 - x0, y1 - y0); g.restore(); }
    /* رسم دقيق: نعيد رسم الشريحة بالكامل بالشكل النهائي */
    g.save(); g.translate(x, y); g.rotate(-0.08 + e * 0.25);
    g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
    g.fillStyle = "#A8642A"; g.fillRect(-s0 / 2, -s0 / 2, s0, s0);
    g.fillStyle = rgba(crumb); g.fillRect(-s0 / 2 + (inset[3] ? 0 : cw), -s0 / 2 + (inset[0] ? 0 : cw), s0 - (inset[3] ? 0 : cw) - (inset[1] ? 0 : cw), s0 - (inset[0] ? 0 : cw) - (inset[2] ? 0 : cw));
    var r1 = seeded(33); g.fillStyle = rgba(shade(crumb, -0.12), 0.55); for (i = 0; i < 30; i++) { ell(g, (r1() - 0.5) * s0 * 0.75, (r1() - 0.5) * s0 * 0.75, 2, 1.5); g.fill(); }
    if (soft > 0) { g.fillStyle = "rgba(150,110,60," + (0.08 * soft).toFixed(3) + ")"; g.fillRect(-s0, -s0, s0 * 2, s0 * 2); }
    if (e > 0.3) { g.beginPath(); g.moveTo(-s0, s0); g.lineTo(-s0, -s0 * 0.02); for (var wq = 0; wq <= 8; wq++) g.lineTo(-s0 / 2 + wq * s0 / 8, -s0 * 0.02 + Math.sin(t * 3 + wq) * 2.5); g.lineTo(s0, s0); g.closePath(); g.fillStyle = "rgba(252,248,236," + (0.72 * sm((e - 0.3) / 0.7)).toFixed(3) + ")"; g.fill(); }
    if (false) { g.fillRect(-s0, -s0 * 0.05, s0 * 2, s0); g.strokeStyle = "rgba(255,255,255," + (0.7 * soft).toFixed(3) + ")"; g.lineWidth = 2; g.beginPath(); g.moveTo(-s0, -s0 * 0.05); g.lineTo(s0, -s0 * 0.05); g.stroke(); }
    g.restore();
    if (e > 0.5) { g.save(); g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = 1.5; for (i = 0; i < 2; i++) { var rk = ((t * 0.6 + i / 2) % 1); ell(g, x, y, s0 * (0.55 + rk * 0.4), s0 * (0.5 + rk * 0.35)); g.stroke(); } g.restore(); }
    /* السكين يمر على الطرف الحالي */
    if ((it.kt || 0) > 0 && it.tr < 4) {
      var kim = getKSpr("knife"), u = it.kt, hs = s0 / 2, ed = it.tr, px, py, ang;
      if (ed === 0) { px = lerp(-hs, hs, u); py = -hs + cw; ang = 0; } else if (ed === 1) { px = hs - cw; py = lerp(-hs, hs, u); ang = Math.PI / 2; } else if (ed === 2) { px = lerp(hs, -hs, u); py = hs - cw; ang = Math.PI; } else { px = -hs + cw; py = lerp(hs, -hs, u); ang = -Math.PI / 2; }
      g.save(); g.translate(x, y); g.rotate(-0.08); g.translate(px, py); g.rotate(ang - Math.PI / 2 + 0.12);
      if (kim) { var kh = S * 1.05, kw = kh * kim.naturalWidth / kim.naturalHeight; g.drawImage(kim, -kw / 2, -kh * 0.72, kw, kh); } else { g.fillStyle = "#C8CDD2"; g.fillRect(0, -4, S, 8); }
      g.restore();
    }
    var msg = it.tr < 4 ? "اضغط لقص أطراف التوست بالسكين (" + it.tr + "/4)" : sk > 0 ? "يتشرّب الحليب…" : "اضغط لغمس التوست في الحليب";
    label(g, msg, (G.tx + G.bx) / 2, G.ty + S * 1.02, 14, { bg: "#D97736", color: "#fff" });
    if (!(ST.drag && ST.drag.moved)) ST.guide = { kind: "soak", x: it.tr < 4 ? G.tx : G.bx, y: G.ty };
  }
  /* ===== سلق الفاصوليا والمعكرونة (ص 91): الماء يغلي، يُضاف المكوّن، يُحرَّك، ثم يُصفّى ===== */
  function boilGeom() {
    var bp = boardPos(), W = ST.portrait ? 170 : 230, im = getKSpr("copperPot"), H = W * (im ? im.naturalHeight / im.naturalWidth : 0.68), x0 = bp.x - W / 2 - 20, y0 = bp.y - H * 0.42;
    return { W: W, H: H, x0: x0, y0: y0, ox: x0 + W * 0.515, oy: y0 + H * 0.304, orx: W * 0.352, ory: H * 0.246, cx: bp.x - 20, cy: bp.y };
  }
  function updateBoil(it, dt) {
    var C = it.bp;
    if (C === 1) { it.bt += dt; if (it.bt >= 2.4) { it.bp = 2; it.bt = 0; setTip("غلى الماء! أضف " + it.def.pot + " إلى القدر بالضغط عليه.", false); } }
    else if (C === 3) { it.bc += dt; if (it.bc >= 3 && it.bs >= 1) { it.bp = 4; setTip("نضجت " + it.def.pot + ". صفِّها من ماء السلق بالضغط على القدر.", false); } }
    else if (C === 4 && it.bd > 0) { it.bd = Math.min(1, it.bd + dt * 0.9); if (it.bd >= 1) { it.bp = 5; it.st = "cutdone"; it.t = 0; setTip("تم سلق وتصفية " + it.def.pot + " — تنتقل إلى طبق التحضير.", false); } }
  }
  function boilTap(it) {
    if (it.bp === 0) { it.bp = 1; it.bt = 0; SFX.blip(); setTip("أُشعلت النار تحت القدر. انتظر حتى يغلي الماء.", false); }
    else if (it.bp === 2) { it.bp = 3; it.bc = 0; it.bs = 0; SFX.pour(1); setTip("أُضيفت " + it.def.pot + ". حرّكها بسحب إصبعك في دوائر داخل القدر.", false); }
    else if (it.bp === 3) { it.bs = Math.min(2, it.bs + 0.34); }
    else if (it.bp === 4 && !it.bd) { it.bd = 0.001; SFX.pour(1.2); }
  }
  function drawBoil(g, it, t) {
    var G = boilGeom(), im = getKSpr("copperPot"), bp = it.bp, i;
    /* موقد وشعلة */
    g.fillStyle = "#3A3F44"; rrect(g, G.x0 + G.W * 0.08, G.y0 + G.H * 0.94, G.W * 0.84, 16, 6); g.fill();
    if (bp >= 1 && bp <= 4) for (i = 0; i < 6; i++) { var fx = G.x0 + G.W * (0.2 + i * 0.12), fh = 10 + Math.sin(t * 10 + i * 2) * 3; g.fillStyle = "#F58A1F"; g.beginPath(); g.moveTo(fx - 6, G.y0 + G.H * 0.96); g.quadraticCurveTo(fx, G.y0 + G.H * 0.96 - fh * 1.9, fx + 6, G.y0 + G.H * 0.96); g.fill(); g.fillStyle = "#FFD65A"; g.beginPath(); g.moveTo(fx - 3, G.y0 + G.H * 0.96); g.quadraticCurveTo(fx, G.y0 + G.H * 0.96 - fh, fx + 3, G.y0 + G.H * 0.96); g.fill(); }
    g.save();
    var tilt = bp === 4 && it.bd > 0 ? -0.35 * Math.sin(it.bd * Math.PI) : 0;
    g.translate(G.cx, G.cy + G.H * 0.2); g.rotate(tilt); g.translate(-G.cx, -(G.cy + G.H * 0.2));
    if (im) g.drawImage(im, G.x0, G.y0, G.W, G.H);
    g.save(); ell(g, G.ox, G.oy, G.orx, G.ory); g.clip();
    var lv = bp === 4 ? 1 - (it.bd || 0) : 1;
    g.fillStyle = "rgba(176,214,232,.92)"; ell(g, G.ox, G.oy + G.ory * (1 - lv) * 0.5, G.orx * 0.94, G.ory * 0.94 * Math.max(0.2, lv)); g.fill();
    if (bp >= 1) { var boil = bp === 1 ? clamp(it.bt / 2.4, 0, 1) : 1; for (i = 0; i < 12; i++) { var ph = (t * 1.1 + i * 0.31) % 1, a = i * 2.4; g.fillStyle = "rgba(255,255,255," + (0.7 * boil * (1 - ph)).toFixed(3) + ")"; ell(g, G.ox + Math.cos(a) * G.orx * 0.7, G.oy + Math.sin(a) * G.ory * 0.6, 3 + ph * 4, 2.2 + ph * 3); g.fill(); } }
    if (bp >= 3) {
      var rr = seeded(it.i * 3 + 5), sa = (it.bs || 0) * TAU;
      for (i = 0; i < 12; i++) { var a2 = rr() * TAU + (bp === 3 ? sa * 0.6 : 0), d2 = Math.sqrt(rr()) * 0.75, dd = bp === 4 ? (1 - (it.bd || 0)) : 1; g.globalAlpha = dd; drawSpr(g, it.def.piece, G.ox + Math.cos(a2) * G.orx * d2, G.oy + Math.sin(a2) * G.ory * d2, 18, rr() * TAU + sa * 0.3); }
      g.globalAlpha = 1;
    }
    g.restore();
    g.restore();
    /* المصفاة تظهر عند التصفية */
    if (bp === 4) { var sx = G.x0 + G.W + 70, sy = G.cy + 10; g.save(); g.translate(sx, sy); g.fillStyle = "rgba(160,170,178,.95)"; ell(g, 0, 0, 52, 44); g.fill(); g.strokeStyle = "#6C757B"; g.lineWidth = 3; ell(g, 0, 0, 52, 44); g.stroke(); g.fillStyle = "#EDEFF0"; ell(g, 0, 2, 44, 36); g.fill(); g.fillStyle = "#8B959B"; for (i = 0; i < 14; i++) { var qa = i * 0.9; ell(g, Math.cos(qa) * (i % 3) * 12, Math.sin(qa) * (i % 3) * 10 + 2, 1.6, 1.6); g.fill(); } g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.clip(); var d3 = clamp((it.bd || 0) * 1.2, 0, 1), r3 = seeded(it.i + 40); for (i = 0; i < 12 * d3; i++) drawSpr(g, it.def.piece, (r3() - 0.5) * 60, (r3() - 0.5) * 44, 16, r3() * TAU); g.restore(); label(g, "مصفاة", sx, sy + 58, 12, { bg: "rgba(44,34,30,.82)", color: "#fff" }); }
    var msg = bp === 0 ? "اضغط على القدر لإشعال النار" : bp === 1 ? "الماء يسخن…" : bp === 2 ? "غلى الماء — اضغط لإضافة " + it.def.pot : bp === 3 ? "حرّك في دوائر داخل القدر" : bp === 4 ? "اضغط لتصفية " + it.def.pot : "";
    if (msg) label(g, msg, G.cx, G.y0 - 14, 14, { bg: "#D97736", color: "#fff" });
    if (!(ST.drag && ST.drag.moved)) ST.guide = { kind: "boil", phase: bp, x: G.cx, y: G.cy };
    else ST.guide = { kind: "cut-active" };
  }
  function guidePeel(g, it, bp) {
    var t = ST.t, L = itemLen(it), pu = 0.5 + 0.5 * Math.sin(t * 5);
    if (ST.drag && ST.drag.moved) { ST.guide = { kind: "cut-active" }; return; }
    var x = bp.x + Math.sin(t * 3) * L * 0.28;
    g.save(); g.strokeStyle = GCOL.amber; g.lineWidth = 4; g.setLineDash([8, 7]); g.lineDashOffset = -t * 30; g.shadowColor = GCOL.amberGlow; g.shadowBlur = 8 + pu * 8;
    g.beginPath(); g.moveTo(bp.x - L * 0.32, bp.y); g.lineTo(bp.x + L * 0.32, bp.y); g.stroke(); g.restore();
    gDot(g, x, bp.y, 8, GCOL.amber);
    gBadge(g, "افرك الفص لتقشيره (أو اضغط عليه)", bp.x, bp.y - itemH(it) / 2 - 36, GCOL.amber);
    ST.guide = { kind: "peel", x: bp.x, y: bp.y };
  }

  function freeSlots(it) { var a = []; for (var k = 0; k < (it.def.cuts || 0); k++) if (it.cuts.indexOf(k) < 0) a.push(k); return a; }

  function cutAt(it, k, fromTap) {
    var P = ST.P;
    if (it.st !== "board" || it.cuts.indexOf(k) >= 0) return;
    if (needsWashNow(it)) { setTip("يجب غسل " + it.def.name + " أولاً في " + washLabel(ST.r) + " قبل التقطيع، كما في الكتاب.", true); return; }
    if (needsPeelNow(it)) { setTip("قشّر " + it.def.name + " أولاً بفركه على اللوح، ثم يُفرم.", true); return; }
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
    if (it.cuts.length >= it.def.cuts && it.def.toast) { it.st = "toast"; it.tp = 0; it.t = 0; setTip("قُطّع الخبز مكعبات. الآن حمّصه: اضغط مع الاستمرار على اللوح (أو اضغط عدة مرات) حتى يصبح ذهبياً.", false); }
    else if (it.cuts.length >= it.def.cuts) { it.st = "cutdone"; it.t = 0; setTip("أحسنت! تقطيع " + it.def.name + " مكتمل — تنتقل القطع إلى طبق التحضير.", false); }
    else setTip("قطعة رائعة! " + it.def.name + ": " + it.cuts.length + " / " + it.def.cuts + " — متابعة سحب السكين فوق المكوّن.", false);
  }
  function startDice(it) {
    var P = ST.P, bp = boardPos(), d = ST.L.dishes[it.i], def = it.def, rr = seeded(it.i * 31 + 7), L = itemLen(it);
    it.st = "dice"; it.t = 0;
    for (var k = 0; k < def.n; k++) {
      P.fly.push({ type: def.piece, x0: bp.x + (rr() - 0.5) * L * 0.8, y0: bp.y + (rr() - 0.5) * 30, dish: it.i, t: -k * 0.04, dur: 0.55, rot: rr() * TAU, s: isUni(def.piece) ? pieceSize(def.piece) : 22, last: k === def.n - 1 });
    }
  }
  function finishPrep() {
    var P = ST.P; P.done = true; ST.R.prepDone = true;
    SFX.chime();
    var nx2 = "الخطوة التالية: " + stepName(2) + ".";
    setTip(isEggTarts() ? "ممتاز! تم دهن القوالب وخفق البيض مع الحليب والملح وإضافة الخضروات والجبن وسكب الخليط في القوالب. " + nx2 : (recipeNeedsWash(ST.r) ? "ممتاز! اكتمل الغسيل والتحضير. الغسيل يكون قبل التقطيع وليس بعده للحفاظ على الفيتامينات. " + nx2 : (ST.r.prep.length ? "ممتاز! اكتمل التحضير والتقطيع. " + nx2 : "لا تحتاج هذه الوصفة إلى تقطيع. " + nx2)), false);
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
        if (nx) {
          nx.st = "move"; nx.t = 0; P.cur = nx.i;
          if (needsWashNow(nx)) setTip("الخطوة الآن: غسل " + nx.def.name + " في " + washLabel(ST.r) + " — بسحب المكوّن إلى الحوض أو بالضغط عليه." + (nx.def.washOnly ? "" : " بعد الغسيل والتصفية يبدأ التقطيع."), false);
          else setTip("الخطوة الآن: " + actTip(nx), false);
        }
        else if (P.egg && P.egg.step < 4) {
          if (!P.egg.active) {
            P.egg.active = true;
            setTip("الخطوة الآن: دهن القوالب الصغيرة بالزيت/الزبدة — اضغط على القوالب الثلاثة لدهنها قبل سكب خليط البيض.", false);
          }
        }
        else finishPrep();
      }
    }
    P.items.forEach(function (it) {
      if (it.st === "move") { it.t += dt * 2.4; if (it.t >= 1) { it.st = it.def.boil ? "boil" : it.def.soak ? "soak" : "board"; it.t = 0; if (it.def.soak) { it.tr = 0; it.sk = 0; } if (it.def.boil) { it.bp = 0; it.bt = 0; it.bs = 0; it.bc = 0; it.bd = 0; } } }
      else if (it.st === "boil") updateBoil(it, dt);
      if (it.st === "soak") {
        if ((it.kt || 0) > 0) { it.kt += dt * 2.2; if (it.kt >= 1) { it.kt = 0; it.tr++; setTip(it.tr < 4 ? "قُصّ طرف من التوست بالسكين. بقي " + (4 - it.tr) + "." : "أُزيلت الأطراف. اغمس التوست في وعاء الحليب.", false); } }
      }
      if (it.st === "soak" && it.sk > 0) { it.sk = Math.min(1, it.sk + dt * 0.55); if (it.sk >= 1) { it.st = "cutdone"; it.t = 0; setTip("نُقع التوست في الحليب وصار طرياً — ينتقل إلى طبق التحضير.", false); } }
      else if (it.st === "board") { it.spread = Math.min(1, it.spread + dt * 4); }
      else if (it.st === "cutdone") { it.spread = Math.min(1, it.spread + dt * 4); it.t += dt; if (it.t > 0.45) startDice(it); }
      else if (it.st === "dice") { it.t += dt * 2.2; if (it.t >= 1) { it.st = "done"; P.cur = -1; P.wait = 0.35; } }
      else if (it.st === "washing") { updateWash(it, dt); }
      else if (it.st === "back") { it.t += dt * 2.4; if (it.t >= 1) { it.st = "board"; it.t = 0; setTip("تم غسل " + it.def.name + " وتصفيته من الماء. الآن: " + actTip(it), false); } }
      if (it.st === "toast") { if (ST.drag && ST.drag.kind === "toast") it.tp = Math.min(1, (it.tp || 0) + dt * 0.4); if (it.tp >= 1) { it.st = "cutdone"; it.t = 0; setTip("الخبز ذهبي مقرمش! تنتقل المكعبات المحمصة إلى طبق التحضير.", false); } }
      if (it.gpulse > 0) it.gpulse = Math.max(0, it.gpulse - dt * 2.2);
      if (it.wet) it.wet = Math.max(0, it.wet - dt * 0.2);
    });
    for (var f = P.fly.length - 1; f >= 0; f--) {
      var fl = P.fly[f]; fl.t += dt / fl.dur;
      if (fl.t >= 1) {
        var dsh = P.dishes[fl.dish], rr = Math.random;
        dsh.pieces.push({ type: fl.type, dx: (rr() - 0.5) * 1.1, dy: (rr() - 0.5) * 0.8, rot: fl.rot }); dsh.pop = 1;
        if (fl.last) { SFX.blip(); SFX.chime(); }
        P.fly.splice(f, 1);
      }
    }
    P.dishes.forEach(function (d) { d.pop = Math.max(0, d.pop - dt * 3); });
  }
  /* ---------- محطة الغسيل (تظهر فقط إذا طلب الكتاب الغسيل) ---------- */
  function sinkBasin() { var k = ST.L.sink; return { x: k.x, y: k.y + k.h * 0.12, w: k.w * 0.62, h: k.h * 0.5 }; }
  function overSink(p) { var k = ST.L.sink; return !!k && Math.abs(p.x - k.x) < k.w / 2 + 10 && Math.abs(p.y - k.y) < k.h / 2 + 14; }
  function startWash(it) {
    if (!ST.L.sink || it.st !== "board") return;
    it.st = "washing"; it.t = 0; it._snd = false;
    SFX.blip(); setTip("غسل " + it.def.name + " جيداً بالماء الجاري، ثم تصفيته من الماء…", false);
  }
  function updateWash(it, dt) {
    var b = sinkBasin(), k = ST.L.sink;
    it.t += dt / 2.4;
    if (it.t > 0.22 && !it._snd) { it._snd = true; SFX.pour(1.1); }
    if (it.t > 0.22 && it.t < 0.7) {
      var fx = k.x - k.w * 0.02, fy = k.y - k.h * 0.18;
      for (var i = 0; i < 2; i++) ST.parts.push({ x: fx + rnd(-10, 10), y: b.y + rnd(-8, 6), vx: rnd(-90, 90), vy: rnd(-170, -60), g: 650, life: 0, max: rnd(0.3, 0.5), s: rnd(1.6, 3.2), c: "rgba(200,232,248,.9)" });
    } else if (it.t >= 0.7 && it.t < 1 && Math.random() < 0.5) {
      ST.parts.push({ x: b.x + rnd(-24, 24), y: b.y - b.h * 0.6, vx: 0, vy: rnd(20, 60), g: 600, life: 0, max: 0.35, s: rnd(1.5, 2.6), c: "rgba(190,226,245,.95)" });
    }
    if (it.t >= 1) {
      ST.R.washed[it.def.id] = true; it.wet = 1; SFX.blip();
      if (it.def.washOnly) {
        var P = ST.P, def = it.def, n = def.n || 6; it.st = "dice"; it.t = 0;
        for (var q = 0; q < n; q++) P.fly.push({ type: def.piece, x0: b.x + rnd(-20, 20), y0: b.y - 10, dish: it.i, t: -q * 0.04, dur: 0.55, rot: rnd(0, TAU), s: def.psize || 22, last: q === n - 1 });
        setTip("تم غسل " + def.name + " وتصفيته — ينتقل إلى طبق التحضير جاهزاً للخطوة التالية.", false);
      } else { it.st = "back"; it.t = 0; }
    }
  }
  function drawWashOnly(g, def, x, y, L) {
    if (def.piece === "breast") {
      drawSpr(g, "breast", x - L * 0.2, y - 4, L * 0.58, -0.25, 0);
      drawSpr(g, "breast", x + L * 0.2, y + 6, L * 0.58, 0.3, 0);
      return;
    }
    /* مصفاة معدنية بداخلها الحبوب */
    var r = L * 0.42;
    g.save();
    g.fillStyle = "rgba(40,20,10,.22)"; ell(g, x + 6, y + r * 0.55, r * 1.05, r * 0.32); g.fill();
    g.strokeStyle = "#8E979D"; g.lineWidth = Math.max(3, r * 0.12); g.lineCap = "round"; g.beginPath(); g.moveTo(x + r * 0.95, y - r * 0.12); g.lineTo(x + r * 1.6, y - r * 0.32); g.stroke();
    var mg = g.createLinearGradient(x - r, 0, x + r, 0); mg.addColorStop(0, "#7F888E"); mg.addColorStop(0.35, "#E9EEF1"); mg.addColorStop(0.7, "#B4BDC3"); mg.addColorStop(1, "#6C757B");
    g.beginPath(); g.ellipse(x, y - r * 0.15, r, r * 0.42, 0, Math.PI, 0, true); g.quadraticCurveTo(x + r * 0.85, y + r * 0.6, x, y + r * 0.62); g.quadraticCurveTo(x - r * 0.85, y + r * 0.6, x - r, y - r * 0.15); g.closePath();
    g.fillStyle = mg; g.fill();
    g.fillStyle = "rgba(40,45,50,.45)"; for (var i = 0; i < 14; i++) { ell(g, x + ((i % 7) - 3) * r * 0.22, y + r * (0.12 + Math.floor(i / 7) * 0.2), r * 0.035, r * 0.035); g.fill(); }
    g.fillStyle = "#5E676D"; ell(g, x, y - r * 0.15, r, r * 0.42); g.fill();
    g.save(); ell(g, x, y - r * 0.15, r * 0.92, r * 0.36); g.clip();
    var rr = seeded(def.id.length * 7 + 3);
    for (i = 0; i < 46; i++) drawSpr(g, def.piece, x + (rr() - 0.5) * r * 1.7, y - r * 0.15 + (rr() - 0.5) * r * 0.66, def.psize || 12, rr() * TAU);
    g.restore();
    g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - r * 0.15, r - 1, r * 0.42 - 1, 0, Math.PI * 1.05, Math.PI * 1.7); g.stroke();
    g.restore();
  }
  function drawPrepItem(g, it, x, y, L) {
    if (it.def.washOnly || it.def.boil) drawWashOnly(g, it.def, x, y, L); else drawWholeSliced(g, it, x, y, L);
    if (it.wet > 0) {
      var H = itemH(it), rr = seeded(it.i * 5 + 1);
      g.save(); g.globalAlpha = Math.min(1, it.wet * 1.4);
      for (var i = 0; i < 12; i++) { var dx = (rr() - 0.5) * L * 0.8, dy = (rr() - 0.5) * H * 0.7, rs = 1.6 + rr() * 2.6; g.fillStyle = "rgba(255,255,255,.75)"; ell(g, x + dx, y + dy, rs, rs * 1.2); g.fill(); g.fillStyle = "rgba(120,180,210,.35)"; ell(g, x + dx + rs * 0.3, y + dy + rs * 0.4, rs * 0.6, rs * 0.5); g.fill(); }
      g.restore();
    }
  }
  function drawDrop(g, x, y, r, ok) {
    g.save(); g.translate(x, y);
    g.fillStyle = ok ? "#4A7C59" : "#3C8DC4"; g.beginPath(); g.moveTo(0, -r * 1.3); g.bezierCurveTo(r * 0.9, -r * 0.2, r, r * 0.9, 0, r); g.bezierCurveTo(-r, r * 0.9, -r * 0.9, -r * 0.2, 0, -r * 1.3); g.fill();
    g.strokeStyle = "#fff"; g.lineWidth = 1.6; g.stroke();
    g.fillStyle = "rgba(255,255,255,.7)"; ell(g, -r * 0.3, r * 0.1, r * 0.22, r * 0.32); g.fill();
    g.restore();
  }
  function drawSink(g, k, run, drain) {
    var skImg = getKSpr("sink");
    if (skImg) {
      var sx0 = k.x - k.w / 2, sy0 = k.y - k.h / 2, sw0 = k.w, sh0 = k.h, st0 = ST.t;
      g.save();
      g.drawImage(skImg, sx0 - sw0 * 0.06, sy0 - sh0 * 0.22, sw0 * 1.12, sh0 * 1.24);
      var bby = k.y + sh0 * 0.08, bbh = sh0 * 0.42;
      if (run) {
        var wsx = k.x - sw0 * 0.05, wsy = sy0 + sh0 * 0.02, wsy2 = bby + bbh * 0.1;
        var stg = g.createLinearGradient(wsx - 6, 0, wsx + 6, 0);
        stg.addColorStop(0, "rgba(110,195,245,.4)"); stg.addColorStop(0.5, "rgba(225,248,255,.92)"); stg.addColorStop(1, "rgba(110,195,245,.4)");
        g.fillStyle = stg; rrect(g, wsx - 6, wsy, 12, Math.max(10, wsy2 - wsy), 6); g.fill();
        for (var r2 = 0; r2 < 3; r2++) {
          var rr2 = ((st0 * 1.8 + r2 * 0.33) % 1);
          g.strokeStyle = "rgba(190,235,255," + (0.7 * (1 - rr2)).toFixed(2) + ")"; g.lineWidth = 2;
          ell(g, wsx, wsy2, 8 + rr2 * 28, 4 + rr2 * 14); g.stroke();
        }
      }
      label(g, washLabel(ST.r), k.x + (ST.portrait ? 0 : 52), sy0 + sh0 + 16, 13, { bg: run ? "#2E86C1" : "rgba(44,34,30,.88)", color: "#fff" });
      g.restore();
      return;
    }
    var t = ST.t, x = k.x, y = k.y, w = k.w, h = k.h, b = sinkBasin();
    var simg = getKitchenAsset("sink");
    if (simg) {
      g.save();
      g.shadowColor = "rgba(44,24,12,.22)"; g.shadowBlur = 16; g.shadowOffsetY = 8;
      g.drawImage(simg, x - w * 0.54, y - h * 0.58, w * 1.08, h * 1.16);
      g.shadowColor = "transparent";
      if (run) {
        var sx = x - w * 0.05, sy = y - h * 0.24, ey = y + h * 0.14;
        var wg = g.createLinearGradient(sx - 5, sy, sx + 5, ey);
        wg.addColorStop(0, "rgba(195,238,255,.92)"); wg.addColorStop(1, "rgba(85,185,240,.85)");
        g.strokeStyle = wg; g.lineWidth = 7; g.lineCap = "round";
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx, ey); g.stroke();
        g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 2; g.stroke();
        g.strokeStyle = "rgba(130,210,250,.75)"; g.lineWidth = 2;
        var rp = (t * 2.2) % 1;
        ell(g, sx, ey, 10 + rp * 26, 5 + rp * 12); g.stroke();
        for (var d2 = 0; d2 < 6; d2++) {
          var dy2 = ((t * 110 + d2 * 16) % 44);
          g.fillStyle = "rgba(185,235,255,.9)"; ell(g, sx + Math.sin(t * 10 + d2) * 7, sy + dy2, 3.5, 4.5); g.fill();
        }
      }
      g.restore();
      label(g, run ? "جارٍ الغسل…" : (drain ? "جارٍ التصفية…" : washLabel(ST.r)), x, y + h * 0.54 + 10, ST.portrait ? 12 : 13, { bg: run ? "#3C8DC4" : "rgba(122,78,62,.92)", color: "#FAF6F0" });
      return;
    }
    /* سطح العمل الرخامي */
    g.fillStyle = "rgba(50,25,10,.28)"; rrect(g, x - w / 2 + 8, y - h / 2 + 12, w, h, 18); g.fill();
    var cg = g.createLinearGradient(x - w / 2, y - h / 2, x + w / 2, y + h / 2); cg.addColorStop(0, "#FBF8F3"); cg.addColorStop(0.55, "#E9E3DA"); cg.addColorStop(1, "#CFC6B9");
    g.fillStyle = cg; rrect(g, x - w / 2, y - h / 2, w, h, 18); g.fill();
    g.strokeStyle = "rgba(140,120,100,.4)"; g.lineWidth = 1.5; rrect(g, x - w / 2 + 1, y - h / 2 + 1, w - 2, h - 2, 17); g.stroke();
    g.strokeStyle = "rgba(160,150,140,.18)"; g.lineWidth = 1; for (var i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x - w / 2 + 10, y - h / 2 + 20 + i * h * 0.18); g.quadraticCurveTo(x, y - h / 2 + 10 + i * h * 0.2, x + w / 2 - 10, y - h / 2 + 30 + i * h * 0.16); g.stroke(); }
    /* الحوض المعدني */
    var bx = b.x - b.w / 2, by = b.y - b.h / 2;
    var rim = g.createLinearGradient(bx, by, bx + b.w, by + b.h); rim.addColorStop(0, "#F4F7F9"); rim.addColorStop(0.5, "#A9B3BA"); rim.addColorStop(1, "#E3E8EB");
    g.fillStyle = rim; rrect(g, bx - 7, by - 7, b.w + 14, b.h + 14, 16); g.fill();
    var ig = g.createLinearGradient(0, by, 0, by + b.h); ig.addColorStop(0, "#5E676D"); ig.addColorStop(0.35, "#8F999F"); ig.addColorStop(1, "#C7CFD4");
    g.fillStyle = ig; rrect(g, bx, by, b.w, b.h, 12); g.fill();
    g.fillStyle = "rgba(0,0,0,.18)"; rrect(g, bx, by, b.w, b.h * 0.22, 12); g.fill();
    g.fillStyle = "#3E4549"; ell(g, b.x, b.y + b.h * 0.18, 9, 5); g.fill();
    g.strokeStyle = "#B9C2C8"; g.lineWidth = 2; ell(g, b.x, b.y + b.h * 0.18, 9, 5); g.stroke();
    g.strokeStyle = "rgba(40,45,50,.6)"; g.lineWidth = 1.2; for (i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(b.x - 6, b.y + b.h * 0.18 + i * 2); g.lineTo(b.x + 6, b.y + b.h * 0.18 + i * 2); g.stroke(); }
    if (run || drain) {
      g.save(); rrect(g, bx, by, b.w, b.h, 12); g.clip();
      g.fillStyle = "rgba(170,215,240," + (drain ? 0.25 : 0.5) + ")"; ell(g, b.x, b.y + b.h * 0.12, b.w * 0.46, b.h * 0.34); g.fill();
      g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1.5;
      for (i = 0; i < 3; i++) { var rk = (t * 0.9 + i / 3) % 1; ell(g, b.x - b.w * 0.02, b.y + b.h * 0.1, 8 + rk * b.w * 0.36, 3 + rk * b.h * 0.26); g.globalAlpha = 1 - rk; g.stroke(); g.globalAlpha = 1; }
      g.restore();
    }
    /* الصنبور الكرومي */
    var fx = x - w * 0.02, baseY = y - h / 2 + 14, tipY = y - h * 0.18;
    g.fillStyle = "rgba(40,30,20,.25)"; ell(g, x + w * 0.1 + 4, baseY + 6, 16, 6); g.fill();
    var ch = g.createLinearGradient(x + w * 0.1 - 10, 0, x + w * 0.1 + 10, 0); ch.addColorStop(0, "#8E979D"); ch.addColorStop(0.45, "#FFFFFF"); ch.addColorStop(1, "#6C757B");
    g.fillStyle = ch; rrect(g, x + w * 0.1 - 12, baseY - 6, 24, 12, 5); g.fill();
    g.strokeStyle = "#7F888E"; g.lineWidth = 10; g.lineCap = "round"; g.beginPath(); g.moveTo(x + w * 0.1, baseY); g.lineTo(x + w * 0.1, baseY - 30); g.quadraticCurveTo(x + w * 0.1, baseY - 52, fx + 20, baseY - 52); g.quadraticCurveTo(fx, baseY - 52, fx, tipY - 26); g.stroke();
    g.strokeStyle = "#F4F7F9"; g.lineWidth = 3.5; g.stroke();
    g.fillStyle = "#6C757B"; rrect(g, fx - 6, tipY - 30, 12, 8, 3); g.fill();
    g.strokeStyle = "#8E979D"; g.lineWidth = 6; g.beginPath(); g.moveTo(x + w * 0.1, baseY - 22); g.lineTo(x + w * 0.1 + 26, baseY - 32); g.stroke();
    g.fillStyle = run ? "#3C8DC4" : "#C9473A"; ell(g, x + w * 0.1 + 28, baseY - 33, 5, 5); g.fill();
    if (run) {
      var sg = g.createLinearGradient(fx - 5, 0, fx + 5, 0); sg.addColorStop(0, "rgba(160,210,240,.55)"); sg.addColorStop(0.5, "rgba(255,255,255,.95)"); sg.addColorStop(1, "rgba(140,200,235,.55)");
      g.fillStyle = sg; g.beginPath(); g.moveTo(fx - 4, tipY - 22); g.lineTo(fx + 4, tipY - 22); g.lineTo(fx + 5 + Math.sin(t * 30) * 0.8, b.y); g.lineTo(fx - 5, b.y); g.closePath(); g.fill();
    }
    label(g, washLabel(ST.r), x, y + h / 2 + 2, ST.portrait ? 12 : 13, { bg: "rgba(60,141,196,.95)", color: "#fff" });
  }
  function guideWash(g, it, bp) {
    var k = ST.L.sink; if (!k) return;
    if (ST.drag && ST.drag.moved) { ST.guide = { kind: "wash-drag" }; return; }
    gRoundRing(g, k.x, k.y, k.w - 8, k.h - 8, "#3C8DC4", "rgba(60,141,196,.7)");
    gArc(g, bp.x + itemLen(it) * 0.3, bp.y - itemH(it) * 0.4, k.x - k.w * 0.25, k.y + 6, ST.portrait ? 0.25 : -0.25, "#3C8DC4", "rgba(60,141,196,.7)");
    gBadge(g, "إلى " + washLabel(ST.r), (bp.x + k.x) / 2, ST.portrait ? (bp.y + k.y) / 2 : k.y + k.h / 2 + 34, "#3C8DC4");
    ST.guide = { kind: "wash", x: k.x, y: k.y };
  }
  function drawWholeSliced(g, it, x, y, L, alpha) {
    var wimg = (it.def.peel && (it.peel || 0) >= 1) ? null : getKSpr("w_" + it.def.whole);
    if (wimg) {
      var kcuts = it.cuts.slice().sort(function (a, b) { return a - b; });
      var war = wimg.naturalWidth / wimg.naturalHeight;
      var wdw = L * 1.05, wdh = wdw / war;
      if (wdh > L * 0.92) { wdh = L * 0.92; wdw = wdh * war; }
      g.save(); if (alpha != null) g.globalAlpha = alpha;
      g.translate(x, y);
      if (!kcuts.length) {
        g.shadowColor = "rgba(40,20,8,.2)"; g.shadowBlur = 10; g.shadowOffsetY = 8;
        g.drawImage(wimg, -wdw / 2, -wdh / 2, wdw, wdh);
      } else {
        var wedges = [-wdw * 0.52]; kcuts.forEach(function (k) { wedges.push(slotX(it, k)); }); wedges.push(wdw * 0.52);
        var wmid = (wedges.length - 2) / 2, wgap = 7 * it.spread;
        for (var wi = 0; wi < wedges.length - 1; wi++) {
          var wa = wedges[wi], wb = wedges[wi + 1], wdx = (wi - wmid) * wgap;
          g.save(); g.beginPath(); g.rect(wa + wdx, -wdh * 0.65, wb - wa, wdh * 1.3); g.clip();
          g.translate(wdx, 0);
          g.drawImage(wimg, -wdw / 2, -wdh / 2, wdw, wdh);
          g.restore();
        }
      }
      g.restore();
      return;
    }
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
  var DISH_SLOTS = [[-0.36, -0.2], [0.38, -0.16], [-0.12, 0.34], [0.14, -0.4], [0.5, 0.3], [-0.5, 0.26]];
  function drawPrep(g) {
    var P = ST.P, L = ST.L, b = L.board, bp = boardPos(), t = ST.t;
    ST.guide = { kind: P.done ? "next" : "wait" };
    drawBoard(g, b);
    if (L.sink) { var wi = null; P.items.forEach(function (x) { if (x.st === "washing") wi = x; }); drawSink(g, L.sink, !!(wi && wi.t > 0.22 && wi.t < 0.7), !!(wi && wi.t >= 0.7)); }
    /* طبق المكوّنات الكاملة */
    P.items.forEach(function (it, i) {
      var q = L.queue[i];
      g.save(); g.translate(q.x, q.y); drawDish(g, q.r); g.restore();
      bowlIn(g, q.x, q.y, q.r);
      if (it.st === "wait") {
        var sc = (q.r * 1.5) / Math.max(itemLen(it), itemH(it) * 1.25);
        g.save(); g.translate(q.x, q.y + Math.sin(t * 2 + i) * 1.5); g.scale(sc, sc); if (it.def.soak) { var tq = itemLen(it) * 0.62; g.rotate(-0.1); g.fillStyle = "#A8642A"; rrect(g, -tq / 2, -tq / 2, tq, tq, 6); g.fill(); g.fillStyle = "#F2DDAE"; g.fillRect(-tq * 0.38, -tq * 0.38, tq * 0.76, tq * 0.76); } else if (it.def.washOnly || it.def.boil) drawWashOnly(g, it.def, 0, 0, itemLen(it)); else { var qw = getKSpr("w_" + it.def.whole); if (qw) { var qL = itemLen(it), qar = qw.naturalWidth / qw.naturalHeight, qdw = qL * 0.95, qdh = qdw / qar; if (qdh > qL * 0.85) { qdh = qL * 0.85; qdw = qdh * qar; } g.drawImage(qw, -qdw / 2, -qdh / 2, qdw, qdh); } else WHOLE[it.def.whole].draw(g, itemLen(it)); } g.restore();
      }
      g.restore();
      if (itemNeedsWash(it.def)) drawDrop(g, q.x - q.r * 0.78, q.y - q.r * 0.62, ST.portrait ? 6 : 8, isWashed(it.def.id));
      labelPrepName(g, it.def.name, q.x, q.y + q.r * 0.88 + (ST.portrait ? 14 : 13), ST.portrait ? 11 : 12, { bg: it.st === "wait" ? "rgba(250,246,240,.95)" : "rgba(232,215,193,.9)" }, q.r * 2.15); /* [SPLIT-COT] */
    });
    /* أطباق القطع الجاهزة */
    P.dishes.forEach(function (d, i) {
      var dp = L.dishes[i], s = 1 + d.pop * 0.08, def = ST.r.prep[i];
      g.save(); g.translate(dp.x, dp.y); g.scale(s, s); g.translate(-dp.x, -dp.y);
      g.save(); g.translate(dp.x, dp.y); drawDish(g, dp.r, "#E2EADF"); g.restore();
      if (!d.pieces.length) { g.setLineDash([5, 5]); g.strokeStyle = "rgba(74,124,89,.55)"; g.lineWidth = 2; ell(g, dp.x, dp.y + 2, dp.r * 0.55, dp.r * 0.45); g.stroke(); g.setLineDash([]); labelPrepName(g, def.name, dp.x, dp.y + dp.r * 0.78 + 11, ST.portrait ? 10 : 11, { bg: "rgba(250,246,240,.94)", color: "#4A7C59" }, dp.r * 2.05); } /* [SPLIT-COT] */
      bowlIn(g, dp.x, dp.y, dp.r);
      d.pieces.forEach(function (p, pi) {
        if (isUni(p.type)) {
          var sl = DISH_SLOTS[pi % DISH_SLOTS.length];
          drawSpr(g, p.type, dp.x + sl[0] * dp.r + p.dx * 4, dp.y + sl[1] * dp.r + p.dy * 4, pieceSize(p.type), p.rot);
        } else drawSpr(g, p.type, dp.x + p.dx * dp.r * 0.72, dp.y + p.dy * dp.r * 0.62, Math.max(def.psize || 26, 26) * (ST.portrait ? 1.05 : 1.32), p.rot, ST.r.id === "maadas" ? 0 : null);
      });
      g.restore();
      g.restore();
      if (d.pieces.length >= def.n && P.items[i].st === "done") checkBadge(g, dp.x + dp.r * 0.75, dp.y - dp.r * 0.6, 11);
    });
    if (!ST.portrait && L.dishes.length) label(g, "أطباق التحضير", L.dishes[0].x + (L.dishes.length > 1 ? (L.dishes[L.dishes.length - 1].x - L.dishes[0].x) / 2 : 0), L.dishes[0].y - L.dishes[0].r - 14, 13, { bg: "rgba(74,124,89,.92)", color: "#FAF6F0" });
    /* محطة تحضير فطائر البيض (دهن القوالب، خفق البيض والحليب والملح، إضافة الخضروات والجبن، والسكب في القوالب) */
    if (P.egg && P.egg.active && !P.done) {
      drawEggTartPrep(g, b, P.egg, t);
    }
    /* المكوّن على اللوح */
    var it = curItem();
    if (P.done && !it) { var pz = 0.6 + 0.4 * Math.sin(t * 3); checkBadge(g, b.x, b.y - 22, 26 + pz * 2); label(g, isEggTarts() ? "القوالب جاهزة للفرن!" : "اكتمل التحضير والتقطيع", b.x, b.y + 30, 18, { bg: "rgba(74,124,89,.92)", color: "#fff" }); }
    if (it) {
      var Lx = itemLen(it), q = L.queue[it.i];
      if (it.st === "move") {
        var e = easeInOut(it.t), sc0 = (q.r * 1.55) / Math.max(Lx, itemH(it) * 1.25);
        var x = lerp(q.x, bp.x, e), y = lerp(q.y, bp.y, e) - Math.sin(e * Math.PI) * 50, sc = lerp(sc0, 1, e);
        g.save(); g.translate(x, y); g.scale(sc, sc); drawPrepItem(g, it, 0, 0, Lx); g.restore();
      } else if (it.st === "washing" || it.st === "back") {
        var sb = sinkBasin(), fit = Math.min(1, (sb.w * 0.85) / Lx), u2, wx, wy, wsc;
        if (it.st === "washing") {
          u2 = easeInOut(clamp(it.t / 0.22, 0, 1));
          var lift = it.t > 0.7 ? easeOut((it.t - 0.7) / 0.3) * 34 : 0, jig = it.t > 0.22 && it.t < 0.7 ? Math.sin(ST.t * 18) * 3 : 0;
          wx = lerp(bp.x, sb.x, u2) + jig; wy = lerp(bp.y, sb.y, u2) - Math.sin(u2 * Math.PI) * 50 - lift; wsc = lerp(1, fit, u2);
        } else { u2 = easeInOut(it.t); wx = lerp(sb.x, bp.x, u2); wy = lerp(sb.y - 34, bp.y, u2) - Math.sin(u2 * Math.PI) * 50; wsc = lerp(fit, 1, u2); }
        g.save(); g.translate(wx, wy); g.scale(wsc, wsc); drawPrepItem(g, it, 0, 0, Lx); g.restore();
      } else if (it.st === "board" || it.st === "cutdone") {
        var wd = ST.drag && ST.drag.kind === "wash" && ST.drag.moved, gro = !!it.def.grate && !needsWashNow(it);
        if (!wd && !gro) guidePrepUnder(g, it, bp);
        if (wd) { g.save(); g.translate(ST.drag.x, ST.drag.y); g.scale(0.8, 0.8); drawPrepItem(g, it, 0, 0, Lx); g.restore(); }
        else if (gro) drawGrate(g, it, t);
        else { drawPrepItem(g, it, bp.x, bp.y, Lx); if (needsPeelNow(it)) drawPeelSkin(g, it, bp); }
        if (it.st === "board" && needsWashNow(it)) guideWash(g, it, bp);
        else if (it.st === "board" && gro) guideGrate(g, it);
        else if (it.st === "board" && needsPeelNow(it)) guidePeel(g, it, bp);
        else if (it.st === "board") {
          var H = itemH(it), pulse = 0.35 + 0.25 * Math.sin(t * 4);
          g.save(); g.setLineDash([6, 6]); g.lineDashOffset = -t * 20; g.strokeStyle = "rgba(255,255,255," + pulse + ")"; g.lineWidth = 2;
          freeSlots(it).forEach(function (k) { var sx = bp.x + slotX(it, k); g.beginPath(); g.moveTo(sx, bp.y - H / 2 - 18); g.lineTo(sx, bp.y + H / 2 + 18); g.stroke(); });
          g.restore();
          guidePrepOver(g, it, bp);
        }
      } else if (it.st === "boil") {
        drawBoil(g, it, t);
      } else if (it.st === "soak") {
        drawSoak(g, it);
      } else if (it.st === "dice" && it.def.soak) {
        /* التوست انتقل إلى طبق التحضير */
      } else if (it.st === "toast") {
        drawToast(g, it, bp);
      } else if (it.st === "dice" && it.def.grate) {
        drawGrate(g, it, t);
      } else if (it.st === "dice" && !it.def.washOnly) {
        drawWholeSliced(g, it, bp.x, bp.y, Lx * (1 - it.t * 0.3), 1 - it.t);
      }
      /* حلقة التقدّم */
      var wsh = itemNeedsWash(it.def) && (it.def.washOnly || !isWashed(it.def.id));
      var rx = b.x + b.w / 2 - 40, ry = b.y - b.h / 2 + 40, pr = wsh ? (isWashed(it.def.id) ? 1 : 0) : (it.st === "soak" ? (it.tr + (it.sk || 0)) / 5 : it.st === "boil" ? it.bp / 5 : it.st === "toast" ? (it.tp || 0) : needsPeelNow(it) ? it.peel : (it.def.grate ? it.gr : it.cuts.length / it.def.cuts));
      g.save();
      g.fillStyle = "rgba(250,246,240,.92)"; ell(g, rx, ry, 26, 26); g.fill();
      g.strokeStyle = "rgba(217,119,54,.18)"; g.lineWidth = 6; ell(g, rx, ry, 20, 20); g.stroke();
      it._pr = lerp(it._pr || 0, pr, 0.2);
      g.strokeStyle = pr >= 1 ? "#4A7C59" : "#D97736"; g.lineCap = "round"; g.beginPath(); g.arc(rx, ry, 20, -Math.PI / 2, -Math.PI / 2 + TAU * it._pr); g.stroke();
      g.restore();
      label(g, wsh ? (isWashed(it.def.id) ? "✓" : "0/1") : (it.st === "soak" ? it.tr + "/4" : it.st === "boil" ? it.bp + "/5" : it.st === "toast" ? Math.round((it.tp || 0) * 100) + "%" : needsPeelNow(it) ? Math.round(it.peel * 100) + "%" : (it.def.grate ? Math.round(it.gr * 100) + "%" : it.cuts.length + "/" + it.def.cuts)), rx, ry, 13, { pill: false });
      if (it.st !== "soak") label(g, (wsh ? "غسيل: " : (it.st === "soak" ? "التوست: " : it.st === "boil" ? "سلق: " : it.st === "toast" ? "تحميص: " : needsPeelNow(it) ? "تقشير: " : (it.def.grate ? "بشر: " : "تقطيع: "))) + it.def.name, rx - 60 - it.def.name.length * 3, ry, 14, { bg: wsh ? "rgba(60,141,196,.92)" : "rgba(44,34,30,.82)", color: "#FAF6F0" });
    }
    /* القطع الطائرة */
    P.fly.forEach(function (f) {
      if (f.t < 0) return;
      var dp = L.dishes[f.dish], e = easeInOut(f.t);
      var x = lerp(f.x0, dp.x, e), y = lerp(f.y0, dp.y, e) - Math.sin(e * Math.PI) * 90;
      drawSpr(g, f.type, x, y, f.s * (1 + Math.sin(e * Math.PI) * 0.3), f.rot + e * 4, ST.r.id === "maadas" ? 0 : null);
    });
    /* السكين */
    if (P.egg && P.egg.active && !P.done) return;
    if (it && it.def.grate && (it.st === "board" || it.st === "cutdone") && !needsWashNow(it)) return;
    if (it && (it.st === "boil" || it.st === "soak")) return;
    var kf = P.knife, ks = L.knife.s;
    if (kf.held) drawKnife(g, kf.x, kf.y, 0.0, ks, 1, kf.chop);
    else {
      var e2 = kf.back;
      var rot = lerp(0, L.knife.rot, e2);
      drawKnife(g, kf.x, kf.y, rot, ks, 0.15 + kf.chop, kf.chop);
      if (it && it.st === "board" && !it.cuts.length && !P.done && !needsWashNow(it) && !needsPeelNow(it) && !it.def.washOnly) {
        var pr2 = 0.5 + 0.5 * Math.sin(t * 4);
        g.save(); g.strokeStyle = "rgba(217,119,54," + (0.4 + pr2 * 0.5) + ")"; g.lineWidth = 3; ell(g, L.knife.x, L.knife.y, 46 + pr2 * 8, 46 + pr2 * 8); g.stroke(); g.restore();
        if (!ST.portrait) label(g, "أمسك السكين من هنا", L.knife.x - 6, L.knife.y + 190, 14, { bg: "#D97736", color: "#fff" });
      }
    }
  }
  /* ===== [SPLIT-COT] تحضير فطائر البيض: دهن القوالب بالفرشاة والزبدة، كسر البيض وسكب الحليب والخفق بالمخفقة، إضافة الخضروات والجبن، والسكب بإمالة الوعاء ===== */
  var EGG_ANIM_DUR = { grease: 1.1, crack: 0.9, milk: 1.3, whisk: 1.8, veg: 1.1, cheese: 1.1, pour: 1.5 };
  function eggGeom(b) {
    var por = b.h > b.w * 0.9;
    var br = Math.min(b.w, b.h) * (por ? 0.2 : 0.2);
    var bx = b.x - b.w * 0.22, by = b.y + b.h * 0.1;
    var tx = b.x + b.w * 0.24, ty = b.y + b.h * 0.06, tw = b.w * 0.4, th = b.h * 0.56;
    var mr = Math.min(tw * 0.24, th * 0.24);
    var mpos = [{ x: tx - tw * 0.24, y: ty - th * 0.2 }, { x: tx + tw * 0.24, y: ty - th * 0.2 }, { x: tx, y: ty + th * 0.22 }];
    var top = b.y - b.h / 2 + Math.max(34, b.h * 0.13), bowlTop = by - br * 0.84;
    var sr = br * 0.5, sy = Math.max(top + sr * 0.9, bowlTop - sr * 0.55);
    return { bx: bx, by: by, br: br, tx: tx, ty: ty, tw: tw, th: th, mr: mr, mpos: mpos, sr: sr, sL: { x: bx - br * 0.72, y: sy }, sR: { x: bx + br * 0.78, y: sy } };
  }
  function eggSmallDish(g, x, y, r) {
    g.fillStyle = "rgba(30,15,5,.18)"; ell(g, x + 3, y + 5, r * 1.02, r * 0.62); g.fill();
    g.fillStyle = radial(g, x, y, r, "#FFFFFF", "#D9CFC0", -r * 0.3, -r * 0.3); ell(g, x, y, r, r * 0.6); g.fill();
    g.strokeStyle = "rgba(120,100,80,.45)"; g.lineWidth = 1.5; ell(g, x, y, r, r * 0.6); g.stroke();
    g.fillStyle = "rgba(0,0,0,.06)"; ell(g, x, y + r * 0.05, r * 0.72, r * 0.4); g.fill();
  }
  function eggButterDish(g, x, y, r, used) {
    eggSmallDish(g, x, y, r);
    var w = r * (1.0 - used * 0.35), h = r * 0.42;
    g.fillStyle = "#F7DC7A"; rrect(g, x - w / 2, y - h * 0.75, w, h, 3); g.fill();
    g.fillStyle = "#FBEBA8"; rrect(g, x - w / 2, y - h * 0.75, w, h * 0.35, 3); g.fill();
    g.strokeStyle = "rgba(170,130,40,.6)"; g.lineWidth = 1; rrect(g, x - w / 2, y - h * 0.75, w, h, 3); g.stroke();
  }
  /* فرشاة دهن (رأس شعيرات + مقبض خشبي) — الطرف (x,y) هو رأس الشعيرات */
  function eggBrush(g, x, y, ang, s, buttery) {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.shadowColor = "rgba(40,20,8,.25)"; g.shadowBlur = 6; g.shadowOffsetY = 4;
    var hg = g.createLinearGradient(0, -4 * s, 0, 4 * s); hg.addColorStop(0, "#E2B27A"); hg.addColorStop(1, "#9C6A35");
    g.fillStyle = hg; rrect(g, 20 * s, -4 * s, 62 * s, 8 * s, 4 * s); g.fill();
    g.shadowColor = "transparent";
    g.fillStyle = "#B9BEC2"; rrect(g, 12 * s, -6 * s, 10 * s, 12 * s, 2 * s); g.fill();
    g.fillStyle = buttery ? "#F3D36A" : "#EADFC8"; g.beginPath(); g.moveTo(13 * s, -6 * s); g.lineTo(-4 * s, -7.5 * s); g.quadraticCurveTo(-8 * s, 0, -4 * s, 7.5 * s); g.lineTo(13 * s, 6 * s); g.closePath(); g.fill();
    g.strokeStyle = "rgba(120,90,40,.45)"; g.lineWidth = 0.8; for (var i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(12 * s, i * 2.4 * s); g.lineTo(-5 * s, i * 2.9 * s); g.stroke(); }
    g.restore();
  }
  function eggWhole(g, x, y, s, rot) {
    g.save(); g.translate(x, y); g.rotate(rot || 0);
    g.fillStyle = "rgba(30,15,5,.18)"; ell(g, 2, s * 0.5, s * 0.42, s * 0.12); g.fill();
    g.fillStyle = radial(g, 0, 0, s * 0.6, "#FFF6EA", "#D9B48A", -s * 0.15, -s * 0.2); ell(g, 0, 0, s * 0.38, s * 0.5); g.fill();
    g.restore();
  }
  function eggPitcher(g, x, y, s, tilt, lv) {
    g.save(); g.translate(x, y); g.scale(-1, 1); ST._pourLv = lv; drawJug(g, s, "rgba(250,248,240,.95)", true, tilt); ST._pourLv = null; g.restore();
  }
  /* وعاء الخليط بأي مكان وإمالة: lv مستوى الخليط، mix 0 صفار وحليب منفصلان → 1 متجانس */
  function eggBowl(g, x, y, r, tilt, lv, E, t) {
    var tk = tilt && tilt.k ? tilt.k : 0;
    if (tk > 0.12) { eggBowlSide(g, x, y, r * 1.28, tilt.ang, tk, lv, E, t); return; }
    g.save(); g.translate(x, y);
    g.fillStyle = "rgba(30,15,5,.18)"; ell(g, 5, 10, r * 1.04, r * 0.86); g.fill();
    g.fillStyle = radial(g, 0, 0, r, "#FFFFFF", "#DDD2C2", -r * 0.25, -r * 0.25); ell(g, 0, 0, r, r * 0.84); g.fill();
    g.strokeStyle = "#4A7C59"; g.lineWidth = 3; ell(g, 0, 0, r, r * 0.84); g.stroke();
    if (lv > 0.01) {
      var mix = E.whisk >= 3 ? 1 : 0, k = Math.sqrt(clamp(lv, 0, 1));
      var rx = r * 0.84 * (0.55 + 0.45 * k), ry = r * 0.7 * (0.55 + 0.45 * k), oy = (1 - k) * r * 0.12;
      g.save(); ell(g, 0, 0, r * 0.86, r * 0.72); g.clip();
      g.fillStyle = mix ? "#F8E7A0" : (E.whisk >= 2 ? "#FBF4E2" : "rgba(250,245,232,.65)");
      ell(g, 0, oy, rx, ry); g.fill();
      if (!mix && E.whisk >= 1) { drawSpr(g, "eggYolk", -r * 0.22, oy - 2, r * 0.32, 0); drawSpr(g, "eggYolk", r * 0.2, oy + 6, r * 0.3, 0.3); }
      if (mix) {
        g.fillStyle = "rgba(255,250,225,.7)"; var rr = seeded(5);
        for (var q = 0; q < 16; q++) { ell(g, (rr() - 0.5) * rx * 1.6, oy + (rr() - 0.5) * ry * 1.5, 1.6 + rr() * 2.6, 1.2 + rr() * 1.8); g.fill(); }
        if (E.vegCheese >= 1) for (var v = 0; v < 7; v++) drawSpr(g, "spinachBit", Math.cos(v * 1.1) * rx * 0.55, oy + Math.sin(v * 1.3) * ry * 0.5, r * 0.2, v);
        if (E.vegCheese >= 2) for (var ch = 0; ch < 8; ch++) drawSpr(g, "cheeseShred", Math.cos(ch * 0.9 + 0.5) * rx * 0.6, oy + Math.sin(ch * 1.2 + 0.4) * ry * 0.55, r * 0.2, ch * 0.7);
      }
      g.restore();
      gloss(g, -r * 0.3, oy - r * 0.3, r * 0.22, r * 0.07, 0.4);
    }
    g.restore();
  }
  /* وعاء يُرى من الجانب وهو مائل فوق القالب */
  function eggBowlSide(g, x, y, r, ang, tk, lv, E, t) {
    g.save(); g.translate(x, y); g.rotate(ang); g.rotate(0.22 * tk);
    g.fillStyle = "rgba(30,15,5,.22)"; ell(g, 4, r * 0.85, r * 0.72, r * 0.22); g.fill();
    g.beginPath(); g.moveTo(-r * 0.92, -r * 0.05);
    g.bezierCurveTo(-r * 1.02, r * 0.55, -r * 0.55, r * 1.08, 0, r * 1.12);
    g.bezierCurveTo(r * 0.55, r * 1.08, r * 1.02, r * 0.55, r * 0.92, -r * 0.05);
    var bg = g.createLinearGradient(-r, 0, r, r * 0.4); bg.addColorStop(0, "#FFFFFF"); bg.addColorStop(0.55, "#F4EEE6"); bg.addColorStop(1, "#D5CBBE");
    g.fillStyle = bg; g.fill(); g.strokeStyle = "#4A7C59"; g.lineWidth = Math.max(2.5, r * 0.045); g.stroke();
    ell(g, 0, -r * 0.02, r * 0.92, r * 0.36); g.fillStyle = "#EFE8DE"; g.fill(); g.stroke();
    g.save(); ell(g, 0, -r * 0.02, r * 0.8, r * 0.28); g.clip();
    g.fillStyle = "#C9BBA8"; ell(g, 0, 4, r * 0.8, r * 0.28); g.fill();
    if (lv > 0.02) {
      var mixCol = E.whisk >= 3 ? "#F8E7A0" : "#FBF4E2";
      g.fillStyle = mixCol; ell(g, r * 0.18 * tk, r * 0.04, r * (0.55 + 0.22 * lv), r * 0.2); g.fill();
      if (E.vegCheese >= 1) { drawSpr(g, "spinachBit", r * 0.15, 0, r * 0.16, 0.4); drawSpr(g, "spinachBit", r * 0.35, r * 0.06, r * 0.14, 1.1); }
      if (E.vegCheese >= 2) { drawSpr(g, "cheeseShred", r * 0.28, -r * 0.04, r * 0.16, 0.7); drawSpr(g, "cheeseShred", r * 0.05, r * 0.08, r * 0.14, 1.4); }
      gloss(g, r * 0.05, -r * 0.08, r * 0.22, r * 0.07, 0.45);
    }
    g.restore();
    g.strokeStyle = "#3E6A4A"; g.lineWidth = Math.max(2, r * 0.04); ell(g, 0, -r * 0.02, r * 0.92, r * 0.36); g.stroke();
    g.restore();
  }
  function eggMould(g, mp, mr, E, m, fillK) {
    var greased = m < E.grease, f = clamp(fillK || 0, 0, 1);
    /* قالب معدني فارغ: حافة مموّجة فضية، داخله داكن لامع — ليس فطيرة مخبوزة */
    var i, a;
    g.fillStyle = "rgba(20,16,12,.22)"; ell(g, mp.x + 2, mp.y + mr * 0.28, mr * 1.02, mr * 0.42); g.fill();
    for (i = 0; i < 16; i++) {
      a = i / 16 * TAU;
      var ox = mp.x + Math.cos(a) * mr * 0.92, oy = mp.y + Math.sin(a) * mr * 0.7;
      g.fillStyle = (i % 2 ? "#9AA3AB" : "#6E767E");
      ell(g, ox, oy, mr * 0.2, mr * 0.17); g.fill();
    }
    g.strokeStyle = "#4E555C"; g.lineWidth = Math.max(1.6, mr * 0.07);
    ell(g, mp.x, mp.y, mr * 0.92, mr * 0.7); g.stroke();
    g.fillStyle = radial(g, mp.x, mp.y, mr, greased ? "#5A5044" : "#3A3E44", "#1A1C20", -mr * 0.2, -mr * 0.25);
    ell(g, mp.x, mp.y + mr * 0.04, mr * 0.78, mr * 0.55); g.fill();
    g.strokeStyle = "rgba(200,210,220,.45)"; g.lineWidth = 1.2; ell(g, mp.x, mp.y, mr * 0.8, mr * 0.58); g.stroke();
    if (greased && f < 0.05) {
      g.fillStyle = "rgba(245,210,110,.22)"; ell(g, mp.x, mp.y + mr * 0.06, mr * 0.7, mr * 0.48); g.fill();
      gloss(g, mp.x - mr * 0.22, mp.y - mr * 0.12, mr * 0.4, mr * 0.16, 0.65);
      gloss(g, mp.x + mr * 0.28, mp.y + mr * 0.2, mr * 0.22, mr * 0.09, 0.4);
    }
    if (f > 0.02) {
      var rx = mr * (0.28 + 0.48 * f), ry = mr * (0.18 + 0.34 * f);
      g.fillStyle = radial(g, mp.x, mp.y, rx, "#FFF4C4", "#F0D56A", -rx * 0.25, -ry * 0.2);
      ell(g, mp.x, mp.y + (1 - f) * mr * 0.12, rx, ry); g.fill();
      if (f > 0.55) { drawSpr(g, "spinachBit", mp.x - mr * 0.2, mp.y, mr * 0.32, 0.4 + m); drawSpr(g, "cheeseShred", mp.x + mr * 0.2, mp.y + 2, mr * 0.32, 1.1 + m); }
      gloss(g, mp.x - rx * 0.3, mp.y - ry * 0.3, rx * 0.35, ry * 0.14, 0.55);
    }
  }
  function drawEggTartPrep(g, b, E, t) {
    var G = eggGeom(b), A = E.anim, k = 0, m;
    if (A) { k = clamp((t - A.t0) / EGG_ANIM_DUR[A.k], 0, 1); if (k >= 1) { eggAnimEnd(E, A); E.anim = A = null; k = 0; } }
    /* الأدوات والمكوّنات حسب الخطوة */
    var sz = G.sr;
    if (E.step === 0) {
      eggButterDish(g, G.sL.x, G.sL.y, sz, E.grease / 3);
      label(g, "زبدة للدهن", G.sL.x, G.sL.y - sz * 0.75 - 6, 11, { bg: "rgba(44,34,30,.82)", color: "#fff" });
    }
    if (E.step === 1) {
      if (E.whisk < 1 && !(A && A.k === "crack")) { eggWhole(g, G.sL.x - sz * 0.3, G.sL.y, sz * 0.9, -0.3); eggWhole(g, G.sL.x + sz * 0.35, G.sL.y + 2, sz * 0.9, 0.25); }
      if (E.whisk < 2 && !(A && A.k === "milk")) eggPitcher(g, G.sR.x, G.sR.y - sz * 0.3, sz * 1.9, 0, 1);
      if (E.whisk < 1) label(g, "بيض", G.sL.x, G.sL.y - sz * 0.75 - 6, 11, { bg: "rgba(44,34,30,.82)", color: "#fff" });
      if (E.whisk < 2) label(g, "حليب وملح", G.sR.x + sz * 0.2, G.sR.y - sz * 1.25 - 6, 11, { bg: "rgba(44,34,30,.82)", color: "#fff" });
    }
    if (E.step === 2 && !A) {
      var nd = eggPrepDish(E.vegCheese === 0 ? "spinach" : "cheese");
      if (nd) { gRing(g, nd.x, nd.y, nd.r * 1.12, nd.r * 1.12, GCOL.amber, GCOL.amberGlow); label(g, E.vegCheese === 0 ? "أضف الخضروات المفرومة" : "أضف الجبن المبشور", nd.x, nd.y - nd.r - 14, 12, { bg: "#D97736", color: "#fff" }); }
    }
    /* صينية القوالب */
    g.fillStyle = "rgba(30,15,5,.22)"; rrect(g, G.tx - G.tw / 2 + 5, G.ty - G.th / 2 + 8, G.tw, G.th, 14); g.fill();
    var tg = g.createLinearGradient(0, G.ty - G.th / 2, 0, G.ty + G.th / 2); tg.addColorStop(0, "#7A848A"); tg.addColorStop(1, "#454C52");
    g.fillStyle = tg; rrect(g, G.tx - G.tw / 2, G.ty - G.th / 2, G.tw, G.th, 14); g.fill();
    for (m = 0; m < 3; m++) {
      var fk = m < E.poured ? 1 : (A && A.k === "pour" && A.m === m ? clamp((k - 0.35) / 0.55, 0, 1) : 0);
      eggMould(g, G.mpos[m], G.mr, E, m, fk);
      if (A && A.k === "grease" && A.m === m) gloss(g, G.mpos[m].x, G.mpos[m].y, G.mr * 0.7 * k, G.mr * 0.45 * k, 0.35);
      if (!A && ((E.step === 0 && m === E.grease) || (E.step === 3 && m === E.poured))) gRing(g, G.mpos[m].x, G.mpos[m].y, G.mr * 1.12, G.mr * 0.9, GCOL.amber, GCOL.amberGlow);
    }
    label(g, E.step === 0 ? "قوالب صغيرة (" + E.grease + "/3 مدهونة)" : (E.step === 3 ? "سكب الخليط (" + E.poured + "/3)" : "قوالب صغيرة مدهونة"), G.tx, G.ty + G.th / 2 + 14, 12, { bg: (E.step === 0 || E.step === 3) ? "#D97736" : "rgba(74,124,89,.9)", color: "#fff" });
    /* الوعاء (يُرفع ويُمال عند السكب) */
    var bowlLv = E.whisk >= 2 ? 1 : (E.whisk >= 1 ? 0.45 : 0);
    if (A && A.k === "milk") bowlLv = 0.45 + 0.55 * clamp((k - 0.3) / 0.6, 0, 1);
    if (A && A.k === "crack") bowlLv = k > 0.6 ? 0.45 * (k - 0.6) / 0.4 : 0;
    if (E.step === 3 || E.step === 4) bowlLv = 1 - (E.poured + (A && A.k === "pour" ? clamp((k - 0.35) / 0.55, 0, 1) : 0)) / 3 * 0.92;
    if (A && A.k === "pour") {
      var mp = G.mpos[A.m], up = easeInOut(Math.min(1, k / 0.3)) * (k > 0.9 ? 1 - (k - 0.9) / 0.1 : 1);
      var brp = G.br * 1.28, ang = Math.atan2(mp.y - G.by, mp.x - G.bx);
      var gap = brp * 1.2 + G.mr * 0.95;
      var px = lerp(G.bx, mp.x - Math.cos(ang) * gap, up), py = lerp(G.by, mp.y - Math.sin(ang) * gap - G.mr * 0.15, up);
      var tk = clamp((k - 0.15) / 0.2, 0, 1) * (k > 0.88 ? clamp(1 - (k - 0.88) / 0.08, 0, 1) : 1);
      var lipx = px + Math.cos(ang) * brp * 0.92, lipy = py + Math.sin(ang) * brp * 0.22;
      eggBowl(g, px, py, G.br, { ang: ang, k: tk }, bowlLv, E, t);
      if (k > 0.28 && k < 0.9) {
        var sw = Math.max(5, G.mr * 0.28) * Math.min(1, (k - 0.28) * 10, (0.9 - k) * 10);
        g.strokeStyle = "rgba(248,220,110,.98)"; g.lineCap = "round"; g.lineWidth = sw;
        g.beginPath(); g.moveTo(lipx, lipy); g.quadraticCurveTo(lipx + (mp.x - lipx) * 0.2, lipy + (mp.y - lipy) * 0.45, mp.x, mp.y - G.mr * 0.15); g.stroke();
        g.strokeStyle = "rgba(255,250,220,.7)"; g.lineWidth = sw * 0.32; g.stroke();
        g.fillStyle = "rgba(255,236,150,.85)"; ell(g, mp.x, mp.y, G.mr * 0.28 + Math.sin(t * 25) * 2, G.mr * 0.12); g.fill();
      }
    } else {
      eggBowl(g, G.bx, G.by, G.br, 0, bowlLv, E, t);
    }
    if (!(A && A.k === "pour")) {
      var bl = E.step === 0 ? "وعاء الخلط" : E.step === 1 ? "خفق البيض والحليب والملح" : (E.step === 2 ? "أضف الخضروات والجبن" : "خليط فطائر البيض");
      label(g, bl, G.bx, G.by + G.br * 0.95 + 10, 12, { bg: E.step === 1 || E.step === 2 ? "#D97736" : "rgba(44,34,30,.82)", color: "#fff" });
    }
    /* الأدوات المتحركة */
    if (E.step === 0 || (A && A.k === "grease")) {
      if (A && A.k === "grease") {
        var gm = G.mpos[A.m], go = easeInOut(Math.min(1, k / 0.3)), sc = k > 0.3 && k < 0.85 ? (k - 0.3) / 0.55 : 0;
        var hx = lerp(G.sL.x, gm.x + Math.cos(sc * TAU * 2.5) * G.mr * 0.5, go), hy = lerp(G.sL.y - sz * 0.2, gm.y + Math.sin(sc * TAU * 2.5) * G.mr * 0.35, go);
        if (k > 0.85) { hx = lerp(gm.x, G.sL.x, (k - 0.85) / 0.15); hy = lerp(gm.y, G.sL.y - sz * 0.2, (k - 0.85) / 0.15); }
        eggBrush(g, hx, hy, -0.5, Math.max(0.8, G.mr / 26), true);
      } else eggBrush(g, G.sL.x + sz * 0.1, G.sL.y - sz * 0.25, -0.35, Math.max(0.8, G.mr / 26), E.grease > 0);
    }
    if (A && A.k === "crack") {
      var ex = lerp(G.sL.x, G.bx, easeInOut(k / 0.45)), ey = lerp(G.sL.y, G.by - G.br * 0.6, easeInOut(k / 0.45));
      if (k < 0.55) { eggWhole(g, ex, ey, sz * 0.95, 0.4); }
      else { var sp = (k - 0.55) * 30; g.fillStyle = "#F3E3C8"; g.beginPath(); g.ellipse(ex - 8 - sp, ey, sz * 0.36, sz * 0.24, -0.6, Math.PI, TAU); g.fill(); g.beginPath(); g.ellipse(ex + 8 + sp, ey, sz * 0.36, sz * 0.24, 0.6, Math.PI, TAU); g.fill();
        if (k < 0.85) drawSpr(g, "eggYolk", G.bx, lerp(ey, G.by, (k - 0.55) / 0.3), G.br * 0.3, 0); }
    }
    if (A && A.k === "milk") {
      var mu = easeInOut(Math.min(1, k / 0.3)) * (k > 0.88 ? 1 - (k - 0.88) / 0.12 : 1), jx = lerp(G.sR.x, G.bx + G.br * 0.75, mu), jy = lerp(G.sR.y - sz * 0.2, G.by - G.br * 1.15, mu), jt = mu * 1.2;
      var plv = 1 - clamp((k - 0.3) / 0.58, 0, 1) * 0.9;
      if (k > 0.3 && k < 0.88) { g.strokeStyle = "rgba(252,250,242,.95)"; g.lineCap = "round"; g.lineWidth = Math.max(3, G.br * 0.07); g.beginPath(); g.moveTo(jx - sz * 0.75, jy - sz * 0.5); g.quadraticCurveTo(jx - sz * 1.0, jy, G.bx + G.br * 0.2, G.by - G.br * 0.05); g.stroke(); }
      eggPitcher(g, jx, jy, sz * 1.9, jt, plv);
    }
    if ((E.step === 1 && E.whisk >= 2) || (A && A.k === "whisk") || E.step === 2) {
      var wa = A && A.k === "whisk" ? (t - A.t0) * 9 : 0, wr = A && A.k === "whisk" ? G.br * 0.32 : 0;
      drawWhisk(g, G.bx + Math.cos(wa) * wr + G.br * 0.05, G.by + Math.sin(wa) * wr * 0.6, -0.85 + Math.sin(wa) * 0.12, Math.max(0.5, G.br / 85));
      if (!ST.portrait && E.step === 1) label(g, "مضرب الخفق", G.bx + G.br * 0.9, G.by - G.br * 0.95, 11, { bg: "rgba(44,34,30,.85)", color: "#fff" });
    }
    if (A && (A.k === "veg" || A.k === "cheese")) {
      var src = eggPrepDish(A.k === "veg" ? "spinach" : "cheese") || (A.k === "veg" ? G.sL : G.sR), du = easeInOut(Math.min(1, k / 0.35)), dx = lerp(src.x, G.bx + (A.k === "veg" ? -1 : 1) * G.br * 0.35, du), dy = lerp(src.y, G.by - G.br * 0.95, du), dt2 = du * (A.k === "veg" ? -1 : 1) * 1.0;
      var dr = src.r ? lerp(src.r, G.br * 0.62, du) : sz;
      g.save(); g.translate(dx, dy); g.rotate(dt2 * 0.6); eggSmallDish(g, 0, 0, dr); if (k < 0.5) for (var f0 = 0; f0 < 6; f0++) drawSpr(g, A.k === "veg" ? "spinachBit" : "cheeseShred", Math.cos(f0 * 1.9) * dr * 0.45, Math.sin(f0 * 1.9) * dr * 0.22, dr * 0.5, f0); g.restore();
      for (var f = 0; f < 9; f++) { var fk2 = clamp((k - 0.4 - f * 0.035) / 0.3, 0, 1); if (fk2 > 0 && fk2 < 1) drawSpr(g, A.k === "veg" ? "spinachBit" : "cheeseShred", lerp(dx, G.bx, 0.5) + (f - 4) * dr * 0.12, lerp(dy, G.by, fk2), dr * 0.45, f); }
    }
    var stepTitle = E.step === 0 ? "1. دهن القوالب بالفرشاة والزبدة (" + E.grease + "/3)" : E.step === 1 ? "2. خفق البيض مع الحليب والملح (" + E.whisk + "/3)" : E.step === 2 ? "3. أضف الخضروات والجبن المبشور (" + E.vegCheese + "/2)" : "4. اسكب الخليط في القوالب (" + E.poured + "/3)";
    gBadge(g, stepTitle, b.x, b.y - b.h / 2 + 18, GCOL.amber);
    if (!A && (E.step === 1 || E.step === 2)) gRing(g, G.bx, G.by, G.br * 1.08, G.br * 0.92, GCOL.amber, GCOL.amberGlow);
    ST.guide = { kind: "eggprep" };
  }
  function eggPrepDish(id) {
    var L = ST.L, r = ST.r; if (!L.dishes) return null;
    for (var i = 0; i < r.prep.length; i++) if (r.prep[i].id === id && L.dishes[i]) return { x: L.dishes[i].x, y: L.dishes[i].y, r: L.dishes[i].r, i: i };
    return null;
  }
  function eggEmptyDish(id) { var d = eggPrepDish(id); if (d && ST.P.dishes[d.i]) ST.P.dishes[d.i].pieces.length = 0; }
  function eggAnimEnd(E, A) {
    if (A.k === "grease") { E.grease = Math.min(3, E.grease + 1); if (E.grease >= 3) { E.step = 1; SFX.chime(); setTip("أحسنت! دُهنت القوالب بالفرشاة والزبدة حتى لا يلتصق الخليط. الآن: اضغط على الوعاء لكسر البيض فيه.", false); } }
    else if (A.k === "crack") { E.whisk = 1; setTip("كُسر البيض في الوعاء. الآن: اضغط لسكب الحليب مع رشة ملح.", false); }
    else if (A.k === "milk") { E.whisk = 2; setTip("أُضيف الحليب والملح. الآن: اضغط لخفق الخليط بالمخفقة حتى يتجانس.", false); }
    else if (A.k === "whisk") { E.whisk = 3; E.step = 2; SFX.chime(); setTip("تم خفق البيض مع الحليب والملح حتى صار الخليط متجانساً! الآن: أضف الخضروات المفرومة ثم الجبن المبشور.", false); }
    else if (A.k === "veg") { E.vegCheese = 1; eggEmptyDish("spinach"); setTip("أُضيفت الخضروات المفرومة. الآن: اضغط لإضافة الجبن المبشور.", false); }
    else if (A.k === "cheese") { E.vegCheese = 2; eggEmptyDish("cheese"); E.step = 3; SFX.chime(); setTip("أُضيف الجبن! الآن: اضغط على القوالب لسكب الخليط فيها بإمالة الوعاء.", false); }
    else if (A.k === "pour") { E.poured = Math.min(3, E.poured + 1); if (E.poured >= 3) { E.step = 4; finishPrep(); } }
  }
  function handleEggTartPrepTap(p) {
    var P = ST.P, E = P.egg, b = ST.L.board;
    if (!E || !E.active || P.done) return false;
    if (Math.abs(p.x - b.x) > b.w / 2 + 24 || Math.abs(p.y - b.y) > b.h / 2 + 24) return false;
    if (E.anim) return true;
    var k = E.step === 0 ? "grease" : E.step === 1 ? ["crack", "milk", "whisk"][E.whisk] : E.step === 2 ? ["veg", "cheese"][E.vegCheese] : E.step === 3 ? "pour" : null;
    if (!k) return false;
    E.anim = { k: k, t0: ST.t, m: k === "grease" ? E.grease : E.poured };
    if (k === "grease" || k === "whisk") SFX.swish(); else if (k === "milk" || k === "pour") SFX.pour(k === "pour" ? 0.9 : 1.0); else SFX.sprinkle ? SFX.sprinkle() : SFX.blip();
    return true;
  }
  /* ===== [/SPLIT-COT eggprep] ===== */
  function prepDown(p) {
    var P = ST.P, L = ST.L, kf = P.knife;
    if (P.egg && P.egg.active && !P.done) return handleEggTartPrepTap(p);
    var w0 = curItem();
    if (w0 && w0.st === "board" && needsWashNow(w0)) {
      var bw = boardPos();
      if (Math.abs(p.x - bw.x) < itemLen(w0) / 2 + 20 && Math.abs(p.y - bw.y) < itemH(w0) / 2 + 40) { ST.drag = { kind: "wash", sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false }; SFX.blip(); return true; }
      if (overSink(p)) { startWash(w0); return true; }
      setTip("يجب غسل " + w0.def.name + " أولاً في " + washLabel(ST.r) + " قبل التقطيع، كما في الكتاب.", true);
      return true;
    }
    if (w0 && w0.st === "board" && (needsPeelNow(w0) || w0.def.grate)) {
      var bw2 = boardPos(), b2 = L.board;
      if (Math.abs(p.x - b2.x) < b2.w / 2 && Math.abs(p.y - b2.y) < b2.h / 2) { ST.drag = { kind: needsPeelNow(w0) ? "peel" : "grate", sx: p.x, sy: p.y, px: p.x, py: p.y, moved: false }; SFX.blip(); return true; }
    }
    if (w0 && w0.st === "soak") { soakTap(w0); return true; }
    if (w0 && w0.st === "boil") {
      var bg0 = boilGeom();
      if (w0.bp === 3) { ST.drag = { kind: "boil", sx: p.x, sy: p.y, moved: false, a0: Math.atan2(p.y - bg0.oy, p.x - bg0.ox) }; return true; }
      boilTap(w0); return true;
    }
    if (w0 && w0.st === "toast") { ST.drag = { kind: "toast", sx: p.x, sy: p.y, moved: false }; w0.tp = Math.min(1, (w0.tp || 0) + 0.08); SFX.blip(); return true; }
    var it = curItem(), onItem = false;
    if (it && it.st === "board") { var bp = boardPos(); onItem = Math.abs(p.x - bp.x) < itemLen(it) / 2 + 20 && Math.abs(p.y - bp.y) < itemH(it) / 2 + 40; }
    var dx = p.x - kf.x, dy = p.y - kf.y, ca = Math.cos(-L.knife.rot), sa = Math.sin(-L.knife.rot);
    var lx = dx * ca - dy * sa, ly = dx * sa + dy * ca, bl = 200 * L.knife.s, hl = 110 * L.knife.s;
    var onKnife = Math.abs(lx) < 40 * L.knife.s && ly > -bl / 2 - 20 && ly < bl / 2 + hl + 20;
    var b = L.board, onBoard = Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.y - b.y) < b.h / 2;
    if (onKnife || onItem || onBoard) {
      ST.drag = { kind: "knife", sx: p.x, sy: p.y, px: p.x, py: p.y, moved: false, onItem: onItem };
      kf.held = true; kf.back = 0; kf.x = p.x; kf.y = p.y; SFX.blip();
      return true;
    }
    return false;
  }
  function prepMove(p) {
    var d = ST.drag, P = ST.P, kf = P.knife;
    if (d && d.kind === "wash") { d.x = p.x; d.y = p.y; if (Math.abs(p.x - d.sx) + Math.abs(p.y - d.sy) > 10) d.moved = true; return; }
    if (d && d.kind === "boil") {
      var itb = curItem(); if (!itb || itb.st !== "boil") return;
      var bg1 = boilGeom(), a1 = Math.atan2(p.y - bg1.oy, p.x - bg1.ox), da = a1 - d.a0; da = Math.atan2(Math.sin(da), Math.cos(da)); d.a0 = a1;
      if (Math.abs(p.x - d.sx) + Math.abs(p.y - d.sy) > 10) d.moved = true;
      if (Math.hypot(p.x - bg1.ox, p.y - bg1.oy) < bg1.orx * 1.5) itb.bs = Math.min(2, (itb.bs || 0) + Math.abs(da) / TAU);
      return;
    }
    if (d && d.kind === "grate") {
      var itg = curItem(); if (!itg || itg.st !== "board") return;
      var G = grGeom(), dy = p.y - d.py; d.py = p.y;
      if (Math.abs(p.x - d.sx) + Math.abs(p.y - d.sy) > 10) d.moved = true;
      var old = itg.goff || 0, nw = clamp(old + dy, 0, G.st); itg.goff = nw;
      if (nw - old > 0) grateAdd(itg, (nw - old) / G.st / Math.max(2, itg.def.cuts || 4));
      return;
    }
    if (d && d.kind === "peel") {
      var itp = curItem(); if (!itp || itp.st !== "board") return;
      var dd = Math.abs(p.x - d.px) + Math.abs(p.y - d.py); d.px = p.x; d.py = p.y;
      if (Math.abs(p.x - d.sx) + Math.abs(p.y - d.sy) > 10) d.moved = true;
      if (dd > 0) peelAdd(itp, dd / 260);
      return;
    }
    if (!d || d.kind !== "knife") return;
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
    var d = ST.drag, P = ST.P;
    if (d && d.kind === "wash") { var wi = curItem(); if (wi && wi.st === "board" && (!d.moved || overSink(p))) startWash(wi); else if (wi) setTip("يُسحب " + wi.def.name + " إلى الحوض في " + washLabel(ST.r) + ".", false); return; }
    if (d && d.kind === "boil") { var itbu = curItem(); if (itbu && itbu.st === "boil" && !d.moved) boilTap(itbu); return; }
    if (d && d.kind === "toast") { var itt = curItem(); if (itt && itt.st === "toast" && !d.moved) itt.tp = Math.min(1, (itt.tp || 0) + 0.3); return; }
    if (d && (d.kind === "grate" || d.kind === "peel")) {
      var itu = curItem();
      if (!d.moved && itu && itu.st === "board") {
        if (d.kind === "grate") { itu.gpulse = 1; grateAdd(itu, 1 / Math.max(2, itu.def.cuts || 4)); }
        else peelAdd(itu, 0.5);
      }
      return;
    }
    if (!d || d.kind !== "knife") return;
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
  function cellSize() { return ST.portrait ? 44 : 64; }
  function addItem(idx, px, py) {
    var C = ST.R.cook, a = ST.r.add[idx], cell = ST.L.cells[idx], p = ST.L.pot;
    if (C.used[a.id]) return;
    if (isOven() && a.id === "filledTarts" && !ovenCanLoad()) { setTip(OV().ph < 2 ? (OV().ph === 0 ? "سخّن الفرن أولاً إلى " + OVEN_C[ST.r.heat] + "°م، ثم افتح الباب وأدخل الصينية." : "افتح باب الفرن أولاً لإدخال الصينية.") : "الصينية داخل الفرن بالفعل.", false); C.tipLock = 2.5; SFX.blip(); return; } /* [SPLIT-COT] */
    if (isSandwich()) { swAdd(idx); return; }
    if (a.washAdd && !isWashed(a.id)) { setTip("لم يُغسل " + a.name + " بعد، والكتاب يطلب غسله أولاً. العودة إلى الخطوة 1 «" + stepName(1) + "» لغسله في " + washLabel(ST.r) + ".", true); C.tipLock = 3; SFX.blip(); return; }
    if (ST.r.id === "chocolateSauce" && a.id === "butter") {
      if (!butterPhase() || C.heat > 0) { setTip(C.done < 0.9 ? "انتظر حتى يغلي الخليط 5 دقائق مع التقليب، ثم ارفعه عن النار وأضف الزبدة." : "ارفع الإناء عن النار أولاً (أدر مفتاح النار إلى «إيقاف») ثم أضف الزبدة، كما في الكتاب.", true); C.tipLock = 3; return; }
    }
    C.used[a.id] = true;
    if (a.kind !== "breast") C.layers.push({ id: a.id, c: a.c || a.liq || [200, 200, 200], kind: a.kind, piece: a.piece, w: a.w || 0.2, g: 0 });
    if (ST.r.id === "chocolateSauce" && a.id === "butter") C.done = Math.max(C.done, 0.999);
    var ps = ST.L.pieceScale;
    if (a.kind === "liquid") {
      C.pours.push({ a: a, t: 0, dur: a.dollop ? 0.9 : 1.5, fx: px != null ? px : cell.x, fy: py != null ? py : cell.y, x: isBlender() ? jarTop().x : p.cx + p.rx * 0.62, y: isBlender() ? jarTop().y : p.cy - p.ry * 0.78, s: ST.portrait ? 54 : 74, done: false });
      C.contents.push({ c: a.c, w: a.w, op: a.op });
      if (a.dollop) SFX.blip(); else SFX.pour(1.5);
    } else if (a.kind === "spice") {
      C.pours.push({ a: a, t: 0, dur: 1.1, fx: px != null ? px : cell.x, fy: py != null ? py : cell.y, x: isBlender() ? jarTop().x : p.cx + p.rx * 0.2, y: isBlender() ? jarTop().y : p.cy - p.ry * 0.95, s: ST.portrait ? 44 : 58, spice: true });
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
        var bsz = Math.max(a.size || 24, 24), uni = isUni(a.piece) && !a.sink && !a.melt, sl = null;
        if (uni && isSalad()) sl = saladSlot(C);
        C.fl.push({ type: a.piece, base: bsz, uni: uni, s: uni ? pieceSize(a.piece) : bsz * ps, a: sl ? sl.a0 : Math.atan2(jy, jx), r: sl ? sl.r0 : Math.min(0.82, rr), ang0: sl ? sl.a0 : 0, r0: sl ? sl.r0 : 0, ta: sl ? sl.ta : 0, tr: sl ? sl.tr : null, mix: 0, sw: 0, z: 60 + rnd(0, 40) + (n > 10 ? rnd(0, 60) : i * 6), vz: 0, rot: rnd(0, TAU), vrot: rnd(-2, 2), ph: rnd(0, TAU), sink: !!a.sink, from: px != null ? 1 : 0, fx: cell.x + rnd(-8, 8), fy: cell.y + rnd(-8, 8), landed: false, cook: 0, melt: a.melt ? 0 : null, caramel: !!a.caramel, rh: 0.18 + Math.sqrt(Math.random()) * 0.64, wv: rnd(-0.22, 0.22), splash: n <= 10 || i % 7 === 0, group: idx, first: i === 0, id: a.id });
      }
      C.contents.push({ c: a.c, w: a.w, op: a.op });
    }
    cookTip(true);
  }
  /* مواقع القطع في وعاء السلطة: تتوزّع على كامل الوعاء، وبالخلط تتبدّل أماكنها فتختلط المكوّنات */
  function saladSlot(C) {
    var N = 0; ST.r.add.forEach(function (a) { if (a.kind === "solid" && a.piece && !a.sink && !a.melt && isUni(a.piece)) N += a.n; });
    N = Math.max(N, 6);
    if (!C.perm || C.perm.length !== N) { var rr = seeded(77), q = [], i, j, t; for (i = 0; i < N; i++) q.push(i); for (i = N - 1; i > 0; i--) { j = Math.floor(rr() * (i + 1)); t = q[i]; q[i] = q[j]; q[j] = t; } C.perm = q; C.pcount = 0; }
    var j0 = (C.pcount++) % N, k = C.perm[j0], GA = 2.39996;
    return { a0: j0 * GA, r0: 0.8 * Math.sqrt((j0 + 0.5) / N), ta: k * GA + 0.9, tr: 0.8 * Math.sqrt((k + 0.5) / N) };
  }
  function splashAt(x, y, big, col) {
    var C = ST.R.cook;
    ST.rings.push({ x: x, y: y, r: big ? 6 : 3, max: big ? 46 : 24, life: 0, dur: 0.6 });
    var lc = shade(col || C.col, 0.35);
    for (var i = 0; i < (big ? 9 : 4); i++) ST.parts.push({ x: x, y: y, vx: rnd(-110, 110), vy: rnd(-220, -90), g: 700, life: 0, max: rnd(0.35, 0.6), s: rnd(2, 4), c: rgba(lc, 0.9) });
  }
  function setHeat(i) {
    var C = ST.R.cook, r = ST.r; if (C.heat === i) return;
    C.heat = i; SFX.blip(); auInit();
    var tg = heatTarget();
    if (r.cold) { setTip(i === 0 ? "النار مطفأة، وهذا المطلوب لهذه الوصفة. حرّك للخلط حتى يتجانس الخليط." : "هذه الوصفة تُعدّ بدون حرارة كما في الكتاب — أطفئ النار.", i !== 0); C.tipLock = 2.5; return; }
    if (i === 0) setTip("النار مطفأة. اضبط المفتاح على «" + HN(tg) + "» كما في الكتاب.", false);
    else if (i === tg) setTip("ممتاز! النار «" + HN(i) + "» مناسبة لهذه الوصفة كما في الكتاب.", false);
    else if (i > tg) { setTip("انتبه! النار «" + HN(i) + "» أعلى من المطلوب، والمطلوب «" + HN(tg) + "».", true); C.warnT = 3; }
    else setTip("النار «" + HN(i) + "» أقل من المطلوب، فيبطؤ النضج. المطلوب «" + HN(tg) + "».", false);
    if (i !== 0) C.tipLock = 2.5;
  }
  function cookTip(force) {
    var C = ST.R.cook, r = ST.r, left = r.add.filter(function (a) { return !C.used[a.id]; }).length;
    if (C.finished) return;
    if (!force && (C.tipLock || 0) > 0) return;
    var vessel = vesselLabel(), msg;
    var anyUsed = left < r.add.length;
    if (isSandwich()) { setTip(swTipText(), false); return; }
    if (!anyUsed) msg = "اسحب المكوّنات من الصينية إلى " + vessel + " — أو اضغط على أي مكوّن ليُضاف تلقائياً.";
    else if (isBlender() && !C.blended) msg = left ? ("أضف بقية المكوّنات إلى الخلاط: " + left + " متبقية، ثم اضغط على غطاء الخلاط للخلط.") : "اضغط على غطاء الخلاط (أو على الخلاط) حتى يتجانس الخليط.";
    else if (r.blend && !C.blended && !left) msg = "انقل الخليط إلى الخلاط واضغط عليه ليُخفق كما في الكتاب، ثم أكمل الطهي.";
    else if (r.cold) msg = left ? ("يُعدّ في " + vessel + " بدون حرارة كما في الكتاب. أضف بقية المكوّنات: " + left + " متبقية.") : (isBoard() ? "رتّب المكوّنات على اللوح واضغط لإغلاق الشطيرة." : "حرّك في الوعاء حتى يتجانس الخليط. هذه الوصفة تُعدّ بدون نار.");
    else if (isOven() && OV().ph < 4) msg = OV().ph === 0 ? (C.heat === 0 ? "سخّن الفرن أولاً: اضبط المفتاح على «" + HN(r.heat) + "» وانتظر حتى يصل." : "تسخين مسبق: " + ovenTempC() + "°م من " + OVEN_C[r.heat] + "°م. انتظر حتى يجهز الفرن.") : OV().ph === 1 ? "الفرن جاهز. افتح الباب من المقبض." : OV().ph === 2 ? "أدخل صينية القوالب إلى الرف داخل الفرن." : "أغلق باب الفرن ليبدأ الخبز.";
    else if (isCrepe() && !left && (C.spread || 0) < 0.85) msg = "استخدم أداة فرد الكريب (الماسحة) بحركة دائرية على وجه المقلاة لفرد الخليط طبقة رقيقة (" + Math.round((C.spread || 0) * 100) + "%).";
    else if (isBain() && C.heat === 0) msg = "أشعل النار الهادئة تحت الحمام المائي. الإناء المستدير يجلس فوق ماء ساخن مع التقليب المستمر.";
    else if (C.heat === 0) msg = "أشعل النار: اضغط على «" + HN(r.heat) + "» بجانب مفتاح الموقد. (" + left + " مكوّنات متبقية)";
    else if (r.ovenFinish && !C.inOven && C.fl.some(function (f) { return f.type === "breast"; })) msg = "حمّر الصدور من الجهتين في المقلاة، ثم انقلها إلى الفرن على 180 درجة لمدة 20–25 دقيقة كما في الكتاب.";
    else if (isSkillet() && C.fl.some(function (f) { return f.type === "breast"; })) msg = "اضغط على صدر الدجاج لقلبه عندما يصبح ذهبياً، حتى يتحمّر من الجهتين." + (left ? " (" + left + " متبقية)" : "");
    else if (left) msg = "أضف بقية المكوّنات إلى " + vessel + ": " + left + " متبقية" + (canStir() ? "، ثم حرّك." : ".");
    else if (C.turns < 1 && canStir()) msg = "حرّك بالملعقة داخل " + vessel + " — " + (r.gentle ? "مع تقليل التقليب للحفاظ على الفيتامينات." : "التحريك المستمر يجعل القوام ناعماً.");
    else msg = (isOven() ? "الخبز جارٍ في الفرن…" : "الطبق ينضج…") + " النضج " + Math.round(C.done * 100) + "%. " + (S_TIPS(r.id) || "");
    setTip(msg, false);
  }
  function S_TIPS(id) { var r = recipeById(id); if (r && r.heatTip) return r.heatTip; var s = window.SITE && window.SITE.recipes, i; if (!s) return ""; for (i = 0; i < s.length; i++) if (s[i].id === id) return s[i].tips && s[i].tips.heat; return ""; }

  function updateCook(dt) {
    var C = ST.R.cook, r = ST.r, L = ST.L, p = L.pot, sk = isSkillet() || isShallow();
    C.tipLock = Math.max(0, (C.tipLock || 0) - dt);
    C.temp += (C.heat / 3 - C.temp) * (1 - Math.exp(-dt * (C.heat / 3 > C.temp ? 0.9 : 0.5)));
    var lvT = C.levelT; if (r.absorb) lvT = C.levelT * (1 - 0.48 * C.done); if (C.xfHide) lvT *= (1 - C.xfHide);
    C.level += (lvT - C.level) * (1 - Math.exp(-dt * 1.6));
    var tgt = mixc(contentColor(C), r.tint, clamp((C.fl.length ? 0.14 : 0) + C.done * 0.5, 0, 0.7));
    if (C.blended && C.layers.length) tgt = r.mixBias ? jarMixColor() : mixc(jarMixColor(), r.tint, clamp(C.done * 0.15, 0, 0.15));
    var e = 1 - Math.exp(-dt * 1.1);
    C.col = mixc(C.col, tgt, e);
    var opT = 0; C.contents.forEach(function (k) { opT += k.op; }); opT = clamp(opT, 0, 0.95);
    if (r.id === "lentil") opT = clamp(opT + C.done * 0.2, 0, 0.96);
    if (C.blended && C.layers.length) opT = 1;
    C.op += (opT - C.op) * e;
    C.omega *= Math.exp(-dt * (isSalad() ? 5.0 : 0.75));
    C.sheen = Math.max(C.sheen, 0);
    var s = surf();
    if (isSandwich()) swUpdate(dt);
    /* سكب السوائل والتوابل */
    for (var i = C.pours.length - 1; i >= 0; i--) {
      var po = C.pours[i]; po.t += dt;
      var pourStart = po.a.dollop ? 1.7 : 0.55, pourEnd = pourStart + po.dur;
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
      if (f.landed && f.melt != null && !isSalad() && f.type !== "breast" && !f.gone) {
        /* الزبدة تذوب في القدر ولا تبقى قطعة صلبة */
        f.melt += dt * Math.max(0.12, 0.6 * C.temp); f.s = f.base * ps * Math.max(0.12, 1 - f.melt * 0.88);
        if (f.melt >= 1) { f.gone = true; C.sheen = 1; C.blots.push({ a: f.a, r: f.r, c: [250, 214, 110], life: 0, max: 5, size: 0.3 }); }
      }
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
        if (f.side[down] > 1.5 && !C.burnt) { C.burnt = true; setTip("احترق جانب من صدر الدجاج! اقلبه في الوقت المناسب واخفض النار قليلاً.", true); C.tipLock = 3; }
      } else if (!isSalad() && vsl() !== "oven" && vsl() !== "board" && Math.abs(C.omega) > 0.12) {
        /* روتين تحريك مشترك: كل القطع (الطافية والراسبة) تدور حول مركز الوعاء باتجاه سحب الملعقة وبسرعة مرتبطة بها مع اهتزاز طفيف */
        f.a += C.omega * (f.sink ? 0.22 : 0.3) * (1.05 - f.r * 0.45) * dt;
        f.rot += C.omega * 0.16 * dt + Math.sin(ST.t * 3 + (f.ph || 0)) * 0.004;
        if (f.r < 0.5) f.r += dt * 0.05 * Math.min(1, Math.abs(C.omega) / 3);
      } else if (isSalad()) {
        /* السلطات لا تسبح ولا تدور من تلقاء نفسها في الوعاء */
        if (f.tr != null) {
          f.mix += (clamp(C.turns / 1.4, 0, 1) - f.mix) * Math.min(1, dt * 3);
          if (Math.abs(C.omega) > 0.25) { f.sw += C.omega * 0.28 * (1 - f.r * 0.35) * dt; f.rot += C.omega * 0.12 * dt; }
          var dA = ((f.ta - f.ang0 + Math.PI) % TAU + TAU) % TAU - Math.PI;
          f.a = f.ang0 + dA * f.mix + f.sw; f.r = f.r0 + (f.tr - f.r0) * f.mix;
        } else if (Math.abs(C.omega) > 0.25) {
          var ssw = 0.28 * (1 - f.r * 0.35);
          f.a += C.omega * ssw * dt;
          f.rot += C.omega * 0.12 * dt;
        }
        if (f.melt != null && C.temp > 0.12) { f.melt += dt * 0.2 * C.temp * 3; f.s = f.base * ps * Math.max(0.12, 1 - f.melt * 0.88); if (f.melt >= 1) { f.gone = true; C.sheen = 1; C.blots.push({ a: f.a, r: f.r, c: [250, 214, 110], life: 0, max: 5, size: 0.3 }); } }
        if (f.caramel) f.cook = clamp(f.cook + dt * C.temp * (C.level < 0.2 ? 0.22 : 0.05), 0, 1);
        else f.cook = clamp((f.cook || 0) + dt * C.temp * 0.04, 0, 1);
      }
    }
    /* الخلط في الخلاط */
    C.layers.forEach(function (l) { l.g = Math.min(1, l.g + dt * 1.3); });
    if (C.finished && isBlender()) C.jarLow = Math.min(0.9, C.jarLow + dt * 0.35);
    if (C.xf) {
      var X = C.xf; X.t += dt;
      if (X.ph === "bring") { if (X.t >= 0.8) { X.ph = "to"; X.t = 0; SFX.pour(1); setTip("يُرفع القدر ويُمال فيُصبّ محتواه في برطمان الخلاط.", false); C.tipLock = 2.5; } }
      else if (X.ph === "to") { C.xfHide = clamp((X.t - 0.6) / 1.6, 0, 1); if (X.t >= 2.8) { X.ph = "blend"; X.t = 0; C.xfHide = 1; setTip("الخلاط يعمل الآن حتى يتجانس القوام…", false); C.tipLock = 2; } }
      else if (X.ph === "blend") { C.blendWork = (C.blendWork || 0) + dt; if (X.t >= 2.2) { X.ph = "back"; X.t = 0; SFX.pour(1); setTip("يُرفع البرطمان ويُمال فيُصبّ الخليط في القدر مرة أخرى.", false); C.tipLock = 2.5; } }
      else if (X.ph === "back") {
        C.xfHide = clamp(1 - (X.t - 1.0) / 1.3, 0, 1);
        if (X.t >= 2.8) {
          X.ph = "ret"; X.t = 0; C.xfHide = 0; C.blending = false; C.blended = true; SFX.chime();
          C.fl.forEach(function (f) { if (f.type !== "breast") { f.sink = true; f.s *= 0.55; } });
          C.op = 1; if (C.layers.length) C.col = jarMixColor().slice();
          setTip(r.blendFirst && needsHeat() ? "اكتمل الخلط. ارفع الخليط على نار هادئة حتى يغلي كما في الكتاب." : "اكتمل الخلط في الخلاط وعاد الخليط إلى القدر.", false); C.tipLock = 2.5;
        }
      }
      else if (X.ph === "ret") { if (X.t >= 0.8) C.xf = null; }
    }
    if (C.blending && !C.xf) {
      C.blendT += dt; C.blendWork = (C.blendWork || 0) + dt; C.omega += 10 * dt;
      if (C.blendT > 1.8) {
        C.blending = false; C.blended = true; SFX.chime();
        C.fl.forEach(function (f) { if (f.type !== "breast") { f.sink = true; f.s *= 0.55; } });
        C.op = 1; if (C.layers.length) C.col = jarMixColor().slice();
        setTip(r.blendFirst && needsHeat() ? "اكتمل الخلط. ارفع الخليط على نار هادئة حتى يغلي كما في الكتاب." : "اكتمل الخلط في الخلاط.", false);
        C.tipLock = 2.5;
      }
    }
    /* النضج */
    var allUsed = r.add.every(function (a) { return C.used[a.id]; });
    var hasBase = r.cold ? (allUsed || C.contents.length > 0) : (sk ? (C.used.oil || C.levelT > 0.08 || C.contents.length > 0) : (C.levelT > 0.18 || C.contents.length > 0));
    var needsSolid = r.add.some(function (a) { return a.kind === "solid" && a.piece && !a.melt; });
    var solids = !needsSolid || C.fl.some(function (f) { return f.landed && !f.gone; });
    var tg = heatTarget();
    if (r.cold) {
      if (allUsed && !C.finished) {
        C.done += (0.55 + 0.9 * Math.min(1, Math.abs(C.omega) / 2) + (C.turns >= 1 ? 0.5 : 0)) / 7 * dt;
        C.cookTime += dt; if (C.heat === 0) C.rightTime += dt;
      }
    } else if (isSkillet()) {
      var br = C.fl.filter(function (f) { return f.type === "breast"; });
      if (br.length) { var sum = 0; br.forEach(function (f) { sum += (Math.min(1, f.side[0] / 0.9) + Math.min(1, f.side[1] / 0.9)) / 2; }); C.done = sum / 2; }
      if (C.temp > 0.08 && br.length) { C.cookTime += dt; if (C.heat === tg || C.heat === tg - 1) C.rightTime += dt; }
      else if (!br.length && C.temp > 0.06 && hasBase && solids && !C.finished) {
        var hf = C.heat === tg ? 1 : (C.heat < tg ? 0.45 : 1.2);
        var tn = clamp(C.temp / Math.max(0.33, tg / 3), 0, 1.15);
        C.done += hf * tn * (1 + 0.8 * Math.min(1, Math.abs(C.omega) / 3)) / 11 * dt;
        if (isCrepe() && (C.spread || 0) < 0.85) C.done = Math.min(C.done, 0.55);
        C.cookTime += dt; if (C.heat === tg) C.rightTime += dt;
      }
    } else if (C.temp > 0.06 && hasBase && solids && !C.finished) {
      var hf = C.heat === tg ? 1 : (C.heat < tg ? 0.45 : 1.2);
      var tn = clamp(C.temp / Math.max(0.33, tg / 3), 0, 1.15);
      C.done += hf * tn * (1 + 0.8 * Math.min(1, Math.abs(C.omega) / 3)) / 11 * dt;
      C.cookTime += dt; if (C.heat === tg) C.rightTime += dt;
    }
    if (!r.cold && C.heat > tg && C.temp > 0.3) { C.overTime += dt; C.warnT -= dt; if (C.warnT <= 0) { C.warnT = 6; setTip("الحرارة «" + HN(C.heat) + "» أعلى من المطلوب — اخفضها إلى «" + HN(tg) + "» حتى لا يلتصق الطعام أو يحترق.", true); C.tipLock = 3; } }
    if (r.cold && C.heat > 0 && C.warnT <= 0) { C.warnT = 8; setTip("هذه الوصفة تُعدّ بدون حرارة كما في الكتاب — أطفئ النار وحرّك للخلط.", true); C.tipLock = 3; }
    /* محطات خاصة */
    if (isBlender() && r.cold && allUsed && !C.finished) {
      C.done += ((C.blending || C.blended ? 1.2 : 0.12) + (C.turns >= 1 ? 0.3 : 0)) / 6 * dt;
      C.cookTime += dt; if (C.heat === 0) C.rightTime += dt;
      if (C.blended) C.done = Math.max(C.done, 0.95);
    } else if (isBlender() && needsHeat() && C.blended && C.temp > 0.06 && !C.finished) {
      var hf2 = C.heat === tg ? 1 : (C.heat < tg ? 0.45 : 1.2);
      C.done += hf2 * clamp(C.temp / 0.4, 0, 1.1) * (1 + 0.5 * Math.min(1, Math.abs(C.omega) / 3)) / 10 * dt;
      C.cookTime += dt; if (C.heat === tg) C.rightTime += dt;
    } else if (isOven() && C.temp > 0.06 && hasBase && !C.finished && ovenBaking()) {
      var hfo = C.heat === tg ? 1 : (C.heat < tg ? 0.4 : 1.15);
      C.done += hfo * clamp(C.temp / Math.max(0.33, tg / 3), 0, 1.15) / 12 * dt;
      C.cookTime += dt; if (C.heat === tg) C.rightTime += dt;
    } else if (isBain() && C.temp > 0.06 && hasBase && !C.finished) {
      var hfb = C.heat === tg ? 1 : (C.heat < tg ? 0.45 : 1.1);
      C.done += hfb * clamp(C.temp / 0.4, 0, 1.1) * (1 + 0.8 * Math.min(1, Math.abs(C.omega) / 3)) / 11 * dt;
      C.cookTime += dt; if (C.heat === tg) C.rightTime += dt;
    }
    if (r.ovenFinish && !C.inOven) C.done = Math.min(C.done, 0.72);
    if (r.ovenFinish && C.inOven && !C.finished) {
      C.done += 0.09 * (C.heat >= 1 ? 1 : 0.2) * dt;
      C.cookTime += dt; if (C.heat >= tg - 1) C.rightTime += dt;
    }
    if (isSandwich()) C.done = swProgress();
    if (r.blend && !C.blended) C.done = Math.min(C.done, 0.72);
    if (r.blendFirst && !C.blended) C.done = Math.min(C.done, 0.45);
    if (!allUsed) C.done = Math.min(C.done, 0.9);
    if (isCrepe()) crepeUpdate(C, dt); if (isOven()) ovenUpdate(dt); /* [SPLIT-COT] */
    C.done = Math.min(1, C.done);
    var canFinish = allUsed && C.done >= 1 && (!r.blend || C.blended) && (!r.blendFirst || C.blended) && (!r.ovenFinish || C.inOven) && (!isCrepe() || crepeReady(C)) && (!isOven() || ovenOut()) && (!(r.vessel === "pot" || r.vessel === "bainmarie" || r.vessel === "salad") || C.turns >= 1);
    if (!C.finished && canFinish) {
      C.finished = true; C.done = 1; SFX.chime(); SFX.served(); burst(p.cx, p.cy - p.ry * 0.4, 30);
      ST.R.result = null;
      setTip(r.cold ? "أحسنت! اكتمل الإعداد. انتقل إلى التقديم والتقييم." : "أحسنت! نضج الطبق تماماً. انتقل إلى التقديم والتقييم.", false); updateChrome();
    }
    C._tipT = (C._tipT || 0) - dt; if (C._tipT <= 0) { C._tipT = 0.8; cookTip(false); }
    /* بخار وفقاعات */
    var lv = C.level, hot = C.temp, wet = lv > 0.05;
    C.stAcc = (r.cold || isOven()) ? 0 : (C.stAcc || 0) + (hot > 0.08 ? 0.3 + hot : 0) * (wet ? 13 : 5) * dt;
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


  function drawPrepCounter(g) {
    var p = ST.L.pot, x = p.cx - p.rx - 50, y = p.cy - p.ry - 40, w = p.rx * 2 + 100, h = p.ry * 2 + p.D + 90;
    g.fillStyle = "rgba(60,30,10,.22)"; rrect(g, x + 8, y + 16, w, h, 24); g.fill();
    var gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, "#E8CFA6"); gr.addColorStop(0.55, "#D2A56C"); gr.addColorStop(1, "#B8864A");
    g.fillStyle = gr; rrect(g, x, y, w, h, 24); g.fill();
    g.strokeStyle = "rgba(120,70,30,.35)"; g.lineWidth = 2; rrect(g, x + 8, y + 8, w - 16, h - 16, 18); g.stroke();
    g.fillStyle = "rgba(255,240,210,.28)"; rrect(g, x + 14, y + 12, w * 0.35, 10, 5); g.fill();
    var cName = stationTitle(), cSize = ST.portrait ? 13 : 15;
    if (isBlender()) {
      /* الخلاط يغطي منتصف الطاولة، فتُوضع لافتة المحطة في الزاوية العليا بدل منتصفها كي لا تختفي خلفه */
      g.save(); g.font = "700 " + cSize + "px " + FONT; var cw = g.measureText(cName).width + cSize * 1.1; g.restore();
      label(g, cName, x + 14 + cw / 2, Math.max(18, y - 14), cSize, { bg: "rgba(74,124,89,.92)", color: "#fff" });
    } else if (isBoard()) { label(g, cName, p.cx, Math.max(16, y - 14), cSize, { bg: "rgba(74,124,89,.92)", color: "#fff" }); } else label(g, cName, p.cx, y + 22, cSize, { bg: "rgba(74,124,89,.92)", color: "#fff" });
  }
  /* برطمان الخلاط: مضلّع داخلي يُقصّ عليه السائل والقطع فلا يخرجان من البرطمان */
  function blenderJar(x, y, s) {
    var im = getKSpr("blender"), ar = im ? im.naturalWidth / im.naturalHeight : 0.51, bh = s * 1.48, bw = bh * ar, ox = x - bw / 2, oy = y - bh * 0.56;
    function X(u) { return ox + u / 153 * bw; } function Y(v) { return oy + v / 300 * bh; }
    return { X: X, Y: Y, bw: bw, bh: bh, poly: [[14, 32], [121, 32], [106, 161], [35, 161]].map(function (q) { return [X(q[0]), Y(q[1])]; }) };
  }
  function jarPath(g, j) { g.beginPath(); j.poly.forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); }
  /* محتويات البرطمان: طبقات لكل مكوّن تملأ عرض البرطمان من القاع (مقصوصة على شكله)، وبالخلط تلتف وتمتزج، وبعده خليط واحد متجانس بلون الوصفة */
  function jarTop() { var p = ST.L.pot, bj = blenderJar(p.cx, p.cy + 20, Math.max(p.rx, p.ry) * 1.35); return { x: bj.X(70), y: bj.Y(40) }; }
  function jarMixColor() {
    var C = ST.R.cook, tw = 0, c = [0, 0, 0];
    C.layers.forEach(function (l) { var mx = Math.max(l.c[0], l.c[1], l.c[2]), mn = Math.min(l.c[0], l.c[1], l.c[2]), sat = mx ? (mx - mn) / mx : 0, w = (l.kind === "liquid" ? 0.1 + 0.3 * l.w : 0.2 + l.w) * (1 + 3 * sat) * (l.kind === "spice" && sat > 0.5 ? 5 : 1); tw += w; c[0] += l.c[0] * w; c[1] += l.c[1] * w; c[2] += l.c[2] * w; });
    if (!tw) return [222, 214, 198];
    var avg = [c[0] / tw, c[1] / tw, c[2] / tw];
    if (ST.r.mixBias) return mixc(avg, ST.r.mixBias[0], ST.r.mixBias[1]);
    return ST.r.tint ? mixc(avg, ST.r.tint, 0.12) : avg;
  }
  function drawJarFill(g, jj, scale, mode, prog) {
    var C = ST.R.cook, ls = C.layers, n = ls.length; if (!n || scale <= 0.01) return;
    var yB = jj.Y(160), H = 128 * jj.bh / 300, x0 = jj.X(8), x1 = jj.X(127), u = jj.bh / 300, i;
    var tot = Math.min(0.8, 0.28 + 0.52 * n / Math.max(1, ST.r.add.length)) * scale, sh = 0, bnd = [yB];
    ls.forEach(function (l) { sh += (0.25 + l.w); });
    var cum = 0;
    ls.forEach(function (l) { cum += (0.25 + l.w) / sh * l.g; bnd.push(yB - H * tot * cum * (n > 0 ? 1 : 0) / Math.max(1e-6, 1)); });
    /* ضبط الارتفاع الكلي بحسب نمو الطبقات */
    var full = 0; ls.forEach(function (l) { full += (0.25 + l.w) / sh * l.g; });
    var topY = yB - H * tot * (full / Math.max(0.0001, 1) );
    g.save(); jarPath(g, jj); g.clip();
    var mc = jarMixColor(), t = ST.t || 0;
    if (mode === "mixed") {
      var lg = g.createLinearGradient(0, topY, 0, yB); lg.addColorStop(0, rgba(shade(mc, 0.1), 0.97)); lg.addColorStop(1, rgba(shade(mc, -0.1), 0.99));
      g.fillStyle = lg; g.fillRect(x0, topY, x1 - x0, yB - topY + 3);
      g.fillStyle = "rgba(255,255,255,.28)"; g.fillRect(x0, topY, x1 - x0, 2.5 * Math.max(1, u * 2));
      for (i = 0; i < 8; i++) { var bx = x0 + (x1 - x0) * (0.2 + (i * 0.37) % 0.6), by = topY + (yB - topY) * (0.2 + (i * 0.23) % 0.6); g.fillStyle = "rgba(255,255,255,.2)"; ell(g, bx, by, 2.2 * Math.max(1, u * 3), 2.2 * Math.max(1, u * 3)); g.fill(); }
    } else {
      var amp = 7 * u * 1.6 * prog, ws = 11 * u;
      var seg = 18;
      for (var k = n - 1; k >= 0; k--) {
        var l = ls[k], yt = bnd[k + 1];
        g.beginPath(); g.moveTo(x0, yB + 3);
        for (i = 0; i <= seg; i++) { var xx = x0 + (x1 - x0) * i / seg; g.lineTo(xx, yt + amp * Math.sin((xx - x0) / ws * 0.9 + t * 6 * prog + k * 1.7) + 0.6 * Math.sin(xx * 0.3 + k)); }
        g.lineTo(x1, yB + 3); g.closePath();
        g.fillStyle = rgba(l.c, l.kind === "liquid" ? 0.82 : 0.96); g.fill();
        g.strokeStyle = "rgba(255,255,255,.22)"; g.lineWidth = 1; g.stroke();
      }
      /* قطع المكوّنات الصلبة داخل طبقاتها */
      if (prog < 0.7) for (k = 0; k < n; k++) {
        var l2 = ls[k]; if (l2.kind !== "solid" || !l2.piece) continue;
        var yb0 = bnd[k], yb1 = bnd[k + 1], rr = seeded(k * 31 + 7), cnt = 6;
        for (i = 0; i < cnt; i++) { var py = yb1 + (yb0 - yb1) * (0.2 + rr() * 0.6), fxx = x0 + (x1 - x0) * (0.18 + rr() * 0.64); g.globalAlpha = 1 - prog * 1.4; drawSpr(g, l2.piece, fxx, py, Math.max(10, 13 * jj.bh / 260), rr() * TAU + prog * 6); }
        g.globalAlpha = 1;
      }
      if (prog > 0.02) { g.fillStyle = rgba(mc, clamp(prog * prog * 0.95, 0, 0.95)); g.fillRect(x0, topY - amp - 2, x1 - x0, yB - topY + amp + 6); }
    }
    g.restore();
  }
  function drawBlenderUnit(g, x, y, s, active, fillCol, fillLv, spin, fillFn) {
    var blimg = getKSpr("blender");
    if (blimg) {
      g.save();
      var bh = s * 1.48, bw = bh * (blimg.naturalWidth / blimg.naturalHeight);
      if (active) { g.translate(Math.sin(ST.t * 48) * 2.5, Math.cos(ST.t * 42) * 1.5); }
      if (!fillFn && fillLv > 0.04 && fillCol) {
        var jj = blenderJar(x, y, s), jtop = lerp(jj.Y(125), jj.Y(58), clamp(fillLv, 0.15, 0.95));
        g.save(); jarPath(g, jj); g.clip();
        g.fillStyle = rgba(fillCol, 0.82); g.fillRect(jj.X(0), jtop, jj.bw, jj.Y(125) - jtop + 2);
        g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(jj.X(0), jtop, jj.bw, 3);
        g.restore();
      }
      if (ST._noLid) { var LC = 29 / 300 * blimg.naturalHeight; g.drawImage(blimg, 0, LC, blimg.naturalWidth, blimg.naturalHeight - LC, x - bw / 2, y - bh * 0.56 + bh * 29 / 300, bw, bh * (1 - 29 / 300)); }
      else g.drawImage(blimg, x - bw / 2, y - bh * 0.56, bw, bh);
      if (fillFn) {
        var jq = blenderJar(x, y, s); fillFn(g, jq);
        g.save(); jarPath(g, jq); g.clip(); g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = Math.max(2, bw * 0.03); g.lineCap = "round";
        g.beginPath(); g.moveTo(jq.X(40), jq.Y(62)); g.lineTo(jq.X(56), jq.Y(118)); g.stroke(); g.restore();
      }
      g.restore();
      return;
    }
    var bimg = getKitchenAsset("blender");
    if (bimg) {
      var jx = active ? Math.sin(ST.t * 48) * 2.5 : 0;
      g.save();
      g.drawImage(bimg, x - s * 0.62 + jx, y - s * 0.78, s * 1.24, s * 1.48);
      if (fillLv > 0.05 && fillCol) {
        g.fillStyle = rgba(fillCol, 0.72);
        rrect(g, x - s * 0.22 + jx, y - s * 0.12 - s * 0.34 * clamp(fillLv, 0, 1), s * 0.44, s * 0.34 * clamp(fillLv, 0, 1), 8);
        g.fill();
      }
      if (active) {
        g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 2.5;
        g.beginPath(); g.arc(x + jx, y - s * 0.28, s * 0.14, ST.t * 12, ST.t * 12 + 4); g.stroke();
      }
      g.restore();
      return;
    }
    var t = ST.t || 0, i;
    if (active) x += Math.sin(t * 70) * 0.9;
    g.save();
    g.fillStyle = "rgba(20,10,5,.28)"; ell(g, x + 8, y + s * 0.72, s * 0.46, s * 0.1); g.fill();
    /* القاعدة */
    var by0 = y + s * 0.2, by1 = y + s * 0.7, tw = s * 0.31, bw = s * 0.37;
    g.beginPath(); g.moveTo(x - tw, by0); g.lineTo(x + tw, by0); g.lineTo(x + bw, by1 - s * 0.05); g.quadraticCurveTo(x + bw, by1, x + bw - s * 0.05, by1); g.lineTo(x - bw + s * 0.05, by1); g.quadraticCurveTo(x - bw, by1, x - bw, by1 - s * 0.05); g.closePath();
    var bg = g.createLinearGradient(x - bw, 0, x + bw, 0); bg.addColorStop(0, "#2A2624"); bg.addColorStop(0.3, "#8E8680"); bg.addColorStop(0.55, "#5A534F"); bg.addColorStop(1, "#221E1C");
    g.fillStyle = bg; g.fill(); g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = "rgba(255,255,255,.2)"; rrect(g, x - tw * 0.9, by0 + s * 0.015, tw * 1.8, s * 0.025, 3); g.fill();
    g.fillStyle = "#1F1B1A"; rrect(g, x - s * 0.25, by0 + s * 0.16, s * 0.5, s * 0.2, s * 0.05); g.fill();
    g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1; rrect(g, x - s * 0.25, by0 + s * 0.16, s * 0.5, s * 0.2, s * 0.05); g.stroke();
    var dy = by0 + s * 0.26;
    g.fillStyle = radial(g, x, dy, s * 0.07, "#FFFFFF", "#8E979D", -s * 0.02, -s * 0.02); ell(g, x, dy, s * 0.068, s * 0.068); g.fill();
    g.strokeStyle = "#2C2725"; g.lineWidth = Math.max(1.5, s * 0.012); var da = active ? t * 8 : -0.8; g.beginPath(); g.moveTo(x, dy); g.lineTo(x + Math.cos(da) * s * 0.05, dy + Math.sin(da) * s * 0.05); g.stroke();
    g.save(); if (active) { g.shadowColor = "#F29D38"; g.shadowBlur = 10; }
    g.fillStyle = active ? "#F29D38" : "#4A7C59"; ell(g, x - s * 0.16, dy, s * 0.032, s * 0.032); g.fill(); g.restore();
    g.fillStyle = "#E8D7C1"; ell(g, x + s * 0.16, dy, s * 0.032, s * 0.032); g.fill();
    g.fillStyle = "#151211"; rrect(g, x - bw + s * 0.02, by1 - s * 0.015, s * 0.1, s * 0.03, 3); g.fill(); rrect(g, x + bw - s * 0.12, by1 - s * 0.015, s * 0.1, s * 0.03, 3); g.fill();
    var cg = g.createLinearGradient(x - s * 0.25, 0, x + s * 0.25, 0); cg.addColorStop(0, "#3A3532"); cg.addColorStop(0.5, "#6E6762"); cg.addColorStop(1, "#2A2624");
    g.fillStyle = cg; rrect(g, x - s * 0.25, y + s * 0.12, s * 0.5, s * 0.1, 5); g.fill();
    /* إبريق زجاجي */
    var jtop = y - s * 0.44, jbot = y + s * 0.14, wt = s * 0.3, wb = s * 0.22;
    function jug() { g.beginPath(); g.moveTo(x - wb, jbot); g.lineTo(x - wt, jtop); g.lineTo(x + wt, jtop); g.lineTo(x + wb, jbot); g.closePath(); }
    jug(); var gg = g.createLinearGradient(x - wt, 0, x + wt, 0);
    gg.addColorStop(0, "rgba(150,190,205,.45)"); gg.addColorStop(0.22, "rgba(255,255,255,.55)"); gg.addColorStop(0.6, "rgba(190,222,232,.28)"); gg.addColorStop(1, "rgba(130,175,190,.5)");
    g.fillStyle = gg; g.fill();
    if (fillLv > 0.02) {
      g.save(); jug(); g.clip();
      var top = jbot - clamp(fillLv, 0, 1) * (jbot - jtop) * 0.88, fc = fillCol || [255, 170, 60];
      var lg = g.createLinearGradient(0, top, 0, jbot); lg.addColorStop(0, rgba(shade(fc, 0.18), 0.9)); lg.addColorStop(1, rgba(shade(fc, -0.18), 0.95));
      g.fillStyle = lg; g.fillRect(x - wt, top, wt * 2, jbot - top);
      g.fillStyle = rgba(shade(fc, 0.32), 0.95); ell(g, x, top, wt * 0.96, s * 0.035); g.fill();
      if (spin) {
        g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = Math.max(1.5, s * 0.01);
        for (i = 0; i < 4; i++) { var ph = t * 16 + i * 1.6; g.beginPath(); g.moveTo(x + Math.cos(ph) * wt * 0.7, top + s * 0.02); g.quadraticCurveTo(x + Math.cos(ph + 1) * wt * 0.5, (top + jbot) / 2, x + Math.sin(ph) * wt * 0.12, jbot - s * 0.06); g.stroke(); }
        g.fillStyle = rgba(shade(fc, -0.3), 0.5); ell(g, x, top + s * 0.02, wt * 0.25, s * 0.02); g.fill();
        g.fillStyle = "rgba(255,255,255,.55)"; for (i = 0; i < 6; i++) { var bb = (t * 1.3 + i / 6) % 1; ell(g, x + Math.sin(i * 2.3 + t * 3) * wt * 0.5, lerp(jbot - s * 0.05, top, bb), s * 0.01, s * 0.01); g.fill(); }
      }
      g.restore();
    }
    /* الشفرات */
    g.save(); g.translate(x, jbot - s * 0.05); var ba = spin ? t * 40 : 0.4;
    g.fillStyle = "#C9D1D7";
    for (i = 0; i < 2; i++) { g.save(); g.scale(1, 0.35); g.rotate(ba + i * Math.PI / 2); ell(g, 0, 0, s * 0.11, s * 0.022); g.fill(); g.restore(); }
    g.fillStyle = "#6C757B"; ell(g, 0, 0, s * 0.03, s * 0.018); g.fill(); g.restore();
    g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1; for (i = 1; i <= 4; i++) { var my = lerp(jbot, jtop, i / 5); g.beginPath(); g.moveTo(x + lerp(wb, wt, i / 5) - s * 0.06, my); g.lineTo(x + lerp(wb, wt, i / 5) - s * 0.02, my); g.stroke(); }
    jug(); g.strokeStyle = "rgba(80,115,128,.75)"; g.lineWidth = 2; g.stroke();
    g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = Math.max(2, s * 0.018); g.beginPath(); g.moveTo(x - wt * 0.78, jtop + s * 0.05); g.lineTo(x - wb * 0.72, jbot - s * 0.06); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = Math.max(1, s * 0.008); g.beginPath(); g.moveTo(x + wt * 0.55, jtop + s * 0.06); g.lineTo(x + wb * 0.5, jbot - s * 0.08); g.stroke();
    /* المقبض */
    g.strokeStyle = "#2C2725"; g.lineWidth = Math.max(4, s * 0.055); g.lineCap = "round";
    g.beginPath(); g.moveTo(x + wt * 0.95, jtop + s * 0.08); g.bezierCurveTo(x + wt + s * 0.2, jtop + s * 0.1, x + wb + s * 0.2, jbot - s * 0.14, x + wb * 0.98, jbot - s * 0.1); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.2)"; g.lineWidth = Math.max(1, s * 0.012); g.stroke();
    /* الغطاء */
    var lg2 = g.createLinearGradient(0, jtop - s * 0.07, 0, jtop + s * 0.02); lg2.addColorStop(0, "#4A4542"); lg2.addColorStop(1, "#1A1615");
    g.fillStyle = lg2; rrect(g, x - wt - s * 0.025, jtop - s * 0.065, (wt + s * 0.025) * 2, s * 0.085, s * 0.03); g.fill();
    g.fillStyle = "rgba(255,255,255,.18)"; rrect(g, x - wt, jtop - s * 0.055, wt * 2, s * 0.015, 3); g.fill();
    g.fillStyle = "#4A7C59"; rrect(g, x - s * 0.07, jtop - s * 0.12, s * 0.14, s * 0.065, 4); g.fill();
    g.fillStyle = "rgba(255,255,255,.3)"; rrect(g, x - s * 0.06, jtop - s * 0.115, s * 0.06, s * 0.015, 2); g.fill();
    g.restore();
    if (active) label(g, "خلط…", x, y + s * 0.82, 12, { bg: "#D97736", color: "#fff" });
  }
  function drawOvenHousing(g, box, on, innerDraw) {
    var koimg = getKSpr("oven");
    if (koimg) {
      g.save();
      g.drawImage(koimg, box.x, box.y, box.w, box.h);
      if (on) {
        g.fillStyle = "rgba(255,165,60,.22)";
        rrect(g, box.x + box.w * 0.18, box.y + box.h * 0.36, box.w * 0.64, box.h * 0.42, 8); g.fill();
      }
      var ktt = getKSpr("tartTray");
      if (ktt && ST.R && ST.R.cook && (ST.R.cook.contents.length > 0 || ST.R.cook.used.filledTarts)) {
        var ktw = box.w * 0.52, kth = ktw * (ktt.naturalHeight / ktt.naturalWidth);
        g.drawImage(ktt, box.x + box.w * 0.5 - ktw / 2, box.y + box.h * 0.56 - kth / 2, ktw, kth);
      } else if (innerDraw) {
        innerDraw(g, box.x + box.w / 2, box.y + box.h * 0.58, box.w * 0.62, box.h * 0.38);
      }
      g.restore();
      return;
    }
    var oimg = getKitchenAsset("oven");
    if (oimg) {
      g.save();
      g.drawImage(oimg, box.x - box.w * 0.04, box.y - box.h * 0.04, box.w * 1.08, box.h * 1.08);
      if (on) {
        g.fillStyle = "rgba(255,158,48,.18)";
        rrect(g, box.x + box.w * 0.17, box.y + box.h * 0.39, box.w * 0.56, box.h * 0.36, 12);
        g.fill();
      }
      if (innerDraw) {
        innerDraw(g, box.x + box.w * 0.45, box.y + box.h * 0.58, box.w * 0.5, box.h * 0.32);
      }
      g.restore();
      return;
    }
    var x = box.x, y = box.y, w = box.w, h = box.h, t = ST.t || 0, k = Math.min(w, h) / 300;
    g.fillStyle = "rgba(20,10,5,.3)"; rrect(g, x + 8, y + 12, w, h, 16); g.fill();
    var gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, "#F1EEEA"); gr.addColorStop(0.45, "#C9C2BA"); gr.addColorStop(1, "#8F877F");
    g.fillStyle = gr; rrect(g, x, y, w, h, 16); g.fill();
    g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = 1.5; rrect(g, x + 1.5, y + 1.5, w - 3, h - 3, 15); g.stroke();
    /* لوحة التحكم */
    var ph = h * 0.15;
    var pg = g.createLinearGradient(0, y, 0, y + ph); pg.addColorStop(0, "#3A3532"); pg.addColorStop(1, "#1F1B1A");
    g.fillStyle = pg; rrect(g, x + w * 0.04, y + h * 0.03, w * 0.92, ph, 10 * k + 3); g.fill();
    var ky = y + h * 0.03 + ph / 2, kr = Math.max(4, ph * 0.3);
    [0.14, 0.86].forEach(function (u, n) {
      var kx = x + w * u;
      g.fillStyle = radial(g, kx, ky, kr, "#FFFFFF", "#8E979D", -kr * 0.3, -kr * 0.3); ell(g, kx, ky, kr, kr); g.fill();
      g.strokeStyle = "#2C2725"; g.lineWidth = Math.max(1, kr * 0.2); var a = on ? (n ? 0.9 : 0.4) : -1.57; g.beginPath(); g.moveTo(kx, ky); g.lineTo(kx + Math.cos(a) * kr * 0.8, ky + Math.sin(a) * kr * 0.8); g.stroke();
    });
    g.fillStyle = "#0E1A12"; rrect(g, x + w * 0.38, ky - ph * 0.28, w * 0.24, ph * 0.56, 4); g.fill();
    if (ph > 14) { g.save(); g.fillStyle = on ? "#7CFFA0" : "rgba(124,255,160,.25)"; g.font = "800 " + Math.round(ph * 0.42) + "px " + FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(on ? "180°" : "--", x + w / 2, ky + 1); g.restore(); }
    /* الباب الزجاجي */
    var dx = x + w * 0.06, dyy = y + h * 0.22, dw = w * 0.88, dh = h * 0.72;
    var fg = g.createLinearGradient(dx, dyy, dx, dyy + dh); fg.addColorStop(0, "#4A4542"); fg.addColorStop(1, "#231F1D");
    g.fillStyle = fg; rrect(g, dx, dyy, dw, dh, 12 * k + 3); g.fill();
    var hg = g.createLinearGradient(0, dyy + dh * 0.04, 0, dyy + dh * 0.04 + Math.max(4, dh * 0.05)); hg.addColorStop(0, "#FFFFFF"); hg.addColorStop(1, "#8E979D");
    g.fillStyle = hg; rrect(g, dx + dw * 0.16, dyy + dh * 0.035, dw * 0.68, Math.max(4, dh * 0.05), 4); g.fill();
    var wx = dx + dw * 0.07, wy = dyy + dh * 0.14, ww = dw * 0.86, wh = dh * 0.78;
    var win = g.createLinearGradient(0, wy, 0, wy + wh); win.addColorStop(0, on ? "#5A2A10" : "#1E1B1A"); win.addColorStop(1, on ? "#9A4A18" : "#2E2A28");
    g.fillStyle = win; rrect(g, wx, wy, ww, wh, 8); g.fill();
    g.save(); rrect(g, wx, wy, ww, wh, 8); g.clip();
    if (on) {
      var fl = 0.85 + 0.15 * Math.sin(t * 5);
      var gl = g.createRadialGradient(wx + ww * 0.5, wy + wh * 0.55, 4, wx + ww * 0.5, wy + wh * 0.5, ww * 0.75);
      gl.addColorStop(0, "rgba(255,210,110," + (0.75 * fl).toFixed(3) + ")"); gl.addColorStop(1, "rgba(255,120,40,.05)");
      g.fillStyle = gl; g.fillRect(wx, wy, ww, wh);
    }
    [0.08, 0.94].forEach(function (u) {
      g.strokeStyle = on ? "rgba(255,90,40,.95)" : "rgba(120,110,100,.6)"; g.lineWidth = Math.max(1.5, 3 * k);
      if (on) { g.shadowColor = "#FF6A2A"; g.shadowBlur = 8; }
      g.beginPath(); for (var i = 0; i <= 12; i++) { var xx = wx + ww * (0.06 + i / 12 * 0.88), yy = wy + wh * u + (i % 2 ? 3 : -3) * k; if (!i) g.moveTo(xx, yy); else g.lineTo(xx, yy); } g.stroke(); g.shadowBlur = 0;
    });
    g.strokeStyle = "rgba(220,225,228,.7)"; g.lineWidth = Math.max(1, 2 * k); g.beginPath(); g.moveTo(wx + 4, wy + wh * 0.68); g.lineTo(wx + ww - 4, wy + wh * 0.68); g.stroke();
    for (var r2 = 1; r2 < 8; r2++) { g.beginPath(); g.moveTo(wx + ww * r2 / 8, wy + wh * 0.66); g.lineTo(wx + ww * r2 / 8, wy + wh * 0.7); g.stroke(); }
    if (innerDraw) innerDraw(g, wx + ww / 2, wy + wh * 0.55, ww, wh);
    g.fillStyle = "rgba(255,255,255,.1)"; g.beginPath(); g.moveTo(wx + ww * 0.15, wy); g.lineTo(wx + ww * 0.38, wy); g.lineTo(wx + ww * 0.12, wy + wh); g.lineTo(wx - ww * 0.1, wy + wh); g.closePath(); g.fill();
    g.restore();
    g.strokeStyle = "rgba(200,205,210,.55)"; g.lineWidth = 2; rrect(g, wx, wy, ww, wh, 8); g.stroke();
    label(g, on ? "الفرن يعمل" : "الفرن", x + w / 2, y - 14, 13, { bg: on ? "#D97736" : "rgba(44,34,30,.88)", color: "#fff" });
  }
  function drawStove(g) {
    if (isOven()) return;
    if (!usesStove()) { drawPrepCounter(g); return; }
    var stimg = getKSpr("stove");
    if (stimg) {
      var sp0 = ST.L.pot, sC0 = ST.R.cook;
      var ssw = sp0.rx * 3.1, ssh = ssw * (stimg.naturalHeight / stimg.naturalWidth);
      g.drawImage(stimg, sp0.cx - ssw * 0.5, sp0.cy + sp0.D - ssh * 0.54, ssw, ssh);
      if (sC0.temp > 0.04) {
        var sr0 = sp0.rx * 0.72, sfl = sC0.temp;
        g.save();
        var sfg = g.createRadialGradient(sp0.cx, sp0.cy + sp0.D + 4, sr0 * 0.2, sp0.cx, sp0.cy + sp0.D + 4, sr0 * 1.15);
        sfg.addColorStop(0, "rgba(80,190,255," + (0.65 * sfl).toFixed(2) + ")");
        sfg.addColorStop(0.65, "rgba(45,140,255," + (0.4 * sfl).toFixed(2) + ")");
        sfg.addColorStop(1, "rgba(45,140,255,0)");
        g.fillStyle = sfg; ell(g, sp0.cx, sp0.cy + sp0.D + 4, sr0 * 1.15, sp0.ry * 0.82); g.fill();
        g.restore();
      }
      return;
    }
    var p = ST.L.pot, C = ST.R.cook, t = ST.t, sk = isSkillet();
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

  function drawInnerFood(g, s, sk) {
    var Cx = ST.R.cook, h = Cx.xfHide || 0;
    if (h > 0.001 && Cx.fl.length) { var keep = Cx.fl, n = keep.length; Cx.fl = keep.filter(function (f, i) { return i / n >= h; }); try { drawInnerFood0(g, s, sk); } finally { Cx.fl = keep; } }
    else drawInnerFood0(g, s, sk);
  }
  function drawInnerFood0(g, s, sk) {
    var C = ST.R.cook, r = ST.r, t = ST.t, q;
    if (isCrepe() && crepeHasBatter(C)) return; /* [SPLIT-COT] الكريب يُرسم في drawCrepe */
    var dis = r.id === "lentil" ? C.done * 0.65 : (r.id === "maadas" ? C.done * 0.2 : 0);
    C.fl.forEach(function (f) { if (f.sink && f.landed) { var pp = flPos(f, s); drawSpr(g, f.type, pp.x, pp.y, f.s, f.rot, null, 1 - dis); } });
    if (C.level > 0.012 && !isSalad()) {
      var lc = sk ? mixc(C.col, [236, 186, 60], 0.5) : C.col, la = sk ? clamp(0.22 + C.op * 0.25, 0, 0.5) : clamp(0.18 + C.op * 0.85, 0, 0.97);
      var lg = g.createRadialGradient(s.cx - s.rx * 0.2, s.cy - s.ry * 0.3, s.rx * 0.1, s.cx, s.cy, s.rx * 1.05);
      lg.addColorStop(0, rgba(shade(lc, 0.12), la)); lg.addColorStop(1, rgba(shade(lc, -0.12), Math.min(1, la + 0.05)));
      g.fillStyle = lg; ell(g, s.cx, s.cy, s.rx, s.ry); g.fill();
      g.strokeStyle = rgba(shade(lc, -0.3), 0.45); g.lineWidth = 3; ell(g, s.cx, s.cy, s.rx, s.ry); g.stroke();
      if (C.blended && r.mixBias) { var rq = seeded(91); for (q = 0; q < 70; q++) { var qa = rq() * TAU, qr = Math.sqrt(rq()) * 0.9; g.fillStyle = q % 3 ? "rgba(255,190,140,.28)" : "rgba(120,40,20,.22)"; ell(g, s.cx + Math.cos(qa + (C.spin || 0) * 0.3) * qr * s.rx, s.cy + Math.sin(qa + (C.spin || 0) * 0.3) * qr * s.ry, 2.6, 1.8); g.fill(); } }
      gloss(g, s.cx + s.rx * 0.32, s.cy - s.ry * 0.38, s.rx * 0.3, s.ry * 0.16, sk ? 0.3 : 0.32);
      if (sk) { for (q = 0; q < 14; q++) { var oa = q * 2.4 + Math.sin(t * 0.7 + q) * 0.2, orr = 0.25 + (q % 5) * 0.14; gloss(g, s.cx + Math.cos(oa) * orr * s.rx, s.cy + Math.sin(oa) * orr * s.ry, 10 + (q % 3) * 5, 3 + (q % 2) * 2, 0.35 + 0.2 * Math.sin(t * 3 + q)); } }
      g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 1.5;
      for (q = 0; q < 2; q++) { var rk = ((t * 0.18 + q * 0.5) % 1); ell(g, s.cx, s.cy, s.rx * (0.25 + rk * 0.7), s.ry * (0.25 + rk * 0.7)); g.globalAlpha = 1 - rk; g.stroke(); g.globalAlpha = 1; }
      if (C.sheen > 0 || C.used.oil || C.used.ghee) {
        g.fillStyle = "rgba(255,226,140,.38)";
        for (q = 0; q < 9; q++) { var sa = q * 0.7 + t * 0.05, sr = 0.2 + (q % 4) * 0.17; ell(g, s.cx + Math.cos(sa) * sr * s.rx, s.cy + Math.sin(sa) * sr * s.ry, 6 + (q % 3) * 3, 3 + (q % 2) * 2); g.fill(); }
      }
    }
    C.blots.forEach(function (b) {
      var k = b.life / b.max, al = Math.sin(clamp(k, 0, 1) * Math.PI) * 0.45, bx = s.cx + Math.cos(b.a) * b.r * s.rx, by = s.cy + Math.sin(b.a) * b.r * s.ry, rr = s.rx * b.size * (0.6 + k * 0.8);
      var bgd = g.createRadialGradient(bx, by, 0, bx, by, rr); bgd.addColorStop(0, rgba(b.c, al)); bgd.addColorStop(1, rgba(b.c, 0));
      g.fillStyle = bgd; ell(g, bx, by, rr, rr * s.ry / s.rx); g.fill();
    });
    var om = Math.abs(C.omega);
    if (om > 0.2 && C.level > 0.05 && !isSalad()) {
      g.strokeStyle = "rgba(255,255,255," + Math.min(0.55, om * 0.13).toFixed(3) + ")"; g.lineWidth = 2.5; g.lineCap = "round";
      var dir = C.omega > 0 ? 1 : -1;
      for (var k2 = 0; k2 < 4; k2++) {
        g.beginPath();
        for (var j = 0; j <= 22; j++) { var u = j / 22, ph = (C.spin || 0) + k2 * TAU / 4 + dir * u * 2.4, rad = 0.85 - u * 0.65; var xx = s.cx + Math.cos(ph) * rad * s.rx, yy = s.cy + Math.sin(ph) * rad * s.ry; if (!j) g.moveTo(xx, yy); else g.lineTo(xx, yy); }
        g.stroke();
      }
      g.fillStyle = rgba(shade(C.col, -0.25), Math.min(0.35, om * 0.06)); ell(g, s.cx, s.cy, s.rx * 0.12, s.ry * 0.1); g.fill();
    }
    if (r.absorb && C.done > 0.25) {
      var ga = clamp((C.done - 0.25) * 1.5, 0, 0.95), rr2 = seeded(77);
      for (q = 0; q < 90; q++) { var aa = rr2() * TAU + (C.spin || 0) * 0.3, r3 = Math.sqrt(rr2()) * 0.92; drawSpr(g, q % 5 ? "riceGrain" : "lentilBrown", s.cx + Math.cos(aa) * r3 * s.rx, s.cy + Math.sin(aa) * r3 * s.ry, 10 * ST.L.pieceScale, rr2() * TAU, null, ga); }
    }
    (C.bubbles || []).forEach(function (b) {
      var k = b.life / b.max, bx = s.cx + Math.cos(b.a) * b.r * s.rx, by = s.cy + Math.sin(b.a) * b.r * s.ry;
      if (k < 0.85) { var br = b.s * (0.4 + k); g.fillStyle = rgba(shade(C.col, 0.35), 0.55); ell(g, bx, by, br, br * 0.8); g.fill(); g.fillStyle = "rgba(255,255,255,.7)"; ell(g, bx - br * 0.3, by - br * 0.3, br * 0.3, br * 0.25); g.fill(); }
      else { g.strokeStyle = "rgba(255,255,255," + (1 - k) * 3 + ")"; g.lineWidth = 1.2; ell(g, bx, by, b.s * 2, b.s * 1.5); g.stroke(); }
    });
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
  }


  /* وعاء صوص السلطة (سيزر): وعاء صغير بمنظر علوي، تُرى المكوّنات بداخله ثم تتحوّل إلى صلصة ناعمة موحّدة */
  function drawSauceBowl(g) {
    var p = ST.L.pot, C = ST.R.cook, t = ST.t, s = surf(), R = Math.min(p.rx, p.ry) * 1.02, ri = R * 0.84, i;
    var m = clamp(Math.max(C.done, C.turns / 6), 0, 1), cx = p.cx, cy = p.cy;
    g.fillStyle = "rgba(25,12,5,.25)"; ell(g, cx + 8, cy + 12, R * 1.02, R * 0.98); g.fill();
    var rg = g.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.2, cx, cy, R);
    rg.addColorStop(0, "#FFFFFF"); rg.addColorStop(0.8, "#EEE7DA"); rg.addColorStop(1, "#CFC6B4");
    g.fillStyle = rg; ell(g, cx, cy, R, R); g.fill();
    g.strokeStyle = "rgba(74,124,89,.55)"; g.lineWidth = 3; ell(g, cx, cy, R, R); g.stroke();
    g.fillStyle = "#FBF8F1"; ell(g, cx, cy, ri, ri); g.fill();
    g.strokeStyle = "rgba(160,150,130,.5)"; g.lineWidth = 2; ell(g, cx, cy, ri, ri); g.stroke();
    g.save(); ell(g, cx, cy, ri - 2, ri - 2); g.clip();
    var base = mixc([252, 248, 232], [247, 234, 170], m), sauceA = clamp(m * 1.3, 0, 1);
    var u = C.used;
    /* سائل الليمون */
    if (u.lemonj) { g.fillStyle = "rgba(240,214,70," + (0.55 * (1 - m * 0.85)).toFixed(3) + ")"; ell(g, cx + ri * 0.3, cy + ri * 0.15, ri * (0.46 + m * 0.4), ri * (0.4 + m * 0.4)); g.fill(); g.fillStyle = "rgba(255,255,255,.5)"; ell(g, cx + ri * 0.22, cy + ri * 0.05, ri * 0.14, ri * 0.06); g.fill(); }
    /* المايونيز: كتلة كريمية بيضاء تذوب وتنتشر مع الخفق */
    if (u.mayo) {
      var dr = ri * (0.4 + m * 0.58), dx = lerp(-ri * 0.22, 0, m), dy = lerp(-ri * 0.08, 0, m);
      g.fillStyle = rgba(mixc([255, 253, 244], base, m), 0.98); ell(g, cx + dx, cy + dy, dr, dr * 0.92); g.fill();
      g.strokeStyle = "rgba(225,212,170," + (0.7 * (1 - m * 0.7)).toFixed(3) + ")"; g.lineWidth = 2;
      for (i = 0; i < 3; i++) { g.beginPath(); g.arc(cx + dx, cy + dy, dr * (0.35 + i * 0.25), 0.5 + i, 2.4 + i); g.stroke(); }
      g.fillStyle = "rgba(255,255,255," + (0.85 * (1 - m * 0.5)).toFixed(3) + ")"; ell(g, cx + dx - dr * 0.25, cy + dy - dr * 0.3, dr * 0.3, dr * 0.14); g.fill();
    }
    if (sauceA > 0.02) { g.fillStyle = rgba(base, sauceA); ell(g, cx, cy, ri, ri); g.fill(); }
    /* الثوم المهروس (عجينة) */
    if (u.garlic) { g.fillStyle = "rgba(232,216,172," + (0.95 * (1 - m * 1.1)).toFixed(3) + ")"; [[-0.35, 0.3, 0.17], [-0.15, 0.42, 0.12], [-0.5, 0.15, 0.1]].forEach(function (q) { ell(g, cx + q[0] * ri, cy + q[1] * ri, q[2] * ri, q[2] * ri * 0.7); g.fill(); }); }
    /* الجبن المبشور ناعماً */
    if (u.cheese) { var rr = seeded(5); g.globalAlpha = clamp(1 - m * 1.25, 0, 1); for (i = 0; i < 16; i++) { var a = rr() * TAU, d = Math.sqrt(rr()) * ri * 0.72; drawSpr(g, "cheeseShred", cx + Math.cos(a) * d, cy + Math.sin(a) * d, 13, rr() * TAU); } g.globalAlpha = 1; }
    /* الملح والفلفل الأسود */
    if (u.salt) { var r3 = seeded(9); g.fillStyle = "rgba(60,50,40," + (0.7 * (1 - m * 0.4)).toFixed(3) + ")"; for (i = 0; i < 22; i++) { var a3 = r3() * TAU, d3 = Math.sqrt(r3()) * ri * 0.8; ell(g, cx + Math.cos(a3) * d3, cy + Math.sin(a3) * d3, 1.3, 1.1); g.fill(); } }
    /* دوّامة الخفق ولمعة الصلصة الناعمة */
    if (m > 0.08) {
      g.strokeStyle = "rgba(255,255,255," + (0.28 * Math.min(1, m * 2)).toFixed(3) + ")"; g.lineWidth = 3; g.lineCap = "round";
      var sa = C.turns * TAU * 0.5; g.beginPath();
      for (i = 0; i <= 40; i++) { var q = i / 40, an = sa + q * 9, rd = q * ri * 0.78; if (i) g.lineTo(cx + Math.cos(an) * rd, cy + Math.sin(an) * rd); else g.moveTo(cx, cy); } g.stroke();
      if (m > 0.85) { g.fillStyle = "rgba(255,255,255,.45)"; ell(g, cx - ri * 0.35, cy - ri * 0.4, ri * 0.28, ri * 0.1); g.fill(); }
    }
    g.restore();
    /* القطع المتساقطة في الهواء قبل أن تستقر في الوعاء */
    C.fl.forEach(function (f) {
      if (!f.landed && f.z >= 14) { var pp = flPos(f, s), sc = 1 + f.z / 260; drawSpr(g, f.type, pp.x, pp.y, f.s * sc, f.rot); }
    });
    label(g, m >= 0.95 ? "صلصة ناعمة موحّدة" : "وعاء الصلصة", cx, cy + R + 22, 12, { bg: "rgba(44,34,30,.85)", color: "#fff" });
  }
  function drawWhisk(g, x, y, ang, s) {
    var len = 200 * s, i;
    g.save(); g.translate(x, y); g.rotate(ang);
    g.shadowColor = "rgba(40,20,8,.25)"; g.shadowBlur = 8; g.shadowOffsetY = 6;
    var hg = g.createLinearGradient(0, -6 * s, 0, 6 * s); hg.addColorStop(0, "#E9EEF1"); hg.addColorStop(1, "#8D979D");
    g.fillStyle = hg; rrect(g, len * 0.1, -4 * s, len * 0.32, 8 * s, 4 * s); g.fill();
    g.fillStyle = "#3A2A22"; rrect(g, len * 0.4, -6 * s, len * 0.6, 12 * s, 6 * s); g.fill();
    g.shadowColor = "transparent";
    g.strokeStyle = "#AEB8BE"; g.lineWidth = Math.max(1.6, 2.2 * s);
    for (i = 0; i < 5; i++) { var k = (i - 2) / 2; g.beginPath(); g.ellipse(-len * 0.06, 0, len * 0.2, len * (0.02 + Math.abs(k) * 0.075), 0, 0, TAU); if (k) g.stroke(); else g.stroke(); }
    g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 1; g.beginPath(); g.ellipse(-len * 0.06, -1, len * 0.2, len * 0.09, 0, Math.PI, TAU); g.stroke();
    g.restore();
  }
  function drawSaladPour(g, d, w, S) {
    var t = ST.t, pr = Math.min(d.rx, d.ry) * 1.04, el = t - (S.pourT || t), k = clamp(el / 1.6, 0, 1), i;
    g.save(); g.beginPath(); g.arc(d.cx, d.cy, pr, 0, TAU); g.clip();
    g.fillStyle = "#FBF8F0"; ell(g, d.cx, d.cy, pr, pr); g.fill();
    var rr = seeded(13);
    for (i = 0; i < 16; i++) { var a = rr() * TAU, dd = Math.sqrt(rr()) * pr * 0.68; drawSpr(g, "lettuceBit", d.cx + Math.cos(a) * dd, d.cy + Math.sin(a) * dd, 46, rr() * TAU); }
    for (i = 0; i < 5; i++) { var a2 = rr() * TAU, d2 = Math.sqrt(rr()) * pr * 0.55; drawSpr(g, "cucumberRound", d.cx + Math.cos(a2) * d2, d.cy + Math.sin(a2) * d2, 34, rr() * TAU); }
    for (i = 0; i < 3; i++) { var a3 = rr() * TAU, d3 = Math.sqrt(rr()) * pr * 0.5; drawSpr(g, "tomatoChunk", d.cx + Math.cos(a3) * d3, d.cy + Math.sin(a3) * d3, 30, rr() * TAU); }
    /* الصلصة الكريمية الباهتة تغطي السلطة تدريجياً */
    g.fillStyle = "rgba(247,236,176," + (0.86 * k).toFixed(3) + ")";
    var r4 = seeded(31);
    for (i = 0; i < 9; i++) { var a4 = r4() * TAU, d4 = r4() * pr * 0.5; ell(g, d.cx + Math.cos(a4) * d4, d.cy + Math.sin(a4) * d4, pr * 0.2 * k, pr * 0.14 * k); g.fill(); }
    g.strokeStyle = "rgba(250,240,190," + (0.95 * k).toFixed(3) + ")"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath();
    for (i = 0; i < 24; i++) { var q = i / 23, xx = d.cx - pr * 0.5 + q * pr, yy = d.cy + Math.sin(q * 9) * pr * 0.14 * (i % 2 ? 1 : 1); if (i) g.lineTo(xx, yy); else g.moveTo(xx, yy); } g.stroke();
    g.restore();
    g.strokeStyle = "#FFFFFF"; g.lineWidth = 5; g.beginPath(); g.arc(d.cx, d.cy, pr, 0, TAU); g.stroke();
    g.strokeStyle = "#D97736"; g.lineWidth = 2.5; g.beginPath(); g.arc(d.cx, d.cy, pr + 2.5, 0, TAU); g.stroke();
    if (el < 1.9) {
      var jx = d.cx + pr * 0.55, jy = d.cy - pr * 0.95;
      var tl9 = 0.95 * easeInOut(clamp(el / 0.3, 0, 1)) * (el > 1.6 ? clamp(1 - (el - 1.6) / 0.3, 0, 1) : 1); /* [SPLIT-COT] الإبريق يميل والمستوى ينخفض */
      g.save(); g.translate(jx, jy); ST._pourLv = 1 - k * 0.85; drawJug(g, 70, "rgba(250,240,190,.95)", true, tl9); ST._pourLv = null; g.restore();
      g.strokeStyle = "rgba(250,240,190,.95)"; g.lineWidth = 7 * (1 - k * 0.4); g.lineCap = "round";
      g.beginPath(); g.moveTo(jx - 30, jy + 18); g.quadraticCurveTo(jx - 36, d.cy - pr * 0.4, d.cx + pr * 0.05, d.cy); g.stroke();
    }
  }
  function drawSaladStation(g) {
    if (ST.r.id === "caesar") { drawSauceBowl(g); return; }
    var ksb = getKSpr("glassBowl");
    if (ksb) {
      var sp1 = ST.L.pot, ss1 = surf(), sd1 = ST.L.dressing;
      var ksw = sp1.rx * 2.35, ksh = ksw * (ksb.naturalHeight / ksb.naturalWidth);
      g.fillStyle = "rgba(25,12,5,.2)"; ell(g, sp1.cx + 6, sp1.cy + sp1.D + 18, sp1.rx * 0.95, sp1.ry * 0.55); g.fill();
      g.drawImage(ksb, sp1.cx - ksw / 2, sp1.cy - ksh * 0.4, ksw, ksh);
      g.save(); ell(g, sp1.cx, sp1.cy, sp1.rx * 0.92, sp1.ry * 0.84); g.clip();
      drawInnerFood(g, ss1, false);
      g.restore();
      if (sd1) {
        g.drawImage(ksb, sd1.x - sd1.s * 0.46, sd1.y - sd1.s * 0.34, sd1.s * 0.92, sd1.s * 0.7);
        g.fillStyle = "rgba(214,178,60,.6)"; ell(g, sd1.x, sd1.y + 2, sd1.s * 0.22, sd1.s * 0.11); g.fill();
        label(g, "التتبيلة", sd1.x, sd1.y + sd1.s * 0.42, 12, { bg: "rgba(44,34,30,.85)", color: "#fff" });
      }
      return;
    }
    var p = ST.L.pot, C = ST.R.cook, s = surf(), d = ST.L.dressing;
    var sbimg = getKitchenAsset("saladBowl");
    if (sbimg) {
      g.fillStyle = "rgba(20,10,5,.25)"; ell(g, p.cx + 8, p.cy + 18, p.rx * 1.02, p.ry * 0.96); g.fill();
      g.drawImage(sbimg, p.cx - p.rx * 1.14, p.cy - p.ry * 1.18, p.rx * 2.28, p.ry * 2.36);
      g.save(); ell(g, p.cx, p.cy, p.rx * 0.9, p.ry * 0.88); g.clip();
      drawInnerFood(g, s, false);
      g.restore();
      if (d) {
        g.fillStyle = "rgba(20,10,5,.2)"; ell(g, d.x + 4, d.y + d.s * 0.28, d.s * 0.34, d.s * 0.1); g.fill();
        g.fillStyle = "#FFFDF8"; ell(g, d.x, d.y, d.s * 0.36, d.s * 0.26); g.fill();
        g.strokeStyle = "rgba(74,124,89,.45)"; g.lineWidth = 2; ell(g, d.x, d.y, d.s * 0.36, d.s * 0.26); g.stroke();
        g.fillStyle = "rgba(214,178,60,.55)"; ell(g, d.x, d.y + 4, d.s * 0.22, d.s * 0.12); g.fill();
        label(g, "التتبيلة", d.x, d.y + d.s * 0.4, 12, { bg: "rgba(44,34,30,.85)", color: "#fff" });
      }
      return;
    }
    g.fillStyle = "rgba(20,10,5,.28)"; ell(g, p.cx + 8, p.cy + p.D + 16, p.rx * 1.05, p.ry * 0.7); g.fill();
    var bg = g.createLinearGradient(p.cx - p.rx, p.cy, p.cx + p.rx, p.cy);
    bg.addColorStop(0, "#F4EFE6"); bg.addColorStop(0.5, "#FFFFFF"); bg.addColorStop(1, "#E7DED1");
    g.beginPath(); g.ellipse(p.cx, p.cy, p.rx, p.ry, 0, Math.PI, 0, true);
    g.lineTo(p.cx + p.rx * 0.92, p.cy + p.D * 0.7); g.ellipse(p.cx, p.cy + p.D * 0.7, p.rx * 0.92, p.ry * 0.7, 0, 0, Math.PI, false); g.closePath();
    g.fillStyle = bg; g.fill();
    g.strokeStyle = "rgba(74,124,89,.55)"; g.lineWidth = 4; ell(g, p.cx, p.cy, p.rx, p.ry); g.stroke();
    g.save(); ell(g, p.cx, p.cy, p.rx - 10, p.ry - 9); g.clip();
    drawInnerFood(g, s, false);
    g.restore();
    if (d) {
      g.fillStyle = "rgba(20,10,5,.2)"; ell(g, d.x + 4, d.y + d.s * 0.28, d.s * 0.34, d.s * 0.1); g.fill();
      g.fillStyle = "#FFFDF8"; ell(g, d.x, d.y, d.s * 0.36, d.s * 0.26); g.fill();
      g.strokeStyle = "rgba(74,124,89,.45)"; g.lineWidth = 2; ell(g, d.x, d.y, d.s * 0.36, d.s * 0.26); g.stroke();
      g.fillStyle = "rgba(214,178,60,.55)"; ell(g, d.x, d.y + 4, d.s * 0.22, d.s * 0.12); g.fill();
      label(g, "التتبيلة", d.x, d.y + d.s * 0.4, 12, { bg: "rgba(44,34,30,.85)", color: "#fff" });
    }
    label(g, "وعاء كبير", p.cx, p.cy - p.ry - 16, 13, { bg: "rgba(74,124,89,.92)", color: "#fff" });
  }
  /* ================= محاكاة تحضير الشطيرة (ص 70): خبز كبير، فرد الفول بالملعقة، ترتيب الطبقات، الإغلاق، القطع ================= */
  function SW() {
    var C = ST.R.cook;
    if (!C.sw) C.sw = { bread: false, breadT: 0, bowl: false, bowlT: 0, load: 0, spread: false, cov: null, pct: 0, stamps: 0, off: null, lastX: null, lastY: 0, pcs: [], top: null, closed: false, cut: null, cutT: 0 };
    return C.sw;
  }
  function swGeom() {
    var p = ST.L.pot, w = p.rx * 2.15, h = p.ry * 2.2, bw = w * 0.84, bh = h * 0.8, cy = p.cy + 2;
    return { cx: p.cx, cy: cy, bw: bw, bh: bh, x: p.cx - bw / 2, y: cy - bh / 2, bdx: w, bdy: h };
  }
  function swBowl() {
    var p = ST.L.pot, g = swGeom();
    return ST.portrait ? { x: 322, y: 388, r: 36 } : { x: g.cx - g.bdx / 2 - 92, y: p.cy - 40, r: 60 };
  }
  var SW_COLS = 14, SW_ROWS = 10;
  function swOff(g0) {
    var sw = SW();
    if (!sw.off) { sw.off = document.createElement("canvas"); sw.off.width = Math.ceil(g0.bw); sw.off.height = Math.ceil(g0.bh); }
    return sw.off;
  }
  function swStamp(x, y) {
    var sw = SW(), gm = swGeom(), cv = swOff(gm), og = cv.getContext("2d"), R = gm.bw * 0.085, lx = x - gm.x, ly = y - gm.y;
    var gr = og.createRadialGradient(lx - R * 0.2, ly - R * 0.25, R * 0.1, lx, ly, R);
    gr.addColorStop(0, "rgba(214,180,96,.97)"); gr.addColorStop(0.75, "rgba(196,158,76,.95)"); gr.addColorStop(1, "rgba(180,140,62,.0)");
    og.fillStyle = gr; og.beginPath(); og.arc(lx, ly, R, 0, TAU); og.fill();
    sw.stamps++; var rr = seeded(sw.stamps * 7 + 3);
    og.fillStyle = "rgba(150,112,44,.55)";
    for (var i = 0; i < 3; i++) { og.beginPath(); og.arc(lx + (rr() - 0.5) * R * 1.3, ly + (rr() - 0.5) * R * 1.3, 1.6 + rr() * 1.8, 0, TAU); og.fill(); }
    og.fillStyle = "rgba(240,214,130,.5)"; og.beginPath(); og.arc(lx - R * 0.25, ly - R * 0.3, R * 0.22, 0, TAU); og.fill();
    if (!sw.cov) { sw.cov = []; for (i = 0; i < SW_COLS * SW_ROWS; i++) sw.cov.push(0); }
    for (var cy2 = 0; cy2 < SW_ROWS; cy2++) for (var cx2 = 0; cx2 < SW_COLS; cx2++) {
      var ccx = gm.x + (cx2 + 0.5) * gm.bw / SW_COLS, ccy = gm.y + (cy2 + 0.5) * gm.bh / SW_ROWS;
      if (Math.hypot(ccx - x, ccy - y) < R * 1.15) sw.cov[cy2 * SW_COLS + cx2] = Math.min(1, sw.cov[cy2 * SW_COLS + cx2] + 0.45);
    }
    var n = 0; sw.cov.forEach(function (v) { if (v >= 0.6) n++; });
    sw.pct = n / (SW_COLS * SW_ROWS);
  }
  function swSpoonMove(p) {
    var C = ST.R.cook, sw = SW(), gm = swGeom(), bo = swBowl();
    C.spoon.x = p.x; C.spoon.y = p.y;
    if (sw.bowl && Math.hypot(p.x - bo.x, p.y - bo.y) < bo.r * 0.95) {
      if (sw.load < 0.9) { sw.load = 1; SFX.blip(); setTip("اغرف الفول بالملعقة من الوعاء، ثم افرده على شريحة الخبز بحركات متعرّجة حتى تُغطّى كاملة.", false); C.tipLock = 2.5; }
      sw.lastX = null; return;
    }
    var inB = p.x > gm.x - 6 && p.x < gm.x + gm.bw + 6 && p.y > gm.y - 6 && p.y < gm.y + gm.bh + 6;
    if (sw.bread && sw.bowl && !sw.spread && inB) {
      if (sw.load <= 0.001) { if (!C.tipLock) { setTip("الملعقة فارغة: اغرف المزيد من الفول من الوعاء بجانب اللوح.", true); C.tipLock = 2.5; } return; }
      var dd = sw.lastX == null ? 99 : Math.hypot(p.x - sw.lastX, p.y - sw.lastY);
      if (dd >= 6) {
        swStamp(clamp(p.x, gm.x + 6, gm.x + gm.bw - 6), clamp(p.y, gm.y + 6, gm.y + gm.bh - 6));
        if (dd < 90) sw.load = Math.max(0, sw.load - dd / 1150);
        sw.lastX = p.x; sw.lastY = p.y; if (Math.random() < 0.3) SFX.swish();
        if (sw.pct >= 0.84) { sw.spread = true; sw.pct = 1; SFX.chime(); setTip("تم دهن الخبز بالفول المهروس كما في الكتاب. الآن رتّب شرائح الكوسا والباذنجان فوق الفول.", false); C.tipLock = 3; }
      }
    } else sw.lastX = null;
  }
  function swAdd(idx) {
    var C = ST.R.cook, a = ST.r.add[idx], sw = SW(), cell = ST.L.cells[idx], gm = swGeom(), id = a.id, bad = null, i;
    if (C.used[id]) return;
    if (id === "bread") { }
    else if (!sw.bread) bad = "ابدأ بشريحة الخبز الأولى: ضعها على اللوح كما في الكتاب.";
    else if (id === "foul") { }
    else if (id === "bread2") { if (!(C.used.zucchini && C.used.eggplant && C.used.lettuce)) bad = "رتّب الكوسا والباذنجان ثم أضف أوراق الخس قبل إغلاق الشطيرة بالشريحة الثانية."; }
    else if (!sw.spread) bad = !sw.bowl ? "الخطوة 1: ضع الفول المهروس في الوعاء ثم ادهن به الخبز بالملعقة." : "الخطوة 1: افرد الفول على الخبز بالملعقة أولاً (اغرف من الوعاء ثم افرد).";
    else if (id === "lettuce" && !(C.used.zucchini && C.used.eggplant)) bad = "الخطوة 2: رتّب شرائح الكوسا والباذنجان أولاً ثم أضف الخس.";
    if (bad) { setTip(bad, true); C.tipLock = 3; SFX.blip(); return; }
    C.used[id] = true; SFX.plop(false);
    var fx = cell.x, fy = cell.y;
    if (id === "bread") { sw.bread = true; sw.breadT = 0; }
    else if (id === "foul") { sw.bowl = true; sw.bowlT = 0; }
    else if (id === "zucchini") for (i = 0; i < 3; i++) sw.pcs.push({ type: "zucchiniCoin", x: gm.cx + (i - 1) * gm.bw * 0.28, y: gm.cy - gm.bh * 0.25, s: gm.bh * 0.31, rot: i * 0.9, t: -i * 0.16, fx: fx, fy: fy, layer: 1 });
    else if (id === "eggplant") for (i = 0; i < 3; i++) sw.pcs.push({ type: "eggplantSlice", x: gm.cx + (i - 1) * gm.bw * 0.28, y: gm.cy + gm.bh * 0.03, s: gm.bh * 0.34, rot: i * 0.5, t: -i * 0.16, fx: fx, fy: fy, layer: 2 });
    else if (id === "lettuce") for (i = 0; i < 2; i++) sw.pcs.push({ type: "lettuceBit", x: gm.cx + (i ? 1 : -1) * gm.bw * 0.2, y: gm.cy + gm.bh * 0.3, s: gm.bw * 0.45, rot: i ? -0.06 : 0.06, t: -i * 0.2, fx: fx, fy: fy, layer: 3 });
    else if (id === "bread2") { sw.top = { t: 0, fx: fx, fy: fy }; }
    var msgs = { bread: "وُضعت الشريحة الأولى على اللوح. الآن ضع الفول المهروس في الوعاء.", foul: "الفول جاهز في الوعاء: اسحب الملعقة إلى الوعاء لتغرف، ثم افرد الفول على الخبز.", zucchini: "رُتّبت شرائح الكوسا المشوية فوق الفول. أضف الباذنجان.", eggplant: "رُتّبت شرائح الباذنجان فوق الفول. أضف أوراق الخس.", lettuce: "أُضيفت أوراق الخس. أغلق الشطيرة بالشريحة الثانية.", bread2: "تُغلق الشطيرة…" };
    setTip(msgs[id], false); C.tipLock = 2.5;
  }
  function swUpdate(dt) {
    var C = ST.R.cook, sw = SW();
    if (sw.bread) sw.breadT = Math.min(1, sw.breadT + dt * 2.2);
    if (sw.bowl) sw.bowlT = Math.min(1, sw.bowlT + dt * 2.2);
    sw.pcs.forEach(function (q) { q.t = Math.min(1, q.t + dt * 2.2); });
    if (sw.top && !sw.closed) {
      sw.top.t = Math.min(1, sw.top.t + dt * 1.8);
      if (sw.top.t >= 1) { sw.closed = true; C.cookTime = Math.max(C.cookTime, 1); C.rightTime = C.cookTime; SFX.clink(); burst(ST.L.pot.cx, ST.L.pot.cy, 14); }
    }
    if (sw.cut) sw.cutT = Math.min(1, sw.cutT + dt * 3);
    if (!C.finished) { C.cookTime += 0; }
  }
  function swProgress() {
    var C = ST.R.cook, sw = SW(), v = 0;
    if (sw.bread) v += 0.1; if (sw.spread) v += 0.3; else v += 0.3 * sw.pct * 0.9;
    ["zucchini", "eggplant", "lettuce"].forEach(function (id) { if (C.used[id] && sw.pcs.every(function (q) { return q.t >= 1; })) v += 0.12; });
    if (sw.closed) v += 0.24;
    return sw.closed ? 1 : Math.min(0.97, v);
  }
  function swTipText() {
    var C = ST.R.cook, sw = SW();
    if (C.finished) return sw.cut ? "قُطعت الشطيرة قطرياً. انتقل إلى التقديم والتقييم." : "أُغلقت الشطيرة. اختياري: اسحب السكين قطرياً فوقها لقطعها، ثم انتقل إلى التقديم.";
    if (!sw.bread) return "الخطوة 1: اسحب شريحة الخبز الأولى (خبز الحبوب الكاملة) إلى اللوح.";
    if (!sw.bowl) return "اسحب «فول مهروس» إلى اللوح ليوضع في وعاء بجانبه.";
    if (!sw.spread) return sw.load > 0.02 ? "افرد الفول على الخبز بالملعقة بحركات متعرّجة (" + Math.round(sw.pct * 100) + "% مغطّى)." : "اسحب الملعقة إلى وعاء الفول لتغرف منه، ثم افرد الفول على الخبز (" + Math.round(sw.pct * 100) + "% مغطّى).";
    if (!C.used.zucchini) return "الخطوة 2: اسحب شرائح الكوسا المشوية لترتيبها فوق الفول.";
    if (!C.used.eggplant) return "الخطوة 2: اسحب شرائح الباذنجان المشوية لترتيبها فوق الفول.";
    if (!C.used.lettuce) return "الخطوة 3: أضف أوراق الخس.";
    return "الخطوة 4: اسحب الشريحة الثانية لإغلاق الشطيرة.";
  }
  function swCutEnd(d) {
    var sw = SW(), gm = swGeom();
    if (!d.moved) return;
    var dx = d.x - d.sx, dy = d.y - d.sy, len = Math.hypot(dx, dy);
    if (len < gm.bw * 0.4) { setTip("اسحب السكين لمسافة أطول عبر الشطيرة لقطعها قطرياً.", false); return; }
    var nx = -dy / len, ny = dx / len, dist = Math.abs((gm.cx - d.sx) * nx + (gm.cy - d.sy) * ny);
    if (dist > gm.bh * 0.35) { setTip("اقطع عبر منتصف الشطيرة.", false); return; }
    sw.cut = { a: Math.atan2(dy, dx) }; sw.cutT = 0; SFX.chop(); setTip("قُطعت الشطيرة قطرياً. انتقل إلى التقديم والتقييم.", false);
  }
  function swGuide(g) {
    var C = ST.R.cook, L = ST.L, p = L.pot, sw = SW(), gm = swGeom(), bo = swBowl(), r = ST.r, i, nextIdx = -1;
    if (!sw.bread) nextIdx = 0;
    else if (!sw.bowl) nextIdx = 1;
    else if (sw.spread) { var order = [2, 3, 4, 5]; for (i = 0; i < order.length; i++) if (!C.used[r.add[order[i]].id]) { nextIdx = order[i]; break; } }
    if (nextIdx >= 0) {
      var c = L.cells[nextIdx];
      gRoundRing(g, c.x, c.y, c.w - 6, c.h - 6, GCOL.amber, GCOL.amberGlow);
      var tx = gm.cx, ty = gm.cy, sx0 = c.x - (ST.portrait ? 0 : c.w * 0.45), sy0 = c.y - c.h * (ST.portrait ? 0.5 : 0.2);
      gArc(g, sx0, sy0, tx, ty, ST.portrait ? -0.28 : 0.32, GCOL.amber, GCOL.amberGlow);
      if (!ST.portrait) gBadge(g, "التالي: " + r.add[nextIdx].name, (sx0 + tx) / 2, Math.min(sy0, ty) - 60, GCOL.amber);
      ST.guide = { kind: "add", id: r.add[nextIdx].id, x: c.x, y: c.y };
      return;
    }
    if (sw.bowl && !sw.spread) {
      var sg = spoonSeg();
      if (sw.load <= 0.02) {
        gRing(g, bo.x, bo.y, bo.r * 0.9, bo.r * 0.7, GCOL.amber, GCOL.amberGlow);
        gArc(g, lerp(sg.x0, sg.x1, 0.4), lerp(sg.y0, sg.y1, 0.4), bo.x, bo.y, 0.2, GCOL.amber, GCOL.amberGlow);
        gBadge(g, "اغرف الفول بالملعقة", bo.x, bo.y - bo.r - 18, GCOL.amber);
        ST.guide = { kind: "scoop", x: bo.x, y: bo.y };
      } else {
        gRoundRing(g, gm.cx, gm.cy, gm.bw * 0.9, gm.bh * 0.9, GCOL.green, GCOL.greenGlow);
        gBadge(g, "افرد الفول على الخبز", gm.cx, gm.y - 16, GCOL.green);
        ST.guide = { kind: "spread", x: gm.cx, y: gm.cy };
      }
      return;
    }
    ST.guide = { kind: "wait" };
  }
  function swBreadSlice(g, x, y, w, h, top) {
    var r = h * 0.2;
    g.fillStyle = "rgba(30,15,5,.25)"; rrect(g, x + 5, y + 8, w, h, r); g.fill();
    var cg = g.createLinearGradient(x, y, x, y + h);
    if (top) { cg.addColorStop(0, "#E2A55A"); cg.addColorStop(1, "#B8782E"); } else { cg.addColorStop(0, "#C98C45"); cg.addColorStop(1, "#A8702F"); }
    g.fillStyle = cg; rrect(g, x, y, w, h, r); g.fill();
    var ins = Math.min(w, h) * 0.07;
    var ig = g.createLinearGradient(x, y, x, y + h);
    if (top) { ig.addColorStop(0, "#F2C47E"); ig.addColorStop(1, "#D9A257"); } else { ig.addColorStop(0, "#F5DDAA"); ig.addColorStop(1, "#E9C78C"); }
    g.fillStyle = ig; rrect(g, x + ins, y + ins, w - ins * 2, h - ins * 2, r * 0.75); g.fill();
    var rr = seeded(top ? 91 : 53); g.fillStyle = top ? "rgba(120,76,28,.5)" : "rgba(150,104,48,.5)";
    for (var i = 0; i < 46; i++) { ell(g, x + ins + rr() * (w - ins * 2), y + ins + rr() * (h - ins * 2), 1.6 + rr() * 2.2, 1.1 + rr() * 1.4); g.fill(); }
    if (top) {
      g.strokeStyle = "rgba(110,60,16,.38)"; g.lineWidth = Math.max(3, w * 0.018); g.lineCap = "round";
      for (i = 0; i < 5; i++) { var gx = x + w * (0.12 + i * 0.19); g.beginPath(); g.moveTo(gx, y + h * 0.1); g.lineTo(gx + w * 0.1, y + h * 0.9); g.stroke(); }
    }
  }
  function swStack(g, gm, sw, off) {
    /* حافة الشطيرة المغلقة: طبقات الخبز والخس والباذنجان والفول تظهر من الجانب */
    var cols = ["#A8702F", "#6FAE3F", "#6A3A78", "#B79A52"], i;
    for (i = 0; i < cols.length; i++) { g.fillStyle = cols[i]; rrect(g, gm.x + 2, gm.y + 4 + (cols.length - i) * 3.6, gm.bw - 4, gm.bh, gm.bh * 0.2); g.fill(); }
    var e = easeOut(sw.top ? sw.top.t : 1);
    swBreadSlice(g, gm.x, gm.y - (1 - e) * 0, gm.bw, gm.bh, true);
  }
  function drawSandwichBoard(g) {
    var p = ST.L.pot, C = ST.R.cook, sw = SW(), gm = swGeom(), t = ST.t, i;
    var w = gm.bdx, h = gm.bdy, x = p.cx - w / 2, y = p.cy - h / 2;
    g.fillStyle = "rgba(20,10,5,.28)"; rrect(g, x + 8, y + 12, w, h, 16); g.fill();
    var gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, "#E8C48A"); gr.addColorStop(0.5, "#C48A48"); gr.addColorStop(1, "#8A5A28");
    g.fillStyle = gr; rrect(g, x, y, w, h, 16); g.fill();
    g.strokeStyle = "rgba(90,50,20,.4)"; g.lineWidth = 3; rrect(g, x + 10, y + 10, w - 20, h - 20, 10); g.stroke();
    g.strokeStyle = "rgba(255,230,180,.25)"; g.lineWidth = 1.2;
    for (i = 0; i < 6; i++) { g.beginPath(); g.moveTo(x + 16, y + 18 + i * (h - 36) / 5); g.lineTo(x + w - 16, y + 22 + i * (h - 36) / 5); g.stroke(); }
    /* وعاء الفول */
    if (sw.bowl) {
      var bo = swBowl(), be = easeOut(sw.bowlT);
      g.save(); g.translate(bo.x, bo.y); g.scale(0.6 + 0.4 * be, 0.6 + 0.4 * be); g.globalAlpha = be;
      g.fillStyle = "rgba(30,15,5,.25)"; ell(g, 6, bo.r * 0.28, bo.r * 1.05, bo.r * 0.5); g.fill();
      g.fillStyle = radial(g, -bo.r * 0.2, -bo.r * 0.2, bo.r * 1.1, "#FFFFFF", "#D9D0C4"); ell(g, 0, 0, bo.r, bo.r * 0.72); g.fill();
      g.strokeStyle = "#BDB2A4"; g.lineWidth = 2; ell(g, 0, 0, bo.r, bo.r * 0.72); g.stroke();
      var lv = 0.4 + 0.6 * Math.max(0, 1 - (sw.stamps ? Math.min(1, sw.stamps / 160) * 0.5 : 0));
      g.fillStyle = radial(g, -bo.r * 0.1, -bo.r * 0.1, bo.r * 0.8, "#D8B866", "#A98A42"); ell(g, 0, bo.r * 0.02, bo.r * 0.8 * lv, bo.r * 0.55 * lv); g.fill();
      var rb = seeded(17); g.fillStyle = "rgba(120,88,34,.5)";
      for (i = 0; i < 14; i++) { ell(g, (rb() - 0.5) * bo.r * 1.1 * lv, (rb() - 0.5) * bo.r * 0.7 * lv, 2, 1.4); g.fill(); }
      g.restore();
      label(g, "فول مهروس", bo.x, bo.y + bo.r * 0.72 + 16, 12.5, { bg: "rgba(44,34,30,.85)", color: "#fff" });
    }
    /* شريحة الخبز الكبيرة */
    var cutOn = !!sw.cut, ca = sw.cut ? sw.cut.a : 0, ce = easeOut(sw.cutT);
    function body(off) {
      if (sw.top && (sw.closed || sw.top.t > 0)) {
        if (sw.top.t < 1) {
          swBreadSlice(g, gm.x, gm.y, gm.bw, gm.bh, false); drawBreadContent();
          var e = easeOut(sw.top.t), sc = 1 + (1 - e) * 0.1;
          g.save(); g.translate(gm.cx, gm.cy - (1 - e) * 70); g.scale(sc, sc); g.translate(-gm.cx, -gm.cy); swBreadSlice(g, gm.x, gm.y, gm.bw, gm.bh, true); g.restore();
        } else swStack(g, gm, sw, off);
      } else { swBreadSlice(g, gm.x, gm.y, gm.bw, gm.bh, false); drawBreadContent(); }
    }
    function drawBreadContent() {
      if (sw.off && sw.stamps) {
        g.save(); rrect(g, gm.x + gm.bh * 0.04, gm.y + gm.bh * 0.04, gm.bw - gm.bh * 0.08, gm.bh * 0.92, gm.bh * 0.16); g.clip();
        g.drawImage(sw.off, gm.x, gm.y); g.restore();
      }
      sw.pcs.slice().sort(function (a, b) { return a.layer - b.layer; }).forEach(function (q) {
        if (q.t <= 0) return;
        var e = easeOut(q.t), px = lerp(q.fx, q.x, e), py = lerp(q.fy, q.y, e) - Math.sin(e * Math.PI) * 70, sc = lerp(1.25, 1, e);
        g.fillStyle = "rgba(30,15,5," + (0.22 * e) + ")"; ell(g, q.x + 3, q.y + q.s * 0.26, q.s * 0.42, q.s * 0.14); g.fill();
        drawSpr(g, q.type, px, py, q.s * sc, q.rot);
      });
    }
    if (!sw.bread) {
      g.setLineDash([10, 8]); g.lineDashOffset = -t * 20; g.strokeStyle = "rgba(255,246,226,.75)"; g.lineWidth = 3; rrect(g, gm.x, gm.y, gm.bw, gm.bh, gm.bh * 0.2); g.stroke(); g.setLineDash([]);
      label(g, "ضع شريحة الخبز هنا", gm.cx, gm.cy, 15, { bg: "rgba(44,34,30,.78)", color: "#fff" });
    } else {
      var be2 = easeOut(sw.breadT);
      g.save(); g.globalAlpha = be2; g.translate(0, -(1 - be2) * 36);
      if (cutOn) {
        var ux = Math.cos(ca), uy = Math.sin(ca), nx = -uy, ny = ux, L2 = 900;
        [-1, 1].forEach(function (sd) {
          g.save(); g.beginPath();
          g.moveTo(gm.cx - ux * L2, gm.cy - uy * L2); g.lineTo(gm.cx + ux * L2, gm.cy + uy * L2);
          g.lineTo(gm.cx + ux * L2 + nx * sd * L2, gm.cy + uy * L2 + ny * sd * L2); g.lineTo(gm.cx - ux * L2 + nx * sd * L2, gm.cy - uy * L2 + ny * sd * L2); g.closePath(); g.clip();
          g.translate(nx * sd * 22 * ce, ny * sd * 22 * ce); body(0); g.restore();
        });
        /* مقطع الشطيرة الظاهر على حافة النصف العلوي: خبز محمص ثم فول ثم كوسا وباذنجان وخس ثم خبز */
        if (ce > 0.05) {
          var sdv = ny < 0 ? 1 : -1, ox = nx * sdv * 22 * ce, oy = ny * sdv * 22 * ce;
          var tm = Math.min(Math.abs(ux) > 1e-3 ? gm.bw / 2 / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-3 ? gm.bh / 2 / Math.abs(uy) : 1e9) * 0.97;
          var layersC = [[206, 142, 70], [176, 140, 64], [118, 168, 72], [104, 58, 100], [132, 190, 80], [196, 128, 56]], th = 3.2, k2;
          for (k2 = 0; k2 < layersC.length; k2++) {
            var d0 = k2 * th, d1 = d0 + th;
            g.beginPath();
            g.moveTo(gm.cx - ux * tm + ox, gm.cy - uy * tm + oy + d0); g.lineTo(gm.cx + ux * tm + ox, gm.cy + uy * tm + oy + d0);
            g.lineTo(gm.cx + ux * tm + ox, gm.cy + uy * tm + oy + d1); g.lineTo(gm.cx - ux * tm + ox, gm.cy - uy * tm + oy + d1); g.closePath();
            g.fillStyle = rgba(layersC[k2]); g.fill();
          }
          g.strokeStyle = "rgba(60,30,10,.35)"; g.lineWidth = 1; g.beginPath(); g.moveTo(gm.cx - ux * tm + ox, gm.cy - uy * tm + oy + th * 6); g.lineTo(gm.cx + ux * tm + ox, gm.cy + uy * tm + oy + th * 6); g.stroke();
        }
      } else body(0);
      g.restore();
    }
    /* تلميح القطع الاختياري */
    if (sw.closed && !sw.cut) {
      var pl = 0.5 + 0.4 * Math.sin(t * 4);
      g.save(); g.setLineDash([12, 9]); g.lineDashOffset = -t * 30; g.strokeStyle = "rgba(255,255,255," + pl + ")"; g.lineWidth = 3; g.beginPath(); g.moveTo(gm.x + gm.bw * 0.08, gm.y + gm.bh * 0.92); g.lineTo(gm.x + gm.bw * 0.92, gm.y + gm.bh * 0.08); g.stroke(); g.restore();
    }
    var st = swTipLabel(sw, C);
    label(g, st, p.cx, y + h + 24, ST.portrait ? 12.5 : 14, { bg: "rgba(74,124,89,.92)", color: "#fff" });
  }
  function swTipLabel(sw, C) {
    if (C.finished) return sw.cut ? "الشطيرة مقطوعة قطرياً وجاهزة للتقديم" : "الشطيرة مغلقة (اختياري: اقطعها قطرياً)";
    if (!sw.bread) return "الخطوة 1: دهن الخبز بالفول المهروس";
    if (!sw.spread) return "الخطوة 1: افرد الفول بالملعقة" + (sw.bowl ? " (" + Math.round(sw.pct * 100) + "%)" : "");
    if (!(C.used.zucchini && C.used.eggplant)) return "الخطوة 2: ترتيب الكوسا والباذنجان فوق الفول";
    if (!C.used.lettuce) return "الخطوة 3: إضافة أوراق الخس";
    return "الخطوة 4: إغلاق الشطيرة";
  }
  function drawGlass(g, x, y, w, h, fill, col, tag) {
    var wt = w / 2, wb = w * 0.4, top = y - h;
    g.fillStyle = "rgba(30,15,5,.22)"; ell(g, x + 5, y + 3, wb * 1.15, w * 0.1); g.fill();
    function body() { g.beginPath(); g.moveTo(x - wb, y); g.lineTo(x - wt, top); g.lineTo(x + wt, top); g.lineTo(x + wb, y); g.closePath(); }
    body(); var gg = g.createLinearGradient(x - wt, 0, x + wt, 0); gg.addColorStop(0, "rgba(170,205,215,.45)"); gg.addColorStop(0.25, "rgba(255,255,255,.6)"); gg.addColorStop(0.7, "rgba(200,228,236,.25)"); gg.addColorStop(1, "rgba(150,190,205,.5)");
    g.fillStyle = gg; g.fill();
    if (fill > 0.01) {
      g.save(); body(); g.clip();
      var ly = y - h * 0.08 - (h * 0.86) * clamp(fill, 0, 1), c = col || [255, 160, 50];
      var lg = g.createLinearGradient(0, ly, 0, y); lg.addColorStop(0, rgba(shade(c, 0.2), 0.92)); lg.addColorStop(1, rgba(shade(c, -0.2), 0.95));
      g.fillStyle = lg; g.fillRect(x - wt, ly, w, y - ly);
      g.fillStyle = rgba(shade(c, 0.4), 0.95); ell(g, x, ly, lerp(wb, wt, (y - ly) / h) * 0.98, w * 0.07); g.fill();
      g.restore();
    }
    g.fillStyle = "rgba(220,240,246,.75)"; ell(g, x, y - h * 0.04, wb * 0.95, w * 0.07); g.fill();
    body(); g.strokeStyle = "rgba(90,125,138,.75)"; g.lineWidth = 1.6; g.stroke();
    g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 1.6; ell(g, x, top, wt, w * 0.09); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = Math.max(2, w * 0.06); g.beginPath(); g.moveTo(x - wt * 0.7, top + h * 0.12); g.lineTo(x - wb * 0.68, y - h * 0.14); g.stroke();
    if (tag) label(g, tag, x, y + 16, 11, { bg: "rgba(44,34,30,.8)", color: "#fff" });
  }
  function drawBlenderVessel(g) {
    var p = ST.L.pot, C = ST.R.cook, s = surf();
    var fill = C.col, lv = Math.max(C.level, C.contents.length ? 0.35 : 0);
    drawBlenderUnit(g, p.cx, p.cy + 20, Math.max(p.rx, p.ry) * 1.35, !!C.blending, fill, lv, C.blending || C.blended, function (gg, jj) {
      if (C.blended && !C.blending) drawJarFill(gg, jj, 1 - C.jarLow, "mixed", 1);
      else if (C.blending) drawJarFill(gg, jj, 1, "swirl", clamp(C.blendT / 1.8, 0, 1));
      else drawJarFill(gg, jj, 1, "layers", 0);
    });
    if (ST.r.id === "juice" && !ST.portrait) { for (var gi = 0; gi < 2; gi++) drawGlass(g, p.cx + p.rx * 1.12 + gi * 58, p.cy + p.ry * 0.95 - gi * 6, 46, 78, 0, null, gi ? null : "أكواب التقديم"); }
    g.save();
    jarPath(g, blenderJar(p.cx, p.cy + 20, Math.max(p.rx, p.ry) * 1.35)); g.clip();
    g.restore();
    /* اسم الخلاط تحت قاعدته حتى لا يغطي الغطاء ولا الإبريق */
    var bls = Math.max(p.rx, p.ry) * 1.35, blBottom = p.cy + 20 + bls * 1.48 * 0.44;
    label(g, C.blended && needsHeat() ? "بعد الخلط: ارفع على نار هادئة" : "الخلاط الكهربائي", p.cx, Math.min(ST.H - 16, blBottom + 22), 13, { bg: C.blending ? "#D97736" : "rgba(44,34,30,.88)", color: "#fff" });
  }

  /* الحمام المائي: وعاء زجاجي مستدير يجلس على حافة القدر، وقاعه داخل القدر فوق الماء، والبخار يخرج من الفتحة بين القدر والوعاء */
  function drawBainOverlay(g) {
    var po = potOpen(), C = ST.R.cook, t = ST.t, p = ST.L.pot; if (!po) return;
    var hot = clamp(C.temp * 2.4, 0, 1), i;
    /* حلقة الوعاء الزجاجي فوق حافة القدر */
    var ox = po.cx, oy = po.cy - po.ry * 0.06, orx = po.rx * 1.1, ory = po.ry * 1.16, irx = po.rx * 0.98, iry = po.ry * 0.99;
    g.save();
    g.beginPath(); g.ellipse(ox, oy, orx, ory, 0, 0, TAU); g.ellipse(ox, oy, irx, iry, 0, 0, TAU);
    var rg = g.createLinearGradient(ox - orx, 0, ox + orx, 0); rg.addColorStop(0, "rgba(190,225,238,.88)"); rg.addColorStop(0.5, "rgba(255,255,255,.95)"); rg.addColorStop(1, "rgba(170,210,226,.88)");
    g.fillStyle = rg; g.fill("evenodd");
    g.strokeStyle = "rgba(90,150,175,.95)"; g.lineWidth = 2.2; g.beginPath(); g.ellipse(ox, oy, orx, ory, 0, 0, TAU); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 1.6; g.beginPath(); g.ellipse(ox, oy, irx, iry, 0, 0, TAU); g.stroke();
    /* لمعة الزجاج فوق المحتوى */
    g.beginPath(); g.ellipse(ox, oy, irx, iry, 0, 0, TAU); g.clip();
    g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 7; g.lineCap = "round";
    g.beginPath(); g.ellipse(ox, oy, irx * 0.82, iry * 0.8, 0, Math.PI * 1.05, Math.PI * 1.5); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.ellipse(ox, oy, irx * 0.82, iry * 0.8, 0, Math.PI * 1.58, Math.PI * 1.7); g.stroke();
    g.restore();
    /* فقاعات الماء المغلي ظاهرة في الفجوة بين القدر والوعاء */
    if (hot > 0.15) {
      for (i = 0; i < 7; i++) {
        var a = Math.PI * (0.05 + i / 6 * 0.9), ph = (t * 0.9 + i * 0.37) % 1;
        g.fillStyle = "rgba(255,255,255," + (0.65 * (1 - ph) * hot).toFixed(3) + ")"; g.strokeStyle = "rgba(90,150,190,.5)"; g.lineWidth = 1;
        ell(g, ox + Math.cos(a) * po.rx * 1.04, oy + Math.sin(a) * po.ry * 1.06 - ph * 6, 3 + (i % 3), 2.4 + (i % 3)); g.fill(); g.stroke();
      }
      /* بخار يتصاعد من الفجوة بين القدر والوعاء */
      g.save(); g.lineCap = "round";
      for (i = 0; i < 6; i++) {
        var u = (t * 0.35 + i / 6) % 1, sx = ox + (i % 2 ? 1 : -1) * po.rx * (0.78 + (i % 3) * 0.1), sy = oy - po.ry * 0.5 - u * 70;
        g.strokeStyle = "rgba(255,255,255," + (0.55 * Math.sin(u * Math.PI) * hot).toFixed(3) + ")"; g.lineWidth = 4 + u * 5;
        g.beginPath(); g.moveTo(sx, sy + 26); g.quadraticCurveTo(sx + Math.sin(t * 2 + i) * 9, sy + 10, sx + Math.sin(t * 2.3 + i * 2) * 8, sy - 10); g.stroke();
      }
      g.restore();
    }
    /* مقطع جانبي توضيحي: الماء يغلي تحت الوعاء دون أن يلامس قاعه */
    if (!ST.portrait) {
      var bw = 168, bh = 128, bx = p.cx - p.rx * 1.3, by = p.cy - p.ry * 1.62;
      var cx0 = bx + bw / 2;
      g.save(); g.translate(bx, by); g.scale(0.84, 0.84); g.translate(-bx, -by);
      g.save();
      g.fillStyle = "rgba(255,252,246,.96)"; rrect(g, bx, by, bw, bh, 12); g.fill(); g.strokeStyle = "rgba(74,124,89,.6)"; g.lineWidth = 2; rrect(g, bx, by, bw, bh, 12); g.stroke();
      var px0 = bx + 26, px1 = bx + bw - 26, top = by + 36, bot = by + bh - 28;
      /* القدر */
      g.fillStyle = "#C9783E"; g.strokeStyle = "#7B4220"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(px0 - 6, top - 4); g.lineTo(px0, bot); g.lineTo(px1, bot); g.lineTo(px1 + 6, top - 4); g.lineTo(px1 - 4, top - 4); g.lineTo(px1 - 4, bot - 4); g.lineTo(px0 + 4, bot - 4); g.lineTo(px0 + 4, top - 4); g.closePath(); g.fill(); g.stroke();
      /* الماء */
      var wl = top + (bot - top) * 0.52;
      g.fillStyle = "rgba(95,170,225,.85)"; g.fillRect(px0 + 4, wl, px1 - px0 - 8, bot - 4 - wl);
      g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 1.6; g.beginPath(); for (i = 0; i <= 12; i++) { var wx = px0 + 4 + (px1 - px0 - 8) * i / 12; g.lineTo(wx, wl + Math.sin(t * 4 + i) * 1.4); } g.stroke();
      if (hot > 0.1) for (i = 0; i < 6; i++) { var bu = (t * 0.7 + i * 0.29) % 1; g.fillStyle = "rgba(255,255,255,.85)"; ell(g, px0 + 14 + i * (px1 - px0 - 28) / 5, bot - 8 - bu * (bot - wl - 10), 2.6 + (i % 2), 2.6 + (i % 2)); g.fill(); }
      /* الوعاء الزجاجي: نصف دائرة معلّق بحافته على القدر وقاعه فوق الماء */
      var r2 = (px1 - px0) / 2 + 4, bcy = top - 4;
      g.beginPath(); g.moveTo(cx0 - r2 - 2, bcy); g.arc(cx0, bcy, r2 * 0.8, Math.PI, 0, true); g.closePath();
      var gcol = C.contents.length ? rgba(mixc(C.col, [90, 50, 30], 0.2), 0.95) : "rgba(220,240,250,.55)";
      g.save(); g.beginPath(); g.moveTo(cx0 - r2 * 0.8, bcy); g.arc(cx0, bcy, r2 * 0.8, Math.PI, 0, true); g.closePath(); g.clip();
      g.restore();
      g.beginPath(); g.moveTo(cx0 - r2 * 0.8, bcy); g.arc(cx0, bcy, r2 * 0.8, Math.PI, 0, true); g.closePath();
      g.fillStyle = "rgba(225,242,250,.65)"; g.fill();
      g.save(); g.beginPath(); g.moveTo(cx0 - r2 * 0.8, bcy); g.arc(cx0, bcy, r2 * 0.8, Math.PI, 0, true); g.closePath(); g.clip();
      g.fillStyle = gcol; g.fillRect(cx0 - r2, bcy + r2 * 0.8 * 0.35 - (C.contents.length ? 0 : 99), 2 * r2, 99); g.restore();
      g.strokeStyle = "rgba(80,150,175,.95)"; g.lineWidth = 2.4; g.beginPath(); g.arc(cx0, bcy, r2 * 0.8, Math.PI, 0, true); g.stroke();
      g.strokeStyle = "rgba(80,150,175,.95)"; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.moveTo(cx0 - r2 - 5, bcy - 1); g.lineTo(cx0 - r2 * 0.8 + 2, bcy - 1); g.moveTo(cx0 + r2 * 0.8 - 2, bcy - 1); g.lineTo(cx0 + r2 + 5, bcy - 1); g.stroke();
      /* اللهب */
      var fl = C.heat > 0 ? 1 : 0;
      for (i = 0; i < 4; i++) {
        var fx = px0 + 12 + i * (px1 - px0 - 24) / 3, fh = fl ? 9 + Math.sin(t * 9 + i * 2) * 3 + C.heat * 2.5 : 0;
        if (fl) { g.fillStyle = "#F58A1F"; g.beginPath(); g.moveTo(fx - 5, bot + 12); g.quadraticCurveTo(fx, bot + 12 - fh * 2, fx + 5, bot + 12); g.fill(); g.fillStyle = "#FFD65A"; g.beginPath(); g.moveTo(fx - 2.5, bot + 12); g.quadraticCurveTo(fx, bot + 12 - fh, fx + 2.5, bot + 12); g.fill(); }
      }
      g.fillStyle = "#444"; g.fillRect(px0 - 4, bot + 12, px1 - px0 + 8, 4);
      /* بخار بين القدر والوعاء */
      if (hot > 0.1) { g.strokeStyle = "rgba(120,150,170,.8)"; g.lineWidth = 2; g.lineCap = "round"; [[-1], [1]].forEach(function (q) { var sx = cx0 + q[0] * (r2 + 2), u2 = (t * 0.6) % 1; g.beginPath(); g.moveTo(sx, top - 8); g.quadraticCurveTo(sx + q[0] * 6, top - 16 - u2 * 4, sx, top - 24); g.stroke(); }); }
      g.restore();
      label(g, "مقطع جانبي للحمام المائي", cx0, by + 14, 11, { bg: "rgba(74,124,89,.92)", color: "#fff" });
      label(g, "ماء يغلي (لا يلامس الوعاء)", cx0, wl + (bot - wl) * 0.32, 10, { bg: "rgba(30,90,150,.78)", color: "#fff" });
      label(g, "وعاء زجاجي", cx0, bcy + r2 * 0.34, 10, { bg: "rgba(44,34,30,.78)", color: "#fff" });
      g.restore();
    }
    label(g, "وعاء زجاجي مقاوم للحرارة", po.cx, po.cy - po.ry * 1.45 - 6, 12, { bg: "rgba(44,34,30,.82)", color: "#fff" });
  }
  function drawBainMarieVessel(g) {
    var p = ST.L.pot, C = ST.R.cook, s = surf(), t = ST.t;
    g.fillStyle = "rgba(20,10,5,.35)"; ell(g, p.cx + 10, p.cy + p.D + 18, p.rx * 1.15, p.ry * 0.85); g.fill();
    var og = g.createLinearGradient(p.cx - p.rx, 0, p.cx + p.rx, 0);
    og.addColorStop(0, "#8A4A25"); og.addColorStop(0.5, "#E9A36A"); og.addColorStop(1, "#8A4A25");
    g.beginPath(); g.ellipse(p.cx, p.cy + 8, p.rx * 1.12, p.ry * 1.08, 0, Math.PI, 0, true);
    g.lineTo(p.cx + p.rx * 1.08, p.cy + p.D + 10); g.ellipse(p.cx, p.cy + p.D + 10, p.rx * 1.08, p.ry * 0.95, 0, 0, Math.PI, false); g.closePath();
    g.fillStyle = og; g.fill();
    g.fillStyle = "rgba(160,210,230,.55)"; ell(g, p.cx, p.cy + 10, p.rx * 0.98, p.ry * 0.86); g.fill();
    if (C.temp > 0.08) {
      for (var i = 0; i < 8; i++) { var a = i / 8 * TAU + t, bx = p.cx + Math.cos(a) * p.rx * 0.7, by = p.cy + 12 + Math.sin(a * 2 + t * 3) * 4; g.fillStyle = "rgba(255,255,255,.45)"; ell(g, bx, by, 4, 3); g.fill(); }
    }
    var ig = g.createLinearGradient(p.cx - p.rx, 0, p.cx + p.rx, 0);
    ig.addColorStop(0, "#F4EFE6"); ig.addColorStop(1, "#D8C8B0");
    g.fillStyle = ig; ell(g, p.cx, p.cy - 6, p.rx * 0.82, p.ry * 0.78); g.fill();
    g.strokeStyle = "rgba(120,80,40,.45)"; g.lineWidth = 3; ell(g, p.cx, p.cy - 6, p.rx * 0.82, p.ry * 0.78); g.stroke();
    g.save(); ell(g, p.cx, p.cy - 6, p.rx * 0.74, p.ry * 0.68); g.clip();
    drawInnerFood(g, s, false);
    g.restore();
    label(g, "حمام مائي", p.cx, p.cy - p.ry - 20, 14, { bg: "rgba(74,124,89,.92)", color: "#fff" });
  }
  /* ===== [SPLIT-COT oven] الفرن: تسخين مسبق بالدرجات المئوية ← فتح الباب ← إدخال الصينية ← إغلاقه ← الخبز مع مؤقّت ← فتح الباب (بخار) ← إخراج الصينية ===== */
  var OVEN_C = [0, 150, 180, 220];
  function OV() { var C = ST.R.cook; if (!C.ov) C.ov = { door: 0, doorT: 0, ph: 0, outT: -1, steamed: false }; return C.ov; }
  function ovenBoxRect() { var p = ST.L.pot; return { x: p.cx - p.rx - 36, y: p.cy - p.ry - 60, w: p.rx * 2 + 72, h: p.ry * 2 + 120 }; }
  function ovenDoorRect(b) { return { x: b.x + b.w * 0.055, y: b.y + b.h * 0.24, w: b.w * 0.89, h: b.h * 0.625 }; }
  function ovenTempC() { var C = ST.R.cook, tg = OVEN_C[ST.r.heat] || 180, h = OVEN_C[C.heat] || 0; if (!C.heat && C.temp < 0.02) return 25; return Math.round(25 + (Math.max(h, 25) - 25) * clamp(C.temp / Math.max(0.01, C.heat / 3 || 0.33), 0, 1)); }
  function ovenPreheated() { var C = ST.R.cook; return C.heat === ST.r.heat && ovenTempC() >= (OVEN_C[ST.r.heat] || 180) - 4; }
  /* ph: 0 تسخين، 1 جاهز لفتح الباب، 2 الباب مفتوح للإدخال، 3 الصينية داخل والباب مفتوح، 4 الخبز والباب مغلق، 5 انتهى الخبز (افتح الباب)، 6 الباب مفتوح مع البخار (أخرج الصينية)، 7 أُخرجت */
  function ovenUpdate(dt) {
    var C = ST.R.cook, O = OV();
    O.doorT = lerp(O.doorT, O.door, 1 - Math.exp(-dt * 7));
    if (O.ph === 0 && ovenPreheated()) { O.ph = 1; SFX.chime(); setTip("وصل الفرن إلى " + (OVEN_C[ST.r.heat]) + "°م (تسخين مسبق). الآن: افتح باب الفرن من المقبض.", false); C.tipLock = 3; }
    if (O.ph === 2 && C.used.filledTarts) { O.ph = 3; setTip("الصينية على الرف داخل الفرن. الآن: أغلق الباب ليبدأ الخبز.", false); C.tipLock = 3; }
    if (O.ph === 4 && C.done >= 1) { O.ph = 5; SFX.chime(); setTip("رنّ المؤقّت! انتفخت الفطائر وتحمّرت. افتح باب الفرن بحذر.", false); C.tipLock = 3; }
    if (O.ph === 6 && O.door > 0.5) {
      var b = ovenBoxRect(), d = ovenDoorRect(b);
      O.stAcc = (O.stAcc || 0) + dt * (O.steamed ? 4 : 30); O.steamT = (O.steamT || 0) + dt; if (O.steamT > 1.2) O.steamed = true;
      while (O.stAcc > 1) { O.stAcc--; ST.steam.push({ x: d.x + d.w * rnd(0.2, 0.8), y: d.y + d.h * rnd(0.05, 0.25), r: rnd(18, 34) * (ST.portrait ? 0.7 : 1), vy: -rnd(30, 60), vx: rnd(-8, 8), life: 0, max: rnd(1.6, 2.6), ph: rnd(0, TAU) }); }
    }
    if (O.outT >= 0 && O.outT < 1) { O.outT = Math.min(1, O.outT + dt / 0.9); if (O.outT >= 1) { O.ph = 7; } }
  }
  function ovenBaking() { return OV().ph === 4; }
  function ovenOut() { return OV().ph >= 7; }
  function ovenCanLoad() { return OV().ph === 2; }
  function ovenDown(p) {
    var O = OV(), C = ST.R.cook, b = ovenBoxRect(), d = ovenDoorRect(b);
    var onDoor = p.x > d.x && p.x < d.x + d.w && p.y > d.y - 10 && p.y < d.y + d.h + (O.door ? d.h * 0.5 : 0);
    if (!onDoor) return false;
    if (O.ph === 0) { setTip(C.heat !== ST.r.heat ? "سخّن الفرن أولاً: اضبط المفتاح على «" + HN(ST.r.heat) + "» وانتظر حتى يصل." : "انتظر حتى يسخن الفرن إلى " + OVEN_C[ST.r.heat] + "°م قبل فتح الباب (الآن " + ovenTempC() + "°م).", false); C.tipLock = 2.5; return true; }
    if (O.ph === 1) { O.door = 1; O.ph = 2; SFX.blip(); setTip("الباب مفتوح. أدخل صينية القوالب إلى الرف بسرعة حتى لا تضيع الحرارة.", false); C.tipLock = 3; return true; }
    if (O.ph === 3) { O.door = 0; O.ph = 4; SFX.blip(); setTip("أُغلق الباب وبدأ المؤقّت: 15–20 دقيقة على " + OVEN_C[ST.r.heat] + "°م حتى تنتفخ الفطائر.", false); C.tipLock = 3; return true; }
    if (O.ph === 5) { O.door = 1; O.ph = 6; O.steamT = 0; SFX.pour(0.6); setTip("انتبه للبخار الساخن! استخدم قفازات الفرن وأخرج الصينية.", false); C.tipLock = 3; return true; }
    if (O.ph === 6 && O.outT < 0) { O.outT = 0; SFX.blip(); setTip("أُخرجت الصينية بالقفازات ووُضعت على سطح العمل.", false); C.tipLock = 3; return true; }
    return true;
  }
  function ovenGuide(g) {
    var C = ST.R.cook, O = OV(), r = ST.r, L = ST.L, b = ovenBoxRect(), d = ovenDoorRect(b), tg = r.heat;
    var hx = d.x + d.w / 2, hy = O.door > 0.5 ? d.y + d.h + d.h * 0.12 : d.y + d.h * 0.07;
    if (O.ph === 0) {
      if (C.heat !== tg) {
        var lp = knobLabelPos(tg);
        gRoundRing(g, lp.x, lp.y, 74, ST.portrait ? 21 : 23, GCOL.amber, GCOL.amberGlow);
        gBadge(g, "سخّن الفرن أولاً: " + HN(tg), L.knob.x, L.knob.y + L.knob.r * 2.55, GCOL.amber);
        ST.guide = { kind: "heat", target: tg, x: lp.x, y: lp.y };
      } else { gBadge(g, "تسخين مسبق… " + ovenTempC() + "°م من " + OVEN_C[tg] + "°م", b.x + b.w / 2, b.y - 16, GCOL.green); ST.guide = { kind: "wait" }; }
      return true;
    }
    var txt = O.ph === 1 ? "افتح باب الفرن" : O.ph === 3 ? "أغلق باب الفرن" : O.ph === 5 ? "افتح الباب وأخرج الفطائر" : O.ph === 6 && O.outT < 0 ? "أخرج الصينية بالقفازات" : null;
    if (O.ph === 6 && O.outT < 0) { hx = d.x + d.w / 2; hy = d.y + d.h * 0.62; }
    if (txt) {
      gRoundRing(g, hx, hy, d.w * (O.ph === 6 ? 0.6 : 0.86), O.ph === 6 ? d.h * 0.36 : 26, GCOL.amber, GCOL.amberGlow);
      gBadge(g, txt, b.x + b.w / 2, b.y - 16, GCOL.amber);
      ST.guide = { kind: "tap", x: hx, y: hy };
      return true;
    }
    if (O.ph === 4) { ST.guide = { kind: "wait" }; return true; }
    return false; /* ph 2: دليل إضافة الصينية الافتراضي */
  }
  function ovenTarts(g, cx, cy, tw, C, alpha) {
    var ttimg = getKSpr("tartTray"), th = ttimg ? tw * (ttimg.naturalHeight / ttimg.naturalWidth) : tw * 0.6;
    var bk = clamp((C.done - 0.35) / 0.55, 0, 1);
    g.save(); g.globalAlpha = alpha;
    /* نيئة: صينية بقوالب فيها خليط سائل مسطّح */
    if (bk < 1) {
      g.save(); g.globalAlpha = alpha * (1 - bk);
      g.fillStyle = "#3B3F47"; g.beginPath(); g.moveTo(cx - tw * 0.44, cy - th * 0.36); g.lineTo(cx + tw * 0.47, cy - th * 0.42); g.lineTo(cx + tw * 0.5, cy + th * 0.3); g.lineTo(cx - tw * 0.48, cy + th * 0.38); g.closePath(); g.fill();
      g.strokeStyle = "#555B66"; g.lineWidth = Math.max(2, tw * 0.02); g.stroke();
      for (var i = 0; i < 3; i++) {
        var mx = cx + (i - 1) * tw * 0.25, my = cy - th * 0.04, mr = tw * 0.105;
        g.fillStyle = "#B8862F"; for (var j = 0; j < 14; j++) { var a = j / 14 * TAU; ell(g, mx + Math.cos(a) * mr, my + Math.sin(a) * mr * 0.7, mr * 0.2, mr * 0.17); g.fill(); }
        g.fillStyle = "#D9A94E"; ell(g, mx, my, mr, mr * 0.7); g.fill();
        var puff = bk * 0.3;
        g.fillStyle = radial(g, mx, my, mr, rgba(mixc([250, 224, 120], [240, 190, 80], bk)), rgba(mixc([234, 190, 70], [200, 140, 50], bk)), -mr * 0.3, -mr * 0.3); ell(g, mx, my - puff * mr, mr * 0.82, mr * (0.56 + puff)); g.fill();
        drawSpr(g, "spinachBit", mx - mr * 0.3, my - 2 - puff * mr, mr * 0.45, i + 0.4); drawSpr(g, "cheeseShred", mx + mr * 0.25, my + 1 - puff * mr, mr * 0.45, i + 1.2);
        gloss(g, mx - mr * 0.3, my - mr * 0.25 - puff * mr, mr * 0.35, mr * 0.1, 0.6 * (1 - bk));
      }
      g.restore();
    }
    if (bk > 0 && ttimg) { g.globalAlpha = alpha * bk; g.drawImage(ttimg, cx - tw / 2, cy - th / 2, tw, th); }
    g.restore();
  }
  function drawOvenVessel(g) {
    var C = ST.R.cook, O = OV(), b = ovenBoxRect(), d = ovenDoorRect(b), t = ST.t, img = getKSpr("oven");
    var on = C.temp > 0.05, open = O.doorT, trayIn = !!C.used.filledTarts;
    g.fillStyle = "rgba(25,12,5,.22)"; rrect(g, b.x + 10, b.y + 14, b.w, b.h, 14); g.fill();
    if (img) g.drawImage(img, b.x, b.y, b.w, b.h); else { g.fillStyle = "#3C4250"; rrect(g, b.x, b.y, b.w, b.h, 14); g.fill(); }
    /* التجويف الداخلي يظهر عند فتح الباب */
    var cav = { x: d.x + d.w * 0.05, y: d.y + d.h * 0.06, w: d.w * 0.9, h: d.h * 0.86 };
    var trayCx = cav.x + cav.w / 2, trayCy = cav.y + cav.h * 0.62, trayW = cav.w * 0.66;
    if (open > 0.02) {
      g.save(); g.globalAlpha = clamp(open * 1.5, 0, 1);
      var cg = g.createLinearGradient(0, cav.y, 0, cav.y + cav.h); cg.addColorStop(0, on ? "#6B3A1E" : "#2A2D33"); cg.addColorStop(1, on ? "#3A1E10" : "#17191D");
      g.fillStyle = "#1E2025"; rrect(g, d.x, d.y, d.w, d.h, 10); g.fill();
      g.fillStyle = cg; rrect(g, cav.x, cav.y, cav.w, cav.h, 8); g.fill();
      if (on) { var gl = g.createRadialGradient(cav.x + cav.w / 2, cav.y + cav.h * 0.15, 4, cav.x + cav.w / 2, cav.y + cav.h * 0.15, cav.w * 0.6); gl.addColorStop(0, "rgba(255,190,90,.55)"); gl.addColorStop(1, "rgba(255,150,60,0)"); g.fillStyle = gl; g.fillRect(cav.x, cav.y, cav.w, cav.h); }
      g.strokeStyle = "rgba(255,120,40," + (on ? 0.85 : 0.25) + ")"; g.lineWidth = Math.max(2, cav.h * 0.025); g.beginPath(); g.moveTo(cav.x + cav.w * 0.08, cav.y + cav.h * 0.08); g.lineTo(cav.x + cav.w * 0.92, cav.y + cav.h * 0.08); g.stroke();
      g.strokeStyle = "rgba(205,205,210,.85)"; g.lineWidth = Math.max(1.5, cav.h * 0.012);
      var ry = cav.y + cav.h * 0.72; g.beginPath(); g.moveTo(cav.x + cav.w * 0.04, ry); g.lineTo(cav.x + cav.w * 0.96, ry); g.stroke();
      for (var i = 0; i <= 10; i++) { var xx = cav.x + cav.w * (0.08 + i * 0.084); g.beginPath(); g.moveTo(xx, ry); g.lineTo(xx + (xx - (cav.x + cav.w / 2)) * 0.08, ry - cav.h * 0.12); g.stroke(); }
      g.restore();
    }
    var okT = O.outT > 0 ? easeInOut(O.outT) : 0;
    function trayNow() {
    if (trayIn) {
      var ok = okT;
      var ty = lerp(trayCy, d.y + d.h * 0.98, ok), tw = trayW * (1 + ok * 0.22);
      if (open > 0.5 || ok > 0) ovenTarts(g, trayCx, ty, tw, C, 1);
      if (ok > 0 && ok < 1) { /* قفازا الفرن */
        [-1, 1].forEach(function (s) { var mx = trayCx + s * tw * 0.52, my = ty; g.fillStyle = "#C0392B"; ell(g, mx, my, tw * 0.07, tw * 0.09); g.fill(); g.fillStyle = "#E8E2D6"; rrect(g, mx - tw * 0.06, my + tw * 0.06, tw * 0.12, tw * 0.05, 3); g.fill(); });
      }
    }
    }
    if (okT === 0) trayNow();
    /* الباب: مغلق فوق التجويف، أو مفتوح ومنخفض أمام الفرن */
    if (open < 0.98) {
      g.save(); g.globalAlpha = 1 - clamp(open * 1.2, 0, 1);
      if (img) g.drawImage(img, img.naturalWidth * 0.055, img.naturalHeight * 0.24, img.naturalWidth * 0.89, img.naturalHeight * 0.625, d.x, d.y, d.w, d.h);
      var win = { x: b.x + b.w * 0.15, y: b.y + b.h * 0.37, w: b.w * 0.7, h: b.h * 0.42 };
      if (trayIn && open < 0.5) { g.save(); rrect(g, win.x, win.y, win.w, win.h, 8); g.clip(); ovenTarts(g, trayCx, trayCy, trayW, C, 0.85); g.restore(); }
      if (on) { g.fillStyle = "rgba(255,160,60," + (0.18 + 0.06 * Math.sin(t * 2)) + ")"; rrect(g, win.x, win.y, win.w, win.h, 8); g.fill(); }
      g.fillStyle = "rgba(255,255,255,.08)"; g.beginPath(); g.moveTo(win.x + win.w * 0.55, win.y); g.lineTo(win.x + win.w * 0.75, win.y); g.lineTo(win.x + win.w * 0.4, win.y + win.h); g.lineTo(win.x + win.w * 0.2, win.y + win.h); g.closePath(); g.fill();
      g.restore();
    }
    if (open > 0.02) {
      var dh = d.h * 0.2 * open, dw2 = d.w * 0.05;
      g.save();
      g.fillStyle = "rgba(20,10,5,.25)"; g.fillRect(d.x - dw2, d.y + d.h + 4, d.w + dw2 * 2, dh);
      var dg = g.createLinearGradient(0, d.y + d.h, 0, d.y + d.h + dh); dg.addColorStop(0, "#4B5262"); dg.addColorStop(1, "#2E333E");
      g.fillStyle = dg; g.beginPath(); g.moveTo(d.x, d.y + d.h); g.lineTo(d.x + d.w, d.y + d.h); g.lineTo(d.x + d.w + dw2, d.y + d.h + dh); g.lineTo(d.x - dw2, d.y + d.h + dh); g.closePath(); g.fill();
      g.fillStyle = "rgba(255,180,90,.25)"; g.beginPath(); g.moveTo(d.x + d.w * 0.12, d.y + d.h + dh * 0.12); g.lineTo(d.x + d.w * 0.88, d.y + d.h + dh * 0.12); g.lineTo(d.x + d.w * 0.92, d.y + d.h + dh * 0.8); g.lineTo(d.x + d.w * 0.08, d.y + d.h + dh * 0.8); g.closePath(); g.fill();
      g.fillStyle = "#9AA3AE"; rrect(g, d.x + d.w * 0.06 - dw2 * 0.6, d.y + d.h + dh * 0.86, d.w * 0.88 + dw2 * 1.2, Math.max(4, dh * 0.1), 4); g.fill();
      g.restore();
    }
    if (okT > 0) trayNow(); /* الصينية فوق الباب المفتوح أثناء إخراجها */
    /* شاشة الفرن: الحرارة بالدرجات المئوية ثم المؤقّت */
    var sx = b.x + b.w * 0.42, sy = b.y + b.h * 0.066, sw = b.w * 0.16, sh = b.h * 0.054;
    g.fillStyle = "#0E1A12"; rrect(g, sx, sy, sw, sh, 3); g.fill();
    var txt, col = "#7CFFA0";
    if (O.ph >= 4 && O.ph < 7 && C.done < 1 && O.ph === 4) { var rem = Math.max(0, Math.round((1 - C.done) * 18 * 60)); txt = Math.floor(rem / 60) + ":" + ("0" + rem % 60).slice(-2); col = "#FFD27C"; }
    else if (O.ph === 5) { txt = "0:00"; col = Math.sin(t * 8) > 0 ? "#FFD27C" : "#5A4A2A"; }
    else txt = (C.heat ? ovenTempC() : "--") + "°C";
    g.save(); g.direction = "ltr"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 " + Math.max(8, sh * 0.8) + "px " + FONT; g.fillStyle = col; g.fillText(txt, sx + sw / 2, sy + sh / 2 + 1); g.restore();
    if (on) { g.fillStyle = "rgba(255,120,40," + (0.6 + 0.3 * Math.sin(t * 5)) + ")"; ell(g, b.x + b.w * 0.236, b.y + b.h * 0.175, Math.max(2, b.w * 0.008), Math.max(2, b.w * 0.008)); g.fill(); }
    /* لوحة المؤقّت/الحالة */
    var lbl = O.ph === 0 ? (C.heat ? "تسخين مسبق: " + ovenTempC() + "°م / " + OVEN_C[ST.r.heat] + "°م" : "الفرن مطفأ") : O.ph === 1 ? "الفرن جاهز " + OVEN_C[ST.r.heat] + "°م" : O.ph === 2 ? "الباب مفتوح" : O.ph === 3 ? "الصينية داخل الفرن" : O.ph === 4 ? "المؤقّت: " + txt + " · " + OVEN_C[ST.r.heat] + "°م" : O.ph === 5 ? "انتهى الخبز" : O.ph === 6 ? "بخار ساخن — استخدم القفازات" : "خرجت الفطائر";
    label(g, lbl, b.x + b.w / 2, b.y + b.h * 0.215, ST.portrait ? 11 : 13, { bg: O.ph === 4 ? "#D97736" : "rgba(44,34,30,.85)", color: "#fff" });
  }
  /* ===== [/SPLIT-COT oven] ===== */

  /* ===== [SPLIT-COT crepe] الكريب: طبقة رقيقة مستديرة تملأ قاع المقلاة، تُفرد بالأداة، تُقلب، ويتغيّر لونها ===== */
  function crepeFloor() {
    var pr = panRect(); if (!pr) return surf();
    /* قاع المقلاة الداخلي مقيساً من صورة المقلاة نفسها (skillet.png) */
    return { cx: pr.x0 + pr.W * 0.383, cy: pr.y0 + pr.H * 0.618, rx: pr.W * 0.296, ry: pr.H * 0.183 };
  }
  function CR() { var C = ST.R.cook; if (!C.crepe) C.crepe = { flipT: -1, flipped: false }; return C.crepe; }
  function crepeHasBatter(C) { return !!(C.used.egg || C.used.milk || C.used.flour); }
  function crepeUpdate(C, dt) {
    var K = CR();
    if (K.flipT >= 0 && K.flipT < 1) { K.flipT = Math.min(1, K.flipT + dt / 0.85); if (K.flipT >= 1) { K.flipped = true; setTip("قُلب الكريب! الوجه الأول ذهبي. اتركه قليلاً حتى ينضج الوجه الثاني.", false); C.tipLock = 2.5; } }
    if ((C.spread || 0) < 0.85) C.done = Math.min(C.done, 0.45);
    else if (!K.flipped) C.done = Math.min(C.done, 0.6);
  }
  function crepeReady(C) { return (C.spread || 0) >= 0.85 && CR().flipped; }
  function crepeCanFlip(C) { var K = CR(); return (C.spread || 0) >= 0.85 && !K.flipped && K.flipT < 0 && C.done >= 0.58; }
  function crepeDown(p) {
    var C = ST.R.cook; if (!crepeCanFlip(C)) return false;
    var f = crepeFloor(), nx = (p.x - f.cx) / f.rx, ny = (p.y - f.cy) / f.ry;
    if (nx * nx + ny * ny > 1.1) return false;
    CR().flipT = 0; C.flips = (C.flips || 0) + 1; SFX.flip ? SFX.flip() : SFX.swish(); return true;
  }
  function crepeGuide(g) {
    var C = ST.R.cook;
    if (!crepeCanFlip(C)) return false;
    var f = crepeFloor();
    gRing(g, f.cx, f.cy, f.rx * 0.9, f.ry * 0.9, GCOL.amber, GCOL.amberGlow);
    gBadge(g, "تحمّر الوجه الأول — اضغط على الكريب لقلبه", f.cx, f.cy - f.ry * 1.6, GCOL.amber);
    ST.guide = { kind: "flip", x: f.cx, y: f.cy };
    return true;
  }
  function crepeSideCol(side, k) {
    return side === 0 ? mixc([250, 238, 200], [238, 205, 140], k) : mixc([236, 196, 120], [214, 150, 70], k);
  }
  function drawCrepe(g, C) {
    var K = CR(), f = crepeFloor(), t = ST.t, spk = clamp(C.spread || 0, 0, 1);
    var fk = K.flipT >= 0 && K.flipT < 1 ? K.flipT : (K.flipped ? 1 : 0);
    var scl = lerp(0.42, 1, easeInOut(spk / 0.85));
    var rx = f.rx * scl, ry = f.ry * scl;
    var lift = Math.sin(fk * Math.PI) * f.ry * 1.6, sy = Math.abs(Math.cos(fk * Math.PI)), cy = f.cy - lift;
    var showB = fk >= 0.5;
    var cookA = clamp(C.done / 0.6, 0, 1), cookB = clamp((C.done - 0.6) / 0.4, 0, 1);
    var col = showB ? crepeSideCol(1, cookA) : crepeSideCol(0, K.flipped ? 1 : cookA);
    if (K.flipped && !showB) col = crepeSideCol(0, cookB);
    if (K.flipped && fk >= 1) col = mixc([238, 205, 140], [226, 176, 96], cookB);
    if (lift > 1) { g.fillStyle = "rgba(20,10,5,.25)"; ell(g, f.cx, f.cy, rx * 0.95, ry * 0.9); g.fill(); }
    g.save(); g.translate(f.cx, cy); g.scale(1, Math.max(0.04, sy));
    /* حافة رقيقة مخرّمة قليلاً */
    var rr = seeded(33), n = 40; g.beginPath();
    for (var i = 0; i <= n; i++) { var a = i / n * TAU, w = 1 + (rr() - 0.5) * 0.035 * spk; var x = Math.cos(a) * rx * w, y = Math.sin(a) * ry * w; if (!i) g.moveTo(x, y); else g.lineTo(x, y); }
    g.closePath();
    var cg = g.createRadialGradient(-rx * 0.2, -ry * 0.25, rx * 0.05, 0, 0, rx);
    var wet = !K.flipped && !showB ? clamp(1 - cookA * 1.3, 0, 1) : 0;
    cg.addColorStop(0, rgba(shade(col, 0.1), 0.97)); cg.addColorStop(0.85, rgba(col, 0.97)); cg.addColorStop(1, rgba(shade(col, -0.22 - (showB || K.flipped ? 0.1 : cookA * 0.12)), 0.97));
    g.fillStyle = cg; g.fill();
    g.strokeStyle = rgba(shade(col, -0.35), 0.55); g.lineWidth = 1.6; g.stroke();
    g.save(); g.clip();
    if (wet > 0.05) { gloss(g, -rx * 0.25, -ry * 0.35, rx * 0.35, ry * 0.12, 0.5 * wet); gloss(g, rx * 0.3, ry * 0.2, rx * 0.2, ry * 0.07, 0.35 * wet); }
    if (!showB && !K.flipped && cookA > 0.3) { /* فقاعات صغيرة تظهر على الوجه النيء قبل القلب */
      var rb = seeded(9); g.fillStyle = rgba(shade(col, -0.25), clamp((cookA - 0.3) * 1.2, 0, 0.6));
      for (var q = 0; q < 26; q++) { var ba = rb() * TAU, bd = Math.sqrt(rb()) * 0.85; ell(g, Math.cos(ba) * bd * rx, Math.sin(ba) * bd * ry, 1.2 + rb() * 2, 0.8 + rb() * 1.3); g.fill(); }
    }
    if (showB || K.flipped) { /* بقع التحمير الذهبية على الوجه المطهو */
      var spots = showB ? 1 : 0.35 + cookB * 0.4, rs = seeded(showB ? 21 : 44);
      for (var s2 = 0; s2 < 34; s2++) { var sa = rs() * TAU, sd = Math.sqrt(rs()) * 0.88, sr = (5 + rs() * 10) * (rx / 160);
        g.fillStyle = rgba([170, 104, 40], (0.18 + rs() * 0.25) * spots); ell(g, Math.cos(sa) * sd * rx, Math.sin(sa) * sd * ry, sr, sr * ry / rx); g.fill(); }
      g.strokeStyle = rgba([150, 90, 35], 0.35 * spots); g.lineWidth = Math.max(1.5, rx * 0.025); ell(g, 0, 0, rx * 0.97, ry * 0.95); g.stroke();
    }
    if (spk > 0.05 && spk < 0.85) { g.strokeStyle = "rgba(255,248,225,.3)"; g.lineWidth = 1.4; for (var k2 = 1; k2 <= 3; k2++) { ell(g, 0, 0, rx * k2 / 3.4, ry * k2 / 3.4); g.stroke(); } }
    g.restore(); g.restore();
    /* الحشوة: شرائح الموز على نصف الكريب بعد إضافتها */
    if (C.used.banana && fk >= 1 || (C.used.banana && !K.flipped && fk === 0)) {
      for (var b = 0; b < 7; b++) drawSpr(g, "bananaSlice", f.cx - rx * 0.45 + (b % 4) * rx * 0.18, f.cy - ry * 0.2 + Math.floor(b / 4) * ry * 0.4, Math.max(16, rx * 0.17), b * 0.7);
    }
    /* الملعقة المسطّحة أثناء القلب */
    if (fk > 0 && fk < 1) {
      g.save(); g.translate(f.cx + rx * 0.2, cy + ry * 0.2 * sy); g.rotate(-0.35 - fk * 0.4);
      g.fillStyle = "#C9CED2"; rrect(g, -rx * 0.28, -ry * 0.18, rx * 0.5, ry * 0.36, 5); g.fill();
      g.fillStyle = "#3A2A22"; rrect(g, rx * 0.2, -ry * 0.06, rx * 0.7, ry * 0.12, 4); g.fill();
      g.restore();
    }
  }
  /* ===== [/SPLIT-COT crepe] ===== */
  function drawPot(g) {
    var r = ST.r, v = vsl();
    if (v === "salad") { drawSaladStation(g); return; }
    if (v === "board") { drawSandwichBoard(g); return; }
    if (v === "blender" && !(ST.R.cook.blended && needsHeat())) { drawBlenderVessel(g); return; }
    if (v === "oven") { drawOvenVessel(g); return; }
    var kp0 = ST.L.pot, kC0 = ST.R.cook, ksk0 = isSkillet(), ks0 = surf();
    var kvimg = getKSpr(ksk0 ? "skillet" : "copperPot");
    if (kvimg) {
      var xT = potXform(); if (xT) { g.save(); g.translate(xT.px, xT.py - xT.lift); g.rotate(-xT.a); g.translate(-xT.px, -xT.py); }
      g.fillStyle = "rgba(25,12,5,.28)"; ell(g, kp0.cx + 8, kp0.cy + kp0.D + 16, kp0.rx * 1.0, kp0.ry * 0.85); g.fill();
      if (ksk0) {
        var kskW = kp0.rx * 3.05, kskH = kskW * (kvimg.naturalHeight / kvimg.naturalWidth);
        g.drawImage(kvimg, kp0.cx - kskW * 0.37, kp0.cy - kskH * 0.49, kskW, kskH);
      } else {
        var kptW = kp0.rx * 2.55, kptH = kptW * (kvimg.naturalHeight / kvimg.naturalWidth);
        g.drawImage(kvimg, kp0.cx - kptW * 0.5, kp0.cy - kptH * 0.42, kptW, kptH);
      }
      g.save(); var kpo = !ksk0 ? potOpen() : null; if (kpo) ell(g, kpo.cx, kpo.cy, kpo.rx, kpo.ry); else if (ksk0) ell(g, ks0.cx, ks0.cy, ks0.rx * 1.04, ks0.ry * 1.1); else ell(g, kp0.cx, kp0.cy, kp0.rx * 0.88, kp0.ry * 0.82); g.clip();
      drawInnerFood(g, ks0, ksk0);
      g.restore();
      kC0.fl.forEach(function (f) {
        if (f.from < 1 || (!f.landed && f.z >= 14) || (f.sink && !f.landed && f.z >= 14)) {
          var pp = flPos(f, ks0), sc = 1 + f.z / 260;
          if (f.from >= 1) { g.fillStyle = "rgba(40,20,10,.12)"; ell(g, pp.x, pp.y + f.z, f.s * 0.4, f.s * 0.16); g.fill(); }
          drawSpr(g, f.type, pp.x, pp.y, f.s * sc, f.rot, f.type === "breast" ? 0 : (f.caramel ? f.cook : null));
        }
      });
      if (isBain()) drawBainOverlay(g);
      if (xT) g.restore();
      return;
    }
    var p = ST.L.pot, C = ST.R.cook, t = ST.t, sk = isSkillet(), s = surf();
    var vimg = getKitchenAsset(sk ? "skillet" : "pot");
    if (vimg) {
      g.fillStyle = "rgba(20,10,5,.36)"; ell(g, p.cx + 10, p.cy + 16, p.rx * 1.02, p.ry * 0.96); g.fill();
      if (sk) {
        g.drawImage(vimg, p.cx - p.rx * 0.9, p.cy - p.ry * 1.56, p.rx * 2.68, p.ry * 2.68);
      } else {
        g.drawImage(vimg, p.cx - p.rx * 1.24, p.cy - p.ry * 1.22, p.rx * 2.48, p.ry * 2.44);
      }
      var ix = p.rx * (sk ? 0.8 : 0.86), iy = p.ry * (sk ? 0.78 : 0.86);
      g.save(); ell(g, p.cx, p.cy, ix, iy); g.clip();
      drawInnerFood(g, s, sk);
      g.restore();
      C.fl.forEach(function (f) {
        if (f.from < 1 || (!f.landed && f.z >= 14) || (f.sink && !f.landed && f.z >= 14)) {
          var pp = flPos(f, s), sc = 1 + f.z / 260;
          if (f.from >= 1) { g.fillStyle = "rgba(40,20,10,.12)"; ell(g, pp.x, pp.y + f.z, f.s * 0.4, f.s * 0.16); g.fill(); }
          drawSpr(g, f.type, pp.x, pp.y, f.s * sc, f.rot, f.type === "breast" ? 0 : (f.caramel ? f.cook : null));
        }
      });
      return;
    }
    /* ظل */
    g.fillStyle = "rgba(20,10,5,.42)"; ell(g, p.cx + 10, p.cy + p.D + 14, p.rx * 1.0, p.ry * 0.9); g.fill();
    if (sk) {
      var ha = -0.62, hx0 = p.cx + Math.cos(ha) * p.rx * 0.98, hy0 = p.cy + Math.sin(ha) * p.ry * 0.98, hl = ST.portrait ? 70 : 140;
      var hx1 = hx0 + Math.cos(ha) * hl, hy1 = hy0 + Math.sin(ha) * hl * 0.8;
      var hk = ST.portrait ? 0.7 : 1;
      g.strokeStyle = "rgba(20,10,5,.35)"; g.lineWidth = 24 * hk; g.lineCap = "round"; g.beginPath(); g.moveTo(hx0 + 8, hy0 + 14); g.lineTo(hx1 + 8, hy1 + 14); g.stroke();
      g.strokeStyle = "#1E1B1A"; g.lineWidth = 16 * hk; g.beginPath(); g.moveTo(hx0, hy0); g.lineTo(lerp(hx0, hx1, 0.42), lerp(hy0, hy1, 0.42)); g.stroke();
      g.strokeStyle = "rgba(255,255,255,.22)"; g.lineWidth = 3 * hk; g.beginPath(); g.moveTo(hx0, hy0 - 4 * hk); g.lineTo(lerp(hx0, hx1, 0.42), lerp(hy0, hy1, 0.42) - 4 * hk); g.stroke();
      var wg2 = g.createLinearGradient(0, hy1 - 14, 0, hy1 + 14); wg2.addColorStop(0, "#C98F52"); wg2.addColorStop(0.5, "#8A5A33"); wg2.addColorStop(1, "#5E3A1E");
      g.strokeStyle = wg2; g.lineWidth = 22 * hk; g.beginPath(); g.moveTo(lerp(hx0, hx1, 0.4), lerp(hy0, hy1, 0.4)); g.lineTo(hx1, hy1); g.stroke();
      g.strokeStyle = "#B8C0C6"; g.lineWidth = 24 * hk; g.lineCap = "butt"; g.beginPath(); g.moveTo(lerp(hx0, hx1, 0.38), lerp(hy0, hy1, 0.38)); g.lineTo(lerp(hx0, hx1, 0.43), lerp(hy0, hy1, 0.43)); g.stroke(); g.lineCap = "round";
      g.strokeStyle = "rgba(255,230,190,.4)"; g.lineWidth = 4 * hk; g.beginPath(); g.moveTo(lerp(hx0, hx1, 0.47), lerp(hy0, hy1, 0.47) - 6 * hk); g.lineTo(hx1 - 2, hy1 - 6 * hk); g.stroke();
      g.fillStyle = "#2B2624"; ell(g, lerp(hx0, hx1, 0.9), lerp(hy0, hy1, 0.9), 4.5 * hk, 4 * hk); g.fill();
      [-1, 1].forEach(function (sd) { var rx2 = hx0 - Math.sin(ha) * sd * 9 - Math.cos(ha) * 10, ry2 = hy0 + Math.cos(ha) * sd * 6 - Math.sin(ha) * 6; g.fillStyle = radial(g, rx2, ry2, 5, "#E9EEF1", "#6C757B"); ell(g, rx2, ry2, 4.5, 4); g.fill(); });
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
    drawInnerFood(g, s, sk);
    g.restore();
    /* لمعة الحافة */
    g.strokeStyle = sk ? "rgba(255,255,255,.18)" : "rgba(255,225,180,.75)"; g.lineWidth = 2;
    g.beginPath(); g.ellipse(p.cx, p.cy, p.rx - 2, p.ry - 2, 0, Math.PI * 1.05, Math.PI * 1.75); g.stroke();
    if (sk) { g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 3; g.beginPath(); g.ellipse(p.cx, p.cy, p.rx - 3, p.ry - 3, 0, Math.PI * 1.15, Math.PI * 1.45); g.stroke(); g.strokeStyle = "rgba(160,190,220,.25)"; g.lineWidth = 2; g.beginPath(); g.ellipse(p.cx, p.cy, p.rx - 4, p.ry - 4, 0, 0.2, 1.2); g.stroke(); }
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
    else if (a.cont === "jar") drawMayoJar(g, s);
  }
  /* برطمان مايونيز زجاجي مفتوح (يُغرف منه بالملعقة) */
  function drawMayoJar(g, s) {
    var w = s * 0.66, h = s * 0.62;
    g.fillStyle = "rgba(0,0,0,.12)"; ell(g, s * 0.04, h * 0.55, w * 0.62, s * 0.07); g.fill();
    rrect(g, -w / 2, -h * 0.34, w, h * 0.9, w * 0.18); g.fillStyle = "rgba(240,248,250,.65)"; g.fill();
    g.save(); rrect(g, -w / 2, -h * 0.34, w, h * 0.9, w * 0.18); g.clip(); g.fillStyle = "#FBF6E4"; g.fillRect(-w, -h * 0.2, w * 2, h); g.restore();
    g.fillStyle = "#FFFDF2"; ell(g, 0, -h * 0.2, w * 0.4, h * 0.09); g.fill();
    g.strokeStyle = "rgba(235,225,190,.9)"; g.lineWidth = Math.max(1.5, s * 0.02); g.beginPath(); g.arc(-w * 0.1, -h * 0.2, w * 0.14, 3.4, 5.6); g.stroke();
    g.strokeStyle = "rgba(120,140,150,.7)"; g.lineWidth = s * 0.02; rrect(g, -w / 2, -h * 0.34, w, h * 0.9, w * 0.18); g.stroke();
    g.fillStyle = "#4A86B8"; rrect(g, -w * 0.5, -h * 0.46, w, h * 0.16, 4); g.fill();
    gloss(g, -w * 0.28, h * 0.06, w * 0.07, h * 0.24, 0.6);
  }
  /* غرف المايونيز بالملعقة من البرطمان ووضعها كقطعة (دولوب) في وعاء الصلصة: غمس، رفع، نقل، إسقاط */
  function drawDollop(g, po, s) {
    var t = po.t, big = po.s, ix = s.cx + s.rx * 0.18, iy = s.cy - s.ry * 0.12, mv = easeInOut(clamp(t / 0.4, 0, 1));
    var jx = po.x + big * 0.8, jy = po.y + big * 0.3;
    var jarX = lerp(po.fx, jx, mv), jarY = lerp(po.fy, jy, mv) - Math.sin(mv * Math.PI) * 40;
    var pe = 1.7 + po.dur, fade = t > pe + 0.2 ? clamp(1 - (t - pe - 0.2) / 0.3, 0, 1) : 1;
    g.save(); g.globalAlpha = fade;
    g.save(); g.translate(jarX, jarY); drawMayoJar(g, big * 1.3); g.restore();
    var sc = ST.L.spoon ? ST.L.spoon.s : 1, ang = ST.portrait ? -0.75 : -0.95, sx, sy, loaded = false, q;
    var mouthY = jy - big * 0.14, dropT = 1.45;
    if (t >= 0.4) {
      if (t < 0.8) { q = easeInOut((t - 0.4) / 0.4); sx = jx + 10 * (1 - q); sy = lerp(jy - big * 0.95, mouthY, q); loaded = q > 0.85; }
      else if (t < dropT) { q = easeInOut((t - 0.8) / (dropT - 0.8)); sx = lerp(jx, ix, q); sy = lerp(mouthY, iy - 22, q) - Math.sin(q * Math.PI) * 34; loaded = true; }
      else { q = easeInOut(clamp((t - 1.9) / 0.5, 0, 1)); sx = ix + q * 40; sy = iy - 22 - q * 50; loaded = t < dropT + 0.3; }
      drawSpoon(g, sx, sy, ang, sc * 1.02, false, null);
      if (loaded) {
        var fall = t > dropT ? Math.pow(clamp((t - dropT) / 0.3, 0, 1), 2) : 0, bx = sx - 2, by = lerp(sy + 2, iy, fall);
        g.fillStyle = "rgba(60,40,10,.18)"; ell(g, bx + 2, by + 4, big * 0.17, big * 0.07); g.fill();
        g.fillStyle = radial(g, bx, by, big * 0.17, "#FFFFFA", "#EDE3C2", -big * 0.05, -big * 0.05); ell(g, bx, by, big * 0.17, big * 0.12 + (1 - fall) * big * 0.03); g.fill();
        g.fillStyle = "rgba(255,255,255,.9)"; ell(g, bx - big * 0.05, by - big * 0.04, big * 0.05, big * 0.025); g.fill();
      }
    }
    if (t > dropT + 0.3 && t < pe + 0.4) { /* الدولوب يستقر في الوعاء ثم ينفرد ويذوب في الصلصة */
      var k = clamp((t - dropT - 0.3) / (pe + 0.4 - dropT - 0.3), 0, 1), al = 1 - k * 0.85;
      g.globalAlpha = fade * al;
      g.fillStyle = "rgba(60,40,10,.15)"; ell(g, ix + 2, iy + 4, big * (0.2 + k * 0.1), big * (0.09 - k * 0.03)); g.fill();
      g.fillStyle = radial(g, ix, iy, big * 0.2, "#FFFFFA", "#EDE3C2", -big * 0.05, -big * 0.04); ell(g, ix, iy, big * (0.19 + k * 0.12), big * (0.12 - k * 0.05)); g.fill();
    }
    g.restore();
  }

  function drawPours(g) {
    var C = ST.R.cook, s = surf();
    if (isCrepe() && isSkillet() && crepeHasBatter(C)) drawCrepe(g, C); /* [SPLIT-COT] */
    C.pours.forEach(function (po) {
      if (po.a.dollop) { drawDollop(g, po, s); return; }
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
      else { g.scale(-1, 1); ST._pourLv = 1 - clamp((t - ps) / (pe - ps), 0, 1) * 0.85; drawContainer(g, po.a, po.s, tilt); ST._pourLv = null; }
      g.restore();
    });
  }
  function drawCellItem(g, a, x, y, s, alpha) {
    if (a.id === "filledTarts" && isOven()) { ovenTarts(g, x, y, s * 1.4, { done: 0 }, alpha); return; } /* [SPLIT-COT] القوالب نيئة قبل الخبز */
    if (a.id === "filledTarts") {
      var ttimg = getKSpr("tartTray");
      if (ttimg) {
        g.save(); g.globalAlpha = alpha;
        var tw = s * 1.4, th = tw * (ttimg.naturalHeight / ttimg.naturalWidth);
        g.drawImage(ttimg, x - tw / 2, y - th / 2, tw, th);
        g.restore();
        return;
      }
      g.save(); g.globalAlpha = alpha; g.translate(x, y);
      rrect(g, -s * 0.58, -s * 0.34, s * 1.16, s * 0.68, 8);
      g.fillStyle = "#5B646A"; g.fill();
      g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 1.5; g.stroke();
      [-0.33, 0, 0.33].forEach(function (ox) {
        g.fillStyle = "#C69034"; ell(g, ox * s, 0, s * 0.16, s * 0.14); g.fill();
        g.fillStyle = "#F5CC5C"; ell(g, ox * s, -1, s * 0.12, s * 0.1); g.fill();
      });
      g.restore();
      return;
    }
    g.save(); g.translate(x, y); if (alpha != null) g.globalAlpha = alpha;
    if (a.kind === "liquid") drawContainer(g, a, s, 0);
    else if (a.kind === "spice") drawSpiceJar(g, s * 0.95, a.powder, 0);
    else {
      drawDish(g, s * 0.52); bowlIn(g, 0, 0, s * 0.52);
      if (a.kind === "breast") { drawSpr(g, "breast", -s * 0.06, -s * 0.06, s * 0.62, -0.3); drawSpr(g, "breast", s * 0.08, s * 0.1, s * 0.62, 0.2); }
      else {
        var rr = seeded(a.id.length * 13 + a.n), cu = isUni(a.piece) && !a.sink && !a.melt, n = cu ? Math.min(a.n, 3) : Math.min(a.n, a.sink ? 16 : 6), ps = cu ? Math.min(pieceSize(a.piece) * 0.72, s * 0.52) : clamp((a.size || 20) * 0.8, 8, s * 0.42);
        if (a.melt) drawSpr(g, a.piece, 0, -2, s * 0.62, 0.1);
        else for (var i = 0; i < n; i++) drawSpr(g, a.piece, (rr() - 0.5) * s * 0.55, (rr() - 0.5) * s * 0.4, ps * (ST.portrait ? 0.85 : 1), rr() * TAU, a.caramel ? 0 : null);
      }
      g.restore();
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
      var lsz = ST.portrait ? (a.name.length > 11 ? 10.5 : 11.5) : (a.name.length > 11 ? 11.5 : 12.5);
      g.save(); g.direction = "rtl"; g.font = "700 " + lsz + "px " + FONT; var ltw = g.measureText(a.name).width + lsz * 1.1; g.restore();
      var lines = [a.name], lbg = used ? "rgba(74,124,89,.85)" : "rgba(44,34,30,.82)";
      if (ltw > c.w - 4) {
        var wds = a.name.split(" ");
        if (wds.length > 1) { var hf = Math.ceil(wds.length / 2); lines = [wds.slice(0, hf).join(" "), wds.slice(hf).join(" ")]; }
        else lsz = Math.max(9, lsz * (c.w - 4) / ltw);
      }
      if (!held) drawCellItem(g, a, c.x, c.y - c.h * (lines.length > 1 ? 0.2 : 0.12) + bob, s * (lines.length > 1 ? 0.88 : 1), used ? 0.32 : 1);
      var lyb = c.y + c.h / 2 - (ST.portrait ? 10 : 12);
      if (lines.length > 1) { label(g, lines[1], c.x, lyb, lsz, { bg: lbg, color: "#FAF6F0" }); label(g, lines[0], c.x, lyb - lsz * 1.75, lsz, { bg: lbg, color: "#FAF6F0" }); }
      else label(g, lines[0], c.x, lyb, lsz, { bg: lbg, color: "#FAF6F0" });
      if (used) checkBadge(g, c.x + c.w / 2 - 14, c.y - c.h / 2 + 14, 9);
      else if (a.washAdd) drawDrop(g, c.x + c.w / 2 - 14, c.y - c.h / 2 + 16, 7, isWashed(a.id));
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
      label(g, HN(i), lp.x, lp.y, ST.portrait ? 12 : 13, { bg: on ? (i === tg ? "#4A7C59" : "#D97736") : "rgba(250,246,240,.95)", color: on ? "#fff" : "#2C221E", border: i === tg && !on ? "#4A7C59" : null });
    }
    if (!ST.portrait) label(g, isOven() ? "حرارة الفرن" : "مفتاح النار", k.x, k.y - k.r * 2.55, 13, { bg: "rgba(44,34,30,.8)", color: "#FAF6F0" });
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
      label(g, "المكوّنات " + used + "/" + r.add.length, gg.x, gg.y + gg.r + 24, 12, { bg: "rgba(44,34,30,.85)", color: "#FAF6F0" });
      label(g, isOven() ? "حرارة الفرن: " + HN(r.heat) : isBain() ? "حمام مائي: " + HN(r.heat) : "المطلوب: " + HN(r.heat), gg.x, gg.y + gg.r + 48, 12, { bg: "rgba(74,124,89,.92)", color: "#fff" });
    }
  }
  /* وضع الملعقة وهي خاملة: داخل القدر/الوعاء/المقلاة (لا فوق مفتاح النار) */
  function spoonRest() {
    var L = ST.L.spoon, v = ST.r.vessel;
    if (v === "pot" || v === "bainmarie" || (v === "blender" && ST.R.cook.blended)) { var s = surf(); return { x: s.cx - s.rx * 0.2, y: s.cy + s.ry * 0.12, ang: 2.25, s: L.s, inV: true }; }
    if (v === "skillet") { var s2 = surf(); if (isCrepe() && (ST.R.cook.spread || 0) >= 0.85) { /* [SPLIT-COT] أداة الفرد بجانب المقلاة بعد الفرد لا فوق الكريب */ var pr = panRect() || s2; return { x: (pr.cx || s2.cx) - (pr.rx || s2.rx) * 1.45, y: (pr.cy || s2.cy) + (pr.ry || s2.ry) * 0.35, ang: 1.15, s: L.s, inV: false }; } return { x: s2.cx - s2.rx * 0.3, y: s2.cy + s2.ry * 0.1, ang: -0.6, s: L.s, inV: true }; }
    return { x: L.x, y: L.y, ang: L.ang, s: L.s, inV: false };
  }
  function spoonSeg() {
    var R = spoonRest(), len = 200 * R.s, da = ST.r.vessel === "skillet" ? R.ang : R.ang + Math.PI;
    return { x0: R.x, y0: R.y, x1: R.x + Math.cos(da) * len, y1: R.y + Math.sin(da) * len };
  }
  function drawSpoonTool(g) {
    var C = ST.R.cook, sp = C.spoon, L = ST.L.spoon, sk = ST.r.vessel === "skillet", cr = isCrepe();
    if (C.xf) return;
    if (sp.held) {
      var inPot = insidePot(sp.x, sp.y, 0.95);
      if (cr) {
        var s = surf(), ang = Math.atan2(sp.y - s.cy, sp.x - s.cx);
        drawCrepeSpreader(g, sp.x, sp.y, ang, L.s * 1.02);
      } else {
        var spx = sp.x, spy = sp.y, spo = !isSandwich() ? (potOpen() || null) : null;
        if (spo) { var qx = (spx - spo.cx) / (spo.rx * 0.9), qy = (spy - spo.cy) / (spo.ry * 0.9), ql = Math.hypot(qx, qy); if (ql > 1 && ql < 1.35) { spx = spo.cx + qx / ql * spo.rx * 0.9; spy = spo.cy + qy / ql * spo.ry * 0.9; } }
        if (ST.r.id === "caesar") drawWhisk(g, spx, spy, ST.portrait ? -0.75 : -0.95, L.s * 1.05); else drawSpoon(g, spx, spy, ST.portrait ? -0.75 : -0.95, L.s * 1.05, sk, isSandwich() ? (SW().load > 0.02 ? "rgba(196,158,72,.97)" : null) : (inPot && C.level > 0.05 && !sk ? rgba(C.col, 0.6) : null));
      }
    } else {
      var RS = spoonRest(), e = easeOut(sp.back), x = lerp(sp.x || RS.x, RS.x, e), y = lerp(sp.y || RS.y, RS.y, e);
      L = { x: RS.x, y: RS.y, ang: RS.ang, s: RS.s };
      if (!ST.portrait && !RS.inV) { g.fillStyle = "rgba(250,246,240,.9)"; ell(g, L.x, L.y + 2, 34, 26); g.fill(); g.strokeStyle = "rgba(74,124,89,.6)"; g.lineWidth = 2; ell(g, L.x, L.y + 2, 34, 26); g.stroke(); }
      if (cr) {
        drawCrepeSpreader(g, x, y, L.ang, L.s * 0.95);
        if (!ST.portrait) label(g, "أداة فرد الكريب", L.x, L.y + 44, 12, { bg: "rgba(44,34,30,.85)", color: "#fff" });
      } else {
        if (ST.r.id === "caesar") { drawWhisk(g, x, y, L.ang, L.s); if (!ST.portrait) label(g, "مضرب الخفق", L.x, L.y + 44, 12, { bg: "rgba(44,34,30,.85)", color: "#fff" }); } else drawSpoon(g, x, y, L.ang, L.s, sk);
      }
    }
  }
  function drawHints(g) {
    var C = ST.R.cook, L = ST.L, t = ST.t, pulse = 0.5 + 0.5 * Math.sin(t * 4), target = null, txt = "";
    if (ST.drag) return;
    if (isSandwich()) return;
    var anyUsed = ST.r.add.some(function (a) { return C.used[a.id]; });
    if (!anyUsed && ST._firstFree >= 0) { var c = L.cells[ST._firstFree]; target = { x: c.x, y: c.y - 6, r: 44 }; }
    else if (isBlender() && !C.blended && (r.add.every(function (a) { return C.used[a.id]; }))) { var bp = ST.L.pot; target = { x: bp.cx, y: bp.cy, r: 50 }; txt = ST.portrait ? "" : "اخلط"; }
    else if (ST.L.blender && ST.r.blend && !C.blended && (r.add.every(function (a) { return C.used[a.id]; }))) { target = { x: ST.L.blender.x, y: ST.L.blender.y, r: 46 }; txt = ST.portrait ? "" : "الخلاط"; }
    else if (ST.L.ovenBox && ST.r.ovenFinish && !C.inOven) { target = { x: ST.L.ovenBox.x + ST.L.ovenBox.w / 2, y: ST.L.ovenBox.y + ST.L.ovenBox.h / 2, r: 46 }; txt = ST.portrait ? "" : "إلى الفرن"; }
    else if (hasDial() && C.heat === 0 && anyUsed) { target = { x: L.knob.x, y: L.knob.y, r: L.knob.r * 1.5 }; }
    else if (!C.finished && C.turns < 1.2 && canStir() && (C.temp > 0.1 || r.cold) && !C.spoon.held) { target = { x: spoonRest().x + 20, y: spoonRest().y - 10, r: 46 }; txt = ST.portrait ? "" : (ST.r.id === "caesar" ? "اخفق بالمضرب" : "حرّك بالملعقة"); }
    if (target) {
      g.save(); g.strokeStyle = "rgba(217,119,54," + (0.45 + pulse * 0.5) + ")"; g.lineWidth = 3.5; g.setLineDash([8, 6]); g.lineDashOffset = -t * 30;
      ell(g, target.x, target.y, target.r + pulse * 6, target.r + pulse * 6); g.stroke(); g.restore();
      if (txt) label(g, txt, target.x, target.y + target.r + 22, 13, { bg: "#D97736", color: "#fff" });
    }
  }

  function startBlend() {
    var C = ST.R.cook, r = ST.r;
    if (C.blending || C.finished) return;
    if (!r.add.every(function (a) { return C.used[a.id]; })) { setTip(isBlender() || r.blendFirst ? "أضف كل المكوّنات إلى الخلاط أولاً ثم اخلط." : "أضف المكوّنات إلى القدر واتركها تنضج قليلاً قبل الخلط.", true); C.tipLock = 2; return; }
    if (r.blend && !r.blendFirst && C.done < 0.3) { setTip("اترك المكوّنات تنضج قليلاً في القدر قبل الخلط، كما في الكتاب.", true); C.tipLock = 2; return; }
    C.blending = true; C.blendT = 0; SFX.blip(); auInit();
    if (ST.L.blender && !isBlender()) { C.xf = { ph: "bring", t: 0 }; setTip("يُقرَّب الخلاط من القدر لنقل المحتوى إليه.", false); C.tipLock = 2; return; }
    setTip("يُخلط في الخلاط حتى يتجانس القوام…", false); C.tipLock = 1.5;
  }
  function drawXferStream(g, b, X) {
    var p = ST.L.pot, jj = blenderJar(b.x, b.y, b.s), jt = { x: jj.X(70), y: jj.Y(100) }, rim = { x: p.cx + (b.x < p.cx ? -1 : 1) * p.rx * 1.02, y: p.cy - p.ry * 0.25 };
    var to = X.ph === "to", a = to ? rim : jt, e = to ? jt : rim, k = clamp(X.t / 0.35, 0, 1) * clamp((2 - X.t) / 0.35 + 0.0, 0, 1);
    var C = ST.R.cook, mx = (a.x + e.x) / 2, my = Math.min(a.y, e.y) - 46, sc0 = jarMixColor();
    g.save(); g.globalAlpha = Math.max(0.15, k); g.lineCap = "round";
    g.strokeStyle = rgba(sc0, 0.95); g.lineWidth = 11; g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo(mx, my, e.x, e.y); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(a.x, a.y - 2); g.quadraticCurveTo(mx, my - 2, e.x, e.y - 2); g.stroke();
    g.fillStyle = rgba(sc0, 0.95);
    for (var i = 0; i < 6; i++) { var u = ((ST.t * 1.6 + i / 6) % 1), q = 1 - u, dx = q * q * a.x + 2 * q * u * mx + u * u * e.x, dy = q * q * a.y + 2 * q * u * my + u * u * e.y; ell(g, dx, dy, 4, 4.5); g.fill(); }
    g.restore();
    label(g, to ? "صبّ المحتوى في الخلاط" : "صبّ الخليط في القدر", mx, my - 12, 12.5, { bg: "#D97736", color: "#fff" });
  }
  /* ===== نقل محتوى القدر إلى الخلاط وإعادته: يُقرَّب برطمان كبير بجانب القدر، يُرفع القدر ويُمال فيُصبّ من حافته، ثم يُخلط، ثم يُرفع البرطمان ويُمال فيعود الخليط ===== */
  function sm(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function xfLayout() {
    var p = ST.L.pot, po = potOpen() || { cx: p.cx, cy: p.cy - p.ry * 0.2, rx: p.rx * 0.9, ry: p.ry * 0.75 }, im = getKSpr("copperPot");
    var pW = p.rx * 2.55, pH = pW * (im ? im.naturalHeight / im.naturalWidth : 0.68), bh = pH * 0.62, S = bh / 1.48, bw = bh * 0.51;
    var lift = ST.portrait ? 34 : 55, lipX = po.cx - po.rx * 0.98, lipY = po.cy - lift;
    var x = Math.max(bw * 0.5 + 4, lipX - bw * 0.22), y = lipY + bh * 0.2 + bh * 0.44;
    return { p: p, po: po, S: S, x: x, y: y, bh: bh, bw: bw };
  }
  function potXform() {
    var C = ST.R && ST.R.cook; if (!C || !C.xf || C.xf.ph !== "to" || isSkillet()) return null;
    var t = C.xf.t, r = sm(t / 0.6) * (1 - sm((t - 2.2) / 0.6)), po = potOpen(); if (!po) return null;
    return { px: po.cx - po.rx * 0.98, py: po.cy, a: 0.42 * r, lift: (ST.portrait ? 34 : 55) * r, r: r };
  }
  function xfStream(g, a, e, col, w) {
    var cx = lerp(a.x, e.x, 0.45), cy = Math.min(a.y, e.y) - 8;
    g.save(); g.lineCap = "round";
    g.strokeStyle = rgba(col, 0.96); g.lineWidth = w; g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo(cx, cy, e.x, e.y); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = Math.max(1.5, w * 0.22); g.beginPath(); g.moveTo(a.x, a.y - 1); g.quadraticCurveTo(cx, cy - 1, e.x, e.y - 1); g.stroke();
    g.fillStyle = rgba(col, 0.95); for (var i = 0; i < 3; i++) { var ph = (ST.t * 3 + i / 3) % 1; ell(g, e.x + (i - 1) * w * 0.6, e.y + ph * 6, w * 0.35, w * 0.3); g.fill(); }
    g.restore();
  }
  function drawXferScene(g, b) {
    var C = ST.R.cook, X = C.xf, Lx = xfLayout(), col = jarMixColor(), sc0 = mixc(contentColor(C), ST.r.tint, 0.4);
    var x = Lx.x, y = Lx.y, S = Lx.S;
    if (X.ph === "bring" || X.ph === "ret") { var e = sm(X.ph === "bring" ? X.t / 0.8 : 1 - X.t / 0.8); x = lerp(b.x, Lx.x, e); y = lerp(b.y, Lx.y, e); S = lerp(b.s, Lx.S, e); }
    var jj0 = blenderJar(x, y, S), mouth = { x: 2 * x - jj0.X(68), y: jj0.Y(36) };
    function mirrored(fn) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.translate(-x, 0); fn(); g.restore(); }
    if (X.ph === "bring" || X.ph === "ret" || X.ph === "to" || X.ph === "blend") {
      ST._noLid = X.ph === "to";
      mirrored(function () {
        drawBlenderUnit(g, x, y, S, X.ph === "blend", C.col, 0, X.ph === "blend", function (gg, jj) {
          if (X.ph === "to") drawJarFill(gg, jj, clamp((X.t - 0.6) / 1.6, 0, 1), "layers", 0);
          else if (X.ph === "blend") drawJarFill(gg, jj, 1, "swirl", clamp(X.t / 2.2, 0, 1));
          else if (X.ph === "ret") drawJarFill(gg, jj, 0.06, "mixed", 1);
        });
      });
      ST._noLid = false;
      if (X.ph === "to") {
        var pt0 = potXform();
        if (pt0 && X.t > 0.55 && X.t < 2.3) xfStream(g, { x: pt0.px - 2, y: pt0.py - pt0.lift + 2 }, { x: mouth.x, y: mouth.y + 16 }, sc0, ST.portrait ? 11 : 17);
        label(g, "صبّ القدر في الخلاط", Lx.po.cx - Lx.po.rx * 0.2, Lx.po.cy - Lx.po.ry - 70, 13, { bg: "#D97736", color: "#fff" });
      } else if (X.ph === "blend") label(g, "الخلط…", x, jj0.Y(0) - 14, 13, { bg: "#D97736", color: "#fff" });
      return;
    }
    /* back: يُفصل البرطمان عن قاعدة الخلاط ويُرفع ويُمال نحو القدر، والسائل يبقى أفقياً داخله وينخفض */
    var t = X.t, up = sm(t / 0.5), RM = 1.95, rot = RM * sm((t - 0.45) / 0.55) * (1 - sm((t - 2.3) / 0.5)), pour = clamp((t - 1.0) / 1.3, 0, 1);
    var k = S / 150, dx = 95 * k * up, dy = -95 * k * up, im = getKSpr("blender");
    var bh = S * 1.48, bw = bh * (im ? im.naturalWidth / im.naturalHeight : 0.51), oy = y - bh * 0.56, cut = 172;
    var spW = { x: 2 * x - jj0.X(8) + dx, y: jj0.Y(30) + dy };
    if (im) mirrored(function () { g.drawImage(im, 0, cut, im.naturalWidth, im.naturalHeight - cut, x - bw / 2, oy + cut / 300 * bh, bw, (300 - cut) / 300 * bh); });
    var T0 = g.getTransform();
    g.save();
    g.translate(spW.x, spW.y); g.rotate(rot); g.translate(-spW.x, -spW.y); g.translate(dx, dy);
    g.translate(x, 0); g.scale(-1, 1); g.translate(-x, 0);
    if (im) g.drawImage(im, 0, 29, im.naturalWidth, cut - 29, x - bw / 2, oy + 29 / 300 * bh, bw, (cut - 29) / 300 * bh);
    var co = Math.cos(rot), si = Math.sin(rot);
    function W(px, py) { var x1 = 2 * x - px + dx, y1 = py + dy, ux = x1 - spW.x, uy = y1 - spW.y; return { x: spW.x + ux * co - uy * si, y: spW.y + ux * si + uy * co }; }
    var maxY = -1e9, minY = 1e9; jj0.poly.forEach(function (q) { var w = W(q[0], q[1]); if (w.y > maxY) maxY = w.y; if (w.y < minY) minY = w.y; });
    var n = C.layers.length, tot = Math.min(0.8, 0.28 + 0.52 * n / Math.max(1, ST.r.add.length)), upTop = W(jj0.X(70), jj0.Y(160) - 128 * jj0.bh / 300 * tot).y;
    var lvlY = lerp(upTop, lerp(maxY, minY, 0.06 + 0.5 * (1 - pour)), sm(rot / RM));
    jarPath(g, jj0); g.clip();
    g.setTransform(T0);
    if (1 - pour > 0.02) { var lg = g.createLinearGradient(0, lvlY, 0, maxY); lg.addColorStop(0, rgba(shade(col, 0.1), 0.98)); lg.addColorStop(1, rgba(shade(col, -0.1), 1)); g.fillStyle = lg; g.fillRect(spW.x - S * 3, lvlY, S * 6, maxY - lvlY + 4); }
    g.restore();
    var poT = Lx.po;
    if (t > 0.95 && t < 2.35) xfStream(g, { x: spW.x + 2, y: spW.y + 2 }, { x: poT.cx - poT.rx * 0.35, y: poT.cy + poT.ry * 0.1 }, col, ST.portrait ? 11 : 17);
    label(g, "صبّ الخليط في القدر", poT.cx, poT.cy - poT.ry - 70, 13, { bg: "#D97736", color: "#fff" });
  }
  function drawSideTools(g) {
    var C = ST.R.cook, r = ST.r, L = ST.L, t = ST.t;
    if (L.blender) {
      var b = L.blender, ready = !C.blended && !C.blending && r.add.every(function (a) { return C.used[a.id]; }) && (r.blendFirst || C.done >= 0.3);
      if (ready) {
        var bp = 0.5 + 0.5 * Math.sin(t * 5);
        g.save();
        g.fillStyle = "rgba(217,119,54," + (0.14 + bp * 0.12) + ")";
        ell(g, b.x, b.y, b.s * 0.72, b.s * 0.85); g.fill();
        g.strokeStyle = "#D97736"; g.lineWidth = 3; g.setLineDash([8, 6]); g.lineDashOffset = -t * 36;
        ell(g, b.x, b.y, b.s * 0.72, b.s * 0.85); g.stroke();
        g.restore();
      }
      if (C.xf) { drawXferScene(g, b); return; }
      var xfl = C.xf ? (C.xf.ph === "to" ? 0.6 * clamp(C.xf.t / 2, 0, 1) : C.xf.ph === "blend" ? 0.6 : 0.6 * clamp(1 - C.xf.t / 2, 0, 1)) : (C.blended ? 0.1 : 0.04);
      drawBlenderUnit(g, b.x, b.y, b.s, !!(C.xf ? C.xf.ph === "blend" : C.blending), C.col, xfl, C.blending, function (gg, jj) {
        if (!C.xf) return;
        if (C.xf.ph === "to") drawJarFill(gg, jj, clamp(C.xf.t / 2, 0, 1), "layers", 0);
        else if (C.xf.ph === "blend") drawJarFill(gg, jj, 1, "swirl", clamp(C.xf.t / 2.2, 0, 1));
        else drawJarFill(gg, jj, clamp(1 - C.xf.t / 2, 0, 1), "mixed", 1);
      });
      if (C.xf && C.xf.ph !== "blend") drawXferStream(g, b, C.xf);
      label(g, C.blended ? "تم الخلط ✓" : (ready ? "اضغط للخلط" : "الخلاط"), b.x, b.y - b.s * 0.84, 12.5, { bg: C.blended ? "#4A7C59" : (ready ? "#D97736" : "rgba(44,34,30,.88)"), color: "#fff" });
    }
    if (L.ovenBox) {
      var o = L.ovenBox, lit = !!C.inOven;
      drawOvenHousing(g, o, lit || (C.temp > 0.2 && C.inOven), null);
      if (!C.inOven && r.ovenFinish) label(g, "إلى الفرن 180°", o.x + o.w / 2, o.y + o.h + 16, 12, { bg: "#D97736", color: "#fff" });
    }
  }
  function drawCook(g) {
    drawStove(g); drawPot(g); drawPours(g); drawTray(g); if (needsHeat()) { if (hasDial()) drawKnob(g); drawGauge(g); } drawSideTools(g); if (canStir()) drawSpoonTool(g); drawGuideCook(g);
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
    for (i = 0; i < L.cells.length; i++) { var c = L.cells[i]; if (Math.abs(p.x - c.x) < c.w / 2 && Math.abs(p.y - c.y) < c.h / 2) { if (C.used[ST.r.add[i].id]) return true; ST.drag = { kind: "tray", idx: i, sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false }; SFX.blip(); return true; } }
    if (L.blender && Math.hypot(p.x - L.blender.x, p.y - L.blender.y) < L.blender.s * 0.82) { startBlend(); return true; }
    if (isOven() && ovenDown(p)) return true; if (isCrepe() && crepeDown(p)) return true; /* [SPLIT-COT] */
    if (L.ovenBox && p.x > L.ovenBox.x && p.x < L.ovenBox.x + L.ovenBox.w && p.y > L.ovenBox.y && p.y < L.ovenBox.y + L.ovenBox.h) {
      if (!C.inOven) { C.inOven = true; SFX.blip(); setTip("إلى الفرن على حرارة 180 درجة لمدة 20–25 دقيقة حتى تنضج تماماً، كما في الكتاب.", false); C.tipLock = 3; }
      return true;
    }
    if (isBlender() && !C.blended && insidePot(p.x, p.y, 1.1)) { startBlend(); return true; }
    if (isSandwich()) {
      var sw0 = SW();
      if (sw0.closed && !sw0.cut && insidePot(p.x, p.y, 1.05) && segDist(p.x, p.y, spoonSeg()) >= 28) { ST.drag = { kind: "cut", sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false }; return true; }
    }
    if (isBoard() && !isSandwich() && insidePot(p.x, p.y, 1.05) && ST.r.add.every(function (a) { return C.used[a.id]; })) { C.turns += 1; C.done = Math.min(1, C.done + 0.35); SFX.blip(); return true; }
    if (hasDial()) {
      for (i = 0; i < 4; i++) { var lp = knobLabelPos(i); if (Math.abs(p.x - lp.x) < 34 && Math.abs(p.y - lp.y) < 16) { setHeat(i); return true; } }
      var k = L.knob; if (Math.hypot(p.x - k.x, p.y - k.y) < k.r * 1.35) { ST.drag = { kind: "knob", sx: p.x, sy: p.y, moved: false }; return true; }
    }
    if (ST.r.vessel === "skillet" && insidePot(p.x, p.y, 1.05)) {
      /* القلب له أولوية على الملعقة: على الهاتف تقع الملعقة فوق القطعة فتخطف اللمسة */
      var s1 = surf(), hit1 = null, bd = 1e9;
      C.fl.forEach(function (f) { if (f.type === "breast" && f.landed) { var pp = flPos(f, s1), dx = Math.abs(p.x - pp.x), dy = Math.abs(p.y - pp.y); if (dx < f.s * 0.62 + 6 && dy < f.s * 0.45 + 6 && dx + dy < bd) { bd = dx + dy; hit1 = f; } } });
      if (hit1) { ST.drag = { kind: "breast", f: hit1, sx: p.x, sy: p.y, moved: false }; return true; }
    }
    if (canStir() && segDist(p.x, p.y, spoonSeg()) < 28) { startSpoon(p); return true; }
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
    else if (d.kind === "cut") { d.x = p.x; d.y = p.y; }
    else if (d.kind === "spoon" && isSandwich()) { swSpoonMove(p); }
    else if (d.kind === "spoon") {
      C.spoon.x = p.x; C.spoon.y = p.y;
      var s = surf(), nx = (p.x - s.cx) / s.rx, ny = (p.y - s.cy) / s.ry, rr = Math.sqrt(nx * nx + ny * ny);
      var a = Math.atan2(ny, nx), da = a - d.pa; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU;
      var dtm = Math.max(1 / 240, (ST.now - d.lt) / 1000); d.lt = ST.now; d.pa = a;
      if (rr < 1.05 && rr > 0.1) {
        var inst = clamp(da / dtm, -14, 14) * (isSkillet() ? 0.4 : 1);
        C.omega = lerp(C.omega, clamp(inst * 0.7, -7, 7), 0.22);
        C.turns += Math.abs(da) / TAU;
        if (isCrepe() && (C.used.egg || C.used.milk || C.used.flour)) {
          C.spread = clamp((C.spread || 0) + Math.abs(da) / (TAU * 1.35), 0, 1);
        }
        if (Math.abs(inst) > 1.4) { SFX.swish(); if (Math.random() < 0.25 && (C.level > 0.05 || isCrepe())) ST.rings.push({ x: p.x, y: p.y, r: 4, max: 22, life: 0, dur: 0.5 }); }
      }
    }
  }
  function cookUp(p) {
    var d = ST.drag, C = ST.R.cook; if (!d) return;
    if (d.kind === "tray") { if (d.moved && insidePot(d.x, d.y, 1.05)) addItem(d.idx, d.x, d.y); else if (!d.moved) addItem(d.idx, null, null); }
    else if (d.kind === "knob") { if (!d.moved) setHeat((C.heat + 1) % 4); }
    else if (d.kind === "breast") { if (!d.moved && d.f.flipT < 0) { d.f.flipT = 0; C.flips++; SFX.flip(); } }
    else if (d.kind === "spoon") { C.spoon.held = false; C.spoon.back = 0; if (isSandwich()) SW().lastX = null; }
    else if (d.kind === "cut") { swCutEnd(d); }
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
    gBadge(g, ST.portrait ? "اسحب السكين هنا" : "اسحب السكين عبر الخط المضيء", sx, y1 + 22, GCOL.amber);
    ST.guide = { kind: "cut", slot: k, x: sx, y: bp.y };
  }

  /* --- المرحلة 2 --- */
  function guideBreastReady() {
    var C = ST.R.cook, s = surf(), out = null;
    C.fl.forEach(function (f) {
      if (out || f.type !== "breast" || !f.landed || f.flipT >= 0) return;
      var down = 1 - f.up;
      if (f.side[down] >= 0.9 && f.side[f.up] < 0.9) out = { f: f, p: flPos(f, s) };
    });
    return out;
  }
  function drawGuideCook(g) {
    var C = ST.R.cook, r = ST.r, L = ST.L, p = L.pot, sk = r.vessel === "skillet";
    ST.guide = { kind: "none" };
    if (ST.drag && (ST.drag.moved || ST.drag.kind === "spoon")) { ST.guide = { kind: "busy" }; return; }
    if (C.xf) { ST.guide = { kind: "busy" }; return; }
    if (C.finished) { ST.guide = { kind: "next" }; return; }
    if (isOven() && ovenGuide(g)) return; if (isCrepe() && crepeGuide(g)) return; /* [SPLIT-COT] */
    if (isSandwich()) { swGuide(g); return; }
    var tg = butterPhase() ? 0 : heatTarget(), anyUsed = r.add.some(function (a) { return C.used[a.id]; });
    var nextIdx = -1; for (var i = 0; i < r.add.length; i++) if (!C.used[r.add[i].id] && !(r.add[i].washAdd && !isWashed(r.add[i].id))) { nextIdx = i; break; }
    var br = sk ? guideBreastReady() : null;
    if (br) {
      var f = br.f, q = br.p, w = f.s * 0.42, top = q.y - f.s * 0.3;
      g.save(); g.lineCap = "round"; g.shadowColor = GCOL.amberGlow; g.shadowBlur = 14;
      g.strokeStyle = "rgba(255,246,226,.7)"; g.lineWidth = 10; g.beginPath(); g.ellipse(q.x, top, w, w * 0.55, 0, Math.PI, TAU); g.stroke();
      g.setLineDash([11, 8]); g.lineDashOffset = -ST.t * 40; g.strokeStyle = GCOL.amber; g.lineWidth = 5; g.stroke(); g.setLineDash([]); g.restore();
      gArrowHead(g, q.x + w, top + 2, 0.15, 1, 18, GCOL.amber);
      gRing(g, q.x, q.y, f.s * 0.5, f.s * 0.34, GCOL.amber, GCOL.amberGlow);
      gBadge(g, "اقلب", q.x, top - w * 0.55 - 18, GCOL.amber);
      ST.guide = { kind: "flip", x: q.x, y: q.y };
      return;
    }
    if (C.heat !== tg && (anyUsed || C.heat > 0) && hasDial()) {
      var lp = knobLabelPos(tg), k = L.knob, vx = lp.x - k.x, vy = lp.y - k.y, vl = Math.hypot(vx, vy) || 1;
      g.save(); g.font = "800 " + (ST.portrait ? 12 : 13) + "px " + FONT; var tw = g.measureText(HN(tg)).width + 18; g.restore();
      var col = C.heat === 0 ? GCOL.amber : GCOL.green, glow = C.heat === 0 ? GCOL.amberGlow : GCOL.greenGlow;
      gRoundRing(g, lp.x, lp.y, tw, ST.portrait ? 21 : 23, col, glow);
      var ux = -vx / vl, uy = -vy / vl;
      gBounce(g, lp.x - ux * (tw / 2 + 4), lp.y - uy * 14, ux, uy, col, ST.portrait ? 26 : 34);
      if (!ST.portrait) gBadge(g, C.heat === 0 ? "أشعل النار: " + HN(tg) : "اضبط النار: " + HN(tg), k.x, k.y + k.r * 2.55, col);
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
    if (L.blender && r.blend && !C.blended && !C.blending && C.done >= 0.3) {
      gRing(g, L.blender.x, L.blender.y, L.blender.s * 0.72, L.blender.s * 0.85, GCOL.amber, GCOL.amberGlow);
      gBadge(g, "اضغط على الخلاط للخلط", L.blender.x, L.blender.y + L.blender.s * 0.9, GCOL.amber);
      ST.guide = { kind: "blend", x: L.blender.x, y: L.blender.y };
      return;
    }
    if (isBlender() && !C.blended && !C.blending) {
      gRing(g, p.cx, p.cy, p.rx * 0.85, p.ry * 0.95, GCOL.amber, GCOL.amberGlow);
      gBadge(g, "اضغط على الخلاط للخلط", p.cx, Math.max(22, p.cy + 20 - Math.max(p.rx, p.ry) * 1.35 * 1.48 * 0.56 - 24), GCOL.amber);
      ST.guide = { kind: "blend", x: p.cx, y: p.cy };
      return;
    }
    if (L.ovenBox && r.ovenFinish && !C.inOven && C.done >= 0.6) {
      gRoundRing(g, L.ovenBox.x + L.ovenBox.w / 2, L.ovenBox.y + L.ovenBox.h / 2, L.ovenBox.w + 8, L.ovenBox.h + 8, GCOL.amber, GCOL.amberGlow);
      gBadge(g, "انقل الصدور للفرن 180°", L.ovenBox.x + L.ovenBox.w / 2, L.ovenBox.y + L.ovenBox.h + 26, GCOL.amber);
      ST.guide = { kind: "oven", x: L.ovenBox.x + L.ovenBox.w / 2, y: L.ovenBox.y + L.ovenBox.h / 2 };
      return;
    }
    if (isCrepe() && (C.spread || 0) < 0.85) {
      var sc = surf(), headc = gSwirl(g, sc.cx, sc.cy, sc.rx * 0.55, sc.ry * 0.55, GCOL.amber, GCOL.amberGlow);
      g.save(); g.globalAlpha = 0.65; drawCrepeSpreader(g, headc.x, headc.y, Math.atan2(headc.y - sc.cy, headc.x - sc.cx), ST.L.spoon.s * 0.82); g.restore();
      var sgc = spoonSeg(); gRing(g, lerp(sgc.x0, sgc.x1, 0.35), lerp(sgc.y0, sgc.y1, 0.35), 36, 28, GCOL.amber, GCOL.amberGlow);
      gBadge(g, "افرد الكريب بأداة الفرد", sc.cx, sc.cy - sc.ry * 0.98, GCOL.amber);
      ST.guide = { kind: "spread" };
      return;
    }
    if (!sk && canStir()) {
      var s = surf(), head = gSwirl(g, s.cx, s.cy, s.rx * 0.55, s.ry * 0.55, GCOL.green, GCOL.greenGlow);
      g.save(); g.globalAlpha = 0.55; drawSpoon(g, head.x, head.y, (ST.portrait ? -0.75 : -0.95), ST.L.spoon.s * 0.8, false, null); g.restore();
      var sg = spoonSeg(); gRing(g, lerp(sg.x0, sg.x1, 0.35), lerp(sg.y0, sg.y1, 0.35), 34, 26, GCOL.green, GCOL.greenGlow);
      gBadge(g, "حرّك بحركة دائرية", s.cx, s.cy - s.ry * 0.95, GCOL.green);
      ST.guide = { kind: "stir" };
      return;
    }
    ST.guide = { kind: "wait" };
  }

  /* --- المرحلة 3 --- */
  function drawGuideServe(g) {
    var S = ST.R.serve, L = ST.L;
    var ni = S ? nextGarnIdx() : -1;
    if (!S || ni < 0) { ST.guide = { kind: "done" }; return; }
    if (ST.drag && ST.drag.moved) { ST.guide = { kind: "busy" }; return; }
    var c = L.gcells[ni], d = L.dish;
    gRoundRing(g, c.x, c.y, c.w - 4, c.h - 4, GCOL.amber, GCOL.amberGlow);
    gArc(g, c.x - c.w * 0.45, c.y - c.h * 0.15, d.cx + d.rx * 0.2, d.cy - d.ry * 0.1, ST.portrait ? 0.3 : 0.25, GCOL.amber, GCOL.amberGlow);
    /* الشارة تُوضع فوق خانات التزيين (لا فوق الطبق/الإبريق ولا فوق الخانات الأخرى كي لا تغطّيها) */
    var gbx = clamp(c.x, 78, Math.max(78, ST.W - 78)), gby = Math.max(22, c.y - c.h / 2 - (ST.portrait ? 44 : 50));
    gBadge(g, "زيّن الطبق", gbx, gby, GCOL.amber);
    ST.guide = { kind: "garnish", id: ST.r.garnish[ni].id };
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
    if (ST.r.id === "juice") return { cx: d.cx, cy: d.cy + d.ry * 0.72 - d.ry * 1.25 * 0.82, rx: d.rx * 0.15, ry: d.ry * 0.06 };
    return { cx: d.cx, cy: d.cy + (bowl ? 6 : 2), rx: d.rx * (bowl ? 0.74 : 0.7), ry: d.ry * (bowl ? 0.7 : 0.66) };
  }
  /* ================= رسومات احترافية واقعية لكل وصفة من الـ 25 ================= */
  function drawRealisticDishArt(g, r, w, ps, res, forCard) {
    var cx = w.cx, cy = w.cy, rx = w.rx, ry = w.ry, id = r.id, rr, q;
    /* ظل الطبق/الوعاء */
    if (!forCard) {
      g.fillStyle = "rgba(30,15,5,.28)"; ell(g, cx + 8, cy + 14, rx * 1.38, ry * 1.42); g.fill();
    }
    /* عصير البرتقال والجزر والزنجبيل في الكأس (للبطاقة الرئيسية) */
    if (id === "juice") {
      var col = [248, 134, 28], gw = rx * 0.92, gh = ry * 1.55, gy = cy + ry * 0.78;
      /* شريحة برتقال على حافة الكأس */
      g.save(); g.translate(cx + gw * 0.45, gy - gh + 2); g.rotate(0.25);
      g.fillStyle = "#F28518"; ell(g, 0, 0, gw * 0.34, gw * 0.34); g.fill();
      g.fillStyle = "#FFE5A8"; ell(g, 0, 0, gw * 0.29, gw * 0.29); g.fill();
      g.fillStyle = "#FA9B24"; ell(g, 0, 0, gw * 0.25, gw * 0.25); g.fill();
      g.strokeStyle = "#FFE5A8"; g.lineWidth = 1.4;
      for (q = 0; q < 8; q++) { var oa = q * TAU / 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(oa) * gw * 0.26, Math.sin(oa) * gw * 0.26); g.stroke(); }
      g.restore();
      drawGlass(g, cx, gy, gw, gh, 0.84, col, null);
      /* مكعبات ثلج شفافة */
      g.save();
      g.fillStyle = "rgba(255,255,255,.45)"; g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 1.2;
      rrect(g, cx - gw * 0.26, gy - gh * 0.72, gw * 0.24, gw * 0.22, 4); g.fill(); g.stroke();
      rrect(g, cx + gw * 0.04, gy - gh * 0.64, gw * 0.22, gw * 0.2, 4); g.fill(); g.stroke();
      /* ورقة نعناع */
      g.fillStyle = "#3E8E41"; ell(g, cx - gw * 0.14, gy - gh * 0.86, gw * 0.16, gw * 0.09); g.fill();
      g.restore();
      return;
    }

    var isBowl = r.dish === "bowl";
    var isSauce = id.indexOf("Sauce") >= 0 || id === "bechamel" || id === "caesar";
    /* قاعدة الصحن أو الوعاء الخزفي */
    var prx = forCard ? rx * 1.15 : rx * 1.38, pry = forCard ? ry * 1.12 : ry * 1.42;
    if (forCard) { g.fillStyle = "rgba(35,18,8,.16)"; ell(g, cx + 3, cy + 6, prx, pry); g.fill(); }
    var pg = g.createRadialGradient(cx - prx * 0.3, cy - pry * 0.35, prx * 0.08, cx, cy, prx);
    pg.addColorStop(0, "#FFFFFF"); pg.addColorStop(0.72, "#F6F0E6"); pg.addColorStop(1, "#DDD0BE");
    g.fillStyle = pg; ell(g, cx, cy, prx, pry); g.fill();
    g.strokeStyle = "#D97736"; g.lineWidth = forCard ? 2 : 3; ell(g, cx, cy, prx * 0.93, pry * 0.93); g.stroke();
    g.strokeStyle = "rgba(74,124,89,.48)"; g.lineWidth = forCard ? 1 : 1.5; ell(g, cx, cy, prx * 0.89, pry * 0.89); g.stroke();

    if (id === "fruitSalad") {
      /* سلطة الفواكه: قطع فواكه طازجة زاهية ومرتبة (فراولة، كيوي، برتقال، موز، تفاح، عنب، نعناع) بدون حركة أو سباحة */
      g.save(); ell(g, cx, cy, rx, ry); g.clip();
      g.fillStyle = "#FFF7E2"; ell(g, cx, cy, rx, ry); g.fill();
      /* وعاء زجاجي شفاف مليء بمكعبات الفاكهة الصغيرة كما في صورة الكتاب */
      g.fillStyle = radial(g, cx, cy, rx, "#F4FAFB", "#CFE3E8", -rx * 0.2, -ry * 0.2); ell(g, cx, cy, rx, ry); g.fill();
      rr = seeded(56);
      var cubeCols = [["#F2E6A8", "#D8C671"], ["#E9D3B4", "#C9332E"], ["#F8A23A", "#D97A12"], ["#E4C86C", "#B99A3A"], ["#8CC63F", "#5E9A22"], ["#F26A6A", "#C23A3A"]];
      for (q = 0; q < 70; q++) {
        var fa = rr() * TAU, fr = Math.sqrt(rr()) * 0.92, fs = Math.min(rx, ry) * (0.11 + rr() * 0.04), cc = cubeCols[q % cubeCols.length];
        g.save(); g.translate(cx + Math.cos(fa) * fr * rx, cy + Math.sin(fa) * fr * ry); g.rotate(rr() * TAU);
        g.fillStyle = cc[1]; rrect(g, -fs, -fs, fs * 2, fs * 2, fs * 0.28); g.fill();
        g.fillStyle = cc[0]; rrect(g, -fs * 0.8, -fs * 0.8, fs * 1.6, fs * 1.6, fs * 0.22); g.fill();
        g.restore();
      }
      /* شرائح برتقال وتفاح */
      var layout = [
        { k: "orange", x: -0.45, y: -0.35, s: 0.3, a: 0.3 }, { k: "orange", x: 0.42, y: 0.25, s: 0.28, a: -0.5 },
        { k: "kiwi", x: 0.35, y: -0.36, s: 0.26, a: 0.2 }, { k: "kiwi", x: -0.48, y: 0.22, s: 0.25, a: -0.2 },
        { k: "apple", x: -0.05, y: -0.44, s: 0.26, a: 0.1 }, { k: "apple", x: 0.12, y: 0.44, s: 0.26, a: 2.8 },
        { k: "banana", x: -0.22, y: 0.02, s: 0.22, a: 0 }, { k: "banana", x: 0.24, y: -0.02, s: 0.22, a: 0 }, { k: "banana", x: -0.06, y: 0.34, s: 0.21, a: 0 },
        { k: "straw", x: -0.18, y: -0.22, s: 0.23, a: -0.4 }, { k: "straw", x: 0.32, y: 0.02, s: 0.23, a: 0.5 }, { k: "straw", x: -0.28, y: 0.36, s: 0.22, a: 0.2 }, { k: "straw", x: 0.06, y: -0.04, s: 0.25, a: -0.15 },
        { k: "grape", x: 0.08, y: -0.24, s: 0.14, a: 0 }, { k: "grape", x: -0.38, y: -0.08, s: 0.14, a: 0 }, { k: "grape", x: 0.14, y: 0.2, s: 0.14, a: 0 }, { k: "grape", x: -0.12, y: 0.18, s: 0.13, a: 0 }
      ];
      layout.forEach(function (it) {
        var ix = cx + it.x * rx, iy = cy + it.y * ry, isz = Math.min(rx, ry) * it.s;
        g.save(); g.translate(ix, iy); g.rotate(it.a);
        if (it.k === "kiwi") {
          g.fillStyle = "#79B53B"; ell(g, 0, 0, isz, isz * 0.9); g.fill();
          g.fillStyle = "#DDF0B0"; ell(g, 0, 0, isz * 0.45, isz * 0.4); g.fill();
          g.fillStyle = "#2A241E";
          for (q = 0; q < 8; q++) { var ka = q * TAU / 8; ell(g, Math.cos(ka) * isz * 0.62, Math.sin(ka) * isz * 0.54, isz * 0.07, isz * 0.05); g.fill(); }
        } else if (it.k === "orange") {
          g.fillStyle = "#F58A1F"; g.beginPath(); g.arc(0, 0, isz, 0, Math.PI); g.closePath(); g.fill();
          g.fillStyle = "#FFB444"; g.beginPath(); g.arc(0, 0, isz * 0.84, 0, Math.PI); g.closePath(); g.fill();
          g.strokeStyle = "#FFF0C8"; g.lineWidth = 1.5;
          for (q = 1; q <= 3; q++) { var oa2 = q * Math.PI / 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(oa2) * isz * 0.84, Math.sin(oa2) * isz * 0.84); g.stroke(); }
        } else if (it.k === "straw") {
          g.fillStyle = "#E0313A"; g.beginPath(); g.moveTo(0, isz * 0.95); g.bezierCurveTo(-isz * 0.95, isz * 0.2, -isz * 0.85, -isz * 0.85, 0, -isz * 0.72); g.bezierCurveTo(isz * 0.85, -isz * 0.85, isz * 0.95, isz * 0.2, 0, isz * 0.95); g.fill();
          g.fillStyle = "#FF8FA0"; ell(g, 0, -isz * 0.1, isz * 0.42, isz * 0.48); g.fill();
          g.fillStyle = "#F7E28B";
          for (q = -2; q <= 2; q++) { ell(g, q * isz * 0.22, (Math.abs(q) % 2 ? 0.15 : -0.12) * isz, isz * 0.06, isz * 0.09); g.fill(); }
        } else if (it.k === "banana") {
          g.fillStyle = "#F8E7A2"; ell(g, 0, 0, isz, isz * 0.86); g.fill();
          g.strokeStyle = "#DEC264"; g.lineWidth = 1.8; ell(g, 0, 0, isz, isz * 0.86); g.stroke();
          g.fillStyle = "rgba(180,145,70,.38)"; ell(g, -isz * 0.18, 0, isz * 0.1, isz * 0.1); ell(g, isz * 0.18, 0, isz * 0.1, isz * 0.1); ell(g, 0, isz * 0.18, isz * 0.1, isz * 0.1); g.fill();
        } else if (it.k === "apple") {
          g.fillStyle = "#D43838"; g.beginPath(); g.arc(0, 0, isz, -0.1, Math.PI + 0.1); g.closePath(); g.fill();
          g.fillStyle = "#FFF5D4"; g.beginPath(); g.arc(0, -isz * 0.05, isz * 0.84, 0, Math.PI); g.closePath(); g.fill();
        } else if (it.k === "grape") {
          g.fillStyle = radial(g, 0, 0, isz, "#9B59B6", "#4A235A", -isz * 0.3, -isz * 0.3); ell(g, 0, 0, isz, isz * 0.88); g.fill();
          gloss(g, -isz * 0.3, -isz * 0.28, isz * 0.25, isz * 0.14, 0.55);
        }
        g.restore();
      });
      /* أوراق نعناع خضراء بالوسط */
      g.fillStyle = "#3A8D40";
      [-0.4, 0.45].forEach(function (ma) { g.save(); g.translate(cx, cy - ry * 0.05); g.rotate(ma); ell(g, rx * 0.12, 0, rx * 0.14, ry * 0.08); g.fill(); g.restore(); });
      g.restore();
      g.strokeStyle = "rgba(110,165,185,.85)"; g.lineWidth = 5; ell(g, cx, cy, rx, ry); g.stroke();
      g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, rx * 0.93, ry * 0.93, 0, 3.5, 4.5); g.stroke();
    } else if (id === "greenSalad") {
      /* السلطة الخضراء: أوراق خس طازجة مموجة + شرائح خيار + قطع طماطم حمراء + فلفل أخضر بدون أي دوران أو سباحة */
      g.save(); ell(g, cx, cy, rx, ry); g.clip();
      g.fillStyle = "#529B3F"; ell(g, cx, cy, rx, ry); g.fill();
      rr = seeded(570);
      for (q = 0; q < 22; q++) {
        var la = (q / 22) * TAU + rr() * 0.2, lr = 0.25 + (q % 3) * 0.26;
        g.fillStyle = q % 2 ? "#7AC454" : "#448B36";
        g.save(); g.translate(cx + Math.cos(la) * lr * rx, cy + Math.sin(la) * lr * ry); g.rotate(la);
        ell(g, 0, 0, rx * 0.32, ry * 0.22); g.fill();
        g.strokeStyle = "rgba(220,248,190,.4)"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-rx * 0.2, 0); g.lineTo(rx * 0.2, 0); g.stroke();
        g.restore();
      }
      /* شرائح خيار */
      [[-0.42, -0.24], [0.38, -0.28], [-0.36, 0.3], [0.42, 0.24], [0.02, -0.44], [-0.04, 0.42]].forEach(function (cp) {
        var x = cx + cp[0] * rx, y = cy + cp[1] * ry, cr = Math.min(rx, ry) * 0.22;
        g.fillStyle = "#2F7A32"; ell(g, x, y, cr, cr * 0.88); g.fill();
        g.fillStyle = "#C8EBB4"; ell(g, x, y, cr * 0.8, cr * 0.7); g.fill();
        g.fillStyle = "#E6F8D8"; ell(g, x, y, cr * 0.42, cr * 0.36); g.fill();
      });
      /* قطع طماطم حمراء */
      [[-0.18, -0.18], [0.22, -0.06], [-0.14, 0.22], [0.18, 0.28], [0.0, 0.02]].forEach(function (tp, ti) {
        var x = cx + tp[0] * rx, y = cy + tp[1] * ry, tr = Math.min(rx, ry) * 0.22;
        g.save(); g.translate(x, y); g.rotate(ti * 1.1);
        g.fillStyle = "#D93226"; g.beginPath(); g.arc(0, 0, tr, 0, Math.PI); g.closePath(); g.fill();
        g.fillStyle = "#F56558"; g.beginPath(); g.arc(0, 0, tr * 0.76, 0, Math.PI); g.closePath(); g.fill();
        g.fillStyle = "#FCE39A"; ell(g, -tr * 0.25, tr * 0.3, tr * 0.08, tr * 0.06); ell(g, tr * 0.22, tr * 0.32, tr * 0.08, tr * 0.06); g.fill();
        g.restore();
      });
      /* حلقات فلفل أخضر */
      [[-0.28, 0.06], [0.14, -0.3], [0.02, 0.2]].forEach(function (pp) {
        g.strokeStyle = "#2E8B3C"; g.lineWidth = Math.max(3, rx * 0.045);
        ell(g, cx + pp[0] * rx, cy + pp[1] * ry, rx * 0.14, ry * 0.11); g.stroke();
      });
      g.restore();
      g.strokeStyle = "rgba(74,124,89,.48)"; g.lineWidth = 2; ell(g, cx, cy, rx, ry); g.stroke();
    } else if (id === "foulSandwich") {
      /* شطيرة الفول بالخضروات المشوية: نصفي شطيرة محمّصة مقطوعة بشكل مائل تُظهر طبقات الفول والباذنجان والكوسا والخس */
      [-1, 1].forEach(function (sd, idx) {
        g.save();
        g.translate(cx + sd * rx * 0.16, cy + (idx ? ry * 0.24 : -ry * 0.24));
        g.rotate(idx ? 0.08 : -0.1);
        var sw = rx * 1.28, sh = ry * 0.56;
        g.fillStyle = "rgba(40,20,5,.2)"; rrect(g, -sw / 2 + 4, -sh / 2 + 7, sw, sh, 16); g.fill();
        /* شريحة الخبز السفلية */
        g.fillStyle = "#B97D38"; rrect(g, -sw / 2, -sh / 2 + 6, sw, sh * 0.85, 14); g.fill();
        /* طبقة خس أخضر بارزة */
        g.fillStyle = "#5AA43A"; rrect(g, -sw / 2 + 4, -sh / 2, sw - 8, sh * 0.72, 12); g.fill();
        /* طبقة الفول المهروس */
        g.fillStyle = "#A47B46"; rrect(g, -sw / 2 + 10, -sh / 2 - 2, sw - 20, sh * 0.55, 10); g.fill();
        /* باذنجان وكوسا مشوية */
        g.fillStyle = "#4F2B47"; ell(g, -sw * 0.22, -sh * 0.12, sw * 0.15, sh * 0.22); g.fill();
        g.fillStyle = "#84BA4C"; ell(g, sw * 0.22, -sh * 0.12, sw * 0.14, sh * 0.2); g.fill();
        /* شريحة الخبز العلوية المحمّصة مع علامات الشواء */
        var bg = g.createLinearGradient(0, -sh / 2 - 12, 0, sh * 0.35);
        bg.addColorStop(0, "#F6DA9D"); bg.addColorStop(0.65, "#E0AE5C"); bg.addColorStop(1, "#BA8034");
        g.fillStyle = bg; rrect(g, -sw / 2 + 3, -sh / 2 - 10, sw - 6, sh * 0.78, 15); g.fill();
        g.strokeStyle = "#986324"; g.lineWidth = 2; rrect(g, -sw / 2 + 3, -sh / 2 - 10, sw - 6, sh * 0.78, 15); g.stroke();
        g.strokeStyle = "rgba(128,68,20,.42)"; g.lineWidth = Math.max(2, sw * 0.022);
        for (var gl = -2; gl <= 2; gl++) { g.beginPath(); g.moveTo(gl * sw * 0.16 - 8, -sh * 0.42); g.lineTo(gl * sw * 0.16 + 8, sh * 0.12); g.stroke(); }
        g.restore();
      });
    } else if (id === "kofta") {
      /* كرات الكفتة بصلصة الطماطم الحمراء الغنية مع بقدونس */
      g.save(); ell(g, cx, cy, rx * 0.96, ry * 0.92); g.clip();
      var kg = g.createRadialGradient(cx - rx * 0.2, cy - ry * 0.25, rx * 0.1, cx, cy, rx);
      kg.addColorStop(0, "#DC4A2E"); kg.addColorStop(0.68, "#AD2C18"); kg.addColorStop(1, "#7A1B0E");
      g.fillStyle = kg; ell(g, cx, cy, rx * 0.95, ry * 0.9); g.fill();
      var kpos = [[-0.4, -0.26], [0.05, -0.34], [0.42, -0.14], [-0.42, 0.22], [0.0, 0.04], [0.38, 0.28], [-0.06, 0.42]];
      var mr = Math.min(rx, ry) * 0.25;
      kpos.forEach(function (kp) {
        var kx = cx + kp[0] * rx, ky = cy + kp[1] * ry;
        g.fillStyle = "rgba(50,12,4,.35)"; ell(g, kx + 3, ky + 6, mr * 1.05, mr * 0.82); g.fill();
        g.fillStyle = radial(g, kx, ky, mr, "#A05E34", "#4D2612", -mr * 0.3, -mr * 0.35);
        ell(g, kx, ky, mr, mr * 0.88); g.fill();
        /* لمعة صلصة فوق كل كرة كفتة */
        g.fillStyle = "rgba(218,62,36,.45)"; ell(g, kx, ky - mr * 0.12, mr * 0.55, mr * 0.28); g.fill();
        gloss(g, kx - mr * 0.28, ky - mr * 0.3, mr * 0.26, mr * 0.12, 0.45);
      });
      /* أوراق بقدونس خضراء طازجة */
      g.fillStyle = "#3C8F3F";
      [[-0.18, -0.12], [0.22, -0.22], [0.16, 0.18], [-0.22, 0.28]].forEach(function (lp) {
        ell(g, cx + lp[0] * rx, cy + lp[1] * ry, rx * 0.07, ry * 0.045); g.fill();
      });
      g.restore();
    } else if (id === "chicken") {
      /* صدور محشية ملفوفة ومقطوعة شرائح: الحشوة الحلزونية ظاهرة، والأرز والخضار الجانبية تظهر إذا أضافها الطالب كما في الكتاب */
      var chG = (ST.R && ST.R.serve && ST.R.serve.garn) || {};
      var Rmin = Math.min(rx, ry);
      if (chG.rice) {
        var rcx = cx + rx * 0.42, rcy = cy - ry * 0.22, rrx = rx * 0.46, rry = ry * 0.42;
        g.fillStyle = "rgba(60,40,10,.2)"; ell(g, rcx + 4, rcy + 8, rrx, rry); g.fill();
        g.fillStyle = radial(g, rcx - rrx * 0.2, rcy - rry * 0.3, rrx, "#FFFDF6", "#E4D8B8", -rrx * 0.2, -rry * 0.25); ell(g, rcx, rcy, rrx, rry); g.fill();
        rr = seeded(66); g.fillStyle = "rgba(214,198,150,.7)";
        for (q = 0; q < 70; q++) {
          var ra = rr() * TAU, rd = Math.sqrt(rr()) * 0.88;
          g.save(); g.translate(rcx + Math.cos(ra) * rd * rrx, rcy + Math.sin(ra) * rd * rry); g.rotate(rr() * TAU);
          ell(g, 0, 0, 6.2, 2.1); g.fill(); g.restore();
        }
      }
      if (chG.parsley2) {
        /* حزم هليون/فاصوليا خضراء + جزر كطبق الكتاب */
        [[0.22, 0.48, -0.55], [0.34, 0.52, -0.4], [0.28, 0.44, -0.7], [0.4, 0.46, -0.3]].forEach(function (vp, vi) {
          g.save(); g.translate(cx + vp[0] * rx, cy + vp[1] * ry); g.rotate(vp[2]);
          g.fillStyle = vi % 2 ? "#3E8B3B" : "#5AAA44"; rrect(g, -rx * 0.22, -ry * 0.035, rx * 0.44, ry * 0.07, ry * 0.03); g.fill();
          g.fillStyle = "#2F6B2A"; ell(g, rx * 0.2, 0, ry * 0.04, ry * 0.04); g.fill();
          g.restore();
        });
        [[0.5, 0.5, 0.35], [0.58, 0.44, 0.55]].forEach(function (vp) {
          g.save(); g.translate(cx + vp[0] * rx, cy + vp[1] * ry); g.rotate(vp[2]);
          g.fillStyle = "#E67A22"; rrect(g, -rx * 0.16, -ry * 0.03, rx * 0.32, ry * 0.06, ry * 0.03); g.fill();
          g.restore();
        });
      }
      function chSlice(sx, sy, sr, rot) {
        g.save(); g.translate(sx, sy); g.rotate(rot);
        g.fillStyle = "rgba(40,20,5,.22)"; ell(g, 4, 7, sr * 1.05, sr * 0.78); g.fill();
        /* حافة محمّرة للصدر الملفوف */
        g.fillStyle = radial(g, 0, 0, sr, "#D9954A", "#8A4A18", -sr * 0.25, -sr * 0.3); ell(g, 0, 0, sr, sr * 0.74); g.fill();
        g.fillStyle = "#F7E7C6"; ell(g, 0, 0, sr * 0.82, sr * 0.58); g.fill();
        /* حشوة حلزونية: سبانخ وجزر وفلفل */
        g.strokeStyle = "#3A7A32"; g.lineWidth = Math.max(2.4, sr * 0.1); g.lineCap = "round"; g.beginPath();
        var k;
        for (k = 0; k <= 18; k++) { var u = k / 18, ph = u * 5.2 + 0.4, rad = sr * (0.06 + u * 0.48); var px = Math.cos(ph) * rad * 0.92, py = Math.sin(ph) * rad * 0.62; if (!k) g.moveTo(px, py); else g.lineTo(px, py); }
        g.stroke();
        g.fillStyle = "#F08C2E"; ell(g, sr * 0.18, -sr * 0.08, sr * 0.12, sr * 0.09); g.fill();
        g.fillStyle = "#D93A2E"; ell(g, -sr * 0.16, sr * 0.1, sr * 0.09, sr * 0.07); g.fill();
        g.fillStyle = "rgba(255,245,220,.45)"; ell(g, -sr * 0.22, -sr * 0.18, sr * 0.16, sr * 0.08); g.fill();
        g.restore();
      }
      /* صدر ملفوف في الخلف ثم شرائح متراكبة في المقدّمة كصورة الكتاب */
      chSlice(cx - rx * 0.28, cy - ry * 0.28, Rmin * 0.48, -0.35);
      chSlice(cx - rx * 0.48, cy + ry * 0.18, Rmin * 0.5, 0.12);
      chSlice(cx - rx * 0.22, cy + ry * 0.26, Rmin * 0.52, 0.02);
      chSlice(cx + rx * 0.04, cy + ry * 0.2, Rmin * 0.5, -0.08);
      chSlice(cx + rx * 0.28, cy + ry * 0.1, Rmin * 0.46, -0.18);
    } else if (id === "eggTarts") {
      /* فطائر البيض بالفرن ص 84: 3 فطائر بيض ذهبية منتفخة في قوالب مموّجة مع سبانخ وجبن مبشور */
      var epos = [[-0.42, -0.2], [0.42, -0.2], [0, 0.3]];
      epos.forEach(function (ep) {
        var ex = cx + ep[0] * rx, ey = cy + ep[1] * ry, er = Math.min(rx, ry) * 0.4;
        g.fillStyle = "rgba(45,25,10,.24)"; ell(g, ex + 4, ey + 8, er * 1.04, er * 0.86); g.fill();
        /* القالب المموّج */
        g.fillStyle = "#B88430";
        for (var j = 0; j < 18; j++) { var a = j / 18 * TAU; ell(g, ex + Math.cos(a) * er, ey + Math.sin(a) * er * 0.82, er * 0.15, er * 0.14); g.fill(); }
        g.fillStyle = radial(g, ex, ey, er, "#F7D98B", "#C08834", -er * 0.25, -er * 0.2); ell(g, ex, ey, er * 0.96, er * 0.8); g.fill();
        /* قبة فطيرة البيض المخبوزة */
        var eg = g.createRadialGradient(ex - er * 0.2, ey - er * 0.28, er * 0.08, ex, ey, er * 0.82);
        eg.addColorStop(0, "#FFF0A6"); eg.addColorStop(0.58, "#F0B946"); eg.addColorStop(1, "#C87E22");
        g.fillStyle = eg; ell(g, ex, ey - 2, er * 0.8, er * 0.66); g.fill();
        /* قطع خضار وجبن ذائب */
        g.fillStyle = "#3E8B3B"; ell(g, ex - er * 0.26, ey - er * 0.05, er * 0.14, er * 0.09); ell(g, ex + er * 0.22, ey + er * 0.14, er * 0.13, er * 0.08); g.fill();
        g.fillStyle = "#FFE57A"; ell(g, ex + er * 0.05, ey - er * 0.18, er * 0.22, er * 0.1); g.fill();
        gloss(g, ex - er * 0.22, ey - er * 0.28, er * 0.28, er * 0.12, 0.45);
      });
    } else if (id === "sweetCrepe") {
      /* الكريب الحلو ص 84: قطعتا كريب مذهّبتان مطويتان مثل المثلث مع شرائح موز وفراولة وخطوط شوكولاتة/عسل */
      [-1, 1].forEach(function (sd, idx) {
        g.save();
        g.translate(cx + sd * rx * 0.16, cy + (idx ? ry * 0.18 : -ry * 0.18));
        g.rotate(idx ? 0.25 : -0.25);
        var cr = Math.min(rx, ry) * 0.78;
        g.fillStyle = "rgba(45,25,10,.2)";
        g.beginPath(); g.moveTo(-cr * 0.72 + 5, 7); g.quadraticCurveTo(0, -cr * 0.72 + 7, cr * 0.75 + 5, -cr * 0.06 + 7); g.quadraticCurveTo(cr * 0.25 + 5, cr * 0.6 + 7, -cr * 0.72 + 5, 7); g.fill();
        var cg = g.createLinearGradient(-cr * 0.6, -cr * 0.4, cr * 0.6, cr * 0.5);
        cg.addColorStop(0, "#F9E0A4"); cg.addColorStop(0.55, "#E2AE5A"); cg.addColorStop(1, "#BC7D32");
        g.fillStyle = cg;
        g.beginPath(); g.moveTo(-cr * 0.72, 0); g.quadraticCurveTo(0, -cr * 0.72, cr * 0.75, -cr * 0.06); g.quadraticCurveTo(cr * 0.25, cr * 0.6, -cr * 0.72, 0); g.closePath(); g.fill();
        g.strokeStyle = "#A46924"; g.lineWidth = 1.8; g.stroke();
        /* بقع تحمير الكريب */
        g.fillStyle = "rgba(164,98,34,.32)";
        ell(g, -cr * 0.15, -cr * 0.12, cr * 0.16, cr * 0.08); g.fill();
        ell(g, cr * 0.2, cr * 0.08, cr * 0.14, cr * 0.07); g.fill();
        /* خطوط زينة عسل/شوكولاتة */
        g.strokeStyle = "#5E3018"; g.lineWidth = Math.max(1.8, cr * 0.032); g.lineCap = "round";
        g.beginPath();
        for (q = 0; q <= 5; q++) { var zx = lerp(-cr * 0.35, cr * 0.45, q / 5), zy = (q % 2 ? -0.18 : 0.14) * cr; if (!q) g.moveTo(zx, zy); else g.lineTo(zx, zy); }
        g.stroke();
        g.restore();
      });
      /* شرائح موز وفراولة طازجة بجانب الكريب */
      g.fillStyle = "#F8E59A"; ell(g, cx + rx * 0.42, cy - ry * 0.34, rx * 0.14, ry * 0.12); g.fill();
      g.fillStyle = "#E0313A"; ell(g, cx - rx * 0.42, cy + ry * 0.32, rx * 0.15, ry * 0.13); g.fill();
    } else if (id === "mamoush" || id === "maadas") {
      /* المموش الكويتي (ماش أخضر) والمعدس الكويتي (عدس بني) مع البصل المحمّر للتزيين */
      var isMam = id === "mamoush";
      g.fillStyle = "rgba(90,50,10,.22)"; ell(g, cx + 4, cy + 8, rx * 0.96, ry * 0.92); g.fill();
      var mg = g.createRadialGradient(cx - rx * 0.2, cy - ry * 0.3, rx * 0.1, cx, cy, rx * 0.95);
      mg.addColorStop(0, isMam ? "#F2DE9C" : "#F7D980"); mg.addColorStop(0.7, isMam ? "#D4B462" : "#E0B24C"); mg.addColorStop(1, isMam ? "#A6863A" : "#B8842B");
      g.fillStyle = mg; ell(g, cx, cy, rx * 0.94, ry * 0.88); g.fill();
      rr = seeded(isMam ? 71 : 72);
      for (q = 0; q < 85; q++) {
        var ra = rr() * TAU, rd = Math.sqrt(rr()) * 0.86, gx = cx + Math.cos(ra) * rd * rx, gy = cy + Math.sin(ra) * rd * ry;
        if (q % 4 === 0) {
          g.fillStyle = isMam ? "#3B6B32" : "#7E4B28";
          ell(g, gx, gy, rx * 0.045, ry * 0.036); g.fill();
        } else {
          g.save(); g.translate(gx, gy); g.rotate(rr() * TAU);
          g.fillStyle = "#FFF7DC"; ell(g, 0, 0, rx * 0.042, ry * 0.018); g.fill();
          g.restore();
        }
      }
      /* حشو بصل محمّر بالوسط */
      g.fillStyle = "#6E3B18";
      for (q = 0; q < 14; q++) {
        var ba = rr() * TAU, br = rr() * 0.34;
        g.save(); g.translate(cx + Math.cos(ba) * br * rx, cy + Math.sin(ba) * br * ry); g.rotate(rr() * TAU);
        rrect(g, -rx * 0.09, -ry * 0.02, rx * 0.18, ry * 0.04, 3); g.fill(); g.restore();
      }
    } else if (id === "oatMuhallabia") {
      /* مهلبية الشوفان بالحليب والعسل: كريمة بيضاء ناعمة + دوامة عسل ذهبي + موز وفراولة ومكسرات */
      g.save(); ell(g, cx, cy, rx, ry); g.clip();
      var om = g.createRadialGradient(cx - rx * 0.2, cy - ry * 0.25, rx * 0.1, cx, cy, rx);
      om.addColorStop(0, "#FFFDF5"); om.addColorStop(0.75, "#F5EBD6"); om.addColorStop(1, "#E2D2B4");
      g.fillStyle = om; ell(g, cx, cy, rx, ry); g.fill();
      /* دوامة عسل ذهبي */
      g.strokeStyle = "rgba(218,142,26,.82)"; g.lineWidth = Math.max(2.5, rx * 0.04); g.lineCap = "round"; g.beginPath();
      for (q = 0; q <= 36; q++) { var u = q / 36, ph = u * 9, rad = 0.72 - u * 0.58; var hx = cx + Math.cos(ph) * rad * rx, hy = cy + Math.sin(ph) * rad * ry; if (!q) g.moveTo(hx, hy); else g.lineTo(hx, hy); }
      g.stroke();
      /* شرائح موز وفراولة ولوز على الوجه */
      g.fillStyle = "#F8E59A"; ell(g, cx - rx * 0.26, cy - ry * 0.14, rx * 0.16, ry * 0.14); ell(g, cx - rx * 0.04, cy - ry * 0.24, rx * 0.15, ry * 0.13); g.fill();
      g.fillStyle = "#E0313A"; ell(g, cx + rx * 0.24, cy - ry * 0.08, rx * 0.16, ry * 0.14); g.fill();
      g.fillStyle = "#9C6432"; ell(g, cx + rx * 0.08, cy + ry * 0.22, rx * 0.1, ry * 0.07); ell(g, cx - rx * 0.18, cy + ry * 0.24, rx * 0.09, ry * 0.06); g.fill();
      g.restore();
      g.strokeStyle = "rgba(120,90,60,.35)"; g.lineWidth = 2; ell(g, cx, cy, rx, ry); g.stroke();
    } else if (isBowl) {
      /* الشوربات والصلصات بتفاصيل واقعية مميزة لكل وصفة */
      var wrx = isSauce ? rx * 0.88 : rx, wry = isSauce ? ry * 0.88 : ry;
      var ig = g.createLinearGradient(0, cy - wry, 0, cy + wry); ig.addColorStop(0, "#D8CCBA"); ig.addColorStop(1, "#F7F2EA");
      g.fillStyle = ig; ell(g, cx, cy - 3, wrx * 1.07, wry * 1.08); g.fill();
      g.save(); ell(g, cx, cy, wrx, wry); g.clip();
      var colMap = {
        milksoup: [243, 230, 196],
        chickenNoodle: [232, 186, 78],
        tomatoSoup: [204, 52, 34],
        mushroomSoup: [202, 186, 162],
        italianSoup: [206, 84, 44],
        lentil: [228, 152, 46],
        bechamel: [248, 242, 226],
        brownSauce: [98, 52, 28],
        tomatoSauce: [192, 44, 28],
        currySauce: [224, 162, 38],
        walnutSauce: [230, 212, 180],
        chocolateSauce: [64, 32, 18],
        lemonSauce: [246, 222, 82],
        caesar: [244, 234, 206]
      };
      var c = colMap[id] || (res ? mixc(res.col, r.tint, 0.65) : r.tint);
      var sg = g.createRadialGradient(cx - wrx * 0.25, cy - wry * 0.3, wrx * 0.08, cx, cy, wrx);
      sg.addColorStop(0, rgba(shade(c, 0.16))); sg.addColorStop(0.75, rgba(c)); sg.addColorStop(1, rgba(shade(c, -0.18)));
      g.fillStyle = sg; ell(g, cx, cy, wrx, wry); g.fill();

      if (id === "tomatoSoup" || id === "lentil" || id === "mushroomSoup") {
        /* دوامة كريمة فنية */
        g.strokeStyle = "rgba(255,250,238,.78)"; g.lineWidth = Math.max(2, wrx * 0.036); g.lineCap = "round"; g.beginPath();
        for (q = 0; q <= 32; q++) { var u3 = q / 32, ph3 = u3 * 7.5, rad3 = 0.62 - u3 * 0.48; var sx3 = cx + Math.cos(ph3) * rad3 * wrx, sy3 = cy + Math.sin(ph3) * rad3 * wry; if (!q) g.moveTo(sx3, sy3); else g.lineTo(sx3, sy3); }
        g.stroke();
      }
      if (id === "mushroomSoup") {
        /* شرائح فطر واضحة */
        [[-0.28, -0.14, 0.3], [0.24, -0.18, -0.4], [0.02, 0.22, 0.15], [-0.26, 0.24, -0.6], [0.3, 0.18, 0.5]].forEach(function (mp) {
          g.save(); g.translate(cx + mp[0] * wrx, cy + mp[1] * wry); g.rotate(mp[2]);
          var ms = wrx * 0.18;
          g.fillStyle = "#EAE0D0"; ell(g, 0, -ms * 0.2, ms, ms * 0.55); g.fill();
          g.fillStyle = "#A48B72"; ell(g, 0, -ms * 0.25, ms * 0.72, ms * 0.32); g.fill();
          g.fillStyle = "#E6DAC8"; rrect(g, -ms * 0.24, -ms * 0.05, ms * 0.48, ms * 0.62, 4); g.fill();
          g.restore();
        });
      } else if (id === "chickenNoodle") {
        /* خيوط شعرية ذهبية + قطع دجاج */
        g.strokeStyle = "#FBE29A"; g.lineWidth = Math.max(2, wrx * 0.026); g.lineCap = "round";
        rr = seeded(88);
        for (q = 0; q < 18; q++) {
          var na = rr() * TAU, nr = rr() * 0.65, nx = cx + Math.cos(na) * nr * wrx, ny = cy + Math.sin(na) * nr * wry;
          g.beginPath(); g.moveTo(nx - wrx * 0.12, ny); g.quadraticCurveTo(nx, ny - wry * 0.1, nx + wrx * 0.12, ny + wry * 0.04); g.stroke();
        }
      } else if (id === "milksoup") {
        /* جزر وكوسا مبشوران (خيوط) في الحليب مع رشة فلفل أسود */
        rr = seeded(78);
        for (q = 0; q < 46; q++) {
          var ma = rr() * TAU, mr = Math.sqrt(rr()) * 0.78, mx = cx + Math.cos(ma) * mr * wrx, my = cy + Math.sin(ma) * mr * wry, mrot = rr() * Math.PI;
          g.save(); g.translate(mx, my); g.rotate(mrot); g.lineCap = "round"; g.lineWidth = Math.max(2.4, wrx * 0.03);
          g.strokeStyle = q % 3 ? "#EE8A2C" : "#8DC15A"; g.beginPath(); g.moveTo(-wrx * 0.09, 0); g.quadraticCurveTo(0, wry * 0.035 * (q % 2 ? 1 : -1), wrx * 0.09, 0); g.stroke();
          g.restore();
        }
        g.fillStyle = "rgba(45,35,28,.5)";
        for (q = 0; q < 14; q++) { var mpa = rr() * TAU, mpr = Math.sqrt(rr()) * 0.8; ell(g, cx + Math.cos(mpa) * mpr * wrx, cy + Math.sin(mpa) * mpr * wry, 1.5, 1.5); g.fill(); }
      } else if (id === "italianSoup") {
        /* فاصوليا بيضاء + معكرونة + جزر + كوسا */
        rr = seeded(91);
        for (q = 0; q < 44; q++) {
          var ia = rr() * TAU, ir = Math.sqrt(rr()) * 0.78, ix = cx + Math.cos(ia) * ir * wrx, iy = cy + Math.sin(ia) * ir * wry;
          g.fillStyle = q % 4 === 0 ? "#FAF4E4" : q % 4 === 1 ? "#F4C458" : q % 4 === 2 ? "#F0842C" : "#5AA43A";
          ell(g, ix, iy, wrx * 0.085, wry * 0.065); g.fill();
        }
      } else if (id === "walnutSauce") {
        /* أنصاف جوز واضحة فوق صلصة الشركسية */
        [[-0.22, -0.1], [0.22, 0.12], [0.04, -0.24]].forEach(function (wp) {
          g.fillStyle = "#9E6632"; ell(g, cx + wp[0] * wrx, cy + wp[1] * wry, wrx * 0.14, wry * 0.11); g.fill();
          g.fillStyle = "#C48A4E"; ell(g, cx + wp[0] * wrx - 2, cy + wp[1] * wry - 2, wrx * 0.09, wry * 0.06); g.fill();
        });
      } else if (id === "caesar") {
        /* رشة فلفل أسود وجبن بارميزان */
        rr = seeded(102);
        g.fillStyle = "rgba(45,35,28,.55)";
        for (q = 0; q < 24; q++) { var pa = rr() * TAU, pr = Math.sqrt(rr()) * 0.78; ell(g, cx + Math.cos(pa) * pr * wrx, cy + Math.sin(pa) * pr * wry, 1.8, 1.8); g.fill(); }
        g.fillStyle = "#F4DF90";
        for (q = 0; q < 8; q++) { var ca2 = rr() * TAU, cr2 = rr() * 0.55; rrect(g, cx + Math.cos(ca2) * cr2 * wrx, cy + Math.sin(ca2) * cr2 * wry, wrx * 0.14, wry * 0.04, 2); g.fill(); }
      } else if (id === "lemonSauce") {
        /* شرائح رفيعة من قشر الليمون (حسب الكتاب) تطفو على الصلصة الصفراء الشفافة */
        rr = seeded(102); g.lineCap = "round";
        for (q = 0; q < 16; q++) {
          var za = rr() * TAU, zr = Math.sqrt(rr()) * 0.72, zx = cx + Math.cos(za) * zr * wrx, zy = cy + Math.sin(za) * zr * wry, zl = wrx * (0.12 + rr() * 0.08), zt = rr() * Math.PI;
          g.save(); g.translate(zx, zy); g.rotate(zt); g.strokeStyle = "#FFF3A0"; g.lineWidth = Math.max(2, wrx * 0.022);
          g.beginPath(); g.moveTo(-zl, 0); g.quadraticCurveTo(0, (q % 2 ? 1 : -1) * wry * 0.07, zl, 0); g.stroke(); g.restore();
        }
      } else if (id === "chocolateSauce") {
        /* لمعة شوكولاتة داكنة فاخرة */
        g.strokeStyle = "rgba(130,78,52,.45)"; g.lineWidth = Math.max(2, wrx * 0.04); g.beginPath();
        g.arc(cx, cy, wrx * 0.52, -0.8, 1.6); g.stroke();
      } else if (id === "tomatoSauce") {
        /* صلصة طماطم حمراء بقطع طماطم وبصل وجزر مهروسة (بدون أعشاب غير مذكورة في الكتاب) */
        rr = seeded(98);
        for (q = 0; q < 34; q++) {
          var ta = rr() * TAU, tr = Math.sqrt(rr()) * 0.8;
          g.fillStyle = q % 5 === 0 ? "rgba(240,140,60,.55)" : q % 3 === 0 ? "rgba(235,90,60,.6)" : "rgba(150,25,18,.5)";
          ell(g, cx + Math.cos(ta) * tr * wrx, cy + Math.sin(ta) * tr * wry, wrx * (0.025 + rr() * 0.03), wry * (0.02 + rr() * 0.025)); g.fill();
        }
      } else if (id === "currySauce") {
        /* بقع بهارات الكاري على سطح الصلصة */
        rr = seeded(99);
        for (q = 0; q < 22; q++) {
          var ua = rr() * TAU, ur = Math.sqrt(rr()) * 0.8;
          g.fillStyle = q % 3 === 0 ? "rgba(190,90,20,.5)" : "rgba(250,205,80,.55)";
          ell(g, cx + Math.cos(ua) * ur * wrx, cy + Math.sin(ua) * ur * wry, wrx * 0.02, wry * 0.016); g.fill();
        }
      }

      gloss(g, cx + wrx * 0.28, cy - wry * 0.34, wrx * 0.3, wry * 0.13, isSauce ? 0.5 : 0.32);
      g.restore();
      g.strokeStyle = "rgba(120,90,60,.38)"; g.lineWidth = 2; ell(g, cx, cy, wrx, wry); g.stroke();
    }
  }

  var dishImgCache = {};
  var sceneImgCache = {};
  function getSceneImg(key) {
    if (!window.KITCHEN_SCENES || !window.KITCHEN_SCENES[key]) return null;
    if (!sceneImgCache[key]) {
      var im = new Image();
      im.src = window.KITCHEN_SCENES[key];
      sceneImgCache[key] = im;
    }
    var img = sceneImgCache[key];
    return (img && img.complete && img.naturalWidth > 0) ? img : null;
  }
  var kAssetCache = {};
  function getKitchenAsset(key) {
    if (!window.KITCHEN_ASSETS || !window.KITCHEN_ASSETS[key]) return null;
    if (!kAssetCache[key]) { var im = new Image(); im.src = window.KITCHEN_ASSETS[key]; kAssetCache[key] = im; }
    var img = kAssetCache[key];
    return (img && img.complete && img.naturalWidth > 0) ? img : null;
  }
  function getDishPhoto(id) {
    if (window.__NOPHOTO || NOPHOTO[id]) return null;
    if (!window.DISH_PHOTOS || !window.DISH_PHOTOS[id]) return null;
    if (!dishImgCache[id]) {
      var im = new Image();
      im.src = window.DISH_PHOTOS[id];
      dishImgCache[id] = im;
    }
    var img = dishImgCache[id];
    return (img && img.complete && img.naturalWidth > 0) ? img : null;
  }
  var NOPHOTO = { fruitSalad: 1, chicken: 1, milksoup: 1, lentil: 1, currySauce: 1, bechamel: 1, brownSauce: 1, walnutSauce: 1, tomatoSoup: 1, italianSoup: 1, chickenNoodle: 1, tomatoSauce: 1, lemonSauce: 1 };
  function drawDishServe(g) {
    var d = ST.L.dish, R = ST.R, res = R.result, r = ST.r, w = well(), ps = ST.L.pieceScale;
    g.fillStyle = "rgba(50,25,10,.3)"; ell(g, d.cx + 14, d.cy + 22, d.rx * 1.02, d.ry * 0.98); g.fill();
    /* مفرش */
    g.save(); g.globalAlpha = 0.95; g.fillStyle = "#E8D7C1"; g.translate(d.cx, d.cy); g.rotate(-0.08);
    rrect(g, -d.rx * 1.18, -d.ry * 1.12, d.rx * 2.36, d.ry * 2.24, 26); g.fill();
    g.strokeStyle = "rgba(250,246,240,.5)"; g.lineWidth = 2; g.setLineDash([6, 6]); rrect(g, -d.rx * 1.12, -d.ry * 1.06, d.rx * 2.24, d.ry * 2.12, 22); g.stroke(); g.setLineDash([]);
    g.restore();
    var photo = getDishPhoto(r.id);
    if (photo) {
      var pr = Math.min(d.rx, d.ry) * 1.04;
      g.fillStyle = "rgba(30,15,5,.32)"; ell(g, d.cx + 8, d.cy + 14, pr, pr); g.fill();
      g.save();
      g.beginPath(); g.arc(d.cx, d.cy, pr, 0, TAU); g.clip();
      g.drawImage(photo, d.cx - pr, d.cy - pr, pr * 2, pr * 2);
      g.restore();
      g.strokeStyle = "#FFFFFF"; g.lineWidth = 5; g.beginPath(); g.arc(d.cx, d.cy, pr, 0, TAU); g.stroke();
      g.strokeStyle = "#D97736"; g.lineWidth = 2.5; g.beginPath(); g.arc(d.cx, d.cy, pr + 2.5, 0, TAU); g.stroke();
    } else {
      drawRealisticDishArt(g, r, w, ps, res, false);
    }
    /* التزيين */
    var S = R.serve;
    S.bits.forEach(function (b) {
      if (r.id === "chicken" && (b.type === "riceGrain" || b.type === "parsleyBit")) return; /* الأرز والخضار تُرسم كجانب في الطبق */
      var x = w.cx + b.u * w.rx, y = w.cy + b.v * w.ry - b.z;
      if (b.z > 2) { g.fillStyle = "rgba(40,20,10,.12)"; ell(g, x, y + b.z, b.s * 0.35, b.s * 0.14); g.fill(); }
      drawSpr(g, b.type, x, y, b.s * ps * (1 + b.z / 300), b.rot);
    });
    if (S.garn.pour) drawSaladPour(g, d, w, S);
    if (S.garn.chill) {
      /* تم التبريد: ندفات ثلج صغيرة حول حافة الطبق وشارة */
      g.save(); g.strokeStyle = "rgba(60,141,196,.85)"; g.lineWidth = 2.2; g.lineCap = "round";
      for (var fi = 0; fi < 5; fi++) {
        var fa = -2.5 + fi * 0.55, fx = d.cx + Math.cos(fa) * d.rx * 0.98, fy = d.cy + Math.sin(fa) * d.ry * 0.98, fr = 8 + (fi % 2) * 3;
        for (var fk = 0; fk < 3; fk++) { var fan = fk * Math.PI / 3; g.beginPath(); g.moveTo(fx - Math.cos(fan) * fr, fy - Math.sin(fan) * fr); g.lineTo(fx + Math.cos(fan) * fr, fy + Math.sin(fan) * fr); g.stroke(); }
      }
      g.restore();
      label(g, "بارد · بُرِّد 15–30 دقيقة", d.cx, d.cy + d.ry * 1.06, ST.portrait ? 12 : 14, { bg: "rgba(60,141,196,.95)", color: "#fff" });
    }
  }
  function drawJuiceServe(g) {
    var d = ST.L.dish, R = ST.R, res = R.result, S = R.serve, t = ST.t, w = well();
    g.fillStyle = "rgba(50,25,10,.3)"; ell(g, d.cx + 14, d.cy + 22, d.rx * 1.02, d.ry * 0.98); g.fill();
    g.save(); g.globalAlpha = 0.95; g.fillStyle = "#E8D7C1"; g.translate(d.cx, d.cy); g.rotate(-0.06);
    rrect(g, -d.rx * 1.18, -d.ry * 1.05, d.rx * 2.36, d.ry * 2.2, 26); g.fill();
    g.strokeStyle = "rgba(250,246,240,.5)"; g.lineWidth = 2; g.setLineDash([6, 6]); rrect(g, -d.rx * 1.12, -d.ry * 0.99, d.rx * 2.24, d.ry * 2.08, 22); g.stroke(); g.setLineDash([]);
    g.restore();
    var col = mixc(res.col, ST.r.tint, 0.65), gw = d.rx * 0.4, gh = d.ry * 1.25, gx = d.cx, gy = d.cy + d.ry * 0.72;
    var f = clamp(0.1 + (t - (S.t0 || 0)) / 3.2, 0, 0.86), pouring = f < 0.86;
    drawGlass(g, d.cx - d.rx * 0.72, d.cy + d.ry * 0.62, gw * 0.82, gh * 0.82, 0.84, col, null);
    drawGlass(g, d.cx + d.rx * 0.74, d.cy + d.ry * 0.68, gw * 0.82, gh * 0.82, 0.84, col, null);
    drawGlass(g, gx, gy, gw, gh, f, col, null);
    var js = d.rx * 0.62, tilt = pouring ? 1.05 + Math.sin(t * 4) * 0.03 : 0;
    var jx = pouring ? gx + gw * 1.05 : d.cx + d.rx * 0.95, jy = pouring ? gy - gh - js * 0.25 : d.cy - d.ry * 0.55;
    if (pouring) {
      var sp = spoutPt({ a: { cont: "jug" }, s: js, cx: jx, cy: jy }, tilt), ly = gy - gh * 0.08 - gh * 0.86 * f;
      var sg = g.createLinearGradient(sp.x - 5, 0, sp.x + 5, 0); sg.addColorStop(0, rgba(shade(col, -0.1), 0.9)); sg.addColorStop(0.5, rgba(shade(col, 0.35), 0.95)); sg.addColorStop(1, rgba(shade(col, -0.1), 0.9));
      g.strokeStyle = sg; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(sp.x, sp.y); g.quadraticCurveTo(sp.x - 6 + Math.sin(t * 20) * 1.5, (sp.y + ly) / 2, gx + gw * 0.05, ly); g.stroke();
      g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 2; g.stroke();
      g.fillStyle = rgba(shade(col, 0.4), 0.8); ell(g, gx + gw * 0.05, ly, 9 + Math.sin(t * 25) * 2, 3.5); g.fill();
    }
    g.save(); g.translate(jx, jy); g.scale(-1, 1); ST._pourLv = 1 - clamp((f - 0.1) / 0.76, 0, 1) * 0.7; drawJug(g, js, rgba(col, 0.85), true, tilt); ST._pourLv = null; g.restore(); /* [SPLIT-COT] */
    S.bits.forEach(function (b) {
      var x = w.cx + b.u * w.rx, y = w.cy + b.v * w.ry - b.z;
      drawSpr(g, b.type, x, y, b.s * ST.L.pieceScale * 0.8 * (1 + b.z / 300), b.rot);
    });
    label(g, "محطة إعداد العصير", d.cx, d.cy - d.ry * 1.12, ST.portrait ? 13 : 15, { bg: "rgba(74,124,89,.95)", color: "#fff" });
    label(g, pouring ? "سكب العصير في الأكواب…" : "يُقدَّم بارداً فوراً", d.cx, d.cy + d.ry * 1.0, ST.portrait ? 12 : 14, { bg: pouring ? "#D97736" : "rgba(44,34,30,.85)", color: "#fff" });
  }
  function drawGarnishTray(g) {
    var L = ST.L, S = ST.R.serve, t = ST.t;
    ST.r.garnish.forEach(function (gn, i) {
      var c = L.gcells[i], held = ST.drag && ST.drag.kind === "garn" && ST.drag.idx === i && ST.drag.moved, n = S.garn[gn.id] || 0, sz = ST.portrait ? 34 : 46;
      g.fillStyle = "rgba(250,246,240,.94)"; rrect(g, c.x - c.w / 2, c.y - c.h / 2, c.w, c.h, 16); g.fill();
      g.strokeStyle = n ? "#4A7C59" : "#E8D7C1"; g.lineWidth = 2; g.stroke();
      if (!held && gn.kind === "chill") {
        drawFridgeIcon(g, c.x, c.y - c.h * 0.08, ST.portrait ? 40 : 54, !!n, t);
      } else if (!held && gn.kind === "pour") {
        g.save(); g.translate(c.x, c.y - c.h * 0.06); drawJug(g, ST.portrait ? 44 : 58, "rgba(250,240,190,.95)", true, 0); g.restore();
      } else if (!held) {
        g.save(); g.translate(c.x, c.y - c.h * 0.1 + Math.sin(t * 2 + i) * 1.2); drawDish(g, sz); g.restore();
        var rr = seeded(i * 9 + 3), tys = gn.pieces || [gn.piece];
        bowlIn(g, c.x, c.y - c.h * 0.1, sz);
        for (var k = 0; k < 6; k++) drawSpr(g, tys[k % tys.length], c.x + (rr() - 0.5) * sz * 0.9 * 0.8, c.y - c.h * 0.1 + (rr() - 0.5) * sz * 0.9 * 0.8, (ST.portrait ? 17 : 22), rr() * TAU);
        g.restore();
      }
      /* رقم الخطوة حسب ترتيب الكتاب للعناصر المطلوبة */
      var stepNo = garnStepNo(gn.id);
      if (stepNo && !n) { g.save(); g.fillStyle = "#D97736"; g.beginPath(); g.arc(c.x - c.w / 2 + 14, c.y - c.h / 2 + 14, 10, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.font = "800 12px " + FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(stepNo), c.x - c.w / 2 + 14, c.y - c.h / 2 + 15); g.restore(); }
      label(g, gn.name, c.x, c.y + c.h / 2 - 14, ST.portrait ? 12 : 13, { bg: "rgba(44,34,30,.82)", color: "#FAF6F0" });
      if (n) checkBadge(g, c.x + c.w / 2 - 12, c.y - c.h / 2 + 12, 9);
    });
    if (!ST.portrait && L.gcells && L.gcells[0]) label(g, "التزيين", L.gcells[0].x, L.gcells[0].y - L.gcells[0].h / 2 - 18, 14, { bg: "#4A7C59", color: "#fff" });
    var d = ST.drag;
    if (d && d.kind === "garn" && d.moved) { var gn2 = ST.r.garnish[d.idx], tys2 = gn2.pieces || [gn2.piece]; if (gn2.kind === "chill") drawFridgeIcon(g, d.x, d.y, 44, false, t); else if (gn2.kind === "pour") { g.save(); g.translate(d.x, d.y); drawJug(g, 60, "rgba(250,240,190,.95)", true, 0.9); g.restore(); } else for (var q = 0; q < 5; q++) drawSpr(g, tys2[q % tys2.length], d.x + Math.cos(q * 1.3) * 12, d.y + Math.sin(q * 1.3) * 9, 24, q); }
  }
  function garnStepNo(id) { /* رقم الخطوة بين العناصر المطلوبة؛ أعضاء مجموعة «أحدها» يشتركون في رقم واحد */
    var r = ST.r, n = 0, anyNo = 0, i, gn;
    for (i = 0; i < r.garnish.length; i++) {
      gn = r.garnish[i];
      if (gn.req) { n++; if (id === gn.id) return n; }
      else if (r.garnAny && r.garnAny.indexOf(gn.id) >= 0) { if (!anyNo) anyNo = ++n; if (id === gn.id || id === "*any") return anyNo; }
    }
    return 0;
  }
  function drawFridgeIcon(g, x, y, s, done, t) {
    g.save(); g.translate(x, y);
    g.fillStyle = "rgba(40,30,20,.18)"; ell(g, 4, s * 0.52, s * 0.42, s * 0.1); g.fill();
    var bg = g.createLinearGradient(-s * 0.32, 0, s * 0.32, 0); bg.addColorStop(0, "#DDE9F0"); bg.addColorStop(1, "#B8CBD8");
    g.fillStyle = bg; rrect(g, -s * 0.32, -s * 0.5, s * 0.64, s, s * 0.08); g.fill();
    g.strokeStyle = "#8FA6B6"; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.moveTo(-s * 0.32, -s * 0.12); g.lineTo(s * 0.32, -s * 0.12); g.stroke();
    g.fillStyle = "#6F8798"; rrect(g, s * 0.2, -s * 0.38, s * 0.05, s * 0.18, 2); g.fill(); rrect(g, s * 0.2, -s * 0.04, s * 0.05, s * 0.22, 2); g.fill();
    g.strokeStyle = "#3C8DC4"; g.lineWidth = Math.max(2, s * 0.045); g.lineCap = "round";
    var cx0 = -s * 0.05, cy0 = -s * 0.31, rr0 = s * 0.12;
    for (var a = 0; a < 3; a++) { var an = a * Math.PI / 3 + (done ? 0 : Math.sin(t * 2) * 0.15); g.beginPath(); g.moveTo(cx0 - Math.cos(an) * rr0, cy0 - Math.sin(an) * rr0); g.lineTo(cx0 + Math.cos(an) * rr0, cy0 + Math.sin(an) * rr0); g.stroke(); }
    g.fillStyle = "#2C221E"; g.font = "800 " + Math.round(s * 0.2) + "px " + FONT; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("15–30", -s * 0.03, s * 0.2); g.font = "800 " + Math.round(s * 0.15) + "px " + FONT; g.fillText("دقيقة", -s * 0.03, s * 0.37);
    g.restore();
  }
  function updateServe(dt) {
    var S = ST.R.serve, w = well();
    S.bits.forEach(function (b) { if (b.z > 0) { b.vz += 900 * dt; b.z = Math.max(0, b.z - b.vz * dt); } });
    S.stAcc = ST.r.cold ? 0 : (S.stAcc || 0) + (ST.r.dish === "bowl" ? 7 : 5) * dt;
    while (S.stAcc > 1) { S.stAcc--; var a0 = rnd(0, TAU), r0 = Math.sqrt(Math.random()) * 0.6; ST.steam.push({ x: w.cx + Math.cos(a0) * r0 * w.rx, y: w.cy + Math.sin(a0) * r0 * w.ry, r: rnd(16, 30) * (ST.portrait ? 0.7 : 1), vy: -rnd(16, 28), vx: rnd(-5, 5), life: 0, max: rnd(2.6, 3.8), ph: rnd(0, TAU) }); }
    auLoop(0, false);
  }
  /* ===== خطوات التقديم حسب الكتاب: garnish[i].req إلزامي، r.garnAny مجموعة «واحد على الأقل»، gn.after يُشترط قبله خطوة أخرى ===== */
  function garnUsed(id) { var S = ST.R.serve; return !!(S && S.garn[id]); }
  function garnIndex(id) { var a = ST.r.garnish, i; for (i = 0; i < a.length; i++) if (a[i].id === id) return i; return -1; }
  function garnNeeded() { /* معرّفات الخطوات المطلوبة (إلزامي + أول عنصر من مجموعة «أحدها») */
    var r = ST.r, out = [];
    (r.garnish || []).forEach(function (gn) { if (gn.req) out.push(gn.id); });
    if (r.garnAny) out.push(r.garnAny);
    return out;
  }
  function serveOk() {
    var r = ST.r, S = ST.R.serve; if (!S) return false;
    if (!r.garnish || !r.garnish.length) return true;
    var need = garnNeeded();
    if (!need.length) return Object.keys(S.garn).length >= 1;
    return need.every(function (n) { return Array.isArray(n) ? n.some(garnUsed) : garnUsed(n); });
  }
  function nextGarnIdx() {
    var r = ST.r, S = ST.R.serve, i, gn;
    if (!S || !r.garnish || !r.garnish.length) return -1;
    var need = garnNeeded();
    if (!need.length) return Object.keys(S.garn).length ? -1 : 0;
    for (i = 0; i < r.garnish.length; i++) { gn = r.garnish[i]; if (gn.req && !garnUsed(gn.id) && (!gn.after || garnUsed(gn.after))) return i; }
    if (r.garnAny && !r.garnAny.some(garnUsed)) { var ix = garnIndex(r.garnAny[0]); if (ix >= 0) return ix; }
    return -1;
  }
  function serveTipNow() {
    var r = ST.r, i = nextGarnIdx(), gn = i >= 0 ? r.garnish[i] : null;
    if (gn) return "حسب الكتاب (ص " + r.page + "): " + (gn.step || ("أضف " + gn.name)) + ". اسحبه إلى الطبق أو اضغط عليه.";
    return r.garnish && r.garnish.length ? "اكتمل التقديم كما في الكتاب. راجع التقييم." : (r.id === "juice" ? "يُقدَّم العصير بارداً مباشرة كما في الكتاب. راجع التقييم." : "اكتمل الإعداد. راجع التقييم.");
  }
  var GSZ = { lemonWedge: 32, crouton: 24, cheeseShred: 24, walnutBit: 24, mintBit: 28, parsleyBit: 22, bananaSlice: 28, strawberryBit: 28, dateBit: 26, appleWedge: 28, orangeSeg: 28, grape: 22, pomegranate: 26, raisin: 20, crispyOnion: 26, riceGrain: 20, milkDrop: 26, mushroomSlice: 28 };
  function sprinkle(idx, x, y) {
    var S = ST.R.serve, gn = ST.r.garnish[idx], w = well(), cu = 0, cv = 0;
    if (gn.after && !garnUsed(gn.after)) {
      var pre = ST.r.garnish[garnIndex(gn.after)];
      SFX.blip(); setTip("أولاً حسب ترتيب الكتاب: " + (pre && pre.step ? pre.step : pre.name) + ".", true);
      return;
    }
    if (gn.kind === "pour") {
      S.garn[gn.id] = 1; S.pourT = ST.t; SFX.pour(1.4);
      var nx1 = nextGarnIdx();
      setTip("تم سكب الصلصة فوق السلطة عند التقديم." + (nx1 >= 0 ? " " + serveTipNow() : " راجع التقييم."), false);
      renderEval(); return;
    }
    if (gn.kind === "chill") {
      S.garn[gn.id] = 1; S.chillT = ST.t;
      SFX.chime();
      var nx0 = nextGarnIdx();
      setTip("تم تبريد الطبق في الثلاجة 15–30 دقيقة كما في الكتاب." + (nx0 >= 0 ? " " + serveTipNow() : " راجع التقييم."), false);
      renderEval(); return;
    }
    if (x != null) { cu = clamp((x - w.cx) / w.rx, -0.6, 0.6); cv = clamp((y - w.cy) / w.ry, -0.6, 0.6); }
    var types = gn.pieces || [gn.piece];
    for (var i = 0; i < 9; i++) {
      var u = cu + rnd(-0.35, 0.35), v = cv + rnd(-0.35, 0.35), m = Math.sqrt(u * u + v * v); if (m > 0.82) { u *= 0.82 / m; v *= 0.82 / m; }
      var ty = types[i % types.length];
      S.bits.push({ type: ty, u: u, v: v, z: 70 + rnd(0, 70), vz: 0, rot: rnd(0, TAU), s: GSZ[ty] || 22 });
    }
    if (S.bits.length > 140) S.bits.splice(0, S.bits.length - 140);
    S.garn[gn.id] = (S.garn[gn.id] || 0) + 1;
    SFX.sprinkle(); setTimeout(function () { SFX.sprinkle(); }, 120);
    var nx = nextGarnIdx();
    setTip("رائع! تمت إضافة " + gn.name.replace(/\s*\(اختياري\)/, "") + ". " + (nx >= 0 ? serveTipNow() : (ST.r.cold ? "يُقدَّم بارداً. راجع التقييم." : (ST.r.dish === "bowl" ? "يُقدَّم ساخناً. راجع التقييم." : "راجع التقييم."))), false);
    renderEval();
  }
  function serveDown(p) {
    var L = ST.L;
    for (var i = 0; i < L.gcells.length; i++) { var c = L.gcells[i]; if (Math.abs(p.x - c.x) < c.w / 2 && Math.abs(p.y - c.y) < c.h / 2) { ST.drag = { kind: "garn", idx: i, sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false }; SFX.blip(); return true; } }
    return false;
  }
  function serveMove(p) { var d = ST.drag; if (!d) return; d.x = p.x; d.y = p.y; if (Math.abs(p.x - d.sx) + Math.abs(p.y - d.sy) > 9) d.moved = true; }
  function serveUp(p) {
    var d = ST.drag; if (!d) return;
    var dd = ST.L.dish, dx = (d.x - dd.cx) / dd.rx, dy = (d.y - dd.cy) / dd.ry;
    if (d.moved && dx * dx + dy * dy < 1.1) sprinkle(d.idx, d.x, d.y); else if (!d.moved) sprinkle(d.idx);
  }
  var EVAL_LABELS = {
    fruitSalad: ["غسل الفواكه جيداً وتقشيرها عند الحاجة وتقطيعها إلى قطع متقاربة الحجم", "وضع الفواكه في وعاء كبير وإضافة خليط العسل وعصير الليمون", "بدون طهي أو حرارة — تُحضَّر السلطة باردة", "التقليب برفق حتى تتجانس المكوّنات", "التبريد 15–30 دقيقة ثم التزيين بأوراق النعناع والتقديم باردة (ص 56)"],
    caesar: ["تبشير الجبن وتقشير الثوم وهرسه", "غرف المايونيز بملعقة من البرطمان إلى وعاء الصلصة، ثم إضافة عصير الليمون والثوم والجبن والملح والفلفل", "بدون طهي أو حرارة — صلصة باردة", "الخفق بالمضرب حتى تصبح الصلصة ناعمة موحّدة", "التبريد 15–30 دقيقة ثم صبّ الصلصة على السلطة عند التقديم (ص 102)"],
    chocolateSauce: ["لا يوجد تقطيع — المقادير جاهزة في الوعاء", "وضع المقادير ما عدا الزبدة في وعاء زجاجي على الحمام المائي ثم إضافة الزبدة بعد الرفع عن النار", "نار هادئة تحت الحمام المائي حتى الغليان 5 دقائق", "التقليب المستمر بالملعقة داخل الوعاء حتى يذوب الخليط ويلمع", "التقديم ساخنة لتغطية الكعك والإكلير (ص 101)"]
  };
  function computeScore() {
    var R = ST.R, C = R.cook, r = ST.r, sk = r.vessel === "skillet";
    var allUsed = C && r.add.every(function (a) { return C.used[a.id]; });
    var heatOk = C && C.cookTime > 0.5 && C.rightTime / C.cookTime >= 0.6;
    var stirOk = C && (isCrepe() ? (C.spread >= 0.85 || C.turns >= 1) : isOven() ? !!C.finished : isBoard() ? (C.turns >= 1 || C.finished) : (sk ? (C.flips >= 2 && !C.burnt) : (isBlender() && r.cold ? (C.blended || C.turns >= 1) : C.turns >= 1)));
    var prepLabel = isEggTarts() ? "دهن القوالب وخفق البيض وتجهيز الخليط" : "التحضير والتقطيع بالسكين";
    var actLabel = isCrepe() ? "فرد خليط الكريب بأداة الفرد على المقلاة" : isOven() ? "خبز القوالب الجاهزة في الفرن حتى النضج" : isBoard() ? "دهن الخبز بالفول بالملعقة وترتيب الطبقات وإغلاق الشطيرة" : (sk ? "قلب الصدور دون احتراق" : (isBlender() && r.cold ? "الخلط بالخلاط الكهربائي حتى يصبح ناعماً ومتجانساً" : "التحريك بالملعقة الخشبية"));
    var crit = [
      { ok: !!R.prepDone && !R.prepSkipped, t: prepLabel },
      { ok: !!(allUsed && C.finished), t: isSandwich() ? "وضع كل المكوّنات بترتيب الكتاب (الخبز، الفول، الكوسا والباذنجان، الخس)" : (r.cold ? "إضافة كل المكوّنات وخلطها حتى التجانس" : "إضافة كل المكوّنات حتى النضج الكامل") },
      { ok: !!heatOk, t: r.cold ? "بدون حرارة كما في الكتاب" : ("نار مناسبة: «" + HN(r.heat) + "» كما في الكتاب") },
      { ok: !!stirOk, t: actLabel },
      { ok: serveOk(), t: r.serveLabel || "التزيين والتقديم" }
    ];
    var EL = EVAL_LABELS[r.id] || (window.ECO2_EVAL_LABELS || {})[r.id];
    if (EL) EL.forEach(function (t2, i2) { if (t2) crit[i2].t = t2; });
    var stars = crit.filter(function (c) { return c.ok; }).length;
    return { crit: crit, stars: stars };
  }
  function renderEval() {
    var box = ST.root.querySelector(".ks-eval"); if (!box) return;
    if (ST.stage !== 3) { box.hidden = true; return; }
    box.hidden = false;
    var sc = computeScore(), r = ST.r, i, st = "";
    for (i = 0; i < 5; i++) st += '<span class="' + (i < sc.stars ? "on" : "") + '">★</span>';
    var msg = sc.stars === 5 ? "ممتاز! طبق مثالي كما في الكتاب." : sc.stars === 4 ? "أحسنت! طبق رائع، بقيت خطوة واحدة للكمال." : sc.stars === 3 ? "جيد! راجع الخطوات الناقصة لتحسين النتيجة." : "حاول مرة أخرى واتّبع خطوات الكتاب خطوة بخطوة.";
    var nut = r.nut.rows.map(function (x) { return '<div class="nc"><small>' + esc(x[0]) + "</small><b>" + esc(x[1]) + "</b></div>"; }).join("");
    box.innerHTML =
      '<div class="ev-col ev-a">' +
      '<div class="ev-h"><h3>تقييم الطبق</h3><span class="ev-pg">' + esc(r.name) + " · ص " + r.page + "</span></div>" +
      '<div class="ev-stars" aria-label="النتيجة ' + sc.stars + ' من 5">' + st + "<b>" + sc.stars + " / 5</b></div>" +
      '<p class="ev-msg">' + msg + "</p>" +
      '<ul class="ev-crit">' + sc.crit.map(function (c) { return '<li class="' + (c.ok ? "ok" : "no") + '"><i>' + (c.ok ? "✓" : "–") + "</i>" + esc(c.t) + "</li>"; }).join("") + "</ul>" +
      (r.safeNote ? '<div class="ev-tip safenote" role="note"><b>ملاحظة سلامة</b><p>' + esc(r.safeNote) + "</p></div>" : "") +
      '</div><div class="ev-col ev-b">' +
      '<div class="ev-kcal"><span>السعرات التقديرية للحصة</span><b>' + r.nut.kcal + " <small>سعرة</small></b></div>" +
      '<div class="ev-nut">' + nut + "</div>" +
      '<div class="ev-tip"><b>نصيحة صحية</b><p>' + esc(r.health) + "</p></div>" +
      '<div class="ev-tip safe"><b>سلامة الغذاء — من الكتاب</b><p>' + esc(r.safety) + "</p></div>" +
      '<a class="ev-book" href="#book/' + (r.page + 2) + '">افتح الوصفة في عارض الكتاب (ص ' + r.page + ")</a>" +
      '</div>' +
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
    var scKey = ST.stage === 1 ? "prep" : ST.stage === 2 ? (isBlender() ? "blender" : isOven() ? "oven" : "stove") : "prep";
    var scImg = getSceneImg(scKey);
    if (scImg) {
      var cw = ST.cv.width, ch = ST.cv.height;
      var iw = scImg.naturalWidth, ih = scImg.naturalHeight;
      var scale = Math.max(cw / iw, ch / ih);
      var dw = iw * scale, dh = ih * scale;
      g.drawImage(scImg, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
      g.fillStyle = ST.stage === 3 ? "rgba(252, 244, 238, 0.42)" : "rgba(255, 248, 244, 0.24)";
      g.fillRect(0, 0, cw, ch);
    } else {
      var kbg = getKBg();
    if (kbg) {
      var cw = ST.cv.width, ch = ST.cv.height, ir = kbg.naturalWidth / kbg.naturalHeight, cr = cw / ch;
      var dw = cr > ir ? cw : ch * ir, dh = cr > ir ? cw / ir : ch;
      g.drawImage(kbg, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    } else {
      g.drawImage(ST.bg, 0, 0);
    }
    }
    g.setTransform(d * ST.sc, 0, 0, d * ST.sc, d * ST.ox, d * ST.oy);
    if (ST.stage === 1) drawPrep(g);
    else if (ST.stage === 2) drawCook(g);
    else { if (ST.r.id === "juice") drawJuiceServe(g); else drawDishServe(g); drawGarnishTray(g); drawGuideServe(g); }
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
  var ICON_LIST = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  function template() {
    var list = RECIPES.map(function (r) { return '<button type="button" data-rid="' + r.id + '"><b>' + esc(r.short) + "</b><small>ص " + r.page + "</small></button>"; }).join("");
    return '<div class="ks" id="ks" dir="rtl">' +
      '<div class="ks-top">' +
        '<a class="ks-logo" href="#home" aria-label="الرئيسية"><img src="assets/img/logo-hd.png" alt="شعار ثانوية سلوى" width="46" height="48" decoding="async"></a>' +
        '<div class="ks-title"><b>مقرر الغذاء والتغذية</b><span id="ksRName">الاقتصاد المنزلي — الغذاء والتغذية</span></div>' +
        '<div class="ks-acts"><button type="button" class="ks-rbtn" id="ksRecipes" aria-controls="ksPanel" aria-expanded="false">' + ICON_LIST + "<span class=\"lg\">وصفات الكتاب</span><span class=\"sm\">الوصفات</span></button>" +
        '<button type="button" class="ks-ico" id="ksMute" aria-label="كتم أو تشغيل الصوت" title="كتم / تشغيل الصوت">' + (AU.muted ? ICON_MUTE : ICON_SOUND) + "</button>" +
        '<a class="ks-ico" href="#home" aria-label="العودة للرئيسية" title="الرئيسية">' + ICON_HOME + "</a></div>" +
      "</div>" +
      '<div class="ks-steps"></div>' +
      '<div class="ks-bar" role="status" aria-live="polite"><div class="ks-tip" id="ksTipBox"><b id="ksTipH">الخطوة الحالية</b><p id="ksTip"></p></div><button type="button" class="ks-next" id="ksNext">التالي</button></div>' +
      '<div class="ks-main"><div class="ks-cv"><canvas aria-label="محطة الطبخ التفاعلية"></canvas></div><aside class="ks-eval" hidden></aside>' +
        '<div class="ks-shade" id="ksShade" hidden></div>' +
        '<aside class="ks-panel" id="ksPanel" hidden aria-label="وصفات الكتاب"><div class="ks-ph"><b>وصفات الكتاب <small>(' + RECIPES.length + ' وصفة)</small></b><button type="button" class="ks-ico ks-x" id="ksPanelX" aria-label="إغلاق قائمة الوصفات">✕</button></div>' +
        '<p class="ks-pn">اختيار وصفة لبدء المحاكاة، مرتبة حسب صفحات الكتاب.</p><div class="ks-rlist">' + list + "</div></aside></div>" +
      '<div class="ks-foot"><span>ثانوية سلوى — نظام المسارات</span><b>إعداد: أ. بروج م. شعيب</b></div>' +
    "</div>";
  }
  function openPanel(open) {
    if (!ST) return;
    var pn = ST.root.querySelector("#ksPanel"), sh = ST.root.querySelector("#ksShade"), bt = ST.root.querySelector("#ksRecipes");
    pn.hidden = !open; sh.hidden = !open; if (bt) bt.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) { var on = pn.querySelector("button.on"); if (on && on.scrollIntoView) try { on.scrollIntoView({ block: "nearest" }); } catch (e) {} }
  }
  function renderSteps() {
    var box = ST.root.querySelector(".ks-steps"); if (!box) return;
    if (box.getAttribute("data-r") === ST.r.id) return;
    box.setAttribute("data-r", ST.r.id);
    box.innerHTML = stepsFor(ST.r).map(function (n, i) { return (i ? '<span class="sep"></span>' : "") + '<button type="button" data-st="' + (i + 1) + '"><i>' + (i + 1) + "</i><span>" + n[0] + '</span><span class="lx">' + n[1] + "</span></button>"; }).join("");
  }
  function setTip(text, warn) {
    if (!ST) return;
    var p = ST.root.querySelector("#ksTip"), b = ST.root.querySelector("#ksTipBox"), h = ST.root.querySelector("#ksTipH");
    if (p && p.textContent !== text) p.textContent = text;
    if (b) b.classList.toggle("warn", !!warn);
    if (h) h.textContent = warn ? "تنبيه" : ("الخطوة " + ST.stage + ": " + stepName(ST.stage));
  }
  function updateChrome() {
    var root = ST.root, st = ST.stage;
    renderSteps();
    root.querySelectorAll(".ks-rlist button").forEach(function (b) { var on = b.getAttribute("data-rid") === ST.r.id; b.classList.toggle("on", on); b.setAttribute("aria-current", on ? "true" : "false"); });
    var rn = root.querySelector("#ksRName"); if (rn) rn.textContent = ST.r.name + " · ص " + ST.r.page;
    var done = [ST.R.prepDone, ST.R.cook && ST.R.cook.finished, false];
    root.querySelectorAll(".ks-steps button").forEach(function (b) { var n = +b.getAttribute("data-st"); b.classList.toggle("on", n === st); b.classList.toggle("done", n !== st && !!done[n - 1]); });
    root.classList.remove("stage1", "stage2", "stage3"); root.classList.add("stage" + st);
    var nx = root.querySelector("#ksNext");
    var sn = stepsFor(ST.r);
    if (st === 1) { nx.hidden = false; nx.disabled = !ST.R.prepDone; nx.textContent = "التالي: " + sn[1][0] + " ←"; nx.title = sn[1][0] + sn[1][1]; }
    else if (st === 2) { nx.hidden = false; nx.disabled = !(ST.R.cook && ST.R.cook.finished); nx.textContent = "التالي: " + sn[2][0] + " ←"; nx.title = sn[2][0] + sn[2][1]; }
    else { nx.hidden = true; }
    nx.classList.toggle("pulse", !nx.hidden && !nx.disabled);
  }
  function setStage(n) {
    ST.stage = n; ST.drag = null; ST.pid = null; ST.parts.length = 0; ST.rings.length = 0; ST.steam.length = 0;
    resize();
    if (n === 1) initPrep(); else if (n === 2) initCook(); else initServe();
    resize();
    updateChrome(); renderEval();
    if (n === 1) setTip(ST.R.prepDone ? ("اكتمل التحضير — الخطوة التالية: " + stepName(2) + ".") : (recipeNeedsWash(ST.r) ? ("كما في الكتاب: تُغسل المكوّنات المعلَّمة بقطرة الماء في " + washLabel(ST.r) + " قبل التقطيع، ثم تُصفّى من الماء.") : (ST.r.prep.length ? "سيُوضع أول مكوّن على لوح التقطيع الآن." : "هذه الوصفة لا تحتاج إلى تقطيع. الخطوة التالية: " + stepName(2) + ".")), false);
    else if (n === 2) { cookTip(true); }
    else setTip(serveTipNow(), false);
    if (!ST.picking) { try { history.replaceState(null, "", "#sim/" + ST.r.id + "/" + n); } catch (e) {} }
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
      if (t.hasAttribute("data-rid")) { ST.picking = false; openPanel(false); loadRecipe(t.getAttribute("data-rid"), 1); SFX.blip(); }
      else if (t.id === "ksRecipes") { openPanel(ST.root.querySelector("#ksPanel").hidden); SFX.blip(); }
      else if (t.id === "ksPanelX") { openPanel(false); if (ST.picking) { ST.picking = false; setStage(ST.stage); } }
      else if (t.hasAttribute("data-st")) { setStage(+t.getAttribute("data-st")); SFX.blip(); }
      else if (t.id === "ksNext") { if (ST.stage < 3) setStage(ST.stage + 1); }
      else if (t.id === "ksMute") { auMute(!AU.muted); t.innerHTML = AU.muted ? ICON_MUTE : ICON_SOUND; if (!AU.muted) SFX.chime(); }
      else if (t.getAttribute("data-act") === "new") { var ix = RECIPES.indexOf(ST.r); loadRecipe(RECIPES[(ix + 1) % RECIPES.length].id, 1); }
      else if (t.getAttribute("data-act") === "replay") { loadRecipe(ST.r.id, 1); }
    });
    if (document.fonts && document.fonts.load) { document.fonts.load("700 16px Tajawal").then(function () { spriteCache = {}; }, function () {}); }
    on(root.querySelector("#ksShade"), "click", function () { openPanel(false); if (ST.picking) { ST.picking = false; setStage(ST.stage); } });
    ST.picking = !opts.recipe || !!opts.picker;
    loadRecipe(opts.recipe || RECIPES[0].id, opts.stage || 1);
    if (ST.picking) { openPanel(true); setTip("اختيار وصفة من «وصفات الكتاب» لبدء المحاكاة (" + RECIPES.length + " وصفة من الكتاب).", false); }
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
  window.KitchenSim = { mount: mount, unmount: unmount, recipes: RECIPES, drawPreview: function (cv, r) { var g = cv.getContext("2d"); g.clearRect(0, 0, cv.width, cv.height); drawRealisticDishArt(g, r, { cx: cv.width / 2, cy: cv.height / 2 + 2, rx: cv.width * 0.35, ry: cv.height * 0.37 }, 0.72, null, true); } };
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
      else if (key === "grate") { var gg = grGeom(); v = { x: gg.gx, y: gg.gy + (arg === "1" ? 1 : -1) * gg.st * 0.55 }; }
      else if (key === "peel") { var bpp = boardPos(); v = { x: bpp.x + (+arg || 0) * 60, y: bpp.y }; }
      else if (key === "boil") { var bgq = boilGeom(); v = { x: bgq.ox, y: bgq.oy }; }
      else if (key === "slot") { var it = curItem(); if (it) { var bp = boardPos(); v = { x: bp.x + slotX(it, +arg), y: bp.y }; } }
      else if (key === "item") { var it2 = curItem(); if (it2) { var bp2 = boardPos(), Lx = itemLen(it2); v = { x: bp2.x + (+arg) * Lx, y: bp2.y }; } }
      else if (key === "pot") { v = { x: L.pot.cx + (arg ? +arg * L.pot.rx : 0), y: L.pot.cy + (parts[2] ? +parts[2] * L.pot.ry : 0) }; }
      else if (key === "spoon") { var sg = spoonSeg(); v = { x: lerp(sg.x0, sg.x1, 0.4), y: lerp(sg.y0, sg.y1, 0.4) }; }
      else if (key === "tray") { for (var i = 0; i < ST.r.add.length; i++) if (ST.r.add[i].id === arg) v = { x: L.cells[i].x, y: L.cells[i].y - 6 }; }
      else if (key === "knob") v = knobLabelPos(+arg);
      else if (key === "garnish") { ST.r.garnish.forEach(function (gn, i) { if (gn.id === arg) v = { x: L.gcells[i].x, y: L.gcells[i].y }; }); }
      else if (key === "dish") v = { x: L.dish.cx, y: L.dish.cy };
      else if (key === "bowl") { var bo9 = swBowl(); v = { x: bo9.x, y: bo9.y }; }
      else if (key === "bread") { var g9 = swGeom(); v = { x: g9.x + (+arg) * g9.bw, y: g9.y + (+parts[2]) * g9.bh }; }
      else if (key === "surf") { var s9 = surf(); v = { x: s9.cx, y: s9.cy }; }
      else if (key === "sink") v = L.sink ? { x: L.sink.x, y: L.sink.y } : null;
      else if (key === "raw") v = { x: +arg, y: +parts[2] };
      else if (key === "blender") v = L.blender ? { x: L.blender.x, y: L.blender.y } : null;
      else if (key === "oven") v = L.ovenBox ? { x: L.ovenBox.x + L.ovenBox.w / 2, y: L.ovenBox.y + L.ovenBox.h / 2 } : null;
      else if (key === "breast") { var b = ST.R.cook.fl.filter(function (f) { return f.type === "breast"; })[+arg]; if (b) v = flPos(b); }
      if (!v) return null;
      return { x: rc.left + ST.ox + v.x * ST.sc, y: rc.top + ST.oy + v.y * ST.sc };
    }
  };
})();
  