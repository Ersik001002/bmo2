/* ---------- мгновенный поиск по всему приложению: кнопка «Поиск», Ctrl+K или / ---------- */
(()=>{
let box=null,index=null,acts=[];
const low=s=>String(s).toLowerCase().replace(/ё/g,'е');
function build(){index=[];
  $$('#nav a').forEach(a=>index.push({kind:'Раздел',title:a.textContent.trim(),go:()=>location.hash=a.getAttribute('href')}));
  const video=(id,title)=>index.push({kind:'Видео',title,go:()=>{openVideo=id;if(location.hash==='#videos')render();else location.hash='videos'}});
  Object.values(BL).forEach(l=>l.v.forEach((id,i)=>video(id,l.t[i])));
  Object.values(EXTRA).forEach(l=>l.forEach(([id,t])=>video(id,t)));
  COURSE.forEach(c=>index.push({kind:'Урок',title:c[0]+' · '+c[1],extra:c[2],go:()=>location.hash='lessons'}));
  DIALOGS.forEach(d=>index.push({kind:'Диалог',title:d[0],extra:d[1],go:()=>location.hash='dialogs'}));
  index.forEach(x=>x.key=low(x.title+' '+(x.extra||'')))}
function find(q){
  const words=[],more=[];
  for(const d of DICT){const w=low(d[0]),ru=low(d[2]);
    const score=w===q||ru===q?0:w.startsWith(q)||ru.startsWith(q)?1:q.length>2&&(w.includes(q)||ru.includes(q))?2:9;
    if(score<9)words.push([score,d])}
  words.sort((a,b)=>a[0]-b[0]);
  for(const x of index)if(x.key.includes(q)){more.push(x);if(more.length>=8)break}
  return[...words.slice(0,8).map(([,d])=>({kind:'Слово',title:d[0],extra:d[2],go:()=>wordCard(d[0])})),...more]}
const web=(kind,title,url)=>({kind,title,go:()=>window.open(url+encodeURIComponent(box.querySelector('input').value.trim()),'_blank','noopener')});
function show(){const q=low(box.querySelector('input').value.trim());
  acts=q?[...find(q),web('Интернет','Найти в Google','https://www.google.com/search?q='),web('Интернет','Найти на YouTube','https://www.youtube.com/results?search_query='),
    {kind:'BMO',title:'Спросить BMO',go:()=>{const v=box.querySelector('input').value.trim();location.hash='chat';setTimeout(()=>{const t=$('#t');if(t){t.value=v;$('#send')?.click()}},200)}}]:index.filter(x=>x.kind==='Раздел');
  box.querySelector('.fres').innerHTML=acts.map((a,i)=>`<button class="item ${i?'':'on'}" data-i="${i}"><span><b translate="no">${esc(a.title)}</b><small>${a.kind==='Слово'?esc(a.extra):a.kind}</small></span></button>`).join('')}
const close=()=>{if(box)box.hidden=true};
function run(i){const a=acts[i];if(!a)return;a.go();close()}
function open(){if(!index)build();
  if(!box){box=document.createElement('div');box.id='finder';box.innerHTML='<div class="fbox"><input type="search" placeholder="Слово, видео, урок, раздел..." aria-label="Поиск" autocomplete="off"><div class="fres"></div></div>';document.body.append(box);
    box.onclick=e=>{if(e.target===box)return close();const b=e.target.closest('[data-i]');if(b)run(+b.dataset.i)};
    box.querySelector('input').oninput=show;
    box.querySelector('input').onkeydown=e=>{if(e.key==='Enter')run(+(box.querySelector('.item.on')?.dataset.i||0));
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const l=[...box.querySelectorAll('.item')],n=(l.findIndex(x=>x.classList.contains('on'))+(e.key==='ArrowDown'?1:-1)+l.length)%l.length;l.forEach((x,i)=>x.classList.toggle('on',i===n));l[n]?.scrollIntoView({block:'nearest'})}}}
  box.hidden=false;const inp=box.querySelector('input');inp.value='';show();inp.focus()}
const btn=document.createElement('button');btn.id='findbtn';btn.innerHTML='Поиск <kbd>Ctrl K</kbd>';btn.onclick=open;const top=document.createElement('div');top.id='topbtns';
const gear=document.createElement('a');gear.id='setbtn';gear.href='#settings';gear.innerHTML=ic('gear')+'<span>Настройки</span>';
top.append(btn,gear);document.body.append(top);
addEventListener('keydown',e=>{if(e.key==='Escape')return close();
  if(((e.ctrlKey||e.metaKey)&&e.code==='KeyK')||(e.key==='/'&&!e.target.closest('input,textarea,[contenteditable]'))){e.preventDefault();open()}});
addEventListener('hashchange',close);
})();
