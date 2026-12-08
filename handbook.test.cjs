'use strict';
const assert=require('node:assert/strict');
const H=require('./assets/handbook.js');
const ids=['start','home','orders','launch','career','models'];
const sections=H.sections();assert.deepEqual(sections.map(x=>x.id),ids);
for(let i=0;i<ids.length;i++){
 const id=ids[i],s=H.section(id);assert.equal(s.id,id);assert.equal(s.title,sections[i].title);assert.equal(s.steps.length,3);
 for(const field of [s.title,s.kicker,s.intro,s.tip,...s.steps.flatMap(x=>[x.title,x.text])]){
  assert(field.length>0&&field.length<=280);assert(!/[<>]|https?:\/\//i.test(field));
 }
 assert.equal(H.navigate(id,'prev'),ids[i-1]??null);assert.equal(H.navigate(id,'next'),ids[i+1]??null);
}
assert.deepEqual(H.section('__proto__'),H.section('start'));assert.equal(H.navigate('__proto__','next'),null);assert.equal(H.navigate('start','sideways'),null);
const ghost=H.section('start');ghost.steps[0].text='should not survive';sections[0].title='should not survive';
assert.notEqual(H.section('start').steps[0].text,ghost.steps[0].text);assert.notEqual(H.sections()[0].title,sections[0].title);
const freeze=o=>{if(o&&typeof o==='object'){Object.freeze(o);for(const v of Object.values(o))freeze(v);}return o;};
const next=(s,id,phrase)=>{
 const readOnly=freeze(s),baseline=JSON.stringify(s),a=H.next(readOnly);assert.equal(a.id,id);
 if(phrase)assert.match(a.title,phrase);
 assert.equal(JSON.stringify(s),baseline);assert(!/[<>]/.test(a.title+a.text));assert.equal(H.section(a.id).id,id);
};
next(undefined,'start',/демо/);
next({project:{kind:'demo',goal:8,progress:3,name:'<img onerror=alert(1)>'}},'start',/работу/);
next({repo:[{day:0}]},'start',/Опубликуй/);
next({repo:[{day:1,stars:3}]},'orders',/услугу/);
next({day:3,market:{listed:true,offers:[{expires:4}]},repo:[{day:1,stars:7}]},'orders',/отклик/);
next({project:{revision:{},kind:'job'},arrears:5400},'home',/долг/);
next({day:5,parked:{kind:'job',deadline:6},releases:[{}]},'orders',/Срок/);
next({day:7,maintenance:{contracts:[{status:'active',start:2,completed:1}]}},'orders',/проверка/);
next({day:9,maintenance:{contracts:[{status:'active',start:3,completed:2}]}},'start');
next({day:28,energy:0,money:2100,budget:{rent:3450},rentDue:31},'home',/Оплати/);
next({day:28,energy:0,money:2000,budget:{rent:2000},rentDue:31},'home',/мало/);
next({day:12,maintenance:{contracts:[{status:'offered',expires:12}]}},'orders',/сопровождение/);
next({day:12,parked:{kind:'app',beta:{version:1,started:10}}},'launch',/Разбери/);
next({day:11,project:{kind:'app',goal:1,progress:1,beta:{version:1,started:10}}},'launch',/собираются/);
next({day:12,project:{kind:'app',goal:1,progress:1,beta:{version:1,started:10,fixed:true}}},'launch',/завершена/);
next({day:13,project:{kind:'app',goal:1,progress:1}},'launch',/готово/);
next({day:13,releases:[{}],energy:0},'home',/сил/);
next({day:13,releases:[{}],energy:2,calendar:{clock:1440}},'home',/сил/);
next({tokens:0,energy:4,project:{kind:'demo',goal:8,progress:0}},'models',/запросы/);
next({tokens:0,plan:2,energy:4,pay:{api:{2:10}},project:{kind:'demo',goal:8,progress:0}},'start',/работу/);
next({repo:[{day:10,stars:5}],market:{listed:true},releases:[{}]},'launch',/живёт/);
next({repo:[{day:10,stars:5}],market:{listed:true}},'career',/навык/);
console.log('Handbook OK: 6 sections, navigation, independent copies, context priorities, no state writes');
