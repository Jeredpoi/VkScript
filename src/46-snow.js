// ───── снег ─────
// back — за страницей: виден по краям и сквозь блоки, текст не перекрывает; front — поверх всего
const Snow = {
  cv: null,
  start() { Cfg.subs.push(() => this.sync()); still.addEventListener('change', () => this.sync()); this.sync(); },
  sync() {
    const on = !!Cfg.v.snow && !still.matches;
    if (this.cv) this.cv.classList.toggle('front', Cfg.v.snow === 'front' || !on && this.cv.classList.contains('front'));
    if (on === !!this.cv) return;
    if (!on) { const c = this.cv; this.cv = null; move(c, [{ opacity: 1 }, { opacity: 0 }], 700).then(() => { c.remove(); }); return; }
    if (!D.body) { D.addEventListener('DOMContentLoaded', () => this.sync(), { once: true }); return; }
    const c = this.cv = h('canvas', { class: 'vks-snow' + (Cfg.v.snow === 'front' ? ' front' : ''), 'aria-hidden': 'true' }), g = c.getContext('2d');
    let w = 0, y = 0, last = 0, wind = 0;
    const size = () => { const k = Math.min(2, W.devicePixelRatio || 1); w = innerWidth; y = innerHeight; c.width = w * k; c.height = y * k; g.scale(k, k); };
    size(); D.body.append(c);
    // дальние снежинки мельче, бледнее и медленнее
    const fl = Array.from({ length: Math.min(110, Math.round(w / 15)) }, () => { const z = Math.random() ** 1.6; return { x: Math.random() * w, y: Math.random() * y, z, r: .8 + z * 2, a: Math.random() * 6.28 }; });
    const step = t => {
      if (!c.isConnected) return;
      requestAnimationFrame(step);
      const d = Math.min(.1, (t - last) / 1000); last = t;
      if (w !== innerWidth || y !== innerHeight) size();
      wind = Math.sin(t / 9000) * 9;
      g.clearRect(0, 0, w, y); g.fillStyle = '#fff';
      for (const f of fl) {
        f.a += d * .7; f.y += d * (14 + f.z * 34); f.x += (Math.sin(f.a) * 9 + wind * (.4 + f.z)) * d;
        if (f.y > y + 4) { f.y = -4; f.x = Math.random() * w; }
        if (f.x < -5) f.x = w + 4; else if (f.x > w + 5) f.x = -4;
        g.globalAlpha = .3 + f.z * .55; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.29); g.fill();
      }
    };
    requestAnimationFrame(step);
    move(c, [{ opacity: 0 }, { opacity: 1 }], 900);
  },
};
