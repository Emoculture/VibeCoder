"use strict";

const VibeBudget=(()=>{
 const ENVELOPES=[["rent","Аренда",5400],["emergency","Подушка",10000]];
 const fmt=n=>n.toLocaleString("ru-RU")+" ₽";
 function init(s){
   if(!s.budget||typeof s.budget!=="object"||Array.isArray(s.budget))s.budget={};
   for(const [id] of ENVELOPES)if(!Number.isSafeInteger(s.budget[id])||s.budget[id]<0)s.budget[id]=0;
   return s.budget;
 }
 const safe=n=>Number.isSafeInteger(n)&&n>=0?n:0;
 function move(s,id,requested){
   const b=init(s), spec=ENVELOPES.find(x=>x[0]===id);
   if(!spec||!Number.isSafeInteger(requested)||!requested)return {ok:false,message:"Некорректная сумма."};
   const amount=requested>0?Math.min(requested,Math.max(0,s.money)):Math.max(requested,-b[id]);
   if(!amount)return {ok:false,message:requested>0?"Сейчас нечего отложить.":"Этот конверт пуст."};
   b[id]+=amount;s.money-=amount;
   return {ok:true,amount,message:(amount>0?"Отложено ":"Вернулось в кошелёк ")+fmt(Math.abs(amount))+" · "+spec[1]+"."};
 }
 function forecast(s,economy,report){
   const b=init(s),horizon=7, from=s.day,to=from+horizon,items=[];
   const add=(day,amount,label,rent=false)=>{if(Number.isSafeInteger(day)&&day<=to&&amount)items.push({day:Math.max(day,from),amount,label,rent});};
   if(s.arrears)add(from,-safe(s.arrears),"Долг за квартиру",true);
   add(s.rentDue,-safe(economy.rent),"Аренда",true);
   const l=s.life||{};
   for(const [date,period,sum,label] of [[l.foodDue,economy.foodPeriod,economy.food,"Продукты"],[l.internetDue,economy.internetPeriod,economy.internet,"Интернет"]]){
     if(!Number.isSafeInteger(date)||!Number.isSafeInteger(period)||period<1)continue;
     for(let i=Math.max(from,date);i<=to;i+=period)add(i,-safe(sum),label);
   }
   if(safe(l.foodDebt)+safe(l.internetDebt))add(from,-(safe(l.foodDebt)+safe(l.internetDebt)),"Долг за продукты и интернет");
   for(const p of s.career?.invoices||[])add(p.due,safe(p.amount),"Клиент: "+p.name);
   for(const p of s.worklife?.payroll||[])add(p.day,safe(p.amount),"Зарплата по графику");
   items.sort((a,b)=>a.day-b.day||b.amount-a.amount);
   const hardNet=items.reduce((a,x)=>a+x.amount,0), expected=safe(Math.floor(report?.net||0))*horizon;
   let cash=s.money,rentReserve=b.rent,trough=cash,riskyDay=null;
   for(const i of items){
     const use=i.rent?Math.min(rentReserve,-i.amount):0;rentReserve-=use;
     cash+=i.amount+use;
     if(cash<trough){trough=cash;riskyDay=i.day;}
   }
   return {from,to,items,hardNet,expected,expectedBalance:cash+expected,shortfall:Math.max(0,-trough),riskyDay,
     envelopes:ENVELOPES.map(([id,label,target])=>({id,label,target:id==="rent"?safe(economy.rent)||target:target,balance:b[id]}))};
 }
 return {init,move,forecast};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeBudget;
