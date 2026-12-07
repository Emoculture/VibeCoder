const assert=require("node:assert/strict");
const life=require("./assets/life.js");
const fresh=()=>({day:1,money:300,energy:6,tier:0,rep:3,releases:[]});
function tick(s,n=1){
 let r;while(n--){s.day++;s.energy=6+s.tier;r=life.next(s);}return r;
}
{
 const s=fresh();
 assert.equal(life.summary(s).foodDue,7);
 assert.equal(life.summary(s).internetDue,32);
 assert.equal(life.rest(s).ok,false);
 tick(s,5);assert.equal(life.summary(s).debt,0);
 assert.match(tick(s),/Продукты/);assert.equal(s.money,300);assert.equal(life.summary(s).debt,life.FOOD_COST);
 s.money+=400;life.record(s,400,"Оплата заказа","client");
 tick(s);
 assert.equal(s.money,300);assert.equal(life.summary(s).debt,life.FOOD_COST-400);
 const rows=life.summary(s).ledger;
 assert.equal(rows[0].category,"food");assert.equal(rows[0].delta,-400);assert.equal(rows[0].balance,300);
 assert.equal(rows[1].category,"client");assert.equal(rows[1].delta,400);
 tick(s,24);assert.equal(s.day,32);assert.equal(life.summary(s).internetDebt,life.INTERNET_COST);
 for(let i=0;i<80;i++)life.record(s,1,"тест");assert.equal(life.summary(s).ledger.length,60);
 const copy=JSON.parse(JSON.stringify(s));assert.deepEqual(life.summary(copy),life.summary(s));
}
{
 const s=fresh();s.tier=1;life.init(s);
 for(let d=0;d<6;d++){
   for(let i=0;i<7;i++)life.effort(s,"code");
   tick(s);
 }
 assert.equal(life.penalty(s),2);assert.equal(s.energy,6);
 s.energy=2;
 assert.equal(life.rest(s).ok,true);assert.equal(s.energy,4);assert.equal(life.penalty(s),1);
 assert.equal(life.rest(s).ok,false);
 tick(s,4);assert.equal(life.penalty(s),0);assert.equal(s.energy,7);
}
function launch(s,cash){
 s.money=cash;life.init(s);s.releases.push({name:"Трекер",rate:400});
 assert.equal(life.onShip(s,{kind:"app",name:"Трекер"}),"");
 tick(s);assert.equal(life.event(s),null);assert.equal(s.releases[0].rate,400);
 assert.match(tick(s),/сервер/);assert.equal(s.releases[0].rate,200);assert.equal(life.event(s).kind,"viral");
}
for(const [option,cash,rate,money,rep,energy,fatigue] of [
 ["scale",2000,500,900,3,6,0],["fix",300,440,300,3,3,3],["pause",300,340,300,2,6,0]
]){
 const s=fresh();launch(s,cash);
 if(cash<1100)assert.equal(life.choose(s,"scale").ok,false);
 assert.equal(life.choose(s,option).ok,true);assert.equal(life.event(s),null);
 assert.equal(s.releases[0].rate,rate);
 assert.equal(s.money,money);assert.equal(s.rep,rep);assert.equal(s.energy,energy);
 assert.equal(life.summary(s).fatigue,fatigue);
 if(option==="scale")assert.equal(life.summary(s).ledger[0].category,"hosting");
}
{
 const s=fresh();launch(s,300);tick(s,4);
 assert.equal(life.event(s),null);assert.equal(s.rep,2);assert.equal(s.releases[0].rate,340);
}
{
 const s=fresh();s.energy=1;
 assert.equal(life.onShip(s,{kind:"job",name:"CRM",bugs:0,pay:5000}),"");
 assert.equal(life.event(s),null);
 assert.match(life.onShip(s,{kind:"job",name:"CRM",bugs:3,pay:5000}),/багов/);
 assert.equal(life.event(s).kind,"incident");
 assert.equal(life.choose(s,"patch").ok,false);assert.equal(life.choose(s,"refund").ok,false);
 assert.equal(life.rest(s).ok,true);
 assert.equal(life.choose(s,"patch").ok,true);assert.equal(s.energy,1);assert.equal(s.rep,4);
 life.onShip(s,{kind:"job",name:"CRM",bugs:3,pay:5000});s.money=1000;
 assert.equal(life.choose(s,"refund").ok,true);assert.equal(s.money,250);assert.equal(s.rep,4);
 assert.equal(life.summary(s).ledger[0].delta,-750);
}
{
 const s={...fresh(),day:71,money:5472};
 assert.equal(life.summary(s).foodDue,77);assert.equal(life.summary(s).internetDue,102);
 tick(s);assert.equal(s.money,5472);
}
console.log("Passed: grace period and living bills, protected budget, ledger and save, escalating fatigue with rest, three viral outage branches + timeout, and distinct client remedies.");
