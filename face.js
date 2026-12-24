/* ---------- свои значки вместо эмодзи: в тексте пишется [[имя]] ---------- */
const P={note:'M7 3h11v18H7zM4 7h5M4 12h5M4 17h5M11 8h4M11 12h4',home:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',chat:'M4 5h16v11H11l-5 4v-4H4zM9 10h.01M12 10h.01M15 10h.01',words:'M4 18L9 6l5 12M6 14h6M15 9h5M17.5 9v9',globe:'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  book:'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14',play:'M8 5l11 7-11 7z',dialog:'M3 5h12v8H8l-3 3v-3H3zM17 9h4v8h-2v3l-3-3h-5v-2',music:'M9 18V5l11-2v13M9 18a3 2 0 11-6 0 3 2 0 016 0zM20 16a3 2 0 11-6 0 3 2 0 016 0z',
  film:'M4 5h16v14H4zM8 5v14M16 5v14M4 9h4M4 15h4M16 9h4M16 15h4',case:'M3 8h18v12H3zM9 8V5h6v3M3 13h18',stack:'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5',repeat:'M4 12a8 8 0 0114-5l2 2M20 4v5h-5M20 12a8 8 0 01-14 5l-2-2M4 20v-5h5',
  test:'M6 3h9l4 4v14H6zM9 12l2 2 4-4M9 18h6',cap:'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6',game:'M7 8h10a5 5 0 015 6l-1 4c-2 2-4-2-6-2H9c-2 0-4 4-6 2l-1-4a5 5 0 015-6zM7 11v4M5 13h4M16 12h.01M18 14h.01',
  cal:'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01',chart:'M4 20V10M10 20V4M16 20v-7M22 20H2',calc:'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01',gear:'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  menu:'M4 7h16M4 12h16M4 17h10',sound:'M4 9h4l5-4v14l-5-4H4zM16 9c2 2 2 4 0 6M19 6c4 3 4 9 0 12',mic:'M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11c0 9 14 9 14 0M12 18v3',stop:'M7 7h10v10H7z',spark:'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM19 3v4M17 5h4',
  close:'M6 6l12 12M18 6L6 18',check:'M4 12l5 5L20 6',clock:'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l4 2',clip:'M19 11l-8 8a5 5 0 01-7-7l9-9a3 3 0 014 4l-9 9a1 1 0 01-2-2l8-8',back:'M9 5L4 10l5 5M4 10h10a6 6 0 010 12h-3',slow:'M4 16a7 7 0 0114 0zM18 13h3v3h-3M7 16v3M15 16v3',image:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01',aim:'M12 3a9 9 0 100 18 9 9 0 000-18zM12 8a4 4 0 100 8 4 4 0 000-8zM12 12h.01'};
const ic=n=>`<svg class="ic ic-${n}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]||P.spark}"/></svg>`;
function paint(root){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),list=[];while(w.nextNode())if(w.currentNode.data.includes('[['))list.push(w.currentNode);
  list.forEach(t=>{if(t.parentElement?.closest('textarea,script,.pre,.msg.me,.msg>div'))return;const s=document.createElement('span');s.innerHTML=esc(t.data).replace(/\[\[(\w+)\]\]/g,(m,n)=>P[n]?ic(n):m);t.replaceWith(...s.childNodes)})}
new MutationObserver(m=>{m.forEach(x=>x.addedNodes.forEach(n=>{if(n.nodeType===1)paint(n);else if(n.nodeType===3&&n.data.includes('[[')&&n.parentNode)paint(n.parentNode)}))}).observe(document.body,{childList:true,subtree:true});

/* ---------- BMO в полный рост: настроение, речь, танец (кадры вырезаны из картинок пользователя) ---------- */
const POSE={idle:'front',happy:'joy',laugh:'yawn',sad:'sad',shocked:'surprised',think:'thinking',listening:'listening',confused:'confused',angry:'angry',annoyed:'neutral',furious:'furious',frowning:'sad',evil:'smug',mischievous:'wink',excited:'excited'};
const TALK=['front','grin','excited','grin','neutral','excited','joy','grin'];
const DANCE=[...Array(12).keys()].map(i=>'walk'+i);
const SPRITES=[...new Set([...Object.values(POSE),...TALK,...DANCE])];
SPRITES.forEach(n=>{const i=new Image();i.src=`bmoo/${n}.webp`;i.decode?.().catch(()=>{})});
let face='idle',faceUntil=0,danceUntil=0,lastBeat=-1;
document.addEventListener('click',e=>{if(e.target.matches('.stage .bm,.banner .bm'))danceUntil=Date.now()+9000});
window.faceMood=(m,ms=7000)=>{face=POSE[m]?m:'idle';faceUntil=Date.now()+ms};
const faceSvg=()=>`<img class="face bm" src="bmoo/front.webp" alt="BMO" draggable="false">`;
const isTalking=()=>window.liveTalking||window.speechSynthesis?.speaking||(audio&&!audio.paused&&!audio.ended);
/* кадры раскадровки идут по часам экрана, между ними мягкое покачивание, поэтому без рывков */
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function animate(now){
  requestAnimationFrame(animate);
  const all=$$('.bm');if(!all.length||document.hidden)return;
  if(faceUntil&&Date.now()>faceUntil){face='idle';faceUntil=0}
  const talking=isTalking(),listening=rec?.state==='recording'||window.liveListening&&!talking;
  const beat=now/95,frame=Math.floor(beat),angry=['angry','annoyed','furious','evil'].includes(face);
  all.forEach(img=>{
    const dancing=!calm&&!talking&&!listening&&(face==='laugh'||Date.now()<danceUntil||(face==='idle'&&(img.closest('.banner')||frame%140<36)));
    const n=dancing?DANCE[frame%12]:listening?'listening':talking?(angry&&frame%20<8?POSE[face]:TALK[Math.floor(now/130)%TALK.length]):POSE[face];
    const src=`bmoo/${n}.webp`;if(img.getAttribute('src')!==src)img.src=src;
    const sway=dancing?`translateY(${(-Math.abs(Math.sin(beat*Math.PI/3))*3).toFixed(2)}%) rotate(${(Math.sin(beat*Math.PI/6)*2.5).toFixed(2)}deg)`
      :`translateY(${(Math.sin(now/600)*.8).toFixed(2)}%)`;
    img.style.transform=calm?'':sway;
  });
}
requestAnimationFrame(animate);

/* маленький BMO на всех страницах */
const dock=document.createElement('button');dock.id='dock';dock.title='Поговорить с BMO';dock.setAttribute('aria-label','Поговорить с BMO');dock.innerHTML=faceSvg();dock.onclick=()=>location.hash='chat';document.body.append(dock);

/* страница разговора: BMO в полный рост на сцене */
const baseChat=V.chat;
V.chat=()=>{const b=baseChat();return{html:b.html,init(r){b.init(r);
  const h=$('h1',r);h.insertAdjacentHTML('beforebegin',`<div class="stage">${faceSvg()}</div>`);h.textContent='BMO';
  if(window.askPersik){$('#t').value=window.askPersik;window.askPersik='';$('#send').click()}}}};

/* главная: большой баннер с BMO и цветные плитки разделов */
const homeBase=V.home;
V.home=()=>{const b=homeBase(),h=new Date().getHours(),hi=h<5?'Не спится?':h<12?'Доброе утро':h<18?'Добрый день':'Добрый вечер';
  const tiles=[['chat','chat','Поговори','живой разговор с разбором'],['lessons','book','Уроки','по порядку, с тестами'],['videos','play','Видео','уроки, шоу, сериалы'],['words','words','10 000 слов','учить и искать']];
  const hero=`<section class="banner"><div><h2>${hi}.<br>Учим английский</h2><p>${streak()?'Дней подряд: '+streak():'Начни сегодня, хватит и 30 минут'}</p><button class="go" data-h="chat">Говорить с BMO</button></div>${faceSvg()}</section>
  <div class="bento">${tiles.map(([k,i,t,s])=>`<button class="t-${k}" data-h="${k}">${S.icons==='flat'||S.icons==='line'?`<i class="pic-ic flatpic tone-${k}">${ic(i)}</i>`:`<img class="pic-ic" src="bmoo/${k==='videos'?'ic_more':'ic_'+k}.webp" alt="">`}<b>${t}</b><small>${s}</small></button>`).join('')}</div>`;
  return{html:hero+b.html,init(r){b.init(r);$$('[data-h]',r).forEach(x=>x.onclick=()=>location.hash=x.dataset.h)}}};
