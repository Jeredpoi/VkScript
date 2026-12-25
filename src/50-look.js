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
const WALL_CATS = [['winter', 'Зима'], ['city', 'Город'], ['sky', 'Небо'], ['cars', 'Машины'], ['calm', 'Спокойные']];
const PHOTOS = 'https://cdn.jsdelivr.net/gh/Jeredpoi/VkScript@56b48e09f93522abc71ae4bcca2b172831f719ac/walls/';
const wallOf = b => b.k === 'wall' && WALLS.find(w => w.id === b.id) || null;
const wallSrc = w => (w.k === 'p' ? `${PHOTOS}${w.id}.mp4` : `https://assets.mixkit.co/videos/${w.id}/${w.id}-720.mp4`);
const wallThumb = w => 'data:image/webp;base64,' + w.t;
const FONTS = ['', 'Segoe UI', 'Bahnschrift', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Candara', 'Georgia', 'Constantia', 'Consolas', 'Comic Sans MS', 'Segoe Print', 'Ink Free'];
const isHex = c => /^#[0-9a-f]{6}$/i.test(c || '');
function ink(hex) {
  const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4));
  return .2126 * v[0] + .7152 * v[1] + .0722 * v[2] > .22 ? '#0d0e10' : '#ffffff';
}
// Цвет, который читается на панели: тёмный осветляем, на светлой — наоборот
function readable(hex, light) {
  let v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const lum = () => { const l = v.map(c => c / 255).map(c => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)); return .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; };
  for (let i = 0; i < 20 && (light ? lum() > .17 : lum() < .26); i++) v = v.map(c => (light ? c * .92 : c + (255 - c) * .1));
  return '#' + v.map(c => Math.round(c).toString(16).padStart(2, '0')).join('');
}
const mix = (a, b, p) => `color-mix(in srgb, ${a} ${p}%, ${b})`;
const imp = o => Object.entries(o).map(([k, v]) => `${k}:${v} !important`).join(';');
function peerNow() {
  const m = /\/convo\/(-?\d+)/.exec(location.pathname) || /[?&]sel=(-?\d+)/.exec(location.search);
  return m ? num(m[1]) : 0;
}

const Look = {
  sh: null, layer: null, noGar: null, garT: 0, tint: '', key: '', url: '', path: '',
  start() {
    this.sh = sheet(D, '');
    this.apply();
    Cfg.subs.push(() => this.apply());
    // ВК меняет адрес без перезагрузки, а блок переписки появляется позже
    setInterval(() => { if (this.path !== location.href) { this.path = location.href; this.apply(); } else if (this.where() === 'chat') this.fit(); }, 400);
    D.addEventListener('visibilitychange', () => this.fx());
    W.addEventListener('resize', () => { this.fit(); this.bake(); });
    still.addEventListener('change', () => this.fx());
  },
  bg() { const c = Cfg.v, own = c.chatBg[peerNow()]; return own && own.k ? own : c.bg; },
  // фон отдельной беседы — только в самой переписке
  where() { const own = Cfg.v.chatBg[peerNow()]; return own && own.k ? 'chat' : Cfg.v.bgWhere; },
  apply() {
    // гирлянда сначала гаснет, место освобождает потом: display плавно меняют не все браузеры
    if (Cfg.v.garland) { clearTimeout(this.garT); this.garT = 0; this.noGar = false; }
    else if (this.noGar === null) this.noGar = true;
    else if (!this.noGar && !this.garT) this.garT = setTimeout(() => { this.garT = 0; this.noGar = true; this.apply(); }, still.matches ? 0 : 700);
    const css = this.css();
    if (css !== this.had) this.sh.replaceSync(this.had = css);
    this.paint();
    Panel.skin();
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
    // на светлом ВК акцент в тексте и значках темнее, иначе его не прочесть
    if (acc && !t) {
      const P = ['vkcom_light', 'bright_light'].map(x => `body[scheme="${x}"]`).join(', '), r = readable(acc, true);
      out.push(`${P}, :is(${P}) :is([scheme], [class*="vkui--vk"], .MEConfig, .MEAppConfig, .FCAppConfig) { ${imp(Object.fromEntries(['text_accent', 'text_accent_themed', 'text_link', 'text_link_themed', 'icon_accent', 'icon_accent_themed', 'stroke_accent', 'stroke_accent_themed'].map(k => [K + k, r])))} }`);
    }
    const M = {};
    if (c.size) Object.assign(M, { '--messageFontSize': c.size + 'px', '--messageLineHeight': Math.round(c.size * 1.4) + 'px' });
    if (c.radius >= 0) M['--messageBorderRadius'] = c.radius + 'px';
    if (Object.keys(M).length) out.push(`.MEAppConfig, .FCAppConfig { ${imp(M)} }`);
    for (const [col, side] of [[c.bubIn, 'in'], [c.bubOut, 'out']]) if (isHex(col)) {
      const b = `.ConvoMessage--${side}:not(.ConvoMessage--noBackground)`;
      out.push(`${b} .ConvoMessage__background { background: ${col} !important; } ${b} { --vkui--color_text_primary: ${ink(col)}; color: ${ink(col)} !important; }`);
    }
    if (c.ava) {
      // круг у ВК задан трижды: маской, рамкой и самой картинкой
      const q = c.ava === 'square' ? '0' : '28%';
      out.push(`.MEAvatar, .MEAvatar__imgWrapper, .MEAvatar__imgWrapper::after, .BasicAvatar, .BasicAvatar *, .AvatarStoriesButton, .AvatarStoriesButton::after, .vks-av { border-radius: ${q} !important; }
        .MEAvatar__imgWrapper { clip-path: none !important; } .MEAvatar__svg, .MEAvatar__storiesRing { visibility: hidden !important; }
        .MEAvatar:has(> .MEAvatar__storiesRing--unseen) { outline: 2px solid var(--vkui--color_accent_azure, #3f8ae0); outline-offset: 2px; }
        .MEAvatar__online { box-shadow: 0 0 0 2px var(--vkui--color_background_content); }`);
    }
    if (c.width) {
      const w = c.width >= 100 ? '100vw' : `max(960px, ${c.width}vw)`;
      out.push(`body.body_im #page_layout, body.body_im #page_header { width: ${w} !important; max-width: 100% !important; box-sizing: border-box; }
        body.body_im #page_body { width: calc(min(${w}, 100vw) - 30px - 149px - 32px) !important; }`);
    }
    const G = '.ny-garland, #ny-garland, #ny_garland, [class*="GarlandParts__"]';
    out.push(`${G} { transition: opacity .7s, transform .7s; } @starting-style { ${G} { opacity: 0; transform: translateY(-24px); } }`);
    if (!c.garland) out.push(`:is(${G}) { opacity: 0 !important; transform: translateY(-24px); pointer-events: none !important; ${this.noGar ? 'display: none !important;' : ''} }`);
    out.push(`.FCPanel { transition: opacity .3s, translate .3s; }${c.fc ? '' : ' .FCPanel { opacity: 0 !important; translate: 0 40px; pointer-events: none !important; }'}`);
    out.push(Veil.css());
    if (c.stk < 100) out.push(`.AttachSticker, .AttachGraffiti { zoom: ${Math.max(30, c.stk) / 100}; }`);
    out.push('::view-transition-group(root) { animation-duration: .22s; }');
    if (on) {
      const a = c.solid, block = `var(--vks-block)`;
      out.push(`:root { --vks-base: ${t ? t.c[1] : '#19191a'}; } :root:has(body[scheme="vkcom_light"]), :root:has(body[scheme="bright_light"]) { --vks-base: ${t ? t.c[1] : '#ffffff'}; }
        :root { --vks-block: ${mix('var(--vks-base)', 'transparent', a)}; }
        #page_wrap, #page_layout, #page_body { background: transparent !important; }
        ${chat ? '' : `html { background: ${this.floor()} !important; } body { background: transparent !important; }
        #page_header_cont, #page_header { background-color: transparent !important; } #page_header_cont { background-color: var(--vks-block) !important; }
        body, .MEAppConfig, .VKCOMMessenger__integrationRoot { --vkui--color_background_content: ${block} !important; --vkui--color_background: transparent !important; --vkui--color_background_page: transparent !important; }
        .VKCOMMessenger__reforgedRoot { background: ${block} !important; }
        #side_bar_inner, .side_bar_inner { background: ${block}; box-shadow: 0 0 0 6px ${block}; border-radius: 6px; margin-top: calc(var(--header-height, 48px) + 21px); padding-top: 2px; }
        body .FCApp, body .FCApp .MEAppConfig, body .FCPanel, body .FCWindow { --vkui--color_background_content: var(--vks-base) !important; }
        .MEApp, .MEApp__aside, .ConvoList, .ConvoList__headerContent, .ConvoList__top, .ConvoList__item, .ConvoList__footer, .ConvoHeader { background-color: transparent !important; }`}
        ${chat ? `.VKCOMMessenger__reforgedRoot, .MEApp { background: transparent !important; } .MEApp__mainPanel { background: var(--vks-base) !important; }
        .ConvoMain { background-color: ${mix('var(--vks-base)', 'transparent', Math.max(0, a - 25))} !important; } .ConvoHeader { background-color: ${block} !important; }` : '.ConvoMain { background-color: transparent !important; }'}
        .MEAppConfig, .MEConfig { --vkui--color_text_tertiary: var(--vkui--color_text_secondary) !important; }
        .MEAppConfig { --convoHistoryBackgroundColor: ${mix('var(--vks-base)', 'transparent', 80)} !important; --composerBackgroundColor: ${mix('var(--vks-base)', 'transparent', Math.max(a, 80))} !important; }`);
    }
    // снег за страницей: без фона её сплошная заливка его бы закрыла
    if (c.snow === 'back' && !(on && !chat)) out.push(`html { background: var(--vkui--color_background_page, #0a0a0a) !important; } body, #page_wrap, #page_layout, #page_body { background: transparent !important; }`);
    if (on && !chat) out.push(`.vks-wid { background: var(--vks-block); box-shadow: 0 0 0 6px var(--vks-block); border-radius: 6px; padding: 4px 0; }`);
    if (c.css) out.push(c.css);
    return out.join('\n');
  },
  floor() { return '#101010'; },
  async paint() {
    const b = this.bg(), key = JSON.stringify(b);
    if (!D.body) { D.addEventListener('DOMContentLoaded', () => this.paint(), { once: true }); return; }
    if (!b.k) { this.drop(true); this.key = ''; this.tint = ''; return; }
    if (this.key !== key || !this.layer || !this.layer.isConnected) {
      this.drop(true);
      this.key = key;
      const l = this.layer = h('div', { class: 'vks-bg', 'aria-hidden': 'true' }, h('div', { class: 'vks-bgi' }), h('div', { class: 'vks-dim' }));
      const box = l.firstChild;
      const w = wallOf(b);
      if (w) {
        // пока видео грузится, под ним его первый кадр с прошлого раза, а в самый первый раз — размытое превью
        const low = h('img', { class: 'vks-low', src: wallThumb(w), alt: '' });
        box.append(low, this.video(wallSrc(w), w.k === 'p', 'first' + w.id));
        Files.get('first' + w.id).then(f => f && createImageBitmap(f)).then(bm => { if (!bm || !low.isConnected) return; const c = h('canvas', { class: 'vks-low vks-1st', width: bm.width, height: bm.height }); c.getContext('2d').drawImage(bm, 0, 0); low.replaceWith(c); }).catch(() => {});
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
          if (bm) { const cv = h('canvas', { class: 'vks-pict' }); cv.width = bm.width; cv.height = bm.height; cv.getContext('2d').drawImage(bm, 0, 0); box.append(cv); this.tint = this.avg(bm); Panel.skin(); }
        }
      }
      if (this.layer !== l) return;
      D.body.prepend(l);
      move(l, [{ opacity: 0 }, { opacity: 1 }], 500);
    }
    this.layer.style.setProperty('--dim', Cfg.v.dim / 100);
    const vd = this.layer.querySelector('video');
    // кадры на холсте уже размыты; ползунок двигают — перерисовываем тот, что на виду, даже если видео стоит
    const F = vd && vd._fade;
    if (F && F.n && F.blur !== Cfg.v.blur) { F.blur = Cfg.v.blur; for (const c of F.cv) this.draw(vd, c); }
    if (!(vd && this.cf() && (vd._cv || F && F.n))) this.layer.style.setProperty('--blur', Cfg.v.blur ? `blur(${Cfg.v.blur}px)` : 'none');
    this.layer.style.setProperty('--out', -Cfg.v.blur * 2 + 'px');
    this.fit(); this.fx(); this.bake();
  },
  // Фото стоит на месте: кладём его на холст уже размытым. Иначе браузер размывает его заново на каждый кадр прокрутки
  bake() {
    const l = this.layer, v = l && l.querySelector('video'), box = l && l.firstChild;
    if (!v || !v._still || v.readyState < 2 || !box.clientWidth) return;
    const cv = v._cv || (v._cv = h('canvas')), g = cv.getContext('2d'), k = Math.min(1, 1920 / v.videoWidth), b = Cfg.v.blur;
    if (!('filter' in g)) return;
    cv.width = Math.round(v.videoWidth * k); cv.height = Math.round(v.videoHeight * k);
    if (b) g.filter = `blur(${b / Math.max(box.clientWidth / cv.width, box.clientHeight / cv.height)}px)`;
    g.drawImage(v, 0, 0, cv.width, cv.height);
    l.style.setProperty('--blur', 'none');
    v.after(cv); v.style.display = 'none';
    const low = box.querySelector('.vks-low'); if (low) low.remove();
  },
  // still — один кадр: крутить нечего
  video(src, still, keep) {
    const v = h('video', { ...(keep ? { crossorigin: 'anonymous' } : {}), src, loop: !still, playsInline: true, preload: 'auto', onerror: () => { v.remove(); Panel.toast('Фон не загрузился'); } });
    v.muted = true;
    // превью под видео больше не нужно: его размытие считалось бы на каждый кадр
    v.addEventListener('playing', () => setTimeout(() => { const l = v.parentNode && v.parentNode.querySelector('.vks-low'); if (l) l.remove(); }, 300), { once: true });
    if (keep) v.addEventListener('loadeddata', async () => {
      if (await Files.get(keep).catch(() => 1)) return;
      const c = h('canvas', { width: Math.min(1280, v.videoWidth), height: Math.round(Math.min(1280, v.videoWidth) * v.videoHeight / v.videoWidth) });
      try { c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); c.toBlob(b => { if (b) Files.put(keep, b).catch(() => {}); }, 'image/webp', .85); } catch {}
    }, { once: true });
    v._still = still;
    if (still) v.addEventListener('loadeddata', () => this.bake(), { once: true });
    return v;
  },
  avg(bm) { const g = h('canvas', { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }); g.drawImage(bm, 0, 0, 1, 1); return '#' + [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map(x => x.toString(16).padStart(2, '0')).join(''); },
  // Медленное видео — это 6–8 кадров в секунду. Каждый кадр кладём на свой холст, и он плавно проступает поверх прежних.
  // Прозрачность ведёт сам браузер с частотой экрана, поэтому движение не дёргается, даже когда страница занята
  smooth(v) {
    if (v._fade || !v.requestVideoFrameCallback) return;
    const F = v._fade = { n: 0, cv: Array.from({ length: 4 }, () => h('canvas')), tail: h('canvas'), top: null };
    F.box = h('div', { class: 'vks-fr' }, F.cv, F.tail);
    let at = 0, gap = 1000 / 25 / (v.playbackRate || 1), pos = 0;
    const show = (c, from, to, duration) => { if (c._a) c._a.cancel(); c._a = c.animate([{ opacity: from }, { opacity: to }], { duration, easing: 'linear', fill: 'both' }); };
    const frame = (now, meta) => {
      if (!v.isConnected || v._fade !== F) return;
      v.requestVideoFrameCallback(frame);
      const t = meta.mediaTime;
      // видео пошло сначала: последний кадр тает поверх, и стыка не видно
      if (F.top && t < pos - .5) { F.tail.width = F.top.width; F.tail.height = F.top.height; F.tail.getContext('2d').drawImage(F.top, 0, 0); show(F.tail, 1, 0, 1600); }
      pos = t;
      const d = now - at; at = now;
      if (F.n && d < 1500) gap += (d - gap) * .25;
      const c = F.top = F.cv[F.n % 4];
      this.draw(v, c);
      c.style.zIndex = ++F.n;
      if (F.n === 1) { v.after(F.box); this.layer && this.layer.style.setProperty('--blur', this.cf() ? 'none' : `blur(${Cfg.v.blur}px)`); }
      show(c, F.n === 1 ? 1 : 0, 1, F.n === 1 ? 1 : Math.min(1500, gap * 2));
    };
    v.requestVideoFrameCallback(frame);
  },
  plainV(v) { if (!v._fade) return; const b = v._fade.box; v._fade = null; b.remove(); },
  cf: () => 'filter' in CanvasRenderingContext2D.prototype,
  // Кадр сразу кладём размытым: размывать весь экран на каждый кадр страницы дорого
  draw(v, c) {
    const b = Cfg.v.blur, k = Math.min(1, 1280 / v.videoWidth) * (b > 6 ? .4 : 1), w = Math.round(v.videoWidth * k), y = Math.round(v.videoHeight * k), box = this.layer && this.layer.firstChild, g = c.getContext('2d');
    if (c.width !== w || c.height !== y) { c.width = w; c.height = y; }
    if (this.cf()) g.filter = b && box ? `blur(${b / Math.max(box.clientWidth / w, box.clientHeight / y)}px)` : 'none';
    g.drawImage(v, 0, 0, w, y);
  },
  // soft — старый фон остаётся снизу, пока новый проявляется
  drop(soft) {
    const l = this.layer, url = this.url;
    if (l) { const v = l.querySelector('video'); if (v) v.pause(); if (soft && !D.hidden) { move(l, [{ opacity: 1 }, { opacity: 0 }], 700).then(() => l.remove()); } else l.remove(); }
    this.layer = null;
    if (url) setTimeout(() => URL.revokeObjectURL(url), 1500);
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
    if (!v || v._still) return;
    const s = Cfg.v.speed / 100;
    // скорость меняем, только когда она другая: лишняя запись сбивает воспроизведение
    const r = Math.max(.0625, s);
    if (s && v.playbackRate !== r) { clearTimeout(this.rt); const set = () => { v.playbackRate = v.defaultPlaybackRate = r; }; v.paused ? set() : (this.rt = setTimeout(set, 120)); }
    if (s && (s < 1 || Cfg.v.blur)) this.smooth(v); else if (s) this.plainV(v);
    s && !still.matches && !D.hidden ? v.play().catch(() => {}) : v.pause();
  },
};
const BG_CSS = `
.vks-bg { position: fixed; left: 0; top: 0; width: 100%; height: 100%; z-index: -1; overflow: hidden; pointer-events: none; }
.vks-bgi { position: absolute; inset: var(--out, 0px); filter: var(--blur, none); }
.vks-snow { position: fixed; inset: 0; width: 100%; height: 100%; z-index: -1; pointer-events: none; } .vks-snow.front { z-index: 2147482000; }
.vks-dim { position: absolute; inset: 0; background: rgba(0,0,0,var(--dim, 0)); }
.vks-bgi > img, .vks-bgi > video, .vks-bgi > canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.vks-bgi > .vks-low { inset: -40px; width: calc(100% + 80px); height: calc(100% + 80px); filter: blur(24px); }
.vks-bgi > .vks-1st { inset: 0; width: 100%; height: 100%; filter: none; }
.vks-fr { position: absolute; inset: 0; isolation: isolate; } .vks-fr canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; } .vks-fr canvas:last-child { z-index: 2147483647; }
`;
