"use strict";

const VibeCareer=(()=>{
 const items=[
   {id:"chair",name:"Кресло с барахолки",price:1700,rep:0,text:"В первый рабочий сеанс дня снимает 1 усталость."},
   {id:"monitor",name:"Второй монитор",price:3400,rep:1,text:"+1 к прогрессу ручной работы. В комнате появится второй экран."},
   {id:"tools",name:"Стенд для тестирования",price:5200,rep:2,text:"Обычная проверка находит на 2 бага больше."},
   {id:"laptop",name:"Ноутбук для выездов",price:6200,rep:3,text:"Ручная работа во время долгих смен и поздно вечером бережёт 1 энергию раз в день."}
 ];
 const goals=[
   {id:"solo",name:"Сделано своими руками",text:"Сделать 10 ручных сеансов разработки.",test:(s,c)=>c.manual>=10},
   {id:"client",name:"Первые деньги за код",text:"Сдать первый заказ.",test:s=>s.done>=1},
   {id:"refuse",name:"Это не входило в смету",text:"Честно обозначить границы клиенту.",test:(s,c)=>c.boundary>=1},
   {id:"reviews",name:"Клиенты сами нашли тебя",text:"Получить 15 звёзд в портфолио.",test:s=>s.repo.reduce((a,x)=>a+(x.day?x.stars:0),0)>=15},
   {id:"founder",name:"Не просто пет-проект",text:"Поддерживать два выпущенных продукта.",test:s=>s.releases.length>=2},
   {id:"desk",name:"Рабочее место мечты",text:"Купить три улучшения для рабочего места.",test:(s,c)=>Object.values(c.gear).filter(Boolean).length>=3}
 ];
 function init(s){
   if(!s.career||typeof s.career!=="object"||Array.isArray(s.career))s.career={};
   const c=s.career;
   if(!c.gear||typeof c.gear!=="object"||Array.isArray(c.gear))c.gear={};
   if(!c.badges||typeof c.badges!=="object"||Array.isArray(c.badges))c.badges={};
   if(!c.memory||!Array.isArray(c.memory))c.memory=[];
   if(!Array.isArray(c.invoices))c.invoices=[];
   for(const k of ["manual","boundary","clientRepeat","chairDay","laptopDay","invoiceId"])if(!Number.isSafeInteger(c[k])||c[k]<0)c[k]=0;
   return c;
 }
 const available=(s,id)=>!!init(s).gear[id];
 const quality=(s,id)=>id==="manual"&&available(s,"monitor")?1:id==="qa"&&available(s,"tools")?2:0;
 function energy(s,id,hour=8){
   if(id==="manual"&&(s.shiftDay===s.day||hour>=22)&&available(s,"laptop")&&init(s).laptopDay!==s.day)return 1;
   return id==="manual"?2:1;
 }
 function effort(s,id,cost){
   const c=init(s);
   if(id==="manual"){c.manual++;if(cost===1&&c.gear.laptop)c.laptopDay=s.day;}
   if(c.gear.chair&&c.chairDay!==s.day&&s.life){
     s.life.fatigue=Math.max(0,s.life.fatigue-1);c.chairDay=s.day;
   }
 }
 function gear(s){
   return items.map(x=>({...x,owned:available(s,x.id),disabled:available(s,x.id)||s.money<x.price||s.rep<x.rep}));
 }
 function buy(s,id){
   const c=init(s), x=gear(s).find(y=>y.id===id);
   if(!x||x.disabled)return {ok:false,message:"Улучшение пока недоступно."};
   s.money-=x.price;c.gear[id]=true;
   return {ok:true,message:"Рабочее место обновилось: "+x.name.toLowerCase()+"."};
 }
 function accept(s,offer,p){
   if(!offer)return;
   p.clientIndex=offer.job;
   p.terms=s.done>0?2+offer.id%2:0;
   // Give beginners a clean first contract. Most regular jobs have no scope creep.
   p.canChange=s.done>0&&((offer.id%2===0)||offer.job>=4);
 }
 function tick(s,p){
   if(!p||!p.canChange||p.revision||p.revisionDone||p.progress<p.goal*.30||p.progress>=p.goal)return;
   const topics=["добавить админку","сделать личный кабинет","прикрутить экспорт в таблицу","добавить вход по паролю"];
   const title=topics[((p.clientIndex||0)+s.day)%topics.length];
   p.revision={title,extra:Math.max(3,Math.round(p.goal*.24)),raised:Math.round(p.pay*.27),asked:s.day};
 }
 function event(s){
   const p=s.project;
   if(!p||!p.revision)return null;
   const r=p.revision, timing=p.deadline-s.day;
   return {title:"«Это же на полчаса»",
    body:"Клиент просит "+r.title+". Это ещё "+r.extra+" объёма; сейчас "+(timing>0?"сдача через "+timing+" дн.":"последний день сдачи."),
    choices:[
       {id:"gift",label:"Сделать бесплатно",detail:"Тот же срок и оплата. За выполненный заказ +1 репутация."},
       {id:"negotiate",label:"Согласовать доплату",detail:"+"+r.raised.toLocaleString("ru-RU")+" ₽ и +1 день к сроку, но без бонуса лояльности."},
       {id:"decline",label:"Оставить как в договоре",detail:"Срок и оплата не меняются. Запрос попадёт в заметки студии."}
    ]};
 }
 function choose(s,id){
   const p=s.project,c=init(s);
   if(!p||!p.revision||!["gift","negotiate","decline"].includes(id))return {ok:false,message:"Нет запроса на изменение."};
   const r=p.revision;
   if(id==="gift"){p.goal+=r.extra;p.revisionRep=1;}
   if(id==="negotiate"){p.goal+=r.extra;p.pay+=r.raised;p.deadline++;}
   if(id==="decline")c.boundary++;
   const message=id==="gift"?"Новый объём принят бесплатно.":id==="negotiate"?"Доплату и дополнительный день согласовали.":"Клиент остаётся в рамках договора.";
   c.memory.unshift({day:s.day,text:p.name+": "+message});c.memory=c.memory.slice(0,12);
   p.revision=null;p.revisionDone=true;
   return {ok:true,message};
 }
 function finalize(s,p){
   if(p.kind==="job"&&p.revisionRep)s.rep+=p.revisionRep;
   if(p.kind==="job"&&p.bugs===0&&p.revisionRep){
     init(s).clientRepeat++;
     s.market.next=Math.min(s.market.next||s.day+1,s.day+1);
     return "Клиент порекомендовал тебя знакомому: следующий отклик может прийти уже завтра.";
   }
   return "";
 }
 function invoice(s,p,amount){
   const c=init(s);
   if(!p.terms)return null;
   const item={id:++c.invoiceId,name:p.name,amount,due:s.day+p.terms};
   c.invoices.push(item);return item;
 }
 function settle(s){
   const c=init(s), paid=c.invoices.filter(i=>i.due<=s.day);
   c.invoices=c.invoices.filter(i=>i.due>s.day);
   return paid;
 }
 function cashNow(s,id){
   const c=init(s), item=c.invoices.find(x=>x.id===id);
   if(!item)return {ok:false,message:"Счёт уже закрыт."};
   const amount=Math.floor(item.amount*.90);s.money+=amount;
   c.invoices=c.invoices.filter(x=>x.id!==id);
   return {ok:true,message:"Счёт закрыт досрочно. Получено "+amount.toLocaleString("ru-RU")+" ₽ вместо "+item.amount.toLocaleString("ru-RU")+" ₽."};
 }
 function accomplishments(s){
   const c=init(s), latest=[];
   for(const g of goals)if(!c.badges[g.id]&&g.test(s,c)){
      c.badges[g.id]=s.day;latest.push(g.name);
   }
   return latest;
 }
 function summary(s){
   const c=init(s);
   return {gear:gear(s),goals:goals.map(({id,name,text})=>({id,name,text,day:c.badges[id]||null})),memory:c.memory,invoices:c.invoices};
 }
 return {init,gear,buy,quality,energy,effort,accept,tick,event,choose,finalize,invoice,settle,cashNow,accomplishments,summary};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeCareer;
