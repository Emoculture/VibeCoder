"use strict";

// Fictional hosting-provider incidents. Wallet, calendar and product metrics are owned by the caller.
const VibeIncidentLab=(()=>{
 const ENERGY=2, COST=650, WAIT=2, COOL_DOWN=4, MIN_DAY=12, MIN_USERS=25, MIN_VISITS=25;
 const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
 const whole=n=>Number.isSafeInteger(n)&&n>=0;
 const day=s=>whole(s.day)&&s.day>0?s.day:1;
 const empty=()=>({message:"",effect:null});
 const releases=s=>Array.isArray(s.releases)?s.releases:[];
 const sameProduct=(r,x)=>r?.name===x.name&&object(r.biz);
 const valid=x=>object(x)&&whole(x.index)&&typeof x.name==="string"&&x.name.length>0&&whole(x.opened)&&x.opened>=MIN_DAY;
 const viral=(s,name)=>Array.isArray(s.life?.events)&&s.life.events.some(e=>e?.kind==="viral"&&e.name===name);
 function init(s){
   if(!object(s.incidentLab))s.incidentLab={};
   const l=s.incidentLab;
   if(!whole(l.lastDay))l.lastDay=0;
   if(!whole(l.resume))l.resume=0;
   if(!valid(l.active))l.active=null;
   if(!Array.isArray(l.history))l.history=[];
   return l;
 }
 function target(s,x){
   const rs=releases(s);
   const index=sameProduct(rs[x.index],x)?x.index:rs.findIndex(r=>sameProduct(r,x));
   return index<0?null:{index,r:rs[index]};
 }
 const enough=(n,cost)=>Number.isFinite(n)&&n>=cost;
 function summary(s){
   const x=s.incidentLab?.active;
   if(!valid(x))return null;
   const t=target(s,x),due=x.opened+WAIT;
   if(!t||day(s)<x.opened||day(s)>=due||viral(s,x.name))return null;
   return {index:t.index,name:x.name,opened:x.opened,due,selfEnergy:ENERGY,managedCost:COST,
     canSelf:enough(s.energy,ENERGY),canManaged:enough(s.money,COST),
     detail:"Хостинг отвечает с перебоями: часть пользователей не может открыть приложение. До восстановления провайдера можно временно перейти на резерв."};
 }
 function history(s,index=null){
   const h=s.incidentLab?.history;
   if(!Array.isArray(h))return [];
   return h.filter(x=>valid(x)&&(index===null||x.index===index)).slice(0,6).map(x=>({...x}));
 }
 function finish(s,l,t,method){
   const x=l.active,d=day(s);
   let effect=null;
   if(t&&method!=="superseded"){
     const [pct,cap,trust]=method==="self"?[.02,4,2]:method==="managed"?[.006,1,1]:[.09,12,7];
     const users=whole(t.r.biz.users)?t.r.biz.users:0;
     const usersLost=Math.min(users,cap,users?Math.max(1,Math.round(users*pct)):0);
     const trustLost=whole(t.r.biz.trust)?Math.min(trust,Math.max(0,t.r.biz.trust-15)):0;
     effect={index:t.index,name:x.name,usersLost,trustLost};
     l.history=[{...x,...effect,closed:d,method},...history(s)].slice(0,6);
   }
   l.resume=d+COOL_DOWN;l.active=null;
   return effect;
 }
 function next(s){
   const l=init(s),d=day(s);
   if(l.lastDay>=d)return empty();
   l.lastDay=d;
   if(l.active){
     const x=l.active,t=target(s,x);
     if(!t||viral(s,x.name)){finish(s,l,t,"superseded");return empty();}
     if(d<x.opened+WAIT)return empty();
     const effect=finish(s,l,t,"natural");
     return {message:"Хостинг «"+x.name+"» восстановился сам. Из-за простоя часть пользователей ушла.",effect};
   }
   if(d<MIN_DAY||d<l.resume)return empty();
   const rs=releases(s);
   const index=rs.findIndex(r=>{
     const b=r?.biz;
     if(!object(b)||typeof r.name!=="string"||!r.name||r.incidentLabSeen===true||viral(s,r.name))return false;
     // Every qualifying product gets one reproducible provider incident, at a slightly different age.
     const minAge=8+(whole(b.seed)?b.seed%4:0);
     return whole(b.start)&&b.start>0&&d-b.start>=minAge&&whole(b.users)&&b.users>=MIN_USERS&&whole(b.visits)&&b.visits>=MIN_VISITS;
   });
   if(index<0)return empty();
   const r=rs[index];
   r.incidentLabSeen=true;l.active={index,name:r.name,opened:d};
   return {message:"«"+r.name+"»: сбой у хостинг-провайдера. Можно переключиться на резерв или дождаться восстановления.",effect:null};
 }
 function act(s,what){
   const v=summary(s),no=message=>({ok:false,message,effect:null});
   if(!v)return no("Сейчас нет активного сбоя хостинга.");
   if(what!=="self"&&what!=="managed")return no("Такого действия нет.");
   if(what==="self"&&!v.canSelf)return no("Для переключения на резерв нужно 2 энергии.");
   if(what==="managed"&&!v.canManaged)return no("Для срочной поддержки нужно 650 ₽.");
   const l=init(s),effect=finish(s,l,target(s,l.active),what);
   return {ok:true,effect,message:what==="self"?"Резерв включён, приложение снова открывается.":"Срочная поддержка переключила приложение на резерв."};
 }
 function upcoming(s){
   const x=summary(s);
   return x?[{id:"hosting-incident:"+x.index+":"+x.opened,day:x.due-1,label:"Последний день переключить хостинг · "+x.name,
     detail:"Провайдер восстановится в день "+x.due+". Если ждать, часть пользователей уйдёт.",amount:0,kind:"hosting-incident",route:"hosting:"+x.index}]:[];
 }
 return {next,summary,act,upcoming,history};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeIncidentLab;
