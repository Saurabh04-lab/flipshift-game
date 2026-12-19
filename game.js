(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = 960, H = 540;
  const $ = (id) => document.getElementById(id);
  const overlay = $('overlay');
  const panel = overlay.querySelector('.panel');
  const scoreEl = $('score'), shardsEl = $('shards'), bestEl = $('best');
  const heartsEl = $('hearts'), soundBtn = $('sound');
  const bestLabel = $('bestLabel');
  let state = 'menu';
  let lastTime = 0, elapsed = 0, worldSpeed = 330, distanceScore = 0;
  let score = 0, shards = 0, lives = 3, spawnTimer = 0, pickupTimer = 1.2;
  let objects = [], particles = [], stars = [], skyline = [];
  let shake = 0, flash = 0, soundOn = true, audioCtx = null;
  let best = Number(localStorage.getItem('flipshift-best') || 0);
  let lastHazardSide = -1, hazardRun = 0;
  const player = { x: 205, y: 0, side: 1, fromSide: 1, targetSide: 1, flipT: 1, flipDuration: .24, invuln: 0, shield: 0, anim: 0, tilt: 0 };
  const TOP_Y = 112, BOTTOM_Y = 428;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function initScene() {
    stars = Array.from({length: 90}, () => ({x: Math.random()*W, y: Math.random()*H, r: Math.random()*1.7+.3, a: Math.random()*.5+.15, s: Math.random()*18+5}));
    skyline = [];
    for (let layer = 0; layer < 3; layer++) {
      let x = 0;
      while (x < W + 180) {
        const width = 32 + Math.random()*72;
        const height = 55 + Math.random()*(layer === 0 ? 165 : 235);
        skyline.push({x, width, height, layer, lights: Math.floor(Math.random()*5)+2, seed: Math.random()*100});
        x += width + 6 + Math.random()*15;
      }
    }
  }
  initScene();

  function tone(freq = 440, duration = .08, type = 'sine', volume = .035) {
    if (!soundOn) return;
    try {
      audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = type; osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(volume, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + duration);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(); osc.stop(audioCtx.currentTime + duration);
    } catch (_) { /* Audio is an optional enhancement. */ }
  }
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.textContent = `SOUND: ${soundOn ? 'ON' : 'OFF'}`;
    if (soundOn) tone(620, .07, 'sine', .025);
  });

  function updateHud() {
    scoreEl.textContent = String(Math.floor(score)).padStart(6, '0');
    shardsEl.textContent = shards;
    bestEl.textContent = String(best).padStart(6, '0');
    bestLabel.textContent = String(best).padStart(6, '0');
    heartsEl.innerHTML = Array.from({length: 3}, (_, i) => `<span class="heart ${i >= lives ? 'off' : ''}"></span>`).join('');
    heartsEl.setAttribute('aria-label', `${lives} lives`);
  }
  updateHud();

  function showPanel(mode) {
    overlay.classList.remove('hidden');
    if (mode === 'menu') {
      $('eyebrow').textContent = 'GRAVITY IS OPTIONAL';
      $('title').innerHTML = 'FLIP<span>SHIFT</span>';
      $('subtitle').textContent = 'A tiny robot. A broken city. Two walls and absolutely no respect for gravity. Flip between floor and ceiling, dodge the glitch traps, and grab the glowing data shards.';
      $('howto').style.display = 'grid';
      $('mainBtn').textContent = 'START RUN';
      $('bestLabel').textContent = String(best).padStart(6, '0');
    } else if (mode === 'paused') {
      $('eyebrow').textContent = 'TIME FROZEN';
      $('title').innerHTML = 'PAU<span>SED</span>';
      $('subtitle').textContent = 'The city can wait. Your next flip cannot.';
      $('howto').style.display = 'none';
      $('mainBtn').textContent = 'RESUME';
    } else {
      $('eyebrow').textContent = 'SIGNAL LOST';
      $('title').innerHTML = 'RUN <span>OVER</span>';
      $('subtitle').textContent = `You collected ${shards} data shard${shards === 1 ? '' : 's'}. The city kept the rest. Ready to glitch again?`;
      $('howto').style.display = 'grid';
      $('mainBtn').textContent = 'TRY AGAIN';
      $('bestLabel').textContent = String(best).padStart(6, '0');
    }
  }
  function hidePanel() { overlay.classList.add('hidden'); }

  function startGame() {
    state = 'playing'; elapsed = 0; worldSpeed = 330; distanceScore = 0;
    score = 0; shards = 0; lives = 3; spawnTimer = .9; pickupTimer = .8;
    objects = []; particles = []; shake = 0; flash = 0; lastHazardSide = -1; hazardRun = 0;
    Object.assign(player, {x: 205, y: BOTTOM_Y, side: 1, fromSide: 1, targetSide: 1, flipT: 1, invuln: 0, shield: 0, anim: 0, tilt: 0});
    state = 'playing'; hidePanel(); updateHud(); tone(520, .08, 'triangle');
  }
  $('mainBtn').addEventListener('click', () => {
    if (state === 'paused') { state = 'playing'; hidePanel(); lastTime = performance.now(); }
    else startGame();
  });

  function flip() {
    if (state !== 'playing' || player.flipT < 1) return;
    player.fromSide = player.targetSide;
    player.targetSide = player.targetSide === 1 ? -1 : 1;
    player.flipT = 0;
    player.tilt = player.targetSide * .35;
    tone(280 + Math.random()*100, .11, 'triangle', .045);
    const py = player.y;
    for (let i=0; i<7; i++) particles.push({x:player.x+(Math.random()-.5)*22, y:py+(Math.random()-.5)*25, vx:(Math.random()-.5)*100, vy:(Math.random()-.5)*100, life:.25+Math.random()*.2, max:.45, color:'#63f6e6', r:2+Math.random()*2});
  }
  function pause() {
    if (state === 'playing') { state = 'paused'; showPanel('paused'); }
    else if (state === 'paused') { state = 'playing'; hidePanel(); lastTime = performance.now(); }
  }
  window.addEventListener('keydown', (e) => {
    if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
    if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && !e.repeat) {
      if (state === 'menu' || state === 'over') startGame(); else flip();
    }
    if (e.code === 'KeyP' && !e.repeat) pause();
    if (e.code === 'Enter' && (state === 'menu' || state === 'over' || state === 'paused')) {
      if (state === 'paused') pause(); else startGame();
    }
  });
  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (state === 'playing') flip(); }, {passive:false});

  function spawnHazard() {
    let side = Math.random() < .5 ? -1 : 1;
    if (side === lastHazardSide) hazardRun++; else hazardRun = 0;
    if (hazardRun >= 2) side = -side;
    lastHazardSide = side;
    const kind = Math.random() < .42 ? 'saw' : (Math.random() < .5 ? 'gate' : 'spikes');
    objects.push({type:'hazard', kind, side, x:W+65, w: kind==='gate'?62:52, phase:Math.random()*6.28, passed:false});
    // A little warning pulse precedes every hazard.
    objects.push({type:'warning', side, x:W+2, life:1.05, phase:0});
  }
  function spawnPickup() {
    const side = Math.random() < .5 ? -1 : 1;
    if (Math.random() < .13) objects.push({type:'shield', side, x:W+35, spin:0, r:15});
    else {
      const count = 3 + Math.floor(Math.random()*3);
      for (let i=0;i<count;i++) objects.push({type:'shard', side, x:W+30+i*38, spin:Math.random()*6, r:9});
    }
  }
  function burst(x,y,color,n=12,power=170) {
    for (let i=0;i<n;i++) {
      const a = Math.random()*Math.PI*2, v = Math.random()*power;
      particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.3+Math.random()*.45,max:.75,color,r:1.5+Math.random()*3});
    }
  }
  function loseLife(obj) {
    if (player.invuln > 0 || obj.hit) return;
    obj.hit = true;
    if (player.shield > 0) {
      player.shield = 0; burst(player.x,player.y,'#6cefff',24,220); tone(700,.18,'sawtooth',.04); return;
    }
    lives--; player.invuln = 1.45; shake = 13; flash = .25;
    burst(player.x,player.y,'#ff5e93',22,230); tone(125,.22,'sawtooth',.06); updateHud();
    if (lives <= 0) endGame();
  }
  function endGame() {
    state = 'over';
    score = Math.floor(score);
    if (score > best) { best = score; localStorage.setItem('flipshift-best', String(best)); }
    updateHud(); showPanel('over');
  }

  function update(dt) {
    if (state !== 'playing') return;
    elapsed += dt;
    worldSpeed = Math.min(620, 330 + elapsed*7.4);
    distanceScore += dt * (10 + elapsed*.7);
    score = distanceScore + shards*100;
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnHazard();
      spawnTimer = Math.max(.76, 1.25 - elapsed*.003) + Math.random()*.38;
    }
    pickupTimer -= dt;
    if (pickupTimer <= 0) { spawnPickup(); pickupTimer = 1.55 + Math.random()*1.25; }

    if (player.flipT < 1) {
      player.flipT = Math.min(1, player.flipT + dt/player.flipDuration);
      const t = player.flipT, ease = t*t*(3-2*t);
      const fromY = player.fromSide === 1 ? BOTTOM_Y : TOP_Y;
      const toY = player.targetSide === 1 ? BOTTOM_Y : TOP_Y;
      player.y = fromY + (toY-fromY)*ease;
      if (player.flipT >= 1) player.side = player.targetSide;
    } else player.y = player.targetSide === 1 ? BOTTOM_Y : TOP_Y;
    player.anim += dt * (8 + worldSpeed*.008);
    player.invuln = Math.max(0, player.invuln-dt);
    player.shield = Math.max(0, player.shield-dt);
    player.tilt *= Math.pow(.04,dt);

    for (const o of objects) {
      o.x -= worldSpeed*dt;
      if (o.type === 'warning') o.life -= dt;
      if (o.type === 'shard' || o.type === 'shield') o.spin += dt*4;
      if (o.type === 'hazard' && !o.hit && Math.abs(o.x-player.x) < (o.w*.5+17)) {
        const hazardY = o.side === 1 ? BOTTOM_Y : TOP_Y;
        if (Math.abs(player.y-hazardY) < 68) loseLife(o);
      }
      if ((o.type === 'shard' || o.type === 'shield') && !o.taken && Math.abs(o.x-player.x) < 28) {
        const pickupY = o.side === 1 ? BOTTOM_Y-3 : TOP_Y+3;
        if (Math.abs(player.y-pickupY) < 62) {
          o.taken = true;
          if (o.type === 'shard') { shards++; score += 100; tone(720+Math.random()*180,.07,'sine',.035); burst(o.x,o.side===1?BOTTOM_Y:TOP_Y,'#f8dc78',7,90); }
          else { player.shield = 7; tone(850,.17,'sine',.045); burst(o.x,pickupY,'#72eaff',20,145); }
          updateHud();
        }
      }
    }
    objects = objects.filter(o => o.x > -100 && !(o.type==='warning' && o.life<=0) && !o.taken);
    for (const p of particles) { p.x += p.vx*dt; p.y += p.vy*dt; p.vx *= Math.pow(.12,dt); p.vy *= Math.pow(.12,dt); p.life -= dt; }
    particles = particles.filter(p=>p.life>0);
    for (const s of stars) { s.x -= (s.s + worldSpeed*.012)*dt; if(s.x<0){s.x=W+Math.random()*70;s.y=Math.random()*H;} }
    shake = Math.max(0, shake-dt*32); flash = Math.max(0,flash-dt);
    if (Math.floor(score) !== Number(scoreEl.textContent)) updateHud();
  }

  function roundedRect(c,x,y,w,h,r) {
    c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath();
  }
  function drawBackground(time) {
    const bg = ctx.createLinearGradient(0,0,0,H); bg.addColorStop(0,'#111934'); bg.addColorStop(.5,'#10152b'); bg.addColorStop(1,'#090d1d');
    ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
    // distant aurora
    ctx.save(); ctx.globalAlpha=.13;
    const aur=ctx.createLinearGradient(0,60,W,380); aur.addColorStop(0,'#3be8d2'); aur.addColorStop(.48,'#4e74f6'); aur.addColorStop(1,'#e04baf');
    ctx.fillStyle=aur; ctx.beginPath(); ctx.moveTo(0,150); ctx.bezierCurveTo(220,30,390,190,580,100); ctx.bezierCurveTo(760,35,850,130,960,80); ctx.lineTo(960,240); ctx.lineTo(0,260); ctx.fill(); ctx.restore();
    for (const s of stars) { ctx.globalAlpha=s.a*(.75+.25*Math.sin(time*2+s.y)); ctx.fillStyle='#d6f7ff'; ctx.beginPath(); ctx.arc(s.x,s.y,s.r,0,Math.PI*2); ctx.fill(); }
    ctx.globalAlpha=1;
    // drifting city silhouette, three parallax layers
    for (let layer=2;layer>=0;layer--) {
      const parallax = [0.06,0.13,0.23][layer];
      const offset = (time*worldSpeed*parallax)%120;
      for (const b of skyline) if(b.layer===layer) {
        let x=((b.x-offset+1200)%1200)-120;
        const y=270-b.height;
        ctx.fillStyle=['#111b38','#11182f','#0d152b'][layer];
        ctx.fillRect(x,y,b.width,b.height+15);
        ctx.fillStyle=layer===0?'rgba(95,126,207,.25)':'rgba(88,125,190,.16)';
        ctx.fillRect(x+5,y+8,Math.max(2,b.width-10),2);
        if(layer>0) for(let row=0;row<b.lights;row++) for(let col=0;col<2;col++) {
          const lx=x+9+col*15, ly=y+20+row*24;
          if(lx<x+b.width-5) { ctx.fillStyle=((row+col+Math.floor(b.seed))%3===0)?'rgba(86,243,226,.38)':'rgba(255,207,126,.18)'; ctx.fillRect(lx,ly,3,6); }
        }
      }
    }
    // central depth grid
    ctx.save(); ctx.globalAlpha=.14; ctx.strokeStyle='#657bb2'; ctx.lineWidth=1;
    for(let i=0;i<13;i++){const y=270+i*i*1.55;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
    ctx.restore();
    // upper and lower rails
    const rail = ctx.createLinearGradient(0,0,W,0); rail.addColorStop(0,'rgba(77,239,220,.12)'); rail.addColorStop(.5,'rgba(100,151,255,.55)'); rail.addColorStop(1,'rgba(255,93,199,.12)');
    ctx.fillStyle=rail; ctx.fillRect(0,64,W,2); ctx.fillRect(0,474,W,2);
    ctx.save(); ctx.shadowBlur=17; ctx.shadowColor='#56f3e2'; ctx.strokeStyle='rgba(86,243,226,.48)'; ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(0,64);ctx.lineTo(W,64);ctx.moveTo(0,476);ctx.lineTo(W,476);ctx.stroke();ctx.restore();
    // tiny rail ticks
    const tick=(time*worldSpeed*.55)%64;
    ctx.fillStyle='rgba(116,174,235,.35)';
    for(let x=-64+tick;x<W;x+=64){ctx.fillRect(x,61,17,2);ctx.fillRect(x,475,17,2);}
  }

  function drawWarning(o,time) {
    const y=o.side===1?BOTTOM_Y:TOP_Y;
    const pulse=.25+.45*(.5+.5*Math.sin(time*15));
    ctx.save(); ctx.globalAlpha=Math.max(0,o.life)*pulse;
    ctx.strokeStyle='#ff6ab4'; ctx.lineWidth=2; ctx.setLineDash([6,7]);
    ctx.beginPath();ctx.moveTo(o.x, o.side===1?350:190);ctx.lineTo(o.x, o.side===1?478:62);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#ff65ad';ctx.beginPath();ctx.arc(o.x,y,4+Math.sin(time*16)*2,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function drawHazard(o,time) {
    const y=o.side===1?BOTTOM_Y:TOP_Y;
    const toward = o.side===1 ? -1 : 1;
    ctx.save(); ctx.translate(o.x,y); ctx.shadowBlur=18; ctx.shadowColor='#ff4d9e';
    if(o.kind==='saw') {
      ctx.rotate(time*2.8* (o.side===1?1:-1));
      ctx.fillStyle='#ff4d9e'; ctx.beginPath();
      for(let i=0;i<20;i++){const a=i*Math.PI/10, r=i%2===0?28:21;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);} ctx.closePath();ctx.fill();
      ctx.shadowBlur=0;ctx.fillStyle='#25142e';ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#ffd6e9';ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.fill();
    } else if(o.kind==='gate') {
      roundedRect(ctx,-31,-28,62,56,8);ctx.fillStyle='#281b43';ctx.fill();
      ctx.shadowBlur=0;ctx.strokeStyle='#ff5ea9';ctx.lineWidth=3;ctx.stroke();
      ctx.fillStyle='#ff5ea9'; for(let i=0;i<4;i++) {ctx.fillRect(-22+i*13,-19,5,38);}
      ctx.fillStyle='#ffd7ea';ctx.fillRect(-8,-4,16,8);
      ctx.fillStyle='#ff85bf';ctx.fillRect(-23,toward*31,46,4);
    } else {
      ctx.fillStyle='#ff5c9f';ctx.beginPath();
      const base=o.side===1?25:-25;
      ctx.moveTo(-28,base);ctx.lineTo(-19,base+toward*-35);ctx.lineTo(-9,base);ctx.lineTo(0,base+toward*-41);ctx.lineTo(10,base);ctx.lineTo(20,base+toward*-35);ctx.lineTo(29,base);ctx.closePath();ctx.fill();
      ctx.fillStyle='#ffd3e6';ctx.fillRect(-28,base-2,56,5);
    }
    ctx.restore();
  }
  function drawPickup(o,time) {
    const y=o.side===1?BOTTOM_Y:TOP_Y;
    ctx.save();ctx.translate(o.x,y);ctx.rotate(Math.sin(o.spin)*.12);
    if(o.type==='shard') {
      ctx.rotate(Math.PI/4+o.spin*.25);ctx.shadowBlur=19;ctx.shadowColor='#f8db77';
      ctx.fillStyle='#ffe28a';ctx.fillRect(-7,-7,14,14);ctx.fillStyle='#fff7c6';ctx.fillRect(-3,-3,6,6);
      ctx.globalAlpha=.42;ctx.strokeStyle='#ffe28a';ctx.lineWidth=1.5;ctx.strokeRect(-12,-12,24,24);
    } else {
      ctx.shadowBlur=21;ctx.shadowColor='#62eaff';ctx.strokeStyle='#6cefff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,13+Math.sin(o.spin*2)*2,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle='rgba(94,231,255,.24)';ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#d7fbff';ctx.font='bold 15px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('+',0,1);
    }
    ctx.restore();
  }
  function drawPlayer(time) {
    const bob=Math.sin(player.anim)*2.2;
    ctx.save();ctx.translate(player.x,player.y+bob);ctx.rotate(player.tilt);
    const blinking=player.invuln>0 && Math.floor(time*17)%2===0;
    if(blinking) ctx.globalAlpha=.35;
    if(player.shield>0){ctx.save();ctx.rotate(time*1.5);ctx.strokeStyle='rgba(94,235,255,.85)';ctx.lineWidth=2;ctx.shadowBlur=18;ctx.shadowColor='#5cecff';ctx.beginPath();ctx.ellipse(0,0,31,40,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
    // shadow / exhaust
    ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(0,28,23,7,0,0,Math.PI*2);ctx.fill();
    ctx.shadowBlur=22;ctx.shadowColor='#56f3e2';
    roundedRect(ctx,-20,-24,40,46,11);ctx.fillStyle='#b8f9f1';ctx.fill();
    ctx.shadowBlur=0;roundedRect(ctx,-16,-20,32,37,8);ctx.fillStyle='#183a51';ctx.fill();
    // antenna
    ctx.strokeStyle='#77fff1';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-23);ctx.lineTo(3,-32);ctx.stroke();
    ctx.fillStyle='#ffcf77';ctx.shadowBlur=10;ctx.shadowColor='#ffd27c';ctx.beginPath();ctx.arc(3,-34,4,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
    // visor
    roundedRect(ctx,-13,-10,26,14,6);ctx.fillStyle='#071526';ctx.fill();
    ctx.fillStyle='#72fff0';ctx.shadowBlur=12;ctx.shadowColor='#57f3e2';ctx.fillRect(-8,-5,5,4);ctx.fillRect(4,-5,5,4);ctx.shadowBlur=0;
    // body badge and feet
    ctx.fillStyle='#ffcc75';ctx.beginPath();ctx.arc(0,12,4,0,Math.PI*2);ctx.fill();
    const leg=Math.sin(player.anim*1.8)*3;
    ctx.fillStyle='#3f7c8e';roundedRect(ctx,-16,19+leg,11,8,3);ctx.fill();roundedRect(ctx,5,19-leg,11,8,3);ctx.fill();
    ctx.restore();
  }
  function drawParticles() {
    for(const p of particles){ctx.save();ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.shadowBlur=10;ctx.shadowColor=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r*(.5+.5*p.life/p.max),0,Math.PI*2);ctx.fill();ctx.restore();}
  }
  function draw(time) {
    ctx.save();
    if(shake>0) ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
    drawBackground(time);
    for(const o of objects) if(o.type==='warning') drawWarning(o,time);
    for(const o of objects) if(o.type==='hazard') drawHazard(o,time);
    for(const o of objects) if(o.type==='shard'||o.type==='shield') drawPickup(o,time);
    drawParticles();
    if(state!=='menu') drawPlayer(time);
    // speed / shield readout
    if(state==='playing' && player.shield>0){ctx.save();ctx.fillStyle='rgba(108,239,255,.9)';ctx.font='800 10px ui-monospace,monospace';ctx.textAlign='center';ctx.fillText(`SHIELD ${player.shield.toFixed(1)}s`,player.x,player.y-48);ctx.restore();}
    if(flash>0){ctx.fillStyle=`rgba(255,76,130,${flash*.55})`;ctx.fillRect(0,0,W,H);}
    ctx.restore();
    // edge vignette
    const vignette=ctx.createRadialGradient(W/2,H/2,180,W/2,H/2,610);vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(1,'rgba(0,0,0,.35)');ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
  }

  function frame(now) {
    if(!lastTime) lastTime=now;
    const dt=Math.min(.033,(now-lastTime)/1000 || 0);
    lastTime=now;
    if(state==='playing') update(dt);
    draw(now/1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => { if(document.hidden && state==='playing') pause(); });
})();
