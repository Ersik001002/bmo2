/* ---------- перевод на любой язык (ИИ, а без ключа — бесплатный сервис MyMemory) ---------- */
const CODES='af am ar az be bg bn bs ca cs cy da de el en es et eu fa fi fil fr ga gl gu ha he hi hr hu hy id ig is it ja jv ka kk km kn ko ku ky la lb lo lt lv mg mi mk ml mn mr ms mt my ne nl no ny or pa pl ps pt ro ru rw sd si sk sl sm sn so sq sr st su sv sw ta te tg th tk tl tr tt ug uk ur uz vi xh yi yo zh zu'.split(' ');
const langName=c=>{try{const n=new Intl.DisplayNames(['ru'],{type:'language'}).of(c);return n[0].toUpperCase()+n.slice(1)}catch(e){return c}};
const LANGS=CODES.map(c=>[c,langName(c)]).sort((a,b)=>a[1].localeCompare(b[1],'ru'));
async function freeTranslate(text,to,from='autodetect'){
  const out=[];for(const line of text.split('\n')){if(!line.trim()){out.push('');continue}
    for(const part of line.match(/.{1,450}(\s|$)|.{1,450}/g)){const j=await (await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(part)}&langpair=${from}|${to}`)).json();
      if(j.responseStatus!=200)throw Error('Бесплатный перевод сейчас недоступен. Вставь ключ ИИ в настройках');out.push(j.responseData.translatedText)}}
  return out.join('\n')}
async function translate(text,to){return freeTranslate(text,to)}
const tappable=t=>esc(t).replace(/[A-Za-z][A-Za-z']*/g,w=>`<span class="wd" data-w="${w.toLowerCase()}">${w}</span>`);
const tapWords=el=>el?.addEventListener('click',e=>{const s=e.target.closest('.wd');if(s)wordCard(s.dataset.w)});

let trCode='ru';
translatorUI=function(win){
  const d=win.document,q=id=>d.getElementById(id);let pasted=null,out='';
  q('tr').innerHTML=`<div class="row"><b>Любой язык →</b><select id="to" aria-label="Перевести на">${LANGS.map(([c,n])=>`<option value="${c}" ${c===trCode?'selected':''}>${n}</option>`).join('')}</select></div>
  <div class="chips mt">${['ru','kk','en','tr','ko','zh'].map(c=>`<button data-to="${c}">${langName(c)}</button>`).join('')}</div>
  <textarea id="src" class="mt" placeholder="Напиши или вставь текст на любом языке. Фото можно вставить через Ctrl+V"></textarea>
  <div class="row mt"><button class="go" id="go">Перевести</button><button id="dict">[[mic]] Сказать</button><label class="btn">[[clip]] Фото или файл<input type="file" id="fl" hidden accept="image/*,.pdf,.docx,.pptx,.txt,.srt"></label><span id="fn" class="mute small"></span></div>
  <div id="out" class="box pre mt" hidden></div><div class="row mt" id="acts" hidden><button id="cp">Копировать</button><button id="dl">Скачать</button><button id="sp">[[sound]]</button></div>
  ${S.key?'':'<p class="mute small mt">Без ключа ИИ переводится только текст, через бесплатный сервис MyMemory (твой текст уходит туда). Фото и файлы требуют ключ.</p>'}`;
  q('to').onchange=e=>trCode=e.target.value;d.querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>{trCode=q('to').value=b.dataset.to;if(q('src').value.trim())q('go').click()});
  q('fl').onchange=()=>{pasted=null;q('fn').textContent=q('fl').files[0]?.name||''};
  q('src').onpaste=e=>{const f=[...e.clipboardData.files][0];if(f){e.preventDefault();pasted=f;q('fn').textContent='фото вставлено'}};
  q('dict').onclick=()=>{const R=win.SpeechRecognition||win.webkitSpeechRecognition||window.webkitSpeechRecognition;if(!R)return toast('Голосовой ввод тут не поддерживается');const r=new R();r.lang=prompt('Код языка, на котором скажешь (ru-RU, kk-KZ, en-US)','ru-RU')||'ru-RU';r.onresult=e=>{q('src').value+=e.results[0][0].transcript+' ';q('go').click()};r.onerror=()=>toast('Не расслышал');r.start();toast('Говори…')};
  q('go').onclick=()=>run(q('go'),async()=>{const f=pasted||q('fl').files[0],t=q('src').value.trim();if(!f&&!t)throw Error('Напиши текст или выбери файл');
    if(f){const p=await filePart(f);out=p.text&&!S.key?await freeTranslate(p.text,trCode):await ai([p],{system:trPrompt(langName(trCode))})}else out=await translate(t,trCode);
    q('out').textContent=out;q('out').hidden=q('acts').hidden=false;pasted=null});
  q('cp').onclick=()=>win.navigator.clipboard.writeText(out).then(()=>toast('Скопировано'));q('dl').onclick=()=>download('translation.txt',out);q('sp').onclick=()=>say(trCode==='en'?out:q('src').value);
};

/* ---------- музыка: официальные плееры Spotify и Яндекс Музыки + разбор текста ---------- */
const ARTISTS=[['Bruno Mars','0du5cEVh5yTK9QJze8zA0C'],['Justin Bieber','1uNFoZAHBGtllmzznpCI3s'],['Nirvana','6olE6TJLqED3rqDCT0FyPh'],['Tame Impala','5INjqkS1o8h1imAzPqGZBb'],['Linkin Park','6XyY86QOPPrYVGvF9ch6wz'],['The Neighbourhood','77SW9BnxLY8rJ0RciFqkHh'],['BTS','3Nrfpe0tUJi4K4DXYWgMUX'],['BLACKPINK','41MozSoPIsD1dJM0CLPjZF']];
function embedOf(u){let m;if(m=u.match(/open\.spotify\.com\/(?:intl-\w+\/)?(track|album|artist|playlist|episode|show)\/(\w+)/))return`https://open.spotify.com/embed/${m[1]}/${m[2]}`;
  if(m=u.match(/music\.yandex\.\w+\/album\/(\d+)\/track\/(\d+)/))return`https://music.yandex.ru/iframe/album/${m[1]}/track/${m[2]}`;
  if(m=u.match(/music\.yandex\.\w+\/album\/(\d+)/))return`https://music.yandex.ru/iframe/album/${m[1]}`;return null}
let song=null;
V.music=()=>{song=song||S.song||embedOf('https://open.spotify.com/artist/'+ARTISTS[0][1]);
  if(!/^https:\/\//.test(song))song=embedOf('https://open.spotify.com/artist/'+ARTISTS[0][1]);
  return{html:`<h1>Музыка</h1><div class="chips mt">${ARTISTS.map(([n,id])=>`<button data-ar="${id}">${n}</button>`).join('')}</div>
  <iframe id="spf" class="spot mt" src="${esc(song)}" title="Плеер" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>
  <div class="row mt"><input id="slink" placeholder="Ссылка на песню, альбом или плейлист Spotify / Яндекс Музыки" style="flex:1;min-width:220px"><button id="sadd">Открыть</button></div>
  <div class="row mt"><a class="btn" href="https://accounts.spotify.com/login" target="_blank" rel="noopener">Войти в Spotify</a><a class="btn" href="https://passport.yandex.ru/auth" target="_blank" rel="noopener">Войти в Яндекс</a></div>
  <p class="mute small mt">Без входа Spotify играет отрывки. Пароль вводится только на сайте самого сервиса.</p>
  <h2>Разбор песни</h2><p class="mute small">Тексты песен защищены авторским правом, поэтому в приложении их нет. Открой текст на сайте, скопируй нужное и вставь сюда: будет перевод под каждой строкой, а по нажатию на слово его значение.</p>
  <div class="row mt"><input id="sn" placeholder="Название песни" style="flex:1;min-width:180px"><button id="fnd">Найти текст в интернете</button></div>
  <textarea id="ly" class="mt" placeholder="Вставь сюда строки песни"></textarea><div class="row mt"><button class="go" id="lt">Разобрать</button><button id="lq">Тест по словам из строк</button></div><div id="lr" class="mt"></div><div id="ltest" class="mt"></div>`,
  init(){const open=u=>{song=S.song=u;save();$('#spf').src=u};$$('[data-ar]').forEach(b=>b.onclick=()=>open('https://open.spotify.com/embed/artist/'+b.dataset.ar));
    $('#sadd').onclick=()=>{const u=embedOf($('#slink').value);if(!u)return toast('Нужна ссылка Spotify или Яндекс Музыки');open(u)};
    $('#fnd').onclick=()=>{const n=$('#sn').value.trim();if(!n)return toast('Напиши название');window.open('https://www.google.com/search?q='+encodeURIComponent(n+' lyrics перевод'),'_blank','noopener')};
    $('#lt').onclick=e=>run(e.target,async()=>{const lines=$('#ly').value.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,80);if(!lines.length)throw Error('Сначала вставь строки');
      const tr=(await translate(lines.join('\n'),'ru')).split('\n').filter(x=>x.trim());
      $('#lr').innerHTML=lines.map((l,i)=>`<div class="line"><b>${tappable(l)}</b><small>${esc(tr[i]||'')}</small></div>`).join('')});
    tapWords($('#lr'));
    $('#lq').onclick=()=>{const words=shuffled([...new Set(($('#ly').value.toLowerCase().match(/[a-z']{4,}/g)||[]))].filter(w=>byWord.has(w))).slice(0,8);if(words.length<3)return toast('Вставь побольше английских строк');
      quizUI($('#ltest'),words.map(w=>({q:`Что значит «${w}»?`,o:[byWord.get(w)[2],...shuffled(DICT.slice(0,1500).filter(x=>x[0]!==w)).slice(0,2).map(x=>x[2])],a:0})),'Слова из песни')}}}};

/* ---------- кино: свой видеофайл и субтитры с переводом; трейлеры и ролики с YouTube ---------- */
let subs=[],subTr={},movie=null;
const secs=t=>t.replace(',','.').split(':').reduce((a,b)=>a*60+ +b,0);
const parseSubs=t=>t.replace(/\r/g,'').split(/\n\n+/).map(b=>{const l=b.split('\n'),i=l.findIndex(x=>x.includes('-->'));if(i<0)return null;const[a,z]=l[i].split('-->').map(x=>secs(x.trim().split(' ')[0]));return{a,z,t:l.slice(i+1).join(' ').replace(/<[^>]+>|\{[^}]+\}/g,'').trim()}}).filter(x=>x&&x.t);
V.cinema=()=>({html:`<h1>Кино с переводом</h1><p class="mute">Открой свой видеофайл и файл субтитров (.srt или .vtt) на английском. Под видео будут две строки: английская и перевод. Нажми на слово, чтобы узнать его.</p>
  <div class="row mt"><label class="btn">[[film]] Видео<input type="file" id="mv" hidden accept="video/*"></label><label class="btn">[[dialog]] Субтитры<input type="file" id="sb" hidden accept=".srt,.vtt"></label><span id="info" class="mute small">${subs.length?'субтитры: '+subs.length+' реплик':''}</span></div>
  <video id="vid" class="mt" controls playsinline ${movie?`src="${movie}"`:''}></video><div class="subs" id="now"></div>
  <div class="row mt"><button id="back">[[back]] Повторить реплику</button><button id="slow">[[slow]] 0.75×</button><button id="stest">Тест по просмотренному</button></div><div id="ct" class="mt"></div>
  <h2>Где смотреть легально с субтитрами</h2><div class="row"><a class="btn" href="https://www.netflix.com/" target="_blank" rel="noopener">Netflix</a><a class="btn" href="https://www.kinopoisk.ru/" target="_blank" rel="noopener">Кинопоиск</a><a class="btn" href="https://www.youtube.com/results?search_query=movie+trailer+english+subtitles" target="_blank" rel="noopener">Трейлеры на YouTube</a></div>`,
  init(){const v=$('#vid');let last=-1,cur=null;
    $('#mv').onchange=e=>{const f=e.target.files[0];if(f){movie=URL.createObjectURL(f);v.src=movie}};
    $('#sb').onchange=async e=>{const f=e.target.files[0];if(!f)return;subs=parseSubs(await f.text());subTr={};$('#info').textContent=subs.length?'субтитры: '+subs.length+' реплик':'не удалось прочитать файл'};
    const fill=async i=>{const part=subs.slice(i,i+12).filter(s=>subTr[s.a]===undefined);if(!part.length)return;part.forEach(s=>subTr[s.a]='…');
      try{const r=(await translate(part.map(s=>s.t).join('\n'),'ru')).split('\n').filter(x=>x.trim());part.forEach((s,k)=>subTr[s.a]=r[k]||'')}catch(e){part.forEach(s=>delete subTr[s.a]);toast(e.message)}};
    v.ontimeupdate=()=>{const i=subs.findIndex(s=>v.currentTime>=s.a&&v.currentTime<=s.z);playing=!v.paused;if(i<0){return}cur=subs[i];fill(i);const key=i+'|'+subTr[cur.a];if(key!==last){last=key;$('#now').innerHTML=`<b>${tappable(cur.t)}</b><small>${esc(subTr[cur.a]||'')}</small>`}};
    v.onpause=()=>playing=false;tapWords($('#now'));
    $('#back').onclick=()=>{if(cur){v.currentTime=cur.a;v.play()}};$('#slow').onclick=e=>{v.playbackRate=v.playbackRate===1?.75:1;e.target.classList.toggle('on')};
    $('#stest').onclick=()=>{const seen=subs.filter(s=>s.z<=v.currentTime).map(s=>s.t).join(' ').toLowerCase();const w=shuffled([...new Set(seen.match(/[a-z']{4,}/g)||[])].filter(x=>byWord.has(x))).slice(0,8);if(w.length<3)return toast('Посмотри немного с субтитрами, потом будет тест');
      quizUI($('#ct'),w.map(x=>({q:`Что значит «${x}»?`,o:[byWord.get(x)[2],...shuffled(DICT.slice(0,1500).filter(d=>d[0]!==x)).slice(0,2).map(d=>d[2])],a:0})),'Слова из фильма')}}});
