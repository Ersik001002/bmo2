/* ---------- музыка: песни целиком в Spotify и разбор строк с грамматикой ---------- */
const IRREG=new Set('was were had did said got made went gone took taken came saw seen knew known thought gave given found told felt left brought began begun kept held stood heard let meant met ran paid sat spoke spoken lay led grew lost fell fallen sent built understood drew broke broken spent rose risen drove driven bought wore worn chose chosen ate eaten flew sang sung swam slept woke forgot forgotten caught taught threw won hid hidden shook rode'.split(' '));
/* [признак, название правила, объяснение] */
const EN_RULES=[
[/\bgonna\b/i,'gonna = going to','Разговорное «собираюсь, буду». I’m gonna stay = I am going to stay.'],
[/\bwanna\b/i,'wanna = want to','Разговорное «хочу». I wanna know = I want to know.'],
[/\bgotta\b/i,'gotta = have got to','«Должен, надо». I gotta go = мне надо идти.'],
[/\b(lemme|gimme)\b/i,'lemme, gimme','lemme = let me (дай мне что-то сделать), gimme = give me (дай мне).'],
[/\bain[’']?t\b/i,'ain’t','Разговорное отрицание вместо am not, is not, are not, haven’t.'],
[/\b\w+in[’'](?=\s|$|[,.!?])/i,'-in’ вместо -ing','В песнях и речи g на конце глотают: lovin’ = loving.'],
[/\b(am|is|are|i[’']m|you[’']re|we[’']re|they[’']re|he[’']s|she[’']s|it[’']s)\s+(not\s+)?(?!nothing\b|something\b|anything\b|everything\b)\w{2,}(ing|in[’'])(\s|$|[,.!?])/i,'Present Continuous: am/is/are + -ing','Происходит прямо сейчас или вокруг этого времени. I’m waiting = я (сейчас) жду.'],
[/\b(was|were)\s+(not\s+)?\w{2,}(ing|in[’'])\b/i,'Past Continuous: was/were + -ing','Длилось в какой-то момент в прошлом. I was dreaming = я мечтал(а).'],
[/\b(have|has|[’']ve|haven[’']t|hasn[’']t)\s+(never\s+|ever\s+|just\s+|already\s+)?(been|\w+ed|seen|done|gone|got|known|made|taken|found|lost|given)\b/i,'Present Perfect: have/has + 3-я форма','Прошлое, важное сейчас. I’ve been there = я там бывал(а).'],
[/\b(will|won[’']t)\b|\b\w+[’']ll\b/i,'will: будущее','Решение, обещание, прогноз. I’ll call you = я позвоню. won’t = will not.'],
[/\b(would|wouldn[’']t)\b|\b(i|you|he|she|we|they)[’']d\b/i,'would: «бы»','Воображаемое или вежливое. I would stay = я бы остался. I’d = I would (или I had).'],
[/\bif\b/i,'Условие с if','if + настоящее, will = реальное (If you go, I will cry). if + прошедшее, would = воображаемое (If I were you, I would).'],
[/\b(can|can[’']t|cannot|could|couldn[’']t|should|shouldn[’']t|must|might|may)\b/i,'Модальные глаголы','can = могу, could = мог бы, should = следует, must = должен, might = возможно. После них глагол без to.'],
[/\bused to\b/i,'used to','Было раньше, а теперь нет. I used to smile = раньше я улыбался.'],
[/\b(don[’']t|doesn[’']t|didn[’']t)\b/i,'Отрицание с do','don’t и doesn’t = настоящее, didn’t = прошедшее. Глагол после них в начальной форме.'],
[/\bthere(\s+(is|are|was|were)|[’']s)\b/i,'there is / there are','«Есть, имеется». There’s a light = есть свет.'],
[/\b(more|less)\s+\w+\s+than\b|\b\w+er\s+than\b/i,'Сравнение: -er / more ... than','better than ever = лучше, чем когда-либо.'],
[/\b(the\s+(most\s+\w+|best|worst|\w{3,}est))\b/i,'Превосходная степень: the -est / the most','the best = самый лучший.'],
[/\b(wish)\b/i,'I wish + прошедшее','Сожаление: I wish you were here = жаль, что тебя нет.'],
[/^(don[’']t\s+)?(go|come|let|take|give|tell|stay|stop|look|listen|hold|keep|leave|run|be|say|show|wait|call)\b/i,'Повелительное наклонение','Просьба или приказ: глагол в начальной форме в начале. Hold me = обними меня.']];
const KO_RULES=[
[/(았|었|였|했|갔|왔|봤)/,'Прошедшее время 았/었','먹었어요 = ел, 갔어요 = ходил.'],
[/고 싶/,'-고 싶다: хотеть','보고 싶어 = хочу увидеть, скучаю.'],
[/(을|를)(\s|$)/,'Частица 을/를','Отмечает, кого или что: 너를 = тебя.'],
[/(은|는)(\s|$)/,'Частица 은/는','Тема предложения: 나는 = что касается меня.'],
[/(이|가)(\s|$)/,'Частица 이/가','Кто делает: 내가 = это я.'],
[/지 마/,'-지 마: не делай','가지 마 = не уходи.'],
[/(ㄹ게|할게|갈게|을게)/,'-(으)ㄹ게: обещание','할게 = я сделаю.'],
[/지만/,'-지만: но','좋지만 = хорошо, но.'],
[/(아|어|여)서/,'-아/어서: потому что, и затем','보고 싶어서 = потому что скучаю.'],
[/요(\s|$|[?!.,])/,'Вежливое окончание -요','Мягкий вежливый стиль.']];
function grammarOf(line){const ko=window.TARGET==='ko',found=(ko?KO_RULES:EN_RULES).filter(r=>r[0].test(line)).map(r=>[r[1],r[2]]);
  if(!ko){const p=(line.toLowerCase().match(/[a-z]+/g)||[]).filter(w=>IRREG.has(w)||(w.length>4&&w.endsWith('ed')&&!/(need|feed|speed|bleed|red)$/.test(w)));
    if(p.length&&!found.some(f=>f[0].startsWith('Present Perfect')))found.push(['Past Simple: прошедшее',`${[...new Set(p)].join(', ')}: прошедшая форма. Правильные глаголы получают -ed, неправильные надо запомнить (go → went).`])}
  return found}
const tapLine=t=>window.TARGET==='ko'?esc(t).replace(/[가-힣]+/g,w=>`<span class="wd" data-w="${w}">${w}</span>`):tappable(t);
const openUrl=u=>(u||'').replace('open.spotify.com/embed/','open.spotify.com/').replace('music.yandex.ru/iframe/','music.yandex.ru/');

const musicBase=V.music;
V.music=()=>{const base=musicBase(),cut=base.html.indexOf('<h2>Разбор песни</h2>');
  return{html:base.html.slice(0,cut)
    .replace('<p class="mute small mt">Без входа Spotify играет отрывки. Пароль вводится только на сайте самого сервиса.</p>',
      `<div class="box mt"><b>Песня целиком</b><p class="mute small">Окошко выше часто играет только отрывки, даже когда вход выполнен: браузер не передаёт ему аккаунт. Открой песню в самом Spotify, там твой аккаунт работает, а разбор остаётся здесь.</p>
      <div class="row"><input id="sq" placeholder="Песня или исполнитель" style="flex:1;min-width:180px"><button class="go" id="sfind">Найти в Spotify</button><button id="sfull">Открыть то, что в плеере</button><button id="srel">Обновить плеер</button></div></div>`)
  +`<h2>Разбор песни</h2><p class="mute small">Тексты песен защищены авторским правом, поэтому в приложении их нет. Открой текст на сайте, скопируй и вставь сюда. BMO разберёт каждую строку: перевод, грамматика, слова.</p>
  <div class="row mt"><input id="sn" placeholder="Название песни" style="flex:1;min-width:180px"><button id="fnd">Найти текст в интернете</button></div>
  <textarea id="ly" class="mt" rows="6" placeholder="Вставь сюда строки песни">${esc(S.lyr||'')}</textarea>
  <div class="row mt"><button class="go" id="lt">Разобрать</button><button id="lai">Подробный разбор от BMO</button><button id="lq">Тест по словам</button></div>
  <div id="lr" class="mt"></div><div id="lx" class="box pre mt" translate="no" hidden></div><div id="ltest" class="mt"></div>`,
  init(){base.init();
    const win=u=>window.open(u,'spotify','width=520,height=760');
    $('#sfind').onclick=()=>{const q=$('#sq').value.trim();if(!q)return toast('Напиши песню или исполнителя');win('https://open.spotify.com/search/'+encodeURIComponent(q))};
    $('#sq').onkeydown=e=>{if(e.key==='Enter')$('#sfind').click()};
    $('#sfull').onclick=()=>win(openUrl($('#spf').src));$('#srel').onclick=()=>{$('#spf').src=$('#spf').src};
    const lines=()=>{const l=$('#ly').value.split('\n').map(x=>x.trim()).filter(x=>x&&!/^\[.*\]$/.test(x)).slice(0,80);if(!l.length)throw Error('Сначала вставь строки песни');S.lyr=$('#ly').value.slice(0,6000);save();return l};
    $('#lt').onclick=e=>run(e.target,async()=>{const l=lines(),seen=new Set();
      $('#lr').innerHTML=l.map((x,i)=>{const g=grammarOf(x).map(([n,d])=>{const again=seen.has(n);seen.add(n);return again?`<p class="rule"><i>${n}</i></p>`:`<p class="rule"><i>${n}</i> ${d}</p>`}).join('');
        return`<div class="line lyr"><button data-say="${i}" aria-label="Произнести">[[sound]]</button><div><b translate="no">${tapLine(x)}</b><small class="ltr"></small>${g}</div></div>`}).join('');
      $$('#lr [data-say]').forEach(b=>b.onclick=()=>say(l[b.dataset.say]));
      const cells=$$('#lr .ltr');
      translate(l.join('\n'),'ru').then(t=>t.split('\n').filter(x=>x.trim()).forEach((x,i)=>{if(cells[i])cells[i].textContent=x})).catch(err=>toast('Перевод не пришёл: '+err.message))});
    $('#lai').onclick=e=>run(e.target,async()=>{const l=lines();if(!S.key)throw Error('Для подробного разбора нужен ключ ИИ в настройках. Кнопка «Разобрать» работает без него');
      const lang=window.TARGET==='ko'?'корейского':'английского',out=$('#lx');out.hidden=false;out.textContent='Разбираю...';
      out.textContent=await ai([{text:l.join('\n')}],{system:`Ты преподаватель ${lang} языка. Ученик вставил строки песни. Разбери КАЖДУЮ строку по порядку, объясняй по-русски простыми словами. Для каждой строки: сама строка; перевод по смыслу; грамматика (какое время или конструкция, правило и почему оно тут); слова, сленг и сокращения; как произносится слитно. В конце: 5 главных правил из этой песни с новыми примерами и 3 коротких упражнения. Пиши обычным текстом без звёздочек и решёток.`})});
    tapWords($('#lr'));if(window.TARGET==='ko')$('#lr').addEventListener('click',e=>{const s=e.target.closest('.wd');if(s)wordCard(s.dataset.w)});
    $('#lq').onclick=()=>{const re=window.TARGET==='ko'?/[가-힣]{2,}/g:/[a-z']{4,}/g,words=shuffled([...new Set($('#ly').value.toLowerCase().match(re)||[])].filter(w=>byWord.has(w))).slice(0,8);if(words.length<3)return toast('Вставь побольше строк');
      quizUI($('#ltest'),words.map(w=>({q:`Что значит «${w}»?`,o:[byWord.get(w)[2],...shuffled(DICT.slice(0,1500).filter(x=>x[0]!==w)).slice(0,2).map(x=>x[2])],a:0})),'Слова из песни')}}}};
