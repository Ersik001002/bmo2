/* ---------- быстрый и внятный BMO: выбор модели, ответ по мере написания, живой разговор, голоса ---------- */
const TGT=window.TARGET==='ko'?{name:'Korean',code:'ko-KR',hello:'안녕하세요'}:{name:'English',code:'en-US',hello:'Hello'};
const UILANG=()=>S.ui&&S.ui!=='ru'?langName(S.ui):'Russian';
// быстрые модели для разговора, сильная бесплатная для разборов; если одной нет или кончился лимит, берём следующую
const FAST=[['gemini-3.5-flash-lite','minimal'],['gemini-flash-lite-latest'],['gemini-flash-latest']];
const SMART=[['gemini-4-hydrogen','low'],['gemini-3.8-flash','low'],['gemini-flash-latest'],['gemini-flash-lite-latest']];
if(!S.live2){S.live='';S.live2=1;save()} // прежняя озвучка через ИИ заставляла ждать: по умолчанию мгновенный голос
const API='https://generativelanguage.googleapis.com/v1beta/models/';
const lastOk={};
async function gemini(chain,body,method='generateContent'){
  if(!S.key){location.hash='settings';throw Error('Сначала вставь ключ ИИ в настройках')}
  if(!navigator.onLine)throw Error('Нет интернета: ИИ сейчас не ответит, а словарь, уроки и таймер работают');
  let last='ИИ не ответил';const quick=chain===FAST;
  for(const [model,level] of [...chain].sort((a,b)=>(b[0]===lastOk[quick])-(a[0]===lastOk[quick]))){
    const gc={...body.generationConfig,...(level?{thinkingConfig:{thinkingLevel:level}}:{})};
    const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),quick?9000:60000);let r;
    try{r=await fetch(API+model+':'+method+(method==='streamGenerateContent'?'?alt=sse':''),{method:'POST',signal:stop.signal,headers:{'Content-Type':'application/json','x-goog-api-key':S.key},body:JSON.stringify({...body,generationConfig:gc})})}
    catch(e){last='Интернет слишком слабый, ИИ не успел ответить. Попробуй ещё раз';continue}finally{clearTimeout(timer)}
    if(r.ok){lastOk[quick]=model;return r}
    const j=await r.json().catch(()=>({}));last=r.status===429?'Бесплатный лимит на сейчас закончился, попробуй через минуту':(j.error?.message||last);
    if(![400,403,404,429,500,503].includes(r.status)||/API key/i.test(last))break;
  }
  throw Error(last);
}
const safety=()=>S.swear?[{category:'HARM_CATEGORY_HARASSMENT',threshold:'BLOCK_ONLY_HIGH'}]:undefined;
const textOf=j=>(j.candidates?.[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('');
ai=async function(parts,{system,json,history=[],video,fast}={}){
  const generationConfig={...(json?{responseMimeType:'application/json'}:{}),...(video?{mediaResolution:'MEDIA_RESOLUTION_LOW'}:{})};
  const body={contents:[...history,{role:'user',parts}],generationConfig,safetySettings:safety()};
  if(system)body.systemInstruction={parts:[{text:system}]};
  const text=textOf(await (await gemini(fast?FAST:SMART,body)).json());
  if(!text)throw Error('ИИ не стал отвечать на это, переформулируй');
  if(!json)return text;
  try{return JSON.parse(text.replace(/^```(json)?|```$/g,'').trim())}catch(e){throw Error('ИИ прислал неполный ответ, нажми ещё раз')}
};
async function aiStream(parts,system,history,onText){
  const r=await gemini(FAST,{contents:[...history,{role:'user',parts}],systemInstruction:{parts:[{text:system}]},safetySettings:safety()},'streamGenerateContent');
  const rd=r.body.getReader(),dec=new TextDecoder();let buf='',all='';
  for(;;){const{done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});
    const lines=buf.split('\n');buf=lines.pop();
    for(const l of lines)if(l.startsWith('data:')){try{const t=textOf(JSON.parse(l.slice(5)));if(t){all+=t;onText(all)}}catch(e){}}}
  return all;
}

/* коротко и по делу: сначала ответ на то, что спросили */
const brain=(live)=>`You are BMO, a small cheerful robot who is a brilliant ${TGT.name} teacher and a very smart assistant. Never use emoji.
MOST IMPORTANT: answer exactly what the student just said or asked, directly, first. Stay on their topic. Never change the subject, never push the lesson plan unless they ask about studying.
LANGUAGE: reply in the language of the student's last message (Russian to Russian, ${TGT.name} to ${TGT.name}, Kazakh to Kazakh, Korean to Korean, any language to the same language). ${S.lang!=='auto'?'They chose this language for explanations: '+S.lang+'.':'If it is unclear, use '+UILANG()+'.'} When they practise ${TGT.name}, speak ${TGT.name} suited to level ${S.level} and explain mistakes in ${UILANG()}.
LENGTH: ${live?'spoken conversation, one to three short sentences':'short and clear, two to five sentences; go long only when asked for detail, a plan or an analysis'}.
${MODES[S.mode][1]} Mood: ${mood()}. ${S.swear?'The student is an adult who asked for swearing: casual swearing is welcome, never insulting them, no slurs.':'Keep the language clean.'}
If they make a real ${TGT.name} mistake, correct it briefly; never invent mistakes. Scenario for practice: ${scene}.
Never offer leaked exam papers. You remember what this student has already studied: build on it, and tell them when they ask what they covered. Bring up past mistakes only when it helps with the current question. Study data: ${JSON.stringify({...report(),mistakes:S.mistakes.slice(-15).map(m=>m.wrong+" -> "+m.right)})}`;
const chatFormat=()=>`
Output format, plain text, no JSON at the start:
first line: one mood tag in square brackets from [happy] [laugh] [sad] [shocked] [think] [confused] [angry] [mischievous] [idle]
then your reply.
Then, only if needed, a line containing ### followed by JSON: {"heard":"exact transcript for audio","fixes":[{"wrong":"","right":"","why":"in ${UILANG()}"}],"course":null}
Fill "course" only when the student asks for a study plan or gives a deadline: {"goal":"","deadline":"YYYY-MM-DD","minutes":120,"method":"","steps":[{"from":1,"to":1,"title":"","do":""}]}. Today is ${dstr()}.`;

/* ---------- голоса: каждый язык своим естественным голосом ---------- */
const langOf=t=>/[가-힣]/.test(t)?'ko-KR':/[әіңғүұқөһ]/i.test(t)?'kk-KZ':/[а-яё]/i.test(t)?'ru-RU':/[぀-ヿ]/.test(t)?'ja-JP':/[一-鿿]/.test(t)?'zh-CN':/[؀-ۿ]/.test(t)?'ar-SA':'en-US';
function bestVoice(lang){const list=voices(),base=lang.slice(0,2),fit=list.filter(v=>v.lang.replace('_','-').startsWith(base));
  if(base==='en'&&S.voice){const v=list.find(x=>x.name===S.voice);if(v)return v}
  const score=v=>(/Natural/i.test(v.name)?8:0)+(/Online|Google/i.test(v.name)?4:0)+(v.lang.replace('_','-')===lang?2:0)+(/Aria|Jenny|Ana|Svetlana|Dariya|SunHi|Aigul/i.test(v.name)?1:0);
  return fit.sort((a,b)=>score(b)-score(a))[0]}
// режем фразу на куски по письменности, чтобы русский голос не читал английские слова
const chunksOf=text=>{const clean=String(text).replace(/[*_#`>]+/g,' ').replace(/\[[^\]]*\]/g,' ');const out=[];
  for(const piece of clean.match(/[^.!?。\n]+[.!?。]*/g)||[]){for(const part of piece.split(/((?:[A-Za-z][A-Za-z'’\-]*[ ,]*){2,})/)){if(!/[\p{L}\p{N}]/u.test(part))continue;
    const l=langOf(part);if(out.length&&out[out.length-1].l===l&&out[out.length-1].t.length<180)out[out.length-1].t+=' '+part;else out.push({l,t:part})}}
  return out};
function speakChunk(c,rate){const u=new SpeechSynthesisUtterance(c.t),v=bestVoice(c.l);if(v)u.voice=v;u.lang=v?.lang||c.l;u.rate=rate;u.pitch=S.pitch;speechSynthesis.speak(u)}
say=function(t,rate=S.rate){hush();if(!window.speechSynthesis)return toast('Этот браузер не умеет озвучивать');
  if(S.live&&S.key&&navigator.onLine&&t.length>=25)return liveSay(t,rate).catch(()=>chunksOf(t).forEach(c=>speakChunk(c,rate)));
  chunksOf(t).forEach(c=>speakChunk(c,rate))};

/* ---------- живой разговор: голос идёт к BMO непрерывно, он отвечает вслух, его можно перебить ---------- */
let live=null;
const to16=buf=>{const a=new Int16Array(buf.length);for(let i=0;i<buf.length;i++)a[i]=Math.max(-1,Math.min(1,buf[i]))*32767;return new Uint8Array(a.buffer)};
const toB64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)};
async function liveModels(){const j=await (await fetch(API.slice(0,-1)+'?pageSize=200',{headers:{'x-goog-api-key':S.key}})).json();
  if(j.error)throw Error(j.error.message);
  const l=(j.models||[]).filter(m=>m.supportedGenerationMethods?.includes('bidiGenerateContent')).map(m=>m.name).filter(n=>!/translate|transcribe|robotics/.test(n));
  const rank=n=>/flash.*live|native-audio/.test(n)?3:/live/.test(n)?2:1;return l.sort((a,b)=>rank(b)-rank(a)||b.localeCompare(a))}
function stopLive(msg){const L=live;if(!L)return;live=null;window.liveTalking=window.liveListening=false;
  L.stream?.getTracks().forEach(t=>t.stop());L.proc?.disconnect();L.inCtx?.close();L.outCtx?.close();try{L.ws?.close(1000)}catch(e){}busy=false;
  const b=$('#call');if(b){b.classList.remove('on');b.innerHTML='[[mic]] Живой разговор'}const h=$('#livehint');if(h)h.textContent=msg||''}
addEventListener('hashchange',()=>stopLive());
async function startLive(){
  if(live)return stopLive();
  if(!S.key){location.hash='settings';return toast('Сначала вставь ключ ИИ в настройках')}
  hush();const L=live={out:[],t:0,me:'',bot:''};busy=true;
  const b=$('#call'),hint=t=>{const h=$('#livehint');if(h)h.textContent=t};b.classList.add('on');b.innerHTML='[[stop]] Закончить разговор';hint('Соединяюсь…');
  try{L.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch(e){return stopLive('Нет доступа к микрофону')}
  let models;try{models=await liveModels()}catch(e){return stopLive(e.message)}
  if(!models.length)return stopLive('Для этого ключа нет модели живого разговора');
  L.inCtx=new AudioContext({sampleRate:16000});L.outCtx=new AudioContext();
  const connect=i=>{
    const ws=L.ws=new WebSocket('wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key='+encodeURIComponent(S.key));
    let ready=false;
    ws.onopen=()=>ws.send(JSON.stringify({setup:{model:models[i],generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:S.live||'Puck'}}}},
      systemInstruction:{parts:[{text:brain(true)}]},inputAudioTranscription:{},outputAudioTranscription:{},
      realtimeInputConfig:{automaticActivityDetection:{startOfSpeechSensitivity:'START_SENSITIVITY_HIGH',endOfSpeechSensitivity:'END_SENSITIVITY_HIGH',prefixPaddingMs:20,silenceDurationMs:150}}}}));
    ws.onmessage=async e=>{if(live!==L)return;const m=JSON.parse(typeof e.data==='string'?e.data:await e.data.text());
      if(m.setupComplete){ready=true;hint('Говори. Отвечаю сразу, меня можно перебивать.');window.liveListening=true;mic();return}
      const c=m.serverContent;if(!c)return;
      if(c.interrupted){L.out.forEach(s=>{try{s.stop()}catch(x){}});L.out=[];L.t=0}
      if(c.inputTranscription?.text)L.me+=c.inputTranscription.text;
      if(c.outputTranscription?.text){L.bot+=c.outputTranscription.text;hint(L.bot.slice(-160))}
      for(const p of c.modelTurn?.parts||[])if(p.inlineData){
        const raw=Uint8Array.from(atob(p.inlineData.data),x=>x.charCodeAt(0)),pcm=new Int16Array(raw.buffer,0,raw.length>>1),ab=L.outCtx.createBuffer(1,pcm.length,24000),ch=ab.getChannelData(0);
        for(let k=0;k<pcm.length;k++)ch[k]=pcm[k]/32768;
        const s=L.outCtx.createBufferSource();s.buffer=ab;s.connect(L.outCtx.destination);L.t=Math.max(L.t,L.outCtx.currentTime+.02);s.start(L.t);L.t+=ab.duration;L.out.push(s);window.liveTalking=true;
        s.onended=()=>{L.out=L.out.filter(x=>x!==s);if(!L.out.length)window.liveTalking=false}}
      if(c.turnComplete){if(L.me.trim())S.chat.push({me:1,text:L.me.trim()});if(L.bot.trim())S.chat.push({text:L.bot.trim()});S.chat=S.chat.slice(-60);today().msgs++;save();L.me=L.bot='';
        const box=$('#ch');if(box){box.innerHTML=S.chat.map(bubble).join('');box.scrollTop=1e9}}};
    ws.onclose=ev=>{if(live!==L||L.ws!==ws)return;if(!ready&&i+1<Math.min(3,models.length))return connect(i+1);stopLive('Разговор прерван'+(ev.reason?': '+ev.reason.slice(0,120):''))};
  };
  const mic=()=>{const src=L.inCtx.createMediaStreamSource(L.stream),proc=L.proc=L.inCtx.createScriptProcessor(1024,1,1);
    proc.onaudioprocess=e=>{if(live===L&&L.ws.readyState===1)L.ws.send(JSON.stringify({realtimeInput:{audio:{data:toB64(to16(e.inputBuffer.getChannelData(0))),mimeType:'audio/pcm;rate=16000'}}}))};
    src.connect(proc);proc.connect(L.inCtx.destination)};
  connect(0);
}

/* ---------- страница разговора ---------- */
if(S.scene&&SCENES.includes(S.scene))scene=S.scene;
const bubble2=m=>bubble(m);
V.chat=()=>({html:`<h1>Разговор с BMO</h1>${navigator.onLine?'':'<p class="mute">Нет интернета: учитель ответит, когда появится связь. Слова и уроки работают и так.</p>'}
  <div class="row mt"><button class="go big" id="call">[[mic]] Живой разговор</button></div><p class="mute mt" id="livehint">Нажми и просто говори на любом языке.</p>
  <div class="chat mt" id="ch">${S.chat.map(bubble2).join('')||`<div class="mute">Напиши «${TGT.hello}» или спроси что угодно.</div>`}</div>
  <div class="row mt"><textarea id="t" placeholder="Пиши на любом языке" style="min-height:64px"></textarea></div>
  <div class="row mt"><button class="go" id="send">Отправить</button><button id="mic">[[mic]] Голосовое</button><button data-ask="Объясни последнее как пятилетнему ребёнку">Объясни как пятилетнему</button><button data-ask="Объясни последнее подробнее, с примерами">Подробнее, с примерами</button><button id="cl">Новый диалог</button></div>`,
  init(){const box=$('#ch');box.scrollTop=1e9;
    const wire=()=>$$('[data-say]',box).forEach(b=>b.onclick=()=>say(b.dataset.say));wire();
    $('#cl').onclick=()=>{stopLive();randomMood='';S.chat=[];save();render()};$('#call').onclick=startLive;
    $$('[data-ask]').forEach(b=>b.onclick=()=>{if(!S.chat.length)return toast('Сначала начни разговор');send({text:b.dataset.ask},b.dataset.ask,b)});
    let sending=false;
    async function send(part,shown){if(sending){await LOCAL.stop();while(sending)await new Promise(r=>setTimeout(r,50))}sending=true;busy=true;hush();window.faceMood?.('think',20000);
      const history=S.chat.slice(-10).map(m=>({role:m.me?'user':'model',parts:[{text:m.text}]}));
      const mine=document.createElement('div');mine.className='msg me';mine.textContent=shown;const bot=document.createElement('div');bot.className='msg';bot.textContent='…';
      if(!S.chat.length)box.innerHTML='';box.append(mine,bot);box.scrollTop=1e9;
      let spoken=0;const visible=a=>a.split('###')[0].replace(/^\s*\[[a-z]*\]?\s*/i,'').trim();
      try{const all=await aiStream([part],brain(false)+chatFormat(),history,a=>{const tag=a.match(/^\s*\[([a-z]+)\]/i);if(tag)window.faceMood?.(tag[1].toLowerCase(),12000);
          const t=visible(a);bot.innerHTML=md(t)||'…';box.scrollTop=1e9;
          // озвучиваем по предложениям, не дожидаясь конца ответа
          const end=Math.max(...['. ','! ','? ','\n'].map(x=>t.lastIndexOf(x)));
          if(!S.live&&end>spoken){chunksOf(t.slice(spoken,end+1)).forEach(c=>speakChunk(c,S.rate));spoken=end+1}});
        const reply=visible(all);if(!reply)throw Error('ИИ не стал отвечать на это, переформулируй');
        let x={};try{x=JSON.parse(all.split('###')[1].replace(/```(json)?/g,'').trim())}catch(e){}
        const fixes=(x.fixes||[]).filter(f=>f.wrong);
        if(x.course?.steps?.length){S.course={...x.course,start:dstr(),minutes:Math.min(600,Math.max(15,+x.course.minutes||S.minutes))};S.minutes=S.course.minutes;toast('Курс сохранён, он на странице «Сегодня»')}
        S.chat.push({me:1,text:x.heard||shown},{text:reply,fixes});S.chat=S.chat.slice(-60);S.mistakes.push(...fixes);S.mistakes=S.mistakes.slice(-200);today().msgs++;save();
        if(S.live)say(reply);else chunksOf(reply.slice(spoken)).forEach(c=>speakChunk(c,S.rate));
        if(box.isConnected){box.innerHTML=S.chat.map(bubble2).join('');box.scrollTop=1e9;wire()}
      }catch(e){bot.textContent=e.message;toast(e.message)}finally{sending=false;busy=false}}
    $('#send').onclick=()=>{const t=$('#t').value.trim();if(t){$('#t').value='';send({text:t},t)}};
    $('#t').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&innerWidth>780){e.preventDefault();$('#send').click()}};
    $('#mic').onclick=e=>{const b=e.target.closest('button');record(b,p=>send(p,'(голосовое)'))}}});
bubble=m=>m.me?`<div class="msg me">${esc(m.text)}</div>`:`<div class="msg">${(m.fixes||[]).map(fixHtml).join('')}<div>${md(m.text)}</div><button class="small mt" data-say="${esc(m.text)}">[[sound]] Озвучить</button></div>`;
