// ───── снег ─────
// back — за страницей: виден по краям и сквозь блоки, текст не перекрывает; front — поверх всего
const Snow = {
  cv: null, cut: [],
  // Виды снежинок. b — веточки луча: место от середины и длина; hex — шестиугольник в середине; tip — ромб на конце.
  // От простых к сложным: на мелких подробности слились бы в пятно
  kinds: [
    { b: [] },
    { b: [[.58, .34]] },
    { b: [[.42, .3], [.72, .2]] },
    { b: [[.34, .2], [.55, .32], [.78, .18]] },
    { b: [[.52, .26], [.76, .18]], hex: .3 },
    { b: [[.3, .14], [.46, .24], [.62, .25], [.78, .16]] },
    { b: [[.5, .3]], hex: .2, tip: .16 },
  ],
  sizes: [6, 9, 12, 16],
  // какие виды годятся каждому размеру: с какого и сколько
  fit: [[0, 1], [1, 1], [1, 3], [2, 5]],
  // каждый вид рисуем один раз в нужном размере, дальше только двигаем готовую картинку
  flake(n, s, k) {
    const m = this.kinds[n], c = h('canvas'), px = Math.ceil((s + 2) * k), g = c.getContext('2d'), R = s / 2;
    c.width = c.height = px; g.translate(px / 2, px / 2); g.scale(k, k);
    g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = Math.max(.6, s * .055);
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, at = (r, d = 0, l = 0) => [Math.cos(a) * r * R + Math.cos(a + d) * l * R, Math.sin(a) * r * R + Math.sin(a + d) * l * R];
      g.moveTo(0, 0); g.lineTo(...at(m.tip ? 1 - m.tip * 2 : 1));
      for (const [r, l] of m.b) for (const d of [1, -1]) { g.moveTo(...at(r)); g.lineTo(...at(r, d * Math.PI / 3, l)); }
      if (m.hex) { g.moveTo(...at(m.hex)); g.lineTo(Math.cos(a + Math.PI / 3) * m.hex * R, Math.sin(a + Math.PI / 3) * m.hex * R); }
      if (m.tip) { const q = 1 - m.tip; g.moveTo(...at(1)); g.lineTo(...at(q, Math.PI / 2, m.tip * .6)); g.lineTo(...at(q - m.tip)); g.lineTo(...at(q, -Math.PI / 2, m.tip * .6)); g.lineTo(...at(1)); }
    }
    g.stroke();
    return c;
  },
  start() { Cfg.subs.push(() => this.sync()); still.addEventListener('change', () => this.sync()); this.sync(); },
  sync() {
    const on = !!Cfg.v.snow && !still.matches;
    if (this.cv) this.cv.classList.toggle('front', Cfg.v.snow === 'front' || !on && this.cv.classList.contains('front'));
    if (on === !!this.cv) return;
    if (!on) { const c = this.cv; this.cv = null; move(c, [{ opacity: 1 }, { opacity: 0 }], 700).then(() => { c.remove(); }); return; }
    if (!D.body) { D.addEventListener('DOMContentLoaded', () => this.sync(), { once: true }); return; }
    const c = this.cv = h('canvas', { class: 'vks-snow' + (Cfg.v.snow === 'front' ? ' front' : ''), 'aria-hidden': 'true' }), g = c.getContext('2d');
    let w = 0, y = 0, k = 1, wind = 0, pic = [];
    const size = () => { const was = k; k = Math.min(2, W.devicePixelRatio || 1); if (was !== k || !pic.length) pic = this.sizes.map(s => this.kinds.map((_, n) => this.flake(n, s, k))); w = innerWidth; y = innerHeight; c.width = w * k; c.height = y * k; };
    size(); D.body.append(c);
    // дальние мельче, бледнее и медленнее: самые дальние — точки, ближние — резные, их немного
    const fl = Array.from({ length: Math.min(90, Math.round(w / 17)) }, (_, i, z = Math.random() ** 1.5) => {
      const s = z < .22 ? -1 : z < .45 ? 0 : z < .68 ? 1 : z < .88 ? 2 : 3;
      return { x: Math.random() * w, y: Math.random() * y, z, s, n: s < 0 ? 0 : this.fit[s][0] + Math.floor(Math.random() * this.fit[s][1]), a: Math.random() * 6.28, r: Math.random() * 6.28, v: (Math.random() - .5) * .9, t: Math.random() * 6.28 };
    });
    const step = (t, d) => {
      if (!c.isConnected) return Beat.drop(step);
      if (w !== innerWidth || y !== innerHeight) size();
      wind = Math.sin(t / 9000) * 9;
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, y); g.fillStyle = '#fff';
      for (const f of fl) {
        f.a += d * .7; f.r += d * f.v; f.t += d * .6; f.y += d * (14 + f.z * 34); f.x += (Math.sin(f.a) * 9 + wind * (.4 + f.z)) * d;
        if (f.y > y + 15) { f.y = -15; f.x = Math.random() * w; }
        if (f.x < -16) f.x = w + 15; else if (f.x > w + 16) f.x = -15;
        g.globalAlpha = .35 + f.z * .55;
        if (f.s < 0) { g.setTransform(k, 0, 0, k, 0, 0); g.beginPath(); g.arc(f.x, f.y, .7 + f.z * 1.5, 0, 6.29); g.fill(); continue; }
        // кружится и чуть покачивается, будто поворачивается к нам боком
        const p = pic[f.s][f.n], q = .88 + Math.cos(f.t) * .12, co = Math.cos(f.r), si = Math.sin(f.r);
        g.setTransform(co * q, si * q, -si, co, f.x * k, f.y * k); g.drawImage(p, -p.width / 2, -p.height / 2);
      }
      if (this.cut.length) { g.setTransform(k, 0, 0, k, 0, 0); for (const [x, t, a, b] of this.cut) g.clearRect(x, t, a, b); }
    };
    Beat.add(step);
    move(c, [{ opacity: 0 }, { opacity: 1 }], 900);
  },
};
