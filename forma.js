// 3D scene against film: one video holds both pictures (3D on top, film below), so the two sides can never drift apart
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-compare]').forEach(box => {
    const cv = box.querySelector('canvas'), g = cv.getContext('2d'), r = box.querySelector('input'), line = box.querySelector('.cmp-line');
    const img = new Image(), v = document.createElement('video');
    let touched = false, on = false, t0 = 0, ready = false, asked = false;
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
    const draw = () => {
      const src = ready ? v : img; if (!ready && !img.naturalWidth) return;
      const w = ready ? v.videoWidth : img.naturalWidth, h = (ready ? v.videoHeight : img.naturalHeight) / 2;
      const W = cv.width, H = cv.height, k = r.value / 100;
      g.drawImage(src, 0, h, w, h, 0, 0, W, H);
      if (k > 0) g.drawImage(src, 0, 0, w * k, h, 0, 0, W * k, H);
      line.style.left = r.value + '%';
    };
    const tick = now => {
      if (!on) return;
      if (!touched && !reduce) { t0 = t0 || now; r.value = 50 - 30 * Math.sin((now - t0) / 2600); }
      draw(); requestAnimationFrame(tick);
    };
    const play = () => { if (!asked) { asked = true; v.src = box.dataset.compare + '.mp4'; } return v.play().catch(() => {}); };
    v.addEventListener('playing', () => { ready = true; });
    img.onload = draw; img.src = box.dataset.compare + '.jpg';
    // the first touch also starts the clip in browsers that wait for one
    r.addEventListener('pointerdown', () => { touched = true; if (v.paused) play(); });
    r.addEventListener('keydown', () => { touched = true; });
    r.addEventListener('input', () => { touched = true; draw(); });
    new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on) { if (!reduce) play(); requestAnimationFrame(tick); } else v.pause();
    }, { threshold: 0.25 }).observe(box);
  });

  // quiet loops that play while they are on screen
  document.querySelectorAll('video[data-loop]').forEach(v => {
    if (reduce) { v.controls = true; return; }
    v.addEventListener('click', () => v.paused ? v.play().catch(() => {}) : v.pause());
    new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.3 }).observe(v);
  });
})();
