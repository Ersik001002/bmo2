/* ---------- живой голос: озвучка Gemini, запасной вариант — голос браузера ---------- */
const LIVE={'':'выключен (голос браузера)',Puck:'Puck, бодрый мужской',Kore:'Kore, уверенный женский',Aoede:'Aoede, лёгкий женский',Charon:'Charon, спокойный мужской',Fenrir:'Fenrir, эмоциональный мужской',Zephyr:'Zephyr, яркий женский'};
const basicSay=say;let audio=null,ticket=0;
const hush=()=>{ticket++;audio?.pause();window.speechSynthesis?.cancel()};
addEventListener('hashchange',hush);
// в Edge есть очень естественные голоса «Natural»: берём такой, если свой не выбран
function naturalVoice(){if(S.voice)return;const v=voices().find(x=>x.lang==='en-US'&&/Natural/.test(x.name))||voices().find(x=>x.lang.startsWith('en')&&/Natural/.test(x.name));if(v){S.voice=v.name;save()}}
window.speechSynthesis?.addEventListener?.('voiceschanged',naturalVoice);
function wav(b64data,rate){const pcm=Uint8Array.from(atob(b64data),c=>c.charCodeAt(0)),h=new DataView(new ArrayBuffer(44)),w=(o,s)=>[...s].forEach((c,i)=>h.setUint8(o+i,c.charCodeAt(0)));
  w(0,'RIFF');h.setUint32(4,36+pcm.length,true);w(8,'WAVEfmt ');h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,1,true);h.setUint32(24,rate,true);h.setUint32(28,rate*2,true);h.setUint16(32,2,true);h.setUint16(34,16,true);w(36,'data');h.setUint32(40,pcm.length,true);
  return new Blob([h.buffer,pcm],{type:'audio/wav'})}
async function ttsModel(){if(S.ttsModel)return S.ttsModel;
  const j=await (await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200',{headers:{'x-goog-api-key':S.key}})).json();
  const list=(j.models||[]).map(m=>m.name.replace('models/','')).filter(n=>n.includes('tts')).sort().reverse();
  const m=list.find(n=>n.includes('flash'))||list[0];if(!m)throw Error('нет модели озвучки');S.ttsModel=m;save();return m}
async function liveSay(text,rate){
  const my=ticket,style=`Read aloud like a lively real person, natural intonation, never monotone. Tone: ${MODES[S.mode][1].replace('Tone: ','')} ${mood()}`;
  const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${await ttsModel()}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':S.key},
    body:JSON.stringify({contents:[{parts:[{text:style+':\n'+text}]}],generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:S.live}}}}})});
  if(!r.ok){if(r.status===404)S.ttsModel='';throw Error(r.status===429?'лимит живого голоса кончился':'озвучка не ответила')}
  const d=(await r.json()).candidates?.[0]?.content?.parts?.[0]?.inlineData;if(!d)throw Error('озвучка не ответила');
  if(my!==ticket)return;
  audio=new Audio(URL.createObjectURL(wav(d.data,+(d.mimeType.match(/rate=(\d+)/)||[0,24000])[1])));audio.playbackRate=rate;await audio.play();
}
say=function(t,rate=S.rate){hush();
  // одиночные слова читает браузер: так быстрее и не тратится лимит
  if(!S.live||!S.key||!navigator.onLine||t.length<25)return basicSay(t,rate);
  toast('Готовлю голос…');liveSay(t,rate).catch(e=>{toast(e.message+', читаю голосом браузера');basicSay(t,rate)})};
const basicBox=voiceBox,basicWire=voiceWire;
voiceBox=()=>`<label class="row">Живой голос <select id="lv2">${Object.entries(LIVE).map(([k,v])=>`<option value="${k}" ${k===S.live?'selected':''}>${v}</option>`).join('')}</select></label>`+basicBox();
voiceWire=()=>{basicWire();if($('#lv2'))$('#lv2').onchange=e=>{S.live=e.target.value;save()}};

/* ---------- игры ---------- */
const SPEAK_TOPICS=['My morning routine','The best trip I have ever had','A film I can watch again and again','If I had a million dollars','My favourite food and how to cook it','A person who inspires me','Life without the internet','My dream job','The city where I live','A skill I want to learn','Cats or dogs?','What makes a good friend','A song that means a lot to me','My plans for next year','The worst advice I ever got','Should students wear uniforms?','An object I cannot live without','Summer or winter?','A mistake that taught me something','How technology changes study'];
const WRITE_TOPICS=['Some people think university education should be free. To what extent do you agree?','Many cities are becoming overcrowded. What problems does this cause and what can be done?','Some believe children should start learning a foreign language at primary school. Discuss both views.','Online shopping is replacing traditional shops. Is this a positive or negative development?','People now spend more time on screens. What are the causes and effects?','Governments should spend money on public transport rather than roads. Do you agree?','Working from home is becoming common. Do the advantages outweigh the disadvantages?','Some think art is a waste of public money. Discuss both views and give your opinion.'];
const pick=a=>a[Math.floor(Math.random()*a.length)];
let gameTimer=null;
V.games=()=>({html:`<h1>Игры</h1>
  <h2>Говори или проиграл</h2><p>Выпадает тема, у тебя 60 секунд говорить по-английски без остановки. Если молчишь 5 секунд — проиграл(а). Микрофон проверяет только громкость, без интернета тоже работает.</p>
  <div class="box card mt"><div class="w" id="tp">Готов(а)?</div><div id="tm" class="mute">Нажми «Начать»</div><button class="go" id="sp">Начать</button></div>
  <h2>Спринт слов</h2><p>45 секунд: выбери правильный перевод как можно больше раз. Рекорд: ${S.best||0}</p><div class="box card mt" id="sprint"><button class="go" id="ss">Играть</button></div>`,
  init(){$('#sp').onclick=speakOrDie;$('#ss').onclick=sprint}});
async function speakOrDie(){
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){return toast('Нет доступа к микрофону')}
  const ctx=new AudioContext(),an=ctx.createAnalyser();ctx.createMediaStreamSource(stream).connect(an);const buf=new Uint8Array(an.fftSize);
  $('#tp').textContent=pick(SPEAK_TOPICS);$('#sp').disabled=true;busy=true;
  const start=Date.now();let heard=start;
  const end=msg=>{clearInterval(gameTimer);stream.getTracks().forEach(t=>t.stop());ctx.close();busy=false;if($('#tm'))$('#tm').textContent=msg;if($('#sp')){$('#sp').disabled=false;$('#sp').textContent='Ещё раз'}};
  gameTimer=setInterval(()=>{if(!$('#tm'))return end('');an.getByteTimeDomainData(buf);let s=0;for(const x of buf)s+=(x-128)**2;if(Math.sqrt(s/buf.length)>6)heard=Date.now();
    const left=60-Math.floor((Date.now()-start)/1000),quiet=(Date.now()-heard)/1000;
    if(quiet>5)return end('Тишина больше 5 секунд. Проиграл(а), попробуй ещё!');
    if(left<=0){today().done.talk=1;save();return end('Победа! Минута без остановки ')}
    $('#tm').textContent=left+' сек.'+(quiet>2?' Не молчи!':'')},200);
}
function sprint(){
  const words=allWords().filter(([e,r])=>e&&r);let score=0;const end=Date.now()+45000,box=$('#sprint');
  const next=()=>{if(!box.isConnected)return;if(Date.now()>end){S.best=Math.max(S.best||0,score);save();box.innerHTML=`<div class="w">${score}</div><div>Рекорд: ${S.best}</div><button class="go" id="ss">Ещё раз</button>`;$('#ss').onclick=sprint;return}
    const [en,ru]=pick(words),opts=[ru];while(opts.length<4){const x=pick(words)[1];if(!opts.includes(x))opts.push(x)}opts.sort(()=>Math.random()-.5);
    box.innerHTML=`<div class="mute small">Счёт ${score}, осталось ${Math.ceil((end-Date.now())/1000)} сек.</div><div class="w">${esc(en)}</div><div class="row" style="justify-content:center">${opts.map(o=>`<button data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    $$('[data-o]',box).forEach(b=>b.onclick=()=>{if(b.dataset.o===ru)score++;else toast(`${en} = ${ru}`);next()})};
  next();
}

/* ---------- калькулятор баллов и темы ---------- */
const TABLE={listening:[[39,9],[37,8.5],[35,8],[32,7.5],[30,7],[26,6.5],[23,6],[18,5.5],[16,5],[13,4.5],[10,4]],
  reading:[[39,9],[37,8.5],[35,8],[33,7.5],[30,7],[27,6.5],[23,6],[19,5.5],[15,5],[13,4.5],[10,4]]};
const toBand=(k,n)=>(TABLE[k].find(([min])=>n>=min)||[0,'ниже 4'])[1];
const overall=a=>Math.round(a.reduce((x,y)=>x+y,0)/a.length*2)/2;
V.tools=()=>({html:`<h1>Калькулятор и темы</h1>
  <h2>Общий балл IELTS</h2><div class="row">${['Listening','Reading','Writing','Speaking'].map(n=>`<label class="row">${n} <input class="short ov" type="number" min="0" max="9" step="0.5" value="6" style="width:80px"></label>`).join('')}</div><p class="mt" id="ovr"></p>
  <h2>Сырые баллы в band</h2><div class="row"><label class="row">Верных из 40 <input class="short" id="raw" type="number" min="0" max="40" value="30" style="width:90px"></label></div><p class="mt" id="rawr"></p><p class="mute small">Таблица ориентировочная, для Academic. На реальном экзамене границы немного меняются.</p>
  <h2>Темы для тренировки</h2><div class="row"><button id="ts">Тема для Speaking</button><button id="tw">Тема для Writing</button></div><p class="box mt" id="topic">Нажми на кнопку</p>`,
  init(){const a=()=>{$('#ovr').textContent='Общий балл: '+overall($$('.ov').map(i=>Math.min(9,Math.max(0,+i.value||0))))};
    const b=()=>{const n=+$('#raw').value;$('#rawr').textContent=`Listening: ${toBand('listening',n)}, Reading: ${toBand('reading',n)}`};
    $$('.ov').forEach(i=>i.oninput=a);$('#raw').oninput=b;a();b();
    $('#ts').onclick=()=>$('#topic').textContent=pick(SPEAK_TOPICS);$('#tw').onclick=()=>$('#topic').textContent=pick(WRITE_TOPICS)}});

/* ---------- режим экзамена: все четыре секции подряд ---------- */
let mock=null;const ORDER=['listening','reading','writing','speaking'];
const basicIelts=V.ielts,basicShow=showTest;
V.ielts=()=>{const v=basicIelts(),i=v.init;
  v.html=`<div class="box" style="margin-bottom:22px"><b>Режим экзамена</b><p class="mute small">Четыре секции подряд с таймером, как на экзамене, и общий балл в конце. Это укороченный вариант: заданий меньше, чем на настоящем IELTS.</p><div class="row mt"><button class="go" id="mock">${mock?'Следующая секция: '+PARTS[ORDER[mock.i]][0]:'Начать экзамен'}</button>${mock?'<button id="mstop">Отменить</button>':''}</div><p id="mres" class="mt">${esc(S.lastMock||'')}</p></div>`+v.html;
  v.init=r=>{i(r);
    $('#mock').onclick=e=>run(e.target,async()=>{mock=mock||{i:0,bands:[]};test=await newTest(ORDER[mock.i]);test.mock=true;test.end=Date.now()+PARTS[test.kind][1]*60000;if($('#area'))showTest()});
    if($('#mstop'))$('#mstop').onclick=()=>{mock=null;test=null;render()}};
  return v};
// когда секция в режиме экзамена получает оценку, запоминаем балл и идём дальше
showTest=function(){basicShow();
  const t=test;if(!t.mock||!mock)return;
  const before=S.scores.length,wait=setInterval(()=>{if(test!==t||!mock)return clearInterval(wait);if(S.scores.length===before)return;clearInterval(wait);
    const s=S.scores[S.scores.length-1].score,m=s.match(/(\d+)\/(\d+)/),band=m?toBand(t.kind,Math.round(m[1]/m[2]*40)):parseFloat(s.replace(/[^\d.]/g,''));
    mock.bands.push(+band||3.5);mock.i++;t.mock=false;
    if(mock.i===4){S.lastMock=`Последний экзамен: ≈ ${overall(mock.bands)} (${ORDER.map((k,i)=>PARTS[k][0]+' '+mock.bands[i]).join(', ')})`;S.scores.push({d:dstr(),what:'Пробный экзамен целиком',score:'≈ '+overall(mock.bands)});mock=null;save();if($('#mres'))$('#mres').textContent=S.lastMock;if($('#mock'))$('#mock').textContent='Начать экзамен'}
    else if($('#mock'))$('#mock').textContent='Следующая секция: '+PARTS[ORDER[mock.i]][0]},700)};

NAV.splice(NAV.findIndex(x=>x[0]==='materials'),0,['games','Игры'],['tools','Калькулятор']);
