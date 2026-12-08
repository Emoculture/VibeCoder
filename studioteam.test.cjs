"use strict";
const assert=require("node:assert/strict");
const team=require("./assets/studioteam.js");
const biz=require("./assets/business.js");
const calendar=require("./assets/day.js");
const clone=x=>JSON.parse(JSON.stringify(x));
function save({products=2,done=2,...patch}={}){
 const s={day:48,money:6600,energy:6,tier:1,done,rep:13,won:products>=2,
   releases:["Трекер задач","Планировщик для студий"].slice(0,products).map((name,i)=>({name,rate:i?1080:350})),
   repo:[],...patch};biz.init(s);calendar.init(s);return s;
}
const commission=(s,scope,person,index=0,left=Infinity)=>team.act(s,{type:"hire",index,scope,person},left);
const doIt=(s,type,left=Infinity)=>team.act(s,{type},left);
const tick=s=>{s.day++;s.energy=7;biz.next(s);calendar.next(s);return team.next(s);};
const bid=(s,brief,worker,i=0)=>team.summary(s,i).scopes.find(x=>x.id===brief).bids.find(x=>x.person===worker);
function rejected(s,cmd){
 team.init(s);const before=clone(s),res=cmd();assert.equal(res.ok,false);assert.equal(res.minutes,0);assert.deepEqual(s,before);
}
{
 const s=save({products:0,done:12,won:false});
 assert.equal(team.summary(s).unlocked,false);assert.equal(team.summary(s).product,null);
 rejected(s,()=>commission(s,"entry","vera"));assert.deepEqual(team.upcoming(s),[]);
 for(const partial of [{products:1,done:0},{products:1,done:1}]){
   const f=save(partial);assert(!team.summary(f).unlocked);rejected(f,()=>commission(f,"quality","ilya"));
 }
 assert(team.summary(save({products:1,done:2})).unlocked);
 assert(team.summary(save({products:2,done:0})).unlocked);
 const old04=save(),oldCopy=clone(old04);
 const a=team.summary(old04),copy=clone(old04);assert.equal(a.active,null);assert.equal(a.completed,0);
 assert.equal(a.scopes.length,3);assert.equal(a.scopes[0].bids.length,3);assert.equal(a.contacts.length,3);
 assert(!a.contacts.some(c=>c.returning));assert.deepEqual(team.init(old04),team.init(copy));
 const {studioTeam,...except}=old04;assert.deepEqual(except,oldCopy);
}
{
 const s=save();
 for(const a of [null,12,{}, {type:"hire",index:2,scope:"help",person:"vera"},{type:"hire",index:0,scope:"__proto__",person:"vera"},{type:"hire",index:"0",scope:"help",person:"vera"},{type:"hire",index:0,scope:"help",person:"toString"}])rejected(s,()=>team.act(s,a));
 for(const k of ["energy","money"]){const q=save({[k]:0});rejected(q,()=>commission(q,"entry","vera"));}
 rejected(s,()=>commission(s,"entry","vera",0,34));
 const quote=bid(s,"entry","vera");assert.equal(quote.coverage,3);assert.equal(quote.days,2);assert.equal(quote.fee,1680);
 assert.match(team.summary(s,0,20).scopes[0].bids[0].reason,/35/);
 const request=commission(s,"entry","vera",0,35);assert(request.ok);assert.equal(request.minutes,35);
 assert.equal(s.money,4920);assert.equal(s.energy,5);const active=team.summary(s).active;
 assert.equal(active.fee,1680);assert.equal(active.due,50);assert.equal(active.stage,"working");assert.equal(active.revisionBy,null);
 assert(active.checks.every(c=>c.passed===null));
 assert.deepEqual(team.summary(clone(s)),team.summary(s));
 rejected(s,()=>commission(s,"entry","vera",1));rejected(s,()=>doIt(s,"review"));
 rejected(s,()=>doIt(s,"accept"));rejected(s,()=>team.act(s,{type:"cancel",id:9}));
 assert.deepEqual(team.upcoming(s).map(e=>[e.day,e.kind,e.amount]),[[50,"team",0]]);
 tick(s);assert.equal(team.summary(s).active.stage,"working");
 const due=tick(s);assert.match(due,/Вера/);assert.equal(team.next(s),"");assert.equal(team.summary(s,1).active.product,"Трекер задач");
 assert.equal(team.summary(s).active.stage,"submitted");assert.equal(team.summary(s).active.actions.find(x=>x.type==="review").minutes,45);
 rejected(s,()=>doIt(s,"review",44));const preCash=s.money,preEnergy=s.energy;
 assert(doIt(s,"review",45).ok);assert.equal(s.energy,preEnergy-1);assert.equal(s.money,preCash);
 assert(team.summary(s).active.checks.every(x=>x.passed));rejected(s,()=>doIt(s,"review"));rejected(s,()=>doIt(s,"revise"));rejected(s,()=>doIt(s,"accept",19));
 // Changing product order during an outstanding brief must not transfer its benefit.
 s.releases.reverse();const accepted=doIt(s,"accept",20);assert(accepted.ok);assert.equal(accepted.minutes,20);
 assert.equal(s.releases[0].studioUpgrades,undefined);assert.equal(s.releases[1].studioUpgrades.entry.coverage,3);
 assert.equal(team.summary(s,0).completed,1);assert.equal(team.summary(s,0).active,null);assert.deepEqual(team.upcoming(s),[]);
 rejected(s,()=>doIt(s,"accept"));rejected(s,()=>commission(s,"entry","nika",1));
 assert.equal(bid(s,"entry","vera").fee,1510);assert.equal(bid(s,"entry","nika").fee,1300);
 assert(team.summary(s).history[0].personName.includes("Вера"));assert.equal(team.summary(s).history[0].outcome,"accepted");
}
{
 // Budget contractor; handoff is a work product rather than a money or progress button.
 const s=save(),q=bid(s,"quality","nika");assert.equal(q.days,1);assert.equal(q.coverage,1);
 const quality=s.releases[0].biz.quality,wallet=s.money;
 assert(commission(s,"quality","nika").ok);s.day=49; // act works even without a separate notification call
 assert.deepEqual(team.upcoming(s).map(x=>x.day),[49,51]);
 assert(doIt(s,"review").ok);assert.deepEqual(team.summary(s).active.checks.map(x=>x.passed),[true,false,false]);
 const revised=clone(s),partial=clone(s),late=clone(s);
 assert(doIt(partial,"accept").ok);assert.equal(partial.releases[0].biz.quality,quality+3);
 assert(!team.summary(partial).contacts.find(c=>c.id==="nika").returning);
 assert.equal(team.next(partial),"");assert.equal(partial.money,wallet-q.fee);
 late.day=52;rejected(late,()=>doIt(late,"revise"));assert(doIt(late,"accept").ok);
 revised.day=51;rejected(revised,()=>doIt(revised,"revise",24));assert(doIt(revised,"revise",25).ok);
 assert.equal(team.summary(revised).active.stage,"working");assert.equal(team.summary(revised).active.due,53);
 assert.equal(team.summary(revised).active.revisionBy,null);rejected(revised,()=>doIt(revised,"accept"));
 revised.day=53;assert.match(team.next(revised),/Ника/);assert.equal(doIt(revised,"review").minutes,30);
 assert(team.summary(revised).active.checks.every(c=>c.passed));rejected(revised,()=>doIt(revised,"revise"));
 assert(doIt(revised,"accept").ok);assert.equal(revised.releases[0].biz.quality,quality+9);
 assert.equal(revised.money,wallet-q.fee);assert.equal(team.summary(revised).completed,1);
}
{
 for(const [elapsed,refund] of [[0,840],[1,840],[2,0],[12,0]]){
   const s=save();const fee=bid(s,"entry","vera").fee;
   assert(commission(s,"entry","vera").ok);s.day+=elapsed;assert(doIt(s,"cancel").ok);assert.equal(s.money,6600-fee+refund);
   assert.equal(team.summary(s).history[0].outcome,"cancelled");assert.equal(team.summary(s).completed,0);
   rejected(s,()=>doIt(s,"cancel"));assert(commission(s,"entry","vera").ok);
 }
 const s=save();commission(s,"entry","vera");s.releases.shift();const b=s.money;
 assert.match(team.next(s),/больше нет/);assert.equal(s.money,b);assert.equal(team.summary(s).active,null);
 assert.equal(team.summary(s).history[0].outcome,"archived");
}
{
 // Real business/cost-of-life owners remain unaffected by missed ticks or bad snapshots.
 const s=save(),r=s.releases[0],m=r.biz;
 r.studioUpgrades={entry:{installed:48,last:48,coverage:3},help:{installed:48,last:48,coverage:2},quality:{installed:48,last:48,coverage:1}};
 s.day=52;m.users=30;m.base=20;m.visits=12;m.joins=11;m.tickets=9;
 m.history=[{day:52,users:30,joins:11}];
 team.next(s);assert.equal(m.users,31);assert.equal(m.joins,12);assert.equal(m.tickets,7);
 assert.deepEqual(m.history[0],{day:52,users:31,joins:12});
 const after=clone(s);team.next(s);assert.deepEqual(s,after);
 s.day=120;m.users=104;m.visits=50;m.joins=20;m.tickets=8;
 team.next(s);assert.equal(m.users,104);assert.equal(m.tickets,5); // missed intervals not replayed for free
 s.day=124;m.users=103;m.visits=m.joins=0;m.tickets=0;team.next(s);assert.equal(m.users,103);assert.equal(m.tickets,0);
 const old=save({studioTeam:{serial:"bad",active:{product:"?"},history:[null,1],regulars:[]}});team.init(old);
 assert.deepEqual(old.studioTeam,{serial:0,active:null,history:[],regulars:{},version:1});
}
{
 // Full post-win 0.4 save -> UI-like timing + all six distinct scopes -> persist/reload.
 let s=save({products:2,done:0,money:90000});const initial=clone(s),events=[];
 for(const index of [0,1])for(const scope of ["entry","help","quality"]){
   const use=(type,extra={})=>{
     const day=calendar.summary(s),before=s.energy;const r=team.act(s,{type,...extra},day.minutesLeft);
     assert(r.ok,r.message);assert(s.energy>=0&&s.energy<before);
     const z=calendar.elapse(s,r.label,r.minutes);assert(z.ok);events.push(z.cost);
     s=clone(s); // every step is safe to resume
   };
   use("hire",{index,scope,person:"vera"});assert.equal(team.summary(s).active.stage,"working");
   while(team.summary(s).active.stage==="working")tick(s);use("review");
   if(team.summary(s).active.coverage<3){use("revise");while(team.summary(s).active.stage==="working")tick(s);use("review");}
   use("accept");while(s.energy<4)tick(s);
 }
 assert.equal(team.summary(s).completed,6);assert.equal(team.summary(s).history.length,6);
 assert.equal(s.won,initial.won);assert.equal(s.done,0);assert.equal(s.releases.length,2);
 assert.equal(s.project,undefined);assert(events.includes(35)&&events.includes(45)&&events.includes(30));
 assert.equal(team.summary(s).contacts.filter(x=>x.returning).length,1);
 assert(team.summary(s).scopes.every(x=>x.installed.coverage===3&&x.bids.every(y=>!y.canHire)));
 for(let i=0;i<180;i++)tick(s);
 assert(s.releases.every(r=>Number.isSafeInteger(r.biz.users)&&r.biz.users>=0&&r.biz.tickets>=0&&r.biz.tickets<=40));
 assert.deepEqual(team.summary(s),team.summary(clone(s)));
}
console.log("Passed: studio mentorship/contractor scope, specialist offers, save migration, calendar & energy, revision/acceptance, cancellation, per-product capped effects, full six-brief post-win playthrough + 180 days.");
