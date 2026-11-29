// Enhances the plain list of six faces already in the page into a cube that tumbles on one corner.
// Everything a crawler or a screen reader needs is in the HTML; this file only moves it.
const PLACE = { game: 'rotateY(0deg)', portraits: 'rotateY(90deg)', documentary: 'rotateY(180deg)', events: 'rotateY(-90deg)', aerial: 'rotateX(90deg)', video: 'rotateX(-90deg)' };
const NORMAL = { game: [0, 0, 1], portraits: [1, 0, 0], documentary: [0, 0, -1], events: [-1, 0, 0], aerial: [0, -1, 0], video: [0, 1, 0] };
const SQUARE = { game: 'rotateY(0deg)', portraits: 'rotateY(-90deg)', documentary: 'rotateY(180deg)', events: 'rotateY(90deg)', aerial: 'rotateX(-90deg)', video: 'rotateX(90deg)' };
const CORNER = 'rotateX(35.264deg) rotateZ(45deg)'; // stands the cube on a vertex

window.mountCube = function mountCube(root, namesEl) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const faceEls = [...root.querySelectorAll('.face')];
  if (reduce) { root.classList.add('cube-flat'); faceEls.forEach(f => f.querySelectorAll('video').forEach(v => { v.src = v.dataset.src; })); return; }

  const stage = document.createElement('div'); stage.className = 'cube-stage';
  const cube = document.createElement('div'); cube.className = 'cube';
  faceEls.forEach(f => { f.style.setProperty('--place', PLACE[f.dataset.key]); cube.appendChild(f); });
  stage.appendChild(cube); root.appendChild(stage);
  root.classList.add('cube-live');

  const bar = document.createElement('div'); bar.className = 'cube-bar';
  bar.innerHTML = '<p class="cube-caption" aria-hidden="true"></p><button type="button" class="pause af" aria-pressed="false">Pause</button>';
  root.appendChild(bar);
  const live = bar.querySelector('.cube-caption'), pauseBtn = bar.querySelector('.pause');
  const hint = document.createElement('p'); hint.className = 'fact hint'; hint.textContent = 'Drag to spin it. Tap a face for the next frame.'; root.appendChild(hint);

  const faces = {};
  faceEls.forEach((el, n) => {
    const shots = [...el.querySelectorAll('.shot')];
    // 29 Nov 2026 (Lyle): start each face on a random shot per visit, so the cube doesn't land on the same clips every time
    const i = shots.length > 1 ? Math.floor(Math.random() * shots.length) : 0;
    if (i) { shots.forEach(x => x.classList.remove('on')); shots[i].classList.add('on'); const cap = el.querySelector('figcaption span'); if (cap && shots[i].dataset.cap) cap.textContent = shots[i].dataset.cap; }
    faces[el.dataset.key] = { el, i, shots, name: el.querySelector('figcaption strong').textContent, next: performance.now() + 3000 + n * 900 };
  });
  const btns = {};
  namesEl.querySelectorAll('button').forEach(b => { btns[b.dataset.key] = b; b.addEventListener('click', () => focusFace(b.dataset.key, true)); });

  let yaw = 20, tilt = 16, vel = 0.018, focus = null, focusUntil = 0, dragging = false, paused = false, onScreen = true, shown = null;
  const IDLE = 0.018;
  const spinT = () => `rotateX(${tilt}deg) rotateY(${yaw}deg) ${CORNER}`;
  // 29 Nov 2026 (Lyle): when idle, the cube settles flat and large on each service in turn, then tumbles on
  const render = () => { cube.style.transform = focus ? SQUARE[focus] : spinT(); stage.classList.toggle('settled', !!focus); };
  const ORDER = Object.keys(btns); let nextSettle = performance.now() + 2200, settleIdx = 0;

  function setLive(k) {
    shown = k; const s = faces[k]; const cap = s.shots[s.i].dataset.cap;
    const link = s.el.querySelector('figcaption a');
    live.innerHTML = `<strong>${s.name}</strong><span>${cap}</span>`;
    let a = bar.querySelector('.face-link'); if (!a) { a = document.createElement('a'); a.className = 'face-link af'; bar.insertBefore(a, pauseBtn); }
    a.href = link.getAttribute('href'); a.textContent = link.textContent;
    Object.entries(btns).forEach(([kk, b]) => b.setAttribute('aria-current', kk === k ? 'true' : 'false'));
  }
  function playVisible() {
    for (const k in faces) {
      const v = faces[k].shots[faces[k].i];
      if (v.tagName !== 'VIDEO') continue;
      if (!v.src && v.dataset.src) v.src = v.dataset.src;
      if (!paused && onScreen && facing(k) > 0.2) v.play().catch(() => {}); else v.pause();
    }
  }
  function facing(k) { const m = new DOMMatrixReadOnly(getComputedStyle(cube).transform), n = NORMAL[k]; return m.m13 * n[0] + m.m23 * n[1] + m.m33 * n[2]; }
  function frontMost() { let best = 'game', bv = -2; for (const k in NORMAL) { const v = facing(k); if (v > bv) { bv = v; best = k; } } return best; }

  function focusFace(k, fromName, hold = 9000) {
    focus = k; focusUntil = performance.now() + hold; if (fromName) settleIdx = (ORDER.indexOf(k) + 1) % ORDER.length;
    cube.style.transition = 'transform 1.1s cubic-bezier(.16,1,.3,1), scale .9s cubic-bezier(.16,1,.3,1)'; render();
    setTimeout(() => { if (focus === k) cube.style.transition = 'scale .9s cubic-bezier(.16,1,.3,1)'; }, 1150);
    // 29 Nov 2026 (Lyle): fair focus. An idle landing holds one shot for the whole settle; tapping a service name browses its shots every few seconds.
    faces[k].next = fromName ? performance.now() + 3000 : Infinity; setLive(k); setTimeout(playVisible, 1200);
    if (fromName) { const r = stage.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) stage.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  }
  function advance(k) {
    const s = faces[k], cur = s.shots[s.i]; cur.classList.remove('on'); if (cur.pause) cur.pause();
    s.i = (s.i + 1) % s.shots.length; const nx = s.shots[s.i]; nx.classList.add('on');
    s.el.querySelector('figcaption span').textContent = nx.dataset.cap;
    if (k === shown) setLive(k);
    s.next = performance.now() + (nx.tagName === 'VIDEO' ? 9000 : 5200);
    playVisible();
  }
  function setPaused(p) {
    paused = p; pauseBtn.setAttribute('aria-pressed', String(p)); pauseBtn.textContent = p ? 'Play' : 'Pause';
    if (!p) { for (const k in faces) faces[k].next = performance.now() + 2500; }
    playVisible();
  }
  pauseBtn.addEventListener('click', () => setPaused(!paused));

  // grab and fling sideways; the page still scrolls up and down under a thumb
  let lx, ly, lt, down = null;
  stage.addEventListener('pointerdown', e => {
    if (focus) { focus = null; cube.style.transition = 'scale .9s cubic-bezier(.16,1,.3,1)'; render(); }
    nextSettle = performance.now() + 6000;
    dragging = true; lx = e.clientX; ly = e.clientY; lt = performance.now(); down = { x: e.clientX, y: e.clientY };
  });
  addEventListener('pointermove', e => {
    if (!dragging) return; const now = performance.now(), dt = Math.max(8, now - lt), dx = e.clientX - lx, dy = e.clientY - ly;
    yaw += dx * 0.5; if (e.pointerType === 'mouse') tilt = Math.max(-30, Math.min(50, tilt - dy * 0.3)); vel = (dx * 0.5) / dt;
    lx = e.clientX; ly = e.clientY; lt = now; render();
  });
  addEventListener('pointerup', e => {
    if (!dragging) return; dragging = false;
    if (down && Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) < 6) {
      const fe = document.elementFromPoint(e.clientX, e.clientY)?.closest('.face'); if (fe) { advance(fe.dataset.key); setLive(fe.dataset.key); }
    }
    down = null;
  });
  stage.tabIndex = 0; stage.setAttribute('role', 'group'); stage.setAttribute('aria-label', 'The work. Left and right arrows spin it; Enter shows the next frame.');
  stage.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { focus = null; vel = e.key === 'ArrowRight' ? 0.3 : -0.3; nextSettle = performance.now() + 6000; render(); }
    if (e.key === 'Enter') { const k = focus || frontMost(); advance(k); setLive(k); }
  });
  new IntersectionObserver(es => { onScreen = es[0].isIntersecting; playVisible(); }).observe(stage);
  document.addEventListener('visibilitychange', () => { onScreen = !document.hidden; playVisible(); });

  render(); setLive(frontMost());
  let last = performance.now(), tick = 0;
  function loop(now) {
    const dt = Math.min(64, now - last); last = now;
    if (!paused && onScreen) {
      if (focus && now > focusUntil) { const left = focus; focus = null; setTimeout(() => advance(left), 700); nextSettle = now + 3200; cube.style.transition = 'transform 1.4s cubic-bezier(.16,1,.3,1), scale .9s cubic-bezier(.16,1,.3,1)'; render(); setTimeout(() => { cube.style.transition = 'scale .9s cubic-bezier(.16,1,.3,1)'; }, 1450); }
      if (!focus && !dragging && now > nextSettle) { focusFace(ORDER[settleIdx], false, 6500); settleIdx = (settleIdx + 1) % ORDER.length; }
      if (!focus && !dragging) { vel += (IDLE * Math.sign(vel || 1) - vel) * Math.min(1, dt / 900); yaw += vel * dt; tilt += (16 - tilt) * Math.min(1, dt / 2500); render(); }
      if (focus && now > faces[focus].next) advance(focus); // only the face in front changes; every shot gets its turn when its face lands
      if ((tick += dt) > 600) { tick = 0; if (!focus) { const f = frontMost(); if (f !== shown) setLive(f); } playVisible(); }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
};
