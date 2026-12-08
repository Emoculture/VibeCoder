"use strict";
const assert=require("node:assert/strict");
const support=require("./assets/maintenance.js");
const state=()=>({day:10,money:300,energy:6,rep:4,done:7});
const job=(a={})=>({kind:"job",name:"Лендинг для кофейни",clientIndex:0,orderId:1,goal:12,progress:12,bugs:0,pay:2300,deadline:11,...a});

// Old saves and in-flight orders that have no stable offer ID gain no retrospective contracts.
{
 const s=state();
 assert.deepEqual(support.summary(s),{offers:[],active:[],closed:[],limit:2});
 assert.equal(support.onShip(s,job({orderId:undefined})),"");
 assert.deepEqual(support.upcoming(s),[]);
 assert.equal(support.next(s),"");
 assert.equal(s.money,300);
}
{
 const s=state();
 for(const a of [{bugs:1},{progress:11},{revision:{}},{deadline:9},{kind:"demo"},{orderId:0}]){
   assert.equal(support.onShip(s,job(a)),"");
 }
 assert.match(support.onShip(s,job()),/проверки/);
 assert.equal(support.onShip(s,job()),"");
 assert.equal(support.summary(s).offers[0].pay,510);
 assert.deepEqual(support.upcoming(s).map(x=>[x.day,x.kind]),[[13,"support-offer"]]);
 assert(support.act(s,1,"accept").ok);
 assert.equal(support.act(s,1,"accept").ok,false);
 assert.equal(support.onShip(s,job({orderId:2})),""); // same client and a live commitment
 assert.equal(support.act(s,1,"work").ok,false);
 assert.equal(s.money,300);
 assert.deepEqual(support.upcoming(s).map(x=>x.day),[13,18,23]);
 s.day=11;s.energy=1;
 assert.equal(support.summary(s).active[0].canWork,false);
 assert.equal(support.act(s,1,"work").ok,false);
 s.energy=6;
 assert.deepEqual(support.summary(s).active.map(x=>[x.nextDay,x.deadline,x.canWork]),[[11,13,true]]);
 assert.equal(support.act(s,1,"work").amount,510);
 assert.equal(s.energy,4);
 assert.equal(support.act(s,1,"work").ok,false);
 assert.equal(s.money,810);
 const reload=JSON.parse(JSON.stringify(s));
 assert.deepEqual(support.summary(reload),support.summary(s));
 assert.equal(support.onShip(reload,job()),"");
 assert.equal(support.act(reload,1,"work").ok,false);
 for(const day of [18,23]){
   s.day=day;
   assert.equal(support.next(s),"");
   assert.equal(support.act(s,1,"work").amount,510);
   assert.equal(support.act(s,1,"work").ok,false);
 }
 assert.equal(s.money,1830);
 assert.equal(s.energy,0);
 assert.equal(support.summary(s).closed[0].status,"completed");
 assert.deepEqual(support.upcoming(s),[]);
}
{
 const s=state();
 for(let i=1;i<=5;i++)support.onShip(s,job({orderId:i,clientIndex:i}));
 assert.equal(support.summary(s).offers.length,3);
 assert(support.act(s,1,"accept").ok);
 assert(support.act(s,2,"accept").ok);
 assert.equal(support.act(s,3,"accept").ok,false);
 assert(support.act(s,2,"cancel").ok);
 assert.equal(s.rep,4);
 assert(support.act(s,3,"accept").ok);
 assert.equal(support.onShip(s,job({orderId:4,clientIndex:4})),""); // no deferred reroll on the same shipment
 assert.equal(s.money,300); // accept and cancel do not pay
 s.day=13;
 assert(support.act(s,1,"work").ok); // final day still valid
 assert(support.act(s,3,"cancel").ok);
 assert.equal(s.rep,3);
 s.day=19;
 assert.equal(support.act(s,1,"work").ok,false); // cannot catch up after missing window
 assert.match(support.next(s),/Вышел срок/);
 assert.equal(s.rep,2);
 assert.equal(support.next(s),"");
 assert.equal(s.rep,2);
 assert.equal(s.money,810); // keeping only the completed, earned check
 assert.deepEqual(support.upcoming(s),[]);
}
{
 const s=state();
 support.onShip(s,job({orderId:6,clientIndex:5}));
 assert(support.act(s,6,"decline").ok);
 assert.equal(support.onShip(s,job({orderId:6,clientIndex:5})),"");
 support.onShip(s,job({orderId:7,clientIndex:5}));
 s.day=14;
 assert.equal(support.act(s,7,"accept").ok,false);
 assert.match(support.next(s),/закрыл предложение/);
 assert.equal(support.next(s),"");
 assert.equal(s.money,300);
 assert.equal(s.rep,4);
}
console.log("Passed: earned support offers, limits, save migration, payout gates, reload, cancellation and missed deadlines.");
