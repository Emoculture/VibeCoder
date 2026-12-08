"use strict";

// Fictional contracts, priced in game rubles. The caller advances the calendar by minutes
// returned on success. A snapshot of the brief is bound to the named released product.
const VibeTeam=(()=>{
 const people=[
   {id:"vera",name:"Вера Литова",role:"Интерфейсы и исследования",special:"entry",days:2,price:1420},
   {id:"ilya",name:"Илья Мирный",role:"Тесты и выпуск",special:"quality",days:3,price:1280},
   {id:"nika",name:"Ника Пак",role:"Поддержка и документация",special:"help",days:1,price:1040}
 ];
 const briefs=[
   {id:"entry",title:"Первый запуск",brief:"Переосмыслить знакомство с продуктом: первый экран, пример и возвращение к нему.",
    benefit:"Каждые 4 дня 1–3 посетителя могут стать пользователями. Рост ограничен посещениями и размером аудитории.",
    extra:260,checks:["Без подсказки видно, куда нажать","Первый пример можно пройти и повторить","Черновик переживает закрытие окна"]},
   {id:"quality",title:"Проверки перед релизом",brief:"Отдать регрессионный набор: защищаем три пользовательских пути, а не покупаем абстрактное «качество».",
    benefit:"При внедрении +3/+6/+9 к качеству за 1/2/3 проверки (потолок 96). Каждую неделю набор снимает до 1/2/3 обращений.",
    extra:520,checks:["Запуск с пустым хранилищем","Открытие старого сохранения","Отказ сети не теряет введённые данные"]},
   {id:"help",title:"База ответов",brief:"Собрать частые вопросы поддержки в короткие инструкции прямо из приложения.",
    benefit:"Раз в 2 дня инструкции закрывают до 1–3 обращений без твоего участия. Если очередь пуста, ничего не начисляется.",
    extra:0,checks:["Три частых вопроса разобраны на примерах","Ответ находится по словам пользователя","Из ошибки можно перейти прямо к решению"]}
 ];
 const phases=["working","submitted","reviewed"];
 const date=s=>Number.isSafeInteger(s.day)&&s.day>0?s.day:1;
 const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
 const n=(v,d=0)=>Number.isSafeInteger(v)&&v>=0?v:d;
 const positive=v=>Number.isSafeInteger(v)&&v>0;
 const rub=n=>n.toLocaleString("ru-RU")+" ₽";
 const all=s=>Array.isArray(s.releases)?s.releases:[];
 const scope=id=>briefs.find(x=>x.id===id);
 const person=id=>people.find(x=>x.id===id);
 const hasProduct=r=>obj(r)&&typeof r.name==="string"&&r.name.length>0&&obj(r.biz)&&r.biz.version===1;
 const wraps=x=>obj(x)&&positive(x.id)&&positive(x.started)&&positive(x.due)&&x.due>x.started&&
   typeof x.product==="string"&&x.product.length>0&&scope(x.scope)&&person(x.person)&&positive(x.fee)&&
   [1,2,3].includes(x.coverage)&&phases.includes(x.phase)&&typeof x.revised==="boolean";
 const entry=x=>obj(x)&&positive(x.day)&&typeof x.product==="string"&&scope(x.scope)&&person(x.person)&&
   ["accepted","cancelled","archived"].includes(x.outcome)&&[1,2,3].includes(x.coverage)&&positive(x.id);
 const getRelease=(s,name)=>all(s).find(r=>hasProduct(r)&&r.name===name);
 const unlocked=s=>all(s).filter(hasProduct).length>=(n(s.done)>=2?1:2);
 const unlockHint="Нужно выпустить два продукта или один продукт и сдать два клиентских заказа.";
 const productAt=(s,i)=>Number.isSafeInteger(i)&&i>=0&&hasProduct(all(s)[i])?all(s)[i]:null;
 const validStamp=v=>obj(v)&&[1,2,3].includes(v.coverage)&&positive(v.installed)&&positive(v.last);
 const done=(r,id)=>obj(r?.studioUpgrades)&&validStamp(r.studioUpgrades[id])?r.studioUpgrades[id]:null;
 const contacts=t=>people.map(({id,name,role})=>({id,name,role,returning:t.regulars[id]===true}));
 function init(s){
   if(!obj(s.studioTeam))s.studioTeam={};
   const t=s.studioTeam;
   if(!wraps(t.active))t.active=null;
   if(!Array.isArray(t.history))t.history=[];
   if(t.history.length>12||!t.history.every(entry))t.history=t.history.filter(entry).slice(0,12);
   t.serial=Math.max(n(t.serial),t.active?.id||0,...t.history.map(x=>x.id));
   if(!obj(t.regulars))t.regulars={};
   t.version=1;
   return t;
 }
 function quote(t,b,p){
   const returning=t.regulars[p.id]===true,fee=Math.round((p.price+b.extra)*(returning?.90:1)/10)*10;
   // Non-specialists quote an intentionally narrower first draft; no save-scumming a dice roll.
   const coverage=p.special===b.id?3:(p.id==="nika"||b.id==="quality"?1:2);
   return {person:p.id,name:p.name,role:p.role,fee,coverage,days:p.days,returning,specialist:p.special===b.id};
 }
 const timeRoom=(minutes,left)=>Number.isFinite(left)?minutes<=Math.max(0,left):left===Infinity;
 function canHire(s,t,r,b,bid,left){
   if(!r)return "Выбери выпущенное приложение.";
   if(!unlocked(s))return unlockHint;
   if(t.active)return "Сначала закончи текущее поручение.";
   if(done(r,b.id))return "Эта работа уже внедрена в продукт.";
   if(!Number.isFinite(s.money)||s.money<bid.fee)return "Нужно "+rub(bid.fee)+" в кошельке.";
   if(!Number.isFinite(s.energy)||s.energy<1)return "Нужна 1 энергия на постановку задачи.";
   if(!timeRoom(35,left))return "На бриф нужно 35 свободных минут.";
   return "";
 }
 const effective=(x,d)=>x.phase==="working"&&d>=x.due?"submitted":x.phase;
 const reviewMinutes=x=>x.revised?30:45;
 const limits={review:1,revise:1,accept:1,cancel:0};
 function decisions(s,x,left){
   const d=date(s),stage=effective(x,d),ret=[];
   function add(type,label,detail,minutes,why=""){
     const energy=limits[type];
     const reason=why||(!Number.isFinite(s.energy)||s.energy<energy?"Не хватает энергии.":!timeRoom(minutes,left)?"До сна не хватит "+minutes+" мин.":"");
     ret.push({type,label,detail,minutes,energy,enabled:!reason,reason});
   }
   if(stage==="submitted")add("review","Пройти приёмку","Проверишь три пункта брифа на сборке.",reviewMinutes(x));
   if(stage==="reviewed"){
     add("accept","Внедрить работу","Будут работать "+x.coverage+" из 3 пунктов. После внедрения бриф закрывается.",20);
     if(!x.revised&&x.coverage<3)add("revise","Вернуть с замечаниями","Без доплаты. Ещё 2 дня; одна итерация доведёт все три пункта.",25,
       d>x.due+2?"Окно правок закрылось в день "+(x.due+2)+".":"");
   }
   const refund=d<x.due&&!x.revised?Math.floor(x.fee/2):0;
   add("cancel","Закрыть без внедрения",refund?"Вернётся "+rub(refund)+" из аванса.":"Возврата нет. Текущий результат не будет внедрён.",0);
   return ret;
 }
 function activeView(s,x,left){
   if(!x)return null;
   const b=scope(x.scope),p=person(x.person),d=date(s),stage=effective(x,d);
   return {id:x.id,product:x.product,scope:x.scope,scopeTitle:b.title,person:x.person,personName:p.name,
     stage,stageLabel:stage==="working"?(x.revised?"На правках":"В работе"):stage==="submitted"?"Ждёт приёмки":"Проверено",
     due:x.due,revisionBy:!x.revised&&x.coverage<3?x.due+2:null,fee:x.fee,coverage:x.coverage,revised:x.revised,
     checks:b.checks.map((label,i)=>({label,passed:stage==="reviewed"?i<x.coverage:null})),actions:decisions(s,x,left)};
 }
 function summary(s,index=0,minutesLeft=Infinity){
   const t=init(s),r=productAt(s,index);
   return {unlocked:unlocked(s),unlockHint,product:r?.name||null,contacts:contacts(t),
     scopes:briefs.map(b=>{const stamp=done(r,b.id);return {id:b.id,title:b.title,brief:b.brief,benefit:b.benefit,
        installed:stamp?{coverage:stamp.coverage,day:stamp.installed}:null,
        bids:people.map(p=>{const bid=quote(t,b,p),reason=canHire(s,t,r,b,bid,minutesLeft);return {...bid,reason,canHire:!reason};})};}),
     active:activeView(s,t.active,minutesLeft),
     completed:all(s).reduce((a,r)=>a+briefs.filter(b=>done(r,b.id)).length,0),
     history:t.history.map(x=>({...x,scopeTitle:scope(x.scope).title,personName:person(x.person).name}))};
 }
 const no=message=>({ok:false,message,minutes:0,label:""});
 const yes=(message,minutes,label)=>({ok:true,message,minutes,label});
 function file(t,x,outcome,s){
   t.history.unshift({id:x.id,day:date(s),product:x.product,scope:x.scope,person:x.person,coverage:x.coverage,outcome});
   t.history=t.history.slice(0,12);t.active=null;
 }
 function act(s,a,minutesLeft=Infinity){
   if(!obj(a))return no("Неизвестное действие команды.");
   const t=init(s),d=date(s);
   if(a.type==="hire"){
     const r=productAt(s,a.index),b=scope(a.scope),p=person(a.person);
     if(!r||!b||!p)return no("Продукт, задача или исполнитель не найдены.");
     const bid=quote(t,b,p),reason=canHire(s,t,r,b,bid,minutesLeft);if(reason)return no(reason);
     const due=d+bid.days;
     t.active={id:++t.serial,product:r.name,scope:b.id,person:p.id,phase:"working",started:d,due,
       coverage:bid.coverage,fee:bid.fee,revised:false};
     s.money-=bid.fee;s.energy--;
     return yes("Бриф принят. "+p.name+" пришлёт сборку в день "+due+". Внесён гонорар "+rub(bid.fee)+".",35,"Постановка задачи подрядчику");
   }
   const x=t.active;if(!x)return no("Активных поручений нет.");
   if(a.id!==undefined&&a.id!==x.id)return no("Это поручение уже закрыто.");
   const r=getRelease(s,x.product),v=decisions(s,x,minutesLeft).find(o=>o.type===a.type);
   if(!v||!v.enabled)return no(v?.reason||"На этом этапе действие недоступно.");
   if(!r&&a.type!=="cancel")return no("Исходный продукт не найден. Закрой поручение.");
   const b=scope(x.scope),p=person(x.person);
   if(a.type==="cancel"){
     const refund=d<x.due&&!x.revised?Math.floor(x.fee/2):0;
     if(!Number.isFinite(s.money))return no("Баланс недоступен.");
     s.money+=refund;file(t,x,"cancelled",s);
     return yes("Поручение закрыто без внедрения. "+(refund?"В кошелёк вернулось "+rub(refund)+".":"Гонорар не возвращается."),0,"Закрытие поручения");
   }
   if(a.type==="review"){
     s.energy-=v.energy;x.phase="reviewed";
     return yes("Приёмка: "+x.coverage+" из 3 пунктов пройдены. "+(x.coverage===3?"Работу можно внедрять.":"Замечание: «"+b.checks[x.coverage]+"»."),v.minutes,"Проверка работы подрядчика");
   }
   if(a.type==="revise"){
     s.energy-=v.energy;x.phase="working";x.revised=true;x.due=d+2;x.coverage=3;
     return yes("Замечания отправлены. "+p.name+" вернётся в день "+x.due+"; повторная приёмка займёт 30 минут.",v.minutes,"Комментарии к работе");
   }
   if(a.type==="accept"){
     if(done(r,b.id))return no("Этот бриф уже внедрён.");
     if(!obj(r.studioUpgrades))r.studioUpgrades={};
     r.studioUpgrades[b.id]={installed:d,last:d,coverage:x.coverage};
     if(b.id==="quality")r.biz.quality=Math.max(n(r.biz.quality),Math.min(96,n(r.biz.quality)+3*x.coverage));
     s.energy-=v.energy;
     if(x.coverage===3)t.regulars[x.person]=true;
     file(t,x,"accepted",s);
     return yes("«"+b.title+"» внедрено в «"+x.product+"»: "+x.coverage+" из 3 пунктов."+
       (x.coverage===3?" "+p.name+" предложит −10% на следующую задачу.":""),v.minutes,"Внедрение работы в продукт");
   }
   return no("Неизвестное действие команды.");
 }
 // Already-settled days are not replayed after loading or from a duplicate tick. The small
 // passive effects model actual demand, not infinite bonus revenue or banked empty tickets.
 function runUpgrades(s){
   const d=date(s);
   for(const r of all(s))if(hasProduct(r))for(const b of briefs){
     const u=done(r,b.id);if(!u||d<=u.last)continue;
     const period=b.id==="entry"?4:b.id==="quality"?7:2;
     const crossed=Math.floor((d-u.installed)/period)>Math.floor((u.last-u.installed)/period);
     u.last=d;if(!crossed)continue;
     const m=r.biz;
     if(b.id==="entry"){
       const available=Math.max(0,n(m.visits)-n(m.joins));
       const gain=Math.max(0,Math.min(u.coverage,available,Math.ceil(n(m.base)*5.2)-n(m.users),100000-n(m.users)));
       if(gain){m.users=n(m.users)+gain;m.joins=n(m.joins)+gain;
         if(m.history?.[0]?.day===d){m.history[0].users=m.users;m.history[0].joins=m.joins;}}
     }else m.tickets=Math.max(0,n(m.tickets)-u.coverage);
   }
 }
 function next(s){
   const t=init(s),x=t.active,d=date(s);
   runUpgrades(s);
   if(!x)return "";
   if(!getRelease(s,x.product)){file(t,x,"archived",s);return "Поручение снято: исходного продукта больше нет.";}
   if(x.phase==="working"&&d>=x.due){x.phase="submitted";return person(x.person).name+" присылает работу: «"+scope(x.scope).title+"». Нужна твоя приёмка.";}
   return "";
 }
 function upcoming(s){
   const t=init(s),x=t.active,d=date(s);if(!x)return [];
   const label=scope(x.scope).title+" · "+x.product,when=Math.max(d,x.due),stage=effective(x,d);
   const rows=stage==="reviewed"?[{id:"studio-team-accept:"+x.id,kind:"team",day:d,amount:0,label:"Решить по приёмке · "+label,detail:"Работа проверена",route:"team"}]:[{id:"studio-team:"+x.id,kind:"team",day:when,amount:0,label:"Приёмка: "+label,detail:person(x.person).name,route:"team"}];
   if(!x.revised&&x.coverage<3&&x.due+2>=d)rows.push({id:"studio-team-revision:"+x.id,kind:"team",day:x.due+2,amount:0,label:"Последний день правок · "+label,detail:"Одна бесплатная итерация после приёмки",route:"team"});
   return rows;
 }
 return {init,summary,act,next,upcoming};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeTeam;
