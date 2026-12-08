const assert=require("node:assert/strict"), W=require("./assets/worklife.js");
const s={day:1};
assert(!W.contract(s,0).ok);
for(let i=0;i<3;i++){s.day=i+1;assert.equal(W.complete(s,0,900,"Курьер").money,900);}
assert(W.contract(s,0).ok);
assert(W.offer(s,0,900).scheduled);
assert.equal(W.complete(s,0,900,"Курьер").money,1107);
assert.equal(W.collect(s),0);
s.day=4;assert(!W.offer(s,0,900).scheduled);
assert(W.contract(s,"leave").ok);assert.equal(W.summary(s).unpaid,1107);
s.day=8;assert.equal(W.collect(s),1107);assert.equal(W.collect(s),0);
assert.equal(W.summary(JSON.parse(JSON.stringify(s))).experience[0].shifts,4);
console.log("Passed: pay raises and experience, regular schedule, delayed payroll, leaving without lost pay, persistence.");
