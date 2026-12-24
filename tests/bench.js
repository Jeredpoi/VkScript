// Стенд: страница «ВК» на React с выдуманными данными и подставным сервером событий.
// NODE_PATH=<папка с react, react-dom>/node_modules:$(npm root -g) [VK_CSS=<папка с css ВК>] node tests/bench.js <папка для снимков>
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const OUT = process.argv[2] || '.', CSS = process.env.VK_CSS, P = 2000000001, ME = 100;
const root = path.join(__dirname, '..'), script = fs.readFileSync(path.join(root, 'dist/verdict-vk.user.js'), 'utf8');
const umd = n => fs.readFileSync(path.join(path.dirname(require.resolve(n + '/package.json')), 'umd', n + '.production.min.js'), 'utf8');
const css = CSS ? fs.readdirSync(CSS).map(f => fs.readFileSync(path.join(CSS, f), 'utf8')).join('\n') : '';
const T0 = Math.floor(Date.now() / 1000) - 4000;
const users = [[ME, 'Анна', 'Тестова'], [201, 'Иван', 'Примеров'], [202, 'Ольга', 'Образцова']].map(([id, first_name, last_name]) => ({ id, first_name, last_name }));
const mk = (c, from, text, x) => ({ id: 9000 + c, conversation_message_id: c, peer_id: P, from_id: from, date: T0 + c * 60, text, out: from === ME ? 1 : 0, attachments: [], fwd_messages: [], ...x });
let db = [
  mk(1, 201, 'Всем привет, сбор сегодня в 20:00'), mk(2, 202, 'Буду, но минут на десять опоздаю'), mk(3, 201, 'Хорошо, начнём без тебя'), mk(4, ME, 'Я подготовлю таблицу'),
  mk(5, 202, 'Удали это <b>сообщение</b> & ссылку https://example.com/a?b=1, пожалуйста'), mk(6, 202, 'Скидываю фото', { attachments: [{ type: 'photo', photo: { id: 5, owner_id: 202, sizes: [{ url: 'https://pic.test/a.png', width: 320, height: 200 }] } }] }),
  mk(7, 201, 'Отчёт сдаём до 12:00 завтрашнего дня'), mk(8, ME, 'Принято'), mk(9, 202, 'Отлично, тогда до вечера'), mk(10, 201, 'До связи'),
];
const page = (flat, ver) => `<!doctype html><html><head><meta charset="utf-8"><style>${css.replace(/<\/style/g, '')}
body{margin:0;--header-height:48px;--layout-width:960px}#side_bar{float:left}#page_body{float:right;width:795px}.ConvoMain__history{overflow:auto!important}</style><script>window.vk={id:${ME}}</script></head>
<body scheme="vkcom_dark" class="vkui--vkBase--dark body_im"><div id="page_header_cont"><div id="page_header">ВКонтакте</div></div><div id="page_layout"><div id="side_bar" class="side_bar" style="margin-top:60px">Профиль<br>Мессенджер</div>
<div id="page_body"><div id="reforged-root" class="VKCOMMessenger__integrationRoot VKCOMMessenger__reforgedRoot"></div></div></div>
<script>${umd('react')}</script><script>${umd('react-dom')}</script><script>
const e=React.createElement,P=${P},ME=${ME},FLAT=${flat};
const conv=m=>({kind:'Normal',cmid:m.conversation_message_id,peerId:P,authorId:m.from_id,sentAt:m.date*1000,isOut:m.from_id===ME,text:m.text,at:m.attachments||[],updatedAt:m.update_time||0});
const names={100:'Анна Тестова',201:'Иван Примеров',202:'Ольга Образцова'};
function Msg({message:m,peerId}){return e('article',{className:'ConvoHistory__messageBlock '+(FLAT?'ConvoHistory__messageBlock--withoutBubbles':m.isOut?'ConvoHistory__messageBlock--out':''),onClick:()=>{window.clicks=(window.clicks||0)+1}},
 e('div',{className:'ConvoHistory__messageWrapper '+(FLAT?'ConvoHistory__messageWrapper--withoutBubbles':'')},FLAT
 ?e('div',{className:'ConvoMessageWithoutBubble'},e('div',{className:'ConvoMessageWithoutBubble__avatar'},e('div',{className:'MEAvatar'},e('div',{className:'MEAvatar__imgWrapper',style:{width:36,height:36,background:'#567'}}))),e('div',{className:'ConvoMessageWithoutBubble__wrapper'},e('div',{className:'ConvoMessageWithoutBubble__content'},e('b',null,names[m.authorId]),e('div',{className:'ConvoMessageWithoutBubble__text'},e('span',{className:'MessageText'},m.text)))))
 :e('div',{className:'ConvoMessage ConvoMessage--'+(m.isOut?'out':'in'),'data-cmid':m.cmid},e('div',{className:'ConvoMessage__background'}),e('div',{className:'ConvoMessage__content'},e('div',{className:'ConvoMessage__text'},e('span',{className:'MessageText'},m.text))))))}
function App(){const [ms,set]=React.useState([]);window.setMs=set;window.ms=ms;
 React.useEffect(()=>{(async()=>{const r=await(await fetch('https://api.vk.com/method/messages.getHistory?v=5.2',{method:'POST'})).json();set(r.response.items.map(conv).sort((a,b)=>a.cmid-b.cmid));
  let ts=0;for(;;){const j=await(await fetch('https://api.vk.com/ruim${ME}?version=19&mode=682',{method:'POST',body:'act=a_check&ts='+ts})).json();ts=j.ts;
   for(const u of j.updates){const c=u[1];if(u[0]===10002)set(x=>x.filter(m=>m.cmid!==c));
    if(u[0]===10004)set(x=>[...x,{kind:'Normal',cmid:c,peerId:P,authorId:+(u[7].from||ME),sentAt:u[5]*1000,isOut:!!(u[2]&2),text:u[6],at:[],updatedAt:0}]);
    if(u[0]===10005)set(x=>x.map(m=>m.cmid===c?{...m,text:u[5],updatedAt:u[10]}:m))}}})()},[]);
 return e('div',{className:'MEConfig MEAppConfig '+(FLAT?'MEAppConfig__withoutBubbles':''),style:{height:'100%'}},e('div',{className:'MEApp'},e('div',{className:'MEApp__mainPanel'},e('div',{className:'ConvoList'},e('div',{className:'ConvoList__header'},'Мессенджер'),e('div',{className:'ConvoList__items'},'Чаты'))),
  e('div',{className:'ConvoMain'},e('div',{className:'ConvoHeader'},'Учебная беседа'),e('div',{className:'ConvoMain__themeWrapper'},e('div',{className:'ConvoMain__history'},e('div',{className:'ConvoHistory__flow'},ms.map(m=>e('div',{key:m.cmid,className:'ConvoHistory__frameWrapper'},e(Msg,{message:m,peerId:P}))))),e('div',{className:'ConvoMain__composerWrapper'},e('div',{className:'ConvoMain__composer'},e('div',{className:'ConvoMain__composerContent',style:{padding:12}},'Сообщение')))))))}
ReactDOM.createRoot(document.getElementById('reforged-root')).render(e(App));
</script></body></html>`;

let bad = 0;
const ok = (n, v, x) => { console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : x === undefined ? '' : JSON.stringify(x)); if (!v) bad++; };
(async () => {
  const b = await chromium.launch(), png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  await Promise.all([true, false].map(async flat => {
    const tag = flat ? 'flat' : 'bubble', store = structuredClone(db), q = [], errs = [];
    let ts = 1, wake = null;
    const push = (...u) => { q.push(...u); wake && wake(); };
    const ctx = await b.newContext({ viewport: { width: 1500, height: 950 } });
    await ctx.addInitScript(script);
    await ctx.route('**/*', async r => {
      const u = r.request().url(), H = { 'access-control-allow-origin': '*' };
      if (u.includes('/ruim')) {
        if (!q.length) await new Promise(k => { wake = k; setTimeout(k, 1500); });
        return r.fulfill({ json: { ts: ++ts, pts: 1, updates: q.splice(0) }, headers: H }).catch(() => {});
      }
      if (u.includes('/method/messages.getHistory')) return r.fulfill({ json: { response: { count: 10, items: [...store].reverse(), profiles: users, conversations: [{ peer: { id: P, type: 'chat' }, chat_settings: { title: 'Учебная беседа' } }] } }, headers: H });
      if (u.includes('pic.test')) return r.fulfill({ body: png, contentType: 'image/png' });
      if (r.request().resourceType() === 'document') return r.fulfill({ body: page(flat), contentType: 'text/html; charset=utf-8' });
      return r.fulfill({ status: 204, body: '' });
    });
    ctx.setDefaultTimeout(5000);
    const p = await ctx.newPage(), url = 'https://vk.com/im/convo/' + P;
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (/VERDICT|React|removeChild/.test(m.text())) errs.push(m.text()); });
    const go = async () => { await p.goto(url); await p.waitForSelector('article'); await p.waitForTimeout(700); };
    const drop = c => { store.splice(store.findIndex(m => m.conversation_message_id === c), 1); };
    const txt = s => p.$$eval(s, a => a.map(x => x.innerText));
    await go();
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
    await p.click('.vks-edit .vks-chip'); await p.waitForSelector('.vks-ver');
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
    await p.click('text=Оформление'); await p.click('.th:has-text("Полночь")'); await p.click('.th:has-text("Сияние")'); await p.waitForSelector('.vks-bg');
    await p.waitForTimeout(500);
    ok(tag + ': тема применилась', await p.evaluate(() => getComputedStyle(document.body).getPropertyValue('--vkui--color_text_primary').trim() === '#e6ecfa'));
    await p.screenshot({ path: `${OUT}/${tag}-3.png` });
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('.th:has-text("Свой файл")')]);
    await fc.setFiles({ name: 'a.png', mimeType: 'image/png', buffer: png });
    await p.waitForSelector('.vks-pict');
    await go();
    ok(tag + ': свой фон пережил перезагрузку', !!(await p.waitForSelector('.vks-pict', { timeout: 3000 }).catch(() => null)));
    await p.keyboard.press('Alt+KeyV'); await p.click('text=Оформление'); await p.click('text=Только этот чат'); await p.click('.th:has-text("Снег")'); await p.waitForTimeout(900);
    const box = await p.evaluate(() => { const r = x => { const b = document.querySelector(x).getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round).join(); }; return [r('.vks-bg'), r('.ConvoMain')]; });
    ok(tag + ': фон чата лежит ровно под перепиской', box[0] === box[1], box);
    await p.screenshot({ path: `${OUT}/${tag}-4.png` });
    await p.click('text=85%'); await p.waitForTimeout(600);
    ok(tag + ': ширина меняется', await p.evaluate(() => document.querySelector('#page_body').offsetWidth) > 950, await p.evaluate(() => document.querySelector('#page_body').offsetWidth));
    ok(tag + ': меню и переписка в один ряд', await p.evaluate(() => document.querySelector('#page_body').getBoundingClientRect().top < 100));
    await p.click('nav >> text=Настройки'); await p.click('text=Показывать мои удалённые'); await p.waitForTimeout(300);
    ok(tag + ': мои удалённые включаются', (await txt('.vks-ghost')).some(x => x.includes('Принято')));
    await p.screenshot({ path: `${OUT}/${tag}-5.png` });
    await p.click('text=Очистить всю историю'); await p.click('text=Точно?'); await p.waitForTimeout(600);
    ok(tag + ': очистка', !(await p.$('.vks-ghost')));
    ok(tag + ': без ошибок', !errs.length, errs);
    await ctx.close();
  }));
  await b.close();
  console.log(bad ? `не прошло: ${bad}` : 'всё прошло');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
const F_DEL = 128, F_ALL = 131072 + 128;
