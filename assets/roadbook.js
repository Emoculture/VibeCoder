"use strict";

const VibeRoadbook=(()=>{
 const paths=[
   {id:"product",name:"Инди-студия",theme:"mint",hint:"Качество, аудитория и доход от своих приложений.",goals:[
     {id:"first-release",label:"Первый публичный продукт",metric:"Релизы",target:1,view:"studio",button:"К продуктам",detail:"Выпусти приложение. Демо из портфолио не считаются."},
     {id:"audience",label:"Сто активных пользователей",metric:"Аудитория",target:100,view:"studio",button:"К метрикам",detail:"Считается суммарная текущая аудитория приложений. Привлекай людей и удерживай их."},
     {id:"independent",label:"Месяц без смен",metric:"Рубеж",target:1,view:"studio",button:"К продуктам",detail:"Два продукта, деньги на аренду и интернет, без долгов. Прогноз чистого дохода должен покрывать жизнь и подписки."}
   ]},
   {id:"client",name:"Свой фриланс",theme:"amber",hint:"Портфолио, оплаченные заказы и клиенты, которые возвращаются.",goals:[
     {id:"service",label:"Услуга на бирже",metric:"Услуга",target:1,view:"market",button:"На биржу",detail:"Опубликуй демо, набери три звезды и выстави услугу."},
     {id:"orders",label:"Пять сданных заказов",metric:"Заказы",target:5,view:"market",button:"На биржу",detail:"Засчитываются работы, которые ты довёл до сдачи. Срок выплаты виден в счёте."},
     {id:"reserve",label:"Финансовая подушка",metric:"Резерв",target:10000,view:"budget",button:"К конвертам",detail:"Отложи 10 000 ₽ в конверт «Подушка». Деньги в кошельке или в конверте на аренду не считаются."}
   ]},
   {id:"public",name:"Открытый код",theme:"lilac",hint:"Публичные репозитории и путь к первой строке в топе.",goals:[
     {id:"repo",label:"Первый публичный репозиторий",metric:"Репозитории",target:1,view:"profile",button:"В портфолио",detail:"Сделай демо и отдельно опубликуй его. Черновики в топ не попадают."},
     {id:"stars",label:"Двадцать звёзд",metric:"Звёзды",target:20,view:"profile",button:"В портфолио",detail:"Суммарные звёзды всех твоих публичных работ. После релиза можно публиковать разборы обновлений."},
     {id:"leader",label:"Обойти MONOLITH",metric:"Первое место",target:1,view:"rank",button:"Открыть топ",detail:"Один твой репозиторий должен обойти лидера игрового рейтинга. При равном счёте место остаётся у соперника."}
   ]}
 ];
 const ids=new Set(paths.flatMap(p=>p.goals.map(g=>g.id)));
 const value=n=>Number.isSafeInteger(n)&&n>0?n:0;
 const knownPath=x=>paths.some(p=>p.id===x);
 function init(s){
   if(!s.roadbook||typeof s.roadbook!=="object"||Array.isArray(s.roadbook))s.roadbook={};
   const b=s.roadbook;
   if(!knownPath(b.path))b.path=s.won?"client":"product";
   if(!b.earned||typeof b.earned!=="object"||Array.isArray(b.earned))b.earned={};
   for(const k of Object.keys(b.earned))if(!ids.has(k)||!value(b.earned[k])||b.earned[k]>value(s.day))delete b.earned[k];
   return b;
 }
 function current(s){
   const releases=Array.isArray(s.releases)?s.releases:[];
   const repos=(Array.isArray(s.repo)?s.repo:[]).filter(r=>r?.day);
   return {"first-release":releases.length,audience:releases.reduce((a,r)=>a+value(r?.biz?.users),0),
     independent:+!!s.won,service:+!!s.market?.listed,orders:value(s.done),reserve:value(s.budget?.emergency),
     repo:repos.length,stars:repos.reduce((a,r)=>a+value(r.stars),0),leader:+!!value(s.ranking?.firstDay)};
 }
 function capture(s){
   const b=init(s),metrics=current(s),newly=[];
   if(!value(s.day))return newly;
   for(const p of paths)for(const g of p.goals)if(!b.earned[g.id]&&metrics[g.id]>=g.target){
     b.earned[g.id]=g.id==="leader"?Math.min(s.day,value(s.ranking.firstDay)):s.day;
     newly.push(g.label);
   }
   return newly;
 }
 function select(s,id){if(!knownPath(id))return false;init(s).path=id;return true;}
 function summary(s){
   const b=init(s),metrics=current(s);
   const branches=paths.map(p=>{
     const goals=p.goals.map(g=>({...g,current:metrics[g.id],earned:b.earned[g.id]||0}));
     return {...p,goals,done:goals.filter(g=>g.earned).length,next:goals.find(g=>!g.earned)||null};
   });
   return {branches,selected:branches.find(p=>p.id===b.path),done:branches.reduce((n,p)=>n+p.done,0),total:ids.size};
 }
 return {init,capture,select,summary};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeRoadbook;
