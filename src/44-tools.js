// ───── шаблоны и звонки ─────
// Шаблоны: кнопка у поля ввода. Текст вставляем как обычную вставку — её обрабатывает сам ВК
const Tpl = {
  sync() {
    for (const pan of D.querySelectorAll('.ConvoComposer__inputPanel')) {
      const has = pan.querySelector(':scope > .vks-tpl'), wrap = pan.querySelector(':scope > .ConvoComposer__inputWrapper');
      if (!Cfg.v.tplOn || !wrap) { if (has) has.remove(); continue; }
      if (has) continue;
      wrap.before(h('button', { type: 'button', class: 'ConvoComposer__button vks-tpl', title: 'Шаблоны', 'aria-label': 'Шаблоны', onclick: e => (Tags.box && Tags.by === e.currentTarget ? Tags.close() : this.show(e.currentTarget)) }, icon('tpl', 22)));
    }
  },
  field: b => b.parentNode.querySelector('.ComposerInput__input[contenteditable="true"]'),
  show(b, draft) {
    const el = this.field(b), all = Cfg.v.tpl;
    const set = (v, d) => { Cfg.set({ tpl: v }); Tags.close(true); this.show(b, d); };
    const now = el ? el.innerText.trim() : '';
    const inp = h('textarea', { class: 'inp', rows: 2, maxlength: '4000', placeholder: 'Новый шаблон', 'aria-label': 'Новый шаблон', onkeydown: e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); add(); } } });
    inp.value = draft ?? (all.includes(now) ? '' : now);
    const add = () => { const s = inp.value.trim(); if (s) set([...all.filter(x => x !== s), s], ''); };
    Tags.show(h('div', { class: 'pop tpl', role: 'dialog', 'aria-label': 'Шаблоны' },
      all.length ? h('div', { class: 'tpls' }, all.map(s => h('div', {}, h('button', { type: 'button', title: s, onclick: () => { Tags.close(); this.insert(el, s); } }, s.replace(/\s+/g, ' ')),
        h('button', { type: 'button', class: 'ic sm', title: 'Удалить', 'aria-label': 'Удалить шаблон', onclick: () => set(all.filter(x => x !== s), inp.value) }, icon('x', 12))))) : null,
      inp, h('div', { class: 'line' }, h('button', { type: 'button', class: 'btn', onclick: add }, 'Добавить'))), 0, 0, b);
    // список поменялся в открытом окне — второй раз оно не выезжает
    if (draft != null) Tags.box.style.animation = 'none';
    const r = b.getBoundingClientRect(), box = Tags.box, q = box.getBoundingClientRect();
    box.style.left = Math.max(8, Math.min(r.left, innerWidth - q.width - 8)) + 'px';
    box.style.top = Math.max(8, r.top - box.offsetHeight - 8) + 'px';
    (draft == null && box.querySelector('.tpls button') || inp).focus({ preventScroll: true });
  },
  insert(el, s) {
    if (!el || !el.isConnected) return;
    el.focus();
    const sel = D.getSelection();
    if (!sel.rangeCount || !el.contains(sel.getRangeAt(0).commonAncestorContainer)) { sel.selectAllChildren(el); sel.collapseToEnd(); }
    const dt = new DataTransfer();
    dt.setData('text/plain', s);
    // Firefox не знает clipboardData в новом событии, ему нужны data и dataType
    if (el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, data: s, dataType: 'text/plain', bubbles: true, cancelable: true }))) D.execCommand('insertText', false, s);
  },
};

// Звонок: ВК звонит через одну функцию, перед ней спрашиваем
const Call = {
  at: null, on: null,
  start() { D.addEventListener('pointerdown', e => { this.at = [e.clientX, e.clientY]; }, true); },
  sync() {
    if (this.on) return;
    const el = D.querySelector('.ConvoList');
    const c = this.on = el && climb(el, p => p.value && p.value.router && p.value.calls && typeof p.value.calls.callPeer === 'function' && p.value.calls, 400);
    if (!c) return;
    const go = c.callPeer;
    c.callPeer = (...a) => (Cfg.v.askCall ? this.ask(num(a[0]), a[2], () => go.apply(c, a)) : go.apply(c, a));
  },
  ask(p, video, go) {
    Tags.show(h('div', { class: 'pop', role: 'alertdialog', 'aria-label': 'Звонок' }, h('b', {}, List.title(p)),
      h('div', { class: 'line' }, h('button', { type: 'button', class: 'btn main', onclick: () => { Tags.close(); go(); } }, video ? 'Позвонить с видео' : 'Позвонить'), h('button', { type: 'button', class: 'btn', onclick: () => Tags.close() }, 'Отмена'))), ...(this.at || [innerWidth / 2 - 132, innerHeight / 3]));
    Tags.box.querySelector('.btn:not(.main)').focus({ preventScroll: true });
  },
};
