/* Height-field snow: deposited particles, conservative settling, shedding and brushing. */
(function () {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const STEP = 4;
  function deposit(h, index, mass) {
    const weights = [1, 2, 3, 2, 1];
    let total = 0;
    for (let k = -2; k <= 2; k++) if (index + k >= 0 && index + k < h.length) total += weights[k + 2];
    for (let k = -2; k <= 2; k++) if (index + k >= 0 && index + k < h.length) h[index + k] += mass * weights[k + 2] / total;
  }
  function settle(h, dt) {
    for (let i = 0; i < h.length - 1; i++) {
      const difference = h[i] - h[i + 1];
      if (Math.abs(difference) > .65) {
        const transfer = Math.sign(difference) * (Math.abs(difference) - .65) * Math.min(.24, dt * 3);
        h[i] -= transfer; h[i + 1] += transfer;
      }
    }
  }
  function brush(h, center, radius) {
    const removed = [];
    for (let i = Math.max(0, Math.floor(center - radius)); i <= Math.min(h.length - 1, Math.ceil(center + radius)); i++) {
      const strength = Math.max(0, 1 - Math.pow((i - center) / radius, 4));
      const mass = h[i] * strength;
      h[i] -= mass;
      if (mass > .05) removed.push({i, mass});
    }
    return removed;
  }
  function shed(h, limit, emit) {
    for (let i = 0; i < h.length; i++) {
      const edge = Math.min(i, h.length - 1 - i);
      const capacity = Math.min(limit + Math.sin(i * .19) * 2, 2 + edge * 1.8);
      if (h[i] > capacity + 1) {
        const mass = h[i] - capacity * .65;
        h[i] -= mass; emit(i, mass);
      }
    }
  }
  // Pure numerical functions are also exercised by the local regression test.
  if (typeof module !== 'undefined' && module.exports) { module.exports = {deposit, settle, brush, shed}; return; }
  const canvas = document.createElement('canvas');
  canvas.id = 'acbot-snow'; canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const toggle = document.createElement('button');
  toggle.id = 'snow-toggle'; toggle.type = 'button';
  toggle.title = 'Move your pointer across settled snow to brush it away';
  document.body.append(canvas, toggle);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)').matches;
  let paused = reduced.matches;
  try { paused ||= localStorage.getItem('acbot-physical-snow-paused') === '1'; } catch (_) {}
  let width = 0, height = 0, frame = 0, last = 0, clock = 0;
  let flakes = [], fragments = [], visible = [];
  let previousPointer = null;
  const surfaces = Array.from(document.querySelectorAll('main .glass-card, main .pro-beam-wrap, main .hero-stage')).filter(el => !el.parentElement.closest('.glass-card,.pro-beam-wrap,.hero-stage')).map(el => ({el, h: new Float32Array(0), rect:null, active:false}));
  const random = (a, b) => a + Math.random() * (b - a);
  function flake(initial = false) {
    const depth = Math.random();
    return {x:random(-20, width + 20), y:initial ? random(0, height) : random(-70, -5), r:.45 + depth * 1.25,
      vy:32 + depth * 65, phase:random(0, 6.28), alpha:.22 + depth * .56};
  }
  function resize() {
    width = innerWidth; height = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    flakes = Array.from({length:Math.round(clamp(width * height / 2900, 100, coarse ? 170 : 420))}, () => flake(true));
    measure(); draw();
  }
  function measure() {
    visible = [];
    for (const s of surfaces) {
      const r = s.el.getBoundingClientRect();
      s.rect = r;
      s.active = r.width > 30 && r.height > 10 && r.top > 72 && r.top < height + 25 && r.right > 0 && r.left < width &&
        (!s.el.classList.contains('scroll-reveal') || s.el.classList.contains('is-visible'));
      if (!s.active) continue;
      const n = Math.max(8, Math.round((r.width - 24) / STEP));
      if (n !== s.h.length) {
        const old = s.h;
        s.h = Float32Array.from({length:n}, (_, i) => old.length ? old[Math.min(old.length - 1, Math.floor(i / n * old.length))] : 0);
      }
      s.left = r.left + 12; s.dx = (r.width - 24) / (n - 1); s.top = r.top + 1;
      visible.push(s);
    }
    visible.sort((a, b) => a.top - b.top);
  }
  function fragment(x, y, mass, vx, vy, source) {
    if (fragments.length >= 500) return;
    fragments.push({x, y, mass, vx, vy, source, life:0, r:clamp(Math.sqrt(mass), .55, 3.7), spin:random(0, 6.28)});
  }
  function collide(p, oldY, mass, source) {
    for (const s of visible) {
      if (s === source || p.x < s.left || p.x > s.left + (s.h.length - 1) * s.dx) continue;
      const i = clamp(Math.round((p.x - s.left) / s.dx), 0, s.h.length - 1);
      const top = s.top - s.h[i];
      if (oldY <= top + 1 && p.y >= top) { deposit(s.h, i, mass); return true; }
    }
    return false;
  }
  function update(dt) {
    clock += dt;
    for (let i = 0; i < flakes.length; i++) {
      const p = flakes[i], oldY = p.y;
      p.y += p.vy * dt;
      p.x += (8 + Math.sin(clock * .36 + p.phase) * 12) * dt;
      if (collide(p, oldY, p.r * 8, null) || p.y > height + 10 || p.x > width + 30) flakes[i] = flake();
    }
    for (const s of visible) {
      settle(s.h, dt);
      shed(s.h, 16, (i, mass) => {
        const direction = i < s.h.length / 2 ? -1 : 1;
        fragment(s.left + i * s.dx, s.top + 3, mass, direction * random(7, 25), random(15, 38), s);
      });
    }
    for (let i = fragments.length - 1; i >= 0; i--) {
      const p = fragments[i], oldY = p.y;
      p.life += dt; p.vy += 135 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > height + 20 || p.life > 5 || (p.vy > 0 && collide(p, oldY, p.mass, p.source))) fragments.splice(i, 1);
    }
  }
  function drawBank(s) {
    const h = s.h, y = s.top;
    if (!h.some(v => v > .08)) return;
    // Render a compacted, low-frequency surface so individual flakes read as
    // granular buildup instead of a row of cartoon peaks.
    const surface = h.map((v, i) => {
      let total = 0, weight = 0;
      for (let k = -3; k <= 3; k++) {
        const j = clamp(i + k, 0, h.length - 1);
        const w = 4 - Math.abs(k);
        total += h[j] * w; weight += w;
      }
      return total / weight;
    });
    const gradient = ctx.createLinearGradient(0, y - 20, 0, y + 2);
    gradient.addColorStop(0, '#ffffff'); gradient.addColorStop(.60, '#eef3f8'); gradient.addColorStop(.85, '#cedbe7'); gradient.addColorStop(1, '#8393ac');
    ctx.beginPath(); ctx.moveTo(s.left, y);
    for (let i = 0; i < h.length; i++) ctx.lineTo(s.left + i * s.dx, y - surface[i]);
    ctx.lineTo(s.left + (h.length - 1) * s.dx, y); ctx.closePath();
    ctx.fillStyle = gradient; ctx.fill();
    ctx.save(); ctx.clip();
    // Deterministic grain remains fixed in the snow, not flickering random glitter.
    for (let i = 0; i < h.length; i++) {
      const x = s.left + i * s.dx;
      for (let j = 0; j < Math.min(8, surface[i] / 1.7); j++) {
        const seed = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
        const noise = seed - Math.floor(seed);
        ctx.fillStyle = j % 3 ? '#ffffff70' : '#667b9633';
        ctx.fillRect(x + noise * s.dx, y - surface[i] + 1 + j * 1.7, .65 + noise * .55, .65);
      }
    }
    ctx.restore();
    ctx.beginPath();
    for (let i = 0; i < h.length; i++) { const x = s.left + i * s.dx; i ? ctx.lineTo(x, y - surface[i]) : ctx.moveTo(x, y - surface[i]); }
    ctx.strokeStyle = '#ffffffb0'; ctx.lineWidth = .65; ctx.stroke();
  }
  function draw() {
    ctx.clearRect(0, 0, width, height);
    for (const s of visible) drawBank(s);
    for (const p of flakes) {
      ctx.fillStyle = `rgba(234,242,253,${p.alpha})`;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * .72, p.r, .3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#e9f0f6';
    for (const p of fragments) {
      ctx.globalAlpha = Math.min(.9, (5 - p.life) * .6);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * .65, p.spin + p.life * 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function brushAt(x, y, vx) {
    for (const s of visible) {
      const center = (x - s.left) / s.dx;
      const index = clamp(Math.round(center), 0, s.h.length - 1);
      if (x < s.left - 22 || x > s.rect.right + 10 || y < s.top - s.h[index] - 12 || y > s.top + 12) continue;
      for (const {i, mass} of brush(s.h, center, 22 / s.dx)) {
        fragment(s.left + i * s.dx, s.top - s.h[i] - 2, mass, clamp(vx * 3, -150, 150) + random(-35, 35), random(-65, -20), s);
      }
    }
  }
  window.addEventListener('pointermove', e => {
    if (paused || document.documentElement.classList.contains('intro-running')) return;
    const old = previousPointer;
    const dx = old ? e.clientX - old.x : 0, dy = old ? e.clientY - old.y : 0;
    const steps = old ? Math.min(40, Math.ceil(Math.hypot(dx, dy) / 8)) : 1;
    for (let i = 1; i <= Math.max(1, steps); i++) {
      const t = i / Math.max(1, steps);
      brushAt(old ? old.x + dx * t : e.clientX, old ? old.y + dy * t : e.clientY, dx);
    }
    previousPointer = {x:e.clientX, y:e.clientY};
  }, {passive:true});
  document.addEventListener('pointerleave', () => { previousPointer = null; });
  function tick(now) {
    frame = 0;
    if (paused || document.hidden) return;
    const dt = Math.min(.035, (now - last) / 1000 || .016); last = now;
    measure();
    if (!document.documentElement.classList.contains('intro-running')) update(dt);
    draw(); frame = requestAnimationFrame(tick);
  }
  function start() { if (!frame && !paused && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(tick); } }
  function label() { toggle.textContent = paused ? 'Resume snow' : 'Pause snow'; toggle.setAttribute('aria-label', toggle.textContent); toggle.setAttribute('aria-pressed', String(!paused)); }
  toggle.addEventListener('click', () => {
    paused = !paused; label();
    try { localStorage.setItem('acbot-physical-snow-paused', paused ? '1' : '0'); } catch (_) {}
    if (paused) { cancelAnimationFrame(frame); frame = 0; } else start();
  });
  reduced.addEventListener('change', e => { paused = e.matches; label(); if (paused) { cancelAnimationFrame(frame); frame = 0; } else start(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else start(); });
  window.addEventListener('resize', resize, {passive:true});
  window.addEventListener('scroll', () => { previousPointer = null; if (paused) { measure(); draw(); } }, {passive:true});
  resize(); label(); start();
})();
