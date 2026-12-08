"use strict";

const VibeAgenda=(()=>{
 const focus={
   project:{label:"Продвинуть проект",accept:["code","manual","qa","ship"]},
   clients:{label:"Разобрать заказы",accept:["job","client","retain"]},
   health:{label:"Побыть вне работы",accept:["routine:walk","routine:meal","rest","home"]},
   study:{label:"Потренировать навык",accept:["study"]},
   income:{label:"Выйти на смену",accept:["shift"]}
 };
 const int=n=>Number.isSafeInteger(n)&&n>0;
 function init(s){
   if(!s.agenda||typeof s.agenda!=="object"||Array.isArray(s.agenda))s.agenda={};
   if(!s.agenda.pins||typeof s.agenda.pins!=="object"||Array.isArray(s.agenda.pins))s.agenda.pins={};
   for(const [k,p] of Object.entries(s.agenda.pins)){
     if(!int(+k)||+k<s.day-14||+k>s.day+6||!p||!Object.prototype.hasOwnProperty.call(focus,p.id))delete s.agenda.pins[k];
   }
   return s.agenda;
 }
 function pin(s,day,id){
   if(!int(day)||day<s.day||day>s.day+6||!Object.prototype.hasOwnProperty.call(focus,id))return false;
   const a=init(s);
   if(a.pins[day]?.id===id&&!a.pins[day].done)delete a.pins[day];
   else a.pins[day]={id,done:false};
   return true;
 }
 function mark(s,action){
   const p=init(s).pins[s.day];
   if(!p||p.done||typeof action!=="string")return false;
   if(!focus[p.id].accept.some(k=>k===action||action.startsWith(k+":")))return false;
   p.done=true;return true;
 }
 function upcoming(s,{money=[],extra=[],shiftNames=[]}={}){
   const a=init(s), days=Array.from({length:7},(_,i)=>({day:s.day+i,events:[],pin:null})), seen=new Set();
   function add(day,kind,label,detail="",route=""){
     if(!int(day)||day<s.day||day>s.day+6||typeof label!=="string")return;
     const key=JSON.stringify([day,kind,label,detail,route]);
     if(seen.has(key))return;
     seen.add(key);days[day-s.day].events.push({kind,label,detail,...(route?{route}:{})});
   }
   for(const project of [s.project,s.parked]){
     if(!project||!project.deadline)continue;
     add(project.deadline,"deadline",project.name||"Заказ","Срок сдачи");
   }
   for(const o of s.market?.offers||[])add(o.expires,"offer","Ответить на предложение","Биржа");
   for(const x of money){
     if(!Number.isSafeInteger(x.amount)||x.amount===0)continue;
     add(x.day,x.amount<0?"expense":"income",x.label,(x.amount<0?"−":"+")+Math.abs(x.amount).toLocaleString("ru-RU")+" ₽",x.rent?"rent":"");
   }
   const shift=shiftNames[s.worklife?.regular];
   for(const d of days){
     const idx=(d.day-1)%7;
     if(shift&&[0,2,4].includes(idx)&&(d.day!==s.day||s.shiftDay!==s.day))add(d.day,"shift",shift,"Рабочий график");
     if(a.pins[d.day]){
       const {id,done}=a.pins[d.day];d.pin={id,done:done===true,label:focus[id].label};
     }
   }
   for(const p of Object.values(s.pay?.pending||{}))if(p)add(p.day,"arrival",p.name||"Заказанный ИИ","Ожидается активация");
   for(const x of extra)add(x.day,x.kind||"deadline",x.label,x.detail||"",x.route||"");
   const priority=["deadline","offer","expense","income","shift","arrival"];
   for(const d of days)d.events.sort((a,b)=>priority.indexOf(a.kind)-priority.indexOf(b.kind)||a.label.localeCompare(b.label,"ru"));
   return days;
 }
 const choices=()=>Object.entries(focus).map(([id,x])=>({id,label:x.label}));
 return {init,pin,mark,upcoming,choices};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeAgenda;
