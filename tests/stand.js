// Стенд: страница «ВК» на React с выдуманными данными и подставным сервером событий.
// Нужны NODE_PATH=<папка с react, react-dom>/node_modules:$(npm root -g), VK_CSS=<папка с css ВК>, VK_VID=<папка с <id>.mp4 фонов Mixkit> (последние две можно не задавать)
const fs = require('fs'), path = require('path');
const CSS = process.env.VK_CSS, VID = process.env.VK_VID, P = 2000000001, ME = 100;
const root = path.join(__dirname, '..'), script = fs.readFileSync(path.join(root, 'dist/verdict-vk.user.js'), 'utf8');
const umd = n => fs.readFileSync(path.join(path.dirname(require.resolve(n + '/package.json')), 'umd', n + '.production.min.js'), 'utf8');
const css = CSS ? fs.readdirSync(CSS).map(f => fs.readFileSync(path.join(CSS, f), 'utf8')).join('\n') : '';
const T0 = Math.floor(Date.now() / 1000) - 4000;
const users = [[ME, 'Анна', 'Тестова'], [201, 'Иван', 'Примеров'], [202, 'Ольга', 'Образцова']].map(([id, first_name, last_name]) => ({ id, first_name, last_name }));
const mk = (c, from, text, x) => ({ id: 9000 + c, conversation_message_id: c, peer_id: P, from_id: from, date: T0 + c * 60, text, out: from === ME ? 1 : 0, attachments: [], fwd_messages: [], ...x });
const db = [
  mk(1, 201, 'Всем привет, сбор сегодня в 20:00'), mk(2, 202, 'Буду, но минут на десять опоздаю'), mk(3, 201, 'Хорошо, начнём без тебя'), mk(4, ME, 'Я подготовлю таблицу'),
  mk(5, 202, 'Удали это <b>сообщение</b> & ссылку https://example.com/a?b=1, пожалуйста'), mk(6, 202, 'Скидываю фото', { attachments: [{ type: 'photo', photo: { id: 5, owner_id: 202, sizes: [{ url: 'https://pic.test/a.png', width: 320, height: 200 }] } }] }),
  mk(7, 201, 'Отчёт сдаём до 12:00 завтрашнего дня'), mk(8, ME, 'Принято'), mk(9, 202, 'Отлично, тогда до вечера'), mk(10, 201, 'До связи'),
];
const page = (flat, ver) => `<!doctype html><html><head><meta charset="utf-8"><style>${css.replace(/<\/style/g, '')}
body{margin:0;--header-height:48px;--layout-width:960px}.LayoutWrapper__body--4KrQR{display:flex}#page_body{padding-top:15px;flex:0 1 auto}.LeftMenu__root--D0gbZ{line-height:30px;font-size:13px;color:var(--vkui--color_text_primary);text-indent:6px}.ConvoMain__history{overflow:auto!important}</style><script>window.vk={id:${ME}}</script></head>
<body scheme="vkcom_dark" class="vkui--vkBase--dark body_im"><div id="page_header_cont"><div id="page_header">ВКонтакте</div></div><div id="layout_wrapper_root" class="LayoutWrapper__root--aJdwF"><div id="page_layout" class="LayoutWrapper__inner--dj2gG"><div class="LayoutWrapper__body--4KrQR"><div id="layout_sidebar" class="LayoutWrapper__sidebar--pLVRu LayoutWrapper__sidebarFixed--nUNA3"><div class="LeftMenu__root--D0gbZ"><nav><div class="LeftMenu__item">Профиль</div><div class="LeftMenu__item">Лента</div><div class="LeftMenu__item">Мессенджер</div><div class="LeftMenu__item">Друзья</div><div class="LeftMenu__item">Сообщества</div><div class="LeftMenu__item">Стикеры</div><div class="LeftMenu__item">Закладки</div></nav><div class="t-foot"><a href="/blog">Блог</a> <a href="/dev">Разработчикам</a></div><div><span id="l_content_disclaimer">Информация о контенте</span></div></div></div>
<div id="page_body" class="LayoutWrapper__content--gOr7u"><div id="reforged-root" class="VKCOMMessenger__integrationRoot VKCOMMessenger__reforgedRoot"></div></div></div></div></div>
<script>${umd('react')}</script><script>${umd('react-dom')}</script><script>
const un=s=>s.replace(/<br>/g,'\\n').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const e=React.createElement,P=${P},ME=${ME},FLAT=${flat};
const conv=m=>({kind:'Normal',cmid:m.conversation_message_id,peerId:P,authorId:m.from_id,sentAt:m.date*1000,isOut:m.from_id===ME,text:m.text,at:m.attachments||[],updatedAt:m.update_time||0});
const names={100:'Анна Тестова',201:'Иван Примеров',202:'Ольга Образцова'};
// аватарка — как у ВК: круг вырезан маской из общего <svg>
function Ava({id,size,on}){const f='mePeerFrame'+size,m=f+'Mask'+id;return e('figure',{className:'MEAvatar MEAvatar--size-'+size,style:{width:size,height:size,margin:0}},e('div',{className:'MEAvatar__imgWrapper',style:{clipPath:'url(#'+m+')'}},e('div',{className:'BasicAvatar BasicAvatar--size-'+size},e('div',{className:'BasicAvatar__noImg BasicAvatar__noImg--color-'+Math.abs(id%6)},ttl(id)[0]))),on&&e('div',{className:'MEAvatar__online'}),e('svg',{className:'MEAvatar__svg'},e('clipPath',{id:m},e('use',{href:'#'+f})),e('use',{href:'#'+f,className:'MEAvatar__shadow'})))}
// меню — как у ВК: место считается один раз, высота закрепляется
function Pop({at,close}){const r=React.useRef(),[st,set]=React.useState({left:0,top:0});React.useLayoutEffect(()=>{const b=r.current.getBoundingClientRect(),up=innerHeight-at[1]<b.height;set({position:'fixed',left:at[0],top:up?at[1]-b.height:at[1],width:b.width,height:b.height})},[]);
 return e('div',{ref:r,className:'MEPopper MEConfig MEPopper--cursor MEPopper--bottom',style:{zIndex:99,...st}},e('div',{className:'RE_ContextMenu__contentWrapper',onClick:close},e('div',{className:'ActionsMenu',role:'menu'},['Закрепить','Прочитать','Удалить чат'].map(t=>e('button',{key:t,role:'menuitem',className:'ActionsMenuAction ActionsMenuAction--secondary ActionsMenuAction--size-regular'},e('i',{className:'ActionsMenuAction__icon',style:{width:20}}),e('span',{className:'ActionsMenuAction__title'},t))))))}
function Msg({message:m,peerId}){return e('article',{className:'ConvoHistory__messageBlock '+(FLAT?'ConvoHistory__messageBlock--withoutBubbles':m.isOut?'ConvoHistory__messageBlock--out':''),onClick:()=>{window.clicks=(window.clicks||0)+1}},
 e('div',{className:'ConvoHistory__messageWrapper '+(FLAT?'ConvoHistory__messageWrapper--withoutBubbles':'')},FLAT
 ?e('div',{className:'ConvoMessageWithoutBubble'},e('div',{className:'ConvoMessageWithoutBubble__avatar'},e(Ava,{id:m.authorId,size:36})),e('div',{className:'ConvoMessageWithoutBubble__wrapper'},e('div',{className:'ConvoMessageWithoutBubble__content'},e('div',null,e('a',{className:'ConvoMessageHeader__authorLink',style:{fontWeight:500,color:'var(--vkui--color_text_link)'}},names[m.authorId])),e('div',{className:'ConvoMessageWithoutBubble__text'},e('span',{className:'MessageText'},m.text)))))
 :e('div',{className:'ConvoMessage ConvoMessage--'+(m.isOut?'out':'in'),'data-cmid':m.cmid},e('div',{className:'ConvoMessage__background'}),e('div',{className:'ConvoMessage__content'},m.isOut?null:e('div',null,e('a',{className:'ConvoMessageHeader__authorLink',style:{fontWeight:500,color:'var(--vkui--color_text_link)'}},names[m.authorId])),e('div',{className:'ConvoMessage__text'},e('span',{className:'MessageText'},m.text))))))}
// хранилище и список чатов — в том же виде, что у ВК
const Ctx=React.createContext(null),subs=new Set(),now=Date.now(),node=(cmid,authorId,text,ago,isOut)=>({confirmed:[{kind:'Node',item:{kind:'Normal',cmid,authorId,chunks:text?[{kind:'Text',text}]:[],isOut:!!isOut,sentAt:now-ago*6e4}}]});
const usr=(id,firstName,lastName)=>[id,{kind:'User',id,firstName,lastName}];
const convo=(peerId,kind,minorSortId,history,x)=>[peerId,{kind,peerId,majorSortId:0,minorSortId,unreadCount:0,peerFlags:0,history,...x}];
const state={peers:new Map([usr(100,'Анна','Тестова'),usr(201,'Иван','Примеров'),usr(202,'Ольга','Образцова'),usr(203,'Борис','Макетов'),usr(204,'Яна','Пробная'),[P,{kind:'Chat',id:P,title:'Учебная беседа'}],[P+1,{kind:'Chat',id:P+1,title:'Поездка на выходные'}],[-300,{kind:'Group',id:-300,name:'Магазин «Образец»'}]]),
 convos:new Map([convo(0,'UserConvo',0,{confirmed:[]}),convo(P,'ChatConvo',90,node(10,201,'До связи',5),{majorSortId:16}),convo(203,'UserConvo',80,node(4,203,'Ты завтра придёшь? Мне нужно понять, сколько брать билетов',12),{unreadCount:2}),convo(201,'UserConvo',70,node(9,100,'Договорились',40,1)),convo(P+1,'ChatConvo',60,node(33,204,'Я за рулём, выезжаем в семь',95),{unreadCount:14}),convo(-300,'GroupConvo',50,node(2,-300,'Ваш заказ собран',300)),convo(204,'UserConvo',40,node(7,204,'Спасибо!',2000)),convo(202,'UserConvo',30,node(5,100,'',4000,1)),convo(205,'UserConvo',20,node(1,205,'из архива',9000),{peerFlags:1<<23})])};
window.vkState=state;window.vkFlags=()=>flags;window.poke=()=>subs.forEach(f=>f());
state.meta={resyncCount:0};state.organisers={filters:{all:{hasMore:false,boundaries:{}}}};
window.fill=n=>{window.extra=Array.from({length:n},(_,i)=>{state.peers.set(1000+i,{kind:'User',id:1000+i,firstName:'Чат',lastName:'№'+i});return convo(1000+i,'UserConvo',19-i/1e4,node(3,1000+i,'Сообщение '+i,9000+i))[1]});state.organisers.filters.all.hasMore=n>0};let lock=false;
const more=()=>{if(lock||!state.organisers.filters.all.hasMore)return;lock=true;setTimeout(()=>{lock=false;for(const c of window.extra.splice(0,20))state.convos.set(c.peerId,c);state.organisers.filters.all={hasMore:window.extra.length>0,boundaries:{n:window.extra.length}};poke()},window.pageMs||60)};
const flags={},router={push(r){(window.routes=window.routes||[]).push(r);if(r.kind==='ConvoRoute')window.opened=r.peerId}};const calls={callPeer(p,w,v){(window.called=window.called||[]).push([p,w,!!v])}};window.calls=calls;const store={featureFlags:flags,getState:()=>state,subscribe:f=>(subs.add(f),()=>subs.delete(f)),dispatch(a){if(a.type==='MoreIMItemsNeeded')return more();if(a.type!=='UserChangedConvo'){window.warm=a;return}(window.acts=window.acts||[]).push([a.userAction,a.peerId]);setTimeout(()=>{const bad=a.peerId===window.failPeer;if(a.peerId===window.floodPeer)fetch('https://api.vk.com/method/messages.deleteConversation?test_flood',{method:'POST'});if(a.userAction==='clear'&&!bad){const d=()=>{state.convos.delete(a.peerId);window.extra=(window.extra||[]).filter(c=>c.peerId!==a.peerId);poke()};if(window.lateClear){state.convos.get(a.peerId).minorSortId=0;setTimeout(d,window.lateClear)}else d()}if(a.userAction==='mark_read')state.convos.get(a.peerId).unreadCount=0;if(window.dropPeer!==a.peerId)a.uiCallback&&a.uiCallback(!bad);poke()},window.actMs||50)}},ttl=p=>{const x=state.peers.get(p);return x?x.title||x.name||x.firstName+' '+x.lastName:'id'+p};
function Item({convo:c,onMenu}){return e('div',{className:'ConvoListItemWrapper'},e('div',{className:'ConvoListItem ConvoListItem--click'+(c.peerId===P?' ConvoListItem--selected':''),'data-peer-id':c.peerId,onContextMenu:v=>{v.preventDefault();onMenu([v.clientX,v.clientY])}},e('div',{className:'ConvoListItem__avatar'},e(Ava,{id:c.peerId,size:48,on:c.peerId===203})),e('div',{className:'ConvoListItem__header'},e('span',{className:'ConvoTitle ConvoTitle--singleLine'},e('span',{className:'ConvoTitle__title'},ttl(c.peerId)))),e('div',{className:'ConvoListItem__message'},(c.history.confirmed[0].item.chunks||[]).map(x=>x.text).join('')||'Фотография'),c.unreadCount?e('div',{className:'ConvoListItem__icons'},e('div',{className:'ConvoListItem__icon'},c.unreadCount)):null))}
function Items({handleConvoClick}){const [m,setM]=React.useState(null),[,tick]=React.useState(0);React.useEffect(()=>store.subscribe(()=>tick(x=>x+1)),[]);return e(React.Fragment,null,[...state.convos.values()].filter(c=>c.history.confirmed.length&&!c.peerFlags).map(c=>e('div',{key:c.peerId,className:'VirtualScrollItem ConvoList__item'},e(Item,{convo:c,onMenu:setM}))),m&&ReactDOM.createPortal(e(Pop,{key:m.join(),at:m,close:()=>setM(null)}),document.querySelector('.MEAppConfig')))}
const api=(m,p)=>fetch('https://api.vk.com/method/'+m+'?v=5.2',{method:'POST',body:new URLSearchParams(p)}).then(r=>r.json());window.vkApi=api;
function App(){const [ms,set]=React.useState([]);window.setMs=set;window.ms=ms;
 React.useEffect(()=>{(async()=>{const r=await(await fetch('https://api.vk.com/method/messages.getHistory?v=5.2',{method:'POST'})).json();set(r.response.items.map(conv).sort((a,b)=>a.cmid-b.cmid));
  let ts=0;for(;;){const j=await(await fetch('https://api.vk.com/ruim${ME}?version=19&mode=682',{method:'POST',body:'act=a_check&ts='+ts})).json();ts=j.ts;
   for(const u of j.updates){const c=u[1];if((u[0]===10002||u[0]===10003?u[3]:u[0]===10004?u[4]:u[3])!==P)continue;if(u[0]===10002)set(x=>x.filter(m=>m.cmid!==c));
    if(u[0]===10004)set(x=>[...x,{kind:'Normal',cmid:c,peerId:P,authorId:+(u[7].from||ME),sentAt:u[5]*1000,isOut:!!(u[2]&2),text:un(u[6]),at:[],updatedAt:0}]);
    if(u[0]===10005)set(x=>x.map(m=>m.cmid===c?{...m,text:un(u[5]),updatedAt:u[10]}:m))}}})()},[]);
 return e(Ctx.Provider,{value:{router,calls}},e(Ctx.Provider,{value:store},e('svg',{style:{position:'absolute',width:0,height:0}},[36,48].map(n=>e('circle',{key:n,id:'mePeerFrame'+n,cx:n/2,cy:n/2,r:n/2}))),e('div',{className:'MEConfig MEAppConfig '+(FLAT?'MEAppConfig__withoutBubbles':''),style:{height:'100%'}},e('div',{className:'MEApp'},e('div',{className:'MEApp__mainPanel'},e('div',{className:'ConvoList'},e('div',{className:'ConvoList__header'},e('div',{className:'ConvoList__headerContent',style:{padding:'14px 12px',fontWeight:500}},'Мессенджер')),e('div',{className:'ConvoList__items'},e('div',{className:'ConvoList__itemsWrapper',style:{height:'100%',overflow:'auto'}},e('section',{className:'ConvoList__organiserSection'},e(Items,{handleConvoClick:p=>{window.opened=p}})))))),
  e('div',{className:'ConvoMain'},e('div',{className:'ConvoHeader'},e('div',{className:'ConvoHeader__info'},e('h2',{className:'ConvoTitle ConvoTitle--singleLine ConvoHeader__title',style:{margin:0,fontSize:14}},e('span',{className:'ConvoTitle__title'},'Учебная беседа')))),e('div',{className:'ConvoMain__themeWrapper'},e('div',{className:'ConvoMain__history'+(FLAT?' ConvoHistory--compact':'')},e('div',{className:'ConvoHistory__flow'},ms.map(m=>e('div',{key:m.cmid,className:'ConvoHistory__frameWrapper'},e(Msg,{message:m,peerId:P}))))),e('div',{className:'ConvoMain__composerWrapper'},e('div',{className:'ConvoMain__composer'},e('div',{className:'ConvoMain__composerContent'},e('div',{className:'ConvoComposer__inputPanel'},e('button',{className:'ConvoComposer__button'},'+'),e('div',{className:'ConvoComposer__inputWrapper',style:{flex:1}},e('div',{className:'ComposerInput'},e('span',{className:'ComposerInput__input',contentEditable:true,suppressContentEditableWarning:true,onPaste:x=>{x.preventDefault();window.pasted=1;document.execCommand('insertText',false,x.clipboardData.getData('text'))}})))))))))))))}
ReactDOM.createRoot(document.getElementById('reforged-root')).render(e(App));
</script></body></html>`;


const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const url = 'https://vk.com/im/convo/' + P;
// Открывает «ВК» со скриптом. push — события ВК, sent — что ушло на сервер, store — история на сервере
async function open(b, { flat = true, width = 1500, height = 950, scale = 1 } = {}) {
  const store = structuredClone(db), q = [], errs = [], sent = [];
  let ts = 1, wake = null;
  const push = (...u) => { q.push(...u); wake && wake(); };
  const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: scale });
  await ctx.addInitScript(script);
  await ctx.route('**/*', async r => {
    const u = r.request().url(), H = { 'access-control-allow-origin': '*' };
    if (u.includes('/ruim')) {
      if (!q.length) await new Promise(k => { wake = k; setTimeout(k, 1500); });
      return r.fulfill({ json: { ts: ++ts, pts: 1, updates: q.splice(0) }, headers: H }).catch(() => {});
    }
    if (u.includes('/method/messages.getHistory')) return r.fulfill({ json: { response: { count: 10, items: [...store].reverse(), profiles: users, conversations: [{ peer: { id: P, type: 'chat' }, chat_settings: { title: 'Учебная беседа' } }] } }, headers: H });
    if (u.includes('/method/batch.call') && /"test":/.test(r.request().postData() || '')) { const j = JSON.parse(r.request().postData()); return r.fulfill({ json: { responses: j.requests.map(x => ({ id: x.id, body: j.test })) }, headers: H }); }
    if (u.includes('test_flood')) return r.fulfill({ json: { error: { error_code: 9, error_msg: 'Flood control' } }, headers: H });
    if (u.includes('/method/')) { sent.push([/method\/([\w.]+)/.exec(u)[1], Object.fromEntries(new URLSearchParams(r.request().postData() || ''))]); return r.fulfill({ json: { response: 1 }, headers: H }); }
    if (u.includes('pic.test')) return r.fulfill({ body: png, contentType: 'image/png' });
    if (/\.mp4/.test(u)) {
      const id = /(\d+)(?:-720)?\.mp4/.exec(u)[1], f = [path.join(root, 'walls', id + '.mp4'), VID && path.join(VID, id + '.mp4'), path.join(root, 'walls/919073.mp4')].find(x => x && fs.existsSync(x));
      return r.fulfill({ body: fs.readFileSync(f), contentType: 'video/mp4', headers: H });
    }
    if (r.request().resourceType() === 'document') return r.fulfill({ body: page(flat), contentType: 'text/html; charset=utf-8' });
    return r.fulfill({ status: 204, body: '' });
  });
  ctx.setDefaultTimeout(5000);
  const p = await ctx.newPage();
  // Firefox так сообщает об оборванных при обновлении запросах самой страницы
  p.on('pageerror', e => { if (!/^NetworkError when attempting/.test(e.message)) errs.push(e.message); });
  p.on('console', m => { if (/VERDICT|React|removeChild/.test(m.text())) errs.push(m.text()); });
  const go = async () => { await p.goto(url); await p.waitForSelector('article'); await p.waitForTimeout(700); };
  await go();
  return { ctx, p, push, sent, store, errs, go };
}
module.exports = { open, png, P, ME };
