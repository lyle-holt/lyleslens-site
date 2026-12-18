// Enquiry form (D134, 29 Nov 2026). Posts to the Google Apps Script handler in Lyle's account.
// Until ENDPOINT is set, it falls back to opening an addressed email (the 29 Nov stopgap).
(() => {
  const ENDPOINT = 'https://script.google.com/macros/s/AKfycbw20Hl_Ss-pG53G7ym9mr_HhFUwuFX2gNy2VDzZlSoCdrl_5NZv4LVJZljqmVZSNmEu/exec';  // Apps Script web app URL, ends in /exec
  const SITEKEY = '0x4AAAAAAGZdPUXK6gHET4H9';   // Cloudflare Turnstile site key for lyleslens.com

  const f = document.getElementById('enquiry');
  if (!f) return;
  const msg = f.querySelector('.form-msg');
  const btn = f.querySelector('button[type=submit]');
  const started = Date.now();

  // Turnstile loads on the visitor's first touch of the form, not on page load. Its iframe is a
  // "Checking your Browser…" page marked noindex, and crawlers that render the page (AI search
  // tools, scrapers) were reading it as the site's own content (18 Dec 2026).
  let tsLoaded = false;
  const loadTurnstile = () => {
    if (tsLoaded || !(ENDPOINT && SITEKEY)) return;
    tsLoaded = true;
    const box = document.createElement('div');
    box.className = 'cf-turnstile'; box.dataset.sitekey = SITEKEY; box.dataset.theme = 'dark';
    btn.parentElement.before(box);
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js'; s.async = true; s.defer = true;
    document.head.appendChild(s);
  };
  ['focusin', 'pointerdown', 'keydown'].forEach(ev => f.addEventListener(ev, loadTurnstile, { once: true }));

  const val = n => (f.elements[n] ? String(f.elements[n].value || '').trim() : '');
  const services = () => [...f.querySelectorAll('input[name=service]:checked')].map(i => i.value).join(', ');

  f.addEventListener('submit', async e => {
    e.preventDefault();
    const bad = [...f.querySelectorAll('[required]')].filter(i => !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value)));
    f.querySelectorAll('[required]').forEach(i => {
      const on = bad.includes(i); i.toggleAttribute('aria-invalid', on);
      const er = document.getElementById(i.getAttribute('aria-describedby')); if (er) er.hidden = !on;
    });
    if (bad.length) { msg.textContent = 'Fill in the fields marked required, and I’ll get back to you.'; bad[0].focus(); return; }

    const subject = 'Enquiry from ' + val('name') + (val('org') ? ', ' + val('org') : '');
    if (!ENDPOINT) {
      const to = (f.querySelector('.email a').getAttribute('href') || '').replace(/^mailto:/, '');
      const body = val('need') + '\n\n' + (services() ? 'Services: ' + services() + '\n' : '') + (val('when') ? 'When: ' + val('when') + '\n' : '') + '\n' + val('name') + '\n' + val('org') + '\n' + val('email');
      if (window.gtag) gtag('event', 'form_submit', { link_subject: subject, method: 'email', page_path: location.pathname });
      msg.textContent = 'Your email app should open with your note ready to send. If it doesn’t, email me at the address below.';
      location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      return;
    }

    const token = (window.turnstile && window.turnstile.getResponse()) || val('cf-turnstile-response');
    if (!token) { loadTurnstile(); msg.textContent = 'Tick “Verify you are human” above, then send again.'; return; }
    const data = new URLSearchParams({
      name: val('name'), org: val('org'), email: val('email'), services: services(), when: val('when'), need: val('need'),
      website: val('website'), started: String(started), page: location.pathname,
      'cf-turnstile-response': token
    });
    btn.disabled = true; msg.textContent = 'Sending…';
    try {
      const r = await fetch(ENDPOINT, { method: 'POST', body: data });
      const j = await r.json();
      if (!j.ok) throw new Error(j.code || 'failed');
      if (window.gtag) gtag('event', 'form_submit', { link_subject: subject, method: 'form', page_path: location.pathname });
      msg.textContent = 'Thanks. Your note is with me, and I’ll reply within one business day.';
      f.reset();
    } catch (err) {
      msg.textContent = 'That didn’t send. Please email me at the address below.';
      if (window.turnstile) window.turnstile.reset();
    } finally { btn.disabled = false; }
  });
})();
