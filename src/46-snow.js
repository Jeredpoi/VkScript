// ───── снег ─────
const Snow = {
  cv: null, raf: 0,
  start() { Cfg.subs.push(() => this.sync()); still.addEventListener('change', () => this.sync()); this.sync(); },
  sync() {
    const on = Cfg.v.snow && !still.matches;
    if (on === !!this.cv) return;
    if (!on) { const c = this.cv; this.cv = null; move(c, [{ opacity: 1 }, { opacity: 0 }], 700).then(() => { c.remove(); }); return; }
    if (!D.body) { D.addEventListener('DOMContentLoaded', () => this.sync(), { once: true }); return; }
    const c = this.cv = h('canvas', { class: 'vks-snow', 'aria-hidden': 'true' }), g = c.getContext('2d');
    let w = 0, y = 0, last = 0, fl = [];
    const size = () => { w = c.width = innerWidth; y = c.height = innerHeight; };
    size(); D.body.append(c);
    fl = Array.from({ length: Math.min(90, Math.round(w / 18)) }, () => ({ x: Math.random() * w, y: Math.random() * y, r: 1 + Math.random() * 2, a: Math.random() * 6.28 }));
    // 30 кадров в секунду хватает; скрытая вкладка кадров не просит
    const step = t => {
      if (!c.isConnected) return;
      requestAnimationFrame(step);
      if (t - last < 32) return;
      const d = Math.min(.1, (t - last) / 1000); last = t;
      if (w !== innerWidth || y !== innerHeight) size();
      g.clearRect(0, 0, w, y); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath();
      for (const f of fl) {
        f.a += d * .6; f.y += d * (12 + f.r * 11); f.x += Math.sin(f.a) * d * 10;
        if (f.y > y + 4) { f.y = -4; f.x = Math.random() * w; }
        g.moveTo(f.x + f.r, f.y); g.arc(f.x, f.y, f.r, 0, 6.29);
      }
      g.fill();
    };
    requestAnimationFrame(step);
    move(c, [{ opacity: 0 }, { opacity: 1 }], 900);
  },
};
