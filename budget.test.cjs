const assert=require("node:assert/strict"), B=require("./assets/budget.js");
const s={day:25,money:2100,rentDue:31,arrears:0,life:{foodDue:28,internetDue:31},career:{invoices:[{due:32,amount:2800,name:"Лендинг"}]},worklife:{payroll:[{day:29,amount:1900}]}};
const e={rent:5400,foodPeriod:6,food:990,internetPeriod:31,internet:790};
assert(B.move(s,"rent",1000).ok);assert.equal(s.money,1100);
assert(B.move(s,"emergency",500).ok);assert.equal(s.money,600);
const sameDay=B.forecast({day:3,money:0,rentDue:4,career:{invoices:[{due:4,amount:5400,name:"Лендинг"}]}},e,{});
assert.equal(sameDay.shortfall,0); // Client invoices clear before daily bills.
const f=B.forecast(s,e,{net:145});assert.equal(f.shortfall,3680);assert.equal(f.riskyDay,31);
assert.equal(f.expected,1015);assert(f.items.some(x=>x.amount===2800));
assert.equal(B.move(s,"rent",-2700).amount,-1000);assert.equal(s.money,1600);
assert(!B.move(s,"rent",0).ok);assert.equal(B.init(JSON.parse(JSON.stringify(s))).emergency,500);
console.log("Passed: budget envelopes, seven-day dates, money-in-transit, warnings before payout, no double spending.");
