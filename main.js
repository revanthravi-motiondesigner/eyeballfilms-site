(function () {
  document.documentElement.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // films: no right-click save, no download or picture-in-picture button
  const guard = v => { v.setAttribute('controlslist', 'nodownload noremoteplayback'); v.disablePictureInPicture = true; v.disableRemotePlayback = true; };
  document.querySelectorAll('video').forEach(guard);
  for (const n of ['loadstart', 'play']) document.addEventListener(n, e => { if (e.target.tagName === 'VIDEO') guard(e.target); }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest('video, .player, [data-compare], a[href*=".mp4"]')) e.preventDefault(); });

  // header turns solid once you scroll
  const top = document.querySelector('.top');
  const onScroll = () => top && top.classList.toggle('scrolled', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // the eye in the logo looks at the pointer
  const pupil = document.querySelector('[data-pupil]');
  if (pupil && !reduce) {
    const eye = pupil.closest('svg');
    addEventListener('pointermove', e => {
      const r = eye.getBoundingClientRect();
      const vx = e.clientX - (r.left + r.width / 2), vy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(vx, vy) || 1, k = Math.min(1, d / 260);
      pupil.setAttribute('transform', `translate(${(vx / d * 2.2 * k).toFixed(2)} ${(vy / d * 1.8 * k).toFixed(2)})`);
    }, { passive: true });
  }

  // hero wall: each column holds its frames twice, so the drift loops without a seam
  document.querySelectorAll('[data-wall]').forEach(wall => {
    wall.querySelectorAll('.track').forEach(t => {
      [...t.children].forEach(el => { const c = el.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.tabIndex = -1; t.appendChild(c); });
    });
    if (!reduce) wall.classList.add('run');
  });

  // hero field
  const fieldHost = document.querySelector('[data-field]');
  if (fieldHost && window.EyeballField) EyeballField(fieldHost, {});

  // reel: muted loop, click anywhere on it for sound
  document.querySelectorAll('[data-reel]').forEach(box => {
    const v = box.querySelector('video'), btn = box.querySelector('.sound'), label = btn && btn.querySelector('span');
    const sync = () => { if (label) label.textContent = v.muted ? 'Sound on' : 'Sound off'; btn && btn.setAttribute('aria-pressed', String(!v.muted)); };
    box.addEventListener('click', () => { v.muted = !v.muted; v.play().catch(() => {}); sync(); });
    new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else { v.pause(); v.muted = true; sync(); } }, { threshold: 0.2 }).observe(box);
    sync();
  });

  // case player: click to play with sound, then a mute button
  document.querySelectorAll('[data-player]').forEach(box => {
    const v = box.querySelector('video'), play = box.querySelector('.play'), mute = box.querySelector('.mute');
    play.addEventListener('click', () => { v.muted = false; v.controls = false; v.play(); });
    v.addEventListener('click', () => { if (v.paused) v.play(); else v.pause(); });
    v.addEventListener('play', () => box.classList.add('playing')); // hides the button however the film was started
    mute.addEventListener('click', e => { e.stopPropagation(); v.muted = !v.muted; mute.setAttribute('aria-label', v.muted ? 'Turn sound on' : 'Turn sound off'); mute.innerHTML = v.muted ? ICON_OFF : ICON_ON; });
  });

  // launch cards: colour and a moving clip on hover
  document.querySelectorAll('.card').forEach(c => {
    const v = c.querySelector('video'); if (!v) return;
    // browsers that refuse a clip before the first click (Edge "limit autoplay") get a looping WebP instead
    const fallback = () => {
      const src = c.dataset.anim; if (!src) return;
      let im = c.querySelector('img.anim');
      if (!im) { im = document.createElement('img'); im.className = 'anim'; im.alt = ''; im.setAttribute('aria-hidden', 'true'); im.decoding = 'async'; im.src = src; v.after(im); }
      c.classList.add('anim-on');
    };
    // if the clip has not started soon (refused, stalled or still loading), show the WebP until it does
    let wait = 0, hov = false;
    v.addEventListener('playing', () => { if (!hov) { v.pause(); return; } clearTimeout(wait); c.classList.remove('anim-on'); c.classList.add('live'); });
    const on = () => {
      hov = true; clearTimeout(wait); wait = setTimeout(() => { if (hov && !c.classList.contains('live')) fallback(); }, 600);
      v.play().catch(() => { if (hov) fallback(); });
    };
    const off = () => { hov = false; clearTimeout(wait); v.pause(); c.classList.remove('live', 'anim-on'); };
    if (matchMedia('(hover: hover)').matches) { c.addEventListener('pointerenter', on); c.addEventListener('pointerleave', off); }
    else if (c.tagName === 'FIGURE' && 'IntersectionObserver' in window && !reduce) {
      // phones have no hover: best-shot clips play while they are on screen
      new IntersectionObserver(([e]) => e.isIntersecting ? on() : off(), { threshold: 0.6 }).observe(c);
    }
    c.addEventListener('focus', on); c.addEventListener('blur', off);
  });

  // film cards without a case page open the film in a lightbox, with sound
  const films = document.querySelectorAll('[data-film]');
  if (films.length) {
    const box = document.createElement('div');
    box.className = 'lightbox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.hidden = true;
    box.innerHTML = '<div class="lb-inner"><video playsinline controls></video><div class="lb-bar"><span class="lb-title"></span><a class="lb-yt" target="_blank" rel="noopener">Watch on YouTube</a><button type="button" class="lb-close" aria-label="Close">Close</button></div></div>';
    document.body.appendChild(box);
    const v = box.querySelector('video'), title = box.querySelector('.lb-title'), yt = box.querySelector('.lb-yt');
    let last = null;
    const close = () => { v.pause(); v.removeAttribute('src'); v.load(); box.hidden = true; document.body.classList.remove('lb-open'); last && last.focus(); };
    const open = a => {
      last = a; title.textContent = a.dataset.title || '';
      if (a.dataset.yt) { yt.href = a.dataset.yt; yt.hidden = false; } else yt.hidden = true;
      // a film with a 1080p copy plays that one, unless the visitor is on a slow or data-saving connection
      const net = navigator.connection, slow = net && (net.saveData || /2g|3g/.test(net.effectiveType || ''));
      v.src = (a.dataset.filmHd && !slow) ? a.dataset.filmHd : a.dataset.film; v.poster = a.dataset.poster || ''; v.muted = false;
      box.hidden = false; document.body.classList.add('lb-open');
      v.play().catch(() => {}); box.querySelector('.lb-close').focus();
    };
    films.forEach(a => a.addEventListener('click', e => { e.preventDefault(); open(a); }));
    box.addEventListener('click', e => { if (e.target === box) close(); });
    box.querySelector('.lb-close').addEventListener('click', close);
    addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) close(); });
  }

  // rise in, and pixel reveals, as things come into view
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('in'); } }), { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('[data-rise]').forEach(el => io.observe(el));
    document.fonts.ready.then(() => {
      const px = document.querySelectorAll('[data-pixel]');
      px.forEach(el => EyeballPixel.prepare(el));
      const po = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { po.unobserve(e.target); setTimeout(() => EyeballPixel.play(e.target), 120); } }), { rootMargin: '0px 0px -20% 0px' });
      px.forEach(el => po.observe(el));
      setTimeout(() => px.forEach(el => { if (el.dataset.px === 'wait' && el.getBoundingClientRect().top < innerHeight) EyeballPixel.play(el); }), 1500);
    });
  } else document.querySelectorAll('[data-rise]').forEach(el => el.classList.add('in'));


  // in-page links: one short eased scroll, with the target already in place, so nothing moves after it lands
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href').slice(1); const t = id && document.getElementById(id); if (!t) return;
    e.preventDefault();
    t.querySelectorAll('[data-rise]').forEach(el => { el.style.transition = 'none'; el.classList.add('in'); requestAnimationFrame(() => requestAnimationFrame(() => el.style.transition = '')); });
    t.querySelectorAll('[data-pixel]').forEach(el => { if (el.dataset.px === 'wait') { (el._px || []).forEach(L => L.classList.add('on')); el.dataset.px = 'done'; } });
    const y0 = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    const y1 = Math.min(max, t.getBoundingClientRect().top + scrollY - (id === 'contact' ? 0 : 84));
    history.pushState(null, '', '#' + id);
    if (reduce) { scrollTo(0, y1); return; }
    const d = y1 - y0, ms = Math.min(900, 380 + Math.abs(d) * 0.06), st = performance.now();
    const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const html = document.documentElement; html.style.scrollBehavior = 'auto';
    const f = now => { const k = Math.min(1, (now - st) / ms); scrollTo(0, y0 + d * ease(k)); if (k < 1) requestAnimationFrame(f); else html.style.scrollBehavior = ''; };
    requestAnimationFrame(f);
  }));

  // copy the email address
  document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => {
    const done = () => { b.classList.add('done'); setTimeout(() => b.classList.remove('done'), 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(done, () => { location.href = 'mailto:' + b.dataset.copy; });
    else location.href = 'mailto:' + b.dataset.copy;
  }));

  var ICON_ON = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="#F2F0EB" stroke-width="1.6"><path d="M3 7h3l4-3v10l-4-3H3z"/><path d="M13 6.5a3.5 3.5 0 010 5M14.8 4.5a6 6 0 010 9"/></svg>';
  var ICON_OFF = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="#F2F0EB" stroke-width="1.6"><path d="M3 7h3l4-3v10l-4-3H3z"/><path d="M13 7l4 4M17 7l-4 4"/></svg>';
})();
