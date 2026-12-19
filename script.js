(function(){
  var $ = function(id){ return document.getElementById(id); };
  var cv = $('cv'), ctx = cv.getContext('2d'), stage = $('stage');
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2;

  /* ---------- saved settings ---------- */
  var best = 0, soundOn = true;
  try { best = parseInt(localStorage.getItem('machhar-best') || '0', 10) || 0; } catch (e) {}
  try { soundOn = localStorage.getItem('machhar-sound') !== 'off'; } catch (e) {}

  /* ---------- state ---------- */
  var W = 0, H = 0, S = 1, DPR = 1;
  var dada = { cx: 0, cy: 0, bw: 0, bh: 0, hx: 0, hy: 0 };
  var state = 'ready';
  var time = 0, t = 0, spawnT = 0;
  var score = 0, kills = 0, sleep = 100, streak = 0, streakT = 0;
  var mosq = [], splats = [], parts = [], rings = [], floaters = [], toasts = [];
  var flash = 0, shake = 0, overT = null;
  var demo = [
    { a: 0, r: 1.0, sp: 0.9, fast: false },
    { a: 2.1, r: 1.35, sp: -0.7, fast: true },
    { a: 4.2, r: 1.7, sp: 0.55, fast: false }
  ];

  /* ---------- sound ---------- */
  var AC = null;
  function audioInit(){
    try {
      if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C(); }
      if (AC && AC.state === 'suspended') AC.resume();
    } catch (e) {}
  }
  function tone(f1, f2, dur, type, vol){
    if (!soundOn || !AC) return;
    try {
      var o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime;
      o.type = type;
      o.frequency.setValueAtTime(f1, n);
      o.frequency.exponentialRampToValueAtTime(f2, n + dur);
      g.gain.setValueAtTime(vol, n);
      g.gain.exponentialRampToValueAtTime(0.001, n + dur);
      o.connect(g); g.connect(AC.destination);
      o.start(n); o.stop(n + dur + 0.02);
    } catch (e) {}
  }
  function sound(k, m){
    if (k === 'kill') tone(480 + (m || 1) * 80, 150, 0.12, 'triangle', 0.14);
    else if (k === 'hurt') tone(190, 70, 0.25, 'sawtooth', 0.09);
    else if (k === 'miss') tone(260, 200, 0.05, 'sine', 0.04);
    else if (k === 'start') tone(330, 700, 0.16, 'triangle', 0.1);
    else if (k === 'over') tone(320, 55, 0.7, 'sawtooth', 0.11);
  }
  function vibrate(p){ try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  function syncSound(){
    var b = document.querySelectorAll('.snd');
    for (var i = 0; i < b.length; i++) b[i].textContent = 'Awaaz: ' + (soundOn ? 'ON' : 'OFF');
  }
  var sb = document.querySelectorAll('.snd');
  for (var si = 0; si < sb.length; si++) {
    sb[si].addEventListener('click', function(){
      soundOn = !soundOn;
      try { localStorage.setItem('machhar-sound', soundOn ? 'on' : 'off'); } catch (e) {}
      syncSound(); audioInit();
    });
  }
  syncSound();

  /* ---------- layout ---------- */
  function layout(){
    S = Math.max(0.6, Math.min(1.25, Math.min(W / 330, H / 500)));
    dada.cx = W / 2;
    dada.cy = H / 2 + 6 * S;
    dada.bw = 260 * S;
    dada.bh = 132 * S;
    dada.hx = dada.cx - 78 * S;
    dada.hy = dada.cy;
  }
  function resize(){
    var r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    layout();
  }
  if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
  window.addEventListener('resize', resize);
  resize();

  /* ---------- hud ---------- */
  var elScore = $('score'), elCombo = $('combo'), elBar = $('barfill');
  var pbar = document.querySelector('.bar');
  function mult(){ return streak > 0 ? Math.min(5, 1 + Math.floor((streak - 1) / 3)) : 1; }
  function ui(){
    elScore.textContent = score;
    var m = mult();
    elCombo.textContent = 'x' + m;
    elCombo.classList.toggle('hot', m > 1);
    var p = Math.max(0, sleep);
    elBar.style.width = p + '%';
    elBar.style.background = 'hsl(' + Math.round(p * 1.3) + ' 70% 55%)';
    pbar.setAttribute('aria-valuenow', Math.round(p));
  }

  /* ---------- game flow ---------- */
  function start(){
    audioInit();
    clearTimeout(overT);
    mosq = []; splats = []; parts = []; rings = []; floaters = []; toasts = [];
    score = 0; kills = 0; sleep = 100; streak = 0; streakT = 0;
    t = 0; spawnT = 0.7; flash = 0; shake = 0;
    $('start').hidden = true; $('over').hidden = true;
    state = 'play';
    sound('start');
    ui();
  }
  function msg(s){
    if (s < 10) return 'Kal raat machharon ki jeet hui.';
    if (s < 30) return 'Thodi neend aayi, par aur practice chahiye.';
    if (s < 70) return 'Badhiya! Machhar ab Dadaji se darte hain.';
    return 'Machhar-mukt kamre ke asli hero!';
  }
  function end(){
    state = 'over';
    sound('over'); vibrate([30, 40, 60]);
    var nb = score > best;
    if (nb) { best = score; try { localStorage.setItem('machhar-best', String(best)); } catch (e) {} }
    $('oScore').textContent = score;
    $('oKills').textContent = kills;
    $('oBest').textContent = best;
    $('newBest').hidden = !nb;
    $('oMsg').textContent = msg(score);
    clearTimeout(overT);
    overT = setTimeout(function(){ $('over').hidden = false; $('again').focus({ preventScroll: true }); }, 600);
  }
  function hurt(n){
    sleep = Math.max(0, sleep - n);
    flash = 1;
    shake = RM ? 0 : 0.25;
    sound('hurt'); vibrate(20);
    ui();
    if (sleep <= 0 && state === 'play') end();
  }
  $('go').addEventListener('click', start);
  $('again').addEventListener('click', start);
  if (best > 0) { $('sBest').hidden = false; $('sBest').textContent = 'Best score: ' + best; }

  /* ---------- mosquitoes ---------- */
  function spawn(){
    var fast = Math.random() < Math.min(0.35, 0.06 + t / 220);
    var side = Math.floor(Math.random() * 4), pad = 26, x, y;
    if (side === 0) { x = Math.random() * W; y = -pad; }
    else if (side === 1) { x = W + pad; y = Math.random() * H; }
    else if (side === 2) { x = Math.random() * W; y = H + pad; }
    else { x = -pad; y = Math.random() * H; }
    var base = Math.max(70, Math.min(150, W * 0.2)) * (1 + Math.min(t / 100, 0.9));
    var a = Math.random() * TAU, r = Math.random() * 20 * S;
    mosq.push({
      x: x, y: y, ang: 0, age: 0, state: 'fly', fast: fast,
      sp: base * (fast ? 1.7 : 1) * (0.9 + Math.random() * 0.25),
      wf: 5 + Math.random() * 3, ph: Math.random() * TAU, wa: fast ? 0.5 : 0.95,
      ox: Math.cos(a) * r, oy: Math.sin(a) * r,
      bites: 0, bloat: 0, biteT: 0,
      sz: (fast ? 1.35 : 1.6) * Math.max(0.8, S)
    });
  }
  function updateM(m, dt){
    m.age += dt;
    var tx = dada.hx + m.ox, ty = dada.hy + 2 * S + m.oy;
    if (m.state === 'fly') {
      var dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy);
      if (d < 10 * S) { m.state = 'bite'; m.biteT = 0.35; }
      else {
        var wob = Math.sin(m.age * m.wf + m.ph) * m.wa * Math.min(1, d / (120 * S));
        m.ang = Math.atan2(dy, dx) + wob;
        m.x += Math.cos(m.ang) * m.sp * dt;
        m.y += Math.sin(m.ang) * m.sp * dt;
      }
    } else {
      m.x = tx + Math.sin(m.age * 25) * 1.2;
      m.y = ty + Math.cos(m.age * 21) * 1.2;
      m.ang = Math.atan2(dada.hy - m.y, dada.hx - m.x);
      m.biteT -= dt;
      if (m.biteT <= 0) {
        m.bites++; m.bloat = Math.min(1, m.bites / 4); m.biteT = 0.85;
        rings.push({ x: m.x, y: m.y, life: 0.4, c: '229,72,77' });
        hurt(5);
      }
    }
  }
  function kill(m){
    mosq.splice(mosq.indexOf(m), 1);
    streak++; streakT = 1.6;
    var mu = mult(), pts = (m.fast ? 3 : 1) * mu;
    score += pts; kills++;
    var drops = [];
    for (var i = 0; i < 6; i++) drops.push({ a: Math.random() * TAU, d: (8 + Math.random() * 12) * S, r: (1.5 + Math.random() * 3) * S });
    splats.push({ x: m.x, y: m.y, r: (8 + Math.random() * 5) * S, drops: drops, life: 6, fed: m.bloat > 0 });
    for (var j = 0; j < 9; j++) {
      var a = Math.random() * TAU, v = 60 + Math.random() * 120;
      parts.push({ x: m.x, y: m.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45, c: m.bloat > 0 ? '#e5484d' : (m.fast ? '#ffb84a' : '#f3ecdf'), r: 1.5 + Math.random() * 2 });
    }
    rings.push({ x: m.x, y: m.y, life: 0.35, c: '255,184,74' });
    floaters.push({ text: '+' + pts, x: m.x, y: m.y - 10, life: 0.9, big: mu > 1 });
    sound('kill', mu); vibrate(8);
    ui();
  }

  /* ---------- input ---------- */
  function inBed(x, y){
    return Math.abs(x - dada.cx) < dada.bw / 2 && Math.abs(y - dada.cy) < dada.bh / 2;
  }
  cv.addEventListener('pointerdown', function(e){
    e.preventDefault();
    audioInit();
    var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (state !== 'play') return;
    var best_ = null, bd = 1e9;
    for (var i = 0; i < mosq.length; i++) {
      var m = mosq[i], d = Math.hypot(m.x - x, m.y - y), rad = Math.max(34, 18 * m.sz);
      if (d < rad && d < bd) { best_ = m; bd = d; }
    }
    if (best_) kill(best_);
    else if (inBed(x, y)) {
      hurt(6);
      toasts.push({ text: 'Dadaji ko mat maaro!', x: x, y: y - 20, life: 1.1 });
      rings.push({ x: x, y: y, life: 0.4, c: '229,72,77' });
    } else {
      rings.push({ x: x, y: y, life: 0.3, c: '163,160,200' });
      sound('miss');
    }
  });

  /* ---------- update ---------- */
  function update(dt){
    time += dt;
    if (state === 'play') {
      t += dt;
      spawnT -= dt;
      if (spawnT <= 0 && mosq.length < 16) {
        spawn();
        spawnT = Math.max(0.4, 1.5 - t * 0.017) * (0.8 + Math.random() * 0.4);
      }
      var biters = 0;
      for (var i = 0; i < mosq.length; i++) {
        updateM(mosq[i], dt);
        if (state !== 'play') break;
        if (mosq[i] && mosq[i].state === 'bite') biters++;
      }
      if (biters === 0 && state === 'play') sleep = Math.min(100, sleep + 1.6 * dt);
      if (streakT > 0) { streakT -= dt; if (streakT <= 0) streak = 0; }
      ui();
    }
    var k;
    for (k = splats.length - 1; k >= 0; k--) { splats[k].life -= dt; if (splats[k].life <= 0) splats.splice(k, 1); }
    for (k = parts.length - 1; k >= 0; k--) {
      var p = parts[k]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92;
      if (p.life <= 0) parts.splice(k, 1);
    }
    for (k = rings.length - 1; k >= 0; k--) { rings[k].life -= dt; if (rings[k].life <= 0) rings.splice(k, 1); }
    for (k = floaters.length - 1; k >= 0; k--) { floaters[k].life -= dt; floaters[k].y -= 40 * dt; if (floaters[k].life <= 0) floaters.splice(k, 1); }
    for (k = toasts.length - 1; k >= 0; k--) { toasts[k].life -= dt; toasts[k].y -= 18 * dt; if (toasts[k].life <= 0) toasts.splice(k, 1); }
    if (flash > 0) flash = Math.max(0, flash - dt * 2.2);
    if (shake > 0) shake = Math.max(0, shake - dt);
  }

  /* ---------- drawing ---------- */
  function rr(x, y, w, h, r, fill){
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function drawRoom(){
    var g = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
    g.addColorStop(0, '#2d2c5c'); g.addColorStop(1, '#14143a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.04)'; ctx.lineWidth = 1;
    var step = 54 * S;
    for (var x = (W / 2) % step; x < W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    ctx.save();
    ctx.translate(W * 0.06, H * 0.05);
    ctx.transform(1, 0, 0.4, 1, 0, 0);
    ctx.fillStyle = 'rgba(190,205,255,.06)';
    var ww = W * 0.34, wh = H * 0.26;
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) {
      ctx.fillRect(i * ww / 2 + 3, j * wh / 2 + 3, ww / 2 - 6, wh / 2 - 6);
    }
    ctx.restore();
  }
  function drawBed(){
    var cx = dada.cx, cy = dada.cy, bw = dada.bw, bh = dada.bh, hx = dada.hx, hy = dada.hy;
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    rr(cx - bw / 2 - 4 * S, cy - bh / 2 + 2 * S, bw + 16 * S, bh + 18 * S, 16 * S, 'rgba(0,0,0,.3)');
    rr(cx - bw / 2 - 8 * S, cy - bh / 2 - 8 * S, bw + 16 * S, bh + 16 * S, 16 * S, '#7a4b2e');
    rr(cx - bw / 2, cy - bh / 2, bw, bh, 10 * S, '#e3d9c2');
    rr(cx - bw / 2 + 8 * S, cy - bh / 2 + 14 * S, 62 * S, bh - 28 * S, 12 * S, '#f3ecdc');
    var bx = cx - bw / 2 + 78 * S, bwid = bw - 78 * S - 4 * S;
    rr(bx, cy - bh / 2 + 4 * S, bwid, bh - 8 * S, 8 * S, '#2f7f86');
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 2 * S;
    var x, y;
    for (x = bx + 26 * S; x < bx + bwid - 6 * S; x += 26 * S) { ctx.beginPath(); ctx.moveTo(x, cy - bh / 2 + 8 * S); ctx.lineTo(x, cy + bh / 2 - 8 * S); ctx.stroke(); }
    for (y = cy - bh / 2 + 26 * S; y < cy + bh / 2 - 8 * S; y += 26 * S) { ctx.beginPath(); ctx.moveTo(bx + 4 * S, y); ctx.lineTo(bx + bwid - 4 * S, y); ctx.stroke(); }
    rr(bx, cy - bh / 2 + 4 * S, 10 * S, bh - 8 * S, 6 * S, '#3b97a0');

    var pulse = (Math.sin(time * 2.2) + 1) / 2;
    ctx.fillStyle = '#f2efe6';
    ctx.beginPath(); ctx.arc(hx - 25 * S, hy - 6 * S, 7 * S, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(hx + 25 * S, hy - 6 * S, 7 * S, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b87a52';
    ctx.beginPath(); ctx.arc(hx - 28 * S, hy + 2 * S, 5 * S, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(hx + 28 * S, hy + 2 * S, 5 * S, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c68a5e';
    ctx.beginPath(); ctx.arc(hx, hy, 28 * S, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2 * S; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(hx - 10 * S, hy - 8 * S, 4.5 * S, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx + 10 * S, hy - 8 * S, 4.5 * S, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = '#b4764d';
    ctx.beginPath(); ctx.arc(hx, hy + 2 * S, 4 * S, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f7f4ec';
    ctx.beginPath(); ctx.ellipse(hx - 7 * S, hy + 10 * S, 8 * S, 3.2 * S, 0.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx + 7 * S, hy + 10 * S, 8 * S, 3.2 * S, -0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3a1d16';
    ctx.beginPath(); ctx.ellipse(hx, hy + 18 * S, (3 + pulse * 1.5) * S, (2 + pulse * 2.5) * S, 0, 0, TAU); ctx.fill();

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var i = 0; i < 3; i++) {
      var ph = (time * 0.5 + i / 3) % 1;
      ctx.globalAlpha = (1 - ph) * 0.9;
      ctx.fillStyle = '#f3ecdf';
      ctx.font = '800 ' + ((12 + ph * 12) * S) + 'px "Baloo 2", sans-serif';
      ctx.fillText('z', hx + (22 + ph * 30) * S, hy - (34 + ph * 54) * S);
    }
    ctx.globalAlpha = 1;
  }
  function drawSplats(){
    for (var i = 0; i < splats.length; i++) {
      var s = splats[i], a = Math.min(1, s.life / 2) * 0.75;
      ctx.fillStyle = 'rgba(' + (s.fed ? '200,40,50' : '170,150,120') + ',' + a + ')';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
      for (var j = 0; j < s.drops.length; j++) {
        var d = s.drops[j];
        ctx.beginPath(); ctx.arc(s.x + Math.cos(d.a) * (s.r + d.d), s.y + Math.sin(d.a) * (s.r + d.d), d.r, 0, TAU); ctx.fill();
      }
    }
  }
  function drawMosq(m){
    var k = m.sz;
    var body = m.fast ? '#ffb84a' : '#ece6d6';
    var fl = Math.sin(m.age * 70 + (m.ph || 0));
    ctx.save();
    ctx.translate(m.x, m.y); ctx.rotate(m.ang);
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.ellipse(3 * k, 7 * k, 9 * k, 3 * k, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#a7a3cf'; ctx.lineWidth = 0.9 * k; ctx.lineCap = 'round';
    var sg, li;
    for (sg = -1; sg <= 1; sg += 2) {
      for (li = -1; li <= 1; li++) {
        ctx.beginPath();
        ctx.moveTo(li * 1.6 * k, 0);
        ctx.quadraticCurveTo(li * 2 * k - 2 * k, sg * 6 * k, li * 3 * k - 5 * k, sg * 10.5 * k);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.strokeStyle = 'rgba(20,19,58,.55)'; ctx.lineWidth = 0.7;
    for (sg = -1; sg <= 1; sg += 2) {
      ctx.beginPath();
      ctx.ellipse(-5 * k, sg * (5 + fl * 1.3) * k, 8 * k, 2.4 * k, -sg * 0.8, 0, TAU);
      ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = '#15133a'; ctx.lineWidth = 1.1 * k;
    var abd = m.bloat > 0.15 ? '#e5484d' : body;
    ctx.fillStyle = abd;
    ctx.beginPath(); ctx.ellipse(-8 * k, 0, 7 * k, (2.4 + m.bloat * 2.2) * k, 0, 0, TAU); ctx.fill(); ctx.stroke();
    if (m.bloat <= 0.15) {
      ctx.lineWidth = 0.9 * k; ctx.strokeStyle = '#3a3550';
      for (var q = 0; q < 2; q++) {
        ctx.beginPath(); ctx.moveTo((-9 - q * 3.2) * k, -2.2 * k); ctx.lineTo((-9 - q * 3.2) * k, 2.2 * k); ctx.stroke();
      }
    }
    ctx.strokeStyle = '#15133a'; ctx.lineWidth = 1.1 * k; ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, 0, 4.2 * k, 3 * k, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(5.2 * k, 0, 2.2 * k, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1 * k;
    ctx.beginPath(); ctx.moveTo(7 * k, 0); ctx.lineTo(12.5 * k, 0); ctx.stroke();
    ctx.restore();
  }
  function draw(){
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 16, (Math.random() - 0.5) * shake * 16);
    drawRoom();
    drawBed();
    drawSplats();
    var i;
    if (state === 'ready') {
      for (i = 0; i < demo.length; i++) {
        var d = demo[i], a = d.a + time * d.sp, rad = 110 * S * d.r;
        var px = dada.hx + Math.cos(a) * rad, py = dada.hy + Math.sin(a) * rad * 0.8;
        drawMosq({ x: px, y: py, ang: a + (d.sp > 0 ? Math.PI / 2 : -Math.PI / 2), sz: (d.fast ? 1.35 : 1.6) * Math.max(0.8, S), fast: d.fast, bloat: 0, age: time, ph: i });
      }
    } else {
      for (i = 0; i < mosq.length; i++) drawMosq(mosq[i]);
    }
    for (i = 0; i < parts.length; i++) {
      var p = parts[i];
      ctx.globalAlpha = Math.max(0, p.life / 0.45);
      ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (i = 0; i < rings.length; i++) {
      var rg = rings[i], pr = 1 - rg.life / 0.4;
      ctx.strokeStyle = 'rgba(' + rg.c + ',' + Math.max(0, 1 - pr) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(rg.x, rg.y, 8 + pr * 22, 0, TAU); ctx.stroke();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (i = 0; i < floaters.length; i++) {
      var f = floaters[i];
      ctx.globalAlpha = Math.min(1, f.life * 2);
      ctx.font = '800 ' + (f.big ? 26 : 20) + 'px "Baloo 2", sans-serif';
      ctx.lineWidth = 4; ctx.strokeStyle = '#10102a'; ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.big ? '#ffb84a' : '#f3ecdf'; ctx.fillText(f.text, f.x, f.y);
    }
    for (i = 0; i < toasts.length; i++) {
      var ts = toasts[i];
      ctx.globalAlpha = Math.min(1, ts.life * 2);
      ctx.font = '800 20px "Baloo 2", sans-serif';
      var tw = ctx.measureText(ts.text).width, tx = Math.max(tw / 2 + 8, Math.min(W - tw / 2 - 8, ts.x));
      ctx.lineWidth = 5; ctx.strokeStyle = '#10102a'; ctx.strokeText(ts.text, tx, ts.y);
      ctx.fillStyle = '#e5484d'; ctx.fillText(ts.text, tx, ts.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (flash > 0) {
      var vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.7);
      vg.addColorStop(0, 'rgba(229,72,77,0)');
      vg.addColorStop(1, 'rgba(229,72,77,' + (flash * 0.45) + ')');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
  }

  /* ---------- loop ---------- */
  var last = performance.now();
  document.addEventListener('visibilitychange', function(){ last = performance.now(); });
  function frame(now){
    var dt = (now - last) / 1000; last = now;
    if (dt > 0.05) dt = 0.05;
    if (dt < 0) dt = 0;
    if (W && H) { update(dt); draw(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  ui();
})();
