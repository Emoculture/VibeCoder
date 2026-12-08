const assert=require("node:assert/strict"),A=require("./assets/agenda.js");
const s={day:8,project:{name:"Лендинг",deadline:8},parked:{name:"Бот",deadline:10},market:{offers:[{expires:10},{expires:10}]},
 worklife:{regular:0},pay:{pending:{1:{day:9,name:"Рывок"}}}};
const extra=[{day:12,kind:"deadline",label:"Техподдержка",detail:"Проверка"}];
const money=[{day:10,label:"Оплата",amount:4500},{day:10,label:"Продукты",amount:-600},{day:7,label:"Старый платёж",amount:50}];
let agenda=A.upcoming(s,{money,extra,shiftNames:["Курьер"]});
assert.equal(agenda.length,7);
assert.deepEqual(agenda.map(d=>d.day),[8,9,10,11,12,13,14]);
assert.deepEqual(agenda[2].events.map(e=>e.kind),["deadline","offer","expense","income","shift"]);
assert(agenda[1].events.some(e=>e.kind==="arrival"));
assert(agenda[4].events.some(e=>e.label==="Техподдержка"));
const jumps=A.upcoming(s,{money:[{day:8,amount:-4150,label:"Аренда",rent:true}],
 extra:[{day:8,kind:"pilot-report",label:"Отчёт пилота",route:"pilot:0"}]})[0].events;
assert.equal(jumps.find(x=>x.kind==="expense").route,"rent");
assert.equal(jumps.find(x=>x.kind==="pilot-report").route,"pilot:0");
assert(A.pin(s,9,"study"));assert(!A.pin(s,15,"study"));assert(!A.pin(s,8,"__proto__"));
assert(!A.mark(s,"study:product"));
s.day=9;assert(!A.mark(s,"qa"));assert(A.mark(s,"study:product"));assert(!A.mark(s,"study:code"));
assert(A.upcoming(JSON.parse(JSON.stringify(s)))[0].pin.done);
assert(A.pin(s,9,"health"));assert(A.pin(s,9,"health"));assert(!A.upcoming(s)[0].pin);
s.day=50;A.upcoming(s);assert.deepEqual(s.agenda.pins,{});
console.log("Passed: week horizon, project and shift dates, finances, deduplication, optional priorities and save round-trip.");
