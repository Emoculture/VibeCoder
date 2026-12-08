"use strict";
const assert=require("node:assert/strict");
const incident=require("./assets/incidentlab");
const app=(name="Трекер задач",x={})=>({name,rate:300,biz:{start:3,seed:0,users:50,visits:55,trust:67,...x}});
const save=(props={})=>({day:12,money:650,energy:3,rep:4,releases:[app()],...props});

{
 const s=save({day:11});
 assert.equal(incident.summary(s),null);
 assert.deepEqual(incident.upcoming(s),[]);
 assert.deepEqual(incident.history(s),[]);
 assert.equal(incident.next(s).message,"");
 s.day=12;
 assert.match(incident.next(s).message,/хостинг-провайдера/);
 assert.deepEqual(incident.next(s),{message:"",effect:null}); // idempotent while active
 assert.equal(incident.summary(s).due,14);
 assert.deepEqual(incident.upcoming(s).map(x=>[x.day,x.kind,x.amount]),[[13,"hosting-incident",0]]);
 assert.equal(s.releases[0].incidentLabSeen,true);
 const reload=JSON.parse(JSON.stringify(s));
 assert.deepEqual(incident.summary(reload),incident.summary(s));
 assert.equal(incident.next(reload).message,"");
 const before=JSON.stringify(s.releases);
 s.day=13;
 assert.equal(incident.next(s).effect,null);
 s.day=14;
 assert.equal(incident.act(s,"self").ok,false);
 const natural=incident.next(s);
 assert.match(natural.message,/восстановился сам/);
 assert.deepEqual(natural.effect,{index:0,name:"Трекер задач",usersLost:5,trustLost:7});
 assert.equal(incident.next(s).effect,null);
 assert.equal(incident.summary(s),null);
 assert.equal(incident.history(s,0)[0].method,"natural");
 assert.deepEqual(incident.history(s,1),[]);
 s.day=45;
 assert.equal(incident.next(s).message,"");
 assert.equal(JSON.stringify(s.releases),before); // state marker only; no direct analytics, revenue or wallet change
 assert.equal(s.money,650);
 assert.equal(s.energy,3);
 assert.equal(s.rep,4);
}
{
 const s=save({releases:[app("Зрелый"),app("Другой")]});
 incident.next(s);
 const old=incident.summary(s);
 assert.equal(old.index,0);
 s.energy=1;s.money=649;s.day++;
 assert.equal(incident.act(s,"self").ok,false);
 assert.equal(incident.act(s,"managed").ok,false);
 assert.equal(incident.act(s,"unrelated").ok,false);
 assert.equal(incident.summary(s).index,0);
 s.energy=2;
 const self=incident.act(s,"self");
 assert.equal(self.ok,true);
 assert.equal(self.effect.usersLost,1);
 assert.equal(self.effect.trustLost,2);
 assert.equal(incident.act(s,"self").ok,false);
 assert.equal(s.energy,2);
 assert.equal(s.money,649);
 s.day=16;
 assert.equal(incident.next(s).effect,null);
 assert.equal(incident.summary(s),null);
 s.day=17;
 assert.match(incident.next(s).message,/Другой/);
 assert.equal(incident.summary(s).index,1);
 s.money=650;
 const managed=incident.act(s,"managed");
 assert.equal(managed.ok,true);
 assert.equal(managed.effect.usersLost,1);
 assert.equal(managed.effect.trustLost,1);
 assert.equal(s.money,650); // caller settles the charge
 assert.deepEqual(incident.history(s).map(x=>x.method),["managed","self"]);
}
{
 const s=save({releases:[
   {name:"Старый формат",rate:210},
   app("Дни",{start:10}),
   app("Пользователи",{users:24}),
   app("Трафик",{visits:24}),
   app("Другой сбой")
 ],life:{events:[{name:"Другой сбой",kind:"viral"}]}});
 assert.equal(incident.next(s).message,"");
 assert.equal(incident.act(s,"self").ok,false);
 assert.equal(s.releases.some(x=>x.incidentLabSeen),false);
 s.day=13;s.life.events=[];
 assert.match(incident.next(s).message,/Другой сбой/);
 // A viral incident that appears later takes precedence and avoids double penalty.
 s.day=14;s.life.events=[{name:"Другой сбой",kind:"viral"}];
 assert.equal(incident.summary(s),null);
 assert.equal(incident.next(s).effect,null);
 assert.equal(incident.history(s).length,0);
}
{
 const s=save({releases:[app("Большой",{start:1,seed:3,users:50000,visits:450,trust:17})],incidentLab:{lastDay:-1,active:{bad:true}}});
 incident.next(s);
 s.day=14;
 const {effect}=incident.next(s);
 assert.equal(effect.usersLost,12);
 assert.equal(effect.trustLost,2);
}
console.log("Passed: fictional hosting trigger, age/traffic gates, deduped settlement, capped outcomes, migration, viral exclusion and caller-owned funds.");
