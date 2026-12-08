"use strict";

// Standalone domain module. A study advances the clock only in the calling scheduler.
const VibeSkills=(()=>{
 const MINUTES=75, MAX_XP=32, MAX_CASES=12;
 const tracks=[
  {id:"code",name:"Разработка",benefit:"+1 к прогрессу ручной разработки за сеанс.", lessons:["Разобрать чужую функцию по строкам","Переписать запутанную проверку","Убрать дублирование без изменения поведения"]},
  {id:"qa",name:"Тестирование",benefit:"Проверка исправляет ещё один баг, если он есть.",lessons:["Воспроизвести ошибку в три шага","Проверить пустой ввод и границы","Составить регрессионный набор к релизу"]},
  {id:"product",name:"Продуктовый дизайн",benefit:"+1 к качеству нового релиза.",lessons:["Нарисовать путь до первого результата","Сократить форму регистрации","Пересобрать первый экран по отзывам"]},
  {id:"clients",name:"Работа с клиентами",benefit:"Счета оплачиваются на день раньше, но не в день сдачи.",lessons:["Уточнить расплывчатый бриф","Отделить правку от новой задачи","Согласовать приёмку и срок оплаты"]}
 ];
 const ids=new Set(tracks.map(t=>t.id)), settings=[{xp:0,cases:0,gain:3},{xp:8,cases:2,gain:4},{xp:20,cases:6,gain:5}];
 const levels=[{xp:0,cases:0,title:"Старт"},{xp:6,cases:1,title:"Осваиваюсь"},{xp:16,cases:4,title:"Уверенный навык"},{xp:30,cases:10,title:"Мастерство"}];
 const isObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const integer=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)?Math.min(max,Math.max(0,n)):0;
 const dayOf=s=>Math.max(1,integer(s.day));
 function init(s){
  if(!isObj(s.skills))s.skills={};
  const a=s.skills;
  if(!isObj(a.tracks))a.tracks={};
  a.studyDay=integer(a.studyDay);
  for(const {id} of tracks){
   if(!isObj(a.tracks[id]))a.tracks[id]={};
   const t=a.tracks[id];
   t.xp=integer(t.xp,MAX_XP);t.cases=integer(t.cases,MAX_CASES);t.lessons=integer(t.lessons,settings.length);
   t.practiceDay=integer(t.practiceDay);t.dailyCount=integer(t.dailyCount,2);
  }
  return a;
 }
 function rank(t){let n=0;for(let i=1;i<levels.length;i++)if(t.xp>=levels[i].xp&&t.cases>=levels[i].cases)n=i;return n;}
 // Only call after a real, successful action. Repeating an action gives less: 3, 1, then 0 XP per day.
 function practice(s,id){
  if(!ids.has(id))return 0;
  const t=init(s).tracks[id],day=dayOf(s);
  if(t.practiceDay!==day){t.practiceDay=day;t.dailyCount=0;}
  if(t.dailyCount===2)return 0;
  const gain=t.dailyCount===0?3:1, prev=t.xp;
  t.dailyCount++;t.cases=Math.min(MAX_CASES,t.cases+1);t.xp=Math.min(MAX_XP,t.xp+gain);
  return t.xp-prev;
 }
 function blocked(s,a,t){
  const lesson=settings[t.lessons];
  if(!lesson)return "Все упражнения пройдены. Совершенствуй навык на реальных задачах.";
  if(t.xp<lesson.xp||t.cases<lesson.cases)return `Пока рано: нужно ${lesson.xp} опыта и ${lesson.cases} практических действий.`;
  if(a.studyDay===dayOf(s))return "Сегодня ты уже занимался. Следующий урок завтра.";
  if(!Number.isFinite(s.energy)||s.energy<1)return "Не хватает энергии: нужна 1 единица.";
  return "";
 }
 function study(s,id){
  if(!ids.has(id))return {ok:false,reason:"Нет такого направления.",minutes:0};
  const a=init(s),t=a.tracks[id],reason=blocked(s,a,t);
  if(reason)return {ok:false,reason,minutes:0};
  const exercise=tracks.find(v=>v.id===id).lessons[t.lessons];
  t.xp=Math.min(MAX_XP,t.xp+settings[t.lessons].gain);t.lessons++;a.studyDay=dayOf(s);s.energy-=1;
  return {ok:true,reason:"",minutes:MINUTES,exercise};
 }
 function summary(s){
  const a=init(s);
  return {studiedToday:a.studyDay===dayOf(s),tracks:tracks.map(def=>{
   const t=a.tracks[def.id],level=rank(t),next=levels[level+1],reason=blocked(s,a,t);
   return {id:def.id,name:def.name,level,title:levels[level].title,xp:t.xp,nextXp:next?next.xp:null,cases:t.cases,nextCases:next?next.cases:null,
    exercise:def.lessons[t.lessons]||"Курс пройден",completed:t.lessons,canStudy:!reason,reason,benefit:def.benefit,perkActive:level>=2};
  })};
 }
 function perks(s){
  const t=init(s).tracks,has=id=>rank(t[id])>=2?1:0;
  return {codeProgress:has("code"),qaFixes:has("qa"),launchQuality:has("product"),invoiceDaysOff:has("clients")};
 }
 return {init,practice,study,summary,perks,studyMinutes:MINUTES};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeSkills;
