/* ---------- слова: учить, темы с картинками, словарь на 10000 ---------- */
let themeWords=k=>THEMES[k].split(';').map(s=>{const p=s.split(' '),i=p.findIndex(w=>/[а-яё]/i.test(w));return[p.slice(0,i).join(' '),p.slice(i).join(' '),1]});
const byWord=new Map(DICT.map(d=>[d[0],d]));
// уровни примерные: чем реже слово в языке, тем выше уровень
const RANGES={A1:[0,800],A2:[800,1800],B1:[1800,3300],B2:[3300,5500],C1:[5500,DICT.length]};
let dictLevel='';
const baseDeck=deckWords,baseAll=allWords;
deckWords=d=>d.startsWith('lv:')?DICT.slice(...RANGES[d.slice(3)]).map(([e,,r])=>[e,r]):d.startsWith('top:')?DICT.slice(+d.slice(4)*100,+d.slice(4)*100+100).map(([e,,r])=>[e,r]):THEMES[d]?themeWords(d):baseDeck(d);
allWords=()=>{const m=new Map();DICT.forEach(([e,,r])=>{if(S.srs[e])m.set(e,[e,r])});Object.keys(THEMES).forEach(k=>themeWords(k).forEach(([e,r])=>m.set(e,[e,r])));baseAll().forEach(([e,r])=>m.set(e,[e,r]));return[...m.values()]};
// картинка слова из Википедии подгружается, когда плитка видна; без интернета остаётся буква
function lazyPics(){const seen=new IntersectionObserver(list=>list.forEach(async x=>{if(!x.isIntersecting)return;seen.unobserve(x.target);const el=x.target;
  try{const j=await (await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(el.dataset.pic))).json();if(j.thumbnail&&el.isConnected){el.textContent='';el.style.backgroundImage=`url("${j.thumbnail.source}")`}}catch(e){}}));
  $$('[data-pic]').forEach(e=>seen.observe(e))}
let wtab='learn',topPage=0;
const wordInfo=w=>byWord.get(w.toLowerCase());
async function picture(word,el){try{const r=await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(word));const j=await r.json();if(j.thumbnail&&el.isConnected)el.innerHTML=`<img src="${esc(j.thumbnail.source)}" alt="" class="pic"><div class="mute small">Картинка из Википедии: ${esc(j.title)}</div>`}catch(e){}}
let wordCard=function(w,fallback){
  const d=wordInfo(w),ru=d?.[2]||fallback||'',ipa=d?.[1]||'';
  let m=$('#modal');if(!m){m=document.createElement('div');m.id='modal';document.body.append(m)}
  m.innerHTML=`<div class="sheet"><button class="x" aria-label="Закрыть">[[close]]</button><div class="w">${esc(w)}</div><div class="mute">${ipa?'['+esc(ipa)+']':''}</div><p>${esc(ru)||'В словаре нет. Спроси у переводчика.'}</p><div class="wp"></div><div class="row mt" style="justify-content:center"><button data-a="say">[[sound]] Произнести</button><button data-a="slow">[[slow]] Медленно</button><button data-a="add" class="go">В мои слова</button><button data-a="ex">[[spark]] Примеры</button></div><div class="pre mt" id="exm"></div></div>`;
  m.hidden=false;picture(w,$('.wp',m));
  m.onclick=e=>{if(e.target===m||e.target.closest('.x'))return m.hidden=true;const a=e.target.dataset.a;if(a==='say')say(w);if(a==='slow')say(w,.5);
    if(a==='add'){if(!S.my.some(x=>x[0]===w))S.my.push([w,ru||w]);save();toast('Добавлено в «Мои»')}
    if(a==='ex')run(e.target,async()=>{$('#exm').textContent=await ai([{text:`Word: "${w}". Give 4 short example sentences for level ${S.level} with Russian translation, common collocations and one memory trick in Russian. Plain text.`}])})};
};
const learnView=()=>{
  const names=[...Object.keys(WORDS),...Object.keys(CORE_TH),...Object.keys(TH),'Мои'];if(!names.includes(deck)&&!deck?.startsWith('top:')&&!deck?.startsWith('lv:'))deck=WORDS[S.level]?S.level:'A0';
  const list=deckWords(deck),q=queue();
  return{html:`<div class="row"><label class="row">Набор <select id="dk">${Object.keys(RANGES).map(l=>`<option value="lv:${l}" ${deck==='lv:'+l?'selected':''}>Словарь, уровень ${l} (${RANGES[l][1]-RANGES[l][0]} слов)</option>`).join('')}${names.map(n=>`<option ${n===deck?'selected':''}>${n}</option>`).join('')}${[...Array(Math.ceil(DICT.length/100))].map((_,i)=>`<option value="top:${i}" ${deck==='top:'+i?'selected':''}>Топ ${i*100+1}–${Math.min(DICT.length,i*100+100)}</option>`).join('')}</select></label><button id="wq" class="go">Тест по набору</button></div>
  <div class="box card mt" id="card"></div><div id="wtest" class="mt"></div>${list.length>200?`<p class="mute small mt">Показаны первые 200 из ${list.length}. В тренировке идут все по порядку.</p>`:''}<div class="tiles mt">${list.slice(0,200).map(([e,r,p])=>`<button class="tile" data-w="${esc(e)}" data-r="${esc(r)}">${p?`<span class="em" data-pic="${esc(e)}">${esc(e[0].toUpperCase())}</span>`:''}<b>${esc(e)}</b><small>${esc(r)}</small><small>${!S.srs[e]?'':S.srs[e].iv>=21?'[[check]] выучено':'[[clock]] учу'}</small></button>`).join('')}</div>`,
  init(){lazyPics();$('#dk').onchange=e=>{deck=e.target.value;render()};card(q);
    $('#wq').onclick=()=>{const pool=shuffled(list).slice(0,10);quizUI($('#wtest'),pool.map(([e,r])=>({q:`Что значит «${e}»?`,o:[r,...shuffled(allWords().concat(list).filter(x=>x[1]!==r).map(x=>x[1])).slice(0,2)],a:0})),'Слова '+deck);$('#wtest').scrollIntoView()}}}};
const themesView=()=>({html:`<div class="tiles">${Object.keys(THEMES).map(k=>`<button class="tile" data-th="${k}"><span class="em" data-pic="${esc(themeWords(k)[0][0])}">${esc(k[0])}</span><b>${k}</b><small>${themeWords(k).length} слов</small></button>`).join('')}</div>`,
  init(){lazyPics();$$('[data-th]').forEach(b=>b.onclick=()=>{deck=b.dataset.th;wtab='learn';render()})}});
const dictView=()=>({html:`<input id="find" type="search" placeholder="Слово по-английски или по-русски" autocomplete="off"><div class="chips mt">${['',...Object.keys(RANGES)].map(l=>`<button data-lv="${l}" class="${l===dictLevel?'on':''}">${l||'Все уровни'}</button>`).join('')}</div><p class="mute small mt">Уровни примерные, по частоте слова. ${DICT.length} слов, работает без интернета. Переводы из открытого словаря FreeDict, в нём бывают неточности.</p><div class="list mt" id="found"></div><div class="row mt"><button id="prev">‹</button><span id="pg"></span><button id="next">›</button></div>`,
  init(){$$('[data-lv]').forEach(b=>b.onclick=()=>{dictLevel=b.dataset.lv;topPage=0;render()});
    const[from,to]=RANGES[dictLevel]||[0,DICT.length],pool=DICT.slice(from,to);
    const show=()=>{const s=$('#find').value.trim().toLowerCase();let hit;
      if(s){const ru=/[а-яё]/.test(s);hit=ru?pool.filter(d=>d[2].toLowerCase().split(/[;,]\s*/).some(x=>x.startsWith(s))):pool.filter(d=>d[0].startsWith(s)).sort((a,b)=>(b[0]===s)-(a[0]===s));hit=hit.slice(0,50)}
      else hit=pool.slice(topPage*50,topPage*50+50);
      $('#pg').textContent=s?`найдено: ${hit.length}${hit.length===50?'+':''}`:`${topPage*50+1}–${topPage*50+hit.length} по частоте`;$('#prev').hidden=$('#next').hidden=!!s;
      $('#found').innerHTML=hit.map(d=>`<button class="item" data-w="${esc(d[0])}" data-r="${esc(d[2])}"><span><b>${esc(d[0])}</b><small>${esc(d[2])}</small></span><i>›</i></button>`).join('')||'<p class="mute">Нет такого слова. Попробуй переводчик.</p>'};
    $('#find').oninput=show;$('#prev').onclick=()=>{topPage=Math.max(0,topPage-1);show()};$('#next').onclick=()=>{topPage=Math.min(Math.floor((pool.length-1)/50),topPage+1);show()};show()}});
V.words=()=>{const views={learn:['[[aim]] Учить',learnView],themes:['[[image]] Темы',themesView],dict:['[[book]] Словарь',dictView]},v=views[wtab][1]();
  return{html:`<h1>Слова</h1><div class="chips mt">${Object.entries(views).map(([k,[n]])=>`<button data-wt="${k}" class="${k===wtab?'on':''}">${n}</button>`).join('')}</div><div class="mt">${v.html}</div>
  <details class="box mt"><summary>Добавить своё слово</summary><div class="row mt"><input class="short" id="we" placeholder="English"><input class="short" id="wr" placeholder="Перевод"><button id="wa">Добавить</button><button id="wai">[[spark]] 15 слов от ИИ</button></div></details>`,
  init(r){$$('[data-wt]').forEach(b=>b.onclick=()=>{wtab=b.dataset.wt;render()});v.init();
    $('#view').onclick=e=>{const b=e.target.closest('[data-w]');if(b&&location.hash==='#words')wordCard(b.dataset.w,b.dataset.r)};
    $('#wa').onclick=()=>{const e=$('#we').value.trim(),ru=$('#wr').value.trim();if(!e||!ru)return toast('Заполни оба поля');S.my.push([e,ru]);save();deck='Мои';wtab='learn';render()};
    $('#wai').onclick=e=>aiWords(e.target)}}};
