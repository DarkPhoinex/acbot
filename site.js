(function initAGate(){const gate=document.getElementById('a-gate');if(!gate||sessionStorage.getItem('acbot-a-gate')==='done') {if(gate)gate.remove();return;}const canvas=document.getElementById('a-gate-canvas'),ctx=canvas.getContext('2d'),mark=document.querySelector('.a-gate__mark'),status=document.getElementById('a-gate-status'),clear=document.getElementById('a-gate-clear');let drawing=false,points=[];const resize=()=>{const r=mark.getBoundingClientRect();canvas.width=r.width*devicePixelRatio;canvas.height=r.height*devicePixelRatio;canvas.style.width=r.width+'px';canvas.style.height=r.height+'px';ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);};const point=e=>{const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};const draw=()=>{ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);if(!points.length)return;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle='#d8b4ff';ctx.shadowColor='#a855f7';ctx.shadowBlur=18;ctx.lineWidth=7;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();};const reset=()=>{points=[];draw();status.textContent='Waiting for your mark…';status.classList.remove('is-good');};const validate=()=>{if(points.length<40)return false;const r=points.reduce((a,p)=>({minX:Math.min(a.minX,p.x),maxX:Math.max(a.maxX,p.x),minY:Math.min(a.minY,p.y),maxY:Math.max(a.maxY,p.y)}),{minX:1e9,maxX:-1e9,minY:1e9,maxY:-1e9});const w=r.maxX-r.minX,h=r.maxY-r.minY,cx=(r.minX+r.maxX)/2,top=points.filter(p=>p.y<r.minY+h*.2),leftBase=points.filter(p=>p.y>r.minY+h*.72&&p.x<cx-w*.18),rightBase=points.filter(p=>p.y>r.minY+h*.72&&p.x>cx+w*.18);let cross=0;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=Math.abs(b.x-a.x),dy=Math.abs(b.y-a.y),mid=(a.y+b.y)/2;if(dx>w*.035&&dy/dx<.55&&mid>r.minY+h*.35&&mid<r.minY+h*.7)cross=Math.max(cross,dx);}return h>mark.clientHeight*.55&&w>mark.clientWidth*.32&&Math.abs((top.reduce((s,p)=>s+p.x,0)/(top.length||1))-cx)<w*.24&&leftBase.length>2&&rightBase.length>2&&cross>w*.16;};const finish=()=>{drawing=false;if(validate()){status.textContent='A recognized — opening ACBot…';status.classList.add('is-good');gate.classList.add('is-complete');sessionStorage.setItem('acbot-a-gate','done');setTimeout(()=>gate.remove(),1100);}else{status.textContent='Almost — trace the two legs and crossbar of the A';setTimeout(()=>{if(!gate.classList.contains('is-complete'))status.textContent='Try again…';},1600);}};canvas.addEventListener('pointerdown',e=>{drawing=true;points=[point(e)];canvas.setPointerCapture(e.pointerId);draw();});canvas.addEventListener('pointermove',e=>{if(drawing){points.push(point(e));draw();}});canvas.addEventListener('pointerup',finish);canvas.addEventListener('pointercancel',finish);clear.addEventListener('click',reset);window.addEventListener('resize',resize);resize();})();

(function initLiquidCursor(){if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||window.matchMedia('(pointer: coarse)').matches)return;const r=document.createElement('div');r.className='liquid-cursor';const t=document.createElement('div');t.className='liquid-cursor__trail';const c=document.createElement('div');c.className='liquid-cursor__core';r.append(t,c);document.body.appendChild(r);const p={x:-100,y:-100},q={x:-100,y:-100};window.addEventListener('pointermove',e=>{q.x=e.clientX;q.y=e.clientY;r.classList.add('is-active');r.classList.toggle('is-hovering',!!e.target.closest('a,button,.glass-card'))},{passive:true});window.addEventListener('pointerdown',e=>{const i=document.createElement('i');i.className='liquid-cursor__ripple';i.style.left=e.clientX+'px';i.style.top=e.clientY+'px';document.body.appendChild(i);i.addEventListener('animationend',()=>i.remove(),{once:true})});(function f(){p.x+=(q.x-p.x)*.18;p.y+=(q.y-p.y)*.18;r.style.transform='translate3d('+p.x+'px,'+p.y+'px,0)';t.style.transform='translate3d('+((q.x-p.x)*-.35)+'px,'+((q.y-p.y)*-.35)+'px,0) scale('+(r.classList.contains('is-hovering')?1.45:1)+')';requestAnimationFrame(f)})()})();

    /* =====================================================================
       1. CENTRAL CONFIGURATION (Update payment URLs here when going live)
    ===================================================================== */
    const CONFIG = {
      DISCORD_INVITE_URL: "https://discord.gg/Mz9rzQZZYw",
      BASIC_DOWNLOAD_URL: "https://www.mediafire.com/file/mqv3ezsc2klzz93/ACBot_Basic_v1.7.3.zip/file",
      // Optional: Paste your live checkout links (Stripe, Sellauth, Shopify, etc.)
      // Leave empty ("") to use the built-in Pro modal + Discord ticket flow.
      PRO_WEEKLY_CHECKOUT_URL: "",
      PRO_MONTHLY_CHECKOUT_URL: ""
    };

    // Enforce configured links across all anchors
    document.querySelectorAll('[data-discord-link]').forEach(a => {
      a.href = CONFIG.DISCORD_INVITE_URL;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    });
    document.querySelectorAll('[data-basic-download]').forEach(a => {
      a.href = CONFIG.BASIC_DOWNLOAD_URL;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    });

    /* =====================================================================
       2. MOBILE NAVIGATION DRAWER
    ===================================================================== */
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const mobileDrawer = document.getElementById('mobile-drawer');
    mobileBtn.addEventListener('click', () => mobileDrawer.classList.toggle('hidden'));
    document.querySelectorAll('.mobile-nav-link').forEach(link => {
      link.addEventListener('click', () => mobileDrawer.classList.add('hidden'));
    });

    /* =====================================================================
       3. UNIFIED 60FPS CANVAS (3D Parallax Stars, Aurora, Cursor Trails, Ripples)
    ===================================================================== */
    (function initCanvasFX() {
      const canvas = document.getElementById('fx-canvas');
      const ctx = canvas.getContext('2d');
      let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
      let scrollY = window.scrollY;
      const mouse = { x: -999, y: -999, active: false };

      const stars = [];
      const trails = [];
      const ripples = [];

      function resize() {
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      resize();
      window.addEventListener('resize', resize, { passive: true });

      const starCount = window.innerWidth < 768 ? 42 : 84;
      for (let i = 0; i < starCount; i++) {
        const depth = [0.25, 0.55, 0.95][i % 3];
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: (Math.random() * 1.4 + 0.5) * depth,
          depth,
          hue: Math.random() > 0.8 ? '#F5B942' : (Math.random() > 0.5 ? '#C084FC' : '#A855F7'),
          alpha: 0.25 + depth * 0.45,
          vx: (Math.random() - 0.5) * 0.14 * depth,
          vy: (Math.random() - 0.5) * 0.14 * depth
        });
      }

      window.addEventListener('mousemove', e => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        mouse.active = true;
        if (trails.length < 36) {
          trails.push({
            x: e.clientX + (Math.random() - 0.5) * 6,
            y: e.clientY + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 0.9,
            vy: (Math.random() - 0.5) * 0.9 - 0.25,
            life: 1,
            size: Math.random() * 2.2 + 1.1,
            color: Math.random() > 0.72 ? '245,185,66' : '192,132,252'
          });
        }
      }, { passive: true });

      window.addEventListener('click', e => {
        ripples.push({ x: e.clientX, y: e.clientY, r: 4, alpha: 0.45 });
      }, { passive: true });

      let t = 0;
      function frame() {
        t += 0.008;
        scrollY = window.scrollY;
        ctx.clearRect(0, 0, W, H);

        // Subtle drifting royal-purple aurora ribbon
        const g1 = ctx.createRadialGradient(
          W * (0.28 + Math.sin(t * 0.7) * 0.08),
          H * (0.25 + Math.cos(t * 0.5) * 0.06),
          20,
          W * 0.3,
          H * 0.3,
          Math.max(W, H) * 0.55
        );
        g1.addColorStop(0, 'rgba(124, 58, 237, 0.12)');
        g1.addColorStop(0.5, 'rgba(168, 85, 247, 0.04)');
        g1.addColorStop(1, 'rgba(7, 3, 18, 0)');
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, W, H);

        // 3D depth-layered parallax stars
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          s.x = (s.x + s.vx + W) % W;
          s.y = (s.y + s.vy + H) % H;
          const py = ((s.y - scrollY * 0.18 * s.depth) % H + H) % H;
          ctx.beginPath();
          ctx.arc(s.x, py, s.r, 0, Math.PI * 2);
          ctx.fillStyle = s.hue;
          ctx.globalAlpha = s.alpha;
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Cursor trail particles + filament links
        for (let i = trails.length - 1; i >= 0; i--) {
          const p = trails[i];
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.032;
          if (p.life <= 0) { trails.splice(i, 1); continue; }

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${p.color}, ${p.life * 0.7})`;
          ctx.fill();

          if (i > 0) {
            const prev = trails[i - 1];
            const dist = Math.hypot(p.x - prev.x, p.y - prev.y);
            if (dist < 64) {
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(prev.x, prev.y);
              ctx.strokeStyle = `rgba(168, 85, 247, ${p.life * 0.25})`;
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }
        }

        // Click ripples
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += 3.2;
          rp.alpha -= 0.018;
          if (rp.alpha <= 0) { ripples.splice(i, 1); continue; }
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(192, 132, 252, ${rp.alpha})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    })();

    /* =====================================================================
       4. SCROLL LASER, 3D HERO DEPTH & CLAMPED PARALLAX COLUMNS
    ===================================================================== */
    const laser = document.getElementById('scroll-laser');
    const heroStage = document.getElementById('hero-stage');
    const parallaxCols = document.querySelectorAll('.parallax-col');
    let lastScroll = window.scrollY;
    let scrollVelocity = 0;

    function onScrollFrame() {
      const sy = window.scrollY;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      laser.style.width = `${Math.min(100, (sy / maxScroll) * 100)}%`;

      scrollVelocity = Math.min(24, Math.abs(sy - lastScroll));
      lastScroll = sy;

      // Subtle hero 3D recession
      if (heroStage && window.innerWidth >= 768) {
        const ratio = Math.min(1, sy / 640);
        heroStage.style.transform = `translate3d(0, ${ratio * 24}px, 0) scale(${1 - ratio * 0.035})`;
        heroStage.style.opacity = `${1 - ratio * 0.35}`;
      }

      // Clamped ±12px desktop parallax columns that settle flat at viewport center
      if (window.innerWidth >= 1024) {
        const vh = window.innerHeight;
        parallaxCols.forEach(el => {
          const rect = el.getBoundingClientRect();
          const offsetFromCenter = (rect.top + rect.height / 2 - vh / 2) / vh;
          const dir = Number(el.dataset.parallaxDir || 1);
          const shift = Math.max(-12, Math.min(12, offsetFromCenter * 18 * dir));
          el.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
        });
      } else {
        parallaxCols.forEach(el => { el.style.transform = ''; });
      }
    }
    window.addEventListener('scroll', onScrollFrame, { passive: true });

    /* =====================================================================
       5. KINETIC TEXT-SCRAMBLE ENGINE
    ===================================================================== */
    const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*';
    function scrambleElement(el, finalText) {
      const target = finalText || el.dataset.text || el.textContent;
      let frame = 0;
      const totalFrames = Math.max(18, Math.min(34, target.length));
      clearInterval(el._scrambleTimer);
      el._scrambleTimer = setInterval(() => {
        frame++;
        const progress = frame / totalFrames;
        const locked = Math.floor(progress * target.length);
        let out = '';
        for (let i = 0; i < target.length; i++) {
          if (target[i] === ' ' || i < locked) {
            out += target[i];
          } else {
            out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          }
        }
        el.textContent = out;
        if (frame >= totalFrames) {
          el.textContent = target;
          clearInterval(el._scrambleTimer);
        }
      }, 26);
    }

    // Trigger Hero scrambles immediately
    document.querySelectorAll('.scramble-text').forEach((el, idx) => {
      setTimeout(() => scrambleElement(el), 120 + idx * 140);
    });

    /* =====================================================================
       6. TRUE VERTICAL ODOMETER NUMBER REELS
    ===================================================================== */
    function buildOdometer(el, numberStr) {
      if (!el) return;
      el.innerHTML = '';
      String(numberStr).split('').forEach((ch, idx) => {
        if (!/\d/.test(ch)) {
          const s = document.createElement('span');
          s.textContent = ch;
          el.appendChild(s);
          return;
        }
        const wrap = document.createElement('span');
        wrap.className = 'odo-digit';
        const strip = document.createElement('span');
        strip.className = 'odo-strip';
        for (let d = 0; d <= 9; d++) {
          const digit = document.createElement('span');
          digit.textContent = d;
          strip.appendChild(digit);
        }
        wrap.appendChild(strip);
        el.appendChild(wrap);
        requestAnimationFrame(() => {
          setTimeout(() => {
            strip.style.transform = `translateY(-${Number(ch) * 1.2}em)`;
          }, 60 + idx * 75);
        });
      });
    }

    /* =====================================================================
       7. GUARANTEED SCROLL REVEAL + SCRAMBLE + ODOMETER OBSERVER
    ===================================================================== */
    const reveals = document.querySelectorAll('.reveal');
    const odometers = document.querySelectorAll('.odo-counter');
    const scrollScrambles = document.querySelectorAll('.scramble-on-scroll');

    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        if (el.classList.contains('reveal')) el.classList.add('is-visible');
        if (el.classList.contains('odo-counter') && !el.dataset.done) {
          el.dataset.done = '1';
          buildOdometer(el, el.dataset.target);
        }
        if (el.classList.contains('scramble-on-scroll') && !el.dataset.done) {
          el.dataset.done = '1';
          scrambleElement(el);
        }
        io.unobserve(el);
      });
    }, { threshold: 0.05 });

    reveals.forEach(el => io.observe(el));
    odometers.forEach(el => io.observe(el));
    scrollScrambles.forEach(el => io.observe(el));

    // Fallback safety check so no element ever gets stuck invisible
    setTimeout(() => {
      reveals.forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight + 120) el.classList.add('is-visible');
      });
      odometers.forEach(el => {
        if (!el.dataset.done) {
          el.dataset.done = '1';
          buildOdometer(el, el.dataset.target);
        }
      });
    }, 900);

    /* =====================================================================
       8. BIDIRECTIONAL SVG PIPELINE <-> FEATURE CARDS SYNC + RADIAL SPOTLIGHT
    ===================================================================== */
    const pipeNodes = document.querySelectorAll('.svg-node');
    const featureCards = document.querySelectorAll('[data-pipe-target]');

    function highlightPipe(id) {
      pipeNodes.forEach(n => n.classList.toggle('active', n.dataset.pipe === String(id)));
      featureCards.forEach(c => c.classList.toggle('pipeline-active', c.dataset.pipeTarget === String(id)));
    }
    pipeNodes.forEach(n => {
      n.addEventListener('mouseenter', () => highlightPipe(n.dataset.pipe));
      n.addEventListener('click', () => highlightPipe(n.dataset.pipe));
    });
    featureCards.forEach(c => {
      c.addEventListener('mouseenter', () => highlightPipe(c.dataset.pipeTarget));
    });

    // Radial cursor spotlight + 3D tilt + magnetic buttons
    document.querySelectorAll('.glass-card').forEach(card => {
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });

    document.querySelectorAll('.tilt-card').forEach(card => {
      card.addEventListener('mousemove', e => {
        if (window.innerWidth < 768) return;
        const r = card.getBoundingClientRect();
        const rx = ((e.clientY - r.top) / r.height - 0.5) * -5;
        const ry = ((e.clientX - r.left) / r.width - 0.5) * 5;
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
      });
    });

    document.querySelectorAll('.magnetic').forEach(btn => {
      btn.addEventListener('mousemove', e => {
        if (window.innerWidth < 768) return;
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - r.left - r.width / 2) * 0.14;
        const dy = (e.clientY - r.top - r.height / 2) * 0.14;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = 'translate3d(0, 0, 0)';
      });
    });

    /* =====================================================================
       9. DUAL-ROW VELOCITY-REACTIVE STRATEGY MARQUEE
    ===================================================================== */
    const strategiesA = [
      'Sneaky Goblin Collector Snipe',
      'Barch Dead-Base Farm',
      'Super Barbarian Ring Clear',
      'Electro Dragon Chain Sweep'
    ];
    const strategiesB = [
      'Root Rider Smash',
      'Queen Charge Hybrid',
      'LavaLoon Air Sweep',
      'Scripted War & CWL Attack'
    ];

    function populateTrack(el, items) {
      if (!el) return;
      const html = [...items, ...items, ...items].map(name => `
        <div class="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.04] border border-purple-400/20 text-xs font-medium text-purple-100/90">
          <span class="w-1.5 h-1.5 rounded-full bg-amber-300"></span>${name}
        </div>
      `).join('');
      el.innerHTML = html;
    }

    const row1 = document.getElementById('marquee-row-1');
    const row2 = document.getElementById('marquee-row-2');
    populateTrack(row1, strategiesA);
    populateTrack(row2, strategiesB);

    let mPos1 = 0, mPos2 = 0, marqueePaused = false;
    const marqueeBox = document.getElementById('strategy-marquee');
    marqueeBox?.addEventListener('mouseenter', () => marqueePaused = true);
    marqueeBox?.addEventListener('mouseleave', () => marqueePaused = false);

    function tickMarquee() {
      if (!row1 || !row2) return;
      if (!marqueePaused) {
        const boost = 0.55 + scrollVelocity * 0.12;
        scrollVelocity *= 0.92;
        const w1 = row1.scrollWidth / 3 || 600;
        const w2 = row2.scrollWidth / 3 || 600;
        mPos1 = (mPos1 - boost) % w1;
        mPos2 = (mPos2 + boost * 0.85) % w2;
        row1.style.transform = `translate3d(${mPos1}px, 0, 0)`;
        row2.style.transform = `translate3d(${mPos2 - w2}px, 0, 0)`;
      }
      requestAnimationFrame(tickMarquee);
    }
    requestAnimationFrame(tickMarquee);

    /* =====================================================================
       10. PRICING SWITCHER, COMPARE MATRIX & FAQ ACCORDION
    ===================================================================== */
    let currentBilling = 'weekly';
    const proPriceOdo = document.getElementById('pro-price-odo');
    buildOdometer(proPriceOdo, '5');

    function setBilling(plan) {
      currentBilling = plan;
      const pill = document.getElementById('billing-pill');
      const period = document.getElementById('pro-period-label');
      const btnW = document.getElementById('btn-weekly');
      const btnM = document.getElementById('btn-monthly');

      if (plan === 'monthly') {
        pill.style.transform = 'translateX(100%)';
        buildOdometer(proPriceOdo, '10');
        period.textContent = '/ month';
        btnM.classList.add('text-white');
        btnW.classList.remove('text-white');
        btnW.classList.add('text-purple-200/75');
      } else {
        pill.style.transform = 'translateX(0%)';
        buildOdometer(proPriceOdo, '5');
        period.textContent = '/ week';
        btnW.classList.add('text-white');
        btnM.classList.remove('text-white');
        btnM.classList.add('text-purple-200/75');
      }
    }

    function toggleCompareMatrix() {
      const box = document.getElementById('compare-collapse');
      const chev = document.getElementById('compare-chevron');
      box.classList.toggle('open');
      chev.style.transform = box.classList.contains('open') ? 'rotate(180deg)' : 'rotate(0deg)';
    }

    document.querySelectorAll('.faq-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const panel = btn.nextElementSibling;
        const icon = btn.querySelector('.faq-icon');
        const isOpen = panel.classList.toggle('open');
        icon.style.transform = isOpen ? 'rotate(45deg)' : 'rotate(0deg)';
      });
    });

    /* =====================================================================
       11. MODALS, CHECKOUT & TOAST NOTIFICATIONS
    ===================================================================== */
    let modalPlan = 'weekly';

    function openCheckoutModal() {
      selectModalPlan(currentBilling);
      document.getElementById('checkout-result').classList.add('hidden');
      document.getElementById('checkout-modal').classList.add('open');
    }

    function selectModalPlan(plan) {
      modalPlan = plan;
      const w = document.getElementById('modal-plan-weekly');
      const m = document.getElementById('modal-plan-monthly');
      w.className = plan === 'weekly'
        ? 'p-3 rounded-xl border text-left transition-all border-purple-400 bg-purple-500/20'
        : 'p-3 rounded-xl border text-left transition-all border-white/[0.1] bg-white/[0.03]';
      m.className = plan === 'monthly'
        ? 'p-3 rounded-xl border text-left transition-all border-amber-400 bg-amber-500/15'
        : 'p-3 rounded-xl border text-left transition-all border-white/[0.1] bg-white/[0.03]';
    }

    document.getElementById('checkout-form').addEventListener('submit', e => {
      e.preventDefault();
      const targetUrl = modalPlan === 'monthly' ? CONFIG.PRO_MONTHLY_CHECKOUT_URL : CONFIG.PRO_WEEKLY_CHECKOUT_URL;
      if (targetUrl) {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      const seg = () => Math.random().toString(36).substring(2, 6).toUpperCase();
      const key = `ACBOT-PRO-${seg()}-${seg()}`;
      const keyEl = document.getElementById('generated-key');
      document.getElementById('checkout-result').classList.remove('hidden');
      scrambleElement(keyEl, key);
    });

    function copyGeneratedKey() {
      const txt = document.getElementById('generated-key').textContent;
      navigator.clipboard.writeText(txt).then(() => showToast('Reference key copied!'));
    }

    function copyDiscordInvite() {
      navigator.clipboard.writeText(CONFIG.DISCORD_INVITE_URL).then(() => {
        const lbl = document.getElementById('copy-invite-label');
        const old = lbl.textContent;
        lbl.textContent = 'Copied!';
        showToast('Discord invite copied!');
        setTimeout(() => { lbl.textContent = old; }, 1800);
      });
    }

    function showToast(msg) {
      const t = document.getElementById('toast');
      document.getElementById('toast-msg').textContent = msg;
      t.classList.add('show');
      clearTimeout(t._timer);
      t._timer = setTimeout(() => t.classList.remove('show'), 2200);
    }

    const INFO_CONTENT = {
      whatsnew: {
        title: "What's New in ACBot v2.4.5",
        body: `
          <p><strong class="text-white">Improved Town Hall & Sprite Vision:</strong> Faster collector recognition, refined dead-base detection, and updated hero equipment upgrade handling.</p>
          <p><strong class="text-white">Builder Base & Multi-Account Rotation:</strong> Smoother root profile switching across up to 100 accounts with improved emulator crash recovery on LDPlayer 9 and MuMu 12.</p>
          <p><strong class="text-white">War & Clan Features:</strong> Enhanced speed donation matching, Capital Raids automation, and scripted war/CWL attack routines.</p>
        `
      },
      guide: {
        title: "10-Minute Setup Guide",
        body: `
          <p><strong class="text-white">1. Install an Emulator:</strong> Install <strong>LDPlayer 9</strong> or <strong>MuMu Player (Android 12)</strong> on Windows 10/11 and sign into Clash of Clans.</p>
          <p><strong class="text-white">2. Extract ACBot:</strong> Download <code class="font-mono text-purple-300">ACBot_Basic_v1.7.3.zip</code> (or your Pro build), unzip into a dedicated folder, and run <code class="font-mono text-purple-300">ACBot.exe</code>.</p>
          <p><strong class="text-white">3. Configure & Start:</strong> Choose your attack strategy, set loot minimums and upgrade priorities, then click Start.</p>
          <p>Stuck on any step? Join <a href="${CONFIG.DISCORD_INVITE_URL}" target="_blank" rel="noopener noreferrer" class="text-amber-300 underline">Discord ↗</a> for live help.</p>
        `
      },
      terms: {
        title: "Terms of Service",
        body: `<p>ACBot is an independent third-party Windows automation utility and is not affiliated with, endorsed, or sponsored by Supercell. Use of automation tools is at the user's sole discretion and responsibility. Licenses are strictly limited to the permitted PC count (2 PCs per Pro license).</p>`
      },
      privacy: {
        title: "Privacy Policy",
        body: `<p>We collect only the minimum information required to validate licenses and deliver support (such as license keys, hardware ID hashes for 2-PC enforcement, and optional Discord contact details). We never sell user data to third parties.</p>`
      },
      refund: {
        title: "Refund Policy",
        body: `<p>Because software license keys are digital goods delivered immediately upon purchase, activated keys are generally non-refundable. If you experience a technical issue on a supported Windows 10/11 setup with LDPlayer 9 or MuMu 12 that our team cannot resolve, reach out via Discord within 48 hours of purchase.</p>`
      },
      support: {
        title: "Support & Help",
        body: `<p>Our fastest support channel is the official ACBot Discord server, where staff and moderators assist with installation, emulator settings, and Pro licenses.</p><p><a href="${CONFIG.DISCORD_INVITE_URL}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-purple-600 text-white font-semibold">Open Discord Server ↗</a></p>`
      }
    };

    function openInfoModal(key) {
      const data = INFO_CONTENT[key];
      if (!data) return;
      document.getElementById('info-modal-title').textContent = data.title;
      document.getElementById('info-modal-body').innerHTML = data.body;
      document.getElementById('info-modal').classList.add('open');
    }

    function closeModal(id) {
      document.getElementById(id).classList.remove('open');
    }

    // Close modals when clicking backdrop or pressing Escape
    document.querySelectorAll('.modal-backdrop').forEach(bd => {
      bd.addEventListener('click', e => { if (e.target === bd) bd.classList.remove('open'); });
    });
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
      }
    });
  
// Futuristic scroll motion with reduced-motion support.
(function initScrollMotion(){
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets = document.querySelectorAll('main section, main .glass-card, main .hero-stage, footer');
  targets.forEach((el,i) => { el.classList.add('scroll-reveal'); el.style.setProperty('--reveal-delay', Math.min(i % 6, 5) * 55 + 'ms'); });
  if (reduce) { targets.forEach(el => el.classList.add('is-visible')); return; }
  const observer = new IntersectionObserver(entries => entries.forEach(entry => { if(entry.isIntersecting){ entry.target.classList.add('is-visible'); observer.unobserve(entry.target); } }), {threshold:0.12, rootMargin:'0px 0px -8% 0px'});
  targets.forEach(el => observer.observe(el));
  const depth = document.querySelectorAll('.hero-stage, main section h1, main section h2');
  let ticking = false;
  const update = () => { const y = window.scrollY; depth.forEach((el,i) => el.style.setProperty('--scroll-depth', Math.max(-16, Math.min(16, (y - el.offsetTop) * 0.025) * (i % 2 ? -1 : 1)) + 'px')); ticking = false; };
  window.addEventListener('scroll', () => { if(!ticking){ requestAnimationFrame(update); ticking = true; } }, {passive:true}); update();
})();
// Page navigation enhancement: preserve native links and history.
mobileBtn.setAttribute('aria-expanded', 'false');
mobileBtn.setAttribute('aria-controls', 'mobile-drawer');
mobileBtn.addEventListener('click', () => mobileBtn.setAttribute('aria-expanded', String(!mobileDrawer.classList.contains('hidden'))));
document.querySelectorAll('.faq-btn').forEach(btn => { btn.setAttribute('aria-expanded','false'); btn.addEventListener('click',()=>btn.setAttribute('aria-expanded',String(btn.nextElementSibling.classList.contains('open')))); });
