"use strict";

// Fictional workspaces are an optional, same-day tradeoff. Root owns clock/log updates.
const VibeWorkspace=(()=>{
 const START=480, END=27*60;
 const locations={
   home:{label:"Дома",detail:"Никакой дороги и расходов. Можно работать в любое время.",travel:0,cost:0,passes:0,effect:"Обычный темп."},
   library:{label:"Библиотека",detail:"Тихий зал с розетками, без звонков и разговоров.",travel:20,cost:0,passes:2,
     savings:{manual:20,"career:learn":25},effect:"До двух тихих сессий: ручной код −20 мин, учёба −25 мин."},
   cowork:{label:"Коворкинг",detail:"Разовый пропуск: тихая зона, быстрый интернет и удобный стол.",travel:35,cost:450,passes:3,
     savings:{code:25,manual:35,qa:20,"biz:support":15},effect:"До трёх рабочих сессий: ИИ −25 мин, ручной код −35 мин, тесты −20 мин, поддержка −15 мин."}
 };
 const ids=["home","library","cowork"], own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
 const n=(x,lo,hi,def)=>Number.isSafeInteger(x)?Math.max(lo,Math.min(hi,x)):def;
 const dayOf=s=>n(s.day,1,1e6,1);
 const clockOf=(s,clock)=>n(clock,360,END,n(s.calendar?.clock,360,END,START));
 const time=x=>String(Math.floor(x/60)).padStart(2,"0")+":"+String(x%60).padStart(2,"0");
 const price=x=>x.toLocaleString("ru-RU")+" ₽";
 function hours(s,id){
   const weekday=(dayOf(s)-1)%7;
   if(id==="library")return weekday===6?null:weekday===5?[660,1020]:[600,1140];
   if(id==="cowork")return weekday>=5?[540,1200]:[480,1320];
   return [360,END];
 }
 function init(s){
   if(!obj(s.workspace))s.workspace={};
   const w=s.workspace, day=dayOf(s);
   if(w.ownerDay!==day){
     w.ownerDay=day;w.id="home";w.arrival=0;w.used=0;w.savedMinutes=0;
   }
   if(!ids.includes(w.id))w.id="home";
   const capacity=locations[w.id].passes;
   w.arrival=w.id==="home"?0:n(w.arrival,360,END,END);
   w.used=n(w.used,0,capacity,0);
   w.savedMinutes=n(w.savedMinutes,0,w.used*35,0);
   w.totalSaved=n(w.totalSaved,w.savedMinutes,1e9,w.savedMinutes);
   w.onboarded=w.onboarded===true||s.tourDone===true;
   w.libraryUnlocked=w.libraryUnlocked===true||day>=4&&w.onboarded;
   if(!obj(w.visits))w.visits={};
   for(const id of ["library","cowork"])w.visits[id]=n(w.visits[id],0,1e6,0);
   return w;
 }
 function status(s,id,view={}){
   const spec=locations[id], w=init(s), h=hours(s,id), clock=clockOf(s,view?.clock);
   const stalled=view?.weather==="rain"||view?.weather==="snow", travel=spec.travel+(id!=="home"&&stalled?10:0);
   const unlock=id==="home"||id==="library"&&w.libraryUnlocked||id==="cowork"&&n(s.done,0,1e6,0)>0;
   let reason="";
   if(id==="home")reason=w.id==="home"?"Дом выбран по умолчанию.":active(s,w,clock)==="home"&&clock>=w.arrival?"Рабочий день вне дома закончился.":"Время на дорогу домой уже учтено.";
   else if(!unlock)reason=id==="library"?"Откроется с 4-го дня после обучения.":"Откроется после первого сданного заказа.";
   else if(w.id!=="home")reason=w.id===id?"Ты уже выбрал это место на сегодня.":"Рабочее место можно поменять один раз за день.";
   else if(!h)reason="В воскресенье библиотека закрыта.";
   else if(clock<h[0])reason="Сегодня открывается в "+time(h[0])+".";
   else if(clock+travel+60>Math.min(h[1],END))reason=clock>=h[1]?"На сегодня уже закрыто.":"До закрытия не хватит времени на дорогу и хотя бы час работы.";
   else if(spec.cost&&!(n(s.money,0,Number.MAX_SAFE_INTEGER,0)>=spec.cost))reason="В кошельке нужно ещё "+price(spec.cost-n(s.money,0,Number.MAX_SAFE_INTEGER,0))+".";
   const discounts=w.id===id?spec.passes-w.used:spec.passes;
   return {id,label:spec.label,detail:spec.detail,effect:spec.effect,unlocked:unlock,disabled:!!reason,reason,travel,cost:spec.cost,
     opens:h&&id!=="home"?time(h[0]):null,closes:h&&id!=="home"?time(h[1]):null,discounts,selected:w.id===id,passLimit:spec.passes};
 }
 function check(s,id,view={}){
   if(!ids.includes(id))return {ok:false,message:"Нет такого рабочего места.",id,travel:0,cost:0};
   const o=status(s,id,view);
   return {...o,ok:!o.disabled,message:o.reason};
 }
 function choose(s,id,view={}){
   const r=check(s,id,view);
   if(!r.ok)return r;
   const w=init(s);
   w.id=id;w.arrival=clockOf(s,view?.clock)+r.travel;w.used=0;w.savedMinutes=0;
   w.visits[id]=Math.min(1e6,w.visits[id]+1);
   if(r.cost)s.money-=r.cost;
   return {...r,selected:true,message:(id==="library"?"Работаешь в библиотеке.":"Куплен пропуск в коворкинг за "+price(r.cost)+".")+
     " Дорога: "+r.travel+" мин. Время на обратный путь уже учтено."};
 }
 function active(s,w,clock){
   const h=hours(s,w.id);
   return w.id!=="home"&&h&&clock>=Math.max(h[0],w.arrival)&&clock<h[1]?w.id:"home";
 }
 function discount(s,id,base,clock){
   const w=init(s), t=clockOf(s,clock), place=active(s,w,t);
   const spec=locations[place];
   if(!spec.savings||!own(spec.savings,id)||w.used>=spec.passes||!Number.isSafeInteger(base)||base<=15)return 0;
   const saved=Math.min(base-15,spec.savings[id]);
   return t+base-saved<=hours(s,place)[1]?saved:0;
 }
 function duration(s,id,base,clock){return base-discount(s,id,base,clock);}
 function record(s,id,base,clock){
   const saved=discount(s,id,base,clock);
   if(!saved)return 0;
   const w=init(s);w.used++;w.savedMinutes+=saved;w.totalSaved=Math.min(1e9,w.totalSaved+saved);
   return saved;
 }
 function next(s){return init(s);}
 function summary(s,view={}){
   const w=init(s), clock=clockOf(s,view?.clock), activeId=active(s,w,clock);
   return {id:w.id,label:locations[w.id].label,activeId,activeLabel:locations[activeId].label,locked:w.id!=="home",
     visits:{...w.visits},savedMinutes:w.savedMinutes,totalSaved:w.totalSaved,remaining:locations[w.id].passes-w.used,
     options:ids.map(id=>status(s,id,view))};
 }
 return {init,next,summary,check,choose,duration,record};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeWorkspace;
