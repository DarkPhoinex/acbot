(() => {
  const intro = document.getElementById('video-intro');
  if (!intro) return;
  const key = 'acbot-video-intro-v2';
  const replay = new URLSearchParams(location.search).get('intro') === 'replay';
  let seen = false;
  try { seen = sessionStorage.getItem(key) === '1'; } catch {}
  if (!replay && (seen || matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    intro.remove();
    return;
  }
  const video = document.getElementById('intro-film');
  const sound = document.getElementById('intro-sound');
  const skip = document.getElementById('intro-skip');
  const play = document.getElementById('intro-play');
  const previousFocus = document.activeElement;
  const previousOverflow = document.documentElement.style.overflow;
  const siblings = [...document.body.children].filter(el => el !== intro && !['SCRIPT','STYLE'].includes(el.tagName));
  const inertBefore = siblings.map(el => el.inert);
  let closed = false;
  let loadingTimer;
  let watchdog;
  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(loadingTimer);
    clearTimeout(watchdog);
    video.pause();
    intro.classList.add('is-done');
    document.documentElement.style.overflow = previousOverflow;
    siblings.forEach((el, i) => { el.inert = inertBefore[i]; });
    try { sessionStorage.setItem(key, '1'); } catch {}
    if (previousFocus && previousFocus !== document.body) previousFocus.focus();
    else document.querySelector('header a, nav a, main a')?.focus({preventScroll:true});
    setTimeout(() => {
      intro.remove();
      video.removeAttribute('src');
      video.load();
    }, 650);
  }
  intro.hidden = false;
  document.documentElement.style.overflow = 'hidden';
  siblings.forEach(el => { el.inert = true; });
  skip.focus({preventScroll:true});
  skip.addEventListener('click', close);
  sound.addEventListener('click', () => {
    video.muted = !video.muted;
    sound.textContent = video.muted ? 'Sound off' : 'Sound on';
    sound.setAttribute('aria-pressed', String(!video.muted));
  });
  play.addEventListener('click', () => {
    video.muted = false;
    sound.textContent = 'Sound on';
    sound.setAttribute('aria-pressed','true');
    video.play().then(() => { play.hidden = true; }).catch(close);
  });
  intro.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
    if (event.key === 'Tab') {
      const buttons = [...intro.querySelectorAll('button')].filter(el => !el.hidden);
      const index = buttons.indexOf(document.activeElement);
      event.preventDefault();
      buttons[(index + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
    }
  });
  video.addEventListener('ended', close);
  video.addEventListener('error', close);
  video.addEventListener('playing', () => {
    clearTimeout(loadingTimer);
    play.hidden = true;
  });
  loadingTimer = setTimeout(close, 15000);
  watchdog = setTimeout(close, 60000);
  video.src = './acbot-intro.mp4?v=2';
  video.muted = true;
  video.play().catch(() => {
    clearTimeout(loadingTimer);
    play.hidden = false;
  });
})();
