"use strict";

const VibeWork=(()=>{
 const schedule=["Пн","Ср","Пт"], slots=[0,2,4], skills=["Первые смены","Знаешь дело","Подменяешь старшего","Свой человек"];
 const dayIndex=d=>((d-1)%7+7)%7;
 const nextPayday=d=>d+7-dayIndex(d);
 function init(s){
   if(!s.worklife||typeof s.worklife!=="object"||Array.isArray(s.worklife))s.worklife={};
   const w=s.worklife;
   if(!Array.isArray(w.history))w.history=[];
   if(!Array.isArray(w.payroll))w.payroll=[];
   if(!Array.isArray(w.experience))w.experience=[0,0,0];
   w.experience=[0,1,2].map(i=>Number.isSafeInteger(w.experience[i])&&w.experience[i]>0?w.experience[i]:0);
   if(!Number.isInteger(w.regular)||w.regular<0||w.regular>2)w.regular=-1;
   if(!Number.isSafeInteger(w.lastChange))w.lastChange=0;
   return w;
 }
 function summary(s){
   const w=init(s), next=w.payroll[0]||null;
   return {regular:w.regular,experience:w.experience.map(n=>({shifts:n,level:skills[n<3?0:n<6?1:n<10?2:3]})),
     nextPay:next?.day||nextPayday(s.day),unpaid:w.payroll.reduce((a,x)=>a+x.amount,0),
     canBook:w.lastChange!==s.day,schedule:schedule.join(" / "),history:w.history.slice(0,5)};
 }
 function offer(s,i,base){
   const w=init(s),n=w.experience[i]||0, promoted=n>=10?1.18:n>=6?1.10:1;
   const scheduled=w.regular===i&&slots.includes(dayIndex(s.day));
   return {scheduled,money:Math.round(base*promoted*(scheduled?1.23:1)),day:scheduled?nextPayday(s.day):s.day,
     canJoin:n>=3&&w.regular<0&&w.lastChange!==s.day, canQuit:w.regular===i&&w.lastChange!==s.day};
 }
 function contract(s,i){
   const w=init(s);
   if(i!=="leave"&&(!Number.isInteger(i)||i<0||i>2))return {ok:false,message:"Такой работы нет."};
   if(w.lastChange===s.day)return {ok:false,message:"Изменить график можно один раз за день."};
   if(i==="leave"&&w.regular>=0){w.regular=-1;w.lastChange=s.day;return {ok:true,message:"Вернулся на разовые смены. Начисленные деньги всё равно придут."};}
   if(i!=="leave"&&w.regular<0&&w.experience[i]>=3){
     w.regular=i;w.lastChange=s.day;
     return {ok:true,message:"Твой график: "+schedule.join(", ")+". Повышенная ставка, выплата в следующий понедельник. Остальные смены по-прежнему разовые."};
   }
   return {ok:false,message:"Для постоянного графика нужно отработать три смены в одном месте."};
 }
 function complete(s,i,base,label){
   const w=init(s),q=offer(s,i,base);w.experience[i]++;
   w.history.unshift({day:s.day,name:label,money:q.money,paidNow:!q.scheduled});w.history=w.history.slice(0,21);
   if(q.scheduled){
     let p=w.payroll.find(e=>e.day===q.day);
     if(!p){p={day:q.day,amount:0,shifts:0};w.payroll.push(p);}
     p.amount+=q.money;p.shifts++;
   }
   return q;
 }
 function collect(s){
   const w=init(s),p=w.payroll.filter(e=>e.day<=s.day);
   w.payroll=w.payroll.filter(e=>e.day>s.day);
   return p.reduce((a,e)=>a+e.amount,0);
 }
 return {init,summary,offer,contract,complete,collect};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeWork;
