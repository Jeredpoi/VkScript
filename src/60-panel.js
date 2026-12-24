// ───── панель ─────
const Panel = {
  host: null, root: null, sh: null, box: null, btn: null, tab: 'log', kind: 'd', here: true, q: '', rows: [], more: false, seq: 0, fresh: 0, shown: false,
  start() {
    this.host = h('div', { id: 'vks-panel' });
    this.root = this.host.attachShadow({ mode: 'open' });
    sheet(this.root, CHAT_CSS + PANEL_CSS);
    this.btn = h('button', { type: 'button', class: 'fab', title: 'VERDICT ВК (Alt+V)', 'aria-label': 'VERDICT ВК', onclick: () => this.toggle() }, icon('trash', 19), h('span', { class: 'cnt', hidden: true }));
    this.box = h('section', { class: 'box', role: 'dialog', 'aria-label': 'VERDICT ВК', tabindex: '-1', hidden: true });
    this.tst = h('div', { class: 'toast', role: 'status' });
    this.root.append(this.btn, this.box, this.tst);
    D.body.append(this.host);
    // набор в полях панели не должен срабатывать горячими клавишами ВК
    for (const e of ['keydown', 'keyup', 'keypress', 'paste']) this.root.addEventListener(e, x => { if (x.key === 'Escape' && e === 'keydown') this.toggle(false); x.stopPropagation(); });
    D.addEventListener('keydown', e => { if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyV') { e.preventDefault(); this.toggle(); } }, true);
    let t = 0;
    Store.subs.push((_, del) => {
      if (del && !(this.shown && this.tab === 'log')) { this.fresh += del; this.count(); }
      if (this.shown && this.tab === 'log') { clearTimeout(t); t = setTimeout(() => this.load(), 250); }
    });
    this.skin();
  },
  skin() { this.host.classList.toggle('calm', !Cfg.v.motion); },
  count() { const c = this.btn.lastChild; c.hidden = !this.fresh; c.textContent = this.fresh > 99 ? '99+' : this.fresh; },
  toast(s) {
    if (!this.tst) return;
    this.tst.textContent = s; this.tst.classList.add('on');
    clearTimeout(this.tt); this.tt = setTimeout(() => this.tst.classList.remove('on'), 4000);
  },
  toggle(on = !this.shown) {
    if (on === this.shown) return;
    this.shown = on;
    this.box.hidden = !on;
    this.btn.classList.toggle('on', on);
    if (on) { this.here = !!peerNow(); this.render(); this.box.focus({ preventScroll: true }); }
    else this.btn.focus({ preventScroll: true });
  },
  render() {
    const T = [['log', 'Журнал', 'trash'], ['look', 'Оформление', 'brush'], ['set', 'Настройки', 'gear']];
    this.body = h('div', { class: 'body' });
    this.box.replaceChildren(
      h('header', {}, h('nav', { role: 'tablist' }, T.map(([k, n, i]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(this.tab === k), onclick: () => { this.tab = k; this.render(); } }, icon(i, 16), n))),
        h('button', { type: 'button', class: 'ic', 'aria-label': 'Закрыть', onclick: () => this.toggle(false) }, icon('x'))),
      this.body);
    this[this.tab]();
  },

  // ── журнал
  log() {
    this.fresh = 0; this.count();
    const p = peerNow();
    if (!p) this.here = false;
    let t = 0;
    this.listEl = h('div', { class: 'list' });
    this.body.append(h('div', { class: 'bar' },
      this.seg([['d', 'Удалённые'], ['e', 'Изменённые']], this.kind, v => { this.kind = v; this.load(true); }),
      p ? this.seg([[true, 'Этот чат'], [false, 'Все']], this.here, v => { this.here = v; this.load(true); }) : null,
      h('input', { type: 'search', class: 'inp', placeholder: 'Текст, автор или чат', 'aria-label': 'Поиск по журналу', value: this.q, oninput: e => { this.q = e.target.value; clearTimeout(t); t = setTimeout(() => this.load(true), 200); } })),
      this.listEl);
    this.load(true);
  },
  async load(reset, next) {
    const seq = ++this.seq, el = this.listEl, kind = this.kind, step = 50;
    if (reset) this.want = step;
    if (next) this.want += step;
    const rows = await Store.list(kind, { peer: this.here ? peerNow() : 0, q: this.q, limit: this.want });
    if (seq !== this.seq || !el.isConnected) return;
    const top = this.body.scrollTop, out = [];
    let day = '';
    for (const m of rows) {
      const d = dayName(m[kind]);
      if (d !== day) out.push(h('h3', {}, day = d));
      out.push(this.row(m, kind));
    }
    if (!rows.length) out.push(h('p', { class: 'empty' }, this.q ? 'Ничего не нашлось' : kind === 'd' ? 'Удалённых пока нет' : 'Изменённых пока нет'));
    else if (rows.length >= this.want) out.push(h('button', { type: 'button', class: 'btn wide', onclick: () => this.load(false, true) }, 'Показать ещё'));
    el.replaceChildren(...out);
    this.body.scrollTop = reset ? 0 : top;
  },
  row(m, kind) {
    const ph = Store.photo(m.a), nm = Store.name(m.a);
    const letter = () => h('span', { class: 'ava' }, nm.slice(0, 1).toUpperCase());
    return h('article', { class: 'row' },
      ph ? h('img', { class: 'ava', src: ph, alt: '', loading: 'lazy', onerror() { this.replaceWith(letter()); } }) : letter(),
      h('div', { class: 'in' },
        h('div', { class: 'vks-top' }, h('b', {}, nm), h('time', {}, when(m.t)), kind === 'd' ? View.deleted(m) : h('span', { class: 'vks-sub' }, 'изменено ' + when(m.e))),
        !this.here && m.p > 2e9 ? h('div', { class: 'vks-sub' }, Store.name(m.p)) : null,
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
    if (el) { el.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); return; }
    location.href = (location.host === 'web.vk.me' ? '' : '/im') + `/convo/${m.p}${c ? '?cmid=' + c : ''}`;
  },

  // ── оформление
  look() {
    const c = Cfg.v, peer = peerNow(), own = peer && c.chatBg[peer] || null;
    if (!peer) this.one = false;
    const redo = () => { const s = this.body.scrollTop; this.body.replaceChildren(); this.look(); this.body.scrollTop = s; };
    const save = p => { Cfg.set(p); redo(); };
    const cur = this.one ? own || { k: '' } : c.bg;
    const setBg = b => {
      const old = cur.f;
      if (this.one) { const m = { ...c.chatBg }; b.k ? (m[peer] = b) : delete m[peer]; save({ chatBg: m }); } else save({ bg: b });
      if (old && old !== b.f) Files.del(old).catch(() => {});
    };
    const thumb = (on, label, body, click) => h('button', { type: 'button', class: 'th', 'aria-pressed': String(!!on), onclick: click }, body, h('span', {}, label));
    const file = h('input', { type: 'file', accept: 'image/*,video/mp4,video/webm', hidden: true, onchange: async () => {
      const f = file.files[0];
      if (!f) return;
      const id = 'bg' + Date.now();
      try { await Files.put(id, await this.shrink(f)); setBg({ k: 'file', f: id, n: f.name }); } catch { this.toast('Не получилось сохранить файл'); }
    } });
    const url = h('input', { type: 'url', class: 'inp', placeholder: 'Ссылка на картинку или видео', 'aria-label': 'Ссылка на фон', value: cur.k === 'url' ? cur.u : '' });
    this.body.append(
      this.sec('Тема', h('div', { class: 'grid' }, THEMES.map(t => thumb(c.theme === t.id, t.n, h('i', { class: 'sw', css: t.c ? { background: `linear-gradient(135deg, ${t.c[0]} 0 34%, ${t.c[1]} 34% 58%, ${t.c[2]} 58% 76%, ${t.c[5]} 76%)` } : {} }, t.c ? null : icon('no')), () => save({ theme: t.id }))))),
      this.sec('Акцент', this.color('Кнопки, ссылки, счётчики', 'accent', (THEMES.find(t => t.id === c.theme).c || [])[5] || '#529ef4')),
      this.sec('Фон',
        peer ? this.seg([[false, 'Везде'], [true, 'Только этот чат']], !!this.one, v => { this.one = v; redo(); }) : null,
        h('div', { class: 'grid' },
          thumb(!cur.k, this.one ? 'Как везде' : 'Без фона', h('i', { class: 'sw' }, icon('no')), () => setBg({ k: '' })),
          BGS.map(b => thumb(cur.k === 'set' && cur.id === b.id, b.n, h('i', { class: 'sw', css: { background: `radial-gradient(circle at 15% 10%, ${b.s[0]}, transparent 60%), radial-gradient(circle at 90% 30%, ${b.s[1]}, transparent 60%), radial-gradient(circle at 50% 110%, ${b.s[2]}, transparent 60%), ${b.b}` } }), () => setBg({ k: 'set', id: b.id }))),
          thumb(cur.k === 'file', 'Свой файл', h('i', { class: 'sw' }, icon('up')), () => file.click())), file,
        h('form', { class: 'line', onsubmit: e => { e.preventDefault(); const u = url.value.trim(); if (safeUrl(u)) setBg({ k: 'url', u }); else this.toast('Нужна ссылка, начинается с https://'); } }, url, h('button', { class: 'btn' }, 'Поставить')),
        c.bg.k || own ? [
          this.one ? null : this.pick('Где показывать', 'bgWhere', [['page', 'Весь ВК'], ['chat', 'Переписка']]),
          this.range('Затемнение', 'dim', 0, 90, '%'), this.range('Размытие', 'blur', 0, 40, ' px'), this.range('Плотность блоков', 'solid', 0, 100, '%'), this.flag('Движение фона', 'motion')] : null),
      this.sec('Сообщения',
        this.range('Размер текста', 'size', 11, 22, ' px', 13), this.range('Скругление', 'radius', 0, 24, ' px', 14),
        this.color('Чужие пузыри', 'bubIn', '#26282c'), this.color('Мои пузыри', 'bubOut', '#2b5278'),
        this.pick('Аватарки', 'ava', [['', 'Круг'], ['soft', 'Мягкие'], ['square', 'Квадрат']])),
      this.sec('Страница',
        this.pick('Ширина мессенджера', 'width', [[0, 'Как в ВК'], [70, '70%'], [85, '85%'], [100, 'Вся']]),
        h('label', { class: 'opt' }, h('span', {}, 'Шрифт'), h('select', { class: 'inp', onchange: e => Cfg.set({ font: e.target.value }) }, FONTS.map(f => h('option', { value: f, selected: c.font === f }, f || 'Как в ВК')))),
        this.flag('Гирлянда', 'garland')),
      this.sec('Свой CSS', h('textarea', { class: 'inp code', rows: 4, spellcheck: false, 'aria-label': 'Свой CSS', onchange: e => Cfg.set({ css: e.target.value }) }, c.css)),
      this.sure('Сбросить оформление', () => {
        const d = structuredClone(Cfg.def), { del, mine, edits, keep } = c;
        for (const b of [c.bg, ...Object.values(c.chatBg)]) if (b.f) Files.del(b.f).catch(() => {});
        save({ ...d, del, mine, edits, keep });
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
    const c = Cfg.v;
    this.body.append(
      this.sec('Удалённые', this.flag('Показывать в переписке', 'del'), this.flag('Показывать мои удалённые', 'mine')),
      this.sec('Изменённые', this.pick('В переписке', 'edits', [['chip', 'Кнопка'], ['open', 'Сразу'], ['off', 'Скрыть']])),
      this.sec('Хранение', this.pick('Обычные сообщения', 'keep', [[7, '7 дней'], [30, '30'], [90, '90'], [0, 'Всегда']]),
        this.sure('Очистить всю историю', async () => { await Store.wipe(); this.toast('История очищена'); })),
      h('p', { class: 'empty' }, 'Версия __VERSION__'));
  },

  // ── детали
  sec: (n, ...k) => h('section', { class: 'sec' }, h('h3', {}, n), k),
  seg(opts, cur, cb) {
    const el = h('div', { class: 'seg' }, opts.map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(v === cur), onclick: e => { for (const b of el.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); cb(v); } }, n)));
    return el;
  },
  pick(n, k, opts) { return h('div', { class: 'opt' }, h('span', {}, n), this.seg(opts, Cfg.v[k], v => Cfg.set({ [k]: v }))); },
  flag(n, k) { return h('label', { class: 'opt' }, h('span', {}, n), h('input', { type: 'checkbox', role: 'switch', class: 'sws', checked: Cfg.v[k], onchange: e => Cfg.set({ [k]: e.target.checked }) })); },
  // std — показать, пока своё значение не задано
  range(n, k, a, b, u, std) {
    const raw = Cfg.v[k], none = std != null && raw === Cfg.def[k], say = h('output', {}, none ? 'как в ВК' : raw + u);
    const inp = h('input', { type: 'range', min: String(a), max: String(b), 'aria-label': n, oninput: () => { say.textContent = inp.value + u; Cfg.set({ [k]: Number(inp.value) }); } });
    inp.value = none ? std : raw;
    return h('div', { class: 'opt col' }, h('div', { class: 'line' }, h('span', {}, n), say,
      std != null ? h('button', { type: 'button', class: 'ic sm', title: 'Как в ВК', 'aria-label': n + ': как в ВК', onclick: () => { Cfg.set({ [k]: Cfg.def[k] }); inp.value = std; say.textContent = 'как в ВК'; } }, icon('x', 13)) : null), inp);
  },
  color(n, k, std) {
    const inp = h('input', { type: 'color', 'aria-label': n, oninput: () => Cfg.set({ [k]: inp.value }) });
    inp.value = Cfg.v[k] || std;
    return h('div', { class: 'opt' }, h('span', {}, n), h('span', { class: 'line' }, inp, h('button', { type: 'button', class: 'ic sm', title: 'Как в теме', 'aria-label': n + ': как в теме', onclick: () => { Cfg.set({ [k]: '' }); inp.value = std; } }, icon('x', 13))));
  },
  sure(n, cb) {
    let on = 0;
    const b = h('button', { type: 'button', class: 'btn wide', onclick: () => {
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
button { border: 0; background: none; padding: 0; cursor: pointer; }
:focus-visible { outline: 2px solid var(--ac); outline-offset: 1px; } .box:focus { outline: none; }
.fab { position: fixed; left: 16px; bottom: 16px; z-index: 2147483000; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; color: var(--tx2); background: var(--bg); box-shadow: 0 0 0 1px var(--ln), 0 4px 14px rgba(0,0,0,.3); }
.fab:hover, .fab.on { color: var(--tx); }
.cnt { position: absolute; right: -4px; top: -4px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; background: #e0555d; color: #fff; font: 600 11px/18px system-ui, sans-serif; text-align: center; }
.box { position: fixed; left: 16px; bottom: 68px; z-index: 2147483000; width: min(430px, calc(100vw - 32px)); height: min(720px, calc(100vh - 84px)); display: flex; flex-direction: column; overflow: hidden; border-radius: 16px; background: var(--bg); box-shadow: 0 0 0 1px var(--ln), 0 18px 50px rgba(0,0,0,.45); animation: in .18s ease-out; }
@keyframes in { from { opacity: 0; transform: translateY(10px); } } .calm .box { animation: none; }
@media (prefers-reduced-motion: reduce) { .box { animation: none; } }
header { display: flex; align-items: center; padding: 8px; border-bottom: 1px solid var(--ln); }
nav { display: flex; gap: 2px; flex: 1; }
nav button { display: flex; align-items: center; gap: 6px; height: 34px; padding: 0 11px; border-radius: 9px; color: var(--tx2); font-weight: 500; }
nav button:hover { background: var(--fl); } nav button[aria-selected="true"] { color: var(--tx); background: var(--fl); }
.ic { flex: none; width: 34px; height: 34px; border-radius: 9px; display: grid; place-items: center; color: var(--tx2); } .ic:hover { background: var(--fl); color: var(--tx); } .ic.sm { width: 26px; height: 26px; }
.body { flex: 1; min-height: 0; overflow: auto; padding: 0 14px 16px; scrollbar-width: thin; scrollbar-color: var(--ln) transparent; overscroll-behavior: contain; }
.bar { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; gap: 8px; padding: 12px 0 10px; background: var(--bg); } .bar .inp { flex: 1 0 100%; }
.seg { display: inline-flex; padding: 2px; border-radius: 9px; background: var(--fl); }
.seg button { height: 28px; padding: 0 10px; border-radius: 7px; color: var(--tx2); white-space: nowrap; } .seg button:hover { color: var(--tx); } .seg button[aria-pressed="true"] { color: var(--tx); background: color-mix(in srgb, var(--tx) 14%, var(--bg)); }
.inp { width: 100%; height: 34px; padding: 0 11px; border: 1px solid var(--ln); border-radius: 9px; background: var(--fl); outline: none; } .inp:focus { border-color: var(--ac); } .inp::placeholder { color: var(--tx2); }
select.inp { width: auto; } option { color: #111; background: #fff; } textarea.inp { height: auto; padding: 9px 11px; resize: vertical; } .code { font: 12px/17px Consolas, monospace; }
h3 { margin: 16px 0 8px; font-size: 13px; font-weight: 600; } .list h3:first-child { margin-top: 2px; }
.row { display: flex; gap: 10px; padding: 9px 0; border-top: 1px solid var(--ln); } h3 + .row { border-top: 0; }
.in { flex: 1; min-width: 0; overflow-wrap: anywhere; } .in b { font-weight: 500; }
.ava { flex: none; width: 32px; height: 32px; border-radius: 50%; object-fit: cover; display: grid; place-items: center; background: var(--fl); color: var(--tx2); font-weight: 600; }
details { margin-top: 6px; } summary { cursor: pointer; color: var(--tx2); }
.empty { margin: 34px 0; text-align: center; color: var(--tx2); }
.sec { padding-bottom: 6px; } .sec > .seg { margin-bottom: 10px; }
.grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 10px; }
.th { display: flex; flex-direction: column; gap: 4px; align-items: center; font-size: 12px; color: var(--tx2); min-width: 0; } .th span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sw { display: grid; place-items: center; width: 100%; height: 50px; border-radius: 10px; background: var(--fl); box-shadow: inset 0 0 0 1px var(--ln); } .th:hover, .th[aria-pressed="true"] { color: var(--tx); } .th[aria-pressed="true"] .sw { box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--ac); }
.opt { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 40px; } .opt.col { flex-direction: column; align-items: stretch; gap: 2px; padding: 6px 0; } label.opt { cursor: pointer; }
.line { display: flex; align-items: center; gap: 8px; } form.line { margin-bottom: 6px; } .opt.col .line { min-height: 26px; } output { margin-left: auto; color: var(--tx2); font-variant-numeric: tabular-nums; }
input[type="range"] { width: 100%; accent-color: var(--ac); margin: 0; } input[type="color"] { width: 38px; height: 28px; padding: 0; border: 1px solid var(--ln); border-radius: 8px; background: none; cursor: pointer; }
.sws { appearance: none; position: relative; flex: none; width: 38px; height: 22px; margin: 0; border-radius: 11px; background: color-mix(in srgb, var(--tx) 22%, transparent); cursor: pointer; transition: background .15s; } .sws::after { content: ''; position: absolute; left: 3px; top: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: transform .15s; } .sws:checked { background: var(--ac); } .sws:checked::after { transform: translateX(16px); }
.btn { flex: none; height: 34px; padding: 0 14px; border-radius: 9px; background: var(--fl); font-weight: 500; } .btn:hover { background: var(--ln); } .btn.wide { width: 100%; margin-top: 10px; } .btn.bad { background: #c93c45; color: #fff; }
.toast { position: fixed; left: 50%; bottom: 28px; z-index: 2147483001; transform: translate(-50%, 12px); max-width: min(420px, 90vw); padding: 10px 16px; border-radius: 11px; background: var(--bg); box-shadow: 0 0 0 1px var(--ln), 0 8px 28px rgba(0,0,0,.4); opacity: 0; pointer-events: none; transition: opacity .15s, transform .15s; } .toast.on { opacity: 1; transform: translate(-50%, 0); }
`;
