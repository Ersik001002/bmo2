/* ---------- проверенные ответы: на частые вопросы BMO отвечает сразу и без выдумок, мимо модели ---------- */
const CARDS=[
[/(^|\s)(a|an)(\s|,).{0,20}(или|а когда|and|or|,)\s*(a|an)(\s|\?|$)|когда (ставить|ставится|писать) (a|an|артикл)|разниц\S+ .*\ba\b.*\ban\b/i,
`A и an значат одно и то же: «один какой-то». Выбор зависит от первого ЗВУКА следующего слова.
A перед согласным звуком: a book, a car, a university (звучит «ю»).
An перед гласным звуком: an apple, an egg, an hour (h не читается).`],
[/present\s*simple.*(continuous|progressive)|(continuous|progressive).*present\s*simple/i,
`Present Simple: привычки и факты. I work every day. She works here.
Present Continuous: то, что происходит сейчас или временно. I am working now. She is working today.
Подсказки: every day, usually, often тянут к Simple; now, right now, look! к Continuous.`],
[/present\s*perfect.*past\s*simple|past\s*simple.*present\s*perfect/i,
`Past Simple: действие в законченном прошлом, время названо или понятно. I saw him yesterday.
Present Perfect: важен результат или опыт к этому моменту, время не названо. I have seen this film.
С yesterday, last week, in 2020 нужен Past Simple.`],
[/present\s*simple|настоящее простое/i,
`Present Simple: привычки, факты, расписания. I work, you work, he/she/it works.
Отрицание: I don't work, she doesn't work. Вопрос: Do you work? Does she work?
Пример: He goes to school every day.`],
[/present\s*continuous|настоящее длительное/i,
`Present Continuous: действие идёт сейчас или временно. am/is/are + глагол с -ing.
I am reading. She is watching TV. They are not sleeping. Are you listening?`],
[/past\s*simple|прошедшее простое/i,
`Past Simple: законченное действие в прошлом. Правильные глаголы получают -ed: worked, played.
Неправильные меняются: go → went, see → saw. Отрицание и вопрос через did: I didn't go. Did you go?`],
[/\b(much|many)\b.*\b(many|much)\b/i,
`Many для того, что можно посчитать по штукам: many apples, many books.
Much для того, что по штукам не считают: much water, much time, much money.
Если сомневаешься, в обычной утвердительной фразе говори a lot of: a lot of apples, a lot of water.`],
[/фразов\S+ глагол|phrasal verb/i,
`Фразовый глагол это глагол плюс маленькое слово, и вместе у них новый смысл.
look for: искать. give up: сдаваться. turn on: включать.
Учи их целиком, вместе с примером: I'm looking for my keys.`]];

/* неправильные формы, на которых открытая модель ошибается */
const BADFORMS={goed:'went',buyed:'bought',eated:'ate',drinked:'drank',seed:null,comed:'came',taked:'took',maked:'made',gived:'gave',getted:'got',runned:'ran',writed:'wrote',speaked:'spoke',thinked:'thought',catched:'caught',teached:'taught',bringed:'brought',knowed:'knew',swimmed:'swam',sleeped:'slept',childs:'children',mans:'men',womans:'women',peoples:'people',informations:'information',advices:'advice'};
const S3={go:'goes',do:'does',have:'has',like:'likes',want:'wants',work:'works',play:'plays',read:'reads',live:'lives',eat:'eats',make:'makes',know:'knows',need:'needs',study:'studies',watch:'watches',speak:'speaks'};
function fixSentence(t){
  const why=[];
  let out=t.replace(/\b[a-z]+\b/gi,w=>{const r=BADFORMS[w.toLowerCase()];if(!r)return w;why.push(`${w} → ${r}: неправильная форма.`);return r});
  // he/she/it без -s, но не в вопросах и не после does/can/will
  out=out.replace(/(^|[.!?]\s+)(he|she|it)\s+(go|do|have|like|want|work|play|read|live|eat|make|know|need|study|watch|speak)\b/gi,(m,a,s,v)=>{const r=S3[v.toLowerCase()];why.push(`${s} ${v} → ${s} ${r}: после he, she, it в Present Simple добавляется -s.`);return a+s+' '+r});
  return why.length?{out,why}:null;
}
function card(q){
  if(window.TARGET==='ko')return null;
  if(/погод|weather|ауа ?райы/i.test(q))return'Погоду я не знаю и гадать не буду. Посмотри в приложении погоды.';
  const en=q.replace(/^\s*(проверь|исправь|check)[^:]*:\s*/i,'');
  if(!/[а-яё]/i.test(en)){const f=fixSentence(en);if(f)return`Есть ошибка. Правильно так:\n${f.out}\n${f.why.join('\n')}`}
  // задания теста оставляем модели: готовое правило подсказало бы ответ
  if(/___|не говори ответ|подскажи/i.test(q)||q.length>140)return null;
  const hit=CARDS.find(([re])=>re.test(q));return hit?hit[1]:null;
}
