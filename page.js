  // first-visit intro: once per browser, never with reduced motion, always skippable, starts muted
  (function () {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const force = /intro=1/.test(location.search + location.hash);
    let seen = false; try { seen = localStorage.getItem('llIntroSeen') === '1' || sessionStorage.getItem('llIntroSeen') === '1'; } catch (e) {}
    if (reduce || (seen && !force)) return;
    const box = document.getElementById('intro'); if (!box) return; const v = box.querySelector('video');
    if (matchMedia('(max-aspect-ratio: 3/4)').matches) { v.src = '/assets/ll-origin-9x16.mp4?v=261126b'; v.removeAttribute('poster'); } // 9:16 cut for upright phones (pending Lyle's look)
    const done = () => { box.classList.add('out'); setTimeout(() => { box.hidden = true; v.pause(); }, 700); try { localStorage.setItem('llIntroSeen', '1'); sessionStorage.setItem('llIntroSeen', '1'); } catch (e) {} };
    let closed = false; const once = () => { if (closed) return; closed = true; done(); };
    box.hidden = false; v.play().catch(once); v.addEventListener('ended', () => setTimeout(once, 600));
    setTimeout(once, 9500);                                   // never outstays the film, even if playback stalls
    ['click', 'wheel', 'touchmove', 'keydown'].forEach(ev => box.addEventListener(ev, e => { if (!e.target.closest('.i-sound')) once(); }, { passive: true }));
    addEventListener('wheel', once, { once: true, passive: true }); addEventListener('keydown', once, { once: true });
    box.querySelector('.i-skip').addEventListener('click', e => { e.stopPropagation(); once(); });
    
    const snd = box.querySelector('.i-sound'); snd.addEventListener('click', e => { e.stopPropagation(); v.muted = !v.muted; snd.setAttribute('aria-pressed', String(!v.muted)); snd.textContent = v.muted ? 'Sound on' : 'Sound off'; });
  })();
  // About block: the origin film plays once when it comes into view, muted; visitor can replay or add sound
  (function () {
    const v = document.getElementById('origin'); if (!v) return; const play = document.querySelector('.o-play'), snd = document.querySelector('.o-sound');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; let played = false;
    if (!reduce) new IntersectionObserver(es => { if (es[0].isIntersecting && !played) { played = true; v.play().catch(() => {}); } }, { threshold: .6 }).observe(v);
    v.addEventListener('play', () => play.textContent = 'Pause'); v.addEventListener('pause', () => play.textContent = 'Play'); v.addEventListener('ended', () => play.textContent = 'Replay');
    play.addEventListener('click', () => { if (v.paused) { if (v.ended) v.currentTime = 0; v.play(); } else v.pause(); });
    snd.addEventListener('click', e => { e.stopPropagation(); v.muted = !v.muted; snd.setAttribute('aria-pressed', String(!v.muted)); snd.textContent = v.muted ? 'Sound on' : 'Sound off'; });
  })();
