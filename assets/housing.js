"use strict";

// Leases are in-game choices. Keep any existing rent debt at its original amount.
const VibeHousing=(()=>{
 const TERM=31;
 const homes=[
   {id:"normal",name:"Обычная квартира",rent:5400,move:0,sleep:0,tag:"БАЛАНС",detail:"Привычный район и обычный сон. Нет расходов на возвращение к стандартной аренде."},
   {id:"yard",name:"Комната у проспекта",rent:4150,move:550,sleep:30,tag:"ДЕШЕВЛЕ",detail:"Экономия 1 250 ₽ за период, но уличный шум добавляет 30 мин к нужному времени восстановления каждую ночь."},
   {id:"quiet",name:"Тихая квартира во дворе",rent:6650,move:850,sleep:-30,tag:"ТИШЕ",detail:"Аренда выше на 1 250 ₽. Ночью меньше пробуждений: для того же восстановления нужно на 30 мин меньше."}
 ];
 const lookup=id=>homes.find(h=>h.id===id);
 const current=s=>lookup(s.housing?.id)||homes[0];
 const nn=n=>Number.isSafeInteger(n)&&n>=0?n:0;
 const fmt=n=>n.toLocaleString("ru-RU")+" ₽";
 function quote(s,id,left){
   const h=lookup(id);if(!h)return null;
   const available=nn(s.budget?.rent);
   const fromReserve=Math.min(h.rent,available);
   const cash=h.rent+h.move-fromReserve;
   const open=Number.isSafeInteger(s.rentDue)&&s.day>=s.rentDue-7&&s.day<=s.rentDue;
   const reason=current(s).id===id?"Ты уже здесь.":nn(s.arrears)?"Сначала погаси долг за квартиру.":
     !open?"Выбор откроется за неделю до ближайшего платежа.":!(left>=90)?"На переезд нужно 90 свободных минут.":nn(s.money)<cash?"Не хватает "+fmt(cash-nn(s.money))+" в кошельке.":"";
   return {...h,fromReserve,cash,reason,enabled:!reason};
 }
 function summary(s,left=Infinity){
   return {active:{...current(s)},opens:s.rentDue-7,offers:homes.map(h=>quote(s,h.id,left))};
 }
 function move(s,id,left=Infinity){
   const q=quote(s,id,left);
   if(!q||!q.enabled)return {ok:false,message:q?.reason||"Такого варианта нет."};
   s.money-=q.cash;
   if(q.fromReserve)s.budget.rent-=q.fromReserve;
   s.housing={id,day:s.day};
   s.rentDue+=TERM;
   return {ok:true,minutes:90,message:"Переезд: "+q.name.toLowerCase()+". Новый период оплачен. Следующая аренда "+fmt(q.rent)+" в день "+s.rentDue+"."};
 }
 return {TERM,id:s=>current(s).id,rent:s=>current(s).rent,sleep:s=>current(s).sleep,summary,move};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeHousing;
