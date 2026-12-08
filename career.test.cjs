const assert=require("node:assert/strict"), C=require("./assets/career.js");
const s={day:5,money:25000,tier:0,rep:3,done:1,energy:6,shiftDay:5,repo:[],releases:[],market:{next:12},life:{fatigue:3}};
for (const id of ["chair","monitor","tools","laptop"]) assert(C.buy(s,id).ok);
assert(!C.buy(s,"chair").ok);
assert.equal(C.energy(s,"manual",16),1);
C.effort(s,"manual",1);assert.equal(s.life.fatigue,2);assert.equal(C.energy(s,"manual",23),2);
C.effort(s,"qa",1);assert.equal(s.life.fatigue,2);
assert.equal(C.quality(s,"manual"),1);assert.equal(C.quality(s,"qa"),2);
for(const [choice,day,pay,bonus] of [["decline",8,3000,0],["negotiate",9,3810,0],["gift",8,3000,1]]){
 const p={kind:"job", name:"Лендинг", pay:3000, goal:12, progress:5, deadline:8, bugs:0};
 s.project=p;C.accept(s,{job:0,id:2},p);C.tick(s,p);
 assert(C.event(s));assert(C.choose(s,choice).ok);assert(!C.event(s));C.tick(s,p);assert(!C.event(s));
 assert.equal(p.deadline,day);assert.equal(p.pay,pay);
 assert.equal(p.goal,choice==="decline"?12:15);
 const was=s.rep;C.finalize(s,p);assert.equal(s.rep,was+bonus);
 const i=C.invoice(s,p,p.pay);assert.equal(i.due,7);assert.equal(C.settle(s).length,0);
 if(choice==="gift") { const m=s.money;assert(C.cashNow(s,i.id).ok);assert.equal(s.money,m+2700); }
}
s.day=7;assert.equal(C.settle(s).length,2);
assert(C.accomplishments(s).includes("Это не входило в смету"));assert.equal(C.accomplishments(s).length,0);
assert(C.summary(JSON.parse(JSON.stringify(s))).gear.every(x=>x.owned));
assert.equal(C.invoice({day:1},{kind:"job",terms:0},1200),null);
console.log("Passed: used-equipment effects, three scope paths, invoices, verified career milestones and saved state.");
