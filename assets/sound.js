"use strict";

// Original UI earcons, generated locally and opt-in. No recordings or network.
const VibeSound=(()=>{
 let enabled=false,ac=null,last=0;
 const key="vibecoder-audio";
 try{enabled=localStorage.getItem(key)==="on";}catch{}
 const cues={
   tap:{type:"sine",vol:.11,notes:[[290,0,.043],[440,.018,.05]]},
   key:{type:"triangle",vol:.105,notes:[[293.66,0,.046],[349.23,.035,.075],[440,.065,.09]]},
   money:{type:"triangle",vol:.10,notes:[[392,0,.08],[523.25,.04,.14],[659.25,.085,.17]]},
   ship:{type:"sine",vol:.14,notes:[[261.63,0,.16],[329.63,.04,.20],[392,.085,.20],[523.25,.14,.24]]},
   sleep:{type:"sine",vol:.09,notes:[[440,0,.15],[349.23,.075,.18],[261.63,.15,.25]]},
   cat:{type:"triangle",vol:.105,notes:[[390,0,.055],[520,.04,.12],[370,.10,.10]]}
 };
 function play(k){
   if(!enabled)return;
   try{
     if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();}
     if(ac.state==="suspended")ac.resume().catch(()=>{});
     const n=ac.currentTime;
     if(n-last<.045&&k!=="ship")return;
     last=n;
     const c=cues[k]||cues.tap;
     for(const [hz,delay,d] of c.notes){
       const o=ac.createOscillator(),g=ac.createGain(),t=n+delay;
       o.type=c.type;o.frequency.setValueAtTime(hz,t);
       g.gain.setValueAtTime(.0001,t);
       g.gain.linearRampToValueAtTime(c.vol,t+.014);
       g.gain.exponentialRampToValueAtTime(.0001,t+d);
       o.connect(g);g.connect(ac.destination);
       o.onended=()=>{o.disconnect();g.disconnect();};
       o.start(t);o.stop(t+d+.016);
     }
   }catch{}
 }
 function toggle(){
   enabled=!enabled;
   try{localStorage.setItem(key,enabled?"on":"off");}catch{}
   if(enabled)play("tap");
   else if(ac&&ac.state==="running")ac.suspend().catch(()=>{});
   return enabled;
 }
 if(typeof document!=="undefined")document.addEventListener("click",ev=>{
   const b=ev.target.closest?.("#petCat, nav button");
   if(b&&!b.disabled)play(b.id==="petCat"?"cat":"tap");
 });
 return {play,toggle,enabled:()=>enabled};
})();
