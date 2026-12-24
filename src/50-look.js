// ───── оформление ─────
// Тема: фон страницы, блоки, поля, текст, второй текст, акцент
const THEMES = [
  { id: '', n: 'Как в ВК' },
  { id: 'coal', n: 'Уголь', c: ['#0b0c0e', '#131518', '#1f2227', '#e8eaed', '#949aa3', '#c9ced6'] },
  { id: 'night', n: 'Полночь', c: ['#0a0f1c', '#111a2e', '#1c2944', '#e6ecfa', '#8b9abb', '#6ea0ff'] },
  { id: 'ember', n: 'Жар', c: ['#130b09', '#1e1210', '#301d18', '#f6e9e4', '#b39a91', '#ff6b3d'] },
  { id: 'pine', n: 'Хвоя', c: ['#08120e', '#0f1d17', '#1b2f26', '#e4f1ea', '#8aa79a', '#4fc48a'] },
  { id: 'plum', n: 'Слива', c: ['#120a17', '#1c1124', '#2d1d39', '#f1e8f6', '#a793b4', '#c77dff'] },
  { id: 'sakura', n: 'Сакура', c: ['#170c11', '#23131b', '#371f2b', '#f9e9ef', '#b8979f', '#ff8fb1'] },
  { id: 'sea', n: 'Глубина', c: ['#06131a', '#0c1e28', '#17323f', '#e0f1f6', '#84a5b1', '#35c2d6'] },
];
// Фон из пятен: основа и цвета пятен
const BGS = [
  { id: 'aurora', n: 'Сияние', b: '#07131a', s: ['#0f7a6c', '#2456a8', '#5b2a86'] },
  { id: 'sunset', n: 'Закат', b: '#1a0f1c', s: ['#b8432f', '#d98b3a', '#5a2a6b'] },
  { id: 'deep', n: 'Океан', b: '#04121f', s: ['#0a5c8a', '#0c8a94', '#123a78'] },
  { id: 'lava', n: 'Лава', b: '#120705', s: ['#a3260f', '#d9591c', '#4a0f1a'] },
  { id: 'forest', n: 'Лес', b: '#07110b', s: ['#1f6b3a', '#5c7a26', '#0e4a45'] },
  { id: 'berry', n: 'Ягоды', b: '#140817', s: ['#8a1f5c', '#4b2a9a', '#b23a6a'] },
  { id: 'fog', n: 'Туман', b: '#14171b', s: ['#3c4652', '#2a323c', '#556070'] },
  { id: 'gold', n: 'Янтарь', b: '#15100a', s: ['#8a5a14', '#6b3a12', '#b8862b'] },
  { id: 'snow', n: 'Снег', b: '#0b1420', s: ['#1d3a5c', '#27496b', '#16283f'], fx: 'snow' },
  { id: 'stars', n: 'Звёзды', b: '#05060d', s: ['#1a1a4a', '#0d2340', '#2a1440'], fx: 'stars' },
];
const FONTS = ['', 'Segoe UI', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Georgia', 'Consolas', 'Comic Sans MS'];
const calm = W.matchMedia('(prefers-reduced-motion: reduce)');
const isHex = c => /^#[0-9a-f]{6}$/i.test(c || '');
function ink(hex) {
  const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4));
  return .2126 * v[0] + .7152 * v[1] + .0722 * v[2] > .22 ? '#0d0e10' : '#ffffff';
}
const mix = (a, b, p) => `color-mix(in srgb, ${a} ${p}%, ${b})`;
const imp = o => Object.entries(o).map(([k, v]) => `${k}:${v} !important`).join(';');
function peerNow() {
  const m = /\/convo\/(-?\d+)/.exec(location.pathname) || /[?&]sel=(-?\d+)/.exec(location.search);
  return m ? num(m[1]) : 0;
}

const Look = {
  sh: null, layer: null, key: '', url: '', raf: 0, ro: null, path: '',
  start() {
    this.sh = sheet(D, '');
    this.apply();
    Cfg.subs.push(() => this.apply());
    // ВК меняет адрес без перезагрузки, а блок переписки появляется позже
    setInterval(() => { if (this.path !== location.href) { this.path = location.href; this.apply(); } else if (this.where() === 'chat') this.fit(); }, 400);
    D.addEventListener('visibilitychange', () => this.fx());
    W.addEventListener('resize', () => { this.draw(); this.fit(); });
    calm.addEventListener('change', () => { this.key = ''; this.apply(); });
  },
  bg() { const c = Cfg.v, own = c.chatBg[peerNow()]; return own && own.k ? own : c.bg; },
  // фон отдельной беседы — только в самой переписке
  where() { const own = Cfg.v.chatBg[peerNow()]; return own && own.k ? 'chat' : Cfg.v.bgWhere; },
  apply() {
    this.sh.replaceSync(this.css());
    this.paint();
    Panel.host && Panel.skin();
  },
  css() {
    const c = Cfg.v, t = THEMES.find(x => x.id === c.theme && x.c), out = [];
    const ROOT = 'html, body, [scheme], [class*="vkui--vk"], .MEConfig, .MEAppConfig, .FCAppConfig';
    const acc = isHex(c.accent) ? c.accent : t ? t.c[5] : '', on = !!this.bg().k, chat = this.where() === 'chat';
    const V = {}, K = '--vkui--color_';
    if (t) {
      const [page, block, field, tx, tx2] = t.c;
      Object.assign(V, {
        [K + 'background']: page, [K + 'background_page']: page, [K + 'background_content']: block, [K + 'background_modal']: mix(field, block, 45), [K + 'header_background']: block,
        [K + 'background_secondary']: field, [K + 'background_tertiary']: field, [K + 'field_background']: field, [K + 'search_field_background']: field,
        [K + 'background_secondary--hover']: mix(tx, field, 6), [K + 'background_secondary--active']: mix(tx, field, 10),
        [K + 'background_secondary_alpha']: mix(tx, 'transparent', 9), [K + 'transparent--hover']: mix(tx, 'transparent', 6), [K + 'transparent--active']: mix(tx, 'transparent', 10),
        [K + 'text_primary']: tx, [K + 'text_secondary']: tx2, [K + 'text_subhead']: tx2, [K + 'text_tertiary']: tx2,
        [K + 'icon_primary']: tx, [K + 'icon_medium']: tx2, [K + 'icon_secondary']: tx2, [K + 'icon_tertiary']: tx2,
        [K + 'separator_primary']: mix(tx, 'transparent', 12), [K + 'separator_secondary']: mix(tx, 'transparent', 9), [K + 'separator_primary_alpha']: mix(tx, 'transparent', 12),
        '--vkui--vkontakte_color_im_bubble_incoming_alternate': field, '--vkui--vkontakte_color_im_bubble_incoming': field,
        '--vkui--vkontakte_color_im_bubble_outgoing': mix(acc, field, 30),
      });
    }
    if (acc) {
      const i = ink(acc);
      for (const k of ['background_accent', 'background_accent_themed']) Object.assign(V, { [K + k]: acc, [K + k + '--hover']: mix(acc, '#fff', 90), [K + k + '--active']: mix(acc, '#000', 88) });
      for (const k of ['text_accent', 'text_accent_themed', 'text_link', 'text_link_themed', 'icon_accent', 'icon_accent_themed', 'stroke_accent', 'stroke_accent_themed']) V[K + k] = acc;
      Object.assign(V, { [K + 'text_contrast_themed']: i, [K + 'icon_contrast_themed']: i, [K + 'background_accent_alpha']: mix(acc, 'transparent', 60) });
    }
    if (c.font) {
      const f = `"${c.font.replace(/["\\;{}]/g, '')}", system-ui, sans-serif`;
      Object.assign(V, { '--vkui--font_family_base': f, '--vkui--font_family_accent': f, '--font': f });
      out.push(`body, input, textarea, button { font-family: ${f} !important; }`);
    }
    if (Object.keys(V).length) out.push(`${ROOT} { ${imp(V)} }`);
    const M = {};
    if (c.size) Object.assign(M, { '--messageFontSize': c.size + 'px', '--messageLineHeight': Math.round(c.size * 1.4) + 'px' });
    if (c.radius >= 0) M['--messageBorderRadius'] = c.radius + 'px';
    if (Object.keys(M).length) out.push(`.MEAppConfig, .FCAppConfig { ${imp(M)} }`);
    for (const [col, side] of [[c.bubIn, 'in'], [c.bubOut, 'out']]) if (isHex(col)) {
      const b = `.ConvoMessage--${side}:not(.ConvoMessage--noBackground)`;
      out.push(`${b} .ConvoMessage__background { background: ${col} !important; } ${b} { --vkui--color_text_primary: ${ink(col)}; color: ${ink(col)} !important; }`);
    }
    if (c.ava) out.push(`.MEAvatar__imgWrapper, .MEAvatar__imgWrapper img { border-radius: ${c.ava === 'square' ? '0' : '28%'} !important; }`);
    if (c.width) {
      const w = c.width >= 100 ? '100vw' : `max(960px, ${c.width}vw)`;
      out.push(`body.body_im #page_layout, body.body_im #page_header { width: ${w} !important; max-width: 100% !important; box-sizing: border-box; }
        body.body_im #page_body { width: calc(min(${w}, 100vw) - 30px - 149px - 32px) !important; }`);
    }
    if (!c.garland) out.push('.ny-garland, #ny-garland, #ny_garland, [class*="GarlandParts__"] { display: none !important; }');
    if (on) {
      const a = c.solid, block = `var(--vks-block)`;
      out.push(`:root { --vks-base: ${t ? t.c[1] : '#19191a'}; } :root:has(body[scheme="vkcom_light"]), :root:has(body[scheme="bright_light"]) { --vks-base: ${t ? t.c[1] : '#ffffff'}; }
        :root { --vks-block: ${mix('var(--vks-base)', 'transparent', a)}; }
        #page_wrap, #page_layout, #page_body { background: transparent !important; }
        ${chat ? '' : `html { background: ${this.floor()} !important; } body { background: transparent !important; }
        #page_header_cont, #page_header { background-color: transparent !important; } #page_header_cont { background-color: var(--vks-block) !important; }
        body, .MEAppConfig, .VKCOMMessenger__integrationRoot { --vkui--color_background_content: ${block} !important; --vkui--color_background: transparent !important; --vkui--color_background_page: transparent !important; }
        .VKCOMMessenger__reforgedRoot { background: ${block} !important; }
        .MEApp, .MEApp__aside, .ConvoList, .ConvoList__headerContent, .ConvoList__top, .ConvoList__item, .ConvoList__footer, .ConvoHeader { background-color: transparent !important; }`}
        ${chat ? `.VKCOMMessenger__reforgedRoot, .MEApp { background: transparent !important; } .MEApp__mainPanel { background: var(--vks-base) !important; }
        .ConvoMain { background-color: ${mix('var(--vks-base)', 'transparent', Math.max(0, a - 25))} !important; } .ConvoHeader { background-color: ${block} !important; }` : '.ConvoMain { background-color: transparent !important; }'}
        .MEAppConfig { --convoHistoryBackgroundColor: ${mix('var(--vks-base)', 'transparent', 80)} !important; --composerBackgroundColor: ${mix('var(--vks-base)', 'transparent', Math.max(a, 80))} !important; }`);
    }
    if (c.css) out.push(c.css);
    return out.join('\n');
  },
  floor() { const b = this.bg(), p = b.k === 'set' && BGS.find(x => x.id === b.id); return p ? p.b : '#0c0d10'; },
  async paint() {
    const b = this.bg(), key = JSON.stringify([b, Cfg.v.motion]);
    if (!D.body) { D.addEventListener('DOMContentLoaded', () => this.paint(), { once: true }); return; }
    if (!b.k) { this.drop(); this.key = ''; return; }
    if (this.key !== key || !this.layer || !this.layer.isConnected) {
      this.drop();
      this.key = key;
      const l = this.layer = h('div', { class: 'vks-bg', 'aria-hidden': 'true' }, h('div', { class: 'vks-bgi' }), h('div', { class: 'vks-dim' }));
      const box = l.firstChild;
      if (b.k === 'set') {
        const p = BGS.find(x => x.id === b.id) || BGS[0];
        box.style.background = p.b;
        if (Cfg.v.motion) box.classList.add('vks-live');
        p.s.forEach((c, i) => box.append(h('i', { class: 'vks-blob vks-b' + i, css: { background: `radial-gradient(closest-side, ${c}, transparent)` } })));
        if (p.fx) { const cv = h('canvas'); cv._fx = p.fx; box.append(cv); }
      } else if (b.k === 'url' && safeUrl(b.u)) {
        box.append(/\.(mp4|webm)(\?|$)/i.test(b.u) ? this.video(b.u) : h('img', { src: b.u, alt: '', referrerpolicy: 'no-referrer', onerror: () => Panel.toast('Картинка по ссылке не открылась — загрузи её файлом') }));
      } else if (b.k === 'file') {
        const f = await Files.get(b.f).catch(() => null);
        if (this.key !== key || this.layer !== l) return;
        if (f && f.type.startsWith('video/')) box.append(this.video(this.url = URL.createObjectURL(f)));
        else if (f) {
          // на холст: так картинку не заденут ограничения страницы на источники
          const bm = await createImageBitmap(f).catch(() => null);
          if (this.key !== key || this.layer !== l) return;
          if (bm) { const cv = h('canvas', { class: 'vks-pict' }); cv.width = bm.width; cv.height = bm.height; cv.getContext('2d').drawImage(bm, 0, 0); box.append(cv); }
        }
      }
      if (this.layer !== l) return;
      D.body.prepend(l);
    }
    this.layer.style.setProperty('--dim', Cfg.v.dim / 100);
    this.layer.style.setProperty('--blur', Cfg.v.blur + 'px');
    this.layer.style.setProperty('--out', -Cfg.v.blur * 2 + 'px');
    this.fit(); this.draw(); this.fx();
  },
  video(src) {
    const v = h('video', { src, muted: true, loop: true, playsInline: true, autoplay: true, onerror: () => Panel.toast('Видео не открылось') });
    return v;
  },
  drop() {
    if (this.layer) this.layer.remove();
    this.layer = null;
    cancelAnimationFrame(this.raf); this.raf = 0;
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = '';
  },
  fit() {
    const l = this.layer;
    if (!l) return;
    if (this.where() !== 'chat') { Object.assign(l.style, { display: '', left: '', top: '', width: '', height: '' }); return; }
    const m = D.querySelector('.VKCOMMessenger__reforgedRoot .ConvoMain, .MEApp .ConvoMain'), r = m && m.getBoundingClientRect();
    if (!r || !r.width) { l.style.display = 'none'; return; }
    Object.assign(l.style, { display: '', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  },
  // Снег и звёзды
  fx() {
    cancelAnimationFrame(this.raf); this.raf = 0;
    const move = Cfg.v.motion && !calm.matches && !D.hidden;
    const v = this.layer && this.layer.querySelector('video');
    if (v) move ? v.play().catch(() => {}) : v.pause();
    if (!move) return;
    let last = 0;
    const step = t => { this.raf = requestAnimationFrame(step); if (t - last < 33) return; last = t; if (!this.draw(t)) { cancelAnimationFrame(this.raf); this.raf = 0; } };
    if (this.layer && [...this.layer.querySelectorAll('canvas')].some(c => c._fx)) this.raf = requestAnimationFrame(step);
  },
  draw(t = 0) {
    const cv = this.layer && [...this.layer.querySelectorAll('canvas')].find(c => c._fx);
    if (!cv) return false;
    const w = cv.clientWidth, H = cv.clientHeight, g = cv.getContext('2d');
    if (cv.width !== w || cv.height !== H) { cv.width = w; cv.height = H; }
    const n = Math.min(220, Math.round(w * H / 9000));
    if (!cv._p) cv._p = Array.from({ length: 220 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random(), f: Math.random() * 6.3 }));
    g.clearRect(0, 0, w, H);
    g.fillStyle = '#fff';
    for (const p of cv._p.slice(0, n)) {
      const snow = cv._fx === 'snow';
      const y = snow ? (p.y + t / 1000 * (.012 + p.r * .03)) % 1 : p.y;
      const x = snow ? p.x + Math.sin(t / 2400 + p.f) * .008 : p.x;
      g.globalAlpha = snow ? .25 + p.r * .5 : .25 + (Math.sin(t / (900 + p.r * 1800) + p.f) + 1) * .33;
      g.beginPath(); g.arc(x * w, y * H, snow ? 1 + p.r * 2.4 : .5 + p.r * 1.1, 0, 7); g.fill();
    }
    return true;
  },
};
const BG_CSS = `
.vks-bg { position: fixed; left: 0; top: 0; width: 100%; height: 100%; z-index: -1; overflow: hidden; pointer-events: none; }
.vks-bgi { position: absolute; inset: var(--out, 0px); filter: blur(var(--blur, 0px)); }
.vks-dim { position: absolute; inset: 0; background: rgba(0,0,0,var(--dim, 0)); }
.vks-bgi > img, .vks-bgi > video, .vks-bgi > canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.vks-blob { position: absolute; width: 90vmax; height: 90vmax; opacity: .8; }
.vks-b0 { left: -30vmax; top: -40vmax; } .vks-b1 { right: -30vmax; top: -10vmax; } .vks-b2 { left: 5vmax; bottom: -55vmax; }
@media (prefers-reduced-motion: no-preference) {
  .vks-live .vks-blob { animation: vks-drift 46s ease-in-out infinite alternate; will-change: transform; }
  .vks-live .vks-b1 { animation-duration: 61s; animation-direction: alternate-reverse; } .vks-live .vks-b2 { animation-duration: 53s; }
}
@keyframes vks-drift { from { transform: translate(-6vmax, -4vmax) scale(.95); } to { transform: translate(14vmax, 12vmax) scale(1.2); } }
`;
