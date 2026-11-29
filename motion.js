// 29 Nov 2026: autoplaying loops get a Pause/Play control (WCAG 2.2.2); with reduced motion they don't autoplay at all.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('video[autoplay]').forEach(v => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'loop-ctl';
    const set = () => { btn.textContent = v.paused ? 'Play' : 'Pause'; btn.setAttribute('aria-label', (v.paused ? 'Play' : 'Pause') + ' video'); };
    if (reduce) { v.removeAttribute('autoplay'); v.pause(); }
    btn.addEventListener('click', () => { v.paused ? v.play() : v.pause(); });
    v.addEventListener('play', set); v.addEventListener('pause', set);
    const cap = v.parentElement.querySelector('figcaption');
    (cap || v).insertAdjacentElement(cap ? 'beforebegin' : 'afterend', btn);
    set();
  });
})();
