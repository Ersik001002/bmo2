/* ---------- наставник: оценки, застревания и что делать ---------- */
const daysAgo=n=>{const d=new Date();d.setDate(d.getDate()-n);return dstr(d)};
const clamp10=x=>Math.max(1,Math.min(10,Math.round(x)));
const pctOf=s=>{const t=String(s);let m=t.match(/(\d+)%/);if(m)return+m[1];m=t.match(/(\d+)\s*\/\s*(\d+)/);if(m)return m[1]/m[2]*100;m=t.match(/\d+(\.\d+)?/);return m?+m[0]/9*100:null};
function marks(){
  const first=Object.keys(S.days).sort()[0]||dstr(),days=[...Array(14)].map((_,i)=>daysAgo(i)).filter(k=>k>=first),done=days.map(k=>S.days[k]).filter(d=>d?.sec>=300);
  if(!done.length)return null;
  const share=done.reduce((a,d)=>a+Math.min(1,d.sec/(S.minutes*60)),0)/done.length,tasks=done.reduce((a,d)=>a+Math.min(1,Object.values(d.done).filter(Boolean).length/plan().length),0)/done.length;
  const res=S.scores.slice(-15).map(x=>pctOf(x.score)).filter(x=>x!==null);
  return{'Активность':clamp10(10*done.length/days.length),'Дисциплина':clamp10(10*(done.length/days.length*.4+share*.3+tasks*.3)),
    'Успехи в тестах':res.length?clamp10(res.reduce((a,x)=>a+x,0)/res.length/10):null};
}
function stuck(){
  const out=[],add=(text,go,label)=>out.push({text,go,label}),keys=Object.keys(S.days).sort(),age=keys.length?Math.round((Date.now()-new Date(keys[0]+'T00:00'))/DAY):0;
  const away=[...keys].reverse().find(k=>k!==dstr()&&S.days[k].sec>=300);
  if(away&&Date.now()-new Date(away+'T00:00')>3*DAY&&(S.days[dstr()]?.sec||0)<300)add('Был перерыв в несколько дней. Не догоняй всё сразу: сегодня только повторение и 10 минут разговора.','review','Повторить');
  const bad=COURSE.map((c,i)=>[c,i]).find(([,i])=>S.lessons[i]!==undefined&&S.lessons[i]<80);
  if(bad)add(`Застрял(а) на уроке ${bad[1]+1} «${bad[0][1]}» (${S.lessons[bad[1]]}%). Разберём проще и пересдадим.`,'lesson:'+bad[1],'Открыть урок');
  const last=S.scores.slice(-6).map(x=>pctOf(x.score)).filter(x=>x!==null);
  if(last.length>=4&&last.reduce((a,x)=>a+x,0)/last.length<60)add('Последние тесты в среднем ниже 60%. Не бери новое: два дня повторяй и пройди прошлый урок ещё раз.','review','Повторить');
  if(dueRev().length>25)add(`Накопилось ${dueRev().length} вопросов на повторение. Разбери по 15 в день.`,'review','Повторить');
  if(age>=5){const recent=[...Array(5)].map((_,i)=>S.days[daysAgo(i)]).filter(Boolean);
    if(!recent.some(d=>d.msgs>0||d.done.talk))add('Уже 5 дней без разговора. Без речи вслух до разговорного уровня не дойти.','chat','Поговорить');
    if(!recent.some(d=>d.video>300))add('Давно не было видео. Досмотри следующий урок хотя бы на 15 минут.','videos','К видео')}
  if(age>=30&&!Object.values(S.lessons).some(p=>p>=80))add('Месяц без сданных уроков: ты топчешься на месте. Начни с урока 1 и сдай его сегодня.','lesson:0','Урок 1');
  return out;
}
const baseReport=report;
report=()=>({...baseReport(),marks:marks(),stuck:stuck().map(x=>x.text),lessonsPassed:Object.entries(S.lessons).map(([i,p])=>({lesson:+i+1,title:COURSE[i]?.[1],percent:p})),
  videoProgress:Object.entries(S.videos).slice(-8).map(([id,x])=>({topic:findVideo(id)[1]?.topic||findVideo(id)[1]?.title,watchedMin:Math.round((x.seen||0)/60),done:!!x.done}))});
const baseAssess=assess;
assess=()=>{const m=marks();return[...(m?[Object.entries(m).map(([k,v])=>`${k}: ${v===null?'нет тестов':v+' из 10'}`).join('. ')+'.']:[]),...baseAssess().filter(x=>!x.startsWith('Оценка за занятия')),...stuck().map(x=>x.text)]};

/* карточка на главной: BMO сам замечает проблему */
const homeBeforeCoach=V.home;
V.home=()=>{const b=homeBeforeCoach(),list=stuck().slice(0,3),m=marks();
  const card=m||list.length?`<div class="box mt"><b>BMO замечает</b>${m?`<div class="stats" style="margin-top:8px">${Object.entries(m).map(([k,v])=>`<div><b>${v??'–'}</b>${k}${v===null?'':', из 10'}</div>`).join('')}</div>`:''}
    ${list.map((x,i)=>`<p class="mt">${esc(x.text)}</p><button class="mt" data-fix="${i}">${x.label}</button>`).join('')}<div class="row mt"><button class="go" id="helpme">Мне трудно, помоги</button></div></div>`:'';
  return{html:b.html.replace('<h2>Что делать дальше</h2>',card+'<h2>Что делать дальше</h2>'),init(r){b.init(r);
    $$('[data-fix]',r).forEach(btn=>btn.onclick=()=>{const go=list[btn.dataset.fix].go;if(go.startsWith('lesson:')){openLesson=+go.slice(7);location.hash='lessons'}else location.hash=go});
    if($('#helpme',r))$('#helpme',r).onclick=()=>{window.askPersik='Мне трудно. Посмотри мои данные, объясни по-русски, где я застрял(а), что исправить, и дай простой план на сегодня';location.hash='chat'}}}};

/* ---------- бланк ответов для своих сборников с пробниками ---------- */
const ieltsBeforeSheet=V.ielts;
V.ielts=()=>{const b=ieltsBeforeSheet();return{html:b.html+`<h2>Свой пробник из книги</h2><p class="mute small">Решаешь официальный пробный тест или купленный сборник Cambridge IELTS прошлых лет, а здесь вписываешь ответы и ключ: приложение посчитает band и сохранит результат. Ответы по одному на строку, варианты через «/».</p>
  <div class="row mt"><select id="sk"><option value="listening">Listening</option><option value="reading">Reading</option></select><input class="short" id="sname" placeholder="Название теста"></div>
  <div class="grid"><textarea id="mine" placeholder="Мои ответы (40 строк)" style="min-height:220px"></textarea><textarea id="key" placeholder="Ключ из книги (40 строк)" style="min-height:220px"></textarea></div><button class="go mt" id="chk">Проверить</button><div id="sres" class="mt"></div>`,
  init(r){b.init(r);$('#chk').onclick=()=>{const lines=id=>$('#'+id).value.split('\n').map(x=>x.replace(/^\s*\d+[.)]\s*/,'').trim().toLowerCase()).filter(Boolean),k=lines('key'),mine=$('#mine').value.split('\n').map(x=>x.replace(/^\s*\d+[.)]\s*/,'').trim().toLowerCase());
    if(!k.length)return toast('Вставь ключ');const wrong=[];let n=0;k.forEach((right,i)=>right.split('/').map(x=>x.trim()).includes(mine[i]||'')?n++:wrong.push(`${i+1}: ${mine[i]||'пусто'} → ${right}`));
    const full=k.length===40,band=full?toBand($('#sk').value,n):null;$('#sres').innerHTML=`<div class="box"><b>${n} из ${k.length}${full?', band ≈ '+band:' (band считается только для 40 вопросов)'}</b><div class="pre">${esc(wrong.join('\n'))}</div></div>`;
    S.scores.push({d:dstr(),what:`IELTS ${$('#sk').value}: ${$('#sname').value||'свой пробник'}`,score:`${n}/${k.length}`});today().done.ielts=1;save()}}}};
