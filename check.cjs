const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const code=["payments.js","life.js","housing.js","day.js","career.js","business.js","neighborhood.js","ranking.js","worklife.js","budget.js","skills.js","agenda.js","maintenance.js","launchlab.js","workspace.js","incidentlab.js","studioteam.js","releasecycle.js","roadbook.js","handbook.js","game.js"].map(p=>fs.readFileSync(__dirname+"/assets/"+p,"utf8")).join("\n");
function load(old){
 const store=old?{"vibecoder-0.1-save":JSON.stringify(old)}:{};
 const elements={};const drawing={fillRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){}};
 const getElementById=k=>elements[k]||(elements[k]=(k==="room"?{getContext:()=>drawing}:{}));
 const ctx=vm.createContext({localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v},document:{getElementById,querySelectorAll:()=>[],addEventListener(){}},window:{scrollTo(){}},requestAnimationFrame:()=>0});
 const run=x=>vm.runInContext(x,ctx);run(code);
 return {run,elements,act:x=>run("action("+JSON.stringify(x)+")"),state:()=>JSON.parse(run("JSON.stringify(s)"))};
}
const g=load(),{act,state,run}=g;
act("job:1");act("list");assert.equal(state().project,null);assert.equal(state().market.listed,false);
act("shift:0");act("shift:1");assert.equal(state().money,1200);assert.equal(state().energy,3);
function ship(id){
 act(id);assert(state().project);
 for(let i=0;i<30&&state().project.progress<state().project.goal;i++){
    if(state().energy>0&&state().tokens>0)act("code");else act("next");
 }
 while(state().project.bugs){if(state().energy===0)act("next");act("qa");}
 act("ship");assert.equal(state().project,null);
}
ship("demo:0");act("post:0");assert.equal(state().repo[0].stars,3);
act("list");assert(state().market.listed);
act("next");assert.equal(state().market.offers.length,0);
act("next");assert.equal(state().market.offers.length,1);assert(state().repo[0].stars>3);
const id=state().market.offers[0].id;
act("tab:jobs");run("activeChat="+id);
g.elements.chatText={value:"Какой бюджет?"};run("sendChat(false)");
assert.match(state().market.offers[0].chat[2].text,/2.?300/);
g.elements.chatText.value="Тест Gemini";
run('window.VibeGemini={isConfigured:()=>true,reply:(id,prompt)=>{window.savedId=id;window.sent=prompt;}};sendChat(true);');
assert.match(run("window.sent"),/Тест Gemini/);
run('window.vibeGeminiResult(window.savedId,"<b>Ответ</b>",null);');
assert(g.elements.panel.innerHTML.includes('&lt;b&gt;Ответ&lt;/b&gt;'));
ship("job:"+id);
assert(state().money>=3500);assert.equal(state().rep,2);
act("pay:vpn");act("pay:card");assert(state().pay.vpn);assert(state().pay.card);
act("next");act("shift:1");act("pay:convert:1450");act("pay:api:1");
assert.equal(state().licenses[1],undefined);assert.equal(state().pay.api[1],24);
act("plan:1");act("app:0");act("code");assert.equal(state().pay.api[1],23);assert.equal(state().project.progress,8);
act("cancel");act("plan:0");
while(state().money<12000){act("next");act("shift:1");}
act("pay:agent:1");assert(state().pay.pending[1]);act("next");assert.equal(state().licenses[1],undefined);
act("next");assert.equal(state().licenses[1],state().day+31);
assert.equal(state().pay.pending[1],undefined);
while(state().day<32)act("next");
assert.equal(state().arrears,5400);
while(state().money<5400){act("next");act("shift:1");}
act("rent");assert.equal(state().arrears,0);
const end=state().licenses[1];while(state().day<end)act("next");assert.equal(state().licenses[1],undefined);
const old=load({day:3,money:6750,energy:5,tokens:13,rep:4,xp:44,plan:1,until:12,tier:0,project:null,releases:[],done:2});
assert.equal(old.state().money,6750);assert.equal(old.state().licenses[1],12);assert.equal(old.state().tokens,7);
const household=load();
household.run('s.day=24;s.rentDue=31;s.money=7400;s.budget.rent=4150;');
household.act("housing:yard");
assert.equal(household.state().money,6850);
assert.equal(household.state().life.ledger.find(x=>x.category==="housing").delta,-550);
household.run('s.day=62;');
household.act("next");
assert.equal(household.state().arrears,4150);
assert.equal(household.state().rentDue,93);
household.act("rent");
assert.equal(household.state().arrears,0);
assert.equal(household.state().housing.id,"yard");
console.log("Passed: rent arrears and payment, ordinary shift, portfolio/stars, delayed clients, chat/offline + mock Gemini, coding, API-only and 31-day subscription, save migration.");
