/* ---------- в любом тесте: вопрос к BMO с текстом разговора, разбор ошибок и прошлые результаты ---------- */
(()=>{
const sys=done=>`You are BMO, a friendly language tutor inside a quiz. Answer in the language of the student's message (Russian by default), plain text, short and clear, with one or two examples. ${done?'The student has already answered: explain why the right answer is right and why their choice is wrong.':'The student has NOT answered yet: explain the words and the rule and give a hint, but never say or imply which option is correct.'}`;

/* разговор про один вопрос: всё, что спросили и что ответил BMO, остаётся на экране */
function talk(box,info){
  if(box.querySelector('.talk')){const t=box.querySelector('.talk');t.hidden=!t.hidden;return}
  const t=document.createElement('div');t.className='talk';
  t.innerHTML='<div class="tlog" aria-live="polite"></div><div class="row"><input type="text" placeholder="Напиши свой вопрос" aria-label="Вопрос к BMO"><button type="button" class="go">Спросить</button></div>';
  box.append(t);
  const log=t.querySelector('.tlog'),input=t.querySelector('input'),btn=t.querySelector('button.go'),history=[];
  const add=(who,text)=>{const d=document.createElement('div');d.className='tmsg '+(who==='BMO'?'bot':'me');d.innerHTML='<b></b><span></span>';
    d.querySelector('b').textContent=who;d.querySelector('span').textContent=text;
    if(who==='BMO'){const s=document.createElement('button');s.type='button';s.textContent='Послушать';s.onclick=()=>say(text);d.append(s)}
    log.append(d);return d};
  const send=async()=>{const q=input.value.trim();if(!q||btn.disabled)return;
    if(!S.key){add('BMO','Чтобы отвечать на вопросы, мне нужен ключ ИИ. Он вставляется в настройках. Тест лучше сначала сдать, чтобы не потерять ответы.');return}
    add('Ты',q);input.value='';btn.disabled=true;const wait=add('BMO','Думаю...');
    const i=info(),first=`Question: ${i.q}\nOptions: ${i.o.join(' | ')}${i.done?`\nRight answer: ${i.right}\nStudent chose: ${i.pick||'nothing'}`:''}\n\nMy question: ${q}`;
    const text=history.length?q:first;
    try{const a=await ai([{text}],{system:sys(i.done),history,fast:true});
      history.push({role:'user',parts:[{text}]},{role:'model',parts:[{text:a}]});wait.remove();add('BMO',a)}
    catch(e){wait.remove();add('BMO',e.message)}
    btn.disabled=false};
  btn.onclick=send;input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();send()}};
  input.value=info().done?'Почему тут именно такой ответ?':'';input.focus()}

const askButton=(box,info)=>{const b=document.createElement('button');b.type='button';b.className='askq';b.textContent='Спросить BMO';b.onclick=()=>talk(box,info);box.append(b)};

/* кнопки разбора под результатом: только ошибки и общий разбор от BMO */
function tools(holder,wrong){
  const row=document.createElement('div');row.className='row mt';
  if(!wrong.length){row.textContent='Ни одной ошибки.';holder.append(row);return}
  const only=document.createElement('button'),all=document.createElement('button'),out=document.createElement('div');
  only.type=all.type='button';only.textContent=`Только ошибки (${wrong.length})`;all.textContent='Разобрать мои ошибки';out.className='box mt';out.hidden=true;
  only.onclick=()=>{const on=only.classList.toggle('on');holder.querySelectorAll('.q.ok').forEach(x=>x.hidden=on);only.textContent=on?'Показать все вопросы':`Только ошибки (${wrong.length})`};
  all.onclick=async()=>{out.hidden=false;if(!S.key){out.textContent='Для общего разбора нужен ключ ИИ в настройках. Правильные ответы уже показаны под каждым вопросом.';return}
    all.disabled=true;out.textContent='Разбираю...';
    try{out.textContent=await ai([{text:`Вот мои ошибки в тесте:\n${wrong.slice(0,30).map(w=>`${w.q} Мой ответ: ${w.pick||'нет ответа'}. Правильно: ${w.right}.`).join('\n')}\n\nРазбери по-русски простым текстом: какие темы я путаю, правило для каждой с примером и что повторить.`}],{fast:true})}
    catch(e){out.textContent=e.message;all.disabled=false}};
  row.append(only,all);holder.append(row,out)}

const base=quizUI;
quizUI=function(el,list,src,done){
  base(el,list,src,done);
  const f=el&&el.querySelector('form');if(!f)return;
  const boxes=[...f.querySelectorAll('.q')];
  const read=box=>{const labels=[...box.querySelectorAll('label')],c=box.querySelector('input:checked'),graded=/\b(ok|bad)\b/.test(box.className),ex=box.querySelector('.ex').textContent;
    const q=box.querySelector('b').textContent.replace(/^\d+\. /,''),o=labels.map(l=>l.textContent),pick=c?o[+c.value]:'';
    const right=graded?(box.classList.contains('ok')?pick:o.find(x=>ex.startsWith('Правильно: '+x+'. '))||ex):'';
    return{q,o,pick,right,done:graded,ok:box.classList.contains('ok'),ex}};
  boxes.forEach(b=>askButton(b,()=>read(b)));
  f.addEventListener('submit',()=>{
    const items=boxes.map(read);
    S.tests=[{d:new Date().toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}),what:src,items:items.map(({q,o,pick,right,ok,ex})=>({q,o,pick,right,ok,ex}))},...(S.tests||[])].slice(0,15);save();
    tools(f,items.filter(x=>!x.ok))})}

/* прошлые результаты на странице тестов */
function show(el,t){
  el.innerHTML=`<h2>${esc(t.what)}, ${esc(t.d)}</h2><div class="hist">${t.items.map((x,i)=>`<div class="q box ${x.ok?'ok':'bad'}" data-i="${i}"><b>${i+1}. ${esc(x.q)}</b><div class="small">Твой ответ: ${esc(x.pick||'нет ответа')}</div><div class="small mute">${esc(x.ex)}</div></div>`).join('')}</div>`;
  const h=el.querySelector('.hist');h.querySelectorAll('.q').forEach(b=>askButton(b,()=>({...t.items[b.dataset.i],done:true})));
  tools(h,t.items.filter(x=>!x.ok));el.scrollIntoView()}
const exam=V.exam;
V.exam=()=>{const v=exam(),list=S.tests||[];
  return{html:v.html+`<h2>Мои результаты</h2>${list.length?`<div class="list">${list.map((t,i)=>{const n=t.items.filter(x=>x.ok).length;return`<button class="item" data-t="${i}"><span><b>${esc(t.what)}</b><small>${esc(t.d)} · ${n} из ${t.items.length}</small></span></button>`}).join('')}</div><div id="old" class="mt"></div>`:'<p class="mute">Здесь появятся сданные тесты с разбором ошибок.</p>'}`,
    init(r){v.init?.(r);$$('[data-t]').forEach(b=>b.onclick=()=>show($('#old'),list[b.dataset.t]))}}};
})();
