/* ---------- общий тест и повторение всего пройденного ---------- */
S.rev=S.rev||{};S.lessons=S.lessons||{};S.vtests=S.vtests||{};
const shuffled=a=>[...a].sort(()=>Math.random()-.5);
const mix=q=>{const right=q.o[q.a],o=shuffled(q.o);return{q:q.q,o,a:o.indexOf(right),why:q.why}};
function remember(q,ok,src){const k=src+'|'+q.q,c=S.rev[k]||(S.rev[k]={q:q.q,o:q.o,a:q.a,why:q.why||'',src,iv:0});
  c.q=q.q;c.o=q.o;c.a=q.a;c.iv=ok?(c.iv?c.iv*2.5:1):0;c.due=Date.now()+(ok?c.iv*DAY:6e4)}
const dueRev=()=>Object.values(S.rev).filter(c=>c.due<=Date.now());
function quizUI(el,list,src,done){
  if(!el)return;const qs=list.map(mix);
  el.innerHTML=`<form>${qs.map((q,i)=>`<div class="q box" data-i="${i}"><b>${i+1}. ${esc(q.q)}</b>${q.o.map((o,j)=>`<label><input type="radio" name="${i}" value="${j}">${esc(o)}</label>`).join('')}<div class="small mute ex"></div></div>`).join('')}<div class="row"><button class="go">Сдать тест</button><b class="sc"></b></div></form>`;
  const f=$('form',el);f.onsubmit=e=>{e.preventDefault();let n=0;qs.forEach((q,i)=>{const c=$(`input[name="${i}"]:checked`,f),ok=!!c&&+c.value===q.a,box=$(`[data-i="${i}"]`,f);n+=ok?1:0;box.className='q box '+(ok?'ok':'bad');$('.ex',box).textContent=(ok?'Верно. ':'Правильно: '+q.o[q.a]+'. ')+(q.why||'');remember(q,ok,src)});
    const pct=Math.round(n/qs.length*100);$('.sc',f).textContent=`${n} из ${qs.length} (${pct}%). Вопросы вернутся в «Повторении».`;S.scores.push({d:dstr(),what:src,score:pct+'%'});S.scores=S.scores.slice(-200);$('button.go',f).disabled=true;save();done?.(pct);window.faceMood?.(pct>=80?'laugh':pct>=50?'happy':'sad')};
}
V.review=()=>{const due=dueRev(),total=Object.keys(S.rev).length;
  return{html:`<h1>Повторение</h1><p class="mute">Сюда попадает всё, что ты сдавал(а): уроки, видео, экзамены, IELTS. Забытое приходит чаще, знакомое всё реже. Слова повторяются в разделе «Слова».</p>
  <div class="stats"><div><b>${due.length}</b>вопросов ждут</div><div><b>${total}</b>всего в памяти</div></div><div id="rv" class="mt"></div>`,
  init(){if(due.length)quizUI($('#rv'),shuffled(due).slice(0,15),'Повторение',()=>setTimeout(()=>{},0));else $('#rv').innerHTML=`<div class="box">${total?'На сейчас всё повторено. Возвращайся позже.':'Пока пусто. Сдай любой тест в уроках, и вопросы появятся здесь.'}</div>`}}};

/* ---------- уроки по порядку ---------- */
let openLesson=null;
const nextLesson=()=>{const from=COURSE.findIndex(c=>c[0]>=S.level);for(let i=Math.max(0,from);i<COURSE.length;i++)if(!S.lessons[i])return i;return -1};
const lessonQs=c=>c[4].split(';').map(s=>{const p=s.split('|');return{q:p[0],o:p.slice(1),a:0}});
V.lessons=()=>{
  if(openLesson===null){const n=nextLesson();return{html:`<h1>Уроки</h1><p class="mute">Идут по порядку: прочитай объяснение, повтори примеры вслух, сдай тест. Тест можно сдать сразу или позже.</p>
    <div class="list mt">${COURSE.map((c,i)=>`<button class="item" data-l="${i}"><span class="num">${i+1}</span><span><b>${esc(c[1])}</b><small>${c[0]} · ${S.lessons[i]?'тест сдан на '+S.lessons[i]+'%':i===n?'следующий для тебя':'не пройден'}</small></span><i>${S.lessons[i]>=80?'[[check]]':'›'}</i></button>`).join('')}</div>`,
    init(){$$('[data-l]').forEach(b=>b.onclick=()=>{openLesson=+b.dataset.l;render();scrollTo(0,0)})}}}
  const i=openLesson,c=COURSE[i],ex=c[3].split(';').map(x=>x.split('='));
  return{html:`<button id="bk">← Все уроки</button><h1 class="mt">Урок ${i+1}. ${esc(c[1])}</h1><div class="box mt"><p>${esc(c[2])}</p></div>
  <h2>Примеры: нажми, послушай, повтори</h2><div class="list">${ex.map(([e,r])=>`<button class="item" data-say="${esc(e)}"><span class="num">[[sound]]</span><span><b>${esc(e)}</b><small>${esc(r)}</small></span></button>`).join('')}</div>
  <div class="row mt"><button id="five">Объясни проще</button><button id="now" class="go">Сдать тест сейчас</button><button id="later">Позже</button></div><div id="lq" class="mt"></div>`,
  init(){$('#bk').onclick=()=>{openLesson=null;render()};$$('[data-say]').forEach(b=>b.onclick=()=>say(b.dataset.say));
    $('#now').onclick=()=>quizUI($('#lq'),lessonQs(c),'Урок '+(i+1),pct=>{S.lessons[i]=Math.max(S.lessons[i]||0,pct);today().done.grammar=1;save()});
    $('#later').onclick=()=>{toast('Тест никуда не денется: урок останется непройденным');openLesson=null;render()};
    $('#five').onclick=()=>{window.askPersik='Объясни тему «'+c[1]+'» как пятилетнему, с примерами';location.hash='chat'}}};
};

/* ---------- видео: урок за уроком, продолжить, тест по просмотренному ---------- */
const videoList=k=>{if(BL[k])return BL[k].v.map((id,i)=>({id,n:i+1,title:`${k}, урок ${i+1}`,topic:BL[k].t[i]||'',min:+((LESSONS[k]||'').split(' ').find(s=>s.startsWith(id+':'))||':0').split(':')[1]}));
  const l=k==='Мои ссылки'?S.own:EXTRA[k]||[];return l.map(([id,title,min],i)=>({id,n:i+1,title,topic:'',min}))};
const groupNames=()=>[...Object.keys(BL),...Object.keys(EXTRA),'Мои ссылки'];
const findVideo=id=>{for(const k of groupNames()){const v=videoList(k).find(v=>v.id===id);if(v)return[k,v]}return[null,null]};
let openVideo=null;
const seenText=id=>{const x=S.videos[id];if(!x||!x.seen&&!x.done)return'Не смотрел(а)';if(x.done)return'Посмотрено';return'Посмотрено до '+fmt(x.seen)+(x.d?' из '+fmt(x.d):'')};
V.videos=()=>{
  const names=groupNames();if(!names.includes(tab))tab=BL[S.level]?S.level:'A0';const list=videoList(tab);
  if(openVideo){const[,v]=findVideo(openVideo);if(!v){openVideo=null;return V.videos()}
    const x=S.videos[v.id]||{},nx=list[v.n];
    return{html:`<button id="bk">← Все видео</button><h1 class="mt">${esc(v.title)}</h1><p class="mute">${esc(v.topic)}</p>
    <div class="player mt"><div id="yt"></div></div>
    <div class="row mt">${x.seen>10&&!x.done?`<button class="go" id="res">[[play]] Продолжить с ${fmt(x.t||x.seen)}</button><button id="beg">Сначала</button>`:`<button class="go" id="beg">[[play]] Смотреть</button>`}<button id="mk">${x.done?'Снять отметку':'Отметить посмотренным'}</button>${nx?`<button id="nx">Следующий урок →</button>`:''}</div>
    <p class="mt" id="pos">${seenText(v.id)}</p>
    <div class="box mt"><b>Тест по тому, что ты посмотрел(а)</b><p class="small mute">Вопросы составляются только по части видео до той минуты, до которой ты дошёл(ла). Нужен ключ ИИ и интернет.</p><div class="row mt"><button class="go" id="vt">Сдать сейчас</button><button id="vl">Сдать позже</button>${S.vtests[v.id]?'<button id="vr">Пересдать прошлый тест</button>':''}</div><div id="vq" class="mt"></div></div>`,
    init(){$('#bk').onclick=()=>{openVideo=null;render()};
      const play=from=>startPlayer(v.id,from);
      if($('#res'))$('#res').onclick=()=>play(x.t||x.seen);$('#beg').onclick=()=>play(0);
      startPlayer(v.id,x.done?0:x.t||0,true);
      $('#mk').onclick=()=>{const y=S.videos[v.id]||(S.videos[v.id]={t:0,d:v.min*60});y.done=!y.done;save();render()};
      if($('#nx'))$('#nx').onclick=()=>{openVideo=nx.id;render();scrollTo(0,0)};
      $('#vl').onclick=()=>{S.pending=[...new Set([...(S.pending||[]),v.id])];save();toast('Напомню на странице «Сегодня»')};
      $('#vt').onclick=e=>videoTest(v,e.target);
      if($('#vr'))$('#vr').onclick=()=>quizUI($('#vq'),S.vtests[v.id],'Видео '+v.title)}}}
  return{html:`<h1>Видео</h1><div class="row mt"><button data-bigvideo>Большой тест по просмотренному</button></div><div class="chips mt">${names.map(k=>`<button data-g="${esc(k)}" class="${k===tab?'on':''}">${BL[k]?'Бебрис '+k:k}</button>`).join('')}</div>
  <p class="mute small mt">Посмотрено ${list.filter(v=>S.videos[v.id]?.done).length} из ${list.length}. ${BL[tab]?'Темы определены по расшифровке начала урока, возможны неточности.':''}</p>
  <div class="list mt">${list.map(v=>{const x=S.videos[v.id],p=x?.done?100:x?.d?x.seen/x.d*100:0;return`<button class="item vrow" data-v="${v.id}"><img loading="lazy" src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt=""><span><b>${v.n}. ${esc(v.title)}</b><small>${esc(v.topic)}</small><small>${v.min?v.min+' мин · ':''}${seenText(v.id)}</small><span class="bar"><i style="width:${p||0}%"></i></span></span></button>`}).join('')||'<p class="mute">Пусто. Добавь ссылку ниже.</p>'}</div>
  <h2>Добавить своё видео</h2><div class="row"><input id="url" placeholder="Ссылка YouTube" style="flex:1;min-width:200px"><button id="add">Добавить</button></div>`,
  init(){$$('[data-g]').forEach(b=>b.onclick=()=>{tab=b.dataset.g;render()});$$('[data-v]').forEach(b=>b.onclick=()=>{openVideo=b.dataset.v;render();scrollTo(0,0)});
    $('#add').onclick=()=>{const id=ytId($('#url').value);if(!id)return toast('Не похоже на ссылку YouTube');S.own.push([id,'Моё видео '+(S.own.length+1),0]);tab='Мои ссылки';save();render()}}};
};
function startPlayer(id,from,cueOnly){
  stopVideo();cur=id;const holder=$('#yt')?.parentElement;if(!holder)return;holder.innerHTML='<div id="yt"></div>';
  const boot=()=>{let last=null;player=new YT.Player('yt',{videoId:id,playerVars:{start:Math.floor(from||0),rel:0,playsinline:1,autoplay:cueOnly?0:1},events:{onStateChange:e=>playing=e.data===1}});
    poll=setInterval(()=>{if(!player?.getCurrentTime||!playing)return;const t=player.getCurrentTime(),d=player.getDuration(),x=S.videos[id]||(S.videos[id]={});
      x.t=t;x.d=d;
      // «посмотрено до» растёт только при обычном просмотре, перемотка вперёд не засчитывается
      if(last!==null&&t>last&&t-last<8){today().video+=t-last;if(last<=(x.seen||0)+8)x.seen=Math.max(x.seen||0,t)}
      last=t;if(d&&x.seen/d>.92)x.done=true;save();const el=$('#pos');if(el)el.textContent=seenText(id)},2000)};
  if(window.YT?.Player)boot();else{window.onYouTubeIframeAPIReady=boot;if(!$('#ytapi')){const s=document.createElement('script');s.id='ytapi';s.src='https://www.youtube.com/iframe_api';s.onerror=()=>toast('Нет интернета: видео не открыть');document.head.append(s)}}
}
function videoTest(v,btn){const x=S.videos[v.id]||{},upTo=Math.floor(x.done?(x.d||v.min*60):x.seen||0);
  if(upTo<60)return toast('Посмотри хотя бы минуту, потом будет тест');
  run(btn,async()=>{const r=await ai([{fileData:{fileUri:'https://www.youtube.com/watch?v='+v.id,mimeType:'video/*'},videoMetadata:{startOffset:Math.max(0,upTo-3600)+'s',endOffset:upTo+'s'}},
      {text:`This is a Russian-language English lesson. Make 6 multiple-choice questions ONLY about what is explained in this fragment. Questions in Russian or English, 3 options each. JSON: [{"q":"","o":["","",""],"a":0,"why":"по-русски"}]`}],{json:true,video:true});
    S.vtests[v.id]=r;S.pending=(S.pending||[]).filter(i=>i!==v.id);save();quizUI($('#vq'),r,'Видео '+v.title)})}

/* ---------- экзамен по уровню тоже идёт в повторение ---------- */
V.exam=()=>{if(!quiz)quiz={l:S.level,q:QUIZ[S.level].map(([t,o,a])=>[t,o,a])};
  return{html:`<h1>Экзамен по уровню</h1><div class="chips mt">${LEVELS.map(l=>`<button data-l="${l}" class="${l===quiz.l?'on':''}">${l}</button>`).join('')}<button id="aiq">[[spark]] Новый тест от ИИ</button></div><div id="ex" class="mt"></div>`,
  init(){$$('[data-l]').forEach(b=>b.onclick=()=>{const l=b.dataset.l;quiz={l,q:QUIZ[l]};render()});$('#aiq').onclick=e=>aiQuiz(e.target);
    quizUI($('#ex'),shuffled(quiz.q.map(([q,o,a,why])=>({q,o,a,why}))),'Экзамен '+quiz.l,p=>{if(p>=80){today().done.ielts=1;save()}})}}};

/* ---------- диалоги ---------- */
V.dialogs=()=>({html:`<h1>Диалоги</h1>${DIALOGS.map(([n,l],i)=>`<details class="box mt"><summary><b>${i+1}. ${n}</b></summary>${l.split(';').map(s=>{const[e,r]=s.split('|');return`<button class="item" data-say="${esc(e)}"><span class="num">[[sound]]</span><span><b>${esc(e)}</b><small>${esc(r)}</small></span></button>`}).join('')}<div class="row mt"><button data-q="${i}" class="go">Тест по диалогу</button><button data-r="${esc(n)}">Разыграть с BMO</button></div><div class="mt" id="dq${i}"></div></details>`).join('')}`,
  init(){$$('[data-say]').forEach(b=>b.onclick=()=>say(b.dataset.say));
    $$('[data-q]').forEach(b=>b.onclick=()=>{const i=b.dataset.q;quizUI($('#dq'+i),DIALOGS[i][2].split(';').map(s=>{const p=s.split('|');return{q:p[0],o:p.slice(1),a:0}}),'Диалог '+DIALOGS[i][0])});
    $$('[data-r]').forEach(b=>b.onclick=()=>{window.askPersik=`Let's role-play the situation «${b.dataset.r}». You start.`;location.hash='chat'})}});

/* ---------- календарь ---------- */
let calShift=0,calDay=dstr();
const MONTHS='Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь'.split(' ');
V.calendar=()=>{const now=new Date(),m=new Date(now.getFullYear(),now.getMonth()+calShift,1),pad=(m.getDay()+6)%7,len=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();
  const keys=[...Array(len)].map((_,i)=>dstr(new Date(m.getFullYear(),m.getMonth(),i+1))),month=keys.map(k=>S.days[k]).filter(d=>d?.sec>0);
  const hm=s=>s>=3600?`${Math.floor(s/3600)} ч ${Math.floor(s/60)%60} м`:`${Math.round(s/60)} мин`,d=S.days[calDay];
  return{html:`<h1>Календарь</h1><div class="row mt"><button id="pm">‹</button><b style="min-width:170px;text-align:center">${MONTHS[m.getMonth()]} ${m.getFullYear()}</b><button id="nm">›</button></div>
  <div class="cal mt">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(x=>`<small>${x}</small>`).join('')}${'<span></span>'.repeat(pad)}${keys.map((k,i)=>{const x=S.days[k],s=x?.sec||0;return`<button data-d="${k}" class="${s>=300?'done':x?'was':''} ${k===calDay?'sel':''}"><b>${i+1}</b><em>${s>=60?hm(s):x?'заходил(а)':''}</em></button>`}).join('')}</div>
  <div class="box mt"><b>${calDay}</b><p>${d?`Учёба: ${hm(d.sec)}. Заданий выполнено: ${Object.values(d.done).filter(Boolean).length}. Слов: ${d.words}. Реплик с BMO: ${d.msgs}. Видео: ${hm(d.video||0)}.`:'В этот день ты не заходил(а).'}</p></div>
  <div class="stats"><div><b>${month.length}</b>дней в этом месяце</div><div><b>${hm(month.reduce((a,x)=>a+x.sec,0))}</b>за месяц</div><div><b>${streak()}</b>дней подряд</div></div>`,
  init(){$('#pm').onclick=()=>{calShift--;render()};$('#nm').onclick=()=>{calShift++;render()};$$('[data-d]').forEach(b=>b.onclick=()=>{calDay=b.dataset.d;render()})}}};

/* ---------- главная ---------- */
const APPROACH=[[30,'Коротко: только главное. Слова, один кусок видео или урока и пара фраз вслух. Важна ежедневность.'],[60,'Базовый час: видео → тот же материал в уроке с тестом → слова → разговор.'],[120,'Два часа: добавляются письмо и аудирование. Сначала впитываешь, потом сам(а) говоришь и пишешь.'],[180,'Три часа: добавляются тесты и IELTS. Между блоками перерыв 5–10 минут.'],[300,'Интенсив: два захода, утром новое, вечером повторение и разговор. Без перерывов мозг не запомнит.']];
function nextVideo(){const k=BL[S.level]?S.level:'A0';return videoList(k).find(v=>!S.videos[v.id]?.done)}
const baseHome=V.home;
V.home=()=>{const base=baseHome(),n=nextLesson(),v=nextVideo(),due=dueRev().length,pend=(S.pending||[]).map(findVideo).filter(x=>x[1]),x=v&&S.videos[v.id];
  const card=(icon,title,sub,attr)=>`<button class="item" ${attr}><span class="num">${icon}</span><span><b>${esc(title)}</b><small>${esc(sub)}</small></span><i>›</i></button>`;
  const next=`<h2>Что делать дальше</h2><div class="list">${v?card('[[play]]',`Видео: ${v.title}`,x?.seen>10?'Продолжить с '+fmt(x.t):v.topic||'Смотри и повторяй вслух',`data-ov="${v.id}"`):''}${n>=0?card('[[book]]',`Урок ${n+1}: ${COURSE[n][1]}`,'Объяснение, примеры и тест',`data-ol="${n}"`):''}${due?card('[[repeat]]','Повторение',due+' вопросов ждут','data-go="review"'):''}${pend.map(([,p])=>card('[[test]]','Отложенный тест',p.title,`data-ov="${p.id}"`)).join('')}${card('','Поговорить с BMO','Проверит ошибки и объяснит','data-go="chat"')}</div>
  <p class="box mt">${APPROACH.reduce((a,[m,t])=>S.minutes>=m?t:a,APPROACH[0][1])}</p><h2>План по минутам</h2>`;
  return{html:base.html.replace('<div class="track"',next+'<div class="track"'),init(r){base.init(r);
    $$('[data-ov]',r).forEach(b=>b.onclick=()=>{openVideo=b.dataset.ov;tab=findVideo(openVideo)[0];location.hash='videos'});
    $$('[data-ol]',r).forEach(b=>b.onclick=()=>{openLesson=+b.dataset.ol;location.hash='lessons'})}}};

/* ---------- кейс по английскому целиком ---------- */
V.case=()=>({html:`<div class="row"><h1 style="flex:1">Кейс английского</h1><a href="case.html" target="_blank">Открыть на весь экран</a></div><iframe class="case mt" src="case.html" title="Кейс английского"></iframe>`});

/* ---------- готовые задания IELTS без интернета ---------- */
const prevIelts=V.ielts;
V.ielts=()=>{const b=prevIelts();return{html:b.html+`<h2>Готовые задания без интернета</h2><div class="row">${MINI.map((t,i)=>`<button data-mini="${i}">${t.kind==='reading'?'[[book]]':'[[sound]]'} ${esc(t.title)}</button>`).join('')}</div><div id="mini" class="mt"></div>`,
  init(r){b.init(r);$$('[data-mini]').forEach(btn=>btn.onclick=()=>{const t=MINI[btn.dataset.mini];$('#mini').innerHTML=(t.kind==='listening'?'<button class="go" id="mp">[[play]] Прослушать</button>':`<div class="box pre">${esc(t.text)}</div>`)+'<div id="mq" class="mt"></div>';
    if($('#mp'))$('#mp').onclick=()=>say(t.text,.95);quizUI($('#mq'),t.questions,'IELTS '+t.title,()=>today().done.ielts=1)})}}};

document.addEventListener('click',e=>{if(e.target.closest('[data-bigvideo]')){S.testSrc='video';save();location.hash='exam'}});
