"use strict";

// Everyday situations. These are local fictional stories, not real messages.
const VibeHome=(()=>{
 const events=[
  {id:"cafe",after:3,minTier:0,who:"Тёма · друг",title:"Кофе после работы?",text:"Друг будет рядом всего час. Можно выйти из квартиры, а можно сэкономить вечер и договориться на завтра.",options:[
   ["meet","Встретиться",60,160,1,-2,2,"Разговор и кофе. Поймал себя на том, что час не думал о дедлайнах."],
   ["walk","Предложить прогулку",45,0,1,-1,1,"Погуляли по району, не потратив ни рубля."],
   ["later","Перенести",0,0,0,0,0,"Договорились списаться в другой день."]
  ]},
  {id:"router",after:8,minTier:0,who:"Квартира · интернет",title:"Роутер опять зажевал вечер",text:"Интернет то есть, то нет. Ты можешь потратить время на кабель или оплатить выезд мастера.",options:[
   ["diy","Заменить кабель самому",75,90,0,1,0,"Разобрался сам: вечером связь заработала."],
   ["pro","Вызвать мастера",30,430,0,0,0,"Мастер сменил разъём, связь снова стабильная."],
   ["later","Сегодня без интернета",0,0,0,1,0,"Оставил всё до завтра. Раздражение от мелких сбоев копится."]
  ]},
  {id:"inspection",after:14,minTier:0,who:"Ирина · хозяйка квартиры",title:"Можно зайти посмотреть счётчик?",text:"Ей удобно сегодня, а у тебя свои планы. Перенести можно, но проще сразу договориться о времени.",options:[
   ["meet","Принять дома",45,0,0,0,1,"Заодно договорились присылать показания фото, без лишних визитов."],
   ["photo","Прислать фото счётчика",15,0,0,0,1,"Нашёл номер счётчика, сфотографировал и закрыл вопрос."],
   ["later","Перенести на выходные",0,0,0,0,0,"Вы договорились о другом времени."]
  ]},
  {id:"groceries",after:19,minTier:0,who:"Дом · продукты",title:"В холодильнике пусто",text:"Заказать готовый ужин легко, но если зайти в магазин, получится дешевле и на несколько приёмов.",options:[
   ["cook","Купить и приготовить",70,240,2,-1,0,"Приготовил на два вечера. Сил стало больше."],
   ["order","Заказать ужин",20,530,2,0,0,"Ужин привезли быстро. Вечер удалось сохранить."],
   ["later","Справиться остатками",20,0,1,0,0,"Вышел странный бутерброд, но с голоду не пропадёшь."]
  ]},
  {id:"family",after:25,minTier:0,who:"Дом · семья",title:"Звонили из дома",text:"Пропущенный обычный звонок без срочности. Если набрать сейчас, можно выдохнуть и поговорить не о коде.",options:[
   ["call","Позвонить",35,0,0,-2,2,"Поговорили о своих делах. Голова стала чуть тише."],
   ["message","Отправить голосовое",10,0,0,-1,1,"Ответил коротко и по-человечески, даже в загруженный день."],
   ["later","Перезвонить потом",0,0,0,0,0,"Сохранил время на работу сейчас."]
  ]},
  {id:"chair_help",after:34,minTier:1,who:"Лида · соседка",title:"Поможешь занести стол?",text:"Соседке привезли тяжёлую мебель. Из простого «привет» у подъезда может вырасти нормальное знакомство.",options:[
   ["help","Помочь со столом",50,0,-1,-1,3,"Стол в квартире. Лида оставила тебе пару домашних пирогов."],
   ["tea","Помочь и остаться на чай",80,0,0,-2,4,"Вечер получился длиннее, зато ты хорошо отдохнул от экрана."],
   ["later","Сказать, что сегодня не можешь",0,0,0,0,0,"Лида попросила грузчиков. Вы без обид."]
  ]},
  {id:"raincoat",after:42,minTier:0,who:"Дом · одежда",title:"Рюкзак промок насквозь",text:"Пока ходил по делам, подкладку залило. Хочется новый, но старый ещё можно спасти.",options:[
   ["dry","Просушить и пропитать",45,180,0,0,0,"Старый рюкзак ещё поживёт."],
   ["new","Купить подержанный",25,490,0,-1,0,"Забрал прочный рюкзак неподалёку и вернулся к делам."],
   ["later","Накрыть пакетом",10,0,0,0,0,"Выкрутился подручными средствами."]
  ]}
 ];
 function init(s){
   if(!s.home||typeof s.home!=="object"||Array.isArray(s.home))s.home={};
   const h=s.home;
   if(!h.closed||typeof h.closed!=="object"||Array.isArray(h.closed))h.closed={};
   if(!Array.isArray(h.diary))h.diary=[];
   if(!Number.isFinite(h.ties))h.ties=0;
   if(!Number.isSafeInteger(h.lastChoice))h.lastChoice=0;
   return h;
 }
 function pending(s){
   const h=init(s);if(h.lastChoice===s.day)return null;
   // Old saves only see the latest still-relevant message, not seven days of backlog.
   return [...events].reverse().find(e=>s.day>=e.after&&s.day<=e.after+4&&s.tier>=e.minTier&&!h.closed[e.id])||null;
 }
 function next(s){
   const h=init(s), e=pending(s);
   if(e&&s.day===e.after)return "Сообщение из жизни вне работы: "+e.title;
   return "";
 }
 function get(s,remaining){
   const e=pending(s);if(!e)return null;
   return {...e,options:e.options.map(([id,label,time,cost,energy,fatigue,ties,outcome])=>({
     id,label,time,cost,energy,fatigue,ties,outcome,disabled:time>remaining||s.money<cost||s.energy+energy<0
   }))};
 }
 function choose(s,id,remaining){
   const h=init(s), e=get(s,remaining), o=e&&e.options.find(x=>x.id===id);
   if(!o||o.disabled)return {ok:false,message:"Сейчас этот вариант недоступен."};
   s.money-=o.cost;s.energy=Math.max(0,Math.min(6+s.tier,s.energy+o.energy));
   if(s.life)s.life.fatigue=Math.max(0,Math.min(10,s.life.fatigue+o.fatigue));
   h.ties=Math.max(0,h.ties+o.ties);h.lastChoice=s.day;h.closed[e.id]=s.day;
   h.diary.unshift({day:s.day,person:e.who,text:o.outcome});h.diary=h.diary.slice(0,12);
   return {ok:true,message:o.outcome,time:o.time,label:o.label,cost:o.cost};
 }
 function summary(s){const h=init(s);return {ties:h.ties,diary:h.diary};}
 return {init,next,get,choose,summary};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeHome;
