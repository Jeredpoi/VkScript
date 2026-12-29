// Проверки. node tests/bench.js <папка для снимков>, что нужно для запуска — в tests/stand.js
const { [process.env.BROWSER || 'chromium']: browser } = require('playwright'), { open, png, P, ME } = require('./stand');
const OUT = process.argv[2] || '.';
let bad = 0;
const ok = (n, v, x) => { console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : x === undefined ? '' : JSON.stringify(x)); if (!v) bad++; };
(async () => {
  const b = await browser.launch();
  await Promise.all([true, false].filter(f => !process.env.VIEW || (process.env.VIEW === 'flat') === f).map(async flat => {
    const tag = flat ? 'flat' : 'bubble', { ctx, p, push, sent, store, errs, go } = await open(b, { flat });
    const drop = c => { store.splice(store.findIndex(m => m.conversation_message_id === c), 1); };
    const txt = s => p.$$eval(s, a => a.map(x => x.innerText));
    ok(tag + ': чисто, пока ничего не удалено', !(await p.$('.vks-x')));

    for (const c of [5, 6]) { drop(c); push([10002, c, F_ALL, P]); }
    await p.waitForSelector('.vks-ghost'); await p.waitForTimeout(400);
    let g = await txt('.vks-ghost');
    ok(tag + ': два удалённых с текстом', g.length === 2 && g[0].includes('<b>сообщение</b> & ссылку') && g[0].includes('Ольга Образцова') && /удалено \d\d:\d\d/.test(g[0]), g);
    ok(tag + ': стоят после сообщения 4', await p.evaluate(() => [...document.querySelectorAll('article')].find(a => a.querySelector('.vks-ghost')).innerText.includes('Я подготовлю таблицу')));
    ok(tag + ': чужое удалённое слева', await p.evaluate(() => { const g = document.querySelector('.vks-ghost'), x = g.parentNode; return g.getBoundingClientRect().left - x.getBoundingClientRect().left < 60; }));
    ok(tag + ': фото на месте', (await p.$$('.vks-ghost img.vks-img')).length === 1);

    const upd = Math.floor(Date.now() / 1000);
    const m7 = store.find(m => m.conversation_message_id === 7); m7.text = 'Отчёт сдаём до 14:00 завтрашнего дня'; m7.update_time = upd;
    push([10005, 7, 0, P, m7.date, m7.text, { from: '201' }, {}, 0, 9007, upd]);
    await p.waitForSelector('.vks-edit .vks-chip');
    await p.click('.vks-edit .vks-chip'); await p.waitForSelector('.vks-ver ins');
    ok(tag + ': правка показывает было/стало', (await txt('.vks-ver del')).join() === '12:00' && (await txt('.vks-ver ins')).join() === '14:00', [await txt('.vks-ver del'), await txt('.vks-ver ins')]);
    ok(tag + ': щелчок не дошёл до ВК', !(await p.evaluate(() => window.clicks)));

    const at = Math.floor(Date.now() / 1000);
    push([10004, 11, 0, 9011, P, at, 'Строка&lt;1&gt;<br>строка 2 &amp; всё', { from: '202' }, {}, 0, 9011, 0]);
    await p.waitForFunction(() => document.querySelectorAll('article').length === 9);
    push([10002, 11, F_ALL, P]);
    await p.waitForFunction(() => document.querySelectorAll('.vks-ghost').length === 3);
    g = await txt('.vks-ghost');
    ok(tag + ': новое и сразу удалённое, без загрузки истории', g[2].includes('Строка<1>\nстрока 2 & всё'), g[2]);
    // своё удалённое скрыто, пока не включено
    drop(8); push([10002, 8, F_ALL, P]); await p.waitForTimeout(500);
    ok(tag + ': моё удалённое скрыто', (await p.$$('.vks-ghost')).length === 3);
    await p.screenshot({ path: `${OUT}/${tag}-1.png` });

    // закрыли вкладку, без нас удалили 9
    drop(9);
    await go();
    g = await txt('.vks-ghost');
    ok(tag + ': после перезагрузки всё на месте, 9 — «без вас»', g.length === 4 && g.some(x => x.includes('до вечера') && x.includes('удалено без вас')), g);
    ok(tag + ': правка пережила перезагрузку', (await p.$$('.vks-chip')).length === 1);

    // первое сообщение истории
    drop(1); push([10002, 1, F_ALL, P]);
    await p.waitForFunction(() => document.querySelectorAll('.vks-pre .vks-ghost').length === 1);
    ok(tag + ': удалённое в самом начале', true);
    push([10003, 1, F_DEL, P]); await p.waitForFunction(() => !document.querySelector('.vks-pre'));
    ok(tag + ': восстановленное пропало из удалённых', true);

    // панель
    await p.keyboard.press('Alt+KeyV'); await p.waitForSelector('.row');
    ok(tag + ': журнал удалённых', (await p.$$('.row')).length === 4, (await p.$$('.row')).length);
    await p.screenshot({ path: `${OUT}/${tag}-2.png` });
    await p.fill('.bar .inp', 'опоздаю'); await p.waitForTimeout(500);
    ok(tag + ': поиск мимо', (await txt('.empty')).join().includes('Ничего'));
    await p.fill('.bar .inp', 'ОБРАЗЦОВА'); await p.waitForTimeout(500);
    ok(tag + ': поиск по автору', (await p.$$('.row')).length === 4);
    await p.fill('.bar .inp', ''); await p.click('text=Изменённые'); await p.waitForTimeout(500);
    ok(tag + ': журнал изменённых', (await p.$$('.row')).length === 1);
    await p.click('nav >> text="Вид"'); await p.click('button:text-is("Синяя")'); await p.click('nav >> text=Фон'); await p.click('.seg >> text=Город'); await p.click('button[aria-label="Ночной Токио"]'); await p.waitForFunction(() => { const v = document.querySelector('.vks-bg video'); return v && v.readyState > 1; });
    await p.waitForTimeout(500);
    ok(tag + ': тема применилась', await p.evaluate(() => getComputedStyle(document.body).getPropertyValue('--vkui--color_text_primary').trim() === '#e2e6ec'));
    await p.screenshot({ path: `${OUT}/${tag}-3.png` });
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('button:text-is("Свой файл")')]);
    await fc.setFiles({ name: 'a.png', mimeType: 'image/png', buffer: png });
    await p.waitForSelector('.vks-pict');
    await go();
    ok(tag + ': свой фон пережил перезагрузку', !!(await p.waitForSelector('.vks-pict', { timeout: 3000 }).catch(() => null)));
    await p.keyboard.press('Alt+KeyV'); await p.click('nav >> text=Фон'); await p.click('text=Этот чат'); await p.click('text=Машины'); await p.click('button[aria-label="BMW M5"]'); await p.waitForTimeout(900);
    const box = await p.evaluate(() => { const r = x => { const b = document.querySelector(x).getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round).join(); }; return [r('.vks-bg'), r('.ConvoMain')]; });
    ok(tag + ': фон чата лежит ровно под перепиской', box[0] === box[1], box);
    await p.screenshot({ path: `${OUT}/${tag}-4.png` });
    await p.click('nav >> text="Вид"'); await p.click('text=85%'); await p.waitForTimeout(600);
    ok(tag + ': ширина меняется', await p.evaluate(() => document.querySelector('#page_body').offsetWidth) > 950, await p.evaluate(() => document.querySelector('#page_body').offsetWidth));
    ok(tag + ': меню и переписка в один ряд', await p.evaluate(() => document.querySelector('#page_body').getBoundingClientRect().top < 100));
    await p.click('nav >> text=Настройки'); await p.click('text=И мои удалённые'); await p.waitForTimeout(300);
    ok(tag + ': мои удалённые включаются', (await txt('.vks-ghost')).some(x => x.includes('Принято')));
    await p.screenshot({ path: `${OUT}/${tag}-5.png` });
    // нечиталка и неписалка
    const hit = async (m, x) => { const n = sent.length, r = await p.evaluate(([m, x]) => vkApi(m, x), [m, x]); return [sent.slice(n), r.response]; };
    const code = 'var res1=API.messages.markAsRead({"peer_id":201,"up_to_cmid":9,"mark_conversation_as_read":0});var res0=fork(API.users.get({}));return [wait(res0),res1];';
    ok(tag + ': без нечиталки всё уходит', (await hit('messages.markAsRead', { peer_id: 201 }))[0].length === 1 && (await hit('messages.setActivity', { type: 'typing' }))[0].length === 1 && (await hit('execute', { code }))[0][0][1].code === code);
    await p.click('text=Нечиталка во всех чатах'); await p.click('text=Неписалка во всех чатах');
    let z = await hit('messages.markAsRead', { peer_id: 201, mark_conversation_as_read: 0 });
    ok(tag + ': «прочитано» не уходит', !z[0].length && z[1] === 1, z);
    z = await hit('messages.setActivity', { type: 'typing' }); ok(tag + ': «печатает» не уходит', !z[0].length && z[1] === 1, z);
    z = await hit('messages.markAsRead', { peer_id: 201, mark_conversation_as_read: 1 }); ok(tag + ': «Прочитать» из меню уходит', z[0].length === 1, z);
    z = await hit('execute', { code, v: '5.2' }); ok(tag + ': из связки вырезано только «прочитано»', !/markAsRead/.test(z[0][0][1].code) && /API\.users\.get/.test(z[0][0][1].code) && /getServerTime/.test(z[0][0][1].code) && z[0][0][1].v === '5.2', z);
    z = await hit('batch.call', { requests: JSON.stringify([{ id: '0', method: 'messages.markAsRead', params: {} }, { id: '1', method: 'users.get', params: {} }]) }); ok(tag + ': и из пакета', JSON.parse(z[0][0][1].requests).map(r => r.method).join() === 'utils.getServerTime,users.get', z);
    z = await hit('messages.send', { message: 'x' }); ok(tag + ': отправка сообщений не задета', z[0].length === 1);
    // невидимка одного чата
    await p.click('text=Нечиталка во всех чатах'); await p.click('text=Неписалка во всех чатах');
    await p.click('.ConvoListItem[data-peer-id="201"]', { button: 'right' }); await p.click('.vks-mi:has-text("Неписалка")'); await p.click('.vks-mi:has-text("Нечиталка")'); await p.waitForTimeout(250);
    ok(tag + ': переключаются на месте', (await p.$$('.vks-mi[aria-checked="true"]')).length === 2); await p.screenshot({ path: `${OUT}/${tag}-16.png` }); await p.mouse.click(900, 20); await p.waitForTimeout(200);
    const two = async () => [(await hit('messages.markAsRead', { peer_id: 201, mark_conversation_as_read: 0 }))[0].length, (await hit('messages.setActivity', { peer_id: 201, type: 'typing' }))[0].length, (await hit('messages.markAsRead', { peer_id: 203, mark_conversation_as_read: 0 }))[0].length, (await hit('messages.setActivity', { peer_id: 203, type: 'typing' }))[0].length];
    let q = await two(); ok(tag + ': невидимка только в одном чате', q.join() === '0,0,1,1', q);
    z = await hit('execute', { code }); ok(tag + ': и в связке', !/markAsRead/.test(z[0][0][1].code), z);
    ok(tag + ': в списке без значков', !(await p.$('[data-vks-ghost]')));
    await p.click('.ConvoHeader__info', { button: 'right' }); await p.click('.menu >> text=Неписалка'); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    z = await hit('messages.setActivity', { peer_id: P, type: 'typing' }); ok(tag + ': невидимка из шапки чата', !z[0].length, z);
    await p.click('.ConvoHeader__info', { button: 'right' }); await p.click('.menu >> text=Неписалка'); ok(tag + ': выключается там же', (await p.getAttribute('.menu button:has-text("Неписалка")', 'aria-checked')) === 'false'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    // общий тумблер не стирает то, что выбрано для отдельных чатов
    q = await p.evaluate(() => JSON.parse(localStorage['vks.cfg']).readOf); await p.click('text=Нечиталка во всех чатах'); await p.click('text=Нечиталка во всех чатах'); await p.waitForTimeout(250);
    z = await p.evaluate(() => JSON.parse(localStorage['vks.cfg']).readOf); ok(tag + ': общий тумблер не трогает чаты', Object.keys(q).length > 0 && JSON.stringify(q) === JSON.stringify(z), [q, z]);
    // пометка «прочтение скрыто» и отметка после ответа
    await p.click('.ConvoHeader__info', { button: 'right' }); await p.click('.menu >> text=Нечиталка'); await p.keyboard.press('Escape'); const held = () => p.evaluate(() => { const e = document.querySelector('.ConvoHeader__title'); return [e.hasAttribute('data-vks-held'), getComputedStyle(e, '::before').content]; });
    q = [(await held())[0]]; z = await hit('messages.markAsRead', { peer_id: P, up_to_cmid: 10, mark_conversation_as_read: 0 }); await p.waitForTimeout(150); q.push(...await held()); await p.screenshot({ path: `${OUT}/${tag}-17.png` });
    ok(tag + ': видно, что прочтение скрыто', !z[0].length && !q[0] && q[1] && q[2].includes('скрыто'), q);
    await hit('messages.send', { peer_id: 201, message: 'x' }); await p.waitForTimeout(200); q = [await p.evaluate(() => (window.acts || []).length)]; await hit('messages.send', { peer_id: P, message: 'x', postponed: '{}' }); await p.waitForTimeout(200); q.push(await p.evaluate(() => (window.acts || []).length));
    await hit('messages.send', { peer_id: P, message: 'x' }); await p.waitForTimeout(300); q.push(await p.evaluate(() => (window.acts || []).join())); push([10006, P, 10, 0]); await p.waitForTimeout(400); q.push((await held())[0]);
    ok(tag + ': ответил — отмечено прочитанным', q[0] === 1 && q[1] === 1 && q[2] === 'mark_read,201,mark_read,' + P && !q[3], q); await p.evaluate(() => { delete window.acts; });
    await p.click('.ConvoHeader__info', { button: 'right' }); await p.click('.menu >> text=Нечиталка'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    // виджеты: порядок, отсчёт, заметка, переход в журнал, переживают обновление
    await p.click('nav >> text=Виджеты'); for (const n of ['Часы', 'Календарь', 'Отсчёт', 'Ждут ответа', 'Недавние чаты', 'Дела', 'Таймер', 'Журнал за сегодня', 'Заметка']) await p.click(`.opt:has-text("${n}") .sws`);
    await p.click('.opt:has-text("Календарь") [title="Выше"]'); await p.waitForTimeout(500); await p.fill('.vks-w textarea', 'купить ёлку'); await p.waitForTimeout(800);
    q = await p.evaluate(() => { const w = [...document.querySelectorAll('.vks-w')]; return [w.length, w[0].className.includes('cal'), w[1].querySelector('b').textContent, w[2].textContent, document.querySelectorAll('.vks-wr .vks-who').length, JSON.parse(localStorage['vks.cfg']).wNote, document.querySelector('.vks-wid').getBoundingClientRect().bottom <= innerHeight - 47]; });
    ok(tag + ': виджеты на месте', q[0] === 9 && q[1] && /^\d\d:\d\d$/.test(q[2]) && /Нов/.test(q[3]) && q[4] > 0 && q[5] === 'купить ёлку' && q[6], q); await p.screenshot({ path: `${OUT}/${tag}-19.png` });
    // сообщения занимают всю ширину чата; выключатель возвращает столбик ВК
    const wd = () => p.evaluate(() => { const a = document.querySelector('.ConvoMain__history').getBoundingClientRect(), b = document.querySelector('article').getBoundingClientRect(); return [Math.round(b.left - a.left), Math.round(a.right - b.right)]; });
    q = await wd(); ok(tag + ': сообщения на всю ширину', q[0] <= 24 && q[1] <= 34, q);
    // дела, таймер, сворачивание, недавние
    await p.keyboard.press('Alt+KeyV'); await p.waitForTimeout(400);
    for (const t of ['купить гирлянду', 'позвонить']) { await p.fill('[aria-label="Новое дело"]', t); await p.press('[aria-label="Новое дело"]', 'Enter'); }
    await p.click('.vks-do >> text=купить гирлянду'); await p.click('[aria-label="25 минут"]'); await p.waitForTimeout(300);
    q = await p.evaluate(() => [[...document.querySelectorAll('.vks-do [role="checkbox"]')].map(e => e.getAttribute('aria-checked')).join(), [...document.querySelectorAll('.vks-cnt b')].pop().textContent]); ok(tag + ': дела и таймер', q[0] === 'true,false' && /^2[45]:\d\d$/.test(q[1]), q);
    await p.$eval('.vks-wid', e => e.scrollTo(0, 0)); await p.screenshot({ path: `${OUT}/${tag}-24.png` }); await p.$eval('.vks-wid', e => e.scrollTo(0, 9999)); await p.waitForTimeout(100); await p.screenshot({ path: `${OUT}/${tag}-25.png` });
    await p.evaluate(() => { const c = JSON.parse(localStorage['vks.cfg']); c.wEnd = Date.now() + 700; localStorage['vks.cfg'] = JSON.stringify(c); dispatchEvent(new StorageEvent('storage', { key: 'vks.cfg' })); }); await p.waitForTimeout(1700); q = await p.evaluate(() => [[...document.querySelectorAll('.vks-cnt b')].pop().textContent, localStorage['vks.rang'] || '']); ok(tag + ': таймер звенит', q[0] === 'Время вышло' && q[1], q);
    await p.click('.vks-tb >> text=Убрать'); await p.click('.vks-do >> text=купить гирлянду'); await p.click('[aria-label="Удалить: купить гирлянду"]'); await p.click('.vks-wh >> text=Дела'); await p.waitForTimeout(300); q = [await p.isVisible('[aria-label="Новое дело"]'), await p.$$eval('.vks-do', a => a.length)]; ok(tag + ': виджет свернулся', !q[0] && q[1] === 1, q); await p.click('.vks-wh >> text=Дела');
    q = await p.evaluate(async () => { const was = location.href, nap = () => new Promise(r => setTimeout(r, 1300)); history.replaceState(null, '', '/im/convo/203'); await nap(); const a = [...document.querySelectorAll('.vks-w .vks-wh')].find(e => e.textContent === 'Недавние').parentNode; const t = a.style.display + a.textContent; history.replaceState(null, '', was); await nap(); return [t, a.textContent]; }); ok(tag + ': недавние чаты', /Учебная беседа/.test(q[0]) && /Борис/.test(q[1]) && !/Учебная/.test(q[1]), q);
    await p.keyboard.press('Alt+KeyV'); await p.waitForTimeout(300);
    await p.fill('[aria-label="Название отсчёта"]', 'Отпуск'); await p.fill('[aria-label="Дата отсчёта"]', '2099-01-01'); await p.press('[aria-label="Дата отсчёта"]', 'Tab'); await p.waitForTimeout(200); q = await p.textContent('.vks-cnt'); ok(tag + ': своя дата отсчёта', /^Отпуск\d+ (день|дня|дней)$/.test(q), q);
    await p.$eval('.vks-wr >> text=Удалили', e => e.closest('button').click()); await p.waitForTimeout(400); q = await p.evaluate(() => { const r = document.querySelector('#vks-panel').shadowRoot; return [r.querySelector('nav [aria-selected="true"]').textContent, r.querySelectorAll('.list .row').length]; }); ok(tag + ': виджет открывает журнал', q[0] === 'Журнал' && q[1] > 0, q);
    await p.click('nav >> text=Виджеты'); for (const n of ['Часы', 'Календарь', 'Отсчёт', 'Ждут ответа', 'Недавние чаты', 'Дела', 'Таймер', 'Журнал за сегодня', 'Заметка']) await p.click(`.opt:has-text("${n}") .sws`); ok(tag + ': виджеты убраны', !(await p.$('.vks-wid'))); await p.click('nav >> text=Настройки');
    // размытие: по частям, сила, своё сочетание
    const bl = (s, r) => p.evaluate(([s, r]) => { const e = (r ? document.querySelector('#vks-panel').shadowRoot : document).querySelector(s), c = getComputedStyle(e); return c.filter === 'none' ? 0 : parseFloat(c.filter.slice(5)); }, [s, r]); await p.mouse.move(1000, 4);
    await p.click('.opt:has-text("Размыть личное") .set'); await p.click('.opt:has-text("Текст сообщений")'); await p.click('.sub .opt:has-text("Имена")');
    await p.click('.opt:has-text("Клавиши") .lnk'); await p.keyboard.press('KeyB'); await p.keyboard.press('Alt+KeyV'); q = [await p.isVisible('.box'), await p.evaluate(() => JSON.parse(localStorage['vks.cfg']).vKey || '')];
    await p.keyboard.press('Control+Alt+KeyB'); q.push(await p.textContent('.opt:has-text("Клавиши") .lnk'), await bl('.MessageText')); await p.mouse.move(5, 5); await p.keyboard.press('Control+Alt+KeyB'); await p.waitForTimeout(400); q.push(await bl('.MessageText'), await bl('.ConvoTitle__title'), await p.isChecked('.opt:has-text("Размыть личное") .sws')); await p.screenshot({ path: `${OUT}/${tag}-18.png` });
    ok(tag + ': своё сочетание, размыт только текст', q[0] && q[1] === '' && q[2] === 'Ctrl + Alt + B' && q[3] === 0 && q[4] > 4 && q[5] === 0 && q[6], q);
    await p.hover('.MessageText'); await p.waitForTimeout(350); q = [await bl('.MessageText')]; await p.mouse.move(5, 5); await p.keyboard.press('Control+Alt+KeyB'); await p.waitForTimeout(300); q.push(await bl('.MessageText')); ok(tag + ': под курсором видно, выключается', q.join() === '0,0', q);
    await p.click('.sub .opt:has-text("Имена")'); await p.click('.opt:has-text("Текст сообщений")'); await p.click('.opt:has-text("Клавиши") .ic'); await p.click('.opt:has-text("Размыть личное") .set');
    // вкладки панели стоят на месте, меняется только высота
    q = []; for (const n of ['Фон', 'Вид', 'Журнал', 'Настройки']) { await p.click('nav >> text=' + n); await p.waitForTimeout(300); q.push(await p.evaluate(() => { const r = document.querySelector('#vks-panel').shadowRoot, a = r.querySelector('nav').getBoundingClientRect(), b = r.querySelector('.box').getBoundingClientRect(); return [Math.round(a.top), b.top >= 0]; })); }
    ok(tag + ': вкладки панели на месте', q.every(x => x[0] === q[0][0] && x[1]), q);
    // аватарки
    await p.click('nav >> text="Вид"'); await p.click('text=Квадрат'); await p.waitForTimeout(200);
    q = await p.$$eval('.MEAvatar, .MEAvatar__imgWrapper, .BasicAvatar, .BasicAvatar__noImg', a => [...new Set(a.map(e => { const c = getComputedStyle(e); return c.borderRadius + c.clipPath; }))]); ok(tag + ': аватарки квадратные', q.join() === '0pxnone', q);
    await p.screenshot({ path: `${OUT}/${tag}-8.png` }); await p.click('text=Круг'); await p.click('nav >> text=Настройки');
    await p.click('text=Очистить историю'); await p.click('text=Точно?'); await p.waitForTimeout(600);
    ok(tag + ': очистка', !(await p.$('.vks-ghost')));
    // теги
    await p.keyboard.press('Alt+KeyV');
    await p.click('.ConvoListItem[data-peer-id="203"]', { button: 'right' }); await p.click('.vks-mi:has-text("тег")'); await p.fill('.pop .inp', 'Работа'); await p.click('.dot >> nth=3'); await p.screenshot({ path: `${OUT}/${tag}-6.png` });
    await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    const after = s => p.$eval(s, e => getComputedStyle(e, '::after').content);
    ok(tag + ': тег у чата', (await after('.ConvoListItem[data-peer-id="203"] .ConvoTitle')) === '"Работа"');
    await p.click('article .ConvoMessageHeader__authorLink:text("Ольга Образцова")', { button: 'right' }); await p.click('.menu >> text=Поставить тег'); await p.fill('.pop .inp', 'Опаздывает'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    ok(tag + ': тег у автора в беседе и у его чата', (await after('article .ConvoMessageHeader__authorLink:text("Ольга Образцова")')) === '"Опаздывает"' && (await after('.ConvoListItem[data-peer-id="202"] .ConvoTitle')) === '"Опаздывает"');
    // меню у нижнего края не уезжает за окно
    await p.setViewportSize({ width: 1500, height: 610 }); await p.waitForTimeout(200);
    await p.click('.ConvoListItem[data-peer-id="202"]', { button: 'right' }); await p.waitForSelector('.vks-mi'); await p.waitForTimeout(300);
    let mr = await p.$eval('.ActionsMenu', e => { const r = e.getBoundingClientRect(); return [r.top, r.bottom, innerHeight]; }); ok(tag + ': меню целиком в окне', mr[0] >= 0 && mr[1] <= mr[2], mr);
    await p.screenshot({ path: `${OUT}/${tag}-9.png` }); await p.click('.ActionsMenuAction:has-text("Закрепить")'); await p.setViewportSize({ width: 1500, height: 950 }); await p.waitForTimeout(200);
    // отбор и порядок
    const rows = () => p.$$eval('.vks-row .vks-nm > span', a => a.map(x => x.textContent)), word = async w => { await p.click(`.vks-words button:text-is("${w}")`); await p.waitForTimeout(250); return rows(); };
    ok(tag + ': пока ничего не выбрано — список ВК', !(await p.$('.vks-ml')));
    let l = await word('Люди'); ok(tag + ': люди', l.join() === 'Борис Макетов,Иван Примеров,Яна Пробная,Ольга Образцова', l);
    l = await word('Без ответа'); ok(tag + ': без ответа', l.join() === 'Борис Макетов,Яна Пробная', l);
    l = await word('Новые'); ok(tag + ': новые', l.join() === 'Борис Макетов,Поездка на выходные', l);
    l = await word('Работа'); ok(tag + ': по тегу', l.join() === 'Борис Макетов', l);
    await word('Все'); await p.selectOption('.vks-sort select', 'name'); await p.waitForTimeout(300);
    l = await rows(); ok(tag + ': по имени, архив не попал', l.length === 7 && l[0] === 'Борис Макетов', l);
    await p.selectOption('.vks-sort select', 'tag'); await p.waitForTimeout(300);
    l = await rows(); ok(tag + ': по тегам', l[0] === 'Ольга Образцова' && l[1] === 'Борис Макетов', l);
    ok(tag + ': отбор стоит над списком', await p.evaluate(() => document.querySelector('.vks-lb').getBoundingClientRect().bottom <= document.querySelector('.vks-ml').getBoundingClientRect().top + 1));
    await p.click('.vks-row[data-p="204"]'); ok(tag + ': чат открывается', (await p.evaluate(() => window.opened)) === 204);
    await p.evaluate(() => { const c = vkState.convos.get(204); c.unreadCount = 3; poke(); }); await p.waitForTimeout(400);
    ok(tag + ': счётчик обновился сам', (await p.$eval('.vks-row[data-p="204"] i', e => e.textContent)) === '3');
    await p.screenshot({ path: `${OUT}/${tag}-7.png` });
    await p.selectOption('.vks-sort select', ''); await p.waitForTimeout(300);
    ok(tag + ': вернулся список ВК', !(await p.$('.vks-ml')) && await p.isVisible('.ConvoListItem'));
    // профили и переход к сообщению — внутри ВК, без перезагрузки
    await p.evaluate(() => { window.mark = 1; window.routes = []; });
    await p.click('.ConvoListItem[data-peer-id="203"]', { button: 'right' }); await p.click('.vks-mi:has-text("профиль чата")'); await p.click('.ConvoListItem[data-peer-id="203"]', { button: 'right' }); await p.click('.vks-mi:has-text("профиль VK")');
    q = await p.evaluate(() => routes.map(r => [r.kind, r.peerId || r.screenName].join())); ok(tag + ': профили', q.join(' ') === 'PeerPanel,203 ScreenNameProxyRoute,id203', q);
    push([10004, 34, 0, 9100, P + 1, Math.floor(Date.now() / 1000), 'Лишнее', { from: '204' }, {}, 0, 9100, 0], [10002, 34, F_ALL, P + 1]); await p.waitForTimeout(500);
    await p.keyboard.press('Alt+KeyV'); await p.click('nav >> text=Журнал'); await p.click('.bar >> text="Все"'); await p.waitForSelector('.chat');
    ok(tag + ': в журнале имя беседы', (await txt('.chat'))[0] === 'Поездка на выходные', await txt('.chat')); await p.screenshot({ path: `${OUT}/${tag}-11.png` });
    await p.click('.chat'); await p.waitForTimeout(200); q = await p.evaluate(() => [window.mark, routes.at(-1)]); ok(tag + ': переход без перезагрузки', q[0] === 1 && q[1].kind === 'ConvoRoute' && q[1].peerId === 2000000002, q);
    await p.keyboard.press('Alt+KeyV'); await p.evaluate(() => { window.acts = undefined; });
    ok(tag + ': чаты подгружаются заранее', await p.evaluate(() => warm.type === 'MessagesHistoryWarmUp' && warm.convos.length > 3 && vkFlags().vkm_skip_history_cleanup === true));
    // «Мне»: упоминание, ответ на моё; своё и чужое не попадают
    const T0 = Math.floor(Date.now() / 1000), put = (c, s, ex, a) => push([10004, c, ex.o ? 2 : 0, 9100 + c, P + 1, T0, s, { from: ex.from }, a || {}, 0, 9100 + c, 0]);
    put(40, 'моё', { from: String(ME), o: 1 }); put(41, 'ответ мне', { from: '204' }, { reply: '{"conversation_message_id":40}' }); put(42, `[id${ME}|Ты], глянь https://example.com`, { from: '204' }); put(43, 'мимо', { from: '204' }); await p.waitForTimeout(500);
    await p.keyboard.press('Alt+KeyV'); await p.click('nav >> text=Журнал'); await p.click('.bar >> text="Все"'); await p.click('.bar >> text=Мне'); await p.waitForTimeout(400);
    q = await txt('.list .row .vks-text'); ok(tag + ': «Мне»', q.length === 2 && q.some(x => x.includes('ответ мне')) && q.some(x => x.startsWith('Ты, глянь')), q); await p.screenshot({ path: `${OUT}/${tag}-13.png` });
    put(44, `[id${ME}|Ты], ещё`, { from: '204' }); push([10004, 45, 0, 9145, 201, T0, `[id${ME}|Ты], в личке`, { from: '201' }, {}, 0, 9145, 0]); await p.waitForTimeout(700);
    q = await txt('.list .row .vks-text'); ok(tag + ': «Мне» пополняется, личка тоже', q.length === 4 && q.includes('Ты, ещё') && q.includes('Ты, в личке'), q);
    await p.selectOption('.knd select', 'link'); await p.waitForTimeout(300); q = await txt('.list .row .vks-text'); ok(tag + ': отбор по ссылкам', q.length === 1 && q[0].includes('глянь'), q); await p.selectOption('.knd select', '');
    await p.fill('.bar .inp', 'нет такого'); await p.keyboard.press('Escape'); ok(tag + ': Esc сначала чистит поиск', (await p.inputValue('.bar .inp')) === '' && await p.isVisible('.box')); await p.click('.bar >> text=Удалённые'); await p.keyboard.press('Alt+KeyV');
    // шаблоны
    await p.click('.vks-tpl'); await p.fill('.tpl textarea', 'Привет 😀\nкак дела?'); await p.keyboard.press('Enter'); await p.waitForSelector('.tpls'); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/${tag}-14.png` });
    await p.fill('.tpl textarea', 'второй'); await p.keyboard.press('Enter'); await p.keyboard.type('черновик'); await p.hover('.tpls > div:last-child'); await p.click('.tpls > div:last-child .ic'); ok(tag + ': черновик шаблона цел', (await p.inputValue('.tpl textarea')) === 'черновик' && (await p.$$('.tpls > div')).length === 1);
    await p.click('.tpls button'); await p.waitForTimeout(200); q = await p.evaluate(() => [document.querySelector('.ComposerInput__input').innerText.trim(), window.pasted]); ok(tag + ': шаблон вставлен', q[0] === 'Привет 😀\nкак дела?' && q[1] === 1, q);
    // звонок
    await p.evaluate(() => calls.callPeer(201, 'profile', false)); await p.click('.pop >> text=Отмена'); await p.waitForTimeout(200); ok(tag + ': звонок без согласия не идёт', !(await p.evaluate(() => window.called)));
    await p.evaluate(() => calls.callPeer(201, 'profile', true)); await p.click('.pop >> text=Позвонить с видео'); q = await p.evaluate(() => window.called); ok(tag + ': звонок после согласия', q && q.length === 1 && q[0].join() === '201,profile,true', q); await p.waitForTimeout(200);
    // админы, начало чата, снег, размытие, голосовые
    await p.evaluate(P => { const c = vkState.convos.get(P); c.ownerId = 201; c.members = { adminIds: new Set([202]) }; }, P); await p.keyboard.press('Alt+KeyV'); await p.click('nav >> text="Вид"');
    await p.click('.opt:has-text("Снег") >> text=Поверх'); await p.click('nav >> text=Настройки'); await p.click('.opt:has-text("Размыть")'); await p.click('nav >> text="Вид"'); await p.waitForTimeout(1100);
    q = await p.evaluate(() => [!!document.querySelector('.vks-snow'), getComputedStyle(document.querySelector('.ConvoTitle__title')).filter, [...new Set([...document.querySelectorAll('[data-vks-adm]')].map(e => e.textContent))].sort().join()]);
    ok(tag + ': снежинки нарисованы', await p.evaluate(() => { const c = document.querySelector('.vks-snow'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n > 200; })); ok(tag + ': снег, размытие', q[0] && /^blur\(4\.8/.test(q[1]), q); ok(tag + ': звезда у создателя и админа', q[2].split(',').length === 2, q[2]); await p.screenshot({ path: `${OUT}/${tag}-15.png` });
    await p.click('.opt:has-text("Снег") >> text=Нет'); await p.click('nav >> text=Настройки'); await p.click('.opt:has-text("Размыть")'); await p.click('nav >> text="Вид"'); await p.waitForTimeout(1000); ok(tag + ': снег убран', !(await p.$('.vks-snow')));
    await p.click('nav >> text=Настройки'); await p.click('.opt:has-text("голосовые")'); const n0 = sent.length;
    await p.evaluate(() => fetch('https://api.vk.com/method/messages.markAsPlayed', { method: 'POST', body: new URLSearchParams({ peer_id: 201, cmid: 1 }) })); ok(tag + ': прослушивание не отправлено', !sent.slice(n0).some(x => x[0] === 'messages.markAsPlayed'), sent.slice(n0));
    await p.click('.opt:has-text("голосовые")'); await p.keyboard.press('Alt+KeyV');
    await p.click('.ConvoListItem[data-peer-id="203"]', { button: 'right' }); await p.click('.vks-mi:has-text("В начало чата")'); q = await p.evaluate(() => routes.at(-1)); ok(tag + ': в начало чата', q.peerId === 203 && q.cmid === 1, q);
    // пока идёт удаление, запрос разницы ждёт; потерянный при сбросе ответ не вешает очередь
    await p.evaluate(() => { window.lateClear = 0; window.failPeer = 0; fill(40); }); await p.click('button.vks-sort'); await p.waitForSelector('.vks-row[data-p="1012"]'); await p.waitForTimeout(500);
    await p.click('.vks-row[data-p="1003"]'); await p.click('.vks-row[data-p="1012"]', { modifiers: ['Shift'] }); await p.click('.vks-pick >> text=Удалить'); await p.evaluate(() => { window.dropPeer = 1005; }); await p.click('.pop >> text=Удалить >> nth=-1');
    await p.waitForTimeout(300); const gd = () => sent.filter(x => x[0] === 'messages.getDiff').length, g0 = gd(); await p.evaluate(() => { fetch('https://api.vk.com/method/messages.getDiff', { method: 'POST', body: new URLSearchParams({ v: 1 }) }).then(() => { window.diffAt = performance.now(); }); }); await p.waitForTimeout(700); q = gd() - g0;
    await p.evaluate(() => { vkState.meta.resyncCount++; poke(); }); await p.waitForFunction(() => window.diffAt, null, { timeout: 9000 });
    ok(tag + ': сброс ждёт конца удаления', q === 0 && gd() - g0 === 1, q); q = await p.evaluate(() => [[...vkState.convos.keys()].filter(x => x >= 1003 && x < 1013).length, document.querySelector('.vks-pick').textContent, document.querySelectorAll('.vks-row[data-p="1005"]').length]);
    ok(tag + ': потерянный ответ не вешает очередь', q[0] === 0 && q[2] === 0 && q[1].includes('Готово'), q); await p.click('.vks-end'); await p.waitForTimeout(400);
    // догрузка всех чатов, Shift, обновление страницы посреди удаления
    const pick = () => p.$eval('.vks-pick span', e => e.textContent), all = () => p.waitForFunction(() => { const e = document.querySelector('.vks-pick span'); return e && !e.textContent.includes('загружено') && document.querySelectorAll('.vks-row').length > 60; }, null, { timeout: 9000 });
    await p.evaluate(() => { window.lateClear = 0; window.failPeer = 0; fill(70); }); await p.click('button.vks-sort'); await p.click('.vks-pick >> text=Все'); await all();
    l = (await p.$$('.vks-row')).length; q = await pick(); ok(tag + ': «Все» берёт и догруженные', +q.split(' ')[1] === l - 1, [q, l]); await p.click('.vks-pick >> text=Снять');
    await p.click('.vks-row[data-p="1020"]'); await p.click('.vks-row[data-p="1039"]', { modifiers: ['Shift'] }); q = await pick(); ok(tag + ': Shift выделяет подряд', q === 'Выбрано 20', q);
    await p.click('.vks-pick >> text=Удалить'); await p.click('.pop >> text=Удалить >> nth=-1'); await p.waitForTimeout(900); await p.click('.vks-row[data-p="1045"]'); q = await p.evaluate(() => [document.querySelector('.vks-more').textContent, document.querySelectorAll('.vks-row[data-q]').length]); ok(tag + ': во время удаления можно выбирать', q[0] === 'Удалить ещё 1' && q[1] > 5, q);
    await p.click('.vks-more'); await p.click('.pop >> text=Удалить >> nth=-1'); q = await pick(); ok(tag + ': добавилось в очередь', / из 21$/.test(q), q);
    await p.evaluate(() => fetch('https://api.vk.com/method/users.get', { method: 'POST', body: new URLSearchParams({ access_token: 'СЕКРЕТ' }) }));
    await go(); await p.waitForSelector('.vks-pick', { timeout: 4000 }); q = +(await pick()).split(' ')[1];
    { const [d] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => vksReport())]), t = require('fs').readFileSync(await d.path(), 'utf8'), j = JSON.parse(t); ok(tag + ': отчёт пережил обновление и без личного', j.события.some(x => x[1] === 'удалён') && j.события.some(x => x[1] === 'страница') && !/СЕКРЕТ|Примеров|Чат №|Сообщение \d|Договорились|"10\d\d"/.test(t), t.slice(0, 600)); }
    ok(tag + ': после обновления страницы остаток отмечен', q > 5 && q < 20, q); await p.click('.vks-end'); await p.waitForTimeout(400);
    // аналитика
    const st = m => p.evaluate(async m => (await fetch('https://api.vk.com/method/' + m, { method: 'POST', body: new URLSearchParams({ events: '[]' }) })).json(), m), n1 = sent.length;
    q = [await st('statEvents.addWeb'), await st('stats.trackEvents')]; ok(tag + ': аналитика не уходит, ответ верный', sent.length === n1 && q.every(x => Array.isArray(x.response.failed_ids)), q);
    await st('stats.get'); ok(tag + ': статистика сообществ работает', sent.at(-1)[0] === 'stats.get'); await p.keyboard.press('Alt+KeyV'); await p.click('nav >> text=Настройки'); await p.click('.opt:has-text("аналитики")'); await st('statEvents.addWeb'); ok(tag + ': аналитику можно вернуть', sent.at(-1)[0] === 'statEvents.addWeb'); await p.click('.opt:has-text("аналитики")'); await p.keyboard.press('Alt+KeyV');
    // связка запросов: сообщение из неё сохраняется, удалённое без нас отмечается
    await p.evaluate(() => { window.batch = (r, m) => fetch('https://api.vk.com/method/batch.call?v=1', { method: 'POST', body: JSON.stringify({ requests: [{ id: 'a', method: m, params: {} }], test: r }) }); });
    const old = Math.floor(Date.now() / 1000) - 60;
    await p.evaluate(r => batch(r, 'messages.getDiffContent'), { response: { items: [{ id: 1, conversation_message_id: 900, peer_id: P + 1, from_id: 202, date: old, text: 'Пришло в связке', attachments: [], out: 0 }] } }); await p.waitForTimeout(400);
    await p.evaluate(r => batch(r, 'messages.getDiff'), { response: { items: [{ conversation: { peer: { id: P + 1, type: 'chat' } }, cmids_flags: [{ cmid: 900, updated_flags: 1 }] }] } }); await p.waitForTimeout(500);
    await p.keyboard.press('Alt+KeyV'); await p.waitForSelector('.box:not([hidden])'); await p.click('nav >> text=Журнал'); await p.click('.box >> text="Все"'); await p.waitForTimeout(500);
    ok(tag + ': удалённое из связки в журнале', (await txt('.row')).some(x => x.includes('Пришло в связке')), await txt('.row')); await p.click('.box >> text="Этот чат"'); await p.keyboard.press('Alt+KeyV'); await p.waitForTimeout(300);
    // ВК просит не частить: пауза и снова; меню добавляет к выбору, значок при удалении заблокирован
    await p.evaluate(() => fill(12)); await p.click('button.vks-sort'); await p.waitForSelector('.vks-row[data-p="1005"]'); await p.waitForTimeout(400); await p.click('.vks-row[data-p="1001"]');
    await p.click('.vks-row[data-p="1002"]', { button: 'right' }); await p.click('.menu >> text=Выбрать чаты'); q = await pick(); ok(tag + ': меню добавляет к выбору', q === 'Выбрано 2', q);
    await p.click('.vks-words >> text=Беседы'); await p.waitForTimeout(300); q = await pick(); ok(tag + ': видно, сколько скрыто отбором', q === 'Выбрано 2, скрыто 2', q); await p.click('.vks-words >> text=Все'); await p.waitForTimeout(300);
    await p.evaluate(() => { window.failPeer = 1001; window.floodPeer = 1001; }); await p.click('.vks-pick >> text=Удалить'); await p.click('.pop >> text=Удалить >> nth=-1'); await p.waitForTimeout(250);
    ok(tag + ': значок выбора при удалении не мешает', await p.$eval('button.vks-sort', e => e.disabled)); await p.waitForTimeout(1500); q = await p.evaluate(() => [vkState.convos.has(1001), vkState.convos.has(1002), document.querySelector('.vks-pick').textContent]);
    ok(tag + ': на просьбу подождать удаление ждёт', q[0] && q[1] && q[2].startsWith('Удалено 0') && q[2].includes('Остановить'), q); await p.evaluate(() => { window.failPeer = 0; window.floodPeer = 0; }); await p.click('.vks-pick >> text=Остановить'); await p.waitForTimeout(700); q = await pick(); ok(tag + ': остановка сразу возвращает отметки', q === 'Выбрано 2', q); await p.click('.vks-row[data-p="1002"]');
    await p.click('.vks-row[data-p="1001"]'); await p.keyboard.press('Escape'); await p.waitForTimeout(500); ok(tag + ': Esc закрывает пустой выбор', !(await p.$('.vks-pick'))); await p.evaluate(() => { for (const k of [...vkState.convos.keys()]) if (k >= 1000 && k < 2000) vkState.convos.delete(k); poke(); delete window.acts; }); await p.waitForTimeout(300);
    // места хватает — меню остаётся у курсора
    q = await p.$eval('.ConvoListItem[data-peer-id="201"]', e => { const r = e.getBoundingClientRect(); return [r.left + 80, r.top + 20]; });
    await p.setViewportSize({ width: 1500, height: 950 }); await p.mouse.click(...q, { button: 'right' }); await p.waitForSelector('.vks-mi'); await p.waitForTimeout(700);
    g = await p.$eval('.ActionsMenu', e => e.getBoundingClientRect().top); ok(tag + ': меню у курсора', Math.abs(g - q[1]) < 30, [g, q[1]]);
    await p.$eval('.RE_ContextMenu__contentWrapper', e => e.click()); await p.waitForTimeout(150);
    // чистка: выбираем, подтверждаем, удаляет сам ВК
    await p.click('button.vks-sort'); await p.waitForSelector('.vks-row[aria-checked]');
    await p.click('.vks-pick >> text=Все'); ok(tag + ': «Все» не трогает закреплённые', (await p.$$('.vks-row[aria-checked="true"]')).length === 6 && (await p.getAttribute(`.vks-row[data-p="${P}"]`, 'aria-checked')) === 'false');
    await p.click('.vks-pick >> text=Снять'); await p.click('.vks-row[data-p="204"]'); await p.click('.vks-row[data-p="-300"]'); await p.click('.vks-row[data-p="201"]');
    await p.click('.vks-pick >> text=Удалить'); await p.screenshot({ path: `${OUT}/${tag}-10.png` });
    ok(tag + ': до подтверждения ничего не удалено', !(await p.evaluate(() => window.acts)) && (await txt('.pop .names div')).length === 3);
    await p.click('.pop >> text=Отмена'); ok(tag + ': отмена', !(await p.evaluate(() => window.acts)));
    // покадрово: строка только сворачивается и не возвращается, соседние узлы те же
    await p.evaluate(() => { window.failPeer = 201; window.lateClear = 700; window.fr = []; window.keep = document.querySelector('.vks-row[data-p="203"]'); const t0 = performance.now(), f = () => { const e = document.querySelector('.vks-row[data-p="204"]'); fr.push(e ? Math.round(e.getBoundingClientRect().height) : 0); if (performance.now() - t0 < 4000) requestAnimationFrame(f); }; f(); }); await p.click('.vks-pick >> text=Удалить'); await p.click('.pop >> text=Удалить >> nth=-1'); await p.waitForTimeout(2200);
    q = await p.evaluate(() => window.acts); ok(tag + ': удалены только выбранные', q.map(x => x.join()).sort().join(' ') === 'clear,-300 clear,201 clear,204', q);
    q = await p.evaluate(() => [fr.filter((x, i) => !i || x !== fr[i - 1]), !!window.keep && keep.isConnected]); ok(tag + ': удаление без рывков', q[0].at(-1) === 0 && q[0].length > 3 && q[0].every((x, i) => !i || x <= q[0][i - 1]) && q[1], q);
    l = await rows(); ok(tag + ': неудачный остался выбранным', l.length === 5 && (await p.getAttribute('.vks-row[data-p="201"]', 'aria-checked')) === 'true', l);
    await p.click('.vks-end'); await p.waitForTimeout(400); ok(tag + ': выбор закрылся', !(await p.$('.vks-pick')));
    // скорость фона
    await p.keyboard.press('Alt+KeyV'); await p.click('nav >> text=Фон'); await p.click('text=Все чаты'); await p.click('text=Город'); await p.click('button[aria-label="Ночной Токио"]'); await p.click('text=Этот чат'); await p.click('text=Как везде'); await p.waitForSelector('.vks-bg video + canvas');
    await p.keyboard.press('Alt+KeyV'); await p.waitForTimeout(900);
    q = await p.evaluate(() => { const c = s => getComputedStyle(document.querySelector(s)).backgroundColor; return [c('.vks-bare'), c('.VKCOMMessenger__reforgedRoot')]; });
    ok(tag + ': меню слева на той же подложке', q[0] === q[1] && !/, 0\)|transparent/.test(q[0]), q); await p.screenshot({ path: `${OUT}/${tag}-12.png` });
    q = await p.$$eval('.vks-bgi .vks-fr canvas', a => [a.length, a.some(c => c.width > 0 && c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3] === 255)]).catch(() => []); ok(tag + ': кадры фона перетекают', q[0] === 1 && q[1], q); ok(tag + ': фон идёт медленно', (await p.$eval('.vks-bg video', v => v.playbackRate)) === .25);
    q = await p.evaluate(async () => { const v = document.querySelector('.vks-bg video'), now = Date.now, foc = document.hasFocus, nap = ms => new Promise(k => setTimeout(k, ms)), out = [v.paused]; document.hasFocus = () => false; Date.now = () => now() + 20000; await nap(1600); out.push(v.paused); dispatchEvent(new Event('pointermove')); await nap(300); out.push(v.paused); Date.now = now; delete document.hasFocus; return out; });
    ok(tag + ': без дела фон стоит, от мыши оживает', q.join() === 'false,true,false', q);
    q = await p.evaluate(() => { const s = document.querySelector('.vks-soft'), c = getComputedStyle(s); return [c.visibility, c.clipPath.startsWith('path('), s.querySelectorAll('canvas').length, getComputedStyle(document.querySelector('.vks-shade')).backgroundColor]; }); ok(tag + ': под текстом мягкий фон', q[0] === 'visible' && q[1] && q[2] === 1, q);
    q = await p.evaluate(() => { const a = document.querySelector('.vks-bare').getBoundingClientRect(), b = document.querySelector('.LeftMenu__root--D0gbZ').getBoundingClientRect(), c = document.querySelector('.VKCOMMessenger__reforgedRoot').getBoundingClientRect(); return [a.left, b.left + 150, a.right, c.left]; }); ok(tag + ': подложка меню с полями', q[1] - q[0] >= 8 && q[2] <= q[3], q);
    q = await p.evaluate(() => [...document.querySelectorAll('.t-foot, #l_content_disclaimer, .LeftMenu__item')].map(e => e.offsetHeight > 0)); ok(tag + ': ссылки под меню убраны', q.filter(x => !x).length === 2 && q.filter(x => x).length === 7, q);
    // правка: клавиши мимо поля не уводят из чата
    await p.focus('.ComposerInput__input');
    await p.evaluate(() => { window.vkKeys = []; document.addEventListener('keydown', e => { vkKeys.push(e.key + (e.target === document.body ? ' мимо' : '')); }); const d = document.createElement('div'); d.className = 'ConvoComposer__editing'; const b = document.createElement('button'); b.onclick = () => d.remove(); d.append(b); document.querySelector('.ConvoMain__composerContent').prepend(d); document.activeElement.blur(); });
    await p.keyboard.press('Enter'); q = await p.evaluate(() => [vkKeys.join(), document.activeElement.className]); ok(tag + ': Enter мимо поля вернул в поле', q[0] === '' && /ComposerInput__input/.test(q[1]), q);
    await p.evaluate(() => document.activeElement.blur()); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); q = await p.evaluate(() => [vkKeys.join(), !!document.querySelector('.ConvoComposer__editing')]); ok(tag + ': Esc отменил правку, чат на месте', q[0] === '' && !q[1], q);
    await p.waitForTimeout(1300); await p.keyboard.press('Escape'); q = await p.evaluate(() => vkKeys.join()); ok(tag + ': обычный Esc работает', q === 'Escape', q);
    await p.evaluate(() => { vkKeys.length = 0; document.activeElement.blur(); }); await p.keyboard.press('ArrowUp'); q = await p.evaluate(() => vkKeys.join()); ok(tag + ': стрелка вверх уходит в поле', q === 'ArrowUp', q);
    // поверх открыто окно: клавиши остаются ему, а щелчок по фото попадает в отчёт
    await p.evaluate(() => { vkKeys.length = 0; document.activeElement.blur(); const a = document.createElement('div'); a.className = 'AttachPhotos__link'; a.id = 't-ph'; const v = document.createElement('div'); v.id = 't-view'; v.style.cssText = 'position:fixed;inset:0;z-index:500'; a.onclick = () => document.body.append(v); document.querySelector('.ConvoMain__composerContent').append(a); a.click(); });
    await p.keyboard.press('ArrowUp'); q = await p.evaluate(() => [vkKeys.join(), document.activeElement === document.body]); ok(tag + ': в просмотре фото клавиши не перехвачены', q[0] === 'ArrowUp мимо' && q[1], q);
    await p.waitForTimeout(3300); q = await p.evaluate(() => { const l = JSON.parse(sessionStorage.getItem('vks-log')).filter(x => x[1] === 'щелчок по фото').pop(); document.getElementById('t-view').remove(); document.getElementById('t-ph').remove(); return l && l[2]; }); ok(tag + ': фото в отчёте', q && /t-view/.test(q.стало) && !/t-view/.test(q.было), q);
    q = await p.evaluate(() => new Promise(r => { const make = URL.createObjectURL; URL.createObjectURL = b => { b.text().then(t => r(JSON.parse(t))); return make.call(URL, b); }; dispatchEvent(new ErrorEvent('error', { message: 'Error: Minified React error #418; visit https://react.dev/errors/418 чат 123456' })); vksReport(); URL.createObjectURL = make; }));
    const re = q.события.filter(x => x[1] === 'ошибка').pop()[2]; ok(tag + ': номер ошибки React в отчёте', /^React error #418; /.test(re) && !/123456/.test(re), re);
    ok(tag + ': настройки в отчёте без личного', q.настройки && Object.values(q.настройки).every(v => typeof v !== 'object') && !('css' in q.настройки), q.настройки);
    ok(tag + ': без ошибок', !errs.length, errs);
    await ctx.close();
  }));
  await b.close();
  console.log(bad ? `не прошло: ${bad}` : 'всё прошло');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
const F_DEL = 128, F_ALL = 131072 + 128;
