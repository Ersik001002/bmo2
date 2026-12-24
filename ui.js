/* ---------- переводчик, темы, режим чтения, язык всего приложения ---------- */
const gtxMemory=(()=>{try{return new Map(JSON.parse(localStorage.getItem('bmoo_trmem')||'[]'))}catch(e){return new Map()}})();
async function gtx(text,to,from='auto'){
  const k=from+'>'+to+'>'+text;if(gtxMemory.has(k))return gtxMemory.get(k);
  if(!navigator.onLine)throw Error('Нет интернета: новый перевод не получить, смотри в словаре');
  const res=await gtxNet(text,to,from);
  if(k.length<2000){gtxMemory.set(k,res);while(gtxMemory.size>300)gtxMemory.delete(gtxMemory.keys().next().value);
    try{localStorage.setItem('bmoo_trmem',JSON.stringify([...gtxMemory]))}catch(e){gtxMemory.clear();localStorage.setItem('bmoo_trmem','[]')}}
  return res}
async function gtxNet(text,to,from){ // бесплатный сервис Google Переводчика, без ключа
  const r=await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&dt=bd&dt=rm&sl='+from+'&tl='+to,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'q='+encodeURIComponent(text),signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error('Переводчик не ответил, проверь интернет');const j=await r.json();
  return{text:(j[0]||[]).map(x=>x[0]||'').join(''),from:j[2],roman:(j[0]||[]).map(x=>x[2]||x[3]||'').join(''),dict:j[1]||[]};
}
const googleTranslate=async(t,to)=>(await gtx(t,to)).text;
const freeBefore=typeof freeTranslate==='function'?freeTranslate:null;
translate=async(t,to)=>{try{return await googleTranslate(t,to)}catch(e){if(freeBefore)return freeBefore(t,to);throw e}};
let trFrom='auto';
translatorUI=function(win){ // переводит, пока печатаешь
  const d=win.document,q=id=>d.getElementById(id);let out='',det='',timer=null,n=0;
  const opts=(sel,auto)=>(auto?`<option value="auto">Определить язык</option>`:'')+LANGS.map(([c,name])=>`<option value="${c}" ${c===sel?'selected':''}>${name}</option>`).join('');
  q('tr').innerHTML=`<div class="trbar"><select id="from" aria-label="С какого языка">${opts(trFrom,true)}</select><button id="sw2" aria-label="Поменять местами">⇄</button><select id="to" aria-label="На какой язык">${opts(trCode)}</select></div>
  <div class="chips mt">${['ru','en','kk','ko','tr','zh'].map(c=>`<button data-to="${c}">${langName(c)}</button>`).join('')}</div>
  <div class="trgrid mt"><div class="box"><textarea id="src" placeholder="Напиши или вставь текст. Фото можно вставить через Ctrl+V"></textarea><div class="row"><button data-a="say1">[[sound]]</button><button data-a="mic">[[mic]]</button><label class="btn">[[clip]] Файл или фото<input type="file" id="fl" hidden accept="image/*,.pdf,.docx,.pptx,.txt,.srt"></label><button data-a="clear">[[close]]</button></div></div>
  <div class="box"><div id="out" class="trout mute">Перевод появится здесь</div><div class="small mute" id="rom"></div><div class="row mt"><button data-a="say2">[[sound]]</button><button data-a="copy">Копировать</button><button data-a="dl">Скачать</button><button data-a="save" class="go">В мои слова</button></div></div></div>
  <div id="vars" class="mt"></div><div id="hist" class="mt"></div>`;
  const hist=()=>{q('hist').innerHTML=(S.hist||[]).length?'<h2>Недавние</h2><div class="wlist">'+S.hist.map((h,i)=>`<button class="item" data-h="${i}"><span><b>${esc(h[0])}</b><small>${esc(h[1])}</small></span></button>`).join('')+'</div>':''};
  const show=(t)=>{out=t;q('out').textContent=t||'Перевод появится здесь';q('out').classList.toggle('mute',!t)};
  async function go(){const t=q('src').value.trim(),my=++n;if(!t){show('');q('vars').innerHTML=q('rom').textContent='';return}
    try{const r=await gtx(t,trCode,trFrom);if(my!==n)return;det=r.from;show(r.text);q('rom').textContent=r.roman||'';
      q('vars').innerHTML=r.dict.map(p=>`<div class="box mt"><b>${esc(p[0])}</b>${(p[2]||[]).slice(0,6).map(x=>`<p><b>${esc(x[0])}</b> <span class="mute">${esc((x[1]||[]).join(', '))}</span></p>`).join('')}</div>`).join('');
      clearTimeout(q('out').t);q('out').t=setTimeout(()=>{if(my===n&&t.length<120){S.hist=[[t,r.text],...(S.hist||[]).filter(h=>h[0]!==t)].slice(0,8);save();hist()}},2500)
    }catch(e){try{if(my===n)show(await translate(t,trCode))}catch(x){show('');toast(e.message)}}}
  const later=()=>{clearTimeout(timer);timer=setTimeout(go,350)};
  q('src').oninput=later;q('from').onchange=e=>{trFrom=e.target.value;go()};q('to').onchange=e=>{trCode=e.target.value;go()};
  const file=async f=>{if(!f)return;show('Читаю файл…');try{const p=await filePart(f);show(p.text?await translate(p.text,trCode):await ai([p],{system:trPrompt(langName(trCode)),fast:true}))}catch(e){show('');toast(e.message)}};
  q('fl').onchange=()=>file(q('fl').files[0]);q('src').onpaste=e=>{const f=[...e.clipboardData.files][0];if(f){e.preventDefault();file(f)}};
  q('tr').onclick=e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.to){trCode=q('to').value=b.dataset.to;return go()}
    if(b.dataset.h!==undefined){q('src').value=S.hist[b.dataset.h][0];return go()}
    if(b.id==='sw2'){const a=trFrom==='auto'?(det||'en'):trFrom;trFrom=trCode;trCode=LANGS.some(x=>x[0]===a)?a:'en';q('from').value=trFrom;q('to').value=trCode;if(out)q('src').value=out;return go()}
    const a=b.dataset.a;
    if(a==='say1')say(q('src').value);if(a==='say2')say(out);if(a==='clear'){q('src').value='';go()}
    if(a==='copy')win.navigator.clipboard.writeText(out).then(()=>toast('Скопировано'));if(a==='dl')download('translation.txt',out);
    if(a==='save'){const t=q('src').value.trim();if(!t||!out||t.length>60)return toast('Добавить можно слово или короткую фразу');const en=trCode===(window.TARGET||'en');S.my.push(en?[out,t]:[t,out]);save();toast('Добавлено в «Мои»')}
    if(a==='mic'){const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return toast('Голосовой ввод тут не поддерживается');const r=new R();r.lang=trFrom==='auto'?'ru-RU':trFrom;r.interimResults=true;r.onresult=x=>{q('src').value=[...x.results].map(y=>y[0].transcript).join(' ');later()};r.start();toast('Говори')}};
  hist();
};

/* ---------- темы и режим чтения ---------- */
const THEME_LIST={dark:'Тёмная',light:'Светлая',sepia:'Тёплая для чтения',ocean:'Океан',berry:'Ягодная',bmo:'BMO мятная'};
function applyLook(){document.documentElement.dataset.theme=S.theme||'dark';document.body.classList.toggle('reading',!!S.reading);document.documentElement.style.setProperty('--fs',(S.fs||100)/100);
  document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  let x=$('#unread');if(!x){x=document.createElement('button');x.id='unread';x.textContent='Выйти из режима чтения';x.onclick=()=>{S.reading=false;save();applyLook()};document.body.append(x)}x.hidden=!S.reading}

/* ---------- язык приложения: всё русское переводится на выбранный, английское и корейское остаётся ---------- */
const UI=S.ui||'ru';
const trKey='tr_'+UI;
let trCache={};try{trCache=JSON.parse(localStorage.getItem(trKey)||'{}')}catch(e){}
window.trCacheGet=k=>trCache[String(k).replace(/\s+/g,' ').trim()];
const queueT=new Map();let flushT=null;
const needs=t=>/[а-яё]/i.test(t);
function want(text,apply){const k=text.replace(/\s+/g,' ').trim();if(!k||!needs(k))return;
  if(trCache[k]!==undefined)return apply(text.replace(text.trim(),trCache[k]));
  if(!queueT.has(k))queueT.set(k,[]);queueT.get(k).push(v=>apply(text.replace(text.trim(),v)));clearTimeout(flushT);flushT=setTimeout(flush,60)}
async function flush(){
  const keys=[...queueT.keys()];if(!keys.length)return;const jobs=new Map(queueT);queueT.clear();
  const packs=[[]];let len=0;for(const k of keys){if(len+k.length>1500&&packs.at(-1).length){packs.push([]);len=0}packs.at(-1).push(k);len+=k.length+1}
  await Promise.all(packs.map(async p=>{try{let r=(await gtx(p.join('\n'),UI,'ru')).text.split('\n');
      if(r.length!==p.length)r=await Promise.all(p.map(async k=>(await gtx(k,UI,'ru')).text));
      p.forEach((k,i)=>{trCache[k]=r[i].trim();jobs.get(k).forEach(f=>f(trCache[k]))})}catch(e){toast('Переводчик Google сейчас не отвечает, язык интерфейса переведётся позже')}}));
  try{localStorage.setItem(trKey,JSON.stringify(trCache))}catch(e){trCache={}}
}
const SKIP='.msg,textarea,script,style,[translate=no]';
function trTree(root){
  if(root.nodeType===3){const el=root.parentElement;if(!el||el.closest(SKIP)||root._tr===root.nodeValue)return;
    if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.setAttribute('value',el.textContent);
    return want(root.nodeValue,v=>{root._tr=v;root.nodeValue=v})}
  if(root.nodeType!==1||root.closest(SKIP)&&root.tagName!=='TEXTAREA')return;
  [root,...root.querySelectorAll('[placeholder]')].forEach(el=>{if(el.placeholder&&el._ph!==el.placeholder)want(el.placeholder,v=>{el._ph=v;el.placeholder=v})});
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),list=[];while(w.nextNode())list.push(w.currentNode);list.forEach(trTree);
}
if(UI!=='ru'){document.documentElement.lang=UI;if(['ar','he','fa','ur'].includes(UI))document.documentElement.dir='rtl';
  new MutationObserver(m=>m.forEach(x=>{if(x.type==='characterData')trTree(x.target);else x.addedNodes.forEach(trTree)})).observe(document.body,{childList:true,subtree:true,characterData:true})}

/* ---------- настройки: что учить, язык, тема, чтение ---------- */
const settingsBefore=V.settings;
V.settings=()=>{const b=settingsBefore();return{html:`<h1>Настройки</h1>
  <h2>Значки: выбери вариант</h2><div class="iconpick">${[['bmo','С BMO'],['flat','Цветные, в стиле приложения'],['line','Простые']].map(([k,n])=>`<button data-ics="${k}" class="${k===(S.icons||'bmo')?'on':''}"><span class="smp ${k}">${[['timer','clock'],['journal','note'],['exam','test']].map(([p,g])=>k==='bmo'?`<img src="bmoo/ic_${p}.webp" alt="">`:`<i class="tone-${p}">${ic(g)}</i>`).join('')}</span><b>${n}</b></button>`).join('')}</div>
  <h2>Что я учу</h2><div class="chips"><button data-tg="en" class="${window.TARGET!=='ko'?'on':''}">English</button><button data-tg="ko" class="${window.TARGET==='ko'?'on':''}">한국어, корейский</button></div><p class="mute small mt">У каждого языка свои уроки, видео, слова и календарь занятий.</p>
  <h2>Язык приложения</h2><select id="ui">${LANGS.map(([c,n])=>{let own=n;try{own=new Intl.DisplayNames([c],{type:'language'}).of(c)}catch(e){}return`<option translate="no" value="${c}" ${c===(S.ui||'ru')?'selected':''}>${esc(own)}${own!==n?' · '+esc(n):''}</option>`}).join('')}</select><p class="mute small mt">Меню, объяснения и переводы слов переводятся через Google Переводчик: нужен интернет при первом открытии, дальше берётся из памяти. BMO отвечает на языке твоего сообщения.</p>
  <h2>BMO: голос, характер и настроение</h2>
  <div class="row"><label class="row">Характер <select id="bmode">${Object.entries(MODES).map(([k,v])=>`<option value="${k}" ${k===S.mode?'selected':''}>${v[0]}</option>`).join('')}</select></label>
  <label class="row">Настроение <select id="bmood">${Object.entries(MOODS).map(([k,v])=>`<option value="${k}" ${k===S.mood?'selected':''}>${v[0].replace(/^Настроение:\s*/,'')}</option>`).join('')}</select></label></div>
  <div class="row mt"><label class="row">Ситуация разговора <select id="sc">${SCENES.map(x=>`<option ${x===scene?'selected':''}>${x}</option>`).join('')}</select></label>
  <label class="row">Объясняет на <input class="short" id="lg" list="langs" value="${S.lang==='auto'?'':esc(S.lang)}" placeholder="как пишу" size="10"></label>${langList}</div>
  <div class="row mt voices">${voiceBox()}</div>
  <div class="row mt"><label class="row"><input type="checkbox" id="sw" class="short" ${S.swear?'checked':''}> Можно сленг и маты (18+)</label></div>
  <h2>Тема</h2><div class="chips">${Object.entries(THEME_LIST).map(([k,n])=>`<button data-th2="${k}" class="${k===(S.theme||'dark')?'on':''}">${n}</button>`).join('')}</div>
  <h2>Чтение</h2><div class="row"><button id="rd">[[book]] Режим чтения</button><label class="row">Размер текста <input class="short" type="range" id="fs" min="85" max="140" step="5" value="${S.fs||100}"></label></div>`+b.html.replace(/<h1>[^<]*<\/h1>/,''),
  init(r){b.init(r);voiceWire();
    $('#bmode').onchange=e=>{S.mode=e.target.value;save()};$('#bmood').onchange=e=>{S.mood=e.target.value;randomMood='';save()};
    $('#sc').onchange=e=>{scene=S.scene=e.target.value;save()};$('#lg').onchange=e=>{S.lang=e.target.value.trim()||'auto';save()};$('#sw').onchange=e=>{S.swear=e.target.checked;save()};
    $$('[data-ics]').forEach(x=>x.onclick=()=>{S.icons=x.dataset.ics;save();render()});
    $('#ui').onchange=e=>{S.ui=e.target.value;save();location.reload()};
    $$('[data-tg]').forEach(x=>x.onclick=()=>{if((window.TARGET||'en')===x.dataset.tg)return;localStorage.setItem('bmoo_target',x.dataset.tg);location.hash='home';location.reload()});
    $$('[data-th2]').forEach(x=>x.onclick=()=>{S.theme=x.dataset.th2;save();applyLook();$$('[data-th2]').forEach(y=>y.classList.toggle('on',y===x))});
    $('#rd').onclick=()=>{S.reading=true;save();applyLook();location.hash='lessons'};$('#fs').oninput=e=>{S.fs=+e.target.value;save();applyLook()}}}};
['lessons','dialogs','materials'].forEach(id=>{const base=V[id];V[id]=()=>{const b=base();return{html:'<button class="readbtn" data-read>[[book]] Режим чтения</button>'+b.html,init(r){b.init?.(r);$$('[data-read]').forEach(x=>x.onclick=()=>{S.reading=true;save();applyLook()})}}}});
applyLook();
