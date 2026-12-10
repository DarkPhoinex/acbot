(() => {
  const intro = document.getElementById('video-intro');
  const site = document.getElementById('intro-site');
  if (!intro || !site) return;
  const video = document.getElementById('intro-film');
  const enter = document.getElementById('intro-enter');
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
  }
  function reveal() {
    if (revealing || finished) return;
    revealing = true;
    intro.classList.add('is-revealing');
    root.classList.add('intro-revealing');
    const start = performance.now();
    function draw(now) {
      const progress = Math.min(1,(now - start) / 1000);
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
  function armTimers() {
    clearTimeout(loadTimer);
    clearTimeout(watchdog);
    loadTimer = setTimeout(finish,8000);
    watchdog = setTimeout(finish,15000);
  }
  enter.addEventListener('click', () => {
    enter.hidden = true;
    armTimers();
    video.muted = false;
    video.play().catch(finish);
  });
  armTimers();
  video.src = './acbot-tunnel.mp4?v=3';
  video.muted = false;
  video.play().catch(error => {
    if (finished) return;
    if (error.name !== 'NotAllowedError') { finish(); return; }
    clearTimeout(loadTimer);
    clearTimeout(watchdog);
    enter.hidden = false;
    enter.focus({preventScroll:true});
  });
})();
