// Pixel reveal: each letter builds from coarse squares of its own shape, the squares
// split finer in three quick steps with a thin red and blue edge, then the real letter shows.
// Written for Eyeball Films.
(function () {
  const STEP_MS = 70, STAGGER_MS = 26, STEPS = 3;

  function split(el) {
    const label = el.textContent.replace(/\s+/g, ' ').trim();
    const letters = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(' '); return; }
        const word = document.createElement('span'); word.className = 'px-word';
        [...part].forEach(ch => { const c = document.createElement('span'); c.className = 'px-ch'; c.textContent = ch; word.append(c); letters.push(c); });
        frag.append(word);
      });
      node.replaceWith(frag);
    });
    el.setAttribute('aria-label', label);
    [...el.children].forEach(c => c.setAttribute('aria-hidden', 'true'));
    return letters;
  }

  // the letter's own coverage on a grid of cell size s
  function cells(ch, font, w, h, s) {
    const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h);
    const x = c.getContext('2d', { willReadFrequently: true });
    x.font = font; x.textBaseline = 'alphabetic'; x.fillStyle = '#000';
    const m = x.measureText(ch);
    x.fillText(ch, 0, (h + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    const d = x.getImageData(0, 0, c.width, c.height).data, out = [];
    for (let y = 0; y < h; y += s) for (let xx = 0; xx < w; xx += s) {
      let on = 0, n = 0;
      for (let yy = y; yy < Math.min(h, y + s); yy += 2) for (let xxx = xx; xxx < Math.min(w, xx + s); xxx += 2) { n++; if (d[(yy * c.width + xxx) * 4 + 3] > 100) on++; }
      if (n && on / n > 0.35) out.push([xx, y]);
    }
    return out;
  }

  function play(el) {
    if (el.dataset.px === 'done') return;
    const letters = el._px || (el._px = split(el));
    const box = el.getBoundingClientRect();
    const pad = 12, dpr = Math.min(2, devicePixelRatio || 1);
    const cv = document.createElement('canvas'); cv.className = 'px-canvas'; cv.setAttribute('aria-hidden', 'true');
    cv.width = Math.ceil((box.width + pad * 2) * dpr); cv.height = Math.ceil((box.height + pad * 2) * dpr);
    Object.assign(cv.style, { width: box.width + pad * 2 + 'px', height: box.height + pad * 2 + 'px', left: -pad + 'px', top: -pad + 'px' });
    el.append(cv);
    const g = cv.getContext('2d'); g.scale(dpr, dpr); g.translate(pad, pad);
    const plan = letters.map((L, i) => {
      const r = L.getBoundingClientRect(), cs = getComputedStyle(L);
      const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const fs = parseFloat(cs.fontSize), base = Math.max(4, Math.round(fs / 7));
      const sizes = [base * 2, base, Math.max(2, Math.round(base / 2))];
      return { L, x: r.left - box.left, y: r.top - box.top, color: cs.color, start: i * STAGGER_MS + Math.random() * 30,
        grids: sizes.map(s => ({ s, c: cells(L.textContent, font, r.width, r.height, s) })) };
    });
    el.dataset.px = 'play';
    const t0 = performance.now();
    const tick = now => {
      const t = now - t0; let busy = 0;
      g.clearRect(-pad, -pad, box.width + pad * 2, box.height + pad * 2);
      plan.forEach(p => {
        if (p.done) return;
        if (t < p.start) { busy++; return; }
        const k = Math.floor((t - p.start) / STEP_MS);
        if (k >= STEPS) { p.done = true; p.L.classList.add('on'); return; }
        busy++;
        const grid = p.grids[k], off = Math.max(0.8, grid.s * 0.12);
        [['rgba(255,80,110,0.28)', -off], ['rgba(80,170,255,0.28)', off], [p.color, 0]].forEach(([col, dx]) => {
          g.fillStyle = col;
          grid.c.forEach(([cx, cy]) => g.fillRect(p.x + cx + dx + 0.5, p.y + cy + 0.5, grid.s - 1, grid.s - 1));
        });
      });
      if (busy) requestAnimationFrame(tick); else { cv.remove(); el.dataset.px = 'done'; }
    };
    requestAnimationFrame(tick);
  }

  window.EyeballPixel = { prepare(el) { el._px = split(el); el.dataset.px = 'wait'; }, play };
})();
