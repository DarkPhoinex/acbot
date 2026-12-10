(() => {
  const intro = document.getElementById('video-intro');
  const site = document.getElementById('intro-site');
  if (!intro || !site) return;
  const key = 'acbot-tunnel-v3';
  let seen = false;
  try { seen = sessionStorage.getItem(key) === '1'; } catch {}
  const replay = new URLSearchParams(location.search).get('intro') === 'replay';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || (seen && !replay)) {
    intro.remove();
    return;
  }
  const video = document.getElementById('intro-film');
  const root = document.documentElement;
  const oldOverflow = root.style.overflow;
  let finished = false, revealing = false, frame, loadTimer, watchdog;
  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    clearTimeout(loadTimer);
    clearTimeout(watchdog);
    video.pause();
    intro.remove();
    root.classList.remove('intro-running','intro-revealing');
    root.style.overflow = oldOverflow;
    site.inert = false;
    video.removeAttribute('src');
    video.load();
    try { sessionStorage.setItem(key,'1'); } catch {}
  }
  function reveal() {
    if (revealing || finished) return;
    revealing = true;
    intro.classList.add('is-revealing');
    root.classList.add('intro-revealing');
    const start = performance.now();
    const radius = Math.hypot(innerWidth, innerHeight) / 2 + 30;
    function draw(now) {
      const progress = Math.min(1,(now - start) / 1000);
      const eased = progress * progress * (3 - 2 * progress);
      intro.style.setProperty('--hole', (radius * eased) + 'px');
      if (progress < 1) frame = requestAnimationFrame(draw);
      else finish();
    }
    frame = requestAnimationFrame(draw);
  }
  function track() {
    if (finished || revealing) return;
    if (Number.isFinite(video.duration) && video.currentTime >= video.duration - .45) reveal();
    else frame = requestAnimationFrame(track);
  }
  intro.hidden = false;
  root.classList.add('intro-running');
  root.style.overflow = 'hidden';
  site.inert = true;
  video.addEventListener('error',finish);
  video.addEventListener('ended',reveal);
  video.addEventListener('playing',() => { clearTimeout(loadTimer); cancelAnimationFrame(frame); track(); },{once:true});
  loadTimer = setTimeout(finish,8000);
  watchdog = setTimeout(finish,15000);
  video.src = './acbot-tunnel.mp4?v=3';
  video.muted = false;
  video.play().catch(() => {
    if (finished) return;
    video.muted = true;
    video.play().catch(finish);
  });
})();
