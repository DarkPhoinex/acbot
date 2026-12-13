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
  function shake(h, travel, speed, emit) {
    if (Math.abs(travel) < .1) return;
    const force = 1 - Math.exp(-Math.abs(travel) / 18);
    for (let i = 0; i < h.length; i++) {
      const edge = Math.min(i, h.length - 1 - i);
      // Loose powder at the lip breaks away first; deeper piles shed more.
      const loose = Math.max(0, h[i] - .03);
      const mass = loose * force * (edge < 8 ? 1 : .85);
      if (mass > .002) { const oldHeight = h[i]; h[i] -= mass; emit(i, mass, oldHeight); }
    }
  }
  // Pure numerical functions are also exercised by the local regression test.
  if (typeof module !== 'undefined' && module.exports) { module.exports = {deposit, settle, brush, shed, shake}; return; }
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
  const mobile = coarse || innerWidth < 768;
  let paused = reduced.matches;
  try { paused ||= localStorage.getItem('acbot-physical-snow-paused') === '1'; } catch (_) {}
  let width = 0, height = 0, frame = 0, last = 0, clock = 0;
  let flakes = [], fragments = [], visible = [];
  let previousPointer = null;
  let lastScroll = scrollY, scrollDelta = 0, scrollSpeed = 0, geometryDirty = true, measuredAt = 0, scrolledAt = -1000;
  const surfaces = Array.from(document.querySelectorAll('main .glass-card, main .pro-beam-wrap')).filter(el => !el.parentElement.closest('.glass-card,.pro-beam-wrap')).map(el => ({el, h: new Float32Array(0), rect:null, active:false, bank:document.createElement('canvas'), bankAt:-1000}));
  const random = (a, b) => a + Math.random() * (b - a);
  function flake(initial = false) {
    const depth = Math.random();
    return {x:random(-20, width + 20), y:initial ? random(0, height) : random(-70, -5), r:.45 + depth * 1.25,
      vy:32 + depth * 65, phase:random(0, 6.28), alpha:.22 + depth * .56, depth:.18 + depth * .5};
  }
  function resize() {
    width = innerWidth; height = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, mobile ? 1 : 1.5);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!flakes.length) flakes = Array.from({length:Math.round(clamp(width * height / (mobile ? 5200 : 3600), 55, mobile ? 95 : 300))}, () => flake(true));
    geometryDirty = true;
    measure(); draw();
  }
  function measure() {
    const now = performance.now();
    // Cache document geometry; normal scrolling needs only subtraction, no layout reads.
    const readLayout = geometryDirty || (now - scrolledAt > 150 && now - measuredAt > (mobile ? 400 : 100));
    if (readLayout) { geometryDirty = false; measuredAt = now; }
    visible = [];
    for (const s of surfaces) {
      if (readLayout || !s.rect) {
        const box = s.el.getBoundingClientRect();
        s.rect = {left:box.left, right:box.right, width:box.width, height:box.height, documentTop:box.top + scrollY};
      }
      const r = s.rect, top = r.documentTop - scrollY;
      s.previousTop = s.top ?? top + 1;
      s.top = top + 1;
      s.active = r.width > 30 && r.height > 10 && top > -35 && top < height + 35 && r.right > 0 && r.left < width &&
        (!s.el.classList.contains('scroll-reveal') || s.el.classList.contains('is-visible'));
      if (!s.active) continue;
      const n = Math.max(8, Math.round((r.width - 24) / (mobile ? 6 : STEP)));
      if (n !== s.h.length) {
        const old = s.h;
        s.h = Float32Array.from({length:n}, (_, i) => old.length ? old[Math.min(old.length - 1, Math.floor(i / n * old.length))] : 0);
        s.bankAt = -1000;
      }
      s.left = r.left + 12; s.dx = (r.width - 24) / (n - 1); s.top = top + 1;
      visible.push(s);
    }
    visible.sort((a, b) => a.top - b.top);
  }
  function fragment(x, y, mass, vx, vy, source, loose = false) {
    if (fragments.length >= (mobile ? 100 : 260)) return;
    fragments.push({x, y, mass, vx, vy, source, loose, life:0, r:clamp(Math.sqrt(mass * (loose ? 2.5 : 1)), .55, loose ? 7 : 3.7), spin:random(0, 6.28)});
  }
  function collide(p, oldY, mass, source) {
    for (const s of visible) {
      if (s === source || p.x < s.left || p.x > s.left + (s.h.length - 1) * s.dx) continue;
      const i = clamp(Math.round((p.x - s.left) / s.dx), 0, s.h.length - 1);
      const top = s.top - s.h[i];
      const previousTop = s.previousTop - s.h[i];
      if (oldY <= previousTop + 1 && p.y >= top && Math.abs(scrollDelta) < height * .5) { deposit(s.h, i, mass); return true; }
    }
    return false;
  }
  function update(dt) {
    clock += dt;
    for (const s of surfaces) {
      if (!s.h.length || s.previousTop < -35 || s.previousTop > height + 35) continue;
      let carry = 0, carryX = 0, carryY = 0;
      shake(s.h, scrollDelta, scrollSpeed, (i, mass, oldHeight) => {
        carry += mass;
        carryX += (s.left + i * s.dx) * mass;
        carryY += (s.previousTop - oldHeight * .5) * mass;
        if (carry < (mobile ? 3 : 2)) return;
        const direction = i < s.h.length / 2 ? -1 : 1;
        // Detached powder lags behind the moving edge, then accelerates downward.
        fragment(carryX / carry, carryY / carry, carry, direction * random(16, 55), random(0, 12), s, true);
        carry = 0; carryX = 0; carryY = 0;
      });
      if (carry > 0) fragment(carryX / carry, carryY / carry, carry, random(-25, 25), 8, s, true);
      // Invalidate immediately: the detached layer must disappear from the card
      // in the same frame that it becomes airborne.
      if (Math.abs(scrollDelta) > .1) s.bankAt = -1000;
    }
    for (let i = 0; i < flakes.length; i++) {
      const p = flakes[i], oldY = p.y;
      p.y += p.vy * dt - scrollDelta * p.depth;
      p.x += (8 + Math.sin(clock * .36 + p.phase) * 12) * dt;
      if (collide(p, oldY, p.r * (mobile ? 12 : 8), null) || p.y > height + 10 || p.x > width + 30) flakes[i] = flake();
      else if (p.y < -75) { p.y = height + random(0, 35); p.x = random(0, width); }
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
      p.life += dt; p.vy += 210 * dt; p.vx *= Math.exp(-dt * .8); p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > height + 20 || p.life > 5 || (p.vy > 0 && collide(p, oldY, p.mass, p.source))) fragments.splice(i, 1);
    }
  }
  function drawBank(s) {
    const now = performance.now();
    if (now - s.bankAt < (mobile ? 120 : 65)) { ctx.drawImage(s.bank, s.left, s.top - 26); return; }
    s.bankAt = now;
    const h = s.h, y = 26, left = s.left;
    s.bank.width = Math.ceil(s.rect.width - 24); s.bank.height = 30;
    const bankContext = s.bank.getContext('2d');
    renderBank(s, bankContext, h, y);
    ctx.drawImage(s.bank, left, s.top - 26);
  }
  function renderBank(s, ctx, h, y) {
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
    ctx.beginPath(); ctx.moveTo(0, y);
    for (let i = 0; i < h.length; i++) ctx.lineTo(i * s.dx, y - surface[i]);
    ctx.lineTo((h.length - 1) * s.dx, y); ctx.closePath();
    ctx.fillStyle = gradient; ctx.fill();
    ctx.save(); ctx.clip();
    // Deterministic grain remains fixed in the snow, not flickering random glitter.
    for (let i = 0; i < h.length; i++) {
      const x = i * s.dx;
      for (let j = 0; j < Math.min(8, surface[i] / 1.7); j++) {
        const seed = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
        const noise = seed - Math.floor(seed);
        ctx.fillStyle = j % 3 ? '#ffffff70' : '#667b9633';
        ctx.fillRect(x + noise * s.dx, y - surface[i] + 1 + j * 1.7, .65 + noise * .55, .65);
      }
    }
    ctx.restore();
    ctx.beginPath();
    for (let i = 0; i < h.length; i++) { const x = i * s.dx; i ? ctx.lineTo(x, y - surface[i]) : ctx.moveTo(x, y - surface[i]); }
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
      s.bankAt = -1000;
    }
  }
  window.addEventListener('pointermove', e => {
    if (paused || e.pointerType === 'touch') return;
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
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    scrollDelta = scrollY - lastScroll; lastScroll = scrollY;
    scrollSpeed += (clamp(scrollDelta / dt, -3000, 3000) - scrollSpeed) * .35;
    measure();
    if (!document.documentElement.classList.contains('intro-running')) update(dt);
    draw(); frame = requestAnimationFrame(tick);
  }
  function start() { if (!frame && !paused && !document.hidden) { lastScroll = scrollY; last = performance.now(); frame = requestAnimationFrame(tick); } }
  function label() { toggle.textContent = paused ? 'Resume snow' : 'Pause snow'; toggle.setAttribute('aria-label', toggle.textContent); toggle.setAttribute('aria-pressed', String(!paused)); }
  toggle.addEventListener('click', () => {
    paused = !paused; label();
    try { localStorage.setItem('acbot-physical-snow-paused', paused ? '1' : '0'); } catch (_) {}
    if (paused) { cancelAnimationFrame(frame); frame = 0; } else start();
  });
  reduced.addEventListener('change', e => { paused = e.matches; label(); if (paused) { cancelAnimationFrame(frame); frame = 0; } else start(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else start(); });
  window.addEventListener('resize', resize, {passive:true});
  window.addEventListener('scroll', () => { scrolledAt = performance.now(); previousPointer = null; if (paused) { measure(); draw(); } }, {passive:true});
  const resizeObserver = new ResizeObserver(() => { geometryDirty = true; });
  surfaces.forEach(s => resizeObserver.observe(s.el));
  document.querySelectorAll('main section').forEach(el => resizeObserver.observe(el));
  resize(); label(); start();
})();
