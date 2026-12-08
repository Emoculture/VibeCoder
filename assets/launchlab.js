"use strict";

// A closed test is part of the project, so its clock follows a parked project too.
const VibeLaunchLab=(()=>{
 const COST=280, SETUP=1, REPAIR=2, DAYS=2;
 const testers=["Аня","Денис","Лера","Женя","Саша","Юля","Кирилл","Ира"];
 const scripts=[
   [/трекер/i,"Быстрое добавление задачи","Нажимаю Enter после первой задачи, а подтверждения нет. Она вообще сохранилась?","Фильтр «Сегодня» уже полезный: мой список длинный, а тут видны только дела на день."],
   [/видео/i,"Возврат к черновику","Открываю ролик после паузы и не вижу, где продолжить обрезку. Черновик цел, но кажется, что работа потеряна.","Обрезка понятная. На предпросмотре сразу вижу, какой кусок останется."],
   [/планировщик/i,"Выбор свободного времени","Ищу свободный час и вечно нажимаю не туда. Занятые слоты отличаются только цветом.","Удобно, что можно увидеть весь день с телефона, не прыгая между экранами."],
   [/шаблон/i,"Восстановление исходного шаблона","Меняю шапку для пробы и не вижу, как вернуть исходный вид. Приходится создать новую страницу.","На живом примере сразу понятно, какие картинки и тексты лучше поменять в первую очередь."],
   [/плагин/i,"Понятная ошибка экспорта","На пробном файле экспорт остановился. Окно закрылось без объяснения: виноват файл или настройки?","С предварительным просмотром легче выбрать, оставлять эффект или нет."],
   [/стрим/i,"Сохранение пресета","Переключаю сцену и не понимаю, сохранился ли настроенный пресет. Нужна явная отметка рядом с названием.","При переключении сцен состояние видно без лишних окон. Это удобно во время эфира."]
 ];
 const fallback=[null,"Первый запуск","На первом экране не вижу, с чего начать. Кнопка есть, но по её названию это не очевидно.","Когда появился первый пример, стало понятно, что делать дальше. Его стоит оставить."];
 const day=s=>Number.isSafeInteger(s.day)&&s.day>0?s.day:1;
 const ready=p=>p?.kind==="app"&&Number.isFinite(p.goal)&&p.goal>0&&Number.isFinite(p.progress)&&p.progress>=p.goal&&!p.revision;
 const data=p=>p?.kind==="app"&&p.beta?.version===1&&Number.isSafeInteger(p.beta.started)&&p.beta.started>0?p.beta:null;
 const name=p=>typeof p.name==="string"&&p.name?p.name:"приложение";
 function hash(t){
   let n=2166136261;
   for(let i=0;i<t.length;i++)n=Math.imul(n^t.charCodeAt(i),16777619);
   return n>>>0;
 }
 function details(p){
   const n=name(p),[,hotspot,problem,observation]=scripts.find(([rx])=>rx.test(n))||fallback;
   const h=hash(n),by=testers[h%testers.length],other=testers[(h+3)%testers.length];
   return {participants:6+h%4,hotspot,reports:[{by,text:problem,actionable:true},{by:other,text:observation,actionable:false}]};
 }
 function summary(s,p=s.project){
   if(p?.kind!=="app")return null;
   const b=data(p),d=day(s),due=b?b.started+DAYS:null,info=details(p);
   const status=!b?"unopened":b.used?"released":b.fixed?"resolved":d<due?"testing":"feedback";
   const showing=status==="feedback"||status==="resolved"||status==="released";
   return {status,ready:ready(p),setupCost:COST,setupEnergy:SETUP,repairEnergy:REPAIR,
     started:b?.started??null,due,participants:info.participants,hotspot:showing?info.hotspot:"",
     reports:showing?info.reports:[],canStart:!b&&ready(p)&&Number.isFinite(s.money)&&s.money>=COST&&s.energy>=SETUP,
     canResolve:status==="feedback"&&ready(p)&&s.energy>=REPAIR};
 }
 function act(s,what){
   const p=s.project,v=summary(s),no=message=>({ok:false,message});
   if(!v||!v.ready)return no("Сначала закончи разработку своего приложения.");
   if(!Number.isFinite(s.energy))return no("Энергия недоступна.");
   if(what==="start"){
     if(v.status!=="unopened")return no("Этот закрытый тест уже запущен.");
     if(!v.canStart)return no("Для теста нужно 280 ₽ и 1 энергия.");
     p.beta={version:1,started:day(s),notified:false,fixed:false,used:false};
     s.money-=COST;s.energy-=SETUP;
     return {ok:true,message:"Тестовая сборка отправлена. Отзывы будут в день "+(day(s)+DAYS)+"."};
   }
   if(what!=="resolve")return no("Нет такого действия.");
   if(v.status!=="feedback")return no(v.status==="testing"?"Отзывы ещё собирают.":"У тебя нет открытой правки из беты.");
   if(!v.canResolve)return no("Нужно 2 энергии на правку.");
   p.beta.fixed=true;p.beta.notified=true;s.energy-=REPAIR;
   if(Number.isFinite(p.bugs)&&p.bugs>0)p.bugs=Math.max(0,p.bugs-1);
   return {ok:true,message:"Исправлено: «"+v.hotspot+"». На старте будет чуть больше первых пользователей."};
 }
 const projects=s=>[...new Set([s.project,s.parked].filter(Boolean))];
 function next(s){
   const messages=[];
   for(const p of projects(s)){
     const b=data(p);
     if(b&&!b.notified&&!b.fixed&&!b.used&&day(s)>=b.started+DAYS){
       b.notified=true;
       messages.push("«"+name(p)+"»: пришли отзывы закрытого теста."+ (p===s.parked?" Они ждут в отложенном проекте.":""));
     }
   }
   return messages.join(" ");
 }
 function upcoming(s){
   const results=[];
   for(const p of projects(s)){
     const b=data(p);
     if(b&&!b.fixed&&!b.used&&day(s)<b.started+DAYS)results.push({id:"beta-feedback:"+name(p),
       day:b.started+DAYS,label:"Отзывы закрытого теста · "+name(p),amount:0,kind:"beta-feedback"});
   }
   return results.sort((a,b)=>a.day-b.day);
 }
 function consume(s,p=s.project){
   const b=data(p);
   if(!ready(p)||!b?.fixed||b.used||day(s)<b.started+DAYS)return null;
   b.used=true;
   return {usersPct:.16,quality:4,trust:5};
 }
 return {summary,act,next,upcoming,consume};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeLaunchLab;
