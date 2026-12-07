"use strict";

// Offline in-game economy, not a payment or VPN integration.
const VibePay=(()=>{
 const CARD_COST=2400, VPN_COST=600, TERM=31, AGENT_DAYS=2, EXCHANGE_FEE=10, AGENT_FEE=30;
 const object=v=>v&&typeof v==="object"&&!Array.isArray(v);
 const number=v=>Number.isSafeInteger(v)&&v>=0;
 const rub=v=>v.toLocaleString("ru-RU")+" ₽";
 const convertCost=credits=>Math.ceil(credits*(100+EXCHANGE_FEE)/100);
 function init(s){
   if(!object(s.pay))s.pay={};
   const p=s.pay;
   if(!number(p.vpnUntil))p.vpnUntil=0;
   p.vpn=p.vpn===true&&p.vpnUntil>s.day;p.card=p.card===true;
   if(!number(p.credits))p.credits=0;
   if(!object(p.pending))p.pending={};
   if(!object(p.api))p.api={};
   if(!object(s.licenses))s.licenses={};
   return p;
 }
 function apiBalance(s,i){
   const a=init(s).api[i];return number(a)?a:0;
 }
 function consumeApi(s,i,n=1){
   if(!Number.isInteger(i)||i<1||i>3||!number(n)||!n||apiBalance(s,i)<n)return false;
   s.pay.api[i]-=n;
   return true;
 }
 function quote(s,plans,i){
   const p=init(s), plan=plans[i];
   if(!Number.isInteger(i)||i<1||i>3||!plan||!number(plan.cost)||!plan.cost)return null;
   const direct=plan.cost, agent=Math.ceil(direct*(100+AGENT_FEE)/100/100)*100;
   const apiCost=Math.ceil(direct*.17/50)*50, apiAmount=24;
   const licensed=s.licenses[i]>s.day;
   const pending=object(p.pending[i])?p.pending[i]:null;
   const vpn=p.vpn?"":"Сначала включи игровой VPN.";
   const card=p.card?"":"Нужна игровая зарубежная карта.";
   const unavailable=licensed?"Подписка уже действует.":pending?"Платёж уже в очереди.":"";
   const directReason=unavailable||vpn||card||(p.credits<direct?"Не хватает "+(direct-p.credits).toLocaleString("ru-RU")+" кредитов.":"");
   const agentReason=unavailable||vpn||(s.money<agent?"Не хватает "+rub(agent-s.money)+".":"");
   const apiReason=vpn||card||(p.credits<apiCost?"Не хватает "+(apiCost-p.credits).toLocaleString("ru-RU")+" кредитов.":"");
   return {direct,agent,apiCost,apiAmount,licensed,pending,directReason,agentReason,apiReason,
           canDirect:!directReason,canAgent:!agentReason,canApi:!apiReason};
 }
 function act(s,plans,id){
   const p=init(s), good=message=>({ok:true,message}), no=message=>({ok:false,message});
   if(id==="pay:vpn"){
     if(!(p.vpnUntil>s.day)){
       if(s.money<VPN_COST)return no("На игровой VPN не хватает "+rub(VPN_COST-s.money)+".");
       s.money-=VPN_COST;p.vpnUntil=s.day+TERM;p.vpn=true;
       return good("Игровой VPN подключён за "+rub(VPN_COST)+", доступ по день "+(p.vpnUntil-1)+".");
     }
     p.vpn=!p.vpn;
     return good(p.vpn?"Игровой VPN включён. Зарубежные модели доступны для подключения.":"Игровой VPN выключен.");
   }
   if(id==="pay:card"){
     if(!p.vpn)return no("Сначала включи игровой VPN.");
     if(p.card)return no("Игровая зарубежная карта уже оформлена.");
     if(s.money<CARD_COST)return no("Для оформления не хватает "+rub(CARD_COST-s.money)+".");
     s.money-=CARD_COST;p.card=true;
     return good("Игровая зарубежная карта оформлена за "+rub(CARD_COST)+". Теперь можно обменять рубли.");
   }
   const match=/^pay:(convert|direct|agent|api):([0-9]+)$/.exec(id);
   if(!match)return no("Такого действия нет.");
   const kind=match[1], n=Number(match[2]);
   if(kind==="convert"){
     if(!p.vpn)return no("Сначала включи игровой VPN.");
     if(!p.card)return no("Сначала оформи игровую зарубежную карту.");
     if(!number(n)||n<1||n>1000000||!number(p.credits+n))return no("Введи сумму обмена от 1 до 1 000 000 кредитов.");
     const cost=convertCost(n);
     if(cost>s.money)return no("На обмен не хватает "+rub(cost-s.money)+".");
     s.money-=cost;p.credits+=n;
     return good("Обмен: "+rub(cost)+" → "+n.toLocaleString("ru-RU")+" кредитов. Сбор: "+EXCHANGE_FEE+"%.");
   }
   const q=quote(s,plans,n);
   if(!q)return no("У этой модели нет платных вариантов подключения.");
   if(kind==="direct"){
     if(!q.canDirect)return no(q.directReason);
     p.credits-=q.direct;s.licenses[n]=s.day+TERM;
     return good(plans[n].name+": подписка активна "+TERM+" игровой день, по день "+(s.licenses[n]-1)+".");
   }
   if(kind==="agent"){
     if(!q.canAgent)return no(q.agentReason);
     s.money-=q.agent;p.pending[n]={day:s.day+AGENT_DAYS,cost:q.agent,name:plans[n].name};
     return good(plans[n].name+": посредник принял "+rub(q.agent)+". Подключение на "+p.pending[n].day+"-й день.");
   }
   if(!q.canApi)return no(q.apiReason);
   const total=apiBalance(s,n)+q.apiAmount;
   if(!number(total))return no("Лимит хранения API-токенов достигнут.");
   p.credits-=q.apiCost;p.api[n]=total;
   return good(plans[n].name+": +"+q.apiAmount+" разовых API-токенов. Подписка не нужна; остаток не сгорает.");
 }
 function next(s){
   const p=init(s), messages=[];
   for(const i of [1,2,3]){
     const order=p.pending[i];
     if(!object(order)||!number(order.day)||order.day>s.day)continue;
     s.licenses[i]=Math.max(s.day,s.licenses[i]||0)+TERM;
     delete p.pending[i];
     messages.push("Посредник подключил "+order.name+": доступ по день "+(s.licenses[i]-1)+".");
   }
   return messages.join(" ");
 }
 return {CARD_COST,VPN_COST,TERM,AGENT_DAYS,EXCHANGE_FEE,AGENT_FEE,init,act,quote,next,convertCost,apiBalance,consumeApi};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibePay;
