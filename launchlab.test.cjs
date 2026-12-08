"use strict";
const assert=require("node:assert/strict");
const beta=require("./assets/launchlab.js");
const app=(values={})=>({kind:"app",name:"Трекер задач",progress:19,goal:19,bugs:2,...values});
const save=(values={})=>({day:7,money:300,energy:6,project:app(),parked:null,...values});

{
 const s=save();
 const snapshot=JSON.stringify(s);
 assert.equal(beta.summary(s).status,"unopened");
 assert.deepEqual(beta.upcoming(s),[]);
 assert.equal(beta.consume(s),null);
 assert.equal(JSON.stringify(s),snapshot);
 assert.equal(beta.summary(save({project:app({kind:"demo"})})),null);
 for(const x of [save({money:279}),save({energy:0}),save({project:app({progress:13})}),save({project:app({kind:"job"})})]){
   assert.equal(beta.act(x,"start").ok,false);
 }
}
{
 const s=save();
 assert(beta.act(s,"start").ok);
 assert.equal(s.money,20);
 assert.equal(s.energy,5);
 assert.equal(beta.summary(s).status,"testing");
 assert.deepEqual(beta.summary(s).reports,[]);
 assert.equal(beta.act(s,"start").ok,false);
 assert.equal(beta.act(s,"resolve").ok,false);
 assert.equal(beta.consume(s),null);
 assert.deepEqual(beta.upcoming(s).map(x=>[x.day,x.kind,x.amount]),[[9,"beta-feedback",0]]);
 s.day=8;
 assert.equal(beta.next(s),"");
 s.parked=s.project;s.project={kind:"job",name:"Заказ"};
 s.day=9;
 assert.match(beta.next(s),/отложенном проекте/);
 assert.equal(beta.next(s),"");
 assert.deepEqual(beta.upcoming(s),[]);
 const parked=beta.summary(s,s.parked);
 assert.equal(parked.status,"feedback");
 assert.equal(parked.hotspot,"Быстрое добавление задачи");
 assert.deepEqual(parked.reports.map(r=>r.actionable),[true,false]);
 assert(!parked.reports.some(r=>!r.by||!r.text));
 assert.equal(beta.act(s,"resolve").ok,false);
 [s.project,s.parked]=[s.parked,s.project];
 const continued=JSON.parse(JSON.stringify(s));
 assert.deepEqual(beta.summary(continued),beta.summary(s));
 assert.equal(beta.next(continued),"");
 assert.equal(beta.consume(s),null);
 s.energy=1;
 assert.equal(beta.act(s,"resolve").ok,false);
 s.energy=3;
 assert(beta.act(s,"resolve").ok);
 assert.equal(beta.summary(s).status,"resolved");
 assert.equal(s.money,20);
 assert.equal(s.energy,1);
 assert.equal(s.project.bugs,1);
 assert.equal(beta.act(s,"resolve").ok,false);
 assert.deepEqual(beta.consume(s),{usersPct:.16,quality:4,trust:5});
 assert.equal(beta.summary(s).status,"released");
 assert.equal(beta.consume(s),null);
 assert.equal(beta.consume(JSON.parse(JSON.stringify(s))),null);
}
{
 const s=save({money:1500,project:app({bugs:0}),parked:app({name:"Редактор коротких видео"})});
 assert(beta.act(s,"start").ok);
 [s.project,s.parked]=[s.parked,s.project];
 s.day++;
 assert(beta.act(s,"start").ok);
 assert.deepEqual(beta.upcoming(s).map(x=>x.day),[9,10]);
 s.day=10;
 assert.match(beta.next(s),/Редактор коротких видео.*Трекер задач/);
 assert.equal(beta.summary(s).hotspot,"Возврат к черновику");
 assert.notDeepEqual(beta.summary(s).reports,beta.summary(s,s.parked).reports);
 assert(beta.act(s,"resolve").ok);
 assert.equal(beta.consume(s,s.parked),null);
 assert(beta.consume(s));
}
{
 const s=save({project:app({beta:{version:0,started:2,fixed:true}})});
 assert.equal(beta.summary(s).status,"unopened");
 assert.equal(beta.consume(s),null);
 assert(beta.act(s,"start").ok);
 s.day=9;
 assert(beta.act(s,"resolve").ok);
 assert.equal(beta.next(s),""); // no old reports requeued if action happened first
}
console.log("Passed: optional launch beta, dated and product-specific feedback, parked projects, saves, cost and one-time launch bonus.");
