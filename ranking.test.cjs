const assert=require("node:assert/strict"), R=require("./assets/ranking.js");
const s={day:1,energy:6,repo:[],releases:[]};
assert.equal(R.standings(s).all[0].id,"monolith");assert.equal(R.standings(s).needed,37);
s.repo.push({name:"Герой",quality:3,day:1,stars:3,views:8});s.releases.push({name:"Герой",patched:true});
for(let i=0;i<5;i++){
 s.energy=6;assert(R.promote(s,0).ok);assert(!R.promote(s,0).ok);assert.equal(R.next(s),"");
 s.day++;assert(R.next(s));assert.equal(R.next(s),"");s.day+=3;
}
assert.equal(R.standings(s).rank,1);assert.match(R.check(s),/MONOLITH/);assert.equal(R.check(s),"");
assert.equal(R.standings(JSON.parse(JSON.stringify(s))).firstDay,s.day);
console.log("Passed: fictional community ranking, delayed gains, anti-repeat pacing, achievable first place and persistence.");
