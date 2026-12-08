"use strict";

const VibeRank=(()=>{
 const rivals=[
   {id:"monolith",owner:"Emoculture",name:"MONOLITH · Протокол защиты",description:"Пасхалка: протокол защиты большой системы, без технических деталей.",floor:36},
   {id:"nightshift",owner:"nora_wires",name:"Night Shift",description:"Учёт ночных смен и отгулов.",floor:27},
   {id:"kettle",owner:"moss_circuit",name:"Kettle Log",description:"Кухонный дневник и остатки в холодильнике.",floor:21},
   {id:"metro",owner:"pixel_mako",name:"Последний вагон",description:"Офлайн-карта пересадок.",floor:17},
   {id:"savings",owner:"zarya_bits",name:"Копилка по пятницам",description:"Сколько отложить из каждой смены.",floor:13},
   {id:"letter",owner:"dima_pines",name:"Paper Inbox",description:"Черновики писем без подключения к сети.",floor:9}
 ];
 function init(s){
   if(!s.ranking||typeof s.ranking!=="object"||Array.isArray(s.ranking))s.ranking={};
   if(!Number.isSafeInteger(s.ranking.firstDay)||s.ranking.firstDay<0)s.ranking.firstDay=0;
   return s.ranking;
 }
 const mark=(r,d)=> Math.max(0,Math.floor(r.floor+Math.min(11,Math.floor((d-1)/7))));
 function entries(s){
   const all=rivals.map(r=>({...r,stars:mark(r,s.day),player:false}));
   for(const [i,r] of s.repo.entries())if(r.day)all.push({id:"project:"+i,name:r.name,owner:"Ты",description:"Твоя публикация",stars:r.stars,player:true,index:i});
   return all.sort((a,b)=>b.stars-a.stars||Number(a.player)-Number(b.player)||a.id.localeCompare(b.id));
 }
 function standings(s){
   const all=entries(s),leader=all[0],player=all.find(x=>x.player);
   const rival=all.find(x=>x.id==="monolith");
   return {all,rank:player?all.indexOf(player)+1:null,needed:leader?.player?0:Math.max(1,rival.stars-(player?.stars||0)+1),firstDay:init(s).firstDay};
 }
 function check(s){
   const k=init(s);if(k.firstDay)return "";
   const best=entries(s)[0];if(!best?.player)return "";
   k.firstDay=s.day;return "«"+best.name+"» обошёл протокол MONOLITH и стал №1 в игровом рейтинге!";
 }
 function details(s,i){
   const r=s.repo[i];
   if(!r?.day)return {disabled:true,detail:"Сначала опубликуй репозиторий."};
   if(r.devlogReady>s.day)return {disabled:true,detail:"В ленте уже ждут опубликованное обновление."};
   if(r.devlogDay&&s.day-r.devlogDay<4)return {disabled:true,detail:"Следующее обновление можно анонсировать в день "+(r.devlogDay+4)+"."};
   if(s.energy<1)return {disabled:true,detail:"Нужна 1 энергия."};
   return {disabled:false,detail:"Список изменений и демонстрация. Обновление заметят завтра. 1 энергия."};
 }
 function promote(s,i){
   const x=details(s,i);if(x.disabled)return {ok:false,message:x.detail};
   const r=s.repo[i];s.energy--;r.devlogDay=s.day;r.devlogReady=s.day+1;
   return {ok:true,message:"Разбор изменений опубликован. Первые читатели придут завтра."};
 }
 function next(s){
   let total=0;
   for(const r of s.repo){
     if(!r.devlogReady||r.devlogReady>s.day)continue;
     r.devlogReady=0;
     const product=s.releases.find(p=>p.name===r.name);
     const gain=2+r.quality+(product?2:0)+(product?.patched?1:0);
     r.stars+=gain;r.views+=gain*12;
     total+=gain;
   }
   return total?"Разборы изменений набрали "+total+" звёзд.":"";
 }
 return {init,standings,check,details,promote,next};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeRank;
