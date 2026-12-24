/* ---------- удобный словарь: поиск, примеры, важные слова, темы, метод складывания листа ---------- */
const trim2=r=>String(r||'').split(/;\s*|,\s*/).filter(Boolean).slice(0,3).join(', ');
const pairsOf=s=>s.split(';').map(x=>x.split('='));
if(window.TARGET!=='ko'){ // проверенные переводы главных слов ставим и в большой словарь
  Object.values(CORE).forEach(s=>pairsOf(s).forEach(([e,r])=>{const d=byWord.get(e)||byWord.get(e.toLowerCase());if(d)d[2]=r}))}
// все темы: картиночные из прежних, важные группы, большие тематические и фразы
const TH={};
const addTheme=(name,list)=>{const have=new Set((TH[name]||[]).map(x=>x[0]));TH[name]=(TH[name]||[]).concat(list.filter(x=>x[0]&&x[1]&&!have.has(x[0])))};
Object.entries(TOPIC_WORDS).forEach(([n,s])=>addTheme(n,[...new Set(s.split(' '))].map(w=>[w,trim2(byWord.get(w)?.[2])])));
if(window.TARGET!=='ko')addTheme('Фразовые глаголы',pairsOf(PHRASAL));
Object.keys(THEMES).forEach(k=>addTheme(k,themeWords(k).map(x=>[x[0],x[1]])));
delete TH[''];Object.keys(TH).forEach(k=>{if(!TH[k].length)delete TH[k]});
const CORE_TH={};Object.entries({...CORE,...SURVIVAL}).forEach(([n,s])=>CORE_TH[n]=pairsOf(s));
const beforeDeck=deckWords;
deckWords=d=>(CORE_TH[d]||TH[d]||beforeDeck(d)).map(x=>[x[0],x[1]]);
allWords=()=>{const m=new Map();DICT.forEach(([e,,r])=>{if(S.srs[e])m.set(e,[e,r])});[...Object.values(TH),...Object.values(CORE_TH),S.my].forEach(l=>l.forEach(([e,r])=>m.set(e,[e,r])));Object.keys(WORDS).forEach(k=>parse(WORDS[k]).forEach(([e,r])=>m.set(e,[e,r])));return[...m.values()]};

const exOf=w=>{const ids=EXI[w]||EXI[String(w).toLowerCase()]||[];return ids.map(i=>EXS[i])};
const exHtml=w=>{const list=exOf(w);return(list.length?list.map(([e,r])=>`<div class="ex1"><button class="sp" data-say="${esc(e)}" aria-label="Произнести">[[sound]]</button><div><div>${esc(e)}</div><small>${esc(r)}</small></div></div>`).join(''):'<p class="mute small">Готовых примеров для этого слова нет.</p>')+`<button class="small" data-more="${esc(w)}">[[spark]] Ещё примеры и объяснение от BMO</button><div class="pre mt"></div>`};
const row=(e,r,ipa='')=>`<div class="wrow" data-e="${esc(e)}"><div class="whead"><button class="sp" data-say="${esc(e)}" aria-label="Произнести">[[sound]]</button><button class="wmain" data-open="${esc(e)}"><b>${esc(e)}</b>${ipa?`<i>${esc(ipa)}</i>`:''}<span>${esc(r)}</span></button><button class="sp ${S.my.some(x=>x[0]===e)?'on':''}" data-add="${esc(e)}" data-r="${esc(r)}" aria-label="В мои слова">${S.my.some(x=>x[0]===e)?'[[check]]':'+'}</button></div><div class="wmore" hidden></div></div>`;
function wordClicks(e){
  const t=e.target.closest('button');if(!t)return;
  if(t.dataset.say)return say(t.dataset.say);
  if(t.dataset.open!==undefined){const box=t.closest('.wrow').querySelector('.wmore');if(box.hidden){box.innerHTML=exHtml(t.dataset.open);box.hidden=false;say(t.dataset.open)}else box.hidden=true;return}
  if(t.dataset.add!==undefined){const w=t.dataset.add;if(!S.my.some(x=>x[0]===w)){S.my.push([w,t.dataset.r]);save()}t.classList.add('on');t.innerHTML='[[check]]';return toast('Добавлено в «Мои»')}
  if(t.dataset.more!==undefined){const out=t.nextElementSibling;run(t,async()=>{out.textContent=await ai([{text:`${TGT.name} word or phrase: "${t.dataset.more}". Explain in ${UILANG()}: meanings, collocations, 5 examples with translation for level ${S.level}, one memory trick. Plain text, no emoji.`}],{fast:true})})}
}
wordCard=(w,fallback)=>{const d=wordInfo(w),ru=d?.[2]||fallback||'';let m=$('#modal');if(!m){m=document.createElement('div');m.id='modal';document.body.append(m)}
  m.innerHTML=`<div class="sheet"><button class="x" aria-label="Закрыть">[[close]]</button><div class="w">${esc(w)}</div><div class="mute">${d?.[1]?'['+esc(d[1])+']':''}</div><p>${esc(ru)||'В словаре нет, спроси в переводчике.'}</p><div class="wp"></div><div class="row mt" style="justify-content:center"><button data-say="${esc(w)}">[[sound]] Произнести</button><button data-add="${esc(w)}" data-r="${esc(ru||w)}" class="go">В мои слова</button></div><div class="mt exbox">${exHtml(w)}</div></div>`;
  m.hidden=false;picture(w,$('.wp',m));m.onclick=e=>{if(e.target===m||e.target.closest('.x'))return m.hidden=true;wordClicks(e)}};

let dq='',shown=60,setName='';
const dictPage=()=>({html:`<input id="find" type="search" class="bigfind" placeholder="Слово по-${window.TARGET==='ko'?'корейски':'английски'} или по-русски" autocomplete="off" value="${esc(dq)}">
  <div class="chips mt">${['',...Object.keys(RANGES)].map(l=>`<button data-lv="${l}" class="${l===dictLevel?'on':''}">${l||'Все уровни'}</button>`).join('')}</div>
  <p class="mute small mt">${DICT.length} слов, работает без интернета. Нажми на слово, чтобы увидеть примеры. Уровни примерные.</p><div id="found" class="wlist"></div><button id="moreb" class="mt">Показать ещё</button>`,
  init(){const[from,to]=RANGES[dictLevel]||[0,DICT.length],pool=DICT.slice(from,to);
    const show=()=>{const s=dq.trim().toLowerCase();let hit=pool;
      if(s){const ru=/[а-яё]/.test(s);const starts=d=>ru?String(d[2]).toLowerCase().split(/[;,]\s*/).some(x=>x.startsWith(s)):d[0].toLowerCase().startsWith(s);
        const exact=d=>ru?String(d[2]).toLowerCase().split(/[;,]\s*/).includes(s):d[0].toLowerCase()===s;
        hit=pool.filter(starts);hit.sort((a,b)=>exact(b)-exact(a))}
      $('#found').innerHTML=hit.slice(0,shown).map(d=>row(d[0],d[2],d[1])).join('')||'<p class="mute">Такого слова в словаре нет. Открой переводчик.</p>';$('#moreb').hidden=hit.length<=shown};
    $('#find').oninput=e=>{dq=e.target.value;shown=60;show()};$('#moreb').onclick=()=>{shown+=60;show()};
    $$('[data-lv]').forEach(b=>b.onclick=()=>{dictLevel=b.dataset.lv;shown=60;render()});show()}});

const setPage=(groups,extra='')=>({html:extra+(setName&&groups[setName]?`<div class="row"><button id="bk">[[back]] Назад</button><h2 style="margin:0;flex:1">${esc(setName)}</h2><button class="go" id="tr1">Учить этот набор</button><button id="fo1">Сложить лист</button></div><div class="wlist mt">${groups[setName].map(([e,r])=>row(e,r,byWord.get(e)?.[1])).join('')}</div>`
  :`<div class="tiles">${Object.entries(groups).map(([k,l])=>`<button class="tile" data-set="${esc(k)}"><span class="em" data-pic="${esc(l[0][0])}">${esc(k[0])}</span><b>${esc(k)}</b><small>${l.length} слов</small></button>`).join('')}</div>`),
  init(){lazyPics();$$('[data-set]').forEach(b=>b.onclick=()=>{setName=b.dataset.set;render()});if($('#bk'))$('#bk').onclick=()=>{setName='';render()};
    if($('#tr1'))$('#tr1').onclick=()=>{deck=setName;wtab='learn';render()};if($('#fo1'))$('#fo1').onclick=()=>{fold=null;foldSet=setName;wtab='fold';render()}}});
const corePage=()=>{const tops={'Топ 100 слов':100,'Топ 300 слов':300,'Топ 1000 слов':1000},g={...CORE_TH};Object.entries(tops).forEach(([k,n])=>g[k]=DICT.slice(0,n).map(([e,,r])=>[e,trim2(r)]));
  return setPage(g,setName?'':'<p class="mb">Начни отсюда: без этих слов и фраз разговора не будет.</p>')};

/* ---------- метод складывания листа: 8 столбиков, виден только предыдущий ---------- */
let fold=null,foldSet='';
const normEn=s=>String(s).toLowerCase().replace(/[^\p{L}\p{N} ]/gu,'').replace(/\s+/g,' ').trim();
const okAnswer=(ans,word,toRu)=>{const a=normEn(ans).replace(/ё/g,'е');if(!a)return false;if(!toRu)return a===normEn(word);
  if(window.trCacheGet){const t=window.trCacheGet(word);if(t&&t!==word)word=word+', '+t}
  return String(word).toLowerCase().replace(/ё/g,'е').split(/[;,\/]\s*/).map(x=>normEn(x.replace(/\(.*?\)/g,''))).some(v=>v&&(v===a||(a.length>3&&v.startsWith(a.slice(0,-1)))))};
const foldPage=()=>{
  const sets=[...Object.keys(CORE_TH),...Object.keys(TH),...Object.keys(RANGES).map(l=>'lv:'+l),'Мои'];if(!sets.includes(foldSet))foldSet=sets[0];
  if(!fold)return{html:`<div class="box"><p>Лист складывают на 8 столбиков. Пишешь английское слово, рядом перевод, загибаешь первый столбик и по переводу вспоминаешь английское, потом снова перевод, и так восемь раз. Видишь всегда только предыдущий столбик.</p>
    <div class="row mt"><label class="row">Набор <select id="fs">${sets.map(n=>`<option value="${esc(n)}" ${n===foldSet?'selected':''}>${n.startsWith('lv:')?'Словарь, уровень '+n.slice(3):esc(n)}</option>`).join('')}</select></label><label class="row">Слов <select id="fn"><option>7</option><option selected>12</option><option>20</option><option>30</option></select></label></div>
    <div class="row mt"><button class="go" id="fgo">Начать на экране</button><button id="fpr">Распечатать лист</button></div></div>`,
    init(){const take=()=>{const l=deckWords(foldSet),fresh=l.filter(x=>!(S.srs[x[0]]?.iv>=21));return(fresh.length?fresh:l).slice(0,+$('#fn').value)};
      $('#fs').onchange=e=>foldSet=e.target.value;$('#fgo').onclick=()=>{fold={w:take(),col:0,bad:new Set(),res:null};render()};
      $('#fpr').onclick=()=>{const w=take();let p=$('#print');if(!p){p=document.createElement('div');p.id='print';document.body.append(p)}
        p.innerHTML=`<p>BMO, метод складывания листа. Заполняй столбики по очереди и загибай предыдущие.</p><table><tr>${[1,2,3,4,5,6,7,8].map(i=>`<th>${i}. ${i%2?'слово':'перевод'}</th>`).join('')}</tr>${w.map(([e])=>`<tr><td>${esc(e)}</td>${'<td></td>'.repeat(7)}</tr>`).join('')}</table>`;window.print()}}};
  const{w,col}=fold,toRu=col%2===1; // столбик 0: переписать слово, 1: перевод, 2: слово…
  if(col>=8){const good=w.filter(x=>!fold.bad.has(x[0]));return{html:`<div class="box card"><div class="w">Лист заполнен</div><div>Без ошибок: ${good.length} из ${w.length}</div>${fold.bad.size?`<div class="mute">Повтори: ${[...fold.bad].map(esc).join(', ')}</div>`:''}<div class="row" style="justify-content:center"><button class="go" id="fag">Ещё лист</button></div></div>`,init(){$('#fag').onclick=()=>{fold=null;render()}}}}
  const prev=col===0?0:(col-1)%2;
  return{html:`<div class="row"><b style="flex:1">Столбик ${col+1} из 8: ${col===0?'перепиши слово':toRu?'напиши перевод':'напиши слово'}</b><button id="fx">Закончить</button></div>
    <div class="folds mt">${[0,1,2,3,4,5,6,7].map(i=>`<i class="${i<col?'done':i===col?'now':''}"></i>`).join('')}</div>
    <div class="foldsheet mt">${w.map(([e,r],i)=>{const see=prev?r:e,res=fold.res?.[i];return`<div class="frow ${res===undefined?'':res?'ok':'bad'}"><span>${esc(see)}</span><input data-i="${i}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(fold.vals?.[i]||'')}" ${fold.res?'disabled':''}>${res===false?`<small>${esc(toRu?r:e)}</small><button class="small" data-fine="${i}">Я прав(а)</button>`:''}</div>`}).join('')}</div>
    <div class="row mt"><button class="go" id="fck">${fold.res?(col===7?'Закончить лист':'Загнуть и дальше'):'Проверить'}</button></div>`,
  init(){const inputs=$$('.foldsheet input');if(!fold.res)inputs[0]?.focus();
    inputs.forEach((x,i)=>x.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();inputs[i+1]?inputs[i+1].focus():$('#fck').click()}});
    $('#fx').onclick=()=>{fold=null;render()};
    $$('[data-fine]').forEach(b=>b.onclick=()=>{fold.res[+b.dataset.fine]=true;render()});
    $('#fck').onclick=()=>{if(!fold.res){fold.vals=inputs.map(x=>x.value);fold.res=w.map(([e,r],i)=>okAnswer(fold.vals[i],toRu?r:e,toRu));render();return}
      w.forEach(([e],i)=>{if(!fold.res[i])fold.bad.add(e)});today().words+=w.length;fold.col++;fold.res=fold.vals=null;
      if(fold.col>=8){w.forEach(([e])=>grade(e,fold.bad.has(e)?0:2))}save();render();scrollTo(0,0)}}};
};

wtab='dict';
V.words=()=>{const views={dict:['[[book]] Словарь',dictPage],core:['[[aim]] Важные',corePage],themes:['[[image]] Темы',()=>setPage(TH)],learn:['[[repeat]] Учить',learnView],fold:['[[test]] Лист',foldPage]},v=(views[wtab]||views.dict)[1]();
  return{html:`<h1>Слова</h1><div class="chips mt">${Object.entries(views).map(([k,[n]])=>`<button data-wt="${k}" class="${k===wtab?'on':''}">${n}</button>`).join('')}</div><div class="mt" id="wv">${v.html}</div>
  <details class="box mt"><summary>Добавить своё слово</summary><div class="row mt"><input class="short" id="we" placeholder="${TGT.name==='Korean'?'한국어':'English'}"><input class="short" id="wr" placeholder="Перевод"><button id="wa">Добавить</button><button id="wai">[[spark]] 15 слов от ИИ</button></div></details>`,
  init(){$$('[data-wt]').forEach(b=>b.onclick=()=>{wtab=b.dataset.wt;setName='';render()});v.init();$('#wv').addEventListener('click',wordClicks);
    $('#wa').onclick=()=>{const e=$('#we').value.trim(),ru=$('#wr').value.trim();if(!e||!ru)return toast('Заполни оба поля');S.my.push([e,ru]);save();deck='Мои';wtab='learn';render()};
    $('#wai').onclick=e=>aiWords(e.target.closest('button'))}}};
