"use strict";
// Canvas contract tests (no canvas/Chromium dependency). The real-browser smoke
// also verifies location changes through the Дела -> Быт -> Где работать flow.
const assert=require("node:assert/strict"), fs=require("node:fs"), vm=require("node:vm"), path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"assets/room.js"),"utf8");
function mock(reduced){
 const buffer=[],ids={},rafs=new Map(),timers=new Map();let seq=0,observer;
 const elem=()=>({dataset:{},style:{},hidden:false,attrs:{},setAttribute(k,v){this.attrs[k]=v;},classList:{add(){},remove(){}},
  querySelector(sel){return ids[sel]||(ids[sel]=elem());}});
 const ctx=()=>new Proxy({}, {get(o,k){
   if(k in o)return o[k];
   if(k==="createLinearGradient"||k==="createRadialGradient")return ()=>({addColorStop(){}});
   return (...v)=>{if(["fillText","drawImage"].includes(k))buffer.push([k,...v]);};
 }});
 const canvas=()=>Object.assign(elem(),{getContext:()=>ctx()});
 const clock=elem();clock.parentElement={parentElement:elem()};ids.sceneClock=clock;
 for(const id of ["gameRoot","sceneObjects","sceneInspect","petCat","catCaption"])ids[id]=elem();
 const mq={matches:reduced,addEventListener(){},removeEventListener(){}};
 const state={hour:12,tier:0,day:4,gear:{}};
 const win={devicePixelRatio:1,requestAnimationFrame:cb=>(rafs.set(++seq,cb),seq),cancelAnimationFrame:id=>rafs.delete(id)};
 const doc={hidden:false,getElementById:id=>ids[id]??null,createElement:()=>canvas(),addEventListener(){},removeEventListener(){}};
 const realm={window:win,document:doc,matchMedia:()=>mq,setTimeout:cb=>(timers.set(++seq,cb),seq),clearTimeout:id=>timers.delete(id),
  IntersectionObserver:class {constructor(cb){observer=cb;}observe(){}disconnect(){}}};
 vm.runInNewContext(source,realm);
 const room=canvas(),stop=win.VibeRoom.start(room,()=>state);
 function frame(time){for(const [id,cb]of [...timers]){timers.delete(id);cb();}for(const [id,cb]of [...rafs]){rafs.delete(id);cb(time);}}
 return {buffer,ids,state,room,stop,frame,mq,observer,get ticks(){return rafs.size+timers.size;}};
}
for(const reduced of [true,false]){
 const f=mock(reduced);f.frame(1000);
 assert.equal(f.room.dataset.place,"home");assert.equal(f.ids.petCat.hidden,false);
 f.ids.gameRoot.dataset.location="library";f.frame(1200);
 assert.equal(f.room.dataset.place,"library");assert.match(f.room.attrs["aria-label"],/читальный зал/);
 assert.equal(f.ids.petCat.hidden,true);assert.equal(f.ids[".shelf-object"].textContent,"Каталог");
 assert.ok(f.buffer.some(r=>r[0]==="fillText"&&r[1]==="ЗАЛ 01"));
 if(reduced){assert.equal(f.room.dataset.fading,undefined);const n=f.buffer.length;f.frame(1500);assert.equal(f.buffer.length,n);}
 else{assert.equal(f.room.dataset.fading,"true");f.frame(2200);assert.equal(f.room.dataset.fading,undefined);}
 f.ids.gameRoot.dataset.location="cowork";f.frame(2500);assert.equal(f.room.dataset.place,"cowork");
 assert.ok(f.buffer.some(r=>r[0]==="fillText"&&r[1]==="СМЕНА"));assert.equal(f.ids[".desk-object"].textContent,"Ноутбук");
 assert.equal(f.ids[".shelf-object"].textContent,"Проекты");
 f.ids.gameRoot.dataset.location="home";f.frame(3600);
 assert.equal(f.ids.petCat.style.display,"");assert.equal(f.ids[".shelf-object"].textContent,"Полка");
 f.ids.gameRoot.dataset.housing="yard";f.frame(3800);
 assert.equal(f.room.dataset.housing,"yard");assert.match(f.room.attrs["aria-label"],/проспект/);
 assert.equal(f.room.dataset.fading,reduced?undefined:"true");
 f.ids.gameRoot.dataset.housing="quiet";f.frame(4000);
 assert.equal(f.room.dataset.housing,"quiet");assert.match(f.room.attrs["aria-label"],/тихий двор/);
 f.ids.gameRoot.dataset.location="library";f.frame(5000);
 assert.equal(f.room.dataset.housing,"normal");assert.doesNotMatch(f.room.attrs["aria-label"],/двор/);
 f.observer([{isIntersecting:false}]);assert.equal(f.ticks,0);f.stop();assert.equal(f.ticks,0);
}
console.log("room locations: home/library/cowork; hotspots, static reduced motion, crossfade and offscreen pause OK");
