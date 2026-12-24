/* ---------- кино: свой фильм и субтитры без задержек ---------- */
(()=>{
const film={src:null,name:'',subs:[],ru:[],subName:'',video:null,subFiles:[],shift:0,rate:1,job:0};
window.film=film; // нужен разговору с BMO о текущей реплике
const stamp=t=>{const p=t.trim().split(' ')[0].replace(',','.').split(':');return p.reduce((a,b)=>a*60+ +b,0)};
const clean=t=>t.replace(/<[^>]+>|\{[^}]*\}/g,'').replace(/\\[Nnh]/g,' ').replace(/\s+/g,' ').trim();
function parse(text){
  text=text.replace(/\r/g,'').replace(/^\uFEFF/,'');
  let list;
  if(/^Dialogue:/m.test(text))list=text.split('\n').filter(l=>l.startsWith('Dialogue:')).map(l=>{const p=l.slice(9).split(',');return{a:stamp(p[1]),z:stamp(p[2]),t:clean(p.slice(9).join(','))}});
  else list=text.split(/\n\s*\n/).map(b=>{const l=b.split('\n'),i=l.findIndex(x=>x.includes('-->'));if(i<0)return null;const[a,z]=l[i].split('-->').map(stamp);return{a,z,t:clean(l.slice(i+1).join(' '))}});
  return list.filter(x=>x&&x.t&&x.z>x.a).sort((a,b)=>a.a-b.a)}
/* русские субтитры часто в старой кодировке Windows-1251 */
async function readSubs(file){const buf=await file.arrayBuffer(),b=new Uint8Array(buf,0,2);
  if(b[0]===255&&b[1]===254)return new TextDecoder('utf-16le').decode(buf);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(e){return new TextDecoder('windows-1251').decode(buf)}}
const find=(list,t)=>{let lo=0,hi=list.length-1,at=-1;while(lo<=hi){const m=(lo+hi)>>1;if(list[m].a<=t){at=m;lo=m+1}else hi=m-1}
  for(let i=at;i>=0&&i>at-4;i--)if(t<=list[i].z)return i;return -1};

const memKey=()=>'bmoo_sub:'+film.subName+':'+film.subs.length;
function remember(){const data={};film.subs.forEach((s,i)=>{if(s.tr)data[i]=s.tr});
  try{const names=JSON.parse(localStorage.getItem('bmoo_sublist')||'[]').filter(k=>k!==memKey());names.push(memKey());while(names.length>3)localStorage.removeItem(names.shift());
    localStorage.setItem('bmoo_sublist',JSON.stringify(names));localStorage.setItem(memKey(),JSON.stringify(data))}catch(e){}}
function status(){const el=$('#info');if(!el)return;const n=film.subs.length;if(!n){el.textContent='';return}
  const done=film.ru.length?n:film.subs.filter(s=>s.tr).length;
  el.textContent=`${film.subName}: ${n} реплик. `+(film.ru.length?'Перевод из твоего русского файла.':done===n?'Перевод готов весь.':`Перевод готовится заранее: ${Math.round(done/n*100)}%`)}
/* переводим весь файл заранее, начиная с того места, где сейчас фильм */
async function prepare(){const job=++film.job;if(film.ru.length)return status();let fails=0;
  while(job===film.job){const t=($('#vid')?.currentTime||0)+film.shift;
    let from=film.subs.findIndex(s=>!s.tr&&s.z>=t);if(from<0)from=film.subs.findIndex(s=>!s.tr);if(from<0)break;
    const part=[];for(let i=from,len=0;i<film.subs.length&&part.length<40&&len<1800;i++)if(!film.subs[i].tr){part.push(film.subs[i]);len+=film.subs[i].t.length}
    try{let r=(await translate(part.map(s=>s.t).join('\n'),'ru')).split('\n').filter(x=>x.trim());
      if(r.length!==part.length){r=[];for(const s of part)r.push(await translate(s.t,'ru'))}
      part.forEach((s,i)=>s.tr=r[i]||' ');fails=0;remember();status()}
    catch(e){if(++fails>2){const el=$('#info');if(el)el.textContent='Переводчик сейчас не отвечает. Английские субтитры идут как обычно; можно добавить файл русских субтитров, тогда интернет не нужен.';return}
      await new Promise(ok=>setTimeout(ok,5000))}}
  status()}

function paint(){const v=$('#vid'),box=$('#now');if(!v||!box)return;playing=!v.paused;
  const t=v.currentTime+film.shift,i=find(film.subs,t),s=film.subs[i];
  const tr=film.ru.length?(film.ru[find(film.ru,s?(s.a+s.z)/2:t)]?.t||''):(s?.tr||'');
  const key=(s?i:'-')+'|'+tr;
  if(box.dataset.k!==key){box.dataset.k=key;if(s)film.last=s;
    box.innerHTML=(s?`<b translate="no">${tapLine(s.t)}</b>`:'')+(tr.trim()&&!$('#stage').classList.contains('noru')?`<small translate="no">${esc(tr)}</small>`:'')}}
(function tick(){requestAnimationFrame(tick);if(location.hash==='#cinema')paint()})();

/* фильмотека: копии лежат в собственной памяти приложения и читаются только при просмотре */
const room=async()=>(await navigator.storage.getDirectory()).getDirectoryHandle('films2',{create:true});
const size=n=>n>1e9?(n/1e9).toFixed(1)+' ГБ':Math.max(1,Math.round(n/1e6))+' МБ';
const cut=n=>n.replace(/\.[^.]+$/,'');
async function library(){const box=$('#lib');if(!box)return;const rows=[];let total=0;
  try{for await(const[name,dir]of(await room()).entries()){let n=0;for await(const h of dir.values())n+=(await h.getFile()).size;total+=n;rows.push([name,n])}}catch(e){box.innerHTML='<p class="mute small">Здесь этот браузер не умеет хранить фильмы.</p>';return}
  box.innerHTML=rows.length?`<p class="mute small">Занимают на ноутбуке: ${size(total)}</p><div class="list">${rows.map(([name,n],i)=>`<div class="row"><button class="item" data-play="${i}" style="flex:1"><span><b translate="no">${esc(cut(name))}</b><small>${size(n)}</small></span></button><button data-del="${i}">Удалить</button></div>`).join('')}</div>`:'<p class="mute small">Пока пусто. Открой фильм и нажми «Сохранить в приложении».</p>';
  $$('[data-play]',box).forEach(b=>b.onclick=async()=>{const dir=await(await room()).getDirectoryHandle(rows[b.dataset.play][0]),files=[];for await(const h of dir.values())files.push(await h.getFile());
    film.at=0;film.subs=[];film.ru=[];film.subFiles=[];film.job++;load(files);$('#stage').scrollIntoView({block:'center'})});
  $$('[data-del]',box).forEach(b=>b.onclick=async()=>{const name=rows[b.dataset.del][0];if(!confirm('Удалить «'+cut(name)+'» из приложения? Если другой копии нет, вернуть фильм будет нельзя.'))return;
    await(await room()).removeEntry(name,{recursive:true});library()})}
async function keep(btn){const v=film.video;if(!v)return toast('Сначала открой фильм');
  const free=await navigator.storage.estimate();if(v.size>free.quota-free.usage)return toast('Не хватает места: фильм весит '+size(v.size));
  navigator.storage.persist?.();btn.disabled=true;const root=await room();
  try{const dir=await root.getDirectoryHandle(v.name,{create:true});
    for(const f of[v,...film.subFiles]){const w=await(await dir.getFileHandle(f.name,{create:true})).createWritable();let done=0;
      await f.stream().pipeThrough(new TransformStream({transform(c,o){done+=c.length;if(f===v)btn.textContent='Сохраняю: '+Math.round(done/f.size*100)+'%';o.enqueue(c)}})).pipeTo(w)}
    toast('Сохранено. Теперь фильм играет из приложения')}
  catch(e){await root.removeEntry(v.name,{recursive:true}).catch(()=>{});toast('Не получилось сохранить: '+e.message)}
  btn.disabled=false;btn.textContent='Сохранить в приложении';library()}

function load(files){
  const clip=[...files].find(f=>!/\.(srt|vtt|ass|ssa)$/i.test(f.name));
  if(clip&&film.video&&clip.name!==film.video.name){film.subs=[];film.ru=[];film.subFiles=[];film.job++;const box=$('#now');if(box){box.dataset.k='';box.innerHTML=''}}
  for(const f of files){
  if(/\.(srt|vtt|ass|ssa)$/i.test(f.name))readSubs(f).then(text=>{const list=parse(text);if(!list.length)return toast('Не получилось прочитать субтитры: '+f.name);
      film.subFiles=[...film.subFiles.filter(x=>x.name!==f.name),f];
      const russian=(list.slice(0,60).map(x=>x.t).join(' ').match(/[а-яё]/gi)||[]).length>40;
      if(russian){film.ru=list;film.job++;if(!film.subs.length){toast('Это русские субтитры. Добавь ещё английские')}}
      else{film.subs=list;film.subName=f.name;try{const m=JSON.parse(localStorage.getItem(memKey())||'{}');Object.entries(m).forEach(([i,x])=>{if(film.subs[i])film.subs[i].tr=x})}catch(e){}}
      const box=$('#now');if(box)box.dataset.k='';status();if(film.subs.length)prepare()});
  else{if(film.src)URL.revokeObjectURL(film.src);film.video=f;film.src=URL.createObjectURL(f);film.name=f.name+':'+f.size;const v=$('#vid');v.src=film.src;v.playbackRate=film.rate}}}

V.cinema=()=>({html:`<h1>Кино с переводом</h1><p class="mute">Выбери или перетащи сюда фильм и файлы субтитров (.srt, .vtt, .ass). Если добавить и английские, и русские субтитры, интернет не нужен совсем. Фильм никуда не отправляется.</p>
  <div class="row mt"><label class="btn go">[[film]] Фильм<input type="file" id="mv" hidden accept="video/*,.mkv"></label><label class="btn">[[dialog]] Субтитры (можно два файла)<input type="file" id="sb" hidden multiple accept=".srt,.vtt,.ass,.ssa"></label></div>
  <p id="info" class="mute small mt"></p>
  <div id="stage"><video id="vid" controls controlslist="nofullscreen" playsinline preload="auto" ${film.src?`src="${film.src}"`:''}></video><div class="subs" id="now"></div></div>
  <div class="row mt"><button id="full">Весь экран (F)</button><button id="keep">Сохранить в приложении</button><button id="back">[[back]] Повторить реплику</button><button id="slow">${film.rate===1?'[[slow]] 0.75×':'Обычная скорость'}</button><button id="hide">Перевод вкл/выкл</button><button id="stest">Тест по просмотренному</button></div>
  <div class="row mt"><span class="mute small">Субтитры не совпадают с речью?</span><button id="early">Показывать раньше</button><button id="late">Показывать позже</button><span class="mute small" id="sh"></span></div><div id="ct" class="mt"></div>
  <p class="mute small">Если нет картинки или звука, значит браузер не умеет такой формат (часто это .avi или .mkv со звуком AC3). Нужен .mp4 (H.264 и AAC).</p>
  <h2>Мои фильмы в приложении</h2><p class="mute small">Сохранённый фильм играет, даже если ты удалишь файл из папки. Место на диске он занимает такое же, а приложение не тормозит.</p><div id="lib"></div>
  <h2>Где смотреть легально с субтитрами</h2><div class="row"><a class="btn" href="https://www.netflix.com/" target="_blank" rel="noopener">Netflix</a><a class="btn" href="https://www.kinopoisk.ru/" target="_blank" rel="noopener">Кинопоиск</a></div>`,
  init(){const v=$('#vid'),stage=$('#stage');v.playbackRate=film.rate;status();
    if(film.at)v.addEventListener('loadedmetadata',()=>v.currentTime=film.at,{once:true});
    v.addEventListener('loadedmetadata',()=>{const at=+localStorage.getItem('bmoo_film:'+film.name)||0;if(!film.at&&at>30&&at<v.duration-60)v.currentTime=at});
    let saved=0;v.ontimeupdate=()=>{film.at=v.currentTime;if(Math.abs(v.currentTime-saved)>5){saved=v.currentTime;localStorage.setItem('bmoo_film:'+film.name,Math.floor(saved))}};
    v.onpause=()=>playing=false;v.onseeked=()=>{if(film.subs.some(s=>!s.tr))prepare()};
    v.onerror=()=>toast('Этот формат браузер не открывает. Нужен .mp4');
    $('#mv').onchange=e=>{film.at=0;load(e.target.files)};$('#sb').onchange=e=>{film.ru=[];film.subFiles=[];load(e.target.files)};
    const full=()=>document.fullscreenElement?document.exitFullscreen():stage.requestFullscreen?.();
    $('#full').onclick=full;$('#keep').onclick=e=>keep(e.target);library();v.ondblclick=e=>{e.preventDefault();full()};film.full=full;
    $('#back').onclick=()=>{if(film.last){v.currentTime=Math.max(0,film.last.a-film.shift-.2);v.play()}};
    $('#slow').onclick=e=>{film.rate=film.rate===1?.75:1;v.playbackRate=film.rate;e.target.textContent=film.rate===1?'0.75×':'Обычная скорость'};
    $('#hide').onclick=()=>{stage.classList.toggle('noru');$('#now').dataset.k=''};
    const move=d=>{film.shift=Math.round((film.shift+d)*10)/10;$('#sh').textContent=film.shift?`сдвиг ${film.shift>0?'-':'+'}${Math.abs(film.shift)} с`:'';$('#now').dataset.k=''};
    $('#early').onclick=()=>move(.5);$('#late').onclick=()=>move(-.5);
    $('#now').onclick=e=>{const w=e.target.closest('.wd');if(!w)return;v.pause();if(document.fullscreenElement)document.exitFullscreen();wordCard(w.dataset.w)};
    $('#stest').onclick=()=>{const seen=film.subs.filter(s=>s.z<=v.currentTime+film.shift).map(s=>s.t).join(' ').toLowerCase();const re=window.TARGET==='ko'?/[가-힣]{2,}/g:/[a-z']{4,}/g,w=shuffled([...new Set(seen.match(re)||[])].filter(x=>byWord.has(x))).slice(0,8);
      if(w.length<3)return toast('Посмотри немного с субтитрами, потом будет тест');v.pause();
      quizUI($('#ct'),w.map(x=>({q:`Что значит «${x}»?`,o:[byWord.get(x)[2],...shuffled(DICT.slice(0,1500).filter(d=>d[0]!==x)).slice(0,2).map(d=>d[2])],a:0})),'Слова из фильма')}}});
addEventListener('dragover',e=>{if(location.hash==='#cinema')e.preventDefault()});
addEventListener('drop',e=>{if(location.hash!=='#cinema')return;e.preventDefault();film.at=0;load([...e.dataTransfer.files])});
addEventListener('keydown',e=>{const v=$('#vid');if(location.hash!=='#cinema'||!v||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select,button,a'))return;
  if(e.code==='Space'){e.preventDefault();v.paused?v.play():v.pause()}else if(e.code==='ArrowLeft'){e.preventDefault();v.currentTime-=5}else if(e.code==='ArrowRight'){e.preventDefault();v.currentTime+=5}else if(e.code==='KeyF')film.full?.()});
})();
