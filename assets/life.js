"use strict";

// Fictional studio simulation; does not make requests or spend real money.
const VibeLife=(()=>{
 const MAX_FATIGUE=10, LEDGER_MAX=60, FOOD_PERIOD=6, FOOD_COST=990, INTERNET_PERIOD=31, INTERNET_COST=790;
 const CASH_RESERVE=300, BILL_PAYMENT_LIMIT=1000, SCALE_COST=1100;
 const num=x=>Number.isSafeInteger(x)&&x>=0;
 const obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
 const fmt=n=>n.toLocaleString("ru-RU")+" ₽";
 const clamp=(n,max)=>Math.max(0,Math.min(n,max));
 function init(s){
   if(!obj(s.life))s.life={};
   const l=s.life;
   for(const k of ["fatigue","workload","restDay","foodDebt","internetDebt","serial","incidents","launches"])if(!num(l[k]))l[k]=0;
   l.fatigue=clamp(l.fatigue,MAX_FATIGUE);
   if(!num(l.foodDue)||l.foodDue<1)l.foodDue=s.day+FOOD_PERIOD;
   if(!num(l.internetDue)||l.internetDue<1)l.internetDue=s.day+INTERNET_PERIOD;
   if(!Array.isArray(l.ledger))l.ledger=[];
   if(!Array.isArray(l.events))l.events=[];
   if(!Array.isArray(l.scheduled))l.scheduled=[];
   return l;
 }
 function record(s,delta,label,category="other"){
   const l=init(s);
   if(!Number.isSafeInteger(delta)||!delta)return null;
   const entry={id:++l.serial,day:s.day,delta,label:String(label).slice(0,100),category:String(category).slice(0,30),balance:s.money};
   l.ledger.unshift(entry);
   if(l.ledger.length>LEDGER_MAX)l.ledger.length=LEDGER_MAX;
   return entry;
 }
 function change(s,delta,label,category){
   s.money+=delta;
   return record(s,delta,label,category);
 }
 function penalty(s){
   const f=init(s).fatigue;
   return f>=9?2:f>=6?1:0;
 }
 function strain(n){
   if(n<3)return 0;
   if(n<5)return 1;
   if(n<7)return 2;
   return 3+Math.floor((n-7)/2);
 }
 function effort(s,kind){
   const l=init(s);
   const p={code:1,manual:2,qa:1,shift:3,repair:3}[kind];
   if(!p)return l.fatigue;
   const before=strain(l.workload);
   l.workload+=p;
   l.fatigue=clamp(l.fatigue+strain(l.workload)-before,MAX_FATIGUE);
   return l.fatigue;
 }
 function rest(s){
   const l=init(s), cap=6+(s.tier||0);
   if(l.restDay===s.day)return {ok:false,message:"Сегодня ты уже сделал перерыв."};
   if(!l.fatigue&&s.energy>=cap)return {ok:false,message:"Энергия полная: перерыв пока не нужен."};
   l.restDay=s.day;
   const recovered=Math.min(2,Math.max(0,cap-s.energy)), cooled=Math.min(3,l.fatigue);
   s.energy+=recovered;l.fatigue-=cooled;
   // A reduced workload counter would erase prior effort, so keep it until the next day.
   return {ok:true,message:"Перерыв: +"+recovered+" энергии, −"+cooled+" усталости."};
 }
 function current(s){return init(s).events[0]||null;}
 function event(s){
   const e=current(s);
   if(!e)return null;
   if(e.kind==="viral"){
     return {id:e.id,kind:e.kind,title:"Релиз завирусился, сервер лёг",deadline:e.deadline,
       body:"Про «"+e.name+"» рассказали в большом канале. Новые пользователи не могут зарегистрироваться, выручка временно упала до "+fmt(e.reduced)+" в день.",
       options:[
         {id:"scale",label:"Оплатить мощности",detail:fmt(SCALE_COST)+" сразу. Сервис вернётся, дневной доход будет на 25% выше прежнего.",disabled:s.money<SCALE_COST},
         {id:"fix",label:"Починить самому",detail:"3 энергии и +3 усталости. Сервис вернётся, дневной доход вырастет на 10%.",disabled:s.energy<3},
         {id:"pause",label:"Прикрыть регистрацию",detail:"Бесплатно. Дневной доход на 15% ниже прежнего и −1 репутация.",disabled:false}
       ]};
   }
   return {id:e.id,kind:e.kind,title:"Клиент нашёл баги",deadline:e.deadline,
     body:"После сдачи «"+e.name+"» клиент наткнулся на ошибки. Реши, как отработать жалобу.",
     options:[
       {id:"patch",label:"Исправить по гарантии",detail:"2 энергии. Клиент оценит поддержку: +1 репутация.",disabled:s.energy<2},
       {id:"refund",label:"Вернуть часть оплаты",detail:"−"+fmt(e.refund)+". Репутация не пострадает.",disabled:s.money<e.refund},
       {id:"ignore",label:"Оставить как есть",detail:"Без расходов, но −2 репутации.",disabled:false}
     ]};
 }
 function apply(s,e,id){
   const l=init(s);
   if(e.kind==="viral"){
     const app=s.releases.find(v=>v.name===e.name);
     if(!app)return {ok:false,message:"Релиз больше не найден."};
     if(id==="scale"){
       if(s.money<SCALE_COST)return {ok:false,message:"На мощности не хватает "+fmt(SCALE_COST-s.money)+"."};
       change(s,-SCALE_COST,"Мощности для «"+e.name+"»","hosting");
       app.rate=Math.round(e.rate*1.25);
       return {ok:true,message:"Мощности оплачены. «"+e.name+"» приносит "+fmt(app.rate)+" в день."};
     }
     if(id==="fix"){
       if(s.energy<3)return {ok:false,message:"Нужно 3 энергии: отдохни или попробуй завтра."};
       s.energy-=3;l.fatigue=clamp(l.fatigue+3,MAX_FATIGUE);l.workload+=3;
       app.rate=Math.round(e.rate*1.10);
       return {ok:true,message:"Оптимизация сработала: +3 усталости, новый доход "+fmt(app.rate)+" в день."};
     }
     if(id==="pause"){
       app.rate=Math.round(e.rate*.85);s.rep=Math.max(0,s.rep-1);
       return {ok:true,message:"Регистрация временно закрыта: −1 репутация, доход "+fmt(app.rate)+" в день."};
     }
   }else if(e.kind==="incident"){
     if(id==="patch"){
       if(s.energy<2)return {ok:false,message:"Для исправлений нужно 2 энергии."};
       s.energy-=2;effort(s,"repair");s.rep++;
       return {ok:true,message:"Клиент получил исправление. Репутация +1."};
     }
     if(id==="refund"){
       if(s.money<e.refund)return {ok:false,message:"На возврат не хватает "+fmt(e.refund-s.money)+"."};
       change(s,-e.refund,"Возврат по заказу «"+e.name+"»","refund");
       return {ok:true,message:"Клиенту возвращено "+fmt(e.refund)+". Репутация сохранена."};
     }
     if(id==="ignore"){
       s.rep=Math.max(0,s.rep-2);
       return {ok:true,message:"Клиент остался недоволен. Репутация −2."};
     }
   }
   return {ok:false,message:"Такого варианта нет."};
 }
 function choose(s,id){
   const l=init(s), e=current(s);
   if(!e)return {ok:false,message:"Нет события, требующего решения."};
   const r=apply(s,e,id);
   if(r.ok)l.events.shift();
   return r;
 }
 function onShip(s,p){
   const l=init(s);
   if(p.kind==="job"&&p.bugs>=2){
     l.incidents++;
     const refund=Math.max(150,Math.round(p.pay*.15));
     l.events.push({id:"incident-"+l.incidents,kind:"incident",name:p.name,refund,deadline:s.day+3});
     return "Клиент уже написал по поводу багов: открой событие в студии.";
   }
   if(p.kind==="app"&&!l.scheduled.some(e=>e.name===p.name)&&!l.events.some(e=>e.kind==="viral"&&e.name===p.name)){
     // Follow-up is tied to this shipped app and never requires a live service.
     l.scheduled.push({name:p.name,day:s.day+2});
   }
   return "";
 }
 function next(s){
   const l=init(s), messages=[];
   if(l.workload<3)l.fatigue=Math.max(0,l.fatigue-2);
   else l.fatigue=Math.max(0,l.fatigue-1);
   l.workload=0;
   if(l.fatigue>=9&&s.energy>1){s.energy--;messages.push("Недосып: сегодня на 1 энергию меньше.");}
   if(s.day>=l.foodDue){
     const n=1+Math.floor((s.day-l.foodDue)/FOOD_PERIOD);
     l.foodDue+=n*FOOD_PERIOD;l.foodDebt+=n*FOOD_COST;
     messages.push("Продукты: начислено "+fmt(n*FOOD_COST)+".");
   }
   if(s.day>=l.internetDue){
     const n=1+Math.floor((s.day-l.internetDue)/INTERNET_PERIOD);
     l.internetDue+=n*INTERNET_PERIOD;l.internetDebt+=n*INTERNET_COST;
     messages.push("Интернет: начислено "+fmt(n*INTERNET_COST)+".");
   }
   let budget=Math.min(BILL_PAYMENT_LIMIT,Math.max(0,s.money-CASH_RESERVE));
   for(const [field,label,category] of [["internetDebt","Интернет","internet"],["foodDebt","Продукты","food"]]){
     const paid=Math.min(l[field],budget);
     if(paid){l[field]-=paid;budget-=paid;change(s,-paid,label,category);messages.push(label+": оплачено "+fmt(paid)+".");}
   }
   l.events=l.events.filter(e=>{
     if(s.day<=e.deadline)return true;
     const r=apply(s,e,e.kind==="viral"?"pause":"ignore");
     if(r.ok)messages.push("Срок решения вышел. "+r.message);
     return false;
   });
   l.scheduled=l.scheduled.filter(trigger=>{
     if(s.day<trigger.day)return true;
     const r=s.releases.find(v=>v.name===trigger.name);
     if(r&&r.rate>0){
       const rate=r.rate,reduced=Math.max(1,Math.round(rate*.5));
       r.rate=reduced;l.launches++;
       l.events.push({id:"viral-"+l.launches,kind:"viral",name:r.name,rate,reduced,deadline:s.day+3});
       messages.push("«"+r.name+"» завирусился, и сервер не выдержал нагрузки. Реши, что делать, в студии.");
     }
     return false;
   });
   return messages.join(" ");
 }
 function summary(s){
   const l=init(s);
   return {fatigue:l.fatigue,maxFatigue:MAX_FATIGUE,penalty:penalty(s),rested:l.restDay===s.day,
     foodDue:l.foodDue,internetDue:l.internetDue,foodDebt:l.foodDebt,internetDebt:l.internetDebt,
     debt:l.foodDebt+l.internetDebt,ledger:l.ledger,incidents:l.incidents,launches:l.launches};
 }
 return {init,record,effort,penalty,rest,next,onShip,choose,event,summary,
   MAX_FATIGUE,FOOD_PERIOD,FOOD_COST,INTERNET_PERIOD,INTERNET_COST,CASH_RESERVE};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeLife;
