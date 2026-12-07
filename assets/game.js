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
try {
 const old=JSON.parse(localStorage.getItem(key));
 if(old&&Number.isInteger(old.day)&&Array.isArray(old.releases)){
   s={...s,...old,version:3};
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
 let log=income?"Приложения принесли "+fmt(income)+".":"Новый день. Энергия восстановлена.";
 while(s.day>s.rentDue){s.arrears+=RENT;s.rentDue+=MONTH;log+=" Аренда просрочена: "+fmt(s.arrears)+" долга.";}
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
 if(id.startsWith("tab:")){tab=id.slice(4);notice="";confirmReset=false;scrollNext=true;}
 else if(id.startsWith("feed:")){feed=id.slice(5);tab="jobs";scrollNext=true;}
 else if(id.startsWith("job:"))start("job",+id.slice(4));
 else if(id.startsWith("app:"))start("app",+id.slice(4));
 else if(id.startsWith("demo:"))start("demo",+id.slice(5));
 else if(id.startsWith("shift:")){
   const x=shifts[+id.slice(6)];
   if(x&&s.shiftDay!==s.day&&s.energy>=x[2]){s.shiftDay=s.day;s.energy-=x[2];s.money+=x[1];write("Смена закрыта: +"+fmt(x[1])+". Сегодня больше смен нет.");}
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
   s=fresh();VibePay.init(s);tab="work";feed="code";confirmReset=false;scrollNext=true;write("Начали заново.");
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
     const work=useAI?plans[s.plan].work+(s.tier>0?1:0)+(level()>=4?1:0):2+(level()>=3?1:0);
     p.progress=Math.min(p.goal,p.progress+work);
     p.steps++;
     if(useAI){const runs=p.runs||(p.runs={});runs[s.plan]=(runs[s.plan]||0)+1;if(runs[s.plan]%plans[s.plan].interval===0)p.bugs++;}
     s.xp+=useAI?2:3;mood=Date.now()+650;write(useAI?"Спринт с ИИ: +"+work+" к проекту.":"Код вручную: +"+work+" к проекту.");
   }else if(id==="qa"&&s.energy>0&&p.bugs>0){
     const assist=s.plan===3&&p.bugs>3&&spendQuery();const fixes=Math.min(p.bugs,assist?plans[3].qa:3);
     s.energy--;p.bugs-=fixes;s.xp+=2;mood=Date.now()+450;write("Тесты: исправлено багов "+fixes+".");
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
     s.xp+=10;s.log=notice;s.project=null;
   }
 }
 const paid=plans.filter((p,i)=>i&&hasSub(i));
 if(!s.won&&s.releases.length>=2&&paid.length&&daily()*MONTH>=RENT+paid.reduce((acc,p)=>acc+p.cost,0)+(VibePay.VPN_COST||0)){
   s.won=true;write("Цель выполнена: приложения окупают аренду и активные подписки!");
 }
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
 let body="";
 if(tab==="work"){
   if(s.won)body+='<article class="card ending"><h2>Студия вышла в плюс</h2><p>Твои продукты окупают аренду и активные подписки. Можно играть дальше.</p></article>';
   if(!p)body+=card('<div class="eyebrow">ПЛАН</div><h2>'+(eligible()?"Выбери следующий проект":"Собери портфолио")+'</h2><p class="muted">'+(eligible()?"Клиенты пишут на бирже. Между заказами можно работать над своим продуктом.":"Сделай демо, опубликуй его в ленте и набери 3 звезды. После этого выстави услугу на бирже.")+'</p><div class="buttons">'+btn(eligible()?"tab:jobs":"tab:profile",eligible()?"Открыть биржу":"Открыть профиль",false,"primary")+btn("next","Следующий день")+btn("feed:shift","Обычная работа")+'</div>');
   else{
     const ready=p.progress>=p.goal,kind=p.kind==="job"?"Клиентский заказ":p.kind==="app"?"Свой продукт":"Проект в портфолио";
     const prize=p.kind==="job"?fmt(p.pay):p.kind==="app"?fmt(p.pay)+"/день":"Для профиля";
     body+=card('<div class="eyebrow">'+kind+'</div>'+row(p.name,prize)+'<div class="bar" role="progressbar" aria-valuenow="'+p.progress+'" aria-valuemax="'+p.goal+'"><i style="width:'+100*p.progress/p.goal+'%"></i></div><p>'+p.progress+'/'+p.goal+' сделано · Багов: '+p.bugs+(p.deadline?' · Сдать до дня '+p.deadline:'')+'</p><div class="buttons">'+btn("code","Кодить с ИИ",ready||s.energy<1||!canQuery(),"primary")+btn("manual","Писать самому",ready||s.energy<2)+btn("qa","Тестировать",!p.bugs||s.energy<1)+btn("next","Следующий день")+btn("ship",p.kind==="job"?"Сдать заказ":p.kind==="app"?"Выпустить":"В профиль",!ready,"primary")+btn("cancel","Отменить")+'</div>');
   }
   body+=rentCard();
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
   body+=card(row("Доход приложений",fmt(daily())+"/день")+'<p class="muted">Цель: выпустить два продукта, чтобы доход покрывал аренду и подписки.</p>'+s.releases.map(r=>'<p>'+esc(r.name)+' · '+fmt(r.rate)+'/день</p>').join(""));
   body+=rentCard();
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
// Orthographic 3D projection of room geometry, rendered at pixel-art resolution.
const canvas=el("room"), g=canvas.getContext("2d");
const iso=(x,y,z)=>[Math.round(133+(x-y)*7.5),Math.round(49+(x+y)*3.35-z*7.5)];
function poly(points,fill){g.fillStyle=fill;g.beginPath();points.forEach((v,i)=>{const a=iso(...v);if(!i)g.moveTo(...a);else g.lineTo(...a);});g.closePath();g.fill();}
function box(x,y,z,w,d,h,colors){
 const X=x+w,Y=y+d,Z=z+h;
 poly([[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]],colors[1]);
 poly([[X,y,z],[X,Y,z],[X,Y,Z],[X,y,Z]],colors[2]);
 poly([[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]],colors[0]);
}
function scene(){
 const t=Date.now(), active=t<mood;
 g.fillStyle="#151f39";g.fillRect(0,0,270,123);
 for(let i=0;i<53;i++){g.fillStyle=i%8?"#273651":"#536283";g.fillRect((i*71)%269,(i*37)%109,1,1);}
 const wallLeft=s.tier===2?"#4c4365":"#334568",wallRight=s.tier===2?"#63507a":"#45567b";
 poly([[0,0,0],[0,9,0],[0,9,5.5],[0,0,5.5]],wallLeft);
 poly([[0,0,0],[10,0,0],[10,0,5.5],[0,0,5.5]],wallRight);
 poly([[4,.015,2],[8,.015,2],[8,.015,4.7],[4,.015,4.7]],"#1a2a46");
 poly([[4.25,.04,2.2],[7.75,.04,2.2],[7.75,.04,4.45],[4.25,.04,4.45]],"#779eca");
 poly([[5.9,.05,2.2],[6.05,.05,2.2],[6.05,.05,4.45],[5.9,.05,4.45]],"#3a4b70");
 for(let x=0;x<10;x++)for(let y=0;y<9;y++)poly([[x,y,0],[x+1,y,0],[x+1,y+1,0],[x,y+1,0]],(x+y)%2?"#34405d":"#3a4765");
 box(0,9,-.38,10,.1,.38,["#1b243a","#1b243a","#182137"]);
 box(10,0,-.38,.1,9,.38,["#1b243a","#1b243a","#182137"]);
 poly([[4.5,4.5,.015],[8.6,4.5,.015],[8.6,7.8,.015],[4.5,7.8,.015]],"#525287");
 poly([[4.8,4.8,.025],[8.3,4.8,.025],[8.3,7.5,.025],[4.8,7.5,.025]],"#61629a");
 box(.45,1.3,0,1.35,1.2,2.35,["#aa8170","#7b5656","#67465b"]);
 box(.45,3.55,0,1.6,2.6,.6,["#544662","#403553","#342b4c"]);
 box(.45,3.55,.6,1.6,2.6,.36,["#887eb2","#675d8d","#514b7d"]);
 box(.45,3.55,.96,1.6,.78,.22,["#e2cbce","#bba2b0","#a28b9f"]);
 if(s.tier){box(7.7,.7,0,1.2,.9,1.4,["#577094","#32507a","#283a61"]);box(7.95,.85,1.5,.6,.5,.75,["#83c8ad","#4d8c77","#416c65"]);}
 const D=["#bf9473","#846055","#6e4b54"];
 for(const x of [3.2,6.6])for(const y of [2.4,3.6])box(x,y,0,.2,.2,1.38,D);
 box(2.95,2.2,1.4,4.1,1.8,.22,D);
 const display=active?"#ffce7b":s.plan?"#71f0bf":"#86a9fb";
 box(4.08,2.55,1.62,1.8,.46,.10,["#60738f","#354767","#2a3551"]);
 box(4.18,2.45,1.78,1.6,.14,1.20,["#8192b0",display,"#4c5c7f"]);
 box(4.4,2.6,2.01,.92,.01,.095,[display,"#263950","#263950"]);
 box(4.46,3.12,1.62,1.05,.43,.09,["#1d2b45","#11182d","#11182d"]);
 if(s.plan)box(6.11,2.45,1.74,.56,.14,.76,["#96a4c0","#6bd1df","#4c5c7f"]);
 box(4.26,4.45,0,1.05,.85,.58,["#669296","#365b74","#304c65"]);
 box(4.29,4.48,.57,.99,.78,.50,["#526a8f","#3d5175","#35466d"]);
 const bounce=active?Math.sin(t/50)*.07:0;
 box(4.48,4.46,1.06, .65,.58,.67,["#78ceba","#65aab0","#4b8297"]);
 box(4.47,4.46,1.73+bounce,.68,.59,.56,["#e4b392","#c68f79","#af746c"]);
 box(4.44,4.45,2.2+bounce,.73,.60,.21,["#3a333d","#372c3b","#2c2737"]);
 box(8.43,6.3,0,.63,.64,.59,["#dd946d","#a25e52","#814f4c"]);
 box(8.36,6.23,.57,.75,.73,.48,["#68c299","#388f7c","#316c69"]);
 if(s.tier===2){box(7.45,4.5,0,.95,.8,1.55,["#7484a1","#4f6384","#3d4d70"]);box(7.55,4.58,1.54,.35,.32,.11,["#74f2c0","#4cb18d","#447c77"]);}
 requestAnimationFrame(scene);
}
requestAnimationFrame(scene);
