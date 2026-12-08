"use strict";
const assert=require("node:assert/strict");
const B=require("./assets/business.js"),L=require("./assets/life.js");
function base(rate=350,extra={}){return {day:1,money:3000,energy:6,tier:0,rep:3,repo:[{name:"Трекер",quality:3}],releases:[{name:"Трекер",rate}],...extra};}
function snapshot(s){return JSON.parse(JSON.stringify(s));}
function tick(s,n=1){let last;for(let i=0;i<n;i++){s.day++;s.energy=6+(s.tier||0);last=B.next(s);s.money+=last.net;}return last;}
function rates(s){return s.releases.map(r=>r.rate);}
{
 const s=base(350,{releases:[],day:83});B.init(s);
 assert.equal(B.forecast(s).net,0);assert.equal(B.next(s).net,0);
 assert.equal(B.dashboard(s,0),null);assert.equal(B.act(s,0,"support").ok,false);
 s.releases=[{name:"Бот",rate:670,patched:true}];const old=snapshot(s);B.init(s);
 assert.equal(s.money,old.money);assert.equal(s.day,83);assert.equal(B.next(s).gross,0);
 const d=B.dashboard(s,0);assert.equal(d.priceLabel,"Базовый");assert.equal(d.history.length,0);
 const f=B.forecast(s),v=tick(s);assert.deepEqual([f.net,f.gross,f.hosting],[v.net,v.gross,v.hosting]);
 assert.equal(B.next(s).net,0); // replaying an already settled day cannot credit twice
}
{
 const s=base();B.init(s);const controls=B.dashboard(s,0).actions, c=snapshot(s);
 assert(controls.some(a=>a.id==="price:pro"));assert.deepEqual(B.act(s,100,"campaign").ok,false);assert.deepEqual(s,c);
 const original=B.forecast(s).net;assert(B.act(s,0,"price:pro").ok);
 assert(B.forecast(s).net>original);assert(!B.act(s,0,"price:community").ok);
 tick(s,3);assert(B.act(s,0,"price:community").ok);assert.equal(B.dashboard(s,0).price,"community");
 const low=base(),high=base();B.init(low);B.init(high);B.act(low,0,"price:community");B.act(high,0,"price:pro");
 tick(low,21);tick(high,21);assert(B.dashboard(low,0).users>B.dashboard(high,0).users);
}
{
 const s=base(),untouched=base();B.init(s);B.init(untouched);
 const start=s.money;assert(B.act(s,0,"campaign").ok);assert.equal(s.money,start-480);assert.equal(s.energy,5);
 assert(!B.act(s,0,"campaign").ok);
 tick(s);tick(untouched);assert(B.dashboard(s,0).visits>B.dashboard(untouched,0).visits);
 tick(s,2);assert.equal(B.dashboard(s,0).campaignDays,0);assert(!B.act(s,0,"campaign").ok);
 tick(s,3);assert(B.act(s,0,"campaign").ok);
 const poor=base(350,{money:200});B.init(poor);assert(!B.act(poor,0,"campaign").ok);assert.equal(poor.money,200);
 const tired=base(350,{energy:0});B.init(tired);assert(!B.act(tired,0,"interview").ok);assert(!B.act(tired,0,"support").ok);
 const shop=base();B.init(shop);let before=B.dashboard(shop,0);
 assert(B.act(shop,0,"support").ok);let after=B.dashboard(shop,0);assert(after.tickets<before.tickets&&after.trust>before.trust);
 assert(!B.act(shop,0,"support").ok);assert(B.act(shop,0,"interview").ok);assert(!B.act(shop,0,"interview").ok);
 B.onPatch(shop,0);let q=shop.releases[0].biz.quality;B.onPatch(shop,0);assert.equal(shop.releases[0].biz.quality,q);
}
{
 const s=base();B.init(s);tick(s,5);assert(!B.dashboard(s,0).offer);
 tick(s);let d=B.dashboard(s,0);assert(d.offer);assert.equal(d.offer.deadline,9);
 let expire=snapshot(s), indie=snapshot(s), independent=indie.releases[0].rate;
 assert(B.act(s,0,"partner").ok);assert(!B.act(s,0,"partner").ok);
 assert(B.forecast(s).royalty>0);assert.equal(s.releases[0].rate,350);
 assert(B.act(indie,0,"independent").ok);assert.equal(B.forecast(indie).royalty,0);assert.equal(indie.releases[0].rate,independent);
 assert.equal(B.dashboard(s,0).partnerDays,12);tick(s,11);assert(B.forecast(s).royalty>0);tick(s);assert.equal(B.forecast(s).royalty,0);
 tick(expire,3);assert.equal(B.dashboard(expire,0).offer,null);assert(!B.act(expire,0,"partner").ok);
}
{
 const s=base();B.init(s);L.init(s);L.onShip(s,{kind:"app",name:"Трекер"});tick(s);L.next(s);tick(s);L.next(s);
 const crash=B.forecast(s).gross,rate=s.releases[0].rate;
 assert.equal(rate,175); B.forecast(s);assert.equal(s.releases[0].rate,175);
 assert(L.choose(s,"scale").ok);assert.equal(s.releases[0].rate,438);assert(B.forecast(s).gross>crash*2);
 B.onPatch(s,0);assert.equal(s.releases[0].rate,438); // no legacy recurrence overwritten
}
{
 const full=base(),checkpoint=base();B.init(full);B.init(checkpoint);tick(full,64);tick(checkpoint,33);
 const copy=snapshot(checkpoint);tick(copy,31);assert.deepEqual(copy,full);
 assert.deepEqual(rates(full),[350]);assert(B.dashboard(full,0).history.length<=14);
 assert(B.dashboard(full,0).reviews.length<=5);assert(B.dashboard(full,0).reviews.length>0);
 const d=B.dashboard(full,0);d.history[0].net=1e9;assert.notEqual(B.dashboard(full,0).history[0].net,1e9);
 for(const rate of [0,1,7,210,1080]) {
   const s=base(rate,{money:0});B.init(s);for(let n=0;n<150;n++){
     const v=tick(s);assert(v.hosting<=v.gross&&v.net>=0);assert(Number.isSafeInteger(v.net));assert(s.money>=0);
   }
 }
}
console.log("Passed: migrated products, exact-once revenue / capped hosting, pricing and churn, support & campaigns, editorial deal paths, outage + patch compatibility, deterministic replay, 150-day bounds.");
{
 const s={day:12,releases:[{name:"Тестовый редактор",rate:220}],repo:[{name:"Тестовый редактор",quality:3}]};
 const Biz=require("./assets/business.js");
 Biz.init(s);
 const b=s.releases[0].biz;
 Biz.onBetaLaunch(s,0,{usersPct:100,quality:100,trust:100});
 assert.equal(b.users,b.base+Math.round(b.base*.16));
 assert.equal(b.quality,74);assert.equal(b.trust,72);assert.equal(s.releases[0].rate,220);
 const users=b.users;
 Biz.onBetaLaunch(s,0,{usersPct:.16,quality:4,trust:5});
 assert.equal(b.users,users);
}
