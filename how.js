/* How it works, steps 1 and 4: short scenes that play when the card is in view and replay on click (15 Dec 2026). */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SCENES = {
    call: { len: 13, cues: [
      [0.5, 'c-join'], [1.5, 's-press'], [1.75, '-s-press'], [1.75, 's-join'], [2.5, 's-call'], [2.5, 'c-off'], [2.9, 's-talk'], [3.3, 's-type'], [5.4, '-s-type'], [5.5, 's-res'],
      [7.8, 's-offer'], [8.6, 'c-ok'], [9.7, 's-press2'], [9.95, '-s-press2'], [9.95, 's-done'] ],
      end: ['c-join', 's-call', 's-res', 's-offer', 's-done', 'c-ok'] },
    review: { len: 12, cues: [
      [0.4, 's-play'], [1.6, 's-c1'], [3.0, 's-ok1'], [3.0, 's-v2'], [4.4, 's-c2'], [5.6, 's-ok2'], [7.2, 's-files'] ],
      end: ['s-v2', 's-files'] }
  };
  document.querySelectorAll('[data-play]').forEach(box => {
    const sc = SCENES[box.dataset.play]; let timers = [], on = false, rid = 0;
    const size = () => { box.style.setProperty('--w', box.clientWidth + 'px'); box.style.setProperty('--h', box.clientHeight + 'px'); };
    size(); addEventListener('resize', size);
    const vids = box.querySelectorAll('video'); vids.forEach(v => { v.muted = true; v.defaultMuted = true; v.playsInline = true; });
    const clear = () => { timers.forEach(clearTimeout); timers = []; box.className = box.className.split(' ').filter(c => !/^[sc]-/.test(c)).join(' '); };
    const timer = box.querySelector('.timer');
    const run = () => {
      clear(); void box.offsetWidth;
      const q = box.querySelector('.q'); if (q) q.textContent = '';
      sc.cues.forEach(([t, c]) => timers.push(setTimeout(() => { c[0] === '-' ? box.classList.remove(c.slice(1)) : box.classList.add(c); if (c === 's-type' && q) { const full = q.dataset.text; let i = 0; const step = () => { q.textContent = full.slice(0, ++i); if (i < full.length) timers.push(setTimeout(step, 42)); }; step(); } }, t * 1000)));
      if (timer) { const my = ++rid; timer.textContent = '00:00'; const t0 = performance.now() + 2500; const tick = () => { if (!on || my !== rid) return; const m = Math.max(0, Math.min(18, (performance.now() - t0) / 230)); timer.textContent = String(Math.floor(m)).padStart(2, '0') + ':' + String(Math.floor((m % 1) * 60)).padStart(2, '0'); if (box.classList.contains('s-call')) requestAnimationFrame(tick); else timers.push(setTimeout(tick, 120)); }; tick(); }
      timers.push(setTimeout(run, sc.len * 1000));
    };
    if (reduce) { sc.end.forEach(c => box.classList.add(c)); const q0 = box.querySelector('.q'); if (q0) q0.textContent = q0.dataset.text; if (timer) timer.textContent = '18:00'; return; }
    new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on) { vids.forEach(v => v.play().catch(() => {})); run(); } else { clear(); vids.forEach(v => v.pause()); }
    }, { threshold: 0.35 }).observe(box);
    box.addEventListener('click', () => { if (on) { vids.forEach(v => v.play().catch(() => {})); run(); } });
  });
})();
