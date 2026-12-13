(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)').matches;
  const canvas = document.createElement('canvas');
  canvas.id = 'holiday-snow'; canvas.setAttribute('aria-hidden','true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) { canvas.remove(); return; }
  const toggle = document.createElement('button');
  toggle.id = 'holiday-toggle'; toggle.type = 'button';
  document.body.append(toggle);
  let paused = reduced.matches;
  try { paused = reduced.matches || localStorage.getItem('acbot-snow-paused') === 'true'; } catch {}
  let width=0, height=0, flakes=[], dust=[], frame=0, previous=0;
  const mouse={x:-1000,y:-1000};
  function resize() {
    width=innerWidth; height=innerHeight;
    const dpr=Math.min(devicePixelRatio || 1,1.5);
    canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const count=Math.min(coarse?42:105,Math.round(width*height/11000));
    flakes=Array.from({length:count},()=>({x:Math.random()*width,y:Math.random()*height,r:.7+Math.random()*2.2,speed:13+Math.random()*34,phase:Math.random()*Math.PI*2,alpha:.2+Math.random()*.55}));
    if (paused) ctx.clearRect(0,0,width,height);
  }
  function draw(now) {
    if (paused || document.hidden) { frame=0; return; }
    const dt=Math.min((now-previous)/1000 || .016,.04); previous=now;
    ctx.clearRect(0,0,width,height);
    for (const f of flakes) {
      const dx=f.x-mouse.x,dy=f.y-mouse.y,dist=Math.hypot(dx,dy);
      f.x+=(Math.sin(now/1800+f.phase)*9+5)*dt;
      if (dist<105 && dist>1 && !coarse) f.x+=dx/dist*(105-dist)*dt*2;
      f.y+=f.speed*dt;
      if(f.y>height+8){f.y=-8;f.x=Math.random()*width;}
      if(f.x>width+8)f.x=-8; if(f.x< -8)f.x=width+8;
      ctx.beginPath();ctx.fillStyle=`rgba(235,250,248,${f.alpha})`;ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill();
    }
    dust=dust.filter(p=>p.life>0);
    for(const p of dust){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=65*dt;ctx.beginPath();ctx.fillStyle=`rgba(245,255,253,${Math.max(0,p.life)})`;ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();}
    frame=requestAnimationFrame(draw);
  }
  function start(){if(!frame&&!paused&&!document.hidden){previous=performance.now();frame=requestAnimationFrame(draw);}}
  function updateToggle(){toggle.textContent=paused?'❄ Snow paused':'❄ Pause snow';toggle.setAttribute('aria-label',paused?'Resume snowfall':'Pause snowfall');toggle.setAttribute('aria-pressed',String(!paused));}
  toggle.addEventListener('click',()=>{paused=!paused;try{localStorage.setItem('acbot-snow-paused',String(paused));}catch{} updateToggle(); if(paused){cancelAnimationFrame(frame);frame=0;ctx.clearRect(0,0,width,height);}else start();});
  reduced.addEventListener('change',()=>{if(reduced.matches){paused=true;cancelAnimationFrame(frame);frame=0;ctx.clearRect(0,0,width,height);updateToggle();}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else start();});
  window.addEventListener('resize',resize,{passive:true});
  window.addEventListener('pointermove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;},{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{mouse.x=mouse.y=-1000;});
  const snow = '<svg viewBox="0 0 400 16" preserveAspectRatio="none" aria-hidden="true"><path fill="#e7f5f1" d="M0 0H400V4Q375 9 350 5T300 7T250 5T200 8T150 5T100 8T50 5T0 7Z"/><path fill="#fff" opacity=".7" d="M0 0H400V2Q350 6 300 3T200 4T100 3T0 4Z"/></svg>';
  const widgets=[...document.querySelectorAll('main .glass-card, main .pro-beam-wrap')];
  widgets.forEach(card=>{
    card.classList.add('winter-widget');
    const cap=document.createElement('span');cap.className='winter-snowcap';cap.setAttribute('aria-hidden','true');cap.innerHTML=snow;card.append(cap);
    if(card.matches('article') || card.matches('a.glass-card')){const lights=document.createElement('span');lights.className='winter-lights';lights.setAttribute('aria-hidden','true');lights.innerHTML='<i></i><i></i><i></i>';card.append(lights);}
    card.addEventListener('pointermove',e=>{if(coarse||reduced.matches)return;const r=card.getBoundingClientRect();card.style.setProperty('--winter-rx',((e.clientY-r.top)/r.height-.5)*-4+'deg');card.style.setProperty('--winter-ry',((e.clientX-r.left)/r.width-.5)*4+'deg');},{passive:true});
    card.addEventListener('pointerenter',()=>{if(paused||coarse||reduced.matches)return;const r=card.getBoundingClientRect();for(let i=0;i<9;i++)dust.push({x:r.left+Math.random()*r.width,y:r.top+5,vx:(Math.random()-.5)*50,vy:15+Math.random()*20,r:1+Math.random()*1.5,life:.6+Math.random()*.4});dust=dust.slice(-80);});
    card.addEventListener('pointerleave',()=>{card.style.setProperty('--winter-rx','0deg');card.style.setProperty('--winter-ry','0deg');});
  });
  document.querySelectorAll('.btn-shimmer').forEach(button=>{button.classList.add('winter-button');const cap=document.createElement('span');cap.className='winter-snowcap';cap.setAttribute('aria-hidden','true');cap.innerHTML=snow;button.append(cap);});
  const heading=document.querySelector('main h1');
  if(heading){const label=document.createElement('div');label.className='holiday-label';label.innerHTML='<span aria-hidden="true">✧</span> ACBot · Christmas edition';heading.before(label);}
  resize();updateToggle();start();
})();
