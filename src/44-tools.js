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
    Tags.show(h('div', { class: 'pop', role: 'alertdialog', 'aria-label': 'Звонок' }, h('b', { class: 'nm' }, List.title(p)),
      h('div', { class: 'line' }, h('button', { type: 'button', class: 'btn main', onclick: () => { Tags.close(); go(); } }, video ? 'Позвонить с видео' : 'Позвонить'), h('button', { type: 'button', class: 'btn', onclick: () => Tags.close() }, 'Отмена'))), ...(this.at || [innerWidth / 2 - 132, innerHeight / 3]));
    Tags.box.querySelector('.btn:not(.main)').focus({ preventScroll: true });
  },
};

// ───── размытие личного ─────
// Каждую часть включают отдельно. Аватарка остаётся ровным кругом: размывается то, что внутри, а у букв прячется сама буква
const Veil = {
  rec: null,
  parts: {
    vName: '.ConvoTitle__title, .ConvoTitle__author, .ConvoMessageHeader__authorLink, .ConvoMessage__authorName, .ConvoStack__authorLink, .ConvoStack__author, .ConvoListItem__author, .Reply__author, .ConvoPinnedMessage__authorLink, .ForwardedMessageNew__userName, .ForwardedMessage__link, .ServiceMessage__link, .ServiceMessage__highlight, .ConvoProfile__name, .ConvoProfileName__name, .ConvoProfileMembers__memberName, .FCConvoHeader__title, .FCThumb__title, .SearchResult__title, .SearchMessageResult__title, .SearchMessageResult__author, .SearchAllTab__importantUserName, .SearchConvoTab__importantUserName, .MentionSuggestion__name, .PeersList__rowItemTitle, .IncomingCallHeader__title, .vks-nm > span, .vks-who, .vks-wr .vks-who, .vks-top b, .vks-quote b, .lnk.chat, .names div, .pop .nm',
    vText: '.MessageText, .ConvoPinnedMessage__text, .MultiplePinsItem__text, .Reply__content, .SearchMessageResult__text, .vks-text, .vks-quote span',
    vList: '.ConvoListItem__text, .ConvoListItem__message:not(:has(.ConvoListItem__text)), .vks-say',
    vAtt: 'article [class*="__attachments"], article [class*="__mediaAttachments"], article [class$="__sticker"], article [class*="__videoMessage"], .vks-atts',
  },
  near: '.ConvoListItem, .vks-row, .vks-wr, .ConvoHeader__info, .ConvoHistory__messageBlock, .ConvoPinnedMessage, .MultiplePinsItem, .SearchResult, .SearchMessageResult, .ConvoProfileMembers__member, .PeersList__rowItem, .FCThumb, .MentionSuggestion, .row',
  css() {
    const c = Cfg.v, P = this.parts, on = Object.keys(P).filter(k => c[k]), b = Math.max(3, Math.min(20, num(c.vPow) || 6)), out = [];
    if (!c.veil) return '';
    const t = still.matches ? '' : 'transition: filter .2s, color .2s, scale .2s, clip-path .2s;', all = on.map(k => P[k]).join(', ');
    // внутри размытого второй раз не размываем
    const put = (s, r) => out.push(`:is(${s})${all ? `:not(:is(${all}) *)` : ''} { ${r} ${t} }`);
    for (const k of on) put(P[k], k === 'vAtt' ? `filter: blur(${b * 3}px); clip-path: inset(0 round 10px);` : `filter: blur(${b * .8}px);`);
    if (c.vAva) {
      // увеличиваем и берём середину: по краям размытое светлеет до прозрачного
      const z = 1 + b / 12, cut = k => (c.ava ? `inset(${50 - 50 / k}% round ${c.ava === 'soft' ? 28 / k : 0}%)` : `circle(${50 / k}%)`);
      put('.BasicAvatar__img', `filter: blur(${b}px); scale: ${z};`);
      put('img.vks-av, img.ava', `filter: blur(${b}px); border-radius: 0 !important; scale: ${z}; clip-path: ${cut(z)};`);
      put('.UsersStack image, .UsersStack img', `filter: blur(${b * .7}px);`);
      put('.BasicAvatar__noImg, span.vks-av, span.ava', 'color: transparent !important;');
    }
    // заголовок обрезал бы размытие по прямой
    if (c.vName) out.push('.ConvoTitle--singleLine { overflow: visible; }');
    if (c.vHover) {
      const any = [all, c.vAva ? '.BasicAvatar__img, img.vks-av, img.ava, .UsersStack image, .UsersStack img' : ''].filter(Boolean).join(', '), n = ':not(#vks):not(#vks)';
      if (any) out.push(`:is(${any}):hover${n}, :is(${this.near}):hover :is(${any})${n} { filter: none; scale: 1; }`);
      if (c.vAva) out.push(`:is(img.vks-av, img.ava):hover${n}, :is(${this.near}):hover :is(img.vks-av, img.ava)${n} { clip-path: ${c.ava ? `inset(0% round ${c.ava === 'soft' ? 28 : 0}%)` : 'circle(50%)'}; }`);
      if (c.vAva) out.push(`:is(${this.near}):hover :is(.BasicAvatar__noImg, span.vks-av, span.ava)${n} { color: #fff !important; }`);
    }
    return out.join('\n');
  },
  start() { W.addEventListener('keydown', e => this.key(e), true); },
  // Сочетание — по месту клавиши, а не по букве: раскладка не важна
  combo(e) {
    if (/^(Control|Alt|Shift|Meta|OS)/.test(e.code) || !e.code) return '';
    const n = e.code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ').replace(/^Arrow/, '');
    return [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Win', n].filter(Boolean).join(' + ');
  },
  // своё у панели и то, без чего в браузере никак
  taken: k => /^(Alt \+ V|Ctrl \+ [ACFLNRTVWXZ]|Ctrl \+ Shift \+ [CINPRTWZ]|Alt \+ F4|(Ctrl \+ )?F5|F1[12])$/.test(k),
  key(e) {
    if (this.rec) {
      const done = this.rec;
      if (e.code === 'Tab') return done();
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.code === 'Escape') return done();
      const k = this.combo(e);
      if (!k || e.repeat) return;
      if (!e.ctrlKey && !e.altKey && !e.metaKey && !/^(Shift \+ )?F\d+$/.test(k)) return Panel.toast('Нужно с Ctrl, Alt или F-клавишей');
      if (this.taken(k)) return Panel.toast(k + ' уже занято');
      return done(k);
    }
    if (!Cfg.v.vKey || this.combo(e) !== Cfg.v.vKey) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    Cfg.set({ veil: !Cfg.v.veil });
    if (Panel.shown && Panel.tab === 'set') Panel.redo();
  },
};

// ───── клавиши при правке ─────
// Когда курсор не в поле, ВК по Esc закрывает чат, а стрелками и Enter уводит в другой. Во время правки это теряет набранное
const Keys = {
  last: '', at: 0, off: 0,
  start() {
    W.addEventListener('keydown', e => this.key(e), true);
    D.addEventListener('pointerdown', e => this.mark('мышь ' + (String(e.target.className && e.target.className.baseVal === undefined ? e.target.className : '').match(/[A-Za-z]+__[A-Za-z]+/) || [e.target.nodeName])[0]), { passive: true, capture: true });
    W.addEventListener('click', e => this.photo(e), { passive: true, capture: true });
  },
  // что лежит поверх середины окна: просмотр фото, окно ВК или сама переписка
  top() { const e = D.elementFromPoint(innerWidth / 2, innerHeight / 2); return e ? `${e.nodeName} ${e.id} ${String(e.getAttribute('class') || '').slice(0, 60)}`.trim() : ''; },
  // открылось ли фото после щелчка — для отчёта
  photo(e) {
    const a = e.target.closest && e.target.closest('.AttachPhotos__link, .ConvoAttachesPhotos__link, [data-testid="vkme_photo_attachment"]');
    if (!a) return;
    const was = this.top(), url = location.href;
    setTimeout(() => Log.add('щелчок по фото', { отменён: e.defaultPrevented, адрес: location.href === url ? 'тот же' : 'сменился', было: was, стало: this.top() }), 2500);
  },
  // поле закрыто окном или просмотром фото — клавиши не наши
  covered(f) { const r = f.getBoundingClientRect(), e = r.width && D.elementFromPoint(r.left + Math.min(r.width / 2, 40), r.top + Math.min(r.height / 2, 10)); return !e || !f.parentElement.contains(e); },
  mark(s) { this.last = s + (D.querySelector('.ConvoComposer__editing') ? ', правка' : ''); this.at = Date.now(); },
  // для отчёта: что нажали перед сменой чата
  why() { return this.last ? `${this.last}, ${((Date.now() - this.at) / 1000).toFixed(1)} с назад` : ''; },
  key(e) {
    const k = e.key;
    if (!['Escape', 'ArrowUp', 'ArrowDown', 'Enter'].includes(k)) { if (this.last !== 'набор') this.mark('набор'); this.at = Date.now(); return; }
    if (!e.isTrusted) return;
    const ed = D.querySelector('.ConvoComposer__editing'), f = D.querySelector('.ConvoComposer .ComposerInput__input[contenteditable="true"], .ConvoMain .ComposerInput__input[contenteditable="true"]'), out = e.target === D.body || e.target === D.documentElement;
    this.mark(k + (out ? ' мимо поля' : ''));
    if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.isComposing || !f || Tags.box || List.sel || this.covered(f) || D.querySelector('.ConvoMain [role="menu"], .MEConfig [role="menu"]')) return;
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (k === 'Escape') {
      const mine = f.contains(e.target);
      if (!out && !mine) return;
      if (ed) {
        this.off = Date.now();
        if (out) { stop(); const x = ed.querySelector('[data-testid="vkme_composer_editing_remove"]') || ed.querySelector('button'); f.focus({ preventScroll: true }); x && x.click(); }
      // правку только что отменили: второй Esc подряд закрыл бы чат
      } else if (e.repeat || Date.now() - this.off < 1200) stop();
      return;
    }
    if (!out) return;
    stop();
    f.focus({ preventScroll: true });
    if (k === 'ArrowUp' && !ed && !e.repeat) f.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k, bubbles: true, cancelable: true }));
  },
};
