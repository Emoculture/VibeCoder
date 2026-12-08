"use strict";

// A support agreement is three separate checks, not passive income.
const VibeMaintenance=(()=>{
 const LIMIT=2, OFFERS=3, SLOTS=3, INTERVAL=5, WINDOW=3, ENERGY=2;
 const statuses=["offered","active","declined","expired","cancelled","missed","completed"];
 const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
 const positive=n=>Number.isSafeInteger(n)&&n>0;
 const nonnegative=n=>Number.isSafeInteger(n)&&n>=0;
 const valid=x=>object(x)&&positive(x.id)&&typeof x.name==="string"&&nonnegative(x.clientIndex)&&
   statuses.includes(x.status)&&positive(x.offered)&&positive(x.expires)&&positive(x.pay)&&
   nonnegative(x.completed)&&x.completed<=SLOTS&&nonnegative(x.start)&&
   (x.status!=="active"||(x.start>0&&x.completed<SLOTS));
 const today=s=>positive(s.day)?s.day:1;
 const number=n=>n.toLocaleString("ru-RU");
 function init(s){
   if(!object(s.maintenance))s.maintenance={};
   const m=s.maintenance;
   if(!Array.isArray(m.contracts))m.contracts=[];
   if(m.contracts.some(x=>!valid(x)))m.contracts=m.contracts.filter(valid);
   if(!object(m.processed))m.processed={};
   return m;
 }
 const opens=(x,i=x.completed)=>x.start+i*INTERVAL;
 const deadline=(x,i=x.completed)=>opens(x,i)+WINDOW-1;
 const liveOffers=(m,d)=>m.contracts.filter(x=>x.status==="offered"&&x.expires>=d);
 const liveActive=(m,d)=>m.contracts.filter(x=>x.status==="active"&&deadline(x)>=d);
 const checkLabels=[
   ["Проверить заявки с формы","Протестировать письма и уведомления","Проверить доступность страниц"],
   ["Проверить интеграции и ответы сервера","Прогнать сценарии после обновлений","Проверить журналы ошибок"],
   ["Проверить свежесть резервной копии","Проверить выгрузку и контрольную сумму","Подготовить отчёт о работе сервиса"]
 ];
 const task=(x,i=x.completed)=>checkLabels[i]?.[x.clientIndex%3]||"";
 function onShip(s,p){
   const d=today(s);
   if(!p||p.kind!=="job"||p.bugs!==0||p.revision||!positive(p.orderId)||!nonnegative(p.clientIndex)||
     typeof p.name!=="string"||!p.name||!positive(p.goal)||!Number.isFinite(p.progress)||p.progress<p.goal||
     !positive(p.pay)||!positive(p.deadline)||p.deadline<d)return "";
   const m=init(s),id=p.orderId;
   if(Object.prototype.hasOwnProperty.call(m.processed,id))return "";
   // The original order cannot legally ship again after its deadline. Keep replay guards through that day,
   // even when a client cannot extend an offer due to another active offer.
   m.processed[id]=p.deadline;
   if(liveOffers(m,d).length>=OFFERS||m.contracts.some(x=>x.clientIndex===p.clientIndex&&
      ((x.status==="offered"&&x.expires>=d)||(x.status==="active"&&deadline(x)>=d))))return "";
   const pay=Math.min(1900,Math.max(430,Math.round(p.pay*.22/10)*10));
   m.contracts.unshift({id,name:p.name,clientIndex:p.clientIndex,status:"offered",offered:d,expires:d+3,pay,completed:0,start:0});
   return "Клиент доволен сдачей и предлагает три платные проверки после запуска.";
 }
 function finish(s,x,status,penalty=false){
   x.status=status;x.closed=today(s);
   if(penalty)s.rep=Math.max(0,(s.rep||0)-1);
 }
 function next(s){
   const m=init(s),d=today(s),notices=[];
   for(const id of Object.keys(m.processed))if(m.processed[id]<d)delete m.processed[id];
   for(const x of m.contracts){
     if(x.status==="offered"&&d>x.expires){finish(s,x,"expired");notices.push("Клиент закрыл предложение по «"+x.name+"».");}
     else if(x.status==="active"&&d>deadline(x)){
       finish(s,x,"missed",true);
       notices.push("Вышел срок проверки «"+x.name+"». Договор закрыт без оплаты за оставшиеся проверки.");
     }
   }
   const open=m.contracts.filter(x=>x.status==="active"||x.status==="offered"),
     closed=m.contracts.filter(x=>x.status!=="active"&&x.status!=="offered").sort((a,b)=>(b.closed||0)-(a.closed||0)||b.id-a.id);
   m.contracts=open.concat(closed.slice(0,8));
   return notices.join(" ");
 }
 function act(s,id,what){
   const m=init(s),d=today(s),x=m.contracts.find(c=>c.id===id);
   const no=message=>({ok:false,message});
   if(!x)return no("Договор не найден.");
   if(what==="accept"||what==="decline"){
     if(x.status!=="offered"||d>x.expires)return no("Предложение уже закрыто.");
     if(what==="decline"){
       finish(s,x,"declined");
       return {ok:true,message:"От предложения отказались без штрафа."};
     }
     if(liveActive(m,d).length>=LIMIT)return no("Сначала закрой один из двух договоров.");
     x.status="active";x.start=d+1;
     return {ok:true,message:"Договор принят. Первая проверка до дня "+deadline(x)+". Оплата только за выполненную работу."};
   }
   if(x.status!=="active"||d>deadline(x))return no("Договор уже закрыт или срок проверки истёк.");
   if(what==="cancel"){
     const shortNotice=d>=opens(x);
     finish(s,x,"cancelled",shortNotice);
     return {ok:true,message:"Договор закрыт. Выполненное оплачено, следующих проверок нет."+(shortNotice?" За отказ в открытое окно −1 репутация.":"")};
   }
   if(what!=="work")return no("Нет такого действия.");
   if(d<opens(x))return no("Эта проверка открывается в день "+opens(x)+".");
   if(!Number.isFinite(s.energy)||s.energy<ENERGY)return no("Нужно 2 энергии.");
   if(!Number.isFinite(s.money))return no("Баланс недоступен.");
   const label=task(x);
   x.completed++;s.energy-=ENERGY;s.money+=x.pay;
   if(x.completed===SLOTS)finish(s,x,"completed");
   return {ok:true,amount:x.pay,message:label+": готово. Оплата "+number(x.pay)+" ₽."+(x.status==="completed"?" Договор выполнен.":" Следующее окно с дня "+opens(x)+".")};
 }
 function summary(s){
   const m=init(s),d=today(s),active=liveActive(m,d);
   const view=x=>({...x,slots:SLOTS,energy:ENERGY,nextDay:x.status==="active"?opens(x):null,
     deadline:x.status==="active"?deadline(x):null,task:x.status==="active"?task(x):"",
     canAccept:x.status==="offered"&&active.length<LIMIT,canWork:x.status==="active"&&d>=opens(x)&&s.energy>=ENERGY});
   return {offers:liveOffers(m,d).map(view),active:active.map(view),
     closed:m.contracts.filter(x=>x.status!=="active"&&x.status!=="offered").slice(0,8).map(view),limit:LIMIT};
 }
 function upcoming(s){
   const {offers,active}=summary(s);
   const list=offers.map(x=>({id:"support-offer:"+x.id,day:x.expires,label:"Ответить по поддержке · "+x.name,amount:0,kind:"support-offer"}));
   for(const x of active)for(let i=x.completed;i<SLOTS;i++){
     list.push({id:"support-check:"+x.id+":"+i,day:deadline(x,i),label:task(x,i)+" · "+x.name,
       amount:x.pay,kind:"support-check"});
   }
   return list.sort((a,b)=>a.day-b.day);
 }
 return {init,onShip,next,act,summary,upcoming};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeMaintenance;
