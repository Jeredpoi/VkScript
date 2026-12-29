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
const PHOTOS = 'https://cdn.jsdelivr.net/gh/Jeredpoi/VkScript@386455e01a0544aba798c253c8635b135dd4a24f/walls/';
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
    let was = peerNow();
    setInterval(() => {
      const p = peerNow();
      if (p !== was) { Log.add(p ? was ? 'другой чат' : 'открыт чат' : 'чат закрыт', Keys.why()); was = p; }
      if (D.hidden) return;
      this.foot();
      if (this.path !== location.href) { this.path = location.href; this.apply(); } else this.fit();
    }, 400);
    D.addEventListener('visibilitychange', () => { this.fx(); this.fit(); });
    Rest.subs.push(() => this.fx());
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
      // у новой вёрстки ВК ширину колонок считает он сам из своей переменной, старой задаём обе
      out.push(`body.body_im #page_layout, body.body_im #page_header { width: ${w} !important; max-width: 100% !important; box-sizing: border-box; }
        body.body_im #layout_wrapper_root { --spa-layout-width: min(${w}, 100vw) !important; }
        body.body_im .side_bar ~ #page_body { width: calc(min(${w}, 100vw) - 30px - 149px - 32px) !important; }`);
    }
    // ВК держит сообщения узким столбиком посреди чата
    if (c.wide) {
      out.push(`.ConvoMain { --convoMainMaxWidth: 100% !important; --messageMaxContentWidth: 100% !important; } .MEAppConfig:not(.MEAppConfig__withoutBubbles) .ConvoMain { --messageMaxWidth: 760px !important; }
        .ConvoMain .ConvoHistory__messageBlock--withoutBubbles { max-width: 100% !important; justify-content: flex-start !important; } .ConvoMain :is(.vks-ghost, .vks-vers) { max-width: 100%; }`);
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
        body .FCApp, body .FCApp .MEAppConfig, body .FCPanel, body .FCWindow { --vkui--color_background_content: var(--vks-base) !important; }
        .MEApp, .MEApp__aside, .ConvoList, .ConvoList__headerContent, .ConvoList__top, .ConvoList__item, .ConvoList__footer, .ConvoHeader { background-color: transparent !important; }`}
        ${chat ? `.VKCOMMessenger__reforgedRoot, .MEApp { background: transparent !important; } .MEApp__mainPanel { background: var(--vks-base) !important; }
        .ConvoMain { background-color: ${mix('var(--vks-base)', 'transparent', Math.max(0, a - 25))} !important; } .ConvoHeader { background-color: ${block} !important; }` : '.ConvoMain { background-color: transparent !important; }'}
        .MEAppConfig, .MEConfig { --vkui--color_text_tertiary: var(--vkui--color_text_secondary) !important; }
        .MEAppConfig { --convoHistoryBackgroundColor: ${mix('var(--vks-base)', 'transparent', 80)} !important; --composerBackgroundColor: ${mix('var(--vks-base)', 'transparent', Math.max(a, 80))} !important; }`);
    }
    // снег за страницей: без фона её сплошная заливка его бы закрыла
    if (c.snow === 'back' && !(on && !chat)) out.push(`html { background: var(--vkui--color_background_page, #0a0a0a) !important; } body, #page_wrap, #page_layout, #page_body { background: transparent !important; }`);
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
      const l = this.layer = h('div', { class: 'vks-bg', 'aria-hidden': 'true' }, h('div', { class: 'vks-bgi' }), h('div', { class: 'vks-soft' }, h('canvas')), h('div', { class: 'vks-dim' }), h('div', { class: 'vks-shade' }), h('div', { class: 'vks-bare' }));
      this.lum = 0;
      const box = l.firstChild;
      const w = wallOf(b);
      if (w) {
        // пока видео грузится, под ним его первый кадр с прошлого раза, а в самый первый раз — размытое превью
        const low = h('img', { class: 'vks-low', alt: '', onload: () => this.soft(low) });
        low.src = wallThumb(w);
        box.append(low, this.video(wallSrc(w), w.k === 'p', 'first' + w.id));
        Files.get('first' + w.id).then(f => f && createImageBitmap(f)).then(bm => { if (!bm || !low.isConnected) return; const c = h('canvas', { class: 'vks-low vks-1st', width: bm.width, height: bm.height }); c.getContext('2d').drawImage(bm, 0, 0); low.replaceWith(c); }).catch(() => {});
      } else if (b.k === 'url' && safeUrl(b.u)) {
        box.append(/\.(mp4|webm)(\?|$)/i.test(b.u) ? this.video(b.u) : h('img', { src: b.u, alt: '', referrerpolicy: 'no-referrer', onload: e => this.soft(e.target), onerror: () => Panel.toast('Картинка по ссылке не открылась — загрузи её файлом') }));
      } else if (b.k === 'file') {
        const f = await Files.get(b.f).catch(() => null);
        if (this.key !== key || this.layer !== l) return;
        if (f && f.type.startsWith('video/')) box.append(this.video(this.url = URL.createObjectURL(f)));
        else if (f) {
          // на холст: так картинку не заденут ограничения страницы на источники
          const bm = await createImageBitmap(f).catch(() => null);
          if (this.key !== key || this.layer !== l) return;
          if (bm) { const cv = h('canvas', { class: 'vks-pict' }); cv.width = bm.width; cv.height = bm.height; cv.getContext('2d').drawImage(bm, 0, 0); box.append(cv); this.soft(cv, l); this.tint = this.avg(bm); Panel.skin(); }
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
    if (F && F.n && F.blur !== Cfg.v.blur) { F.blur = Cfg.v.blur; for (const c of F.cv) this.draw(vd, c); F.p = 0; F.draw(performance.now()); }
    if (!(vd && this.cf() && (vd._cv || F && F.n))) this.layer.style.setProperty('--blur', Cfg.v.blur ? `blur(${Cfg.v.blur}px)` : 'none');
    this.layer.style.setProperty('--out', -Cfg.v.blur * 2 + 'px');
    this.fit(); this.fx(); this.bake(); this.shade();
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
    v.addEventListener('loadeddata', () => this.soft(v), { once: true });
    // мягкий фон под текстом: новый кадр подмешиваем в тот же холст, переходы на весь экран тут не нужны
    if (!still) { const t = setInterval(() => {
      const l = this.layer;
      if (!l || !l.contains(v)) { if (v._was) clearInterval(t); return; }
      v._was = 1;
      if (Cfg.v.clear && !D.hidden && !v.paused && v.readyState > 1) this.small(v, l.children[1].firstChild, .3);
    }, 250); v.addEventListener('error', () => clearInterval(t)); }
    v._still = still;
    if (still) v.addEventListener('loadeddata', () => this.bake(), { once: true });
    return v;
  },
  avg(bm) { const g = h('canvas', { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }); g.drawImage(bm, 0, 0, 1, 1); return '#' + [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map(x => x.toString(16).padStart(2, '0')).join(''); },
  // Медленное видео — это 6–8 кадров в секунду. Между прежним и новым кадром рисуем промежуточные, всё на одном холсте.
  // Прозрачность нескольких холстов на весь экран выходила втрое дороже
  smooth(v) {
    if (v._fade || !v.requestVideoFrameCallback) return;
    const F = v._fade = { n: 0, cv: [h('canvas'), h('canvas')], out: h('canvas'), tail: h('canvas'), p: 0 };
    F.box = h('div', { class: 'vks-fr' }, F.out);
    const g = F.out.getContext('2d', { alpha: false });
    let at = 0, seam = 0, gap = 1000 / 25 / (v.playbackRate || 1), pos = 0;
    F.draw = now => {
      const [a, b] = F.cv, p = F.n < 2 ? 1 : Math.min(1, (now - at) / gap), tail = seam ? 1 - (now - seam) / 1600 : 0;
      if (p === 1 && F.p === 1 && !seam) return; // картинка не изменилась
      F.p = p;
      if (F.out.width !== b.width || F.out.height !== b.height) { F.out.width = b.width; F.out.height = b.height; }
      if (p < 1) { g.globalAlpha = 1; g.drawImage(a, 0, 0); }
      g.globalAlpha = p; g.drawImage(b, 0, 0);
      if (tail > 0) { g.globalAlpha = tail; g.drawImage(F.tail, 0, 0, b.width, b.height); } else seam = 0;
    };
    const frame = (now, meta) => {
      if (!v.isConnected || v._fade !== F) return;
      v.requestVideoFrameCallback(frame);
      if (!v.videoWidth) return; // первый кадр бывает ещё без размера
      now = performance.now();
      const t = meta.mediaTime, d = now - at;
      // видео пошло сначала: последний кадр тает поверх, и стыка не видно
      if (F.n && t < pos - .5) { F.tail.width = F.out.width; F.tail.height = F.out.height; F.tail.getContext('2d').drawImage(F.out, 0, 0); seam = now; }
      pos = t; at = now;
      if (F.n && d < 1500) gap += (d - gap) * .25;
      F.cv.reverse(); this.draw(v, F.cv[1]); F.p = 0;
      if (++F.n === 1) { F.draw(now); v.after(F.box); this.layer && this.layer.style.setProperty('--blur', this.cf() ? 'none' : `blur(${Cfg.v.blur}px)`); Beat.add(F.draw); }
    };
    v.requestVideoFrameCallback(frame);
  },
  plainV(v) { if (!v || !v._fade) return; const f = v._fade; v._fade = null; Beat.drop(f.draw); f.box.remove(); },
  // Чёткий текст: под блоками ВК лежит тот же фон, но мягкий — мелкие детали не спорят с буквами.
  // Холст маленький, поэтому это почти ничего не стоит, в отличие от backdrop-filter
  small(src, c, mix = 1) {
    const w = src.videoWidth || src.naturalWidth || src.width, y = src.videoHeight || src.naturalHeight || src.height, g = c.getContext('2d');
    if (!w || !y) return;
    const W1 = 320, H1 = Math.max(1, Math.round(W1 * y / w));
    if (c.width !== W1 || c.height !== H1) { c.width = W1; c.height = H1; }
    if (this.cf()) g.filter = `blur(${Math.max(2, W1 * 16 / innerWidth)}px)`;
    g.globalAlpha = mix;
    // с запасом по краям, иначе размытие уводит их в прозрачность
    g.drawImage(src, -12, -12 * H1 / W1, W1 + 24, H1 + 24 * H1 / W1);
  },
  soft(src, l = this.layer) {
    if (!l || l !== this.layer) return;
    const c = l.children[1].firstChild;
    this.small(src, c);
    // яркость самых светлых мест: по ней решаем, насколько притемнить под текстом
    try {
      const g = h('canvas', { width: 32, height: 18 }).getContext('2d', { willReadFrequently: true });
      g.drawImage(src, 0, 0, 32, 18);
      const d = g.getImageData(0, 0, 32, 18).data, a = [];
      for (let i = 0; i < d.length; i += 4) a.push(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11);
      a.sort((x, y) => x - y); this.lum = [a[Math.floor(a.length * .08)], a[Math.floor(a.length * .93)]];
    } catch { this.lum = [30, 200]; }
    this.shade();
  },
  // Сколько добавить тени, чтобы под текстом было не светлее (на светлом ВК — не темнее) нужного
  shade() {
    const l = this.layer;
    if (!l) return;
    const c = Cfg.v, light = /light/.test(D.body.getAttribute('scheme') || '') && !THEMES.find(x => x.id === c.theme && x.c), a = Math.max(0, c.solid - (this.where() === 'chat' ? 25 : 0)) / 100, dim = 1 - c.dim / 100, [lo, hi] = this.lum || [30, 200];
    let x = 0;
    if (c.clear && a < 1) x = light ? ((222 - 255 * a) / (1 - a) - lo * dim) / (255 - lo * dim) : 1 - (50 - 25 * a) / (1 - a) / Math.max(1, hi * dim);
    l.style.setProperty('--sh', light ? `rgba(255,255,255,${Math.max(0, Math.min(.92, x)).toFixed(3)})` : `rgba(0,0,0,${Math.max(0, Math.min(.85, x)).toFixed(3)})`);
    l.classList.toggle('clear', !!c.clear);
  },
  // Служебные ссылки ВК под меню: «Блог», «Разработчикам», «Информация о контенте»
  foot() {
    const side = D.querySelector('#layout_sidebar, .side_bar_inner');
    if (!side) return;
    for (const a of side.querySelectorAll('#l_content_disclaimer, .left_menu_nav_wrap, a[href*="/blog"], a[href*="/dev"], a[href*="/about"]')) {
      if (a.closest('.LeftMenu__item, .vks-wid') || !side.querySelector('.LeftMenu__item')) continue;
      let n = a;
      while (n.parentElement !== side && !n.parentElement.querySelector('.LeftMenu__item')) n = n.parentElement;
      if (n.classList.contains('vks-foot') === !!Cfg.v.foot) n.classList.toggle('vks-foot', !Cfg.v.foot);
    }
  },
  // Где лежат блоки ВК. Левое меню своей подложки не имеет — кладём её в слое фона, вёрстку ВК не трогаем
  areas() {
    const box = s => { const e = D.querySelector(s), b = e && e.getBoundingClientRect(); return b && b.width && b.height ? b : null; };
    const out = [], add = (b, r) => b && out.push([b.left, b.top, b.width, b.height, r]);
    add(box('#page_header_cont'), 0);
    add(box('.VKCOMMessenger__reforgedRoot') || box('#page_body'), 12);
    const side = D.querySelector('#layout_sidebar') || D.querySelector('.side_bar_inner'), b = side && side.getBoundingClientRect(), wid = box('.vks-wid');
    let bare = null;
    if (b && b.width && b.height) {
      const end = Math.max(side.id ? (side.firstElementChild || side).getBoundingClientRect().bottom - 6 : b.bottom, wid && Wid.box.style.visibility !== 'hidden' ? wid.bottom + 10 : 0);
      const x = Math.max(2, b.left - 18); // подписи внизу меню ВК начинает левее пунктов
      bare = [x, b.top + 8, b.left + Math.min(b.width, 170) - 4 - x, end - b.top - 8, 10]; out.push(bare);
    }
    return { out, bare };
  },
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
    if (l) { const v = l.querySelector('video'); if (v) { v.pause(); if (v._fade) Beat.drop(v._fade.draw); } if (soft && !D.hidden) { move(l, [{ opacity: 1 }, { opacity: 0 }], 700).then(() => l.remove()); } else l.remove(); }
    this.layer = null;
    if (url) setTimeout(() => URL.revokeObjectURL(url), 1500);
    this.url = '';
  },
  fit() {
    const l = this.layer, st = (e, k, v) => { if (e && e.style[k] !== v && e['_' + k] !== v) { e['_' + k] = v; e.style[k] = v; } };
    if (!l) { Snow.cut = []; return; }
    const [, soft, , shade, bare] = l.children;
    if (this.where() === 'chat') {
      const m = D.querySelector('.VKCOMMessenger__reforgedRoot .ConvoMain, .MEApp .ConvoMain'), r = m && m.getBoundingClientRect();
      for (const e of [soft, shade]) st(e, 'clipPath', 'none');
      st(bare, 'display', 'none'); Snow.cut = [];
      if (!r || !r.width) { l.style.display = 'none'; return; }
      Object.assign(l.style, { display: '', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      return;
    }
    if (l.style.width) Object.assign(l.style, { left: '', top: '', width: '', height: '' });
    if (l.style.display) l.style.display = '';
    const { out, bare: q } = this.areas();
    const path = out.map(([x, y, w, t, r]) => { r = Math.min(r, w / 2, t / 2); const f = n => Math.round(n * 10) / 10; return `M${f(x + r)} ${f(y)}H${f(x + w - r)}A${r} ${r} 0 0 1 ${f(x + w)} ${f(y + r)}V${f(y + t - r)}A${r} ${r} 0 0 1 ${f(x + w - r)} ${f(y + t)}H${f(x + r)}A${r} ${r} 0 0 1 ${f(x)} ${f(y + t - r)}V${f(y + r)}A${r} ${r} 0 0 1 ${f(x + r)} ${f(y)}Z`; }).join('');
    for (const e of [soft, shade]) st(e, 'clipPath', path ? `path("${path}")` : 'inset(100%)');
    st(bare, 'display', q ? 'block' : 'none');
    if (q) { st(bare, 'left', Math.round(q[0]) + 'px'); st(bare, 'top', Math.round(q[1]) + 'px'); st(bare, 'width', Math.round(q[2]) + 'px'); st(bare, 'height', Math.round(q[3]) + 'px'); }
    // снег за страницей не должен мелькать между строк. clip-path на весь экран стоил треть процессора, поэтому стираем на самом холсте
    Snow.cut = Cfg.v.snow === 'back' ? out : [];
  },
  fx() {
    const v = this.layer && this.layer.querySelector('video');
    if (!v || v._still) return;
    const s = Cfg.v.speed / 100;
    // скорость меняем, только когда она другая: лишняя запись сбивает воспроизведение
    const r = Math.max(.0625, s);
    if (s && v.playbackRate !== r) { clearTimeout(this.rt); const set = () => { v.playbackRate = v.defaultPlaybackRate = r; }; v.paused ? set() : (this.rt = setTimeout(set, 120)); }
    if (s && (s < 1 || Cfg.v.blur)) this.smooth(v); else if (s) this.plainV(v);
    s && !still.matches && !D.hidden && !Rest.on ? v.play().catch(() => {}) : v.pause();
  },
};
const BG_CSS = `
.vks-foot { display: none !important; }
.vks-bg { position: fixed; left: 0; top: 0; width: 100%; height: 100%; z-index: -1; overflow: hidden; pointer-events: none; }
.vks-bgi { position: absolute; inset: var(--out, 0px); filter: var(--blur, none); }
.vks-snow { position: fixed; inset: 0; width: 100%; height: 100%; z-index: -1; pointer-events: none; } .vks-snow.front { z-index: 2147482000; }
.vks-soft, .vks-shade { position: absolute; inset: 0; clip-path: inset(100%); visibility: hidden; } .clear > .vks-soft, .clear > .vks-shade { visibility: visible; }
.vks-soft > canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; } .vks-shade { background: var(--sh, transparent); transition: background .3s; }
.vks-bare { position: absolute; display: none; border-radius: 10px; background: var(--vks-block); }
.vks-dim { position: absolute; inset: 0; background: rgba(0,0,0,var(--dim, 0)); }
.vks-bgi > img, .vks-bgi > video, .vks-bgi > canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.vks-bgi > .vks-low { inset: -40px; width: calc(100% + 80px); height: calc(100% + 80px); filter: blur(24px); }
.vks-bgi > .vks-1st { inset: 0; width: 100%; height: 100%; filter: none; }
.vks-fr { position: absolute; inset: 0; isolation: isolate; } .vks-fr canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
`;
