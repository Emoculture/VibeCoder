"use strict";
const plans=[
 {name:"Искра",role:"Локальная",cost:0,cap:4,work:3,interval:1,qa:3,desc:"Твой бесплатный запасной вариант. Не требует VPN."},
 {name:"Рывок",role:"Спринтер",cost:8500,cap:8,work:8,interval:2,qa:3,desc:"Много пишет за запрос, но код надо проверять."},
 {name:"Линза",role:"Архитектор",cost:13500,cap:11,work:6,interval:6,qa:3,desc:"Пишет медленнее Рывка, зато реже оставляет баги."},
 {name:"Сова",role:"Отладчик",cost:18500,cap:10,work:5,interval:4,qa:8,desc:"Находит до восьми багов за один запрос. Обычная проверка всегда бесплатна."}
];
const jobs=[
 ["Лендинг для кофейни",12,2300,0,4],["Телеграм-бот записи",15,2750,0,4],
 ["Исправить ошибки в каталоге",10,2200,0,4],["Скрипт для отчётов",14,3000,0,4],
 ["Дашборд для мастера",18,3600,1,5],["Микшер звука",23,5200,2,5],
 ["Интеграция для службы доставки",26,6200,3,5],["CRM для студии",30,7600,4,6],
 ["Перенести данные магазина",28,6500,4,6],["Автоматизация магазина",38,10500,6,6]
];
const products=[
 ["Трекер задач",19,350,2],["Редактор коротких видео",29,670,4],["Планировщик для студий",39,1080,6],
 ["Пакет шаблонов для сайтов",14,210,1],["Плагин для монтажёров",22,440,3],["Панель для стримов",27,550,4]
];
const demos=[["Таймер для работы",8,0,0],["Страница портфолио",10,0,0],["Конвертер файлов",13,0,0],["Мини-игра для браузера",16,0,0]];
const shifts=[["Курьер",900,3],["Смена на складе",1350,5],["Поддержка в магазине",1050,4]];
const upgrades=[["Комната",0,0],["Домашний офис",4300,2],["Своя студия",12000,5]];
const RENT=5400,MONTH=31;
const fresh=()=>({version:3,day:1,money:300,energy:6,rep:0,xp:0,plan:0,until:0,tokens:4,licenses:{},remaining:{},tier:0,project:null,releases:[],done:0,log:"",won:false,
 rentDue:31,arrears:0,shiftDay:0,repo:[],market:{listed:false,next:0,serial:0,offers:[]}});
const key="vibecoder-0.1-save";
let s=fresh();
let continuing=false;
try {
 const old=JSON.parse(localStorage.getItem(key));
 if(old&&Number.isInteger(old.day)&&Array.isArray(old.releases)){
   s={...s,...old,version:3};
   continuing=true;
   if(old.version!==3){
     s.rentDue=s.day+30;
     s.remaining={};
     s.plan=plans[s.plan]?s.plan:0;
     s.tokens=Math.min(plans[s.plan].cap,Math.ceil(Math.max(0,Number(old.tokens)||0)/2));
     if(s.plan&&s.until>s.day)s.licenses[s.plan]=s.until;
     if(s.plan&&s.licenses[s.plan]>s.day)s.pay={vpn:true,vpnUntil:s.licenses[s.plan]};
   }
 }
}catch{}
VibePay.init(s);
VibeLife.init(s);
if(continuing && typeof s.tourDone!=="boolean") s.tourDone=s.day>1||!!s.project||s.repo.length>0;
const hasSub=i=>i===0||s.licenses[i]>s.day;
const accessible=i=>i===0||s.pay.vpn&&(hasSub(i)||VibePay.apiBalance(s,i)>0);
if(!accessible(s.plan)) {s.plan=0;s.until=0;s.tokens=plans[0].cap;}
s.remaining[s.plan]=s.tokens;
let tab="work", feed="code", notice="", mood=0, confirmReset=false, scrollNext=false;
const fmt=n=>n.toLocaleString("ru-RU")+" ₽";
const count=n=>n.toLocaleString("ru-RU");
const level=()=>1+Math.floor(s.xp/25);
const daily=()=>s.releases.reduce((acc,r)=>acc+r.rate,0);
const stars=()=>s.repo.reduce((acc,r)=>acc+(r.day?r.stars:0),0);
const popularity=()=>s.repo.reduce((acc,r)=>acc+(r.day?r.views:0),0);
const eligible=()=>s.repo.some(r=>r.day)&&stars()>=3;
function write(msg){notice=msg;}
function save(){try{localStorage.setItem(key,JSON.stringify(s));}catch{}}
function selectModel(i){
 if(!plans[i]||!accessible(i)||i===s.plan)return;
 s.remaining[s.plan]=s.tokens;s.plan=i;s.until=s.licenses[i]||0;
 s.tokens=s.remaining[i]==null?plans[i].cap:s.remaining[i];
 write("Подключена модель «"+plans[i].name+"».");
}
function canQuery(){return accessible(s.plan)&&((hasSub(s.plan)&&s.tokens>0)||VibePay.apiBalance(s,s.plan)>0);}
function spendQuery(){
 if(!canQuery())return false;
 if(hasSub(s.plan)&&s.tokens>0){s.tokens--;return true;}
 return VibePay.consumeApi(s,s.plan);
}
function repoGrow(){
 let refs=0;
 for(const r of s.repo){
   if(!r.day)continue;
   const age=s.day-r.day;
   if(age>0 && age<=10){
     r.views+=Math.max(1,11-age)+r.quality*3;
     if(age<=6&&age%2===0){const gain=Math.max(1,r.quality-1);r.stars+=gain;refs+=gain;}
   }
 }
 return refs;
}
function marketTick(){
 const m=s.market;
 m.offers=m.offers.filter(o=>o.expires>=s.day);
 if(!m.listed||s.day<m.next||m.offers.length>=3)return "";
 const pool=jobs.map((j,i)=>i).filter(i=>jobs[i][3]<=s.rep&&!m.offers.some(o=>o.job===i));
 if(!pool.length)return "";
 const j=pool[m.serial%pool.length];
 m.offers.push({job:j,id:++m.serial,expires:s.day+4});
 m.next=s.day+(stars()>=12?1:stars()>=6?2:3);
 return " Новый клиент написал на бирже.";
}
function tomorrow(){
 s.day++;
 const income=daily();
 s.money+=income;s.energy=6+s.tier;
 VibeLife.record(s,income,"Выручка приложений","product");
 let log=income?"Приложения принесли "+fmt(income)+".":"Новый день. Энергия восстановлена.";
 while(s.day>s.rentDue){s.arrears+=RENT;s.rentDue+=MONTH;log+=" Аренда просрочена: "+fmt(s.arrears)+" долга.";}
 const lifeLog=VibeLife.next(s);if(lifeLog)log+=" "+lifeLog;
 const payment=VibePay.next(s);if(payment)log+=" "+payment;
 const was=s.plan;
 s.remaining={};for(const k of Object.keys(s.licenses))if(!hasSub(+k))delete s.licenses[k];
 if(was&&!accessible(was)){s.plan=0;log+=" Включилась бесплатная Искра: модель больше недоступна.";}
 else if(was&&!hasSub(was))log+=" Подписки нет, модель работает только через пакет API.";
 s.until=s.licenses[s.plan]||0;s.tokens=plans[s.plan].cap;
 if(s.project&&s.project.deadline&&s.day>s.project.deadline){
   s.project=null;s.rep=Math.max(0,s.rep-1);log+=" Срок заказа вышел, оплаты нет.";
 }
 const refs=repoGrow();if(refs)log+=" Портфолио: +"+refs+" звёзд.";
 log+=marketTick();s.log=log;write(log);
}
function start(kind,index){
 if(s.project)return write("Сначала выпусти или отмени текущий проект.");
 const offer=kind==="job"?s.market.offers.find(o=>o.id===index):null;
 if(kind==="job"&&!offer)return write("Клиент ещё не написал или предложение истекло.");
 const a=kind==="job"?jobs[offer.job]:kind==="app"?products[index]:demos[index];
 if(!a||s.rep<a[3])return;
 if(kind!=="job"&&(s.repo.some(v=>v.name===a[0])||s.releases.some(v=>v.name===a[0])))return write("Проект уже готов.");
 s.project={kind,name:a[0],goal:a[1],pay:a[2],deadline:kind==="job"?s.day+a[4]-1:0,progress:0,bugs:0,steps:0};
 if(offer)s.market.offers=s.market.offers.filter(o=>o.id!==index);
 tab="work";scrollNext=true;write("Проект начат.");
}
function action(id){
 const balance=s.money, serial=VibeLife.init(s).serial;
 const labels={rent:"Аренда",ship:"Оплата за заказ",shift:"Оплата за смену",upgrade:"Переезд",pay:"Расходы на ИИ",maintain:"Обновление продукта",next:"Платежи и возвраты"};
 if(id==="guide:done"){s.tourDone=true;write("");}
 else if(id==="guide:open"){s.tourDone=false;tab="work";scrollNext=true;write("");}
 else if(id==="rest"){write(VibeLife.rest(s).message);}
 else if(id.startsWith("incident:")){write(VibeLife.choose(s,id.slice(9)).message);}
 else if(id.startsWith("maintain:")){
   const app=s.releases[+id.slice(9)];
   if(app&&!app.patched&&s.energy>=2&&s.money>=350&&!VibeLife.init(s).events.some(e=>e.kind==="viral"&&e.name===app.name)){
      const gain=Math.max(15,Math.round(app.rate*.16));
      app.rate+=gain;app.patched=true;s.money-=350;s.energy-=2;s.xp+=4;
      VibeLife.effort(s,"qa");write("Обновление вышло. Поддержка обошлась в 350 ₽, выручка выросла на "+fmt(gain)+"/день.");
   }
 }
 else if(id==="scope:lean"||id==="scope:full"){
   const p=s.project;
   if(p&&p.kind!=="demo"&&!p.steps&&!p.scope){
      p.scope=id.slice(6);
      if(p.scope==="lean"){p.goal=Math.max(6,Math.ceil(p.goal*.75));p.pay=Math.round(p.pay*.82);write("Меньше функций, быстрее сдача. Оплата ниже на 18%.");}
      else {p.goal=Math.ceil(p.goal*1.25);p.pay=Math.round(p.pay*1.32);write("Больше функций и выше оплата, но срок не изменился.");}
   }
 }
 else if(id.startsWith("tab:")){tab=id.slice(4);notice="";confirmReset=false;scrollNext=true;}
 else if(id.startsWith("feed:")){feed=id.slice(5);tab="jobs";scrollNext=true;}
 else if(id.startsWith("job:"))start("job",+id.slice(4));
 else if(id.startsWith("app:"))start("app",+id.slice(4));
 else if(id.startsWith("demo:"))start("demo",+id.slice(5));
 else if(id.startsWith("shift:")){
   const x=shifts[+id.slice(6)];
   if(x&&s.shiftDay!==s.day&&s.energy>=x[2]){s.shiftDay=s.day;s.energy-=x[2];s.money+=x[1];VibeLife.effort(s,"shift");write("Смена закрыта: +"+fmt(x[1])+". Сегодня больше смен нет.");}
 }else if(id.startsWith("post:")){
   const r=s.repo[+id.slice(5)];
   if(r&&!r.day){r.day=s.day;r.stars=r.quality;r.views=8+r.quality*8;write("Проект в ленте: первые "+r.stars+" звезды.");}
 }else if(id==="list"){
   if(eligible()&&!s.market.listed){s.market.listed=true;s.market.next=s.day+2;write("Услуга опубликована. Первый отклик ожидается на "+s.market.next+"-й день.");}
 }else if(id==="rent"){
   const due=s.arrears||RENT;
   if(!s.arrears&&s.rentDue-s.day>=MONTH)write("Ближайший период уже оплачен.");
   else if(s.money<due)write("На аренду не хватает "+fmt(due-s.money)+".");
   else {s.money-=due;if(s.arrears)s.arrears=0;else s.rentDue+=MONTH;write("Аренда оплачена: "+fmt(due)+".");}
 }else if(id==="next")tomorrow();
 else if(id.startsWith("pay:")){
   const r=VibePay.act(s,plans,id);write(r.message);
   if(!accessible(s.plan)){s.remaining[s.plan]=s.tokens;s.plan=0;s.until=0;s.tokens=s.remaining[0]==null?plans[0].cap:s.remaining[0];}
 }else if(id.startsWith("plan:"))selectModel(+id.slice(5));
 else if(id==="upgrade"){
   const u=upgrades[s.tier+1];
   if(u&&!s.arrears&&s.money>=u[1]&&s.rep>=u[2]){s.money-=u[1];s.tier++;s.energy++;write("Переезд: "+u[0]+".");}
 }else if(id==="reset"){
   confirmReset=true;write("Новая игра сотрёт локальный прогресс.");
 }else if(id==="reset:ok"&&confirmReset){
   s=fresh();VibePay.init(s);VibeLife.init(s);tab="work";feed="code";confirmReset=false;scrollNext=true;write("Начали заново.");
 }else if(id==="reset:no"){confirmReset=false;write("");}
 else if(s.project){
   const p=s.project;
   if(id==="cancel"){
     if(p.kind==="job")s.rep=Math.max(0,s.rep-1);
     s.project=null;write("Проект отменён.");
   }else if(id==="code"||id==="manual"){
     const useAI=id==="code";
     if(p.progress>=p.goal||s.energy<(useAI?1:2)||useAI&&!spendQuery())return;
     s.energy-=useAI?1:2;
     const work=Math.max(1,(useAI?plans[s.plan].work+(s.tier>0?1:0)+(level()>=4?1:0):2+(level()>=3?1:0))-VibeLife.penalty(s));
     VibeLife.effort(s,id);
     p.progress=Math.min(p.goal,p.progress+work);
     p.steps++;
     if(useAI){const runs=p.runs||(p.runs={});runs[s.plan]=(runs[s.plan]||0)+1;if(runs[s.plan]%plans[s.plan].interval===0)p.bugs++;}
     s.xp+=useAI?2:3;mood=Date.now()+650;write(useAI?"Спринт с ИИ: +"+work+" к проекту.":"Код вручную: +"+work+" к проекту.");
   }else if(id==="qa"&&s.energy>0&&p.bugs>0){
     const assist=s.plan===3&&p.bugs>3&&spendQuery();const fixes=Math.min(p.bugs,assist?plans[3].qa:3);
     s.energy--;VibeLife.effort(s,"qa");p.bugs-=fixes;s.xp+=2;mood=Date.now()+450;write("Тесты: исправлено багов "+fixes+".");
   }else if(id==="ship"&&p.progress>=p.goal){
     if(p.kind==="job"){
       const reward=Math.round(p.pay*Math.max(.52,1-.08*p.bugs));
       const rep=p.bugs<=1?2:1;
       s.money+=reward;s.rep+=rep;s.done++;write("Заказ сдан: +"+fmt(reward)+", репутация +"+rep+".");
     }else{
       const quality=p.bugs===0?3:p.bugs<=2?2:1;
       s.repo.push({name:p.name,quality,day:0,views:0,stars:0});
       if(p.kind==="app"){
         const rate=Math.round(p.pay*Math.max(.5,1-.12*p.bugs));
         s.releases.push({name:p.name,rate});s.rep+=p.bugs<=1?2:1;write("Приложение вышло. Доход "+fmt(rate)+" в день. Можно опубликовать проект в профиле.");
       }else{tab="profile";scrollNext=true;write("Проект готов. Опубликуй его в ленте, чтобы появились звёзды.");}
     }
     const followup=VibeLife.onShip(s,p);if(followup)write(notice+" "+followup);
     s.xp+=10;s.log=notice;s.project=null;
   }
 }
 const paid=plans.filter((p,i)=>i&&hasSub(i));
 if(!s.won&&s.releases.length>=2&&paid.length&&daily()*MONTH>=RENT+VibeLife.FOOD_COST*Math.ceil(MONTH/VibeLife.FOOD_PERIOD)+VibeLife.INTERNET_COST+paid.reduce((acc,p)=>acc+p.cost,0)+(VibePay.VPN_COST||0)){
   s.won=true;write("Цель выполнена: приложения окупают аренду и активные подписки!");
 }
 if(id!=="reset:ok"){const untracked=s.money-balance-VibeLife.init(s).ledger.filter(e=>e.id>serial).reduce((a,e)=>a+e.delta,0);VibeLife.record(s,untracked,labels[id.split(":")[0]]||"Изменение баланса",id.split(":")[0]);}
 save();render();
}
const el=id=>document.getElementById(id);
const esc=x=>String(x).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const btn=(a,t,d=false,c="")=>'<button data-act="'+a+'" class="'+c+'" '+(d?"disabled":"")+'>'+esc(t)+'</button>';
const row=(h,v)=>'<div class="row"><h2>'+esc(h)+'</h2><strong class="gold">'+esc(v)+'</strong></div>';
const card=h=>'<article class="card">'+h+'</article>';
let activeChat=0, inflight=null, requestCount=0;
const clientNames=["Саша","Марина","Данил","Лена","Роман","Оля","Илья","Аня","Максим","Кира"];
const currentOffer=()=>s.market.offers.find(o=>o.id===activeChat);
function chatHistory(o){
 return o.chat||(o.chat=[{by:"client",text:"Привет! Нужно сделать «"+jobs[o.job][0]+"». У тебя есть время взяться?"}]);
}
function scripted(offer,question){
 const j=jobs[offer.job], q=question.toLowerCase();
 if(/цен|плат|руб|бюджет|сколько сто/.test(q))return "Бюджет проекта "+fmt(j[2])+". Оплата будет после сдачи. Устраивает?";
 if(/срок|день|когда|успе/.test(q))return "Могу подождать "+j[4]+" игровых дня после принятия заказа. Если возникнет задержка, лучше сразу предупреди.";
 if(/пример|рефер|похож|дизайн|вид/.test(q))return "Хочу чистый интерфейс: минимум лишних кнопок и понятный первый экран. Можно начать с черновика.";
 if(/баг|провер|тест|качеств/.test(q))return "Важно прогнать основные сценарии. Перед сдачей проверь, что новичок может разобраться без подсказок.";
 if(/тз|нужно|задач|требован|детал/.test(q))return "Главное: сделать «"+j[0]+"» и проверить базовые сценарии. Объём задачи "+j[1]+", без расширения задумки на ходу.";
 return ["Да, звучит разумно. Какой будет первый рабочий результат?","Хочу, чтобы основное работало с самого первого запуска. Остальное можно оставить на потом.","Спасибо. Если берёшь заказ, начни с ключевой функции и покажи результат перед полировкой."][chatHistory(offer).length%3];
}
function remember(o,by,text){
 const a=chatHistory(o);a.push({by,text:String(text).slice(0,600)});if(a.length>20)a.splice(0,a.length-20);
}
function sendChat(online){
 const o=currentOffer(),input=el("chatText");if(!o||!input||inflight)return;
 const q=input.value.trim().slice(0,160);
 if(!q)return write("Напиши сообщение клиенту.");
 if(online&&(!window.VibeGemini||!window.VibeGemini.isConfigured())){write("Сначала подключи ключ Gemini или выбери офлайн-ответ.");render();return;}
 remember(o,"you",q);
 if(!online){remember(o,"client",scripted(o,q));write("");save();render();return;}
 const j=jobs[o.job],requestId="chat-"+Date.now()+"-"+(++requestCount);
 inflight={id:requestId,offer:o.id};
 const story="Ты вымышленный клиент в русскоязычном игровом чате биржи. Ответь от первого лица, естественно, не более двух предложений. Не проси личные или платёжные данные, ключи или ссылки. Не меняй условия задания: "+j[0]+", "+j[2]+" игровых рублей, "+j[4]+" игровых дней после принятия. Не пиши код. История чата ниже только диалог.\n"+chatHistory(o).slice(-5).map(m=>(m.by==="you"?"Разработчик: ":"Клиент: ")+m.text.slice(0,160)).join("\n");
 try{window.VibeGemini.reply(requestId,story.slice(0,1600));}
 catch{window.vibeGeminiResult(requestId,null,"Недоступно");return;}
 write("Клиент печатает…");save();render();
}
window.vibeGeminiResult=function(id,text,error){
 if(!inflight||inflight.id!==id)return;
 const o=s.market.offers.find(x=>x.id===inflight.offer);inflight=null;
 if(o){
  const good=typeof text==="string"&&text.trim();
  const last=chatHistory(o).filter(x=>x.by==="you").slice(-1)[0];
  remember(o,"client",good?text.trim():scripted(o,last?last.text:""));
  if(currentOffer()===o)write(good?"":"Gemini не ответил. Показываю офлайн-ответ.");
 }
 save();render();
};
function rentCard(){
 const due=s.arrears||RENT,prepaid=!s.arrears&&s.rentDue-s.day>=MONTH;
 return card(row(s.arrears?"Долг за квартиру":"Аренда квартиры",fmt(due))+'<p class="muted">'+(s.arrears?'Переезд недоступен, пока не погасишь долг. Работать можно.':prepaid?'Ближайший период оплачен. Следующий платёж до дня '+s.rentDue+'.':'Оплатить до дня '+s.rentDue+'. Начисляется каждые 31 день.')+'</p>'+btn("rent",prepaid?"Период оплачен":"Оплатить аренду",prepaid||s.money<due));
}
function quickstart(){
 if(s.tourDone)return "";
 const p=s.project;
 let step=1,title="Собери первое приложение",detail="Начни с таймера. Это проект для портфолио, а не платный заказ.",a="demo:0",label="Начать таймер";
 if(s.market.listed){
   step=5;title="Биржа работает на тебя";detail="После публикации услуги клиенты пишут на второй игровой день. А пока можно выйти на смену и заработать на квартиру.";a="guide:done";label="Понятно, дальше сам";
 }else if(s.repo.some(r=>r.day)){
   step=4;title="Выставь услугу";detail=eligible()?"У тебя уже есть три звезды. Открой услугу: клиенты появятся не сразу.":"Дай проекту день-другой в ленте: как только наберёшь три звезды, откроется биржа.";a=eligible()?"list":"next";label=eligible()?"Выставить услугу":"Следующий день";
 }else if(s.repo.length){
   step=3;title="Покажи работу людям";detail="Опубликуй проект в игровой ленте. Звёзды открывают первые заказы.";a="post:0";label="Опубликовать";
 }else if(p){
   step=2;title="Сделай и проверь";const ready=p.progress>=p.goal;
   if(ready&&p.bugs&&!s.energy){detail="На проверку нужны силы. Сделай перерыв или начни следующий день.";a=VibeLife.summary(s).rested?"next":"rest";label=a==="rest"?"Сделать перерыв":"Следующий день";}
   else if(ready&&p.bugs){detail="Перед выпуском исправь баги. Так в портфолио будет больше звёзд.";a="qa";label="Запустить тесты";}
   else if(ready){detail="Всё готово! Перенеси проект в профиль, чтобы опубликовать его.";a="ship";label="В профиль";}
   else if(s.energy&&canQuery()){detail="Один запрос тратит одну энергию. Бесплатной Искры хватит для первой версии.";a="code";label="Кодить с Искрой";}
   else if(s.energy>=2){detail="Нет запросов? Можно написать ещё кусок самому за две энергии.";a="manual";label="Написать вручную";}
   else{detail="Сегодня сил или запросов больше нет. Можно продолжить завтра.";a="next";label="Следующий день";}
 }
 return '<article class="card quickstart"><div class="eyebrow">ПЕРВЫЕ ШАГИ · '+step+' / 5</div><h2>'+esc(title)+'</h2><p class="muted">'+esc(detail)+'</p><div class="buttons">'+btn(a,label,false,"primary guided")+(a==="guide:done"?"":btn("guide:done","Пропустить"))+'</div></article>';
}
function incidentCard(){
 const e=VibeLife.event(s);if(!e)return "";
 return '<article class="card incident"><div class="eyebrow">СОБЫТИЕ · РЕШИТЬ ДО ДНЯ '+e.deadline+'</div><h2>'+esc(e.title)+'</h2><p class="muted">'+esc(e.body)+'</p>'+e.options.map(o=>'<div class="decision">'+btn("incident:"+o.id,o.label,o.disabled,"primary")+'<small>'+esc(o.detail)+'</small></div>').join("")+'</article>';
}
function financeCard(){
 const life=VibeLife.summary(s);
 return card('<div class="eyebrow">ДЕНЬГИ И БЫТ</div>'+row("Журнал операций",fmt(s.money))+
   '<p class="muted">Продукты: '+fmt(VibeLife.FOOD_COST)+' каждые '+VibeLife.FOOD_PERIOD+' дн. · следующий счёт в день '+life.foodDue+
   '<br>Интернет: '+fmt(VibeLife.INTERNET_COST)+' / месяц · следующий счёт в день '+life.internetDue+
   (life.debt?'<br>Не оплачено: '+fmt(life.debt)+' (погашается по мере поступлений).':'')+'</p>'+
   '<div class="ledger">'+(life.ledger.slice(0,8).map(e=>'<p><span>День '+e.day+' · '+esc(e.label)+'</span><strong>'+ (e.delta>0?"+":"−")+fmt(Math.abs(e.delta))+'</strong></p>').join("")||'<p>Здесь появятся первые поступления и расходы.</p>')+'</div>');
}
function render(){
 el("day").textContent="ДЕНЬ "+s.day+" / УР. "+level();
 const aiStock=hasSub(s.plan)?s.tokens:VibePay.apiBalance(s,s.plan);
 el("stats").innerHTML=[[fmt(s.money),"Баланс"],[s.energy+"/"+(6+s.tier),"Энергия"],[aiStock,hasSub(s.plan)?"Лимит ИИ":"Токены API"],[stars(),"Звёзды"]].map(([n,k])=>"<div><strong>"+n+"</strong><small>"+k+"</small></div>").join("");
 el("studio").textContent=upgrades[s.tier][0].toUpperCase();
 el("plan").textContent=plans[s.plan].name.toUpperCase();
 el("notice").textContent=notice;
 el("log").textContent=s.log&&s.log!==notice?s.log:"";
 document.querySelectorAll("nav button").forEach(b=>{b.classList.toggle("active",b.dataset.act==="tab:"+tab);b.setAttribute("aria-pressed",b.dataset.act==="tab:"+tab)});
 const p=s.project;
 const life=VibeLife.summary(s);
 let body=(tab==="work"?quickstart():"")+((tab==="work"||tab==="studio")?incidentCard():"");
 if(tab==="work"){
   if(s.won)body+='<article class="card ending"><h2>Студия вышла в плюс</h2><p>Твои продукты окупают бытовые расходы и активные подписки. Можно играть дальше.</p></article>';
   if(!p)body+=card('<div class="eyebrow">ПЛАН</div><h2>'+(eligible()?"Выбери следующий проект":"Собери портфолио")+'</h2><p class="muted">'+(eligible()?"Клиенты пишут на бирже. Между заказами можно работать над своим продуктом.":"Сделай демо, опубликуй его в ленте и набери 3 звезды. После этого выстави услугу на бирже.")+'</p><div class="buttons">'+btn(eligible()?"tab:jobs":"tab:profile",eligible()?"Открыть биржу":"Открыть профиль",false,"primary")+btn("next","Следующий день")+btn("feed:shift","Обычная работа")+'</div>');
   else{
     const ready=p.progress>=p.goal,kind=p.kind==="job"?"Клиентский заказ":p.kind==="app"?"Свой продукт":"Проект в портфолио";
     const prize=p.kind==="job"?fmt(p.pay):p.kind==="app"?fmt(p.pay)+"/день":"Для профиля";
     body+=card('<div class="eyebrow">'+kind+'</div>'+row(p.name,prize)+'<div class="bar" role="progressbar" aria-valuenow="'+p.progress+'" aria-valuemax="'+p.goal+'"><i style="width:'+100*p.progress/p.goal+'%"></i></div><p>'+p.progress+'/'+p.goal+' сделано · Багов: '+p.bugs+(p.deadline?' · Сдать до дня '+p.deadline:'')+'</p><div class="buttons">'+btn("code","Кодить с ИИ",ready||s.energy<1||!canQuery(),"primary")+btn("manual","Писать самому",ready||s.energy<2)+btn("qa","Тестировать",!p.bugs||s.energy<1)+btn("next","Следующий день")+btn("ship",p.kind==="job"?"Сдать заказ":p.kind==="app"?"Выпустить":"В профиль",!ready,"primary")+btn("cancel","Отменить")+'</div>');
     if(!p.steps&&!p.scope&&p.kind!=="demo")body+=card('<div class="eyebrow">ПЕРЕД ПЕРВОЙ СТРОКОЙ КОДА</div><h2>Определи объём</h2><p class="muted">Минимальная версия: −25% работы, −18% оплаты. Расширенная: +25% работы, +32% оплаты. Можно оставить исходный план и начать кодить.</p><div class="buttons">'+btn("scope:lean","Минимум")+btn("scope:full","Расширить")+'</div>');
   }
   body+=card(row("Перерыв",life.fatigue+" / "+life.maxFatigue)+'<p class="muted">Усталость растёт, если пахать без остановки. '+(life.penalty?"Сейчас темп ниже на "+life.penalty+".":"Сейчас темп нормальный.")+'</p>'+btn("rest",life.rested?"Перерыв уже был":"Отдохнуть",life.rested||(!life.fatigue&&s.energy>=6+s.tier)));
 }else if(tab==="jobs"){
   body+=card('<h2>Биржа и подработки</h2><div class="buttons">'+btn("feed:code","Биржа",false,feed==="code"?"primary":"")+btn("feed:shift","Обычная работа",false,feed==="shift"?"primary":"")+'</div>');
   if(feed==="shift"){
      body+=card('<h2>Работа без опыта</h2><p class="muted">Оплата сразу. Одна смена за день: чем выше оплата, тем меньше сил на код.</p>'+btn("next","Следующий день"));
      for(const [i,[name,pay,energy]] of shifts.entries())body+=card(row(name,fmt(pay))+'<p class="muted">Энергия −'+energy+'</p>'+btn("shift:"+i,"Выйти на смену",s.shiftDay===s.day||s.energy<energy,"primary"));
   }else if(!s.market.listed){
      body+=card('<h2>Открыть свою услугу</h2><p class="muted">Нужен опубликованный проект и 3 звезды в профиле. Первый клиент напишет через 2 игровых дня после публикации услуги.</p><div class="buttons">'+btn("tab:profile","Портфолио")+btn("list","Выставить услугу",!eligible(),"primary")+'</div>');
   }else{
      const open=currentOffer();
      body+=card(row("Входящие",s.market.offers.length+" / 3")+'<p class="muted">Услуга «Разработка сайтов и приложений» опубликована. '+(s.market.offers.length>=3?"Ответь клиентам, чтобы освободить очередь.":"Следующий отклик не раньше дня "+s.market.next+".")+'</p>'+btn("next","Следующий день"));
      if(open){
        const j=jobs[open.job];
        body+=card('<div class="eyebrow">ЧАТ С КЛИЕНТОМ</div>'+row(clientNames[open.job],fmt(j[2]))+'<p class="muted">'+esc(j[0])+' · '+j[4]+' дн. после принятия</p><div class="chat-log">'+chatHistory(open).slice(-8).map(m=>'<p class="bubble '+(m.by==="you"?"mine":"")+'">'+esc(m.text)+'</p>').join("")+'</div><label class="chat-label" for="chatText">Сообщение без личных данных</label><textarea id="chatText" maxlength="160" placeholder="Например: что должно работать в первой версии?"></textarea><div class="buttons">'+btn("chat:offline","Ответ офлайн",!!inflight)+btn("chat:online","Ответ Gemini",!!inflight)+btn("chat:key","Настроить Gemini")+btn("job:"+open.id,"Взять заказ",!!p,"primary")+btn("chat:close","К списку")+'</div>');
      }else for(const o of s.market.offers){
        const j=jobs[o.job];body+=card(row(clientNames[o.job]+" · "+j[0],fmt(j[2]))+'<p class="muted">Ответить до дня '+o.expires+'.</p>'+btn("chat:"+o.id,"Переписка",false,"primary"));
      }
   }
 }else if(tab==="profile"){
   body+=card('<div class="eyebrow">ЛЕНТА РАЗРАБОТЧИКОВ</div>'+row("Мой профиль",stars()+" ★")+'<p class="muted">Популярность: '+count(popularity())+' просмотров · Репутация у клиентов: '+s.rep+'. Звёзды и просмотры растут после публикации, а чистые релизы набирают их быстрее.</p>'+btn("next","Следующий день"));
   for(const [i,r] of s.repo.entries())body+=card('<div class="eyebrow">'+(r.day?"ПУБЛИЧНЫЙ РЕПОЗИТОРИЙ":"ЧЕРНОВИК")+'</div>'+row(r.name,r.day?r.stars+" ★":"Готов")+'<p class="muted">'+(r.day?count(r.views)+' просмотров · опубликовано в день '+r.day:'Готов к публикации в игровой ленте.')+'</p>'+(r.day?"":btn("post:"+i,"Опубликовать",false,"primary")));
   for(const [i,[name,steps]] of demos.entries())if(!s.repo.some(r=>r.name===name))body+=card(row(name,"Демо")+'<p class="muted">'+steps+' объём · без оплаты, для портфолио</p>'+btn("demo:"+i,"Начать демо",!!p));
 }else if(tab==="ai"){
   const pay=s.pay;
   body+=card('<div class="eyebrow">КАТАЛОГ НЕЙРОСЕТЕЙ</div><h2>Доступ к моделям</h2><p class="muted">Подписка на 31 игровой день. Запросы по подписке обновляются каждый день, разовые токены API не сгорают. Это симуляция, не реальные покупки.</p><div class="buttons">'+btn("pay:vpn",pay.vpn?"VPN включён":pay.vpnUntil>s.day?"Включить VPN":"VPN · "+fmt(VibePay.VPN_COST||0),false,pay.vpn?"primary":"")+btn("pay:card",pay.card?"Карта оформлена":"Оформить карту · "+fmt(VibePay.CARD_COST),pay.card||!pay.vpn||s.money<VibePay.CARD_COST)+'</div><p class="muted">Условный криптобаланс: '+count(pay.credits)+' кр. Обмен с комиссией '+VibePay.EXCHANGE_FEE+'%. '+(pay.vpn?'VPN до дня '+(pay.vpnUntil-1)+'.':'')+'</p>');
   for(const [i,a] of plans.entries()){
     const active=i===s.plan,owned=hasSub(i),api=VibePay.apiBalance(s,i),q=VibePay.quote(s,plans,i);
     const cap=active?s.tokens:(s.remaining[i]==null?a.cap:s.remaining[i]);
     const status=i?(owned?'Подписка до дня '+(s.licenses[i]-1)+'.':q.pending?'Посредник подключит на '+q.pending.day+'-й день.':'Подписка не активна.'):"Бесплатна всегда.";
     let details='<div class="eyebrow">'+a.role+'</div>'+row(a.name,i?fmt(a.cost)+" / мес.":"Бесплатно")+'<p>'+a.desc+'</p><p class="muted model-specs">'+(owned?cap+'/'+a.cap:a.cap)+' запросов в день · Код +'+a.work+(i?' · API: '+api:'')+'</p><p class="model-gate">'+status+'</p>';
     if(i&&(owned||api))details+=btn("plan:"+i,active?"Подключена":'Подключить модель',active||!accessible(i),"primary");
     if(!i)details+=btn("plan:0",active?"Подключена":"Подключить",active,"primary");
     if(i){
       const gap=Math.max(0,(owned?q.apiCost:q.direct)-pay.credits);
       if(gap)details+='<p class="muted">Обмен '+fmt(VibePay.convertCost(gap))+' на '+count(gap)+' кр.</p>'+btn("pay:convert:"+gap,"Обменять для "+(owned?"API":"подписки"),!pay.vpn||!pay.card||s.money<VibePay.convertCost(gap));
       if(q.apiCost>pay.credits&&!owned){
         const apiGap=q.apiCost-pay.credits;
         details+=' '+btn("pay:convert:"+apiGap,"Обменять только для API",!pay.vpn||!pay.card||s.money<VibePay.convertCost(apiGap));
       }
       details+='<div class="buttons">'+(!owned&&!q.pending?btn("pay:direct:"+i,"С карты · "+count(q.direct)+" кр.",!q.canDirect)+btn("pay:agent:"+i,"Посредник · "+fmt(q.agent),!q.canAgent):"")+btn("pay:api:"+i,"Разово "+q.apiAmount+" токена API · "+count(q.apiCost)+" кр.",!q.canApi)+'</div>';
       if(q.pending)details+='<p class="muted">Ожидай, не нужно платить повторно.</p>';
     }
     body+='<article class="card model-card">'+details+'</article>';
   }
 }else{
   body+=card(row("Доход приложений",fmt(daily())+"/день")+'<p class="muted">Цель: выпустить два продукта, чтобы доход покрывал аренду, быт и подписки.</p>'+s.releases.map((r,i)=>'<div class="decision"><p>'+esc(r.name)+' · '+fmt(r.rate)+'/день</p>'+btn("maintain:"+i,r.patched?"Версия 1.1 выпущена":"Выпустить 1.1 · 350 ₽ · 2 энергии",!!r.patched||s.energy<2||s.money<350||VibeLife.init(s).events.some(e=>e.kind==="viral"&&e.name===r.name))+'</div>').join(""));
   body+=rentCard()+financeCard();
   body+=card('<h2>Управление</h2><div class="buttons">'+btn("guide:open","Открыть обучение")+btn("chat:key","Настроить Gemini")+'</div>');
   const u=upgrades[s.tier+1];if(u)body+=card(row(u[0],fmt(u[1]))+'<p class="muted">Больше энергии и выше темп. Репутация '+u[2]+'+</p>'+btn("upgrade","Переехать",!!s.arrears||s.money<u[1]||s.rep<u[2]));
   for(const [i,[name,steps,pay,rep]] of products.entries()){
      const owned=s.releases.some(a=>a.name===name);
      body+=card(row(name,fmt(pay)+"/день")+'<p class="muted">'+steps+' объём · репутация '+rep+'+</p>'+btn("app:"+i,owned?"Уже выпущено":"Разрабатывать",!!p||s.rep<rep||owned));
   }
   body+=card(confirmReset?btn("reset:no","Не сбрасывать")+btn("reset:ok","Сбросить"):btn("reset","Начать заново"));
 }
 el("panel").innerHTML=body;
 if(scrollNext){window.scrollTo(0,0);scrollNext=false;}
}
document.addEventListener("click",ev=>{
 const b=ev.target.closest("button[data-act]");if(!b||b.disabled)return;
 const a=b.dataset.act;
 if(a==="chat:offline")return sendChat(false);
 if(a==="chat:online")return sendChat(true);
 if(a==="chat:key"){
   if(window.VibeGemini)window.VibeGemini.configure();
   else {write("Настройка ключа доступна в APK.");render();}
   return;
 }
 if(a==="chat:close"){activeChat=0;render();return;}
 if(a.startsWith("chat:")){activeChat=+a.slice(5);notice="";save();render();return;}
 action(a);
});
render();
if(window.VibeRoom)window.VibeRoom.start(el("room"),()=>({tier:s.tier,day:s.day,plan:s.plan,working:Date.now()<mood,project:!!s.project}));
