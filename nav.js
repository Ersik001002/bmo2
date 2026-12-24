/* ---------- удобное меню: пять главных разделов и «Ещё» ---------- */
const GROUPS=[
  ['Главное',[['home','home','Сегодня'],['chat','chat','BMO'],['words','words','Слова'],['translate','globe','Переводчик']]],
  ['Учиться',[['lessons','book','Уроки'],['videos','play','Видео'],['dialogs','dialog','Диалоги'],['music','music','Музыка'],['cinema','film','Кино'],['case','case','Кейс'],['materials','stack','Материалы']]],
  ['Проверять себя',[['review','repeat','Повторение'],['exam','test','Экзамены'],['ielts','cap','IELTS'],['games','game','Игры']]],
  ['Мои успехи',[['calendar','cal','Календарь'],['stats','chart','Прогресс'],['tools','calc','Калькулятор'],['settings','gear','Настройки']]]];
const MAIN=['home','lessons','chat','words'];
const PIC=[...MAIN,'translate','videos','music','dialogs','cinema','case','materials','review','ielts','games','calendar','stats','tools','settings','timer','journal','exam'];
// два вида значков: с персонажем или в стиле приложения
const bmoPics=()=>S.icons!=='flat'&&S.icons!=='line';
render=function(view){
  const id=V[location.hash.slice(1)]?location.hash.slice(1):'home';
  stopVideo();hush();window.stopRec?.();clearInterval(gameTimer);$('#view').onclick=null;const m=$('#modal');if(m)m.hidden=true;
  const all=GROUPS.flatMap(g=>g[1]),link=([k,i,n])=>`<a href="#${k}" class="${k===id?'on':''}">${bmoPics()&&PIC.includes(k)?`<img class="nav-ic" src="bmoo/ic_${k}.webp" alt="">`:`<i class="tone-${k}">${ic(i)}</i>`}<span>${n}</span></a>`;
  $('#nav').classList.remove('open');
  $('#nav').innerHTML=`<b><img src="icon-192.png" alt="">BMO</b><div class="bottom">${MAIN.map(k=>link(all.find(x=>x[0]===k))).join('')}<button id="more">${bmoPics()?'<img class="nav-ic" src="bmoo/ic_more.webp" alt="">':`<i>${ic('menu')}</i>`}<span>Ещё</span></button></div><div class="all">${GROUPS.map(([g,l])=>`<small>${g}</small>${l.map(link).join('')}`).join('')}</div>`;
  $('#more').onclick=()=>$('#nav').classList.toggle('open');$$('#nav .all a').forEach(a=>a.onclick=()=>$('#nav').classList.remove('open'));
  document.body.classList.toggle('flat',S.icons==='flat');document.body.classList.toggle('line',S.icons==='line');
  const v=view?.html?view:V[id]();$('#view').innerHTML=v.html;v.init?.($('#view'));
  $('#dock').hidden=id==='chat';
};
// повторный клик по разделу возвращает к списку
document.addEventListener('click',e=>{const a=e.target.closest('#nav a');if(!a)return;const k=a.getAttribute('href').slice(1);if(k==='lessons')openLesson=null;if(k==='videos')openVideo=null;if(location.hash==='#'+k)render()});
