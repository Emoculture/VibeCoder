"use strict";

// Fictional feature requests for products already on the market. Each brief can ship once.
const VibeReleaseCycle=(()=>{
 const briefs=[
   {id:"export",title:"Экспорт в файл",quote:"Хочу забрать свои данные, если перейду в другой сервис.",cost:420,minutes:120,energy:2,age:6,risk:1},
   {id:"sync",title:"Синхронизация черновиков",quote:"Начинаю с телефона, а вечером продолжаю с компьютера. Сейчас приходится всё вводить заново.",cost:860,minutes:160,energy:2,age:10,risk:2},
   {id:"offline",title:"Работа без интернета",quote:"В дороге связь пропадает. Можно хотя бы продолжить работу, пока сеть не вернулась?",cost:690,minutes:150,energy:2,age:14,risk:2}
 ];
 const get=id=>briefs.find(x=>x.id===id);
 const integer=(n,f=0)=>Number.isSafeInteger(n)&&n>=0?n:f;
 const date=s=>integer(s.day,1)||1;
 const validNum=(n,lo,hi)=>Number.isSafeInteger(n)&&lo<=n&&n<=hi;
 const minor=r=>2+history(r).length;
 const fmt=n=>n.toLocaleString("ru-RU")+" ₽";
 const result=(ok,message,minutes=0,label="")=>({ok,message,minutes,label});
 const product=(s,i)=>Number.isSafeInteger(i)&&i>=0?s.releases?.[i]:null;
 function history(r){
   const h=r?.releaseCycle?.history,seen=new Set();
   return Array.isArray(h)?h.filter(x=>{
     if(!get(x?.id)||!validNum(x.day,1,10000000)||!["verified","direct"].includes(x.route)||seen.has(x.id))return false;
     seen.add(x.id);return true;
   }).slice(0,briefs.length):[];
 }
 function state(r,s){
   const existing=r.releaseCycle;
   if(!existing||typeof existing!=="object"||Array.isArray(existing))r.releaseCycle={history:[],active:null};
   const c=r.releaseCycle;
   c.history=history(r);
   const a=c.active;
   if(!a||!get(a.id)||c.history.some(h=>h.id===a.id)||!["prototype","pilot","fixed"].includes(a.stage)||
      !validNum(a.start,1,date(s))||!validNum(a.due,0,date(s)+2)||
      (a.stage==="pilot"&&a.due<=a.start))c.active=null;
   return c;
 }
 const stalled=(s,r)=>s.incidentLab?.active?.name===r.name||
    (Array.isArray(s.life?.events)&&s.life.events.some(e=>e?.kind==="viral"&&e.name===r.name));
 const ready=(s,b,d)=>date(s)-integer(b?.start||date(s))>=d.age;
 function can(s,r,opts,left){
   if(stalled(s,r)&&opts.publishes)return "Сначала восстанови доступ к продукту.";
   if(s.money<opts.cost||!Number.isFinite(s.money))return "Нужно "+fmt(opts.cost)+" в кошельке.";
   if(s.energy<opts.energy||!Number.isFinite(s.energy))return "Не хватает энергии.";
   if(left!==Infinity&&(!Number.isFinite(left)||left<opts.minutes))return "На сегодня не хватает времени.";
   return "";
 }
 const budget={pilot:{cost:110,energy:1,minutes:40},repair:{cost:0,energy:1,minutes:65},
   publish:{cost:0,energy:1,minutes:30,publishes:true},direct:{cost:0,energy:1,minutes:30,publishes:true}};
 function controls(s,r,c,left){
   const a=c.active;
   if(!a)return [];
   const d=get(a.id);
   const defs=a.stage==="prototype"?[["pilot","Собрать пилот","Тестовая группа проверит сборку на второй день."],
     ["direct","Выпустить без пилота","Быстрее, но баги попадут в поддержку: +"+(d.risk*3)+" обращений и −"+(d.risk*2)+" доверия."]]:
     a.stage==="pilot"&&date(s)>=a.due?[["repair","Разобрать отчёт","Исправишь замечания тестовой группы, прежде чем выпуск попадёт ко всем."]]:
     a.stage==="fixed"?[["publish","Развернуть исправленную версию","Обновление улучшит качество и доверие."]]:[];
   return defs.map(([id,label,detail])=>{const b=budget[id],reason=can(s,r,b,left);return {id,label,detail,...b,reason,enabled:!reason};});
 }
 function summary(s,i,left=Infinity){
   const r=product(s,i);if(!r?.biz)return null;
   const c=state(r,s),a=c.active;
   return {name:r.name,unlocked:ready(s,r.biz,briefs[0]),unlockDay:integer(r.biz.start,date(s))+briefs[0].age,
     version:"1."+Math.max(r.patched?1:0,c.history.length?minor(r)-1:0),next:"1."+minor(r),
     briefs:briefs.map(d=>{
       const shipped=c.history.find(x=>x.id===d.id);
       const reason=shipped?"Уже опубликовано.":!ready(s,r.biz,d)?"Запрос появится в день "+(r.biz.start+d.age)+".":!r.patched?"Выпусти исправления 1.1 перед разработкой новых функций.":a?"Сначала закончи текущую работу.":can(s,r,d,left);
       return {...d,shipped,reason,enabled:!reason};
     }),
     active:a?{...a,title:get(a.id).title,feedback:get(a.id).risk===1?"Пустой экспорт не объясняет, почему файл не создан.":"При плохой связи повтор действия может потерять последние изменения."}:null,
     controls:controls(s,r,c,left),history:c.history.map(x=>({...x,title:get(x.id).title}))};
 }
 function act(s,i,action,briefId,left=Infinity){
   const r=product(s,i);if(!r?.biz)return result(false,"Продукт не найден.");
   const c=state(r,s),b=r.biz,day=date(s),a=c.active,d=get(briefId);
   if(action==="start"){
     const v=d&&summary(s,i,left).briefs.find(x=>x.id===d.id);
     if(!v?.enabled)return result(false,v?.reason||"Такого запроса нет.");
     s.money-=d.cost;s.energy-=d.energy;
     c.active={id:d.id,stage:"prototype",start:day,due:0};
     return result(true,"Прототип готов. Проверь его на тестовой группе или выпусти сразу.",d.minutes,"Разработка обновления");
   }
   if(!a||a.id!==briefId)return result(false,"Это обновление уже закрыто или не начато.");
   const option=controls(s,r,c,left).find(o=>o.id===action);
   if(!option?.enabled)return result(false,option?.reason||"Действие пока недоступно.");
   const feature=get(a.id);
   s.money-=option.cost;s.energy-=option.energy;
   if(action==="pilot"){
     a.stage="pilot";a.due=day+2;
     return result(true,"Пилот вышел для тестовой группы. Отчёт придёт в день "+a.due+".",option.minutes,"Подготовка пилота");
   }
   if(action==="repair"){
     a.stage="fixed";
     return result(true,"Замечания пилота исправлены, можно выпускать.",option.minutes,"Исправления по отчёту пилота");
   }
   const v="1."+minor(r);
   const cap=(val,delta,min,max)=>Math.max(min,Math.min(max,integer(val,min)+delta));
   if(action==="publish"){
     b.quality=cap(b.quality,2+feature.risk,0,96);
     b.trust=cap(b.trust,2+feature.risk,15,96);
     b.tickets=cap(b.tickets,-feature.risk,0,40);
   }else{
     b.quality=cap(b.quality,1,0,96);
     b.trust=cap(b.trust,-feature.risk*2,15,96);
     b.tickets=cap(b.tickets,feature.risk*3,0,40);
   }
   c.history.unshift({id:a.id,day,route:action==="publish"?"verified":"direct"});
   c.active=null;
   return result(true,"Версия "+v+" вышла: «"+feature.title+"»."+(action==="direct"?" Часть пользователей уже обратилась в поддержку.":" Отзывы тестовой группы учтены."),option.minutes,"Выпуск обновления "+v);
 }
 function upcoming(s){
   return (s.releases||[]).flatMap((r,index)=>{
     if(!r?.biz||!r.releaseCycle)return [];
     const a=state(r,s).active;
     if(a?.stage==="fixed")return [{day:date(s),kind:"pilot-report",label:"Готово к выпуску · "+r.name,detail:get(a.id).title,route:"pilot:"+index}];
     return a?.stage==="pilot"?[{day:Math.max(date(s),a.due),kind:"pilot-report",label:"Отчёт пилота · "+r.name,detail:get(a.id).title,route:"pilot:"+index}]:[];
   });
 }
 function today(s){return (s.releases||[]).filter(r=>r?.releaseCycle?.active?.stage==="pilot"&&r.releaseCycle.active.due===date(s)).map(r=>"Пришёл отчёт пилота: «"+r.name+"».").join(" ");}
 return {summary,act,upcoming,today};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeReleaseCycle;
