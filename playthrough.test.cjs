const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const names=[...fs.readFileSync(__dirname+"/assets/index.html","utf8").matchAll(/<script src="([a-z]+\.js)"><\/script>/g)]
  .map(m=>m[1]).filter(x=>!["room.js","pocket.js","sound.js"].includes(x));
const memory={};
const doc={getElementById:()=>({}),querySelectorAll:()=>[],addEventListener(){}};
const ctx=vm.createContext({localStorage:{getItem:k=>memory[k],setItem:(k,v)=>memory[k]=v},document:doc,window:{scrollTo(){}},console});
const run=code=>vm.runInContext(code,ctx);
run(names.map(p=>fs.readFileSync(__dirname+"/assets/"+p,"utf8")).join("\n"));
const action=id=>run("action("+JSON.stringify(id)+")"), state=()=>JSON.parse(memory["vibecoder-0.1-save"]||run("JSON.stringify(s)"));
let stats={worked:0,slept:0,patches:0,contracts:0,personal:0,invoices:0,collected:false}, stable=[];
function usable(id){return run("VibeDay.check(s,"+JSON.stringify(run("timeId("+JSON.stringify(id)+")"))+").ok");}
function mode(){
 const s=state();
 if(s.day===1&&!s.project&&!s.repo.length){action("demo:0");return;}
 if(s.project)return;
 if(!s.done&&s.market.offers.length){action("job:"+s.market.offers[0].id);return;}
 if(s.rep>=2&&!s.releases.some(r=>r.name==="Трекер задач")){action("app:0");return;}
 if(s.rep>=1&&!s.releases.some(r=>r.name==="Пакет шаблонов для сайтов")){action("app:3");return;}
 if(s.market.offers.length&&s.done<4){action("job:"+s.market.offers[0].id);return;}
}
function project(){
 for(let n=0;n<16;n++){
   const s=state(),p=s.project;if(!p)return;
   if(p.revision){action("client:decline");continue;}
   if(p.progress>=p.goal){
     if(p.bugs&&s.energy>0&&usable("qa")){action("qa");stats.patches++;continue;}
     if(!p.bugs&&usable("ship")){action("ship");return;}
   }else if(s.energy>0&&s.tokens>0&&usable("code")){action("code");continue;}
   else if(s.energy>=2&&usable("manual")){action("manual");continue;}
   if(!run("VibeLife.summary(s).rested")&&usable("rest")){action("rest");continue;}
   return;
 }
 throw new Error("Player should finish or end day after finite actions");
}
for(let day=1;day<=45;day++){
 const before=state(), spendable=before.money;
 if(day===1){action("shift:0");stats.worked++;}
 if(before.rentDue-day<=1&&(spendable+(before.budget?.rent||0))>=5400)action("rent");
 mode();project();
 const p=state();
 for(let i=0;i<p.repo.length;i++)if(!p.repo[i].day)action("post:"+i);
 if(!p.market.listed&&run("eligible()"))action("list");
 if(p.life.events.length){const eid=p.life.events[0].kind;action(eid==="viral"?"incident:pause":"incident:patch");}
 if(p.energy>=3&&p.shiftDay!==day&&usable("shift:0")&&(p.money<8500||day%4===0)){
   action("shift:0");stats.worked++;
 }
 if(p.worklife.experience[0]>=3&&p.worklife.regular<0)action("contract:0");
 const e=run("JSON.stringify(VibeHome.get(s,VibeDay.summary(s).minutesLeft))");
 if(e!=="null"){const options=JSON.parse(e).options.filter(o=>!o.disabled);if(options.length){action("home:"+options[0].id);stats.personal++;}}
 if(state().money>=3800&&day%4===1)action("envelope:rent:500");
 if(state().career.invoices.length)stats.invoices++;
 if(state().life.ledger.some(x=>x.category==="invoice"))stats.collected=true;
 const h=state();
 if(day%7===0)stable.push({day,money:h.money,app:h.releases.length,done:h.done,weather:run("VibeDay.summary(s).weatherLabel")});
 assert(h.money>=0&&h.energy>=0&&h.calendar.clock<=1620);
 assert.equal(h.day,day);
 action("next");stats.slept++;
}
const final=state();
assert(final.releases.length>=2,"a careful beginner should ship two products");
assert(final.done>=2&&stats.invoices>0,"should obtain and collect delayed client invoices");
assert.equal(final.arrears,0,"a careful beginner should afford first month's rent");
assert(stats.worked>=3&&stats.personal>=4&&stats.patches>=4);
assert(final.life.ledger.some(x=>x.category==="product"),"product cash flow recorded");
assert(stats.collected,"client cash collection recorded");
console.log("Passed: 45 games days from scratch, "+final.done+" client orders, "+final.releases.length+" products, "+stats.worked+" shifts, "+stats.personal+" personal events, rent, wages and cashflow.");
console.log(JSON.stringify(stable));
