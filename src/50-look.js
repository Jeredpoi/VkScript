// ───── оформление ─────
// Тема: фон страницы, блоки, поля, текст, второй текст, акцент
const THEMES = [
  { id: '', n: 'Как в ВК' },
  { id: 'black', n: 'Чёрная', c: ['#000000', '#0c0c0c', '#1c1c1c', '#e6e6e6', '#949494', '#cfcfcf'] },
  { id: 'coal', n: 'Графит', c: ['#141414', '#1c1c1c', '#2a2a2a', '#e4e4e4', '#9b9b9b', '#8fa9c4'] },
  { id: 'night', n: 'Синяя', c: ['#10141b', '#171c25', '#242b37', '#e2e6ec', '#949dab', '#7f9fd0'] },
  { id: 'sea', n: 'Морская', c: ['#0f1719', '#152023', '#223035', '#e0e8ea', '#8fa0a4', '#6fb0b8'] },
  { id: 'pine', n: 'Зелёная', c: ['#111613', '#18201b', '#26302a', '#e2e8e3', '#94a198', '#85b08f'] },
  { id: 'ember', n: 'Тёплая', c: ['#181412', '#211c19', '#322a26', '#ebe4df', '#a89b92', '#cf9a72'] },
  { id: 'plum', n: 'Сливовая', c: ['#161318', '#1f1b22', '#2e2833', '#e8e3ea', '#a097a6', '#b094c4'] },
];
const WALL_CATS = [['city', 'Город'], ['sky', 'Небо'], ['cars', 'Машины'], ['calm', 'Спокойные']];
const PHOTOS = 'https://cdn.jsdelivr.net/gh/Jeredpoi/VkScript@ee37229407d349e60a57e624cdc32a4f05933fb5/walls/';
const wallOf = b => b.k === 'wall' && WALLS.find(w => w.id === b.id) || null;
const wallSrc = w => (w.k === 'p' ? `${PHOTOS}${w.id}.mp4` : `https://assets.mixkit.co/videos/${w.id}/${w.id}-720.mp4`);
const wallThumb = w => 'data:image/webp;base64,' + w.t;
const FONTS = ['', 'Segoe UI', 'Bahnschrift', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Candara', 'Georgia', 'Constantia', 'Consolas', 'Comic Sans MS', 'Segoe Print', 'Ink Free'];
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
  sh: null, layer: null, key: '', url: '', path: '',
  start() {
    this.sh = sheet(D, '');
    this.apply();
    Cfg.subs.push(() => this.apply());
    // ВК меняет адрес без перезагрузки, а блок переписки появляется позже
    setInterval(() => { if (this.path !== location.href) { this.path = location.href; this.apply(); } else if (this.where() === 'chat') this.fit(); }, 400);
    D.addEventListener('visibilitychange', () => this.fx());
    W.addEventListener('resize', () => this.fit());
    calm.addEventListener('change', () => this.fx());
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
    const c = Cfg.v, t = THEMES.find(x => x.id === c.theme && x.c), wall = wallOf(c.bg), out = [];
    const ROOT = 'html, body, [scheme], [class*="vkui--vk"], .MEConfig, .MEAppConfig, .FCAppConfig';
    const acc = isHex(c.accent) ? c.accent : wall ? wall.a : t ? t.c[5] : '', on = !!this.bg().k, chat = this.where() === 'chat';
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
        .MEAppConfig, .MEConfig { --vkui--color_text_tertiary: var(--vkui--color_text_secondary) !important; }
        .MEAppConfig { --convoHistoryBackgroundColor: ${mix('var(--vks-base)', 'transparent', 80)} !important; --composerBackgroundColor: ${mix('var(--vks-base)', 'transparent', Math.max(a, 80))} !important; }`);
    }
    if (c.css) out.push(c.css);
    return out.join('\n');
  },
  floor() { return '#101010'; },
  async paint() {
    const b = this.bg(), key = JSON.stringify(b);
    if (!D.body) { D.addEventListener('DOMContentLoaded', () => this.paint(), { once: true }); return; }
    if (!b.k) { this.drop(); this.key = ''; return; }
    if (this.key !== key || !this.layer || !this.layer.isConnected) {
      this.drop();
      this.key = key;
      const l = this.layer = h('div', { class: 'vks-bg', 'aria-hidden': 'true' }, h('div', { class: 'vks-bgi' }), h('div', { class: 'vks-dim' }));
      const box = l.firstChild;
      const w = wallOf(b);
      if (w) {
        // пока видео грузится, под ним размытое превью
        box.append(h('img', { class: 'vks-low', src: wallThumb(w), alt: '' }), this.video(wallSrc(w), w.k === 'p'));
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
    this.fit(); this.fx();
  },
  // still — один кадр: крутить нечего
  video(src, still) {
    const v = h('video', { src, loop: !still, playsInline: true, preload: 'auto', onerror: () => { v.remove(); Panel.toast('Фон не загрузился'); } });
    v.muted = true;
    v._still = still;
    return v;
  },
  drop() {
    if (this.layer) this.layer.remove();
    this.layer = null;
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
  fx() {
    const v = this.layer && this.layer.querySelector('video');
    if (v && !v._still) Cfg.v.motion && !calm.matches && !D.hidden ? v.play().catch(() => {}) : v.pause();
  },
};
const BG_CSS = `
.vks-bg { position: fixed; left: 0; top: 0; width: 100%; height: 100%; z-index: -1; overflow: hidden; pointer-events: none; }
.vks-bgi { position: absolute; inset: var(--out, 0px); filter: blur(var(--blur, 0px)); }
.vks-dim { position: absolute; inset: 0; background: rgba(0,0,0,var(--dim, 0)); }
.vks-bgi > img, .vks-bgi > video, .vks-bgi > canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.vks-bgi > .vks-low { inset: -40px; width: calc(100% + 80px); height: calc(100% + 80px); filter: blur(24px); }
`;
