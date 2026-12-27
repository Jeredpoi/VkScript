// ───── панель ─────
const Panel = {
  host: null, root: null, sh: null, box: null, btn: null, tab: 'log', kind: 'd', here: true, q: '', rows: [], more: false, seq: 0, fresh: 0, shown: false,
  start() {
    this.host = h('div', { id: 'vks-panel' });
    this.root = this.host.attachShadow({ mode: 'open' });
    sheet(this.root, CHAT_CSS + PANEL_CSS + TOGGLE_CSS);
    this.vsh = sheet(this.root, '');
    this.btn = h('button', { type: 'button', class: 'fab', title: 'VERDICT ВК (Alt+V)', 'aria-label': 'VERDICT ВК', onclick: () => this.toggle() }, icon('trash', 19), h('span', { class: 'cnt', hidden: true }));
    this.box = h('section', { class: 'box', role: 'dialog', 'aria-label': 'VERDICT ВК', tabindex: '-1', hidden: true });
    this.tst = h('div', { class: 'toast', role: 'status' });
    this.root.append(this.btn, this.box, this.tst);
    D.body.append(this.host);
    this.skin();
    // набор в полях панели не должен срабатывать горячими клавишами ВК
    for (const e of ['keydown', 'keyup', 'keypress', 'paste']) this.root.addEventListener(e, x => {
      if (x.key === 'Escape' && e === 'keydown') {
        const t = x.target;
        if (t.type === 'search' && t.value) { x.preventDefault(); t.value = ''; t.dispatchEvent(new Event('input')); } else this.toggle(false);
      }
      x.stopPropagation();
    });
    // Esc закрывает окно или меню, где бы ни был фокус; пустой выбор чатов — тоже
    D.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      const own = Tags.box || List.sel && !List.sel.size && !List.run && !e.composedPath().includes(this.host) && !(e.target.closest && e.target.closest('input, textarea, [contenteditable="true"]'));
      if (!own) return;
      e.preventDefault(); e.stopImmediatePropagation();
      Tags.box ? Tags.close() : List.unchoose();
    }, true);
    // настройки поменяли в другой вкладке
    W.addEventListener('storage', e => { if (e.key === 'vks.cfg' && this.shown && this.tab !== 'log') this.redo(); });
    D.addEventListener('keydown', e => { if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyV') { e.preventDefault(); this.toggle(); } }, true);
    let t = 0;
    Store.subs.push((_, del) => {
      if (del && !(this.shown && this.tab === 'log')) { this.fresh += del; this.count(); }
      if (this.shown && this.tab === 'log') { clearTimeout(t); t = setTimeout(() => this.load(), 250); }
    });
  },
  count() { const c = this.btn.lastChild; c.hidden = !this.fresh; c.textContent = this.fresh > 99 ? '99+' : this.fresh; },
  toast(s) {
    if (!this.tst) return;
    this.tst.textContent = s; this.tst.classList.add('on');
    clearTimeout(this.tt); this.tt = setTimeout(() => this.tst.classList.remove('on'), 4000);
  },
  toggle(on = !this.shown) {
    if (on === this.shown) return;
    this.shown = on;
    // гаснет, потом прячется; если успели открыть снова — остаётся
    this.box.inert = !on;
    if (on) this.box.hidden = false;
    else move(this.box, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(12px) scale(.97)' }], 160).then(() => { if (!this.shown) this.box.hidden = true; });
    this.btn.classList.toggle('on', on); this.btn.tabIndex = on ? -1 : 0;
    if (on) { this.skin(); this.here = !!peerNow(); this.render(); this.box.focus({ preventScroll: true }); }
    else this.btn.focus({ preventScroll: true });
  },
  // Открыть на нужной вкладке
  show(tab, kind) { if (kind) { this.kind = kind; this.here = false; } if (!this.shown) { this.tab = tab; this.toggle(true); if (kind) { this.here = false; this.render(); } } else { this.tab = tab; this.render(); } },
  // Шапка с вкладками одна на всё время: черта под вкладкой переезжает, а не появляется заново
  render() {
    const T = [['log', 'Журнал'], ['wall', 'Фон'], ['look', 'Вид'], ['wid', 'Виджеты'], ['set', 'Настройки']];
    if (!this.nav) {
      const step = e => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, i = T.findIndex(x => x[0] === this.tab);
        if (d) this.go(T[(i + d + T.length) % T.length][0]);
      };
      this.nav = h('nav', { role: 'tablist', onkeydown: step }, T.map(([k, n]) => h('button', { type: 'button', role: 'tab', 'data-k': k, onclick: () => this.go(k) }, n)), h('i'));
      this.body = h('div', { class: 'body' });
      this.box.append(h('header', {}, h('button', { type: 'button', class: 'ic', 'aria-label': 'Закрыть', onclick: () => this.toggle(false) }, icon('x')), this.nav), this.body);
    }
    const old = this.body;
    old.replaceWith(this.body = h('div', { class: 'body' }));
    this.box.classList.toggle('tall', this.tab === 'log');
    for (const b of this.nav.querySelectorAll('button')) { const y = b.dataset.k === this.tab; b.setAttribute('aria-selected', String(y)); b.tabIndex = y ? 0 : -1; }
    this[this.tab]();
    this.line();
  },
  line() {
    const on = this.nav.querySelector('[aria-selected="true"]'), line = this.nav.lastChild.style;
    line.width = on.offsetWidth + 'px'; line.transform = `translateX(${on.offsetLeft}px)`;
  },
  go(k) {
    if (k !== this.tab) this.grow(() => { this.tab = k; this.render(); move(this.body, [{ opacity: 0 }, { opacity: 1 }], 200); });
    this.nav.querySelector('[aria-selected="true"]').focus({ preventScroll: true });
  },
  // Высота по содержимому и меняется плавно; низ с вкладками стоит на месте
  grow(f) {
    const a = this.box.offsetHeight; f();
    const b = this.box.offsetHeight;
    if (a && Math.abs(a - b) > 2) move(this.box, [{ height: a + 'px' }, { height: b + 'px' }], 220);
  },

  // ── журнал
  log() {
    this.fresh = 0; this.count();
    const p = peerNow();
    if (!p) this.here = false;
    let t = 0;
    this.listEl = h('div', { class: 'list' });
    const type = h('label', { class: 'ic knd' + (this.type ? ' on' : ''), title: 'Вложения' }, icon('kind', 18), h('select', { 'aria-label': 'Вложения', onchange: e => { this.type = e.target.value; type.classList.toggle('on', !!this.type); this.load(true); } },
      [['', 'Любые сообщения'], ['photo', 'С фото'], ['video', 'С видео'], ['voice', 'Голосовые'], ['doc', 'С файлами'], ['link', 'Со ссылками']].map(([k, n]) => h('option', { value: k, selected: (this.type || '') === k }, n))));
    this.body.append(h('div', { class: 'bar' },
      h('div', { class: 'line' }, this.seg([['d', 'Удалённые'], ['e', 'Изменённые'], ['m', 'Мне']], this.kind, v => { this.kind = v; this.load(true); }), type),
      h('div', { class: 'line' }, h('input', { type: 'search', class: 'inp', placeholder: 'Текст, автор или чат', 'aria-label': 'Поиск по журналу', value: this.q, oninput: e => { this.q = e.target.value; clearTimeout(t); t = setTimeout(() => this.load(true), 200); } }),
      p ? this.seg([[true, 'Этот чат'], [false, 'Все']], this.here, v => { this.here = v; this.load(true); }) : null)),
      this.listEl);
    this.load(true);
  },
  async load(reset, next) {
    const seq = ++this.seq, el = this.listEl, kind = this.kind, step = 50;
    if (reset) this.want = step;
    if (next) this.want += step;
    if (kind === 'm' && !Store.me) { el._sig = ''; el.replaceChildren(h('p', { class: 'empty' }, 'Ищу…')); }
    const rows = await Store.list(kind, { peer: this.here ? peerNow() : 0, q: this.q, type: this.type, limit: this.want });
    if (seq !== this.seq || !el.isConnected) return;
    // чужое сообщение журнал не меняет: прежние строки не трогаем, иначе закроется раскрытое и слетит выделение
    const sg = m => [kind, this.here, m.p, m.c, m.d, m.e, m.q, (m.v || []).length, Store.name(m.a), Store.photo(m.a), Store.name(m.p)].join('|');
    const sig = [new Date().toDateString(), rows.length >= this.want, this.q, this.type, ...rows.map(sg)].join('\n');
    if (el._sig === sig) { if (reset) this.body.scrollTop = 0; return; }
    const had = el._rows || new Map(), now = new Map();
    el._sig = sig; el._rows = now;
    const top = this.body.scrollTop, out = [];
    let day = '';
    for (const m of rows) {
      const d = dayName(kind === 'm' ? m.t : m[kind]);
      if (d !== day) out.push(h('h3', {}, day = d));
      const k = sg(m), r = had.get(k) || this.row(m, kind);
      now.set(k, r); out.push(r);
    }
    if (!rows.length) out.push(h('p', { class: 'empty' }, this.q || this.type ? 'Ничего не нашлось' : kind === 'm' ? 'Тебя пока не упоминали и не отвечали тебе' : (kind === 'd' ? 'Удалённых' : 'Изменённых') + (this.here && peerNow() ? ' в этом чате' : '') + ' пока нет'));
    else if (rows.length >= this.want) out.push(h('button', { type: 'button', class: 'lnk wide', onclick: () => this.load(false, true) }, 'Показать ещё'));
    el.replaceChildren(...out);
    this.body.scrollTop = reset ? 0 : top;
  },
  row(m, kind) {
    const ph = Store.photo(m.a), nm = Store.name(m.a);
    const letter = () => h('span', { class: 'ava' }, (Array.from(nm)[0] || '').toUpperCase());
    return h('article', { class: 'row' },
      ph ? h('img', { class: 'ava', src: ph, alt: '', loading: 'lazy', onerror() { this.replaceWith(letter()); } }) : letter(),
      h('div', { class: 'in' },
        h('div', { class: 'vks-top' }, h('b', {}, nm), h('time', {}, when(m.t)), kind === 'e' ? h('span', { class: 'vks-sub' }, 'изменено ' + when(m.e)) : m.d ? View.deleted(m) : null),
        !this.here ? h('button', { type: 'button', class: 'lnk chat', title: 'Перейти к сообщению', onclick: () => this.jump(m) }, List.title(m.p)) : null,
        kind === 'e' ? View.versions(m) : View.body(m),
        kind === 'd' && m.v && m.v.length ? h('details', {}, h('summary', {}, 'До удаления меняли'), View.versions(m)) : null),
      h('button', { type: 'button', class: 'ic go', title: 'К месту в переписке', 'aria-label': 'К месту в переписке', onclick: () => this.jump(m) }, icon('go')));
  },
  // Удалённого в ВК уже нет — открываем ближайшее живое перед ним
  async jump(m) {
    let c = m.c;
    if (m.d) {
      const all = await rq(Store.db.transaction('msgs').objectStore('msgs').getAll(IDBKeyRange.bound([m.p, Math.max(0, m.c - 400)], [m.p, m.c + 400])));
      const live = all.filter(x => !x.d).map(x => x.c);
      c = live.filter(x => x < m.c).pop() || live[0] || 0;
    }
    const el = c && [...D.querySelectorAll('article.ConvoHistory__messageBlock')].find(a => { const i = Chat.who(a); return i && i.p === m.p && i.c === c; });
    if (el) {
      el.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' });
      move(el, [{ background: 'transparent' }, { background: 'color-mix(in srgb, var(--vkui--color_background_accent_themed) 22%, transparent)', offset: .3 }, { background: 'transparent' }], 1600);
      return;
    }
    List.open(m.p, c);
  },

  // Перерисовать вкладку на месте: прокрутка и фокус остаются
  redo() {
    const S = 'button, input, select', top = this.body.scrollTop, n = [...this.body.querySelectorAll(S)].indexOf(this.root.activeElement);
    this.grow(() => { this.body.replaceChildren(); this[this.tab](); }); this.body.scrollTop = top; this.line();
    const el = n >= 0 && this.body.querySelectorAll(S)[n];
    if (el) el.focus({ preventScroll: true });
  },
  save(p) { this.soft(() => { Cfg.set(p); this.redo(); }); },
  // Плавная смена вида: старая картинка перетекает в новую
  soft(f) { if (!D.startViewTransition || still.matches || D.hidden || this.busy) return f(); this.busy = true; const t = D.startViewTransition(f); t.ready.catch(() => {}); t.updateCallbackDone.catch(() => {}); t.finished.catch(() => {}).then(() => { this.busy = false; }); },
  // Панель берёт оттенок фона, а акцент на ней всегда читается
  skin() {
    if (!this.host) return;
    const b = Look.bg(), w = wallOf(b), t = w ? w.a : Look.tint, light = /light/.test(D.body.getAttribute('scheme') || ''), st = this.host.style;
    this.host.classList.toggle('light', light);
    const vc = Veil.css(); if (vc !== this.vcss) this.vsh.replaceSync(this.vcss = vc);
    this.host.classList.toggle('over', !!b.k);
    this.host.classList.toggle('dr', D.documentElement.matches('[data-darkreader-mode], [data-darkreader-scheme]'));
    if (b.k && t) st.setProperty('--bg', mix(t, light ? '#ffffff' : '#17181a', light ? 8 : 9)); else st.removeProperty('--bg');
    const c = Cfg.v, th = ((THEMES.find(x => x.id === c.theme) || {}).c || [])[5], bw = wallOf(c.bg), a = isHex(c.accent) ? c.accent : bw ? bw.a : th;
    if (a) { const r = readable(a, light); st.setProperty('--ac', r); st.setProperty('--on', ink(r)); } else { st.removeProperty('--ac'); st.removeProperty('--on'); }
  },

  // ── фон
  wall() {
    const c = Cfg.v, peer = peerNow(), own = peer && c.chatBg[peer] || null;
    if (!peer) this.one = false;
    const cur = this.one ? own || { k: '' } : c.bg;
    const setBg = b => {
      const old = cur.f;
      if (this.one) { const m = { ...c.chatBg }; b.k ? (m[peer] = b) : delete m[peer]; this.save({ chatBg: m }); } else this.save({ bg: b });
      if (old && old !== b.f) Files.del(old).catch(() => {});
    };
    const w = wallOf(cur);
    if (!this.cat) this.cat = w ? w.c : [11, 0, 1].includes(new Date().getMonth()) ? 'winter' : 'city';
    const file = h('input', { type: 'file', accept: 'image/*,video/mp4,video/webm', hidden: true, onchange: async () => {
      const f = file.files[0];
      file.value = '';
      if (!f) return;
      const id = 'bg' + Date.now();
      try { await Files.put(id, await this.shrink(f)); setBg({ k: 'file', f: id, n: f.name }); } catch { this.toast('Не получилось сохранить файл'); }
    } });
    const url = h('input', { type: 'url', class: 'inp', placeholder: 'Ссылка https://…', 'aria-label': 'Ссылка на фон', value: cur.k === 'url' ? cur.u : '' });
    this.body.append(...[
      h('div', { class: 'line two' }, this.seg(WALL_CATS, this.cat, v => { this.cat = v; this.redo(); })),
      h('div', { class: 'walls' }, WALLS.filter(x => x.c === this.cat).map(x => h('button', { type: 'button', title: x.n, 'aria-label': x.n, 'aria-pressed': String(w === x), onclick: () => setBg({ k: 'wall', id: x.id }) }, h('img', { src: wallThumb(x), alt: '', decoding: 'sync' })))),
      this.cat === 'winter' && !still.matches ? this.snow() : null,
      h('div', { class: 'line acts' }, h('button', { type: 'button', class: 'lnk', onclick: () => file.click() }, cur.k === 'file' ? 'Другой файл' : 'Свой файл'),
        h('button', { type: 'button', class: 'lnk', onclick: () => { this.link = !this.link; this.redo(); if (this.link) this.body.querySelector('input[type="url"]').focus(); } }, 'По ссылке'),
        cur.k ? h('button', { type: 'button', class: 'lnk', onclick: () => setBg({ k: '' }) }, this.one ? 'Как везде' : 'Убрать') : null, file),
      this.link || cur.k === 'url' ? h('form', { class: 'line', onsubmit: e => { e.preventDefault(); const u = url.value.trim(); if (safeUrl(u)) setBg({ k: 'url', u }); else this.toast('Нужна ссылка, начинается с https://'); } }, url, h('button', { class: 'btn' }, 'Поставить')) : null,
      peer ? h('div', { class: 'opt' }, h('span', {}, 'Для чего'), this.seg([[false, 'Все чаты'], [true, 'Этот чат']], !!this.one, v => { this.one = v; this.redo(); })) : null,
      ...(c.bg.k || own ? [
        this.one ? null : this.pick('Где', 'bgWhere', [['page', 'Весь ВК'], ['chat', 'Переписка']]),
        this.flag('Чёткий текст', 'clear'), this.range('Затемнение', 'dim', 0, 90, '%'), this.range('Размытие', 'blur', 0, 40, ' px'), this.range('Плотность', 'solid', 0, 100, '%'), still.matches ? null : this.range('Скорость', 'speed', 0, 100, '%')] : [])].filter(Boolean));
  },

  // ── вид
  look() {
    const c = Cfg.v, bw = wallOf(c.bg), std = bw ? bw.a : ((THEMES.find(t => t.id === c.theme) || {}).c || [])[5] || '#529ef4';
    const flat = !!D.querySelector('.ConvoHistory__messageBlock--withoutBubbles');
    this.body.append(...[
      h('div', { class: 'themes' }, THEMES.map(t => h('button', { type: 'button', 'aria-pressed': String(c.theme === t.id), onclick: () => this.save({ theme: t.id }) },
        h('i', { css: t.c ? { background: t.c[1], '--a': t.c[2] } : { ...(this.host.classList.contains('light') ? { '--a': '#e6e8eb', background: '#ffffff' } : { '--a': '#2f2f31', background: '#1b1b1c' }) } }, h('b', { css: { color: t.c ? t.c[5] : '#529ef4' } })), t.n))),
      this.color('Акцент', 'accent', std),
      h('label', { class: 'opt' }, h('span', {}, 'Шрифт'), h('select', { class: 'inp', css: c.font ? { fontFamily: `"${c.font}"` } : {}, onchange: e => this.save({ font: e.target.value }) }, FONTS.map(f => h('option', { value: f, selected: c.font === f, css: f ? { fontFamily: `"${f}"` } : {} }, f || 'Как в ВК')))),
      this.range('Текст', 'size', 11, 22, ' px', 13),
      ...(flat ? [] : [this.range('Скругление', 'radius', 0, 24, ' px', 14), this.color('Чужие пузыри', 'bubIn', '#26282c'), this.color('Мои пузыри', 'bubOut', '#2b5278')]),
      this.pick('Аватарки', 'ava', [['', 'Круг'], ['soft', 'Мягкие'], ['square', 'Квадрат']]),
      this.pick('Ширина', 'width', [[0, 'Как в ВК'], [85, '85%'], [100, 'Вся']]),
      D.querySelector('.ny-garland, #ny-garland, #ny_garland, [class*="GarlandParts__"]') || !c.garland ? this.flag('Гирлянда', 'garland') : null,
      still.matches ? null : this.snow(),
      this.range('Стикеры', 'stk', 30, 100, '%'),
      this.flag('Быстрые чаты в углу', 'fc'), this.flag('Ссылки ВК под меню', 'foot'), this.flag('Звезда у админов бесед', 'adm'),
      this.fold('Свой CSS', 'css', () => h('textarea', { class: 'inp code', rows: 4, spellcheck: false, 'aria-label': 'Свой CSS', onchange: e => Cfg.set({ css: e.target.value }) }, c.css)),
      this.sure('Сбросить фон и вид', () => {
        const d = structuredClone(Cfg.def);
        for (const k of ['del', 'mine', 'edits', 'keep', 'noRead', 'noType', 'readOf', 'typeOf', 'fast', 'tpl', 'tplOn', 'askCall', 'noPlayed', 'noStat', 'tags', 'tagOf', 'sort', 'veil', 'vName', 'vAva', 'vText', 'vList', 'vAtt', 'vPow', 'vHover', 'vKey', 'wid', 'wNote', 'wName', 'wDate']) d[k] = c[k];
        for (const b of [c.bg, ...Object.values(c.chatBg)]) if (b.f) Files.del(b.f).catch(() => {});
        this.save(d);
      })].filter(Boolean));
  },
  snow() { return this.pick('Снег', 'snow', [['', 'Нет'], ['back', 'За страницей'], ['front', 'Поверх']]); },
  // ── виджеты
  wid() {
    const c = Cfg.v, all = [...c.wid, ...Wid.kinds.map(x => x[0]).filter(k => !c.wid.includes(k))], name = Object.fromEntries(Wid.kinds);
    const set = w => { Cfg.set({ wid: w }); this.redo(); };
    this.body.append(...all.flatMap(k => {
      const i = c.wid.indexOf(k), id = 'w-' + k;
      return [h('div', { class: 'opt' }, h('label', { for: id, class: 'grow' }, name[k]),
        i >= 0 && Wid.live.has(k) && Wid.live.get(k).el._cut ? h('span', { class: 'cut' }, 'не влезает') : null,
        i > 0 ? h('button', { type: 'button', class: 'ic sm', title: 'Выше', 'aria-label': name[k] + ': выше', onclick: () => { const w = [...c.wid]; w.splice(i, 1); w.splice(i - 1, 0, k); set(w); } }, icon('lift', 14)) : null,
        h('input', { type: 'checkbox', role: 'switch', class: 'sws', id, checked: i >= 0, onchange: e => set(e.target.checked ? [...c.wid, k] : c.wid.filter(x => x !== k)) })),
      k === 'ny' && i >= 0 ? h('div', { class: 'line' }, h('input', { type: 'text', class: 'inp', maxlength: 40, placeholder: 'До Нового года', 'aria-label': 'Название отсчёта', value: c.wName, onchange: e => Cfg.set({ wName: e.target.value.trim() }) }),
        h('input', { type: 'date', class: 'inp', 'aria-label': 'Дата отсчёта', value: c.wDate, onchange: e => Cfg.set({ wDate: e.target.value }) })) : null].filter(Boolean);
    }));
  },
  // Большие картинки ужимаем до размеров экрана
  async shrink(f) {
    if (!f.type.startsWith('image/')) return f;
    const bm = await createImageBitmap(f), k = Math.min(1, 2560 / Math.max(bm.width, bm.height));
    if (k === 1 && f.size < 3e6) return f;
    const cv = h('canvas'); cv.width = Math.round(bm.width * k); cv.height = Math.round(bm.height * k);
    cv.getContext('2d').drawImage(bm, 0, 0, cv.width, cv.height);
    return new Promise((ok, no) => cv.toBlob(b => (b ? ok(b) : no()), 'image/webp', .9));
  },

  // ── настройки
  set() {
    this.body.append(
      this.flag('Нечиталка во всех чатах', 'noRead'), this.flag('Неписалка во всех чатах', 'noType'), this.flag('Слушать голосовые незаметно', 'noPlayed'), ...this.veil(), h('hr'),
      this.flag('Удалённые в переписке', 'del'), this.flag('И мои удалённые', 'mine'),
      this.pick('Правки', 'edits', [['chip', 'Кнопкой'], ['open', 'Сразу'], ['off', 'Скрыть']]), h('hr'),
      this.flag('Быстрое открытие чатов', 'fast'), still.matches ? null : this.flag('Пауза фона, когда ВК не активен', 'rest'), this.flag('Без аналитики ВК', 'noStat'), this.flag('Шаблоны у поля ввода', 'tplOn'), this.flag('Спрашивать перед звонком', 'askCall'),
      this.pick('Хранить, дней', 'keep', [[7, '7'], [30, '30'], [90, '90'], [0, 'Всегда']]),
      h('div', { class: 'opt' }, this.sure('Очистить историю', async () => { await Store.wipe(); this.toast('История очищена'); }), h('span', { class: 'ver' }, 'Версия __VERSION__')));
  },

  veil() {
    const row = this.flag('Размыть личное', 'veil');
    // без for подпись нажимала бы первую кнопку внутри, а не тумблер
    row.htmlFor = row.lastChild.id = 'veil';
    row.lastChild.before(h('button', { type: 'button', class: 'lnk set', 'aria-expanded': String(!!this.f_veil), onclick: e => { e.preventDefault(); this.f_veil = !this.f_veil; this.redo(); } }, this.f_veil ? 'Свернуть' : 'Настроить'));
    if (!this.f_veil) return [row];
    return [row, h('div', { class: 'sub' }, this.flag('Имена', 'vName'), this.flag('Фото профилей', 'vAva'), this.flag('Текст сообщений', 'vText'), this.flag('Последнее сообщение в списке', 'vList'), this.flag('Картинки и файлы', 'vAtt'),
      this.range('Сила', 'vPow', 3, 20, ' px'), this.flag('Показывать под курсором', 'vHover'), this.hotkey('Клавиши', 'vKey'))];
  },
  hotkey(n, k) {
    const say = () => { b.textContent = Cfg.v[k] || 'Задать'; x.style.visibility = Cfg.v[k] ? '' : 'hidden'; };
    const x = h('button', { type: 'button', class: 'ic sm', title: 'Убрать', 'aria-label': n + ': убрать', onclick: () => { Cfg.set({ [k]: '' }); say(); } }, icon('x', 12));
    const done = v => { if (Veil.rec !== done) return; Veil.rec = null; if (v) Cfg.set({ [k]: v }); say(); };
    const b = h('button', { type: 'button', class: 'lnk', onblur: () => done(), onclick: () => { if (Veil.rec === done) return done(); b.focus(); Veil.rec = done; b.textContent = 'Нажми сочетание'; } });
    say();
    return h('div', { class: 'opt' }, h('span', {}, n), h('span', { class: 'line' }, x, b));
  },

  // ── детали
  fold(n, id, body) {
    const d = h('details', { class: 'fold', open: this['f_' + id], ontoggle: () => { this['f_' + id] = d.open; } }, h('summary', {}, n), body());
    return d;
  },
  seg(opts, cur, cb) {
    const el = h('div', { class: 'seg' }, opts.map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(v === cur), onclick: e => { for (const b of el.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); cb(v); } }, n)));
    return el;
  },
  pick(n, k, opts) { return h('div', { class: 'opt' }, h('span', {}, n), this.seg(opts, Cfg.v[k], v => this.soft(() => Cfg.set({ [k]: v })))); },
  flag(n, k) { return h('label', { class: 'opt' }, h('span', {}, n), h('input', { type: 'checkbox', role: 'switch', class: 'sws', checked: Cfg.v[k], onchange: e => Cfg.set({ [k]: e.target.checked }) })); },
  // std — показать, пока своё значение не задано
  range(n, k, a, b, u, std) {
    const raw = Cfg.v[k], none = std != null && raw === Cfg.def[k], say = h('output', {}, none ? 'как в ВК' : raw + u);
    const x = std != null ? h('button', { type: 'button', class: 'ic sm', title: 'Как в ВК', 'aria-label': n + ': как в ВК', css: { visibility: none ? 'hidden' : '' }, onclick: () => { Cfg.set({ [k]: Cfg.def[k] }); inp.value = std; say.textContent = 'как в ВК'; x.style.visibility = 'hidden'; } }, icon('x', 12)) : null;
    let raf = 0;
    const inp = h('input', { type: 'range', min: String(a), max: String(b), 'aria-label': n, oninput: () => { say.textContent = inp.value + u; if (x) x.style.visibility = ''; if (!raf) raf = requestAnimationFrame(() => { raf = 0; Cfg.set({ [k]: Number(inp.value) }); }); } });
    inp.value = none ? std : raw;
    return h('div', { class: 'opt sl' }, h('span', {}, n), inp, x, say);
  },
  color(n, k, std) {
    const x = h('button', { type: 'button', class: 'ic sm', title: 'Сбросить', 'aria-label': n + ': сбросить', css: { visibility: Cfg.v[k] ? '' : 'hidden' }, onclick: () => { Cfg.set({ [k]: '' }); inp.value = std; x.style.visibility = 'hidden'; } }, icon('x', 12));
    const inp = h('input', { type: 'color', 'aria-label': n, oninput: () => { x.style.visibility = ''; Cfg.set({ [k]: inp.value }); } });
    inp.value = Cfg.v[k] || std;
    return h('div', { class: 'opt' }, h('span', {}, n), h('span', { class: 'line' }, x, inp));
  },
  sure(n, cb) {
    let on = 0;
    const b = h('button', { type: 'button', class: 'lnk wide', onclick: () => {
      if (on) { clearTimeout(on); on = 0; b.classList.remove('bad'); b.textContent = n; cb(); return; }
      b.textContent = 'Точно? Нажми ещё раз'; b.classList.add('bad');
      on = setTimeout(() => { on = 0; b.textContent = n; b.classList.remove('bad'); }, 3000);
    } }, n);
    return b;
  },
};
const PANEL_CSS = `
:host { all: initial; --bg: var(--vkui--color_background_modal, #222224); --tx: var(--vkui--color_text_primary, #e1e3e6); --tx2: var(--vkui--color_text_secondary, #9a9ca1); --ac: var(--vkui--color_background_accent, #529ef4);
  --ln: color-mix(in srgb, var(--tx) 12%, transparent); --fl: color-mix(in srgb, var(--tx) 8%, transparent); color: var(--tx); font: 13px/18px var(--vkui--font_family_base, system-ui, sans-serif); }
* { box-sizing: border-box; } [hidden] { display: none !important; }
button, input, select, textarea { font: inherit; color: inherit; }
button { border: 0; background: none; padding: 0; cursor: pointer; text-align: left; }
:focus-visible { outline: 2px solid var(--ac); outline-offset: 2px; } .box:focus { outline: none; }
.fab { position: fixed; left: 8px; bottom: 8px; z-index: 2147483000; display: flex; align-items: center; gap: 4px; min-width: 32px; height: 32px; padding: 0 7px; border-radius: 6px; color: var(--tx2); }
.fab:hover { color: var(--tx); background: var(--fl); } .fab.on { opacity: 0; pointer-events: none; }
.cnt { font-variant-numeric: tabular-nums; color: var(--tx); }
.fab { transition: background .15s, color .15s, opacity .15s; } .over .fab { background: var(--bg); color: var(--tx); box-shadow: 0 0 0 1px var(--ln); }
.box { transform-origin: 0 100%; transition: opacity .16s, transform .2s cubic-bezier(.2,.7,.3,1); }
@starting-style { .box:not([hidden]) { opacity: 0; transform: translateY(12px) scale(.97); } }
.pop { animation: pop .14s cubic-bezier(.2,.7,.3,1); } @keyframes pop { from { opacity: 0; transform: translateY(-4px) scale(.98); } }
.cut { color: var(--tx2); margin-right: 8px; }
.seg button, .lnk, nav button, .ic, .btn, .walls img, .themes i { transition: color .15s, background .15s, box-shadow .15s, filter .15s; } .dot { transition: box-shadow .12s, transform .12s; } .dot:hover { transform: scale(1.12); }
.over .box, .over .pop, .over .toast { box-shadow: 0 0 0 1px var(--ln), 0 8px 28px rgba(0,0,0,.45); }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
.chat { display: block; padding: 0; font-size: 12px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.box { position: fixed; left: 8px; bottom: 8px; z-index: 2147483000; width: min(332px, calc(100vw - 16px)); max-height: min(500px, calc(100vh - 16px)); display: flex; flex-direction: column-reverse; overflow: hidden; border-radius: 8px; background: var(--bg); box-shadow: 0 0 0 1px var(--ln), 0 4px 16px rgba(0,0,0,.25); }
.box.tall { height: 500px; }
header { display: flex; align-items: center; padding: 0 14px 0 4px; height: 40px; flex: none; box-shadow: inset 0 1px 0 var(--ln); }
nav { position: relative; display: flex; justify-content: space-between; flex: 1; margin-left: 10px; font-weight: 500; }
nav i { position: absolute; left: 0; top: 0; height: 2px; color: var(--ac); background: currentColor; transition: transform .22s cubic-bezier(.2,.7,.3,1), width .22s cubic-bezier(.2,.7,.3,1); }
nav button { height: 40px; color: var(--tx2); white-space: nowrap; } nav button:focus-visible { outline: none; text-decoration: underline; text-underline-offset: 4px; } nav button:hover, nav button[aria-selected="true"] { color: var(--tx); }
.ic { flex: none; width: 32px; height: 32px; border-radius: 6px; display: grid; place-items: center; color: var(--tx2); } .ic:hover { background: var(--fl); color: var(--tx); } .ic.sm { width: 24px; height: 24px; }
.body { flex: 1; min-height: 0; overflow: auto; padding: 8px 14px; scrollbar-width: thin; scrollbar-color: var(--ln) transparent; overscroll-behavior: contain; }
.line { display: flex; align-items: center; gap: 8px; }
.bar { position: sticky; top: 0; z-index: 2; padding-bottom: 8px; background: var(--bg); } .bar .line { justify-content: space-between; } .bar .line + .line { margin-top: 6px; }
.seg { display: flex; flex-wrap: wrap; gap: 0 14px; } .seg button { padding: 5px 0; color: var(--tx2); white-space: nowrap; } .seg button:hover, .seg button[aria-pressed="true"] { color: var(--tx); } .seg button[aria-pressed="true"] { box-shadow: inset 0 -2px 0 currentColor; }
.inp { width: 100%; height: 30px; padding: 0 10px; border: 0; border-radius: 6px; background: var(--fl); outline: none; transition: box-shadow .15s; } .inp:focus { box-shadow: 0 0 0 1px var(--ac); } .inp::placeholder { color: var(--tx2); }
textarea.inp { display: block; height: auto; padding: 8px 10px; resize: vertical; } .code { font: 12px/17px Consolas, monospace; }
hr { height: 1px; margin: 6px 0; border: 0; background: var(--ln); }
.list h3 { margin: 12px 0 2px; font-size: 13px; font-weight: 400; color: var(--tx2); } .list h3:first-child { margin-top: 6px; }
.row { position: relative; display: flex; gap: 8px; padding: 6px 0; }
:host(.light) .vks-tag, :host(.light) .vks-red, :host(.light) .vks-ver del { color: #b32d36; } :host(.light) .vks-ver ins { color: #1f7a33; }
.row .go { position: absolute; right: 0; top: 4px; background: var(--bg); opacity: 0; transition: opacity .15s; } .row:hover .go, .go:focus-visible { opacity: 1; }
.in { flex: 1; min-width: 0; overflow-wrap: anywhere; } .in b { font-weight: 500; }
.ava { flex: none; width: 28px; height: 28px; border-radius: 50%; object-fit: cover; display: grid; place-items: center; background: var(--fl); color: var(--tx2); }
details { margin-top: 6px; } summary { cursor: pointer; color: var(--tx2); }
.empty { margin: 34px 0; text-align: center; color: var(--tx2); } .ver { color: var(--tx2); }
.sub { margin: 0 0 4px 1px; padding-left: 12px; box-shadow: inset 1px 0 0 var(--ln); } .set { margin-left: auto; } .grow { flex: 1; cursor: pointer; } input[type="date"] { flex: 0 0 138px; min-width: 0; padding-right: 4px; }
.fold { margin: 0; } .fold summary { padding: 7px 0; } .fold summary:hover { color: var(--tx); }
.walls { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin: 4px 0; }
.walls button { position: relative; aspect-ratio: 16 / 10; overflow: hidden; border-radius: 4px; } .walls img { display: block; width: 100%; height: 100%; object-fit: cover; }
.walls button:hover img { filter: brightness(1.18); } .walls button[aria-pressed="true"]::after { content: ''; position: absolute; inset: 0; color: var(--tx); border: 2px solid currentColor; border-radius: 4px; box-shadow: inset 0 0 0 1px rgba(0,0,0,.5); }
.acts { gap: 20px; } .lnk { padding: 6px 0; color: var(--ac); } .lnk:hover { text-decoration: underline; } .lnk.bad { color: #e5736b; } :host(.light) .lnk.bad { color: #b32d36; }
.themes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 4px 0; }
.themes button { color: var(--tx2); font-size: 12px; } .themes button:hover, .themes button[aria-pressed="true"] { color: var(--tx); }
.themes i { position: relative; display: block; height: 32px; margin-bottom: 2px; border-radius: 4px; box-shadow: inset 0 0 0 1px var(--ln); } .themes button[aria-pressed="true"] i { box-shadow: 0 0 0 2px currentColor; }
.themes i::before, .themes b { content: ''; position: absolute; height: 6px; border-radius: 3px; } .themes i::before { left: 6px; top: 7px; width: 55%; background: var(--a); } .themes b { right: 6px; bottom: 7px; width: 36%; background: currentColor; }
select.inp { width: 170px; height: 28px; padding: 0 6px; } option { color: #111; background: #fff; }
.opt { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 30px; } label.opt { cursor: pointer; } .sl { gap: 8px; } .sl > span { flex: 0 0 84px; } .sl input { flex: 1; min-width: 0; }
output { flex: 0 0 auto; min-width: 56px; white-space: nowrap; text-align: right; color: var(--tx2); font-variant-numeric: tabular-nums; }
input[type="range"] { display: block; width: 100%; height: 20px; margin: 0; appearance: none; background: none; cursor: pointer; }
input[type="range"]::-webkit-slider-runnable-track { height: 2px; color: color-mix(in srgb, var(--tx2) 60%, transparent); background: currentColor; } input[type="range"]::-webkit-slider-thumb { appearance: none; width: 14px; height: 14px; margin-top: -6px; border-radius: 50%; color: var(--tx); background: currentColor; }
input[type="range"]::-moz-range-track { height: 2px; color: color-mix(in srgb, var(--tx2) 60%, transparent); background: currentColor; } input[type="range"]::-moz-range-thumb { width: 14px; height: 14px; border: 0; border-radius: 50%; color: var(--tx); background: currentColor; }
input[type="color"] { box-shadow: 0 0 0 1px var(--ln); width: 20px; height: 20px; padding: 0; border: 0; border-radius: 50%; overflow: hidden; background: none; cursor: pointer; } input[type="color"]::-webkit-color-swatch-wrapper { padding: 0; } input[type="color"]::-webkit-color-swatch { border: 0; } input[type="color"]::-moz-color-swatch { border: 0; }
.sws { appearance: none; position: relative; flex: none; width: 34px; height: 20px; margin: 0; border-radius: 10px; box-shadow: inset 0 0 0 1.5px var(--tx2); cursor: pointer; transition: background .15s, box-shadow .15s; } .sws::after { content: ''; position: absolute; left: 3px; top: 3px; width: 14px; height: 14px; box-sizing: border-box; border: 2px solid transparent; border-radius: 50%; background: var(--tx2) content-box; transition: transform .15s, border-width .15s; } .sws:checked { color: var(--ac); background: currentColor; box-shadow: none; } .sws:checked::after { transform: translateX(14px); border-width: 0; background-color: #fff; }
.btn { flex: none; height: 30px; padding: 0 14px; border-radius: 6px; background: var(--fl); } .btn:hover { background: var(--ln); } .btn.main { background: var(--ac); color: var(--on, var(--vkui--color_text_contrast_themed, #fff)); }
:host(.dr) .inp:not(:focus), :host(.dr) .btn:not(.main, .red) { box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 22%, transparent); }
.pop { position: fixed; z-index: 2147483001; display: flex; flex-direction: column; gap: 10px; width: 264px; padding: 14px; border-radius: 8px; background: var(--bg); box-shadow: 0 0 0 1px var(--ln), 0 6px 20px rgba(0,0,0,.35); } .pop b { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pop p { margin: 0; color: var(--tx2); } .names { max-height: 144px; overflow: auto; scrollbar-width: thin; } .names div { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .btn.red { background: #b8443d; color: #fff; }
.menu { width: auto; min-width: 180px; gap: 0; padding: 4px; } .menu button { display: flex; align-items: center; gap: 10px; padding: 6px 12px 6px 8px; border-radius: 5px; } .menu button { transition: background .12s; } .menu button:hover { background: var(--fl); } .menu button:focus-visible { background: var(--ln); outline: none; } .menu svg { color: var(--tx2); }
.dots { display: flex; justify-content: space-between; align-items: center; } .dot { width: 20px; height: 20px; border-radius: 50%; } .dot[aria-pressed="true"] { color: var(--tx); box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px currentColor; } .dots input { width: 20px; height: 20px; } .dots .none { border: 1px dashed var(--tx2); } .dots .none::-webkit-color-swatch { background: none !important; } .dots .none::-moz-color-swatch { background: none !important; }
.words { display: flex; flex-wrap: wrap; gap: 4px 14px; } .words button:hover { text-decoration: underline; }
.toast { position: fixed; left: 50%; bottom: 28px; z-index: 2147483001; transform: translateX(-50%); max-width: min(420px, 90vw); padding: 9px 14px; border-radius: 6px; background: var(--bg); box-shadow: 0 0 0 1px var(--ln); opacity: 0; translate: 0 6px; pointer-events: none; transition: opacity .2s, translate .2s cubic-bezier(.2,.7,.3,1); } .toast.on { opacity: 1; translate: 0 0; }
.inp::-webkit-search-cancel-button { display: none; } .bar .seg { flex: none; flex-wrap: nowrap; } .bar .inp { flex: 1; min-width: 0; width: 0; } .knd { position: relative; width: 28px; height: 28px; cursor: pointer; } .knd.on { color: var(--ac); } .knd:focus-within { outline: 2px solid var(--ac); } .knd select { position: absolute; inset: 0; width: 100%; opacity: 0; cursor: pointer; }
.tpls button:focus-visible { outline-offset: -2px; } .tpls { max-height: 208px; margin: -6px -8px 0; overflow: auto; scrollbar-width: thin; } .tpls > div { display: flex; align-items: center; border-radius: 5px; } .tpls > div:hover { background: var(--fl); } .tpls button:first-child { flex: 1; min-width: 0; padding: 6px 8px; border-radius: 5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .tpls .ic { opacity: 0; } .tpls > div:hover .ic, .tpls .ic:focus-visible { opacity: 1; }
`;
