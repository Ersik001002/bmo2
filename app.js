const KEY=window.TARGET==='ko'?'kor1':'eng1';
const DEF={level:'A0',minutes:120,key:'',model:'gemini-flash-latest',swear:true,mode:'fun',lang:'auto',mood:'auto',voice:'',live:'Puck',rate:.9,pitch:1,course:null,days:{},videos:{},srs:{},my:[],own:[],chat:[],mistakes:[],scores:[],topics:[]};
let S=Object.assign({},DEF,JSON.parse(localStorage.getItem(KEY)||'{}'));
if(KEY==='kor1'){try{const en=JSON.parse(localStorage.getItem('eng1')||'{}');['key','ui','theme','swear','mode','fs'].forEach(k=>{if(!localStorage.getItem(KEY)&&en[k]!==undefined)S[k]=en[k]})}catch(e){}}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Память браузера заполнена: сделай копию и очисти чат')}};
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dstr=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=()=>S.days[dstr()]||(S.days[dstr()]={sec:0,done:{},words:0,msgs:0,video:0});
const fmt=s=>{s=Math.floor(s);const h=Math.floor(s/3600),m=Math.floor(s/60)%60,x=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`};
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e.t);e.t=setTimeout(()=>e.classList.remove('on'),3500)}
const voices=()=>window.speechSynthesis?.getVoices()||[];
function say(t,rate=S.rate){if(!window.speechSynthesis)return toast('Этот браузер не умеет озвучивать');speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t),ru=(t.match(/[а-яё]/gi)||[]).length>(t.match(/[a-z]/gi)||[]).length;
  const v=ru?voices().find(x=>x.lang.startsWith('ru')):voices().find(x=>x.name===S.voice);if(v)u.voice=v;u.lang=v?.lang||(ru?'ru-RU':'en-US');u.rate=rate;u.pitch=S.pitch;speechSynthesis.speak(u)}
function voiceBox(){const list=voices().filter(v=>v.lang.startsWith('en'));return `<label class="row">Голос <select id="vc" style="max-width:100%"><option value="">обычный</option>${list.map(v=>`<option value="${esc(v.name)}" ${v.name===S.voice?'selected':''}>${esc(v.name.replace(/^Microsoft |\s*\(Natural\)| Online/g,''))}</option>`).join('')}</select></label>
  <label class="row">Скорость <input class="short" type="range" id="vr" min="0.5" max="1.4" step="0.1" value="${S.rate}"></label><label class="row">Тон <input class="short" type="range" id="vp" min="0.5" max="1.6" step="0.1" value="${S.pitch}"></label><button id="vt">Послушать</button>`}
function voiceWire(){if(!$('#vc'))return;$('#vc').onchange=e=>{S.voice=e.target.value;save()};$('#vr').onchange=e=>{S.rate=+e.target.value;save()};$('#vp').onchange=e=>{S.pitch=+e.target.value;save()};$('#vt').onclick=()=>say('Hi! I am BMO. Ready to learn some English?')}
// список голосов приходит с задержкой
window.speechSynthesis?.addEventListener?.('voiceschanged',()=>{const s=$('#vc');if(s&&s.options.length<2){s.closest('.voices').innerHTML=voiceBox();voiceWire()}});

// курс, который составил учитель
const courseDay=c=>Math.round((new Date(dstr()+'T00:00')-new Date(c.start+'T00:00'))/864e5)+1;
function courseHtml(){const c=S.course;if(!c)return'';const n=courseDay(c),left=c.deadline?Math.ceil((new Date(c.deadline+'T00:00')-new Date(dstr()+'T00:00'))/864e5):null;
  const step=x=>`<p class="mt"><b>${x.from===x.to?'День '+x.from:'Дни '+x.from+'–'+x.to}. ${esc(x.title)}</b><br>${esc(x.do)}</p>`,now=c.steps.find(x=>n>=x.from&&n<=x.to);
  return `<div class="box mt"><h3 style="margin-top:0">Курс от BMO: ${esc(c.goal)}</h3><div class="mute small">День ${n}${left!==null&&left>=0?', дней до срока: '+left:''}. ${c.minutes} мин. в день</div>
  <p class="mt">${esc(c.method)}</p>${now?step(now):''}<details class="mt"><summary>Весь план</summary>${c.steps.map(step).join('')}</details><button class="small mt" id="nocourse">Убрать курс</button></div>`}
const LEVELS=['A0','A1','A2','B1','B2'];
const LEVEL_NAME={A0:'A0, с полного нуля',A1:'A1, начальный',A2:'A2, простые разговоры',B1:'B1, разговорный',B2:'B2, уверенный (IELTS 5.5–6.5)'};

/* ---------- учёт времени: считаем только когда ты реально занимаешься ---------- */
let lastAct=Date.now(),playing=false,busy=false;
['pointerdown','keydown','scroll','touchstart','pointermove'].forEach(e=>addEventListener(e,()=>lastAct=Date.now(),{passive:true}));
setInterval(()=>{if(playing||busy||(!document.hidden&&Date.now()-lastAct<90000)){today().sec+=5;save();const t=$('#clock');if(t)t.textContent=fmt(today().sec)}},5000);

/* ---------- план дня ---------- */
function plan(){
  const m=S.minutes,l=S.level,low=l==='A0'||l==='A1';
  const make=(id,go,share,title,how)=>({id,go,title,how,min:Math.max(5,Math.round(m*share/5)*5)});
  const t=[
    make('video','videos',.35,'Урок Бебриса, уровень '+l,'Отвечай вслух раньше, чем прозвучит правильный ответ'),
    make('words','words',.15,'Слова: вспомнить и написать',`Повторить всё, что пора, и взять ${m<=30?5:m<=60?10:m<=120?15:20} новых`),
    make('talk','chat',.2,'Разговор с ИИ',low?'Напиши или скажи 5–10 простых предложений':'Диалог по ситуации, отвечай развёрнуто')];
  if(m>=60)t.push(make('grammar','materials',.2,'Грамматика из книги',(low||l==='A2'?'Essential':'English')+' Grammar in Use: '+(m>=120?2:1)+' урока с упражнениями'));
  if(m>=60)t.push(make('listen','videos',.1,'Аудирование',low?'Extra English или медленные диалоги':'Подкаст или сериал с английскими субтитрами'));
  if(m>=120)t.push(make('write','chat',.1,'Письмо','Напиши 8–12 предложений о своём дне и отправь на проверку'));
  if(m>=180)t.push(make('ielts','ielts',.2,l<'B1'?'Мини-экзамен и чтение':'Пробная часть IELTS','Одна секция с разбором ошибок'));
  const sum=t.reduce((a,x)=>a+x.min,0);t.forEach(x=>x.min=Math.max(5,Math.round(x.min*m/sum/5)*5));
  return t;
}
function autoDone(){const d=today(),m=S.minutes,p=plan(),min=id=>(p.find(x=>x.id===id)||{}).min||999;
  if(d.words>=(m<=30?10:m<=60?20:30))d.done.words=1;
  if(d.msgs>=5)d.done.talk=1;
  if(d.video>=min('video')*60*.9)d.done.video=1;}
function streak(){let n=0,d=new Date();const ok=()=>(S.days[dstr(d)]?.sec||0)>=300;if(!ok())d.setDate(d.getDate()-1);while(ok()){n++;d.setDate(d.getDate()-1)}return n}
const learned=()=>Object.values(S.srs).filter(c=>c.iv>=21).length;

const V={};
V.home=()=>{
  autoDone();const d=today(),p=plan(),done=p.filter(x=>d.done[x.id]).length;
  return {html:`<h1>${done===p.length?'Дневное задание выполнено':'Задание на сегодня'}</h1>
  <div class="row mt"><select id="lv" aria-label="Уровень">${LEVELS.map(l=>`<option value="${l}" ${l===S.level?'selected':''}>${LEVEL_NAME[l]}</option>`).join('')}</select>
  ${[30,60,120,180,300].map(m=>`<button data-m="${m}" class="${m===S.minutes?'on':''}">${m<60?m+' мин':m/60+' ч'}</button>`).join('')}</div>
  ${courseHtml()}
  <div class="track" aria-label="Выполнено ${done} из ${p.length}">${p.map(x=>`<div class="${d.done[x.id]?'done':''}" style="flex:${x.min}" title="${esc(x.title)}"></div>`).join('')}</div>
  <div class="mute">Выполнено ${done} из ${p.length}. Сегодня занимаешься <span id="clock">${fmt(d.sec)}</span></div>
  <div class="mt">${p.map(x=>`<div class="task ${d.done[x.id]?'done':''}"><input type="checkbox" data-t="${x.id}" ${d.done[x.id]?'checked':''} aria-label="Готово: ${esc(x.title)}"><div><strong>${x.title}</strong><div class="mute small">${x.min} мин. ${x.how}</div></div><button data-go="${x.go}">Начать</button></div>`).join('')}</div>
  <div class="stats"><div><b>${streak()}</b>дней подряд</div><div><b>${Object.values(S.days).filter(x=>x.sec>0).length}</b>дней посещений</div><div><b>${(Object.values(S.days).reduce((a,x)=>a+x.sec,0)/3600).toFixed(1)}</b>часов всего</div><div><b>${learned()}</b>слов выучено надолго</div></div>`,
  init(r){const nc=$('#nocourse',r);if(nc)nc.onclick=()=>{S.course=null;save();render()};$('#lv',r).onchange=e=>{S.level=e.target.value;save();render()};
    $$('[data-m]',r).forEach(b=>b.onclick=()=>{S.minutes=+b.dataset.m;save();render()});
    $$('[data-t]',r).forEach(c=>c.onchange=()=>{d.done[c.dataset.t]=c.checked?1:0;save();render()});
    $$('[data-go]',r).forEach(b=>b.onclick=()=>location.hash=b.dataset.go)}};
};

/* ---------- видео ---------- */
let tab=null,player=null,cur=null,poll=null;
const lessons=l=>LESSONS[l].split(' ').map((s,i)=>{const[id,m]=s.split(':');return[id,`Бебрис ${l}, ${l==='B2'&&i>=50?'весь курс одним видео':'урок '+(i+1)}`,+m]});
const groups=()=>({...Object.fromEntries(LEVELS.map(l=>[l,lessons(l)])),...EXTRA,'Мои ссылки':S.own});
function status(id){const v=S.videos[id];if(!v)return['Не смотрел(а)',0];if(v.done)return['Посмотрено',100];return[`Остановка на ${fmt(v.t)}${v.d?' из '+fmt(v.d):''}`,v.d?v.t/v.d*100:3]}
const ytId=u=>(u.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/)||[])[1];
V.videos=()=>{
  const g=groups();if(!g[tab])tab=S.level;const list=g[tab];
  return {html:`<h1>Видео</h1><div class="row mt">${Object.keys(g).map(k=>`<button data-g="${esc(k)}" class="${k===tab?'on':''}">${k}</button>`).join('')}</div>
  <div id="stage" class="mt"></div>
  <div class="mute small mt">Посмотрено ${list.filter(v=>S.videos[v[0]]?.done).length} из ${list.length}</div>
  <div class="grid">${list.map(([id,t,m])=>{const[s,p]=status(id);return`<button class="vid" data-v="${id}"><img loading="lazy" src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt=""><div class="bar"><i style="width:${p}%"></i></div><span>${esc(t)}<br><small class="mute" data-s="${id}">${m?m+' мин. ':''}${s}</small></span></button>`}).join('')}</div>
  <h2>Добавить своё видео</h2><div class="row"><input class="short" id="url" placeholder="Ссылка YouTube" style="flex:1;min-width:200px"><button id="add">Добавить</button></div>
  <h2>Плейлисты целиком</h2>${PLAYLISTS.map(([n,id])=>`<button data-pl="${id}">${n}</button> `).join('')}`,
  init(r){$$('[data-g]',r).forEach(b=>b.onclick=()=>{tab=b.dataset.g;render()});
    $$('[data-v]',r).forEach(b=>b.onclick=()=>openClip(list.find(v=>v[0]===b.dataset.v)));
    $$('[data-pl]',r).forEach(b=>b.onclick=()=>{stopVideo();$('#stage').innerHTML=`<div class="player"><iframe src="https://www.youtube.com/embed/videoseries?list=${b.dataset.pl}" allowfullscreen allow="autoplay;encrypted-media;picture-in-picture"></iframe></div>`;scrollTo(0,0)});
    $('#add',r).onclick=()=>{const id=ytId($('#url').value);if(!id)return toast('Не похоже на ссылку YouTube');S.own.push([id,'Моё видео '+(S.own.length+1),0]);tab='Мои ссылки';save();render()}}};
};
function stopVideo(){clearInterval(poll);playing=false;try{player?.destroy()}catch(e){}player=null}
function openClip(v){
  stopVideo();cur=v[0];const st=$('#stage');
  st.innerHTML=`<div class="player"><div id="yt"></div></div><div class="row mt"><b style="flex:1">${esc(v[1])}</b><button id="mk">${S.videos[cur]?.done?'Снять отметку':'Отметить как посмотренное'}</button></div>`;
  scrollTo(0,0);
  $('#mk').onclick=()=>{const x=S.videos[cur]||(S.videos[cur]={t:0,d:0});x.done=!x.done;save();render()};
  const boot=()=>{let last=null;player=new YT.Player('yt',{videoId:v[0],playerVars:{start:S.videos[v[0]]?.done?0:Math.floor(S.videos[v[0]]?.t||0),rel:0,playsinline:1},
    events:{onStateChange:e=>{playing=e.data===1}}});
    poll=setInterval(()=>{if(!player?.getCurrentTime||!playing)return;const t=player.getCurrentTime(),d=player.getDuration();
      const x=S.videos[cur]||(S.videos[cur]={});x.t=t;x.d=d;if(d&&t/d>.92)x.done=true;
      if(last!==null&&t>last&&t-last<12)today().video+=t-last;last=t;save();
      const el=$(`[data-s="${cur}"]`);if(el)el.textContent=status(cur)[0]},3000)};
  if(window.YT?.Player)boot();else{window.onYouTubeIframeAPIReady=boot;if(!$('#ytapi')){const s=document.createElement('script');s.id='ytapi';s.src='https://www.youtube.com/iframe_api';s.onerror=()=>toast('Нет интернета: видео не открыть');document.head.append(s)}}
}

/* ---------- слова: интервальное повторение + активное вспоминание ---------- */
let deck=null,session=null;
const parse=s=>s.split(';').map(x=>x.split('='));
let deckWords=d=>d==='Мои'?S.my:parse(WORDS[d]);
let allWords=()=>[...Object.keys(WORDS).flatMap(deckWords),...S.my];
const DAY=864e5;
function queue(){
  const now=Date.now(),newMax=S.minutes<=30?5:S.minutes<=60?10:S.minutes<=120?15:20;
  const due=allWords().filter(([e])=>S.srs[e]&&S.srs[e].due<=now);
  const took=today().newW||0;
  const fresh=deckWords(deck).filter(([e])=>!S.srs[e]).slice(0,Math.max(0,newMax-took));
  return [...due,...fresh];
}
function grade(en,q){ // 0 не помню, 1 с трудом, 2 помню
  let c=S.srs[en];if(!c){c=S.srs[en]={iv:0,ease:2.3,due:0};today().newW=(today().newW||0)+1}
  if(q===0){c.iv=0;c.ease=Math.max(1.3,c.ease-.2);c.due=Date.now()+60e3}
  else{if(q===1)c.ease=Math.max(1.3,c.ease-.15);c.iv=c.iv<1?(q===2?1:.5):c.iv<3&&q===2?3:c.iv*(q===2?c.ease:1.2);c.due=Date.now()+c.iv*DAY}
  today().words++;save();
}
V.words=()=>{
  const names=[...Object.keys(WORDS),'Мои'];if(!names.includes(deck))deck=S.level;
  const q=queue();
  return {html:`<h1>Слова</h1><div class="row mt">${names.map(n=>`<button data-d="${n}" class="${n===deck?'on':''}">${n}</button>`).join('')}</div>
  <div class="box card mt" id="card"></div>
  <p class="mute small mt">Как это работает: сначала вспомни слово сам(а), потом проверь. Слово, которое ты помнишь, вернётся через 1, 3, 7 и дальше всё реже дней. Забытое вернётся через минуту.</p>
  <h2>Все слова набора</h2><table>${deckWords(deck).map(([e,r])=>`<tr><td><button data-say="${esc(e)}" aria-label="Произнести">[[sound]]</button></td><td><b>${esc(e)}</b></td><td>${esc(r)}</td><td class="mute small">${!S.srs[e]?'новое':S.srs[e].iv>=21?'выучено':'учу'}</td></tr>`).join('')}</table>
  <h2>Добавить слова</h2><div class="row"><input class="short" id="we" placeholder="English"><input class="short" id="wr" placeholder="Перевод"><button id="wa">Добавить</button><button id="wai">Подобрать 15 слов через ИИ</button></div>`,
  init(r){
    $$('[data-d]',r).forEach(b=>b.onclick=()=>{deck=b.dataset.d;render()});
    $$('[data-say]',r).forEach(b=>b.onclick=()=>say(b.dataset.say));
    $('#wa').onclick=()=>{const e=$('#we').value.trim(),ru=$('#wr').value.trim();if(!e||!ru)return toast('Заполни оба поля');S.my.push([e,ru]);save();deck='Мои';render()};
    $('#wai').onclick=e=>aiWords(e.target);
    card(q);
  }};
};
function card(q){
  const c=$('#card');if(!c)return;
  if(!q.length){c.innerHTML='<div class="w">На сейчас всё</div><div class="mute">Новые и повторения появятся позже. Можно открыть другой набор.</div>';return}
  const [en,ru]=q[0],isNew=!S.srs[en];
  const next=g=>{grade(en,g);card(g===0?[...q.slice(1),q[0]]:q.slice(1))};
  if(isNew){c.innerHTML=`<div class="mute small">Новое слово, осталось ${q.length}</div><div class="w">${esc(en)}</div><div>${esc(ru)}</div><div class="row"><button id="s">[[sound]] Послушать</button><button class="go" id="n">Запомнил(а), проверить позже</button></div><div class="mute small">Произнеси 3 раза и придумай с ним предложение</div>`;
    say(en);$('#s').onclick=()=>say(en);$('#n').onclick=()=>next(0);return}
  c.innerHTML=`<div class="mute small">Как это по-английски? Осталось ${q.length}</div><div class="w">${esc(ru)}</div><input id="in" autocomplete="off" autocapitalize="off" placeholder="Напиши и нажми Enter"><button class="go" id="ch">Проверить</button><div id="res"></div>`;
  const check=()=>{const norm=s=>s.toLowerCase().replace(/\(.*?\)|[^a-z' ]/g,'').replace(/\s+/g,' ').trim();
    const ok=norm($('#in').value)===norm(en);say(en);$('#ch').remove();$('#in').disabled=true;
    $('#res').innerHTML=`<div class="w" style="color:var(--${ok?'lime':'red'})">${esc(en)}</div><div class="row" style="justify-content:center"><button data-g="0">Не помню</button><button data-g="1">С трудом</button><button data-g="2" class="${ok?'go':''}">Помню</button></div>`;
    $$('[data-g]',c).forEach(b=>b.onclick=()=>next(+b.dataset.g))};
  $('#ch').onclick=check;$('#in').onkeydown=e=>{if(e.key==='Enter')check()};
}

/* ---------- экзамены по уровням ---------- */
let quiz=null;
V.exam=()=>{
  if(!quiz){quiz={l:S.level,q:QUIZ[S.level].map(([t,o,a])=>{const ans=o[a],opts=[...o].sort(()=>Math.random()-.5);return[t,opts,opts.indexOf(ans)]}).sort(()=>Math.random()-.5)}}
  return {html:`<h1>Экзамен по уровню</h1><div class="row mt">${LEVELS.map(l=>`<button data-l="${l}" class="${l===quiz.l?'on':''}">${l}</button>`).join('')}<button id="aiq">Новый тест от ИИ</button></div>
  <form id="f">${quiz.q.map(([t,o],i)=>`<div class="q box" data-q="${i}"><b>${i+1}. ${esc(t)}</b>${o.map((x,j)=>`<label><input type="radio" name="q${i}" value="${j}">${esc(x)}</label>`).join('')}<div class="small mute ex"></div></div>`).join('')}<button class="go">Сдать</button> <span id="sc"></span></form>`,
  init(r){$$('[data-l]',r).forEach(b=>b.onclick=()=>{const l=b.dataset.l,old=S.level;S.level=l;quiz=null;const v=V.exam();S.level=old;render(v)});
    $('#aiq').onclick=e=>aiQuiz(e.target);
    $('#f').onsubmit=e=>{e.preventDefault();let n=0;quiz.q.forEach(([t,o,a,why],i)=>{const c=$(`input[name=q${i}]:checked`),ok=c&&+c.value===a,box=$(`[data-q="${i}"]`);n+=ok?1:0;box.className='q box '+(ok?'ok':'bad');$('.ex',box).textContent=(ok?'Верно. ':'Правильный ответ: '+o[a]+'. ')+(why||'')});
      const pct=Math.round(n/quiz.q.length*100);$('#sc').textContent=`${n} из ${quiz.q.length}. ${pct>=80?'Уровень сдан':'Нужно 80%, повтори ошибки'}`;
      S.scores.push({d:dstr(),what:'Экзамен '+quiz.l,score:pct+'%'});if(pct>=80)today().done.ielts=1;save()}}};
};

/* ---------- прогресс и настройки ---------- */
// сводка занятий за 14 дней: из неё строится и простая оценка, и разбор учителя
function report(){
  const keys=[...Array(14)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-i);return dstr(d)});
  const first=Object.keys(S.days).sort()[0]||dstr(),span=keys.filter(k=>k>=first).length||1;
  const days=keys.map(k=>S.days[k]).filter(d=>d&&d.sec>=300),ids=plan().map(x=>x.id);
  return{level:S.level,goalMinutes:S.minutes,daysSinceStart:span,activeDays:days.length,
    avgMinutes:days.length?Math.round(days.reduce((a,d)=>a+d.sec,0)/days.length/60):0,
    taskDays:Object.fromEntries(ids.map(id=>[id,days.filter(d=>d.done[id]).length])),
    wordsInWork:Object.keys(S.srs).length,wordsLearned:learned(),hardWords:Object.entries(S.srs).filter(([,c])=>c.ease<1.9).map(([w])=>w).slice(0,20),
    videosWatched:Object.values(S.videos).filter(v=>v.done).length,tests:S.scores.slice(-8),mistakes:S.mistakes.slice(-25)};
}
const TASK_NAME={video:'видеоурок',words:'слова',talk:'разговор',grammar:'грамматика',listen:'аудирование',write:'письмо',ielts:'тест'};
function assess(){
  const r=report();if(!r.activeDays)return['Пока нечего оценивать: позанимайся хотя бы 5 минут, и здесь появится разбор.'];
  const reg=r.activeDays/r.daysSinceStart,ratio=r.avgMinutes/r.goalMinutes,out=[];
  const mark=Math.max(2,Math.min(10,Math.round(10*(reg*.5+Math.min(1,ratio)*.5))));
  out.push(`Оценка за занятия: ${mark} из 10. Ты занимался(ась) ${r.activeDays} из ${r.daysSinceStart} дн., в среднем ${r.avgMinutes} мин. при цели ${r.goalMinutes}.`);
  if(reg<.7)out.push('Главное сейчас регулярность: лучше 30 минут каждый день, чем 3 часа раз в неделю.');
  if(ratio<.6)out.push('Цель по времени великовата. Поставь меньше и выполняй полностью.');
  if(ratio>1.3&&reg>=.8)out.push('Ты занимаешься больше цели, её можно поднять.');
  const weak=Object.entries(r.taskDays).filter(([,n])=>n<r.activeDays/2).map(([k])=>TASK_NAME[k]);
  if(weak.length)out.push('Чаще всего пропускаешь: '+weak.join(', ')+'. Начинай день с этого.');
  if(r.hardWords.length)out.push('Трудные слова, придумай с ними предложения: '+r.hardWords.slice(0,8).join(', ')+'.');
  return out;
}
V.stats=()=>{
  const start=new Date();start.setDate(start.getDate()-(start.getDay()+6)%7-7*25);
  let cells='';for(let i=0;i<182;i++){const d=new Date(start);d.setDate(d.getDate()+i);const s=S.days[dstr(d)]?.sec||0,a=s?Math.min(1,.25+s/(S.minutes*60)):0;cells+=`<i title="${dstr(d)}: ${fmt(s)}" style="${a?`background:rgba(209,254,23,${a})`:''}"></i>`}
  const week=[...Array(14)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-i);return[dstr(d),S.days[dstr(d)]]}).filter(x=>x[1]);
  return {html:`<h1>Прогресс</h1><div class="stats"><div><b>${streak()}</b>дней подряд</div><div><b>${learned()}</b>слов выучено</div><div><b>${Object.keys(S.srs).length}</b>слов в работе</div><div><b>${Object.values(S.videos).filter(v=>v.done).length}</b>видео досмотрено</div></div>
  <h2>Как ты учишься</h2><div class="box">${assess().map(x=>`<p>${esc(x)}</p>`).join('')}<button class="go mt" id="coach">Разбор и план от BMO</button><div id="plan" class="pre mt">${md(S.advice||'')}</div></div>
  <h2>Дни занятий за полгода</h2><div class="heat">${cells}</div>
  <h2>Последние дни</h2><table>${week.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${fmt(v.sec)}</td><td>${Object.values(v.done).filter(Boolean).length} заданий</td><td>${esc(v.words)} слов, ${esc(v.msgs)} реплик</td></tr>`).join('')}</table>
  <h2>Результаты тестов</h2><table>${S.scores.slice(-20).reverse().map(x=>`<tr><td>${esc(x.d)}</td><td>${esc(x.what)}</td><td><b>${esc(x.score)}</b></td></tr>`).join('')||'<tr><td class="mute">Пока нет. Сдай экзамен или пробный IELTS.</td></tr>'}</table>
  <h2>Мои ошибки из разговоров</h2>${S.mistakes.slice(-30).reverse().map(fixHtml).join('')||'<div class="mute">Здесь появятся ошибки, которые найдёт ИИ.</div>'}`,
  init(){$('#coach').onclick=e=>aiCoach(e.target)}};
};
const fixHtml=f=>`<div class="fix"><s>${esc(f.wrong)}</s> <b>${esc(f.right)}</b><div class="small">${esc(f.why)}</div></div>`;

V.materials=()=>{
  const L=(u,t,d)=>`<tr><td><a href="${u}" target="_blank" rel="noopener">${t}</a></td><td class="mute">${d}</td></tr>`;
  return {html:`<h1>Материалы</h1><h2>Учебники</h2><p>Открой свой PDF прямо здесь. Файл никуда не отправляется.</p><input type="file" id="pdf" accept="application/pdf" class="mt"><div id="pv"></div>
  <p class="mute small mt">На ноуте в «Загрузках»: Essential_Grammar_in_Use_Russk (начальный) и English_Grammar_in_Use_3ed (средний).</p>
  <h2>IELTS: настоящие пробные задания бесплатно</h2><table>${L('https://ielts.org/take-a-test/preparation-resources/sample-test-questions','IELTS.org','Официальные примеры заданий')}${L('https://takeielts.britishcouncil.org/take-ielts/prepare/free-ielts-english-practice-tests','British Council','Официальные пробные тесты')}${L('https://ielts.idp.com/prepare','IDP IELTS','Подготовка от организатора экзамена')}</table>
  <h2>Практика</h2><table>${L('https://learnenglish.britishcouncil.org/','LearnEnglish','Уроки по уровням')}${L('https://www.bbc.co.uk/learningenglish/','BBC Learning English','Подкасты и видео')}${L('https://dictionary.cambridge.org/ru/','Cambridge Dictionary','Словарь с произношением')}${L('https://youglish.com/','YouGlish','Как слово звучит в настоящих видео')}${L('https://apps.ankiweb.net/','Anki','Ещё карточки, по желанию')}${L('https://lyricstranslate.com/','LyricsTranslate','Тексты песен с переводом')}</table>`,
  init(){$('#pdf').onchange=e=>{const f=e.target.files[0];if(!f)return;const u=URL.createObjectURL(f);$('#pv').innerHTML=`<p class="mt"><a href="${u}" target="_blank">Открыть в отдельной вкладке</a></p><iframe src="${u}" title="Учебник" style="width:100%;height:75vh;border:0;margin-top:8px"></iframe>`}}};
};

V.settings=()=>({html:`<h1>Настройки</h1><h2>Ключ ИИ</h2>
  <p>Собеседник, переводчик и тесты IELTS работают на Gemini от Google. Ключ бесплатный в пределах лимитов:</p>
  <p class="mt">1. Открой <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> и войди в Google.<br>2. Нажми «Create API key» и скопируй ключ.<br>3. Вставь сюда и нажми «Сохранить».</p>
  <div class="row mt"><input type="password" id="k" value="${esc(S.key)}" placeholder="Вставь ключ" style="max-width:420px"><button class="go" id="ks">Сохранить</button><button id="kt">Проверить</button></div>
  <p class="mute small mt">Ключ хранится только в этом браузере. Никому его не отправляй. На бесплатном тарифе Google может использовать переписку для улучшения своих моделей, поэтому не пиши личное.</p>
  <h3>Модель</h3><div class="row"><select id="md"><option>${esc(S.model)}</option></select><button id="ml">Загрузить список</button></div>
  <h2>Перенос между ноутом и телефоном</h2><div class="row"><button id="ex">Скачать копию прогресса</button><label>Загрузить копию <input type="file" id="im" accept=".json"></label></div>`,
  init(){$('#ks').onclick=()=>{S.key=$('#k').value.trim();save();toast('Ключ сохранён')};
    $('#kt').onclick=async e=>{S.key=$('#k').value.trim();save();await run(e.target,async()=>{toast((await ai([{text:'Say "Ready" and nothing else.'}])).slice(0,60))})};
    $('#ml').onclick=e=>run(e.target,async()=>{const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100',{headers:{'x-goog-api-key':S.key}});const j=await r.json();if(!r.ok)throw Error(j.error?.message);
      $('#md').innerHTML=j.models.filter(m=>m.supportedGenerationMethods?.includes('generateContent')).map(m=>{const n=m.name.replace('models/','');return`<option ${n===S.model?'selected':''}>${esc(n)}</option>`}).join('');toast('Выбери модель из списка')});
    $('#md').onchange=e=>{S.model=e.target.value;save()};
    $('#ex').onclick=()=>download('english-progress.json',JSON.stringify({...S,key:''}));
    $('#im').onchange=async e=>{try{const j=JSON.parse(await e.target.files[0].text());if(!j.days||!j.srs)throw 0;S=Object.assign({},DEF,j,{key:S.key});save();toast('Прогресс загружен');render()}catch(x){toast('Это не копия прогресса')}}}});
function download(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download=name;a.click()}

const NAV=[['home','Сегодня'],['videos','Видео'],['words','Слова'],['chat','Разговор'],['translate','Переводчик'],['ielts','IELTS'],['exam','Экзамены'],['materials','Материалы'],['stats','Прогресс'],['settings','Настройки']];
function render(view){
  const id=V[location.hash.slice(1)]?location.hash.slice(1):'home';
  stopVideo();window.speechSynthesis?.cancel();window.stopRec?.();
  $('#nav').innerHTML='<b>BMO ИИ</b>'+NAV.map(([k,n])=>`<a href="#${k}" class="${k===id?'on':''}">${n}</a>`).join('');
  const v=view?.html?view:V[id]();$('#view').innerHTML=v.html;v.init?.($('#view'));
}
function start(){addEventListener('hashchange',()=>{render();scrollTo(0,0)});today();save();render();
  if('serviceWorker' in navigator&&location.protocol!=='file:'){const had=!!navigator.serviceWorker.controller;let again=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!again){again=true;location.reload()}});navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{})}
  if(location.protocol==='file:')toast('Открой через «Запустить.bat», иначе видео не заработают')}
