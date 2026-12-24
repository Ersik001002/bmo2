/* ---------- журнал занятий: когда зашёл, что делал, сколько учился. Хранится без срока ---------- */
S.log=S.log||{};
const hhmm=(d=new Date())=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
const SECTION={home:'Главная',chat:'Разговор с BMO',words:'Слова',translate:'Переводчик',lessons:'Уроки',videos:'Видео',dialogs:'Диалоги',music:'Музыка',cinema:'Кино',case:'Кейс',materials:'Материалы',review:'Повторение',exam:'Экзамены',ielts:'Экзамен',games:'Игры',calendar:'Календарь',stats:'Прогресс',tools:'Калькулятор',settings:'Настройки',timer:'Таймер',journal:'Журнал'};
function whatNow(){const h=location.hash.slice(1)||'home';let what=SECTION[h]||h;
  if(h==='videos'&&openVideo){const v=findVideo(openVideo)[1];const x=S.videos[openVideo];if(v)what='Видео: '+v.title+(x?.t?' (до '+fmt(x.t)+')':'')}
  if(h==='lessons'&&openLesson!==null&&COURSE[openLesson])what='Урок: '+COURSE[openLesson][1];
  if(h==='words'&&typeof wtab!=='undefined')what='Слова: '+({dict:'словарь',core:'важные',themes:'темы',learn:'тренировка',fold:'метод складывания'}[wtab]||'');
  return what}
const dayLog=()=>S.log[dstr()]||(S.log[dstr()]={v:[],a:[]});
let visit=null,lastTick=Date.now();
function track(){
  const now=Date.now(),gap=Math.min(15,(now-lastTick)/1000);lastTick=now;
  const active=playing||busy||window.liveListening||(!document.hidden&&now-lastAct<90000);
  if(document.hidden&&!playing&&!window.liveListening)return;
  const L=dayLog();
  if(!visit||!L.v.includes(visit)&&!(visit=L.v.find(x=>x[0]===visit[0]))||now-visit[3]>5*60000){visit=[hhmm(),hhmm(),0,now];L.v.push(visit)}
  visit[1]=hhmm();visit[3]=now;if(active)visit[2]+=gap;
  if(active){const what=whatNow().replace(/ \(до [\d:]+\)$/,''),full=whatNow(),last=L.a.at(-1);
    if(last&&last[1].replace(/ \(до [\d:]+\)$/,'')===what){last[1]=full;last[2]+=gap}else L.a.push([hhmm(),full,gap])}
}
setInterval(()=>{track();save()},10000);
addEventListener('hashchange',()=>{track()});addEventListener('beforeunload',()=>{track();save()});
document.addEventListener('visibilitychange',()=>{lastTick=Date.now();if(document.hidden)save()});

const hours=sec=>sec<3600?Math.round(sec/60)+' мин':(sec/3600).toFixed(1)+' ч';
const sumDays=from=>Object.entries(S.days).filter(([k])=>k>=from).reduce((a,[,d])=>a+d.sec,0);
let jmonth='';
V.journal=()=>{
  track();const n=new Date(),ago=x=>{const d=new Date();d.setDate(d.getDate()-x);return dstr(d)};
  const months={};Object.entries(S.days).forEach(([k,d])=>{const m=k.slice(0,7);months[m]=months[m]||[0,0];months[m][0]+=d.sec;if(d.sec>=60)months[m][1]++});
  const keys=Object.keys(S.days).sort().reverse();if(!jmonth||!months[jmonth])jmonth=dstr(n).slice(0,7);
  const name=m=>new Date(m+'-01T00:00').toLocaleDateString('ru-RU',{month:'long',year:'numeric'});
  return{html:`<h1>Журнал занятий</h1><div class="stats"><div><b>${hours(sumDays(dstr()))}</b>сегодня</div><div><b>${hours(sumDays(ago(6)))}</b>за неделю</div><div><b>${hours(sumDays(ago(29)))}</b>за месяц</div><div><b>${hours(sumDays(ago(364)))}</b>за год</div><div><b>${hours(sumDays(''))}</b>за всё время</div></div>
  <h2>По месяцам</h2><div class="chips">${Object.keys(months).sort().reverse().map(m=>`<button data-mo="${m}" class="${m===jmonth?'on':''}">${name(m)}: ${hours(months[m][0])}, ${months[m][1]} дн.</button>`).join('')||'<span class="mute">Пока пусто</span>'}</div>
  <div class="mt">${keys.filter(k=>k.startsWith(jmonth)).map((k,i)=>{const L=S.log[k]||{v:[],a:[]};return`<details class="box mt" ${i===0?'open':''}><summary><b>${new Date(k+'T00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',weekday:'short'})}</b> · ${hours(S.days[k].sec)}</summary>
    ${L.v.length?`<p class="mt mute small">Заходы: ${L.v.map(x=>x[0]+'–'+x[1]).join(', ')}</p><table>${L.a.filter(x=>x[2]>=8).map(x=>`<tr><td>${x[0]}</td><td>${esc(x[1])}</td><td>${x[2]<60?Math.round(x[2])+' сек':Math.round(x[2]/60)+' мин'}</td></tr>`).join('')}</table>`:'<p class="mt mute small">Подробной записи за этот день нет.</p>'}</details>`}).join('')}</div>
  <p class="mute small mt">Записи хранятся в этом браузере без срока. Чтобы не потерять их при переустановке, скачай копию прогресса в настройках.</p>`,
  init(){$$('[data-mo]').forEach(b=>b.onclick=()=>{jmonth=b.dataset.mo;render()})}}};

/* ---------- таймер и будильник: учёба, отдых, снова учёба ---------- */
let pomo=null;try{pomo=JSON.parse(localStorage.getItem('bmoo_timer'))}catch(e){}
const keepTimer=()=>localStorage.setItem('bmoo_timer',JSON.stringify(pomo));
let actx=null,planned=[];
function cancelBeeps(){planned.forEach(o=>{try{o.stop()}catch(e){}});planned=[]}
// сигнал ставится в звуковую очередь заранее, поэтому звонит вовремя и при свёрнутом окне
function beepAt(ms,times=6){actx=actx||new AudioContext();actx.resume();const at=actx.currentTime+Math.max(0,(ms-Date.now())/1000);
  for(let i=0;i<times;i++){const o=actx.createOscillator(),g=actx.createGain(),t=at+i*.55;o.frequency.value=i%2?990:780;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.35,t+.03);g.gain.linearRampToValueAtTime(0,t+.4);o.connect(g).connect(actx.destination);o.start(t);o.stop(t+.45);planned.push(o)}}
const PHASE={study:'Учёба',rest:'Отдых',alarm:'Будильник'};
function startPhase(type,minutes){cancelBeeps();pomo={...pomo,type,total:minutes*60,end:Date.now()+minutes*60000,left:null};keepTimer();beepAt(pomo.end);chip()}
function notify(title,body){toast(title+'. '+body);window.faceMood?.('excited',6000);if(window.Notification?.permission==='granted')new Notification(title,{body,icon:'icon-192.png'})}
function finish(){
  const p=pomo;
  if(p.type==='study'){const last=p.round>=p.rounds;notify('Время учёбы закончилось',last?'Все круги пройдены, молодец':'Отдохни '+p.rest+' мин');if(last){pomo=null;keepTimer()}else startPhase('rest',p.rest),beepAt(Date.now())}
  else if(p.type==='rest'){notify('Отдых закончился','Пора учиться, круг '+(p.round+1));pomo.round++;startPhase('study',p.study);beepAt(Date.now())}
  else{notify('Будильник',p.note||'Время!');pomo=null;keepTimer()}
  chip();if(location.hash==='#timer')render();
}
const remain=()=>pomo?(pomo.left??Math.max(0,pomo.end-Date.now()))/1000:0;
function chip(){let c=$('#tchip');if(!c){c=document.createElement('button');c.id='tchip';c.onclick=()=>location.hash='timer';document.body.append(c)}
  c.hidden=!pomo||location.hash==='#timer';if(pomo)c.textContent=PHASE[pomo.type]+' '+fmt(remain())}
setInterval(()=>{if(pomo&&pomo.left==null&&Date.now()>=pomo.end)finish();else{chip();}},1000);
if(pomo&&pomo.left==null&&pomo.end>Date.now())document.addEventListener('pointerdown',()=>{if(pomo&&!planned.length&&pomo.left==null)beepAt(pomo.end)},{once:true});
/* перекидные часы: две огромные группы цифр с линией посередине */
const FLIP_COLORS={white:'#e9e7e2',blue:'#86bdfd',lime:'#d1fe17',pink:'#ff9dc4'};
const two=n=>String(n).padStart(2,'0');
function parts(){const n=new Date();
  if(!pomo)return{a:two(n.getHours()),b:two(n.getMinutes()),s:two(n.getSeconds()),top:n.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'}),label:'часы'};
  const r=Math.ceil(remain()),h=Math.floor(r/3600),m=Math.floor(r/60)%60,sec=r%60;
  return{a:h?String(h):two(m),b:two(h?m:sec),s:h?two(sec):'',top:hhmm(),label:PHASE[pomo.type]+(pomo.type!=='alarm'?' '+pomo.round+'/'+pomo.rounds:'')+(pomo.left!=null?' · пауза':'')}}
const flipCard=v=>`<div class="fc" data-v="${v}"><span class="t">${v}</span><span class="b">${v}</span></div>`;
function setCard(el,v){const old=el.dataset.v;if(old===v)return;el.dataset.v=v;
  el.innerHTML=`<span class="t">${v}</span><span class="b">${old}</span><span class="ft">${old}</span><span class="fb">${v}</span>`;
  clearTimeout(el.timer);el.timer=setTimeout(()=>{el.innerHTML=`<span class="t">${v}</span><span class="b">${v}</span>`},560)}
function paintClock(){const box=$('.flip');if(!box)return;const p=parts(),c=$$('.fc',box);setCard(c[0],p.a);setCard(c[1],p.b);
  $('.fsec',box).textContent=p.s;$('.ftop',box).textContent=p.top;$('.flab',box).textContent=p.label}
setInterval(paintClock,250);
const flipFull=on=>{document.body.classList.toggle('flipfull',on);if(on)document.documentElement.requestFullscreen?.().catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen()};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)document.body.classList.remove('flipfull')});
addEventListener('hashchange',()=>document.body.classList.remove('flipfull'));
addEventListener('keydown',e=>{if(e.key==='Escape')flipFull(false)});
V.timer=()=>{const p=parts();return{html:`<h1>Таймер</h1><div class="flip" style="--fc:${FLIP_COLORS[S.flip||'white']}" title="Нажми, чтобы открыть на весь экран"><span class="flab">${p.label}</span><span class="ftop">${p.top}</span><div class="fgroups">${flipCard(p.a)}${flipCard(p.b)}</div><span class="fsec">${p.s}</span></div>
  <div class="row mt" style="justify-content:center">${pomo?`<button class="round grey" id="tx">Отмена</button>${pomo.type!=='alarm'?`<button class="round ${pomo.left!=null?'green':'orange'}" id="tp">${pomo.left!=null?'Дальше':'Пауза'}</button><button class="round grey" id="tn">Пропуск</button>`:''}`:''}<button id="tfull">На весь экран</button>${Object.entries(FLIP_COLORS).map(([k,v])=>`<button class="swatch ${k===(S.flip||'white')?'on':''}" data-col="${k}" style="background:${v}" aria-label="Цвет цифр ${k}"></button>`).join('')}</div>
  <h2>Учёба и отдых по кругу</h2><div class="chips">${[[25,5,4],[50,10,3],[15,3,4],[90,20,2]].map(([a,b,c])=>`<button data-pre="${a},${b},${c}">${a} + ${b} мин, ${c} круга</button>`).join('')}</div>
  <div class="row mt"><label class="row">Учёба <input class="short" type="number" id="ts" value="${S.tm?.[0]||25}" min="1" max="240"></label><label class="row">Отдых <input class="short" type="number" id="tr2" value="${S.tm?.[1]||5}" min="1" max="120"></label><label class="row">Кругов <input class="short" type="number" id="tc" value="${S.tm?.[2]||4}" min="1" max="20"></label><button class="go" id="tgo">Начать</button></div>
  <h2>Будильник</h2><div class="row"><label class="row">Позвонить в <input class="short" type="time" id="at"></label><input class="short" id="an" placeholder="О чём напомнить"><button id="ago">Поставить</button></div>
  <div class="row mt"><label class="row">или через <input class="short" type="number" id="am" value="10" min="1" max="600"> минут</label><button id="ago2">Засечь</button></div>
  <p class="mute small mt">Зазвонит, пока приложение открыто, хоть свёрнутое. Если закрыть окно, звонка не будет. Время занятий считается в «Журнале» само, таймер для этого не нужен.</p>`,
  init(){$('.flip').onclick=()=>flipFull(!document.body.classList.contains('flipfull'));$('#tfull').onclick=()=>flipFull(true);
    $$('[data-col]').forEach(x=>x.onclick=()=>{S.flip=x.dataset.col;save();render()});
    const ask=()=>{if(window.Notification?.permission==='default')Notification.requestPermission()};
    const run2=(a,b,c)=>{ask();S.tm=[a,b,c];save();pomo={round:1,rounds:c,study:a,rest:b};startPhase('study',a);render()};
    $$('[data-pre]').forEach(x=>x.onclick=()=>run2(...x.dataset.pre.split(',').map(Number)));
    $('#tgo').onclick=()=>run2(Math.max(1,+$('#ts').value||25),Math.max(1,+$('#tr2').value||5),Math.max(1,+$('#tc').value||1));
    const alarm=m=>{ask();pomo={note:$('#an').value.trim()};startPhase('alarm',m);render()};
    $('#ago').onclick=()=>{const v=$('#at').value;if(!v)return toast('Выбери время');const[h,m]=v.split(':'),d=new Date();d.setHours(+h,+m,0,0);if(d<=Date.now())d.setDate(d.getDate()+1);alarm((d-Date.now())/60000)};
    $('#ago2').onclick=()=>alarm(Math.max(1,+$('#am').value||10));
    if($('#tx'))$('#tx').onclick=()=>{cancelBeeps();pomo=null;keepTimer();chip();render()};
    if($('#tn'))$('#tn').onclick=()=>{pomo.left=null;finish();render()};
    if($('#tp'))$('#tp').onclick=()=>{if(pomo.left==null){pomo.left=pomo.end-Date.now();cancelBeeps()}else{pomo.end=Date.now()+pomo.left;pomo.left=null;beepAt(pomo.end)}keepTimer();render()}}}};
GROUPS[3][1].unshift(['timer','clock','Таймер'],['journal','note','Журнал']);
