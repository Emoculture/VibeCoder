"use strict";

// The calendar is part of the save, never coupled to device time or real purchases.
const VibeDay=(()=>{
 const START=480, END=27*60, DAY_MS=86400000, EPOCH=Date.UTC(2026,0,5);
 const alarms={early:360,normal:480,late:600};
 const weekdays=["воскресенье","понедельник","вторник","среда","четверг","пятница","суббота"];
 const months=["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
 const weatherText={clear:"ясно",overcast:"облачно",rain:"дождь",snow:"снег"};
 const normal=(n,lo,hi,def)=>Number.isFinite(n)?Math.min(hi,Math.max(lo,Math.round(n))):def;
 const dayOf=s=>normal(s.day,1,1000000,1);
 const clockText=m=>{const t=((Math.floor(m)%1440)+1440)%1440;return String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0");};
 const duration=m=>Math.floor(m/60)?Math.floor(m/60)+" ч"+(m%60?" "+m%60+" мин":""):m+" мин";
 const phase=m=>m>=1320||m<360?"night":m<660?"morning":m<1080?"day":"evening";
 const cap=s=>6+normal(s.tier,0,9,0);
 const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
 function calendar(day){
   const date=new Date(EPOCH+(day-1)*DAY_MS), month=date.getUTCMonth();
   // Slow weather fronts with small daily variation; the forecast is reproducible on reload.
   const hash=n=>{let v=Math.imul(n^0x45d9f3b,0x27d4eb2d);v^=v>>>15;return v>>>0;};
   const front=hash(Math.floor((day+1)/3))%100, swing=hash(day+77)%7-3;
   const seasonal=[-6,-5,1,8,15,19,21,19,13,7,1,-4][month];
   const temperature=seasonal+swing+(front<30?-2:front>72?2:0);
   const weather=front<30?(temperature<=0?"snow":"rain"):front<65?"overcast":"clear";
   return {date:date.getUTCDate()+" "+months[month],weekday:weekdays[date.getUTCDay()],weather,
     weatherLabel:weatherText[weather],temperature};
 }
 function init(s){
   if(!object(s.calendar))s.calendar={};
   const c=s.calendar;
   c.ownerDay=normal(c.ownerDay,1,1000000,dayOf(s));
   c.clock=normal(c.clock,360,END,START);
   c.started=normal(c.started,360,600,c.clock<START?c.clock:START);
   c.sleepDebt=normal(c.sleepDebt,0,960,0);
   c.sleepHours=normal(c.sleepHours,0,14,8);
   c.lastSleep=normal(c.lastSleep,0,840,c.sleepHours*60);
   c.alarm=Object.prototype.hasOwnProperty.call(alarms,c.alarm)?c.alarm:"normal";
   for(const flag of ["ate","walked","pushed"])c[flag]=c[flag]===true;
   c.work=normal(c.work,0,END-360,0);c.personal=normal(c.personal,0,END-360,0);
   if(!Array.isArray(c.entries))c.entries=[];if(c.entries.length>12)c.entries=c.entries.slice(-12);
   if(!Array.isArray(c.history))c.history=[];if(c.history.length>14)c.history=c.history.slice(-14);
   return c;
 }
 const specs={code:["Сессия с ИИ",75],manual:["Ручная разработка",120],qa:["Тестирование",45],ship:["Выпуск",30],
   rest:["Перерыв",30],maintain:["Обновление продукта",120],fix:["Аварийный ремонт",150],patch:["Гарантийная правка",90],"biz:support":["Поддержка пользователей",75],"biz:interview":["Интервью с пользователями",60],"biz:campaign":["Настройка продвижения",60],"biz:independent":["Пост о продукте",60],"career:buy":["Покупка и настройка",45],"career:learn":["Вечер учёбы",75],"rank:devlog":["Разбор изменений",75],"retain:work":["Проверка по договору",90],"beta:start":["Подготовка закрытой беты",75],"beta:resolve":["Разбор отзывов",105],"incidentlab:self":["Восстановление сервиса",120]};
 function activity(s,id){
   if(typeof id!=="string")return null;
   if(/^shift:[012]$/.test(id)){
     const i=+id.slice(-1), weather=calendar(dayOf(s)).weather;
     return [["Курьерская смена",270+(weather==="snow"||weather==="rain"?30:0)],["Смена на складе",480],["Смена в поддержке",360]][i];
   }
   if(/^maintain:\d+$/.test(id))return specs.maintain;
   if(/^(biz:(support|interview|campaign|independent)|career:(buy|learn)|rank:devlog|retain:work|beta:(start|resolve)|incidentlab:self)$/.test(id))return specs[id];
   if(id==="incident:fix")return specs.fix;if(id==="incident:patch")return specs.patch;
   return ["code","manual","qa","rest","ship"].includes(id)?specs[id]:null;
 }
 function roomFor(c,cost){
   return c.clock+cost<=END?{ok:true,cost,message:""}:{ok:false,cost,message:"Нужно "+duration(cost)+". До 03:00 осталось "+duration(END-c.clock)+". Можно закончить день и продолжить завтра."};
 }
 function costOf(spec,override){
   if(!spec)return 0;
   return Number.isSafeInteger(override)?Math.min(spec[1],Math.max(1,override)):spec[1];
 }
 function check(s,id,override){const c=init(s),a=activity(s,id);return roomFor(c,costOf(a,override));}
 function add(c,label,minutes,kind){
   const from=c.clock;c.clock+=minutes;
   c[kind==="work"?"work":"personal"]+=minutes;
   c.entries.push({from,to:c.clock,label,kind});if(c.entries.length>12)c.entries.shift();
 }
 function spend(s,id,override){
   const c=init(s),a=activity(s,id),minutes=costOf(a,override),ok=roomFor(c,minutes);
   if(ok.ok&&a)add(c,a[0],minutes,id==="rest"?"personal":"work");
   return ok;
 }
 function elapse(s,label,minutes,kind="personal"){
   const c=init(s),m=normal(minutes,0,240,0),r=roomFor(c,m);
   if(r.ok&&m)add(c,String(label).slice(0,80),m,kind==="work"?"work":"personal");
   return r;
 }
 function routineInfo(s,c,kind){
   if(kind==="meal")return {id:kind,label:c.clock<660?"Приготовить завтрак":c.clock<960?"Приготовить обед":"Приготовить ужин",detail:"30 мин · +1 энергия. Из уже учтённых продуктов.",cost:30,
     reason:c.ate?"Сегодня ты уже готовил.":s.energy>=cap(s)?"Сейчас энергии достаточно.":null};
   if(kind==="walk"){
     const w=calendar(dayOf(s)).weather, minutes=w==="snow"||w==="rain"?30:45;
     return {id:kind,label:"Выйти на прогулку",detail:duration(minutes)+" · −2 усталости, +1 энергия. "+(minutes===30?"Погода нелётная: короткий круг.":"Можно пройти длинным маршрутом."),cost:minutes,
       reason:c.walked?"Сегодня прогулка уже была.":s.energy>=cap(s)&&!(s.life&&s.life.fatigue>0)?"Ты пока полон сил.":null};
   }
   if(kind==="overtime")return {id:kind,label:"Собраться на ночной спринт",detail:"20 мин · сейчас +2 энергии. Дополнительная нагрузка ухудшит завтрашний отдых.",cost:20,
     reason:c.pushed?"Ты уже работал сверхурочно.":c.clock<1080?"Доступно с 18:00.":s.energy>=cap(s)?"Сил на вечер и так хватает.":null};
   return null;
 }
 function routine(s,kind){
   const c=init(s);
   if(typeof kind==="string"&&kind.startsWith("alarm:")){
     const a=kind.slice(6);
     if(!Object.prototype.hasOwnProperty.call(alarms,a))return {ok:false,message:"Нет такого будильника."};
     c.alarm=a;return {ok:true,message:"Завтра подъём в "+clockText(alarms[a])+"."};
   }
   const o=routineInfo(s,c,kind);
   if(!o)return {ok:false,message:"Нет такого действия."};
   if(o.reason)return {ok:false,message:o.reason};
   const checkTime=roomFor(c,o.cost);if(!checkTime.ok)return checkTime;
   const before=s.energy;
   const gain=n=>{s.energy=Math.min(cap(s),Math.max(0,s.energy)+n);return s.energy-before;};
   if(kind==="meal"){
     c.ate=true;add(c,"Домашняя еда",o.cost,"personal");
     return {ok:true,message:"Еда готова. Энергия +"+gain(1)+". Из кошелька ничего не списано."};
   }
   if(kind==="walk"){
     c.walked=true;add(c,"Прогулка",o.cost,"personal");
     const f=s.life?normal(s.life.fatigue,0,10,0):0;
     if(s.life)s.life.fatigue=Math.max(0,f-2);
     return {ok:true,message:"Голова проветрилась: энергия +"+gain(1)+", усталость −"+Math.min(f,2)+"."};
   }
   c.pushed=true;add(c,"Подготовка к ночной работе",o.cost,"personal");
   if(s.life)s.life.fatigue=normal((s.life.fatigue||0)+1,0,10,1);
   return {ok:true,message:"Ещё один вечерний рывок: +"+gain(2)+" энергии. Восстановление ночью будет хуже."};
 }
 function sleepResult(c,adjustment=0){
   const bedtime=Math.max(22*60,c.clock), wake=alarms[c.alarm];
   const sleep=Math.min(12*60,Math.max(0,1440+wake-bedtime));
   const need=480+(c.pushed?75:0)+normal(adjustment,-30,30,0);
   const debt=normal(c.sleepDebt+need-sleep,0,960,0);
   return {bedtime,wake,sleep,debt,penalty:Math.min(3,Math.floor(debt/90))};
 }
 function next(s,sleepAdjustment=0){
   const c=init(s),today=dayOf(s);
   if(today<=c.ownerDay)return "";
   const old=c.ownerDay,sleep=sleepResult(c,sleepAdjustment);
   c.history.push({day:old,work:c.work,personal:c.personal,sleep:sleep.sleep,late:c.pushed,ate:c.ate,walked:c.walked});
   if(c.history.length>14)c.history.shift();
   c.clock=c.started=sleep.wake;c.ownerDay=today;c.entries=[];c.work=0;c.personal=0;
   c.pushed=c.walked=c.ate=false;c.lastSleep=sleep.sleep;c.sleepHours=Math.round(sleep.sleep/60);c.sleepDebt=sleep.debt;
   const energy=s.energy;if(sleep.penalty)s.energy=Math.min(energy,Math.max(3,energy-sleep.penalty));
   const energyLost=energy-s.energy;
   return "Подъём "+clockText(c.clock)+". Сон: "+duration(sleep.sleep)+"."+(energyLost?" Из-за недосыпа −"+energyLost+" энергии.":"")+(today%7===1&&c.history.length>=7?" Недельный итог готов в ежедневнике.":"");
 }
 function summary(s,sleepAdjustment=0){
   const c=init(s),day=dayOf(s),visual=day+Math.floor(c.clock/1440),w=calendar(visual),tomorrow=calendar(visual+1),expected=sleepResult(c,sleepAdjustment);
   const latestWeekStart=Math.floor((day-1)/7)*7+1, previous=c.history.filter(d=>object(d)&&d.day>=Math.max(1,latestWeekStart-7)&&d.day<latestWeekStart);
   const weekReport=previous.length?{days:previous.length,fromDay:previous[0].day,toDay:previous[previous.length-1].day,
     workHours:Math.round(previous.reduce((t,e)=>t+normal(e.work,0,1440,0),0)/6)/10,
     meanSleep:Math.round(previous.reduce((t,e)=>t+normal(e.sleep,0,840,0),0)/previous.length),
     walks:previous.filter(e=>e.walked).length,overtimes:previous.filter(e=>e.late).length}:null;
   const options=["meal","walk","overtime"].map(kind=>{
     const x=routineInfo(s,c,kind),time=roomFor(c,x.cost);return {id:x.id,label:x.label,detail:x.detail,disabled:!!x.reason||!time.ok,reason:x.reason||time.message};
   });
   return {clock:c.clock,time:clockText(c.clock),phase:phase(c.clock),date:w.date,weekday:w.weekday,weather:w.weather,weatherLabel:w.weatherLabel,
     temperature:w.temperature,alarm:c.alarm,wakeTime:clockText(alarms[c.alarm]),sleepDebt:c.sleepDebt,sleepDebtText:duration(c.sleepDebt),
     plannedSleep:duration(expected.sleep),plannedPenalty:expected.penalty,lastSleep:duration(c.lastSleep),minutesLeft:END-c.clock,week:Math.ceil(day/7),
     forecast:tomorrow.weatherLabel+", "+(tomorrow.temperature>0?"+":"")+tomorrow.temperature+"°",options,recent:c.entries.slice(-5).reverse(),weekReport};
 }
 return {init,check,spend,elapse,routine,next,summary,clockText,duration,dateAt:calendar};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeDay;
