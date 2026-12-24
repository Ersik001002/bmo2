/* ---------- большие тесты: по пройденному, по просмотренным видео и по уровню ---------- */
(()=>{
const SIZES=[10,30,60,100];
const SRC={done:'По тому, что я изучил(а)',video:'По видео, которые я смотрел(а)',level:'По уровню'};
const pairs=s=>String(s||'').split(';').map(x=>x.split('=')).filter(x=>x[0]&&x[1]).map(x=>[x[0].trim(),x[1].trim()]);
const brief=r=>String(r).split(/;\s*|,\s*/).slice(0,2).join(', ');
const lang=()=>window.TARGET==='ko'?'по-корейски':'по-английски';
/* вопросы по паре «слово или фраза — перевод», в обе стороны */
function fromPairs(list){
  const uniq=[...new Map(list.map(x=>[x[0],x])).values()];
  const pool=[...uniq,...shuffled(DICT.slice(0,1500)).slice(0,120).map(d=>[d[0],d[2]])];
  const three=(right,i)=>{const o=new Set([right]);for(const x of shuffled(pool)){if(o.size>2)break;const v=i?brief(x[1]):x[0];if(v)o.add(v)}return[...o]};
  const out=[];
  for(const[w,r]of uniq){out.push({q:`Что значит «${w}»?`,o:three(brief(r),1),a:0});out.push({q:`Как сказать ${lang()}: «${brief(r)}»?`,o:three(w,0),a:0,back:1})}
  return out}
/* сначала разные слова, и только потом те же в обратную сторону */
const pickN=(first,words,n)=>{const all=[...shuffled(first),...shuffled(words.filter(x=>!x.back)),...shuffled(words.filter(x=>x.back))];
  return shuffled([...new Map(all.map(q=>[q.q,q])).values()].slice(0,n))};

function studied(){
  const first=[],list=[],words=new Map(allWords());
  COURSE.forEach((c,i)=>{if(S.lessons[i]===undefined)return;first.push(...lessonQs(c));list.push(...pairs(c[3]))});
  Object.keys(S.srs).forEach(w=>{const r=words.get(w)||byWord.get(w)?.[2];if(r)list.push([w,r])});
  (S.my||[]).forEach(x=>{if(x[0]&&x[1])list.push([x[0],x[1]])});
  Object.values(S.rev).forEach(c=>{if(!/^Что значит|^Как сказать/.test(c.q))first.push({q:c.q,o:c.o,a:c.a,why:c.why})});
  return{first,words:fromPairs(list)}}
function ofLevel(level){
  const upTo=LEVELS.indexOf(level),first=[],list=[];
  first.push(...(QUIZ[level]||[]).map(([q,o,a,why])=>({q,o,a,why})));
  COURSE.filter(c=>LEVELS.indexOf(c[0])<=upTo).forEach(c=>{if(c[0]===level)first.push(...lessonQs(c));list.push(...pairs(c[3]))});
  list.push(...pairs(WORDS[level]),...DICT.slice(upTo*300,upTo*300+200).map(d=>[d[0],d[2]]));
  return{first,words:fromPairs(list)}}

const watched=()=>Object.entries(S.videos).map(([id,x])=>({id,upTo:Math.floor(x.done?(x.d||(findVideo(id)[1]?.min||0)*60):x.seen||0),v:findVideo(id)[1]})).filter(x=>x.upTo>=60);
const saved=list=>list.flatMap(x=>S.vtests[x.id]||[]);
/* если сохранённых вопросов не хватает, ИИ смотрит просмотренные куски и придумывает новые */
async function videoQuestions(n,btn){
  const list=shuffled(watched());if(!list.length)throw Error('Сначала посмотри видео хотя бы минуту');
  if(saved(list).length<n&&S.key){
    const order=[...list].sort((a,b)=>(S.vtests[a.id]?.length||0)-(S.vtests[b.id]?.length||0));
    for(let k=0;k<6&&saved(list).length<n;k++){
      const x=order[k%order.length],need=Math.min(25,Math.max(8,Math.ceil((n-saved(list).length)/Math.max(1,Math.min(6,order.length)-k))));
      btn.textContent=`Готовлю вопросы: ${saved(list).length} из ${n}`;
      const have=S.vtests[x.id]||[];
      try{const r=await ai([{fileData:{fileUri:'https://www.youtube.com/watch?v='+x.id,mimeType:'video/*'},videoMetadata:{startOffset:Math.max(0,x.upTo-3600)+'s',endOffset:x.upTo+'s'}},
          {text:`This is a ${window.TARGET==='ko'?'Korean':'English'} learning video or a video in that language. Make ${need} multiple-choice questions ONLY about the words, phrases and grammar heard or explained in this fragment. 3 options each, explanations in Russian. Do not repeat these: ${have.map(q=>q.q).join(' | ').slice(0,1500)}. JSON: [{"q":"","o":["","",""],"a":0,"why":""}]`}],{json:true,video:true});
        const seen=new Set(have.map(q=>q.q));S.vtests[x.id]=[...have,...r.filter(q=>q?.q&&q.o?.length>1&&!seen.has(q.q))].slice(-120);save()}
      catch(e){if(!saved(list).length)throw e;toast(e.message);break}}}
  const all=saved(list);
  if(!all.length)throw Error('По этим видео ещё нет вопросов. Для них нужен ключ ИИ в настройках');
  return shuffled(all).slice(0,n)}

V.exam=()=>{
  const n=S.testN||10,src=S.testSrc||'done',level=S.testLevel||S.level;
  const about={done:`Уроки, на которых ты сдавал(а) тест, слова из тренировок и «Мои слова», вопросы прошлых тестов.`,
    video:`Просмотрено видео: ${watched().length}. Вопросы только по просмотренной части. Новые вопросы придумывает ИИ, для этого нужны ключ и интернет.`,
    level:'Грамматика и слова выбранного уровня, даже если ты это ещё не проходил(а).'};
  return{html:`<h1>Тесты</h1><h2>По чему проверить</h2><div class="chips">${Object.entries(SRC).map(([k,v])=>`<button data-src="${k}" class="${k===src?'on':''}">${v}</button>`).join('')}</div>
  <p class="mute small mt">${about[src]}</p>${src==='level'?`<div class="chips mt">${LEVELS.map(l=>`<button data-lv="${l}" class="${l===level?'on':''}">${l}</button>`).join('')}</div>`:''}
  <h2>Сколько вопросов</h2><div class="chips">${SIZES.map(k=>`<button data-n="${k}" class="${k===n?'on':''}">${k}</button>`).join('')}</div>
  <div class="row mt"><button class="go big" id="start">Начать тест</button><b id="answered" class="mute"></b></div><div id="ex" class="mt"></div>`,
  init(){const set=(k,v)=>{S[k]=v;save();render()};
    $$('[data-src]').forEach(b=>b.onclick=()=>set('testSrc',b.dataset.src));$$('[data-n]').forEach(b=>b.onclick=()=>set('testN',+b.dataset.n));$$('[data-lv]').forEach(b=>b.onclick=()=>set('testLevel',b.dataset.lv));
    $('#start').onclick=e=>{const btn=e.currentTarget;run(btn,async()=>{
      let q;
      if(src==='video')q=await videoQuestions(n,btn);
      else{const d=src==='done'?studied():ofLevel(level);q=pickN(d.first,d.words,n)}
      btn.textContent='Начать заново';
      if(!q.length)throw Error('Пока нечего проверять. Пройди урок или потренируй слова, и тест соберётся из них');
      if(q.length<n)toast(`Набралось только ${q.length} из ${n}. Чем больше изучишь, тем длиннее тест`);
      quizUI($('#ex'),q,`${src==='done'?'Тест по изученному':src==='video'?'Тест по видео':'Экзамен '+level}, ${q.length}`,p=>{if(p>=80){today().done.ielts=1;save()}});
      const count=()=>{const el=$('#answered');if(el)el.textContent=`Отвечено ${$$('#ex input:checked').length} из ${q.length}`};
      $('#ex').onchange=count;count()})}}}};
})();
