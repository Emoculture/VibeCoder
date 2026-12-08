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
const MONTH=VibeHousing.TERM;
const rent=()=>VibeHousing.rent(s);
const daySummary=()=>VibeDay.summary(s,VibeHousing.sleep(s));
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
VibeLife.init(s);VibeDay.init(s);VibeCareer.init(s);VibeHome.init(s);VibeRank.init(s);VibeWork.init(s);VibeBudget.init(s);VibeSkills.init(s);VibeBiz.init(s);VibeAgenda.init(s);VibeMaintenance.init(s);VibeWorkspace.init(s);VibeRank.check(s);VibeRoadbook.capture(s);
if(continuing && typeof s.tourDone!=="boolean") s.tourDone=s.day>1||!!s.project||s.repo.length>0;
const hasSub=i=>i===0||s.licenses[i]>s.day;
const accessible=i=>i===0||s.pay.vpn&&(hasSub(i)||VibePay.apiBalance(s,i)>0);
if(!accessible(s.plan)) {s.plan=0;s.until=0;s.tokens=plans[0].cap;}
s.remaining[s.plan]=s.tokens;
let activity="",activityUntil=0, simTab="today", agendaFocus=0, workMode="tasks", profileMode="repos", tipOpen=false, guidePage="", handbookFocus=false, selectedProduct=-1, scrollProduct=false, scrollBudget=false;
let teamOpen=false,teamProduct=0,teamScope="entry", releaseBoard=-1, agendaTarget="";
let sceneDay=daySummary(), scenePlace="home";
let tab="work", feed="code", notice="", mood=0, confirmReset=false, scrollNext=false;
const fmt=n=>n.toLocaleString("ru-RU")+" ₽";
const count=n=>n.toLocaleString("ru-RU");
const level=()=>1+Math.floor(s.xp/25);
const daily=()=>VibeBiz.forecast(s).net;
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
 const result=VibeBiz.next(s);
 const hosting=Math.min(Math.max(0,result.hosting),result.gross+Math.max(0,s.money));
 s.money+=result.gross;s.energy=6+s.tier;
 VibeLife.record(s,result.gross,"Продажи приложений","product");
 s.money-=hosting;VibeLife.record(s,-hosting,"Хостинг продуктов","hosting");
 let log=result.gross?"Приложения принесли "+fmt(result.gross)+"; хостинг "+fmt(hosting)+".":"Новый день. Энергия восстановлена.";
 if(result.message)log+=" "+result.message;
 const teamReport=VibeTeam.next(s);if(teamReport)log+=" "+teamReport;
 const pilot=VibeReleaseCycle.today(s);if(pilot)log+=" "+pilot;
 const payroll=VibeWork.collect(s);if(payroll){s.money+=payroll;VibeLife.record(s,payroll,"Недельная зарплата","payroll");log+=" Пришла зарплата: "+fmt(payroll)+".";}
 for(const e of VibeCareer.settle(s)){s.money+=e.amount;VibeLife.record(s,e.amount,"Оплачен счёт: "+e.name,"invoice");log+=" Клиент оплатил "+fmt(e.amount)+" за «"+e.name+"».";}
 while(s.day>s.rentDue){s.arrears+=rent();s.rentDue+=MONTH;log+=" Аренда просрочена: "+fmt(s.arrears)+" долга.";}
 const lifeLog=VibeLife.next(s);if(lifeLog)log+=" "+lifeLog;
 const morning=VibeDay.next(s,VibeHousing.sleep(s));if(morning)log+=" "+morning;
 VibeWorkspace.next(s);
 const hostIncident=VibeIncidentLab.next(s);
 if(hostIncident.effect)applyHostIncident(hostIncident.effect);
 if(hostIncident.message)log+=" "+hostIncident.message;
 const betaReport=VibeLaunchLab.next(s);if(betaReport)log+=" "+betaReport;
 const pinned=VibeAgenda.upcoming(s)[0].pin;
 if(pinned&&!pinned.done)log+=" Сегодня в плане: "+pinned.label+".";
 const homeMessage=VibeHome.next(s);if(homeMessage)log+=" "+homeMessage;
 activity="sleep";activityUntil=Date.now()+1400;
 const payment=VibePay.next(s);if(payment)log+=" "+payment;
 const was=s.plan;
 s.remaining={};for(const k of Object.keys(s.licenses))if(!hasSub(+k))delete s.licenses[k];
 if(was&&!accessible(was)){s.plan=0;log+=" Включилась бесплатная Искра: модель больше недоступна.";}
 else if(was&&!hasSub(was))log+=" Подписки нет, модель работает только через пакет API.";
 s.until=s.licenses[s.plan]||0;s.tokens=plans[s.plan].cap;
 if(s.project&&s.project.deadline&&s.day>s.project.deadline){
   s.project=null;s.rep=Math.max(0,s.rep-1);log+=" Срок заказа вышел, оплаты нет.";
 }
 if(s.parked&&s.parked.deadline&&s.day>s.parked.deadline){s.parked=null;s.rep=Math.max(0,s.rep-1);log+=" Срок отложенного заказа вышел, оплаты нет.";}
 const refs=repoGrow();if(refs)log+=" Портфолио: +"+refs+" звёзд.";
 const devlog=VibeRank.next(s);if(devlog)log+=" "+devlog;
 const support=VibeMaintenance.next(s);if(support)log+=" "+support;
 log+=marketTick();s.log=log;write(log);
}
function start(kind,index){
 if(s.project)return write("Сначала выпусти или отмени текущий проект.");
 const offer=kind==="job"?s.market.offers.find(o=>o.id===index):null;
 if(kind==="job"&&!offer)return write("Клиент ещё не написал или предложение истекло.");
 const a=kind==="job"?jobs[offer.job]:kind==="app"?products[index]:demos[index];
 if(!a||s.rep<a[3])return;
 if(s.parked&&s.parked.name===a[0])return write("Этот проект уже в портфеле. Переключись на него.");
 if(kind!=="job"&&(s.repo.some(v=>v.name===a[0])||s.releases.some(v=>v.name===a[0])))return write("Проект уже готов.");
 s.project={kind,name:a[0],goal:a[1],pay:a[2],deadline:kind==="job"?s.day+a[4]-1:0,progress:0,bugs:0,steps:0};
 if(offer){s.project.orderId=offer.id;VibeCareer.accept(s,offer,s.project);s.market.offers=s.market.offers.filter(o=>o.id!==index);}
 tab="work";workMode="tasks";scrollNext=true;write("Проект начат.");return true;
}
function applyHostIncident(e){
 const b=s.releases[e.index]?.biz;if(!b)return;
 b.users=Math.max(0,b.users-e.usersLost);b.trust=Math.max(15,b.trust-e.trustLost);
}
const timeId=id=>/^retain:\d+:work$/.test(id)?"retain:work":id.startsWith("study:")?"career:learn":id.startsWith("devlog:")?"rank:devlog":id.endsWith(":campaign")?"biz:campaign":id.endsWith(":independent")?"biz:independent":id.startsWith("gear:")?"career:buy":/^biz:\d+:(support|interview)$/.test(id)?"biz:"+id.split(":")[2]:id;
function actionTime(tm){
 const base=VibeDay.check(s,tm),clock=VibeDay.init(s).clock;
 const cost=VibeWorkspace.duration(s,tm,base.cost,clock);
 return {...VibeDay.check(s,tm,cost),base:base.cost,clock};
}
function action(id){
 const tm=timeId(id), time=actionTime(tm);
 if(!time.ok){write(time.message);render();return;}
 let performed=false;
 const balance=s.money, serial=VibeLife.init(s).serial;
 const labels={envelope:"Перевод между конвертом и кошельком",home:"Дом и личное",biz:"Управление продуктом",gear:"Оборудование",cash:"Досрочная оплата",rent:"Аренда",housing:"Аренда и переезд",ship:"Оплата за заказ",shift:"Оплата за смену",upgrade:"Переезд",pay:"Расходы на ИИ",workspace:"Смена рабочего места",beta:"Закрытое тестирование",retain:"Проверка по договору поддержки",incidentlab:"Поддержка хостинга",maintain:"Обновление продукта",team:"Гонорар / возврат подрядчика",releasecycle:"Расходы на обновление продукта",next:"Платежи и возвраты"};
 if(id==="guide:done"){s.tourDone=true;write("");}
 else if(id==="guide:open"){s.tourDone=false;tab="work";workMode="tasks";tipOpen=false;scrollNext=true;write("");}
 else if(id==="rest"){const r=VibeLife.rest(s);write(r.message);performed=r.ok;}
 else if(id.startsWith("routine:")){const kind=id.slice(8),r=VibeDay.routine(s,kind);write(r.message);performed=r.ok;if(r.ok){activity=kind;activityUntil=Date.now()+1800;}}
 else if(id==="desk:agenda"){simTab="agenda";tab="work";workMode="home";tipOpen=false;agendaFocus=s.day;scrollNext=true;}
 else if(id.startsWith("journal:")){simTab=id.slice(8);tab="work";workMode="home";if(simTab==="agenda"&&(agendaFocus<s.day||agendaFocus>s.day+6))agendaFocus=s.day;}
 else if(id.startsWith("agenda:open:")){
   const route=id.slice(12);
   if(weekDates().some(day=>day.events.some(x=>x.route===route))){
     const [,raw]=route.split(":"),i=+raw;
     tipOpen=false;scrollNext=false;
     if(route==="rent"||route==="housing"){
       tab="work";workMode="home";agendaTarget=route==="rent"?".rent-board h2":".housing-board h2";
     } else if(route==="team"){
       tab="studio";teamOpen=true;agendaTarget=".team-board h2";
     } else if(s.releases[i]&&Number.isSafeInteger(i)&&i>=0){
       tab="studio";teamOpen=false;selectedProduct=i;
       if(route.startsWith("pilot:"))releaseBoard=i;
       agendaTarget=route.startsWith("pilot:")?".cycle-board h3":".service-beacon h3";
     }
   }
 }
 else if(id.startsWith("agenda:day:")){
   const d=+id.split(":")[2];if(Number.isInteger(d)&&d>=s.day&&d<=s.day+6)agendaFocus=d;
 }
 else if(id.startsWith("agenda:pin:")){
   const [, ,day,kind]=id.split(":");if(VibeAgenda.pin(s,+day,kind))write("Личный план обновлён.");
 }
 else if(id==="audio"&&typeof VibeSound!=="undefined"){write(VibeSound.toggle()?"Звуки игры включены.":"Звуки игры выключены.");}
 else if(id.startsWith("workspace:")){
   const k=id.slice(10),d=daySummary(),r=VibeWorkspace.choose(s,k,{clock:d.clock,weather:d.weather});
   write(r.message);
   if(r.ok){VibeDay.elapse(s,"Дорога: "+r.label,r.travel);activity="walk";activityUntil=Date.now()+1400;}
 }
 else if(id==="studio:team"||id.startsWith("studio:team:")){
   teamOpen=true;tab="studio";scrollNext=true;
   if(id.startsWith("studio:team:")){const i=+id.slice(12);if(Number.isInteger(i)&&s.releases[i])teamProduct=i;}
 }
 else if(id==="studio:overview"){teamOpen=false;tab="studio";scrollNext=true;}
 else if(id.startsWith("team:product:")){
   const i=+id.slice(13);if(Number.isInteger(i)&&s.releases[i])teamProduct=i;
 }
 else if(id.startsWith("team:scope:")){
   const scope=id.slice(11);if(["entry","quality","help"].includes(scope))teamScope=scope;
 }
 else if(id.startsWith("releaseboard:")){
   const i=+id.slice(13);if(Number.isInteger(i)&&s.releases[i])releaseBoard=releaseBoard===i?-1:i;
 }
 else if(id.startsWith("releasecycle:")){
   const [_,index,mode,brief]=id.split(":");
   const r=VibeReleaseCycle.act(s,+index,mode,brief,daySummary().minutesLeft);
   write(r.message);performed=r.ok;
   if(r.ok){VibeDay.elapse(s,r.label,r.minutes,"work");VibeLife.effort(s,"qa");activity="qa";activityUntil=Date.now()+1400;}
 }
 else if(id.startsWith("team:")){
   const [,type,indexOrId,scope,person]=id.split(":");
   const q=type==="hire"?{type,index:+indexOrId,scope,person}:{type,id:+indexOrId};
   const r=VibeTeam.act(s,q,daySummary().minutesLeft);
   write(r.message);performed=r.ok;
   if(r.ok&&r.minutes){VibeDay.elapse(s,r.label,r.minutes,"work");VibeLife.effort(s,"qa");activity="qa";activityUntil=Date.now()+1400;}
 }
 else if(id.startsWith("roadbook:path:")){VibeRoadbook.select(s,id.slice(14));workMode="roadbook";tab="work";}
 else if(id.startsWith("roadbook:go:")){
   const dest=id.slice(12);
   if(dest==="profile"||dest==="rank"){tab="profile";profileMode=dest==="rank"?"rank":"repos";scrollNext=true;}
   else if(dest==="market"){tab="jobs";feed="code";scrollNext=true;}
   else if(dest==="budget"||dest==="studio"){tab="studio";teamOpen=false;selectedProduct=-1;scrollNext=true;if(dest==="budget")scrollBudget=true;}
 }
 else if(id.startsWith("workmode:")){workMode=id.slice(9);tab="work";tipOpen=false;scrollNext=true;}
 else if(id==="tip"||id==="handbook:open"){
   tipOpen=id==="handbook:open"||!tipOpen;
   if(tipOpen){tab="work";guidePage=VibeHandbook.next(s).id;handbookFocus=true;}
 }
 else if(id.startsWith("handbook:page:")&&tipOpen){
   const page=id.slice(14);
   if(VibeHandbook.sections().some(x=>x.id===page))guidePage=page;
 }
 else if(id.startsWith("handbook:go:")&&tipOpen){
   const page=id.slice(12);
   const routes={start:["work","tasks"],home:["work","home"],orders:["jobs","code"],launch:["studio"],career:["profile","skills"],models:["ai"]};
   if(Object.prototype.hasOwnProperty.call(routes,page)){
     const [screen,view]=routes[page];tab=screen;tipOpen=false;scrollNext=true;
     if(screen==="work"){workMode=view;simTab="today";}
     if(screen==="jobs")feed=view;
     if(screen==="profile")profileMode=view;
   }
 }
 else if(id.startsWith("study:")){
   const r=VibeSkills.study(s,id.slice(6));write(r.ok?"Упражнение пройдено: "+r.exercise+".":r.reason);performed=r.ok;
 }
 else if(id.startsWith("profilemode:")){profileMode=id.slice(12);tab="profile";}
 else if(id.startsWith("envelope:")){
   const [,k,n]=id.split(":");const r=VibeBudget.move(s,k,+n);write(r.message);
 }
 else if(id==="beta:start"||id==="beta:resolve"){
   const r=VibeLaunchLab.act(s,id.slice(5));write(r.message);performed=r.ok;
   if(r.ok){VibeLife.effort(s,"qa");VibeSkills.practice(s,id==="beta:resolve"?"qa":"product");}
 }
 else if(id==="incidentlab:self"||id==="incidentlab:managed"){
   const open=VibeIncidentLab.summary(s),mode=id.slice(12);
   const r=VibeIncidentLab.act(s,mode);write(r.message);performed=r.ok;
   if(r.ok){
     if(mode==="self"){s.energy-=open.selfEnergy;VibeLife.effort(s,"qa");VibeSkills.practice(s,"product");}
     else s.money-=open.managedCost;
     if(r.effect)applyHostIncident(r.effect);
   }
 }
 else if(id.startsWith("retain:")){
   const [,raw,what]=id.split(":");const r=VibeMaintenance.act(s,+raw,what);write(r.message);performed=r.ok&&what!=="cancel"&&what!=="decline";
   if(r.ok&&what==="work"){VibeLife.effort(s,"qa");VibeSkills.practice(s,"qa");}
 }
 else if(id.startsWith("contract:")){const k=id.slice(9),r=VibeWork.contract(s,k==="leave"?k:+k);write(r.message);}
 else if(id.startsWith("devlog:")){const r=VibeRank.promote(s,+id.slice(7));performed=r.ok;write(r.message);}
 else if(id.startsWith("home:")){
    const r=VibeHome.choose(s,id.slice(5),daySummary().minutesLeft);
    if(r.ok){VibeDay.elapse(s,r.label,r.time);performed=r.ok;activity="walk";activityUntil=Date.now()+1400;}
    write(r.message);
 }
 else if(id==="portfolio:swap"){
    if(s.parked||s.project&&s.rep>=1){
      [s.project,s.parked]=[s.parked||null,s.project||null];
      write(s.project?"Открыт проект «"+s.project.name+"».":"Проект отложен. Сроки, если они есть, продолжают идти.");
    }
 }
 else if(id.startsWith("gear:")){const r=VibeCareer.buy(s,id.slice(5));write(r.message);performed=r.ok;}
 else if(id.startsWith("client:")){const r=VibeCareer.choose(s,id.slice(7));write(r.message);if(r.ok){performed=true;VibeSkills.practice(s,"clients");}}
 else if(id.startsWith("cash:")){write(VibeCareer.cashNow(s,+id.slice(5)).message);}
 else if(id.startsWith("product:")){selectedProduct=+id.slice(8);teamOpen=false;tab="studio";scrollProduct=true;}
 else if(id.startsWith("biz:")){
   const parts=id.split(":");const r=VibeBiz.act(s,+parts[1],parts.slice(2).join(":"));
   write(r.message);performed=r.ok;if(r.ok&&["interview","support","campaign","independent"].includes(parts[2]))VibeSkills.practice(s,"product");
 }
 else if(id.startsWith("incident:")){const r=VibeLife.choose(s,id.slice(9));write(r.message);performed=r.ok;}
 else if(id.startsWith("maintain:")){
   const app=s.releases[+id.slice(9)];
   if(app&&!app.patched&&s.energy>=2&&s.money>=350&&!VibeLife.init(s).events.some(e=>e.kind==="viral"&&e.name===app.name)){
      const gain=Math.max(15,Math.round(app.rate*.16));
      app.rate+=gain;app.patched=true;s.money-=350;s.energy-=2;s.xp+=4;
      VibeLife.effort(s,"qa");VibeBiz.onPatch(s,+id.slice(9));performed=true;write("Обновление вышло. Разработка и тесты обошлись в 350 ₽. Текущий прогноз: "+fmt(VibeBiz.dashboard(s,+id.slice(9)).net)+"/день.");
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
 else if(id.startsWith("tab:")){tab=id.slice(4);if(tab!=="work")tipOpen=false;notice="";confirmReset=false;scrollNext=true;}
 else if(id.startsWith("feed:")){feed=id.slice(5);tab="jobs";scrollNext=true;}
 else if(id.startsWith("job:"))performed=!!start("job",+id.slice(4));
 else if(id.startsWith("app:"))start("app",+id.slice(4));
 else if(id.startsWith("demo:"))start("demo",+id.slice(5));
 else if(id.startsWith("shift:")){
   const x=shifts[+id.slice(6)];
   if(x&&s.shiftDay!==s.day&&s.energy>=x[2]){
     s.shiftDay=s.day;s.energy-=x[2];const q=VibeWork.complete(s,+id.slice(6),x[1],x[0]);
     if(!q.scheduled)s.money+=q.money;
     VibeLife.effort(s,"shift");performed=true;write(q.scheduled?"В табеле: "+fmt(q.money)+". Зарплата придёт в день "+q.day+".":"Смена закрыта: +"+fmt(q.money)+". Сегодня больше смен нет.");
   }
 }else if(id.startsWith("post:")){
   const r=s.repo[+id.slice(5)];
   if(r&&!r.day){r.day=s.day;r.stars=r.quality;r.views=8+r.quality*8;write("Проект в ленте: первые "+r.stars+" звезды.");}
 }else if(id==="list"){
   if(eligible()&&!s.market.listed){s.market.listed=true;s.market.next=s.day+2;write("Услуга опубликована. Первый отклик ожидается на "+s.market.next+"-й день.");}
 }else if(id.startsWith("housing:")){
   const r=VibeHousing.move(s,id.slice(8),daySummary().minutesLeft);
   write(r.message);performed=r.ok;
   if(r.ok){VibeDay.elapse(s,"Переезд и ключи",r.minutes);activity="walk";activityUntil=Date.now()+1400;}
 }else if(id==="rent"){
   const due=s.arrears||rent();
   if(!s.arrears&&s.rentDue-s.day>=MONTH)write("Ближайший период уже оплачен.");
   else if(s.money+VibeBudget.init(s).rent<due)write("На аренду не хватает "+fmt(due-s.money-VibeBudget.init(s).rent)+".");
   else {const fromReserve=Math.min(due,VibeBudget.init(s).rent);s.money-=due-fromReserve;s.budget.rent-=fromReserve;if(s.arrears)s.arrears=0;else s.rentDue+=MONTH;write("Аренда оплачена: "+fmt(due)+".");}
 }else if(id==="next")tomorrow();
 else if(id.startsWith("pay:")){
   const r=VibePay.act(s,plans,id);write(r.message);
   if(!accessible(s.plan)){s.remaining[s.plan]=s.tokens;s.plan=0;s.until=0;s.tokens=s.remaining[0]==null?plans[0].cap:s.remaining[0];}
 }else if(id.startsWith("plan:"))selectModel(+id.slice(5));
 else if(id==="upgrade"){
   const u=upgrades[s.tier+1];
   if(u&&!s.arrears&&s.money>=u[1]&&s.rep>=u[2]){s.money-=u[1];s.tier++;s.energy++;write("Рабочее место улучшено: "+u[0]+".");}
 }else if(id==="reset"){
   confirmReset=true;write("Новая игра сотрёт локальный прогресс.");
 }else if(id==="reset:ok"&&confirmReset){
   s=fresh();VibePay.init(s);VibeLife.init(s);VibeDay.init(s);VibeCareer.init(s);VibeHome.init(s);VibeRank.init(s);VibeWork.init(s);VibeBudget.init(s);VibeSkills.init(s);VibeBiz.init(s);VibeAgenda.init(s);VibeMaintenance.init(s);VibeWorkspace.init(s);VibeRoadbook.init(s);teamOpen=false;teamProduct=0;teamScope="entry";releaseBoard=-1;selectedProduct=-1;simTab="today";agendaFocus=0;workMode="tasks";profileMode="repos";tipOpen=false;guidePage="";handbookFocus=false;tab="work";feed="code";confirmReset=false;scrollNext=true;write("Начали заново.");
 }else if(id==="reset:no"){confirmReset=false;write("");}
 else if(s.project){
   const p=s.project;
   if(id==="cancel"){
     if(p.kind==="job")s.rep=Math.max(0,s.rep-1);
     s.project=null;write("Проект отменён.");
   }else if(id==="code"||id==="manual"){
     const useAI=id==="code";
     const needed=VibeCareer.energy(s,id,VibeDay.init(s).clock/60);
     if(p.progress>=p.goal||s.energy<needed||useAI&&!spendQuery())return;
     s.energy-=needed;
     const work=Math.max(1,(useAI?plans[s.plan].work+(s.tier>0?1:0)+(level()>=4?1:0):2+(level()>=3?1:0)+VibeCareer.quality(s,id)+VibeSkills.perks(s).codeProgress)-VibeLife.penalty(s));
     VibeLife.effort(s,id);VibeCareer.effort(s,id,needed);performed=true;
     p.progress=Math.min(p.goal,p.progress+work);
     p.steps++;VibeCareer.tick(s,p);
     if(useAI){const runs=p.runs||(p.runs={});runs[s.plan]=(runs[s.plan]||0)+1;if(runs[s.plan]%plans[s.plan].interval===0)p.bugs++;}
     if(!useAI)VibeSkills.practice(s,"code");
     s.xp+=useAI?2:3;mood=Date.now()+650;write(useAI?"Спринт с ИИ: +"+work+" к проекту.":"Код вручную: +"+work+" к проекту.");
   }else if(id==="qa"&&s.energy>0&&p.bugs>0){
     const assist=s.plan===3&&p.bugs>3&&spendQuery();const fixes=Math.min(p.bugs,(assist?plans[3].qa:3)+VibeCareer.quality(s,"qa")+VibeSkills.perks(s).qaFixes);
     s.energy--;VibeLife.effort(s,"qa");VibeCareer.effort(s,"qa",1);VibeSkills.practice(s,"qa");performed=true;p.bugs-=fixes;s.xp+=2;mood=Date.now()+450;write("Тесты: исправлено багов "+fixes+".");
   }else if(id==="ship"&&p.progress>=p.goal&&!p.revision){
     performed=true;
     if(p.kind==="job"){
       const reward=Math.round(p.pay*Math.max(.52,1-.08*p.bugs));
       const rep=p.bugs<=1?2:1;
       const term=p.terms?Math.max(1,p.terms-VibeSkills.perks(s).invoiceDaysOff):0;
       const invoice=VibeCareer.invoice(s,{...p,terms:term},reward);VibeSkills.practice(s,"clients");
       if(!invoice)s.money+=reward;
       const retain=VibeMaintenance.onShip(s,p);
       s.rep+=rep;s.done++;const more=VibeCareer.finalize(s,p);
       write((invoice?"Заказ сдан. Счёт на "+fmt(reward)+", оплата в день "+invoice.due+".":"Заказ сдан: +"+fmt(reward)+".")+" Репутация +"+(rep+(p.revisionRep||0))+". "+[more,retain].filter(Boolean).join(" "));
     }else{
       const quality=Math.min(3,(p.bugs===0?3:p.bugs<=2?2:1)+(p.kind==="app"?VibeSkills.perks(s).launchQuality:0));
       s.repo.push({name:p.name,quality,day:0,views:0,stars:0});
       if(p.kind==="app"){
         const rate=Math.round(p.pay*Math.max(.5,1-.12*p.bugs));
         const beta=VibeLaunchLab.consume(s,p);
         const release={name:p.name,rate};s.releases.push(release);VibeBiz.init(s);
         if(beta){release.launchBeta=true;VibeBiz.onBetaLaunch(s,s.releases.length-1,beta);}
         VibeSkills.practice(s,"product");s.rep+=p.bugs<=1?2:1;write(beta?"Приложение вышло после беты. Первые участники получили доступ к стабильной версии.":"Приложение вышло. Следи за первыми пользователями и отзывами в студии.");
       }else{tab="profile";scrollNext=true;write("Проект готов. Опубликуй его в ленте, чтобы появились звёзды.");}
     }
     const followup=VibeLife.onShip(s,p);if(followup)write(notice+" "+followup);
     s.xp+=10;s.log=notice;s.project=null;
   }
 }
 if(performed)VibeAgenda.mark(s,id);
 if(performed&&time.cost){VibeDay.spend(s,tm,time.cost);VibeWorkspace.record(s,tm,time.base,time.clock);activity=tm.split(":")[0];activityUntil=Date.now()+1500;}
 const lead=VibeRank.check(s);if(lead)write((notice?notice+" ":"")+lead);
 const badges=VibeCareer.accomplishments(s);if(badges.length)write((notice?notice+" ":"")+"В журнале: «"+badges.join("», «")+"».");
 const paid=plans.filter((p,i)=>i&&hasSub(i));
 if(!s.won&&s.releases.length>=2&&!s.arrears&&!VibeLife.summary(s).debt&&s.money>=rent()+VibeLife.INTERNET_COST&&daily()*MONTH>=rent()+VibeLife.FOOD_COST*Math.ceil(MONTH/VibeLife.FOOD_PERIOD)+VibeLife.INTERNET_COST+paid.reduce((acc,p)=>acc+p.cost,0)+(VibePay.VPN_COST||0)){
   s.won=true;write("Месяц без смен. У студии есть резерв, а продукты окупают жизнь и активные подписки!");
 }
 VibeRoadbook.capture(s);
 if(typeof VibeSound!=="undefined"&&id!=="audio"&&!id.startsWith("tab:")){
   if(id==="ship"&&performed)VibeSound.play("ship");
   else if(id==="next")VibeSound.play("sleep");
   else if(s.money>balance)VibeSound.play("money");
   else if(performed&&["code","manual","qa"].includes(id))VibeSound.play("key");
 }
 if(id!=="reset:ok"){const untracked=s.money-balance-VibeLife.init(s).ledger.filter(e=>e.id>serial).reduce((a,e)=>a+e.delta,0);VibeLife.record(s,untracked,labels[id.split(":")[0]]||"Изменение баланса",id.split(":")[0]);}
 save();render();
}
const el=id=>document.getElementById(id);
const esc=x=>String(x).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const btn=(a,t,d=false,c="")=>{
 const tm=actionTime(timeId(a)), minutes=tm.cost?'<small class="action-time">'+VibeDay.duration(tm.cost)+'</small>':"";
 return '<button data-act="'+esc(a)+'" class="'+c+'" '+(d||(!tm.ok&&tm.cost)?"disabled":"")+(tm.ok?"":' title="'+esc(tm.message)+'"')+'>'+esc(t)+minutes+'</button>';
};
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
 const due=s.arrears||rent(),prepaid=!s.arrears&&s.rentDue-s.day>=MONTH;
 return '<article class="card rent-board">'+row(s.arrears?"Долг за квартиру":"Аренда квартиры",fmt(due))+'<p class="muted">'+(s.arrears?'Переезд недоступен, пока не погасишь долг. Работать можно.':prepaid?'Ближайший период оплачен. Следующий платёж до дня '+s.rentDue+'.':'Оплатить до дня '+s.rentDue+'. Начисляется каждые 31 день.')+'</p>'+btn("rent",prepaid?"Период оплачен":"Оплатить аренду",prepaid||s.money+VibeBudget.init(s).rent<due)+'</article>';
}
function housingCard(){
 const h=VibeHousing.summary(s,daySummary().minutesLeft),open=s.rentDue-s.day<=7&&!s.arrears;
 return '<article class="card housing-board"><div class="eyebrow">ДОМ · ДОГОВОР АРЕНДЫ</div>'+row(h.active.name,fmt(h.active.rent))+
   '<p>'+esc(h.active.sleep>0?"Сон: шум добавляет 30 мин к восстановлению.":h.active.sleep<0?"Сон: тишина уменьшает нужное время восстановления на 30 мин.":"Текущие условия не меняют восстановление.")+'</p>'+
   '<p class="muted">Домашний офис и оборудование остаются с тобой. Варианты доступны за 7 дней до оплаты; это не автоматическое списание.</p>'+
   (!open?'<p class="muted">'+(s.arrears?'Погаси долг, чтобы снова выбирать жильё.':'Сравнить и переехать можно с дня '+h.opens+'.')+'</p>':"")+
   (open?'<div class="housing-options">'+h.offers.filter(o=>o.id!==h.active.id).map(o=>'<section><div class="eyebrow">'+esc(o.tag)+'</div><h3>'+esc(o.name)+'</h3><div class="housing-price">'+fmt(o.rent)+' <small>/ 31 день</small></div><p>'+esc(o.detail)+'</p>'+
   decision(btn("housing:"+o.id,"Переехать · "+fmt(o.cash)+" из кошелька",!o.enabled),
     "Аренда "+fmt(o.rent)+(o.move?" + переезд "+fmt(o.move):"")+(o.fromReserve?" − "+fmt(o.fromReserve)+" из конверта":"")+" · 1 ч 30 мин"+(o.reason?" · "+o.reason:""))+'</section>').join("")+'</div>':"")+'</article>';
}
function quickstart(){
 if(s.tourDone)return "";
 const p=s.project;
 let step=1,title="Собери первое приложение",detail="Начни с таймера. Это проект для портфолио, а не платный заказ.",a="demo:0",label="Начать таймер";
 if(s.market.listed){
   step=5;title="Биржа работает на тебя";detail="Первый отклик придёт через два игровых дня. До этого можешь взять смену, погулять или поработать над своим продуктом.";a="guide:done";label="Понятно, дальше сам";
 }else if(s.repo.some(r=>r.day)){
   step=4;title="Выставь услугу";detail=eligible()?"У тебя уже есть три звезды. Открой услугу: клиенты появятся не сразу.":"Дай проекту день-другой в ленте: как только наберёшь три звезды, откроется биржа.";a=eligible()?"list":"next";label=eligible()?"Выставить услугу":"Следующий день";
 }else if(s.repo.length){
   step=3;title="Покажи работу людям";detail="Опубликуй проект в игровой ленте. Звёзды открывают первые заказы.";a="post:0";label="Опубликовать";
 }else if(p){
   step=2;title="Сделай и проверь";const ready=p.progress>=p.goal;
   if(ready&&p.bugs&&(!s.energy||!VibeDay.check(s,"qa").ok)){detail="На проверку нужны силы. Сделай перерыв или начни следующий день.";a=VibeLife.summary(s).rested||!VibeDay.check(s,"rest").ok?"next":"rest";label=a==="rest"?"Сделать перерыв":"Следующий день";}
   else if(ready&&p.bugs){detail="Перед выпуском исправь баги. Так в портфолио будет больше звёзд.";a="qa";label="Запустить тесты";}
   else if(ready&&!VibeDay.check(s,"ship").ok){detail="Версия готова. Утром останется выпустить.";a="next";label="Закончить день";}
   else if(ready){detail="Всё готово! Перенеси проект в профиль, чтобы опубликовать его.";a="ship";label="В профиль";}
   else if(s.energy&&canQuery()&&VibeDay.check(s,"code").ok){detail="Один запрос тратит одну энергию. Бесплатной Искры хватит для первой версии.";a="code";label="Кодить с Искрой";}
   else if(s.energy>=2&&VibeDay.check(s,"manual").ok){detail="Нет запросов? Можно написать ещё кусок самому за две энергии.";a="manual";label="Написать вручную";}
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
const decision=(b,detail)=>'<div class="decision">'+b+'<small>'+esc(detail)+'</small></div>';
function maintenanceCard(){
 const m=VibeMaintenance.summary(s);
 const reasons={declined:"Отклонён",expired:"Не принят",cancelled:"Прекращён",missed:"Срок пропущен",completed:"Выполнен"};
 let html='<article class="card maintenance-board"><div class="eyebrow">ПОВТОРНЫЕ КЛИЕНТЫ</div>'+row("Поддержка после сдачи",m.active.length+" / "+m.limit)+'<p class="muted">Если сдать заказ без багов и в срок, клиент может вернуться с договором. Три проверки с отдельной оплатой, не пассивный доход.</p>';
 if(!m.active.length&&!m.offers.length)html+='<p class="muted">Новых договоров нет.</p>';
 for(const x of m.offers)html+='<section class="support-record"><span class="eyebrow">ПРЕДЛОЖЕНИЕ ДО ДНЯ '+x.expires+'</span>'+row(x.name,fmt(x.pay)+" / проверка")+
   '<p class="muted">Деньги начисляются только после проверки. От предложения можно отказаться без потери репутации.</p><div class="buttons">'+btn("retain:"+x.id+":accept","Взять договор",!x.canAccept,"primary")+btn("retain:"+x.id+":decline","Отказаться")+'</div></section>';
 for(const x of m.active)html+='<section class="support-record"><span class="eyebrow">ДОГОВОР · '+x.completed+' / '+x.slots+'</span>'+row(x.name,fmt(x.pay))+
   '<p>'+esc(x.task)+'</p><p class="muted">Окно: дни '+x.nextDay+'–'+x.deadline+' · '+x.energy+' энергии. Пропущенная проверка закрывает договор и снижает репутацию.</p><div class="buttons">'+btn("retain:"+x.id+":work","Провести проверку",!x.canWork,"primary")+btn("retain:"+x.id+":cancel","Закрыть договор")+'</div></section>';
 if(m.closed.length)html+='<details class="diary-report"><summary>Завершённые договоры</summary>'+m.closed.map(x=>'<p>'+esc(x.name)+' · '+esc(reasons[x.status]||"Закрыт")+' · '+x.completed+'/'+x.slots+'</p>').join("")+'</details>';
 return html+'</article>';
}
function weekDates(){
 const f=VibeBudget.forecast(s,{rent:rent(),food:VibeLife.FOOD_COST,foodPeriod:VibeLife.FOOD_PERIOD,internet:VibeLife.INTERNET_COST,internetPeriod:VibeLife.INTERNET_PERIOD},VibeBiz.forecast(s));
 const extra=VibeMaintenance.upcoming(s).map(x=>({...x,detail:x.kind==="support-check"?"Не гарантированный доход":"Ответить на предложение"}))
   .concat(VibeLaunchLab.upcoming(s).map(x=>({...x,detail:"Закрытое тестирование"})))
   .concat(VibeIncidentLab.upcoming(s),VibeTeam.upcoming(s),VibeReleaseCycle.upcoming(s));
 if(!s.arrears&&s.rentDue-7<=s.day+6&&s.rentDue>=s.day)extra.push({day:Math.max(s.day,s.rentDue-7),kind:"housing",label:"Можно сравнить жильё",detail:"До ближайшей оплаты аренды",route:"housing"});
 return VibeAgenda.upcoming(s,{money:f.items,extra,shiftNames:shifts.map(x=>x[0])});
}
function calendarCard(buttons){
 const dates=weekDates();
 const day=dates.find(d=>d.day===agendaFocus)||dates[0], heading=VibeDay.dateAt(day.day);
 const select=dates.map(d=>{
   const date=VibeDay.dateAt(d.day), name=["пн","вт","ср","чт","пт","сб","вс"][(d.day-1)%7];
   return '<button data-act="agenda:day:'+d.day+'" aria-pressed="'+(d===day)+'" aria-label="'+esc(date.weekday+", "+date.date+", событий: "+d.events.length+(d.pin?", есть личный план":""))+'" class="'+(d===day?"primary":"")+'"><span>'+esc(name)+'</span><strong>'+esc(date.date.split(" ")[0])+'</strong>'+(d.events.length?'<i aria-hidden="true"></i>':'')+(d.pin?'<b aria-hidden="true"></b>':'')+'</button>';
 }).join("");
 const captions={deadline:"Срок",offer:"Биржа",expense:"Расход",income:"Доход",shift:"График",arrival:"ИИ","support-check":"Проверка","support-offer":"Биржа","beta-feedback":"Бета","hosting-incident":"Хостинг",team:"Команда","pilot-report":"Пилот",housing:"Дом"};
 return '<article class="card agenda-board"><div class="eyebrow">ПЛАНИРОВЩИК</div><h2>Ближайшие семь дней</h2>'+buttons+
   '<div class="agenda-dates" aria-label="Дни недели">'+select+'</div>'+
   '<h3>'+esc(heading.date)+' · игровой день '+day.day+'</h3>'+
   (day.events.length?'<ul class="agenda-list">'+day.events.map(x=>'<li class="agenda-event '+esc(x.kind)+'"><span>'+esc(captions[x.kind]||"Событие")+'</span><div>'+esc(x.label)+(x.detail?'<small>'+esc(x.detail)+'</small>':'')+(x.route?btn('agenda:open:'+x.route,'Открыть',false,'agenda-jump').replace('<button','<button aria-label="'+esc('Открыть: '+x.label)+'"'):'')+'</div></li>').join("")+'</ul>':'<p class="muted">Обязательных дел пока нет.</p>')+
   '<div class="agenda-plan"><h3>Личный приоритет</h3>'+(day.pin?'<p>'+esc(day.pin.label)+(day.pin.done?' · выполнено':' · запланировано')+'</p>':'<p class="muted">Отметь одно дело. Оно не запускается само.</p>')+
   '<div class="buttons">'+VibeAgenda.choices().map(x=>btn("agenda:pin:"+day.day+":"+x.id,x.label,!!day.pin?.done,day.pin?.id===x.id?"primary":"")).join("")+'</div></div></article>';
}
function dayCard(){
 const d=daySummary();
 const buttons='<div class="agenda-tabs">'+btn("journal:today","Сегодня",false,simTab==="today"?"primary":"")+btn("journal:agenda","Неделя",false,simTab==="agenda"?"primary":"")+btn("journal:week","Дневник",false,simTab==="week"?"primary":"")+'</div>';
 if(simTab==="agenda")return calendarCard(buttons);
 if(simTab==="week"){
   const w=d.weekReport;
   return '<article class="card week-card"><div class="eyebrow">ИГРОВАЯ НЕДЕЛЯ '+d.week+'</div><h2>Ежедневник</h2>'+buttons+
     (w?'<p class="muted">Дни '+w.fromDay+'–'+w.toDay+' · работа '+w.workHours+' ч · сон в среднем '+VibeDay.duration(w.meanSleep)+' · прогулок '+w.walks+' · ночных рывков '+w.overtimes+'.</p>':'<p class="muted">Итог появится после первых семи дней.</p>')+
     (s.log?'<details class="diary-report"><summary>Последняя сводка</summary><p>'+esc(s.log)+'</p></details>':'')+
     '<div class="ledger">'+d.recent.map(x=>'<p><span>'+esc(x.label)+'</span><strong>'+VibeDay.clockText(x.from)+'–'+VibeDay.clockText(x.to)+'</strong></p>').join("")+'</div></article>';
 }
 return '<article class="card dayboard"><div class="eyebrow">'+esc(d.weekday)+' · '+esc(d.date)+' ◇ '+esc(d.weatherLabel)+' '+d.temperature+'°</div>'+
   '<div class="row"><h2>Ритм дня</h2><strong class="gold dayclock">'+d.time+'</strong></div>'+buttons+
   '<p class="muted">Завтра '+esc(d.forecast)+'. Если лечь сейчас: '+d.plannedSleep+' сна'+(d.plannedPenalty?', −'+d.plannedPenalty+' энергии утром':'')+'.'+(d.sleepDebt?' Накопленный недосып: '+d.sleepDebtText+'.':'')+'</p>'+
   '<div class="day-actions">'+d.options.map(x=>decision(btn("routine:"+x.id,x.label,x.disabled),x.reason||x.detail)).join("")+'</div>'+
   '<div class="eyebrow">БУДИЛЬНИК НА ЗАВТРА</div><div class="buttons alarm">'+[["early","06:00"],["normal","08:00"],["late","10:00"]].map(([a,h])=>btn("routine:alarm:"+a,h,false,d.alarm===a?"primary":"")).join("")+'</div>'+
   '<div class="buttons">'+btn("next","Закончить день",false,"primary")+'</div></article>';
}
function revisionCard(){
 const r=VibeCareer.event(s);if(!r)return "";
 return '<article class="card incident"><div class="eyebrow">ПРАВКИ ПОСЛЕ СОГЛАСОВАНИЯ</div><h2>'+esc(r.title)+'</h2><p class="muted">'+esc(r.body)+'</p>'+r.choices.map(o=>decision(btn("client:"+o.id,o.label,false,"primary"),o.detail)).join("")+'</article>';
}
function careerCards(){
 const c=VibeCareer.summary(s);
 return card('<div class="eyebrow">СНАРЯЖЕНИЕ</div><h2>Рабочее место</h2>'+c.gear.map(g=>decision(btn("gear:"+g.id,g.owned?g.name+" · куплено":g.name+" · "+fmt(g.price),g.disabled),g.text+(!g.owned&&s.rep<g.rep?" Репутация "+g.rep+"+.":""))).join(""))+
  card('<div class="eyebrow">ДНЕВНИК КАРЬЕРЫ</div><h2>Вехи</h2><div class="ledger">'+c.goals.map(x=>'<p><span>'+esc(x.name)+'<br><small>'+esc(x.text)+'</small></span><strong>'+(x.day?"День "+x.day:"···")+'</strong></p>').join("")+'</div>'+
    (c.memory.length?'<p class="muted">'+esc(c.memory[0].text)+'</p>':""));
}
function budgetCard(){
 const f=VibeBudget.forecast(s,{rent:rent(),food:VibeLife.FOOD_COST,foodPeriod:VibeLife.FOOD_PERIOD,internet:VibeLife.INTERNET_COST,internetPeriod:VibeLife.INTERNET_PERIOD},VibeBiz.forecast(s));
 return '<article class="card budget-card"><div class="eyebrow">ДЕНЬГИ НА НЕДЕЛЮ</div>'+row("План до дня "+f.to,fmt(s.money))+
  '<p class="muted">Кошелёк отдельно от конвертов. Аренду можно оплатить из её конверта. Прогноз продуктов не считается гарантированной оплатой.</p>'+
  (f.shortfall?'<p class="muted"><strong>К дню '+f.riskyDay+' может не хватить '+fmt(f.shortfall)+'</strong>, если не появятся новые поступления.</p>':'<p class="muted">По известным платежам дефицита на неделе нет.</p>')+
  (f.expected?'<p class="muted">Дополнительно прогноз продуктов: '+fmt(f.expected)+' за неделю.</p>':'')+
  '<div class="ledger">'+f.items.slice(0,8).map(x=>'<p><span>День '+x.day+' · '+esc(x.label)+'</span><strong>'+(x.amount>0?"+":"−")+fmt(Math.abs(x.amount))+'</strong></p>').join("")+'</div>'+
  f.envelopes.map(x=>'<div class="decision">'+row(x.label,fmt(x.balance))+'<div class="buttons">'+btn("envelope:"+x.id+":500","Отложить до 500 ₽",s.money<=0)+btn("envelope:"+x.id+":-500","Вернуть до 500 ₽",x.balance<=0)+'</div></div>').join("")+'</article>';
}
function invoices(){
 const c=VibeCareer.summary(s);if(!c.invoices.length)return "";
 return card('<div class="eyebrow">ДЕНЬГИ В ДОРОГЕ</div><h2>Неоплаченные счета</h2>'+c.invoices.map(x=>'<div class="decision"><p>'+esc(x.name)+' · '+fmt(x.amount)+' · в день '+x.due+'</p>'+
   btn("cash:"+x.id,"Получить "+fmt(Math.floor(x.amount*.9))+" сейчас")+ '<small>Скидка клиенту 10% за досрочную оплату.</small></div>').join(""));
}
function productChart(history){
 if(!history||history.length<2)return '';
 const points=history.slice(0,7).reverse(), max=Math.max(1,...points.map(h=>h.users)),
 path=points.map((h,i)=>(6+i*228/(points.length-1)).toFixed(1)+','+(58-49*h.users/max).toFixed(1)).join(" ");
 return '<svg class="product-chart" viewBox="0 0 240 64" role="img" aria-label="Динамика пользователей за неделю"><path d="M5 18h230M5 38h230M5 58h230" fill="none" stroke="currentColor" opacity=".18"/><polyline points="'+path+'" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
}
function hostIncidentCard(x){
 if(!x)return "";
 const available=actionTime("incidentlab:self");
 return '<section class="service-beacon"><div class="eyebrow"><i aria-hidden="true"></i> СОСТОЯНИЕ СЕРВИСА · НЕСТАБИЛЬНО</div><h3>Сбой у хостинг-провайдера</h3><p>«'+esc(x.name)+'» периодически недоступен. Сам восстановится к утру дня '+x.due+', но часть пользователей успеет уйти.</p>'+
   '<div class="buttons">'+btn("incidentlab:self","Разобраться самому",!x.canSelf||!available.ok,"primary")+btn("incidentlab:managed","Поддержка · "+fmt(x.managedCost).replace(/ ₽$/," ₽"),!x.canManaged)+'</div>'+
   '<p class="service-fine">Самостоятельно: '+x.selfEnergy+' энергии. Поддержка: без затрат времени, уйдёт не больше одного пользователя.</p></section>';
}
function releaseCycleCard(i){
 const p=VibeReleaseCycle.summary(s,i,daySummary().minutesLeft);
 if(!p?.unlocked)return "";
 const a=p.active,expanded=releaseBoard===i||!!a;
 const open=btn("releaseboard:"+i,expanded?"Свернуть":"Открыть").replace("<button",'<button aria-expanded="'+expanded+'"');
 let out='<section class="cycle-board"><div class="eyebrow">РАБОТА ПОСЛЕ РЕЛИЗА · ВЕРСИЯ '+p.version+'</div><div class="cycle-title"><h3>Запросы пользователей</h3>'+(a?"":open)+'</div>';
 if(!expanded)return out+(p.briefs.every(x=>x.shipped)?'<p>Все три запрошенные функции выпущены. Внутри история версий.</p>':'<p>Выбери функцию для версии '+p.next+'. Пилот помогает проверить её до выпуска.</p>')+'</section>';
 if(a){
   const stage=a.stage==="prototype"?1:a.stage==="pilot"?(s.day>=a.due?3:2):4;
   out+='<ol class="cycle-steps" aria-label="Этапы обновления">'+["Прототип","Пилот","Отчёт","Выпуск"].map((x,j)=>'<li aria-current="'+(j+1===stage?"step":"false")+'" data-state="'+(j+1===stage?"current":j+1<stage?"done":"waiting")+'">'+x+'</li>').join("")+'</ol>';
   out+='<h4>'+esc(a.title)+'</h4>';
   if(stage===2)out+='<p>Тестовая группа уже получила версию. Отчёт в день '+a.due+'.</p>'+btn("next","Следующий день");
   if(stage===3)out+='<blockquote>'+esc(a.feedback)+'</blockquote>';
   out+=p.controls.map(x=>decision(btn("releasecycle:"+i+":"+x.id+":"+a.id,x.label+(x.cost?" · "+fmt(x.cost):""),!x.enabled,x.id==="direct"?"":"primary"),
      [x.detail,VibeDay.duration(x.minutes),x.energy+" энергии",x.reason].filter(Boolean).join(" · "))).join("");
 }else out+=p.briefs.map(x=>'<div class="cycle-request"><h4>'+esc(x.title)+'</h4><blockquote>'+esc(x.quote)+'</blockquote>'+
   (x.shipped?'<p>Выпущено в день '+x.shipped.day+'.</p>':decision(btn("releasecycle:"+i+":start:"+x.id,"Сделать прототип · "+fmt(x.cost),!x.enabled),x.reason||VibeDay.duration(x.minutes)+" · "+x.energy+" энергии"))+'</div>').join("");
 if(p.history.length)out+='<details><summary>История версий</summary>'+p.history.map((x,j)=>'<p>1.'+(p.history.length+1-j)+' · '+esc(x.title)+' · день '+x.day+' · '+(x.route==="verified"?"после пилота":"без пилота")+'</p>').join("")+'</details>';
 return out+'</section>';
}
function productCards(){
 const incident=VibeIncidentLab.summary(s);
 let body=card('<div class="eyebrow">СВОИ ПРИЛОЖЕНИЯ</div>'+row("Прогноз выручки",fmt(daily())+"/день")+'<p class="muted">После оплаты хостинга. Реальная выручка зависит от цены, числа пользователей и отзывов.</p>'+
    s.releases.map((r,i)=>btn("product:"+i,r.name+(incident?.index===i?" · сбой":""),false,selectedProduct===i?"primary":"")).join(" "));
 if(selectedProduct<0||!s.releases[selectedProduct])return body;
 const i=selectedProduct,m=VibeBiz.dashboard(s,i),r=s.releases[i];
 const past=VibeIncidentLab.history(s,i);
 const team=VibeTeam.summary(s,i);
 const stats=[["Активные",count(m.users)],["Визиты",count(m.visits)],["Пришло / ушло",count(m.joins)+" / "+count(m.churn)],["Рейтинг",m.rating+" / 5"],["Очередь поддержки",count(m.tickets)],["Прогноз / день",fmt(m.net)]];
 return body+'<article class="card product-card"><div class="eyebrow">КОНСОЛЬ ПРОДУКТА</div>'+row(m.name,m.priceLabel)+(r.launchBeta?'<p class="launch-badge">✓ Первый выпуск прошёл закрытую бету</p>':"")+
   (incident?.index===i?hostIncidentCard(incident):"")+
   '<div class="product-metrics">'+stats.map(([k,v])=>'<p><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></p>').join("")+'</div>'+productChart(m.history)+
   '<p class="muted">Продажи '+fmt(m.gross)+' · сервер '+fmt(m.hosting)+'</p>'+
   (m.offer?'<p class="muted"><strong>'+esc(m.offer.title)+'</strong><br>'+esc(m.offer.body)+' · решить до дня '+m.offer.deadline+'</p>':'')+
   m.actions.map(x=>decision(btn("biz:"+i+":"+x.id,x.label,x.disabled),x.detail)).join("")+
   decision(btn("maintain:"+i,r.patched?"Версия 1.1 выпущена":"Выпустить 1.1 · 350 ₽",!!r.patched||s.energy<2||s.money<350||VibeLife.init(s).events.some(e=>e.kind==="viral"&&e.name===r.name)),"Исправления улучшают продукт. Сначала разбери аварию, если сервер лежит.")+
   releaseCycleCard(i)+
   (team.unlocked?decision(btn("studio:team:"+i,"Подрядчики"),"Можно передать одну задачу и проверить работу перед внедрением."):"")+
   (past.length?'<details class="diary-report"><summary>История сбоев хостинга</summary>'+past.map(h=>{
     const method={self:"Исправлено самостоятельно",managed:"Служба поддержки",natural:"Восстановился сам"}[h.method];
     return '<p>Дни '+h.opened+'–'+h.closed+' · '+esc(method)+'<br>'+ (h.usersLost?'Ушло пользователей: '+h.usersLost+'.':'Без потерь аудитории.')+'</p>';
   }).join("")+'</details>':"")+
   (m.reviews.length?'<div class="ledger"><strong>Последние отзывы</strong>'+m.reviews.slice(0,4).map(x=>'<p><span>'+esc(x.text)+'</span><strong>'+x.stars+' / 5</strong></p>').join("")+'</div>':"")+
   '</article>';
}
function launchCard(p){
 const m=VibeLaunchLab.summary(s,p);
 if(!m||(!m.ready&&m.status==="unopened"))return "";
 const stage={unopened:0,testing:1,feedback:2,resolved:3,released:4}[m.status]||0;
 const steps=["Готово к тесту","Участники","Разбор","Выпуск"].map((x,i)=>'<li data-step="'+(i<stage?"complete":i===stage?"current":"next")+'"><span>'+(i<stage?"✓":i+1)+'</span>'+x+'</li>').join("");
 let body='<article class="card launch-board"><div class="eyebrow">ЛАБОРАТОРИЯ РЕЛИЗА</div><h2>Закрытая бета</h2><ol class="launch-steps" aria-label="Этапы беты">'+steps+'</ol>';
 if(m.status==="unopened")body+='<p class="muted">Собери небольшой тестовый круг, прежде чем выпускать приложение. Через два игровых дня участники пришлют отзывы. Можно выпустить обычную версию сразу.</p>'+
    '<div class="buttons">'+btn("beta:start","Пригласить тестировщиков · "+fmt(m.setupCost),!m.canStart,"primary")+'</div><p class="muted">'+(s.money<m.setupCost?'Не хватает '+fmt(m.setupCost-s.money)+'.':s.energy<m.setupEnergy?'Сегодня не хватает энергии.':!VibeDay.check(s,'beta:start').ok?'До конца дня слишком мало времени.':m.setupEnergy+' энергии за подготовку.')+'</p>';
 if(m.status==="testing")body+='<p class="launch-badge">● Тестируют: '+count(m.participants)+'</p><p class="muted">Отзывы ожидаются в день '+m.due+'. Пока можно заниматься другим проектом.</p>';
 if(m.status==="feedback"||m.status==="resolved"){
   body+='<div class="launch-reports">'+m.reports.map(x=>'<blockquote class="'+(x.actionable?"actionable":"")+'"><strong>'+esc(x.by)+'</strong><p>'+esc(x.text)+'</p></blockquote>').join("")+'</div>';
   body+=m.status==="feedback"?'<p class="muted">Разбери главную проблему перед выходом. На это уйдёт '+m.repairEnergy+' энергии.</p>'+btn("beta:resolve","Разобрать обратную связь",!m.canResolve,"primary"):'<p class="launch-badge">✓ Отзывы разобраны. Группа позовёт первых пользователей после выпуска.</p>';
 }
 return body+'</article>';
}
function hint(){
 if(!tipOpen)return "";
 const today=VibeHandbook.next(s), page=VibeHandbook.section(guidePage||today.id), pages=VibeHandbook.sections();
 const prev=VibeHandbook.navigate(page.id,"prev"),next=VibeHandbook.navigate(page.id,"next");
 const to={start:"К рабочему столу",home:"Открыть быт",orders:"Открыть биржу",launch:"Открыть студию",career:"Открыть навыки",models:"Открыть модели"};
 return '<article class="card handbook" id="playerHandbook" aria-labelledby="handbookName"><div class="eyebrow">СПРАВОЧНИК ИГРОКА</div><h2 id="handbookName" tabindex="-1">Записная книжка</h2>'+
   '<div class="handbook-today"><span class="eyebrow">ЧТО ПОПРОБОВАТЬ СЕЙЧАС</span><strong>'+esc(today.title)+'</strong><p>'+esc(today.text)+'</p></div>'+
   '<div class="handbook-pages" aria-label="Разделы справочника">'+pages.map(x=>'<button type="button" class="'+(x.id===page.id?"primary":"")+'" aria-pressed="'+(x.id===page.id)+'" data-act="handbook:page:'+esc(x.id)+'">'+esc(x.title)+'</button>').join("")+'</div>'+
   '<div class="handbook-sheet"><div class="eyebrow">'+esc(page.kicker)+'</div><h3>'+esc(page.title)+'</h3><p class="muted">'+esc(page.intro)+'</p>'+
   '<ol class="handbook-steps">'+page.steps.map(x=>'<li><strong>'+esc(x.title)+'</strong><p>'+esc(x.text)+'</p></li>').join("")+'</ol>'+
   '<p class="handbook-margin">'+esc(page.tip)+'</p>'+btn("handbook:go:"+page.id,to[page.id]||"Перейти",false,"primary")+'</div>'+
   '<div class="handbook-flip">'+(prev?btn("handbook:page:"+prev,"← Назад"):'<span></span>')+'<span>'+ (pages.findIndex(x=>x.id===page.id)+1) +' / '+pages.length+'</span>'+(next?btn("handbook:page:"+next,"Дальше →"):"<span></span>")+'</div>'+
   '<a class="creator-link" href="https://github.com/Emoculture" rel="noopener noreferrer">GitHub автора · Emoculture ↗</a>'+
   '<p class="handbook-key">На клавиатуре: <kbd>Alt</kbd> + <kbd>1</kbd>–<kbd>5</kbd> — переключить нижние вкладки.</p></article>';
}
function workspaceCard(){
 const d=daySummary(),m=VibeWorkspace.summary(s,{clock:d.clock,weather:d.weather});
 const icons={library:'<path d="M3 19V6h4v13m3 0V6h4v13m3 0 2-12 4 1-2 11M2 19h21"/>',cowork:'<path d="M3 5h18v12H3zM1 21h22m-10-4v4M7 9h10m-9 4h5"/>',coworking:'<path d="M3 5h18v12H3zM1 21h22m-10-4v4M7 9h10m-9 4h5"/>'};
 const places=m.options.filter(o=>o.id!=="home");
 return '<article class="card workspace-board"><div class="eyebrow">МЕСТО РАБОТЫ</div>'+row("Сегодня где работаем?",m.activeLabel)+
  '<p class="muted">Дом бесплатен. Если сменить место, потратишь время на дорогу, но некоторые задачи пойдут быстрее. Утром снова начинаешь дома.</p>'+
  (m.locked?'<p class="workspace-ticket">'+(m.activeId!=="home"?"Сессий со скидкой по времени: "+m.remaining:"Место закрылось. Ты снова дома.")+' · сэкономлено '+VibeDay.duration(m.savedMinutes)+'</p>':"")+
  '<div class="workspace-grid">'+places.map(o=>'<section class="workspace-place"><div><svg aria-hidden="true" viewBox="0 0 24 24">'+(icons[o.id]||icons.library)+'</svg><h3>'+esc(o.label)+'</h3></div>'+
  '<p>'+esc(o.detail)+'</p><p>'+esc(o.opens&&o.closes?o.opens+'–'+o.closes+' · '+o.effect:o.effect)+'</p>'+(o.reason?'<p>'+esc(o.reason)+'</p>':'')+
  btn("workspace:"+o.id,m.activeId===o.id?"Ты здесь":o.cost?fmt(o.cost)+" · "+VibeDay.duration(o.travel):VibeDay.duration(o.travel)+" в пути",o.disabled,m.activeId===o.id?"primary":"")+'</section>').join("")+'</div></article>';
}
function homeCard(){
 const e=VibeHome.get(s,daySummary().minutesLeft),h=VibeHome.summary(s);
 const effect=(n,label)=>n===0?"":(n>0?"+":"−")+Math.abs(n)+" "+label;
 return '<article class="card home-story"><div class="eyebrow">ЖИЗНЬ ВНЕ РАБОТЫ</div>'+row(e?e.title:"Личные сообщения","Связи: "+h.ties)+
   (e?'<p class="muted"><strong>'+esc(e.who)+'</strong><br>'+esc(e.text)+'</p>'+e.options.map(x=>{
     const tag=[x.time?VibeDay.duration(x.time):"",x.cost?fmt(x.cost):"",effect(x.energy,"энергии"),effect(x.fatigue,"усталости"),effect(x.ties,"связей")].filter(Boolean).join(" · ");
     return decision(btn("home:"+x.id,x.label,x.disabled),tag||"Без затрат");
   }).join(""):'<p class="muted">Сегодня новых сообщений нет. Можно заняться бытом или вернуться к работе.</p>')+
   (h.diary.length?'<div class="ledger">'+h.diary.slice(0,4).map(x=>'<p><span>День '+x.day+' · '+esc(x.person)+'<br>'+esc(x.text)+'</span></p>').join("")+'</div>':'')+'</article>';
}
function portfolioSlot(){
 if(!s.parked&&(!s.project||s.rep<1))return "";
 return card('<div class="eyebrow">ВТОРОЙ ПРОЕКТ</div><h2>Портфель</h2><p class="muted">'+(s.parked?esc(s.parked.name)+' · '+s.parked.progress+'/'+s.parked.goal+(s.parked.deadline?' · срок до дня '+s.parked.deadline:''):'Отложи проект, чтобы взяться за другой. Срок действующего заказа не замораживается.')+'</p>'+
    btn("portfolio:swap",s.parked?s.project?"Переключить проекты":"Вернуться к проекту":"Отложить текущий"));
}
function skillCards(){
 const sk=VibeSkills.summary(s);
 return '<article class="card skill-card"><div class="eyebrow">ЛИЧНОЕ РАЗВИТИЕ</div><h2>Учёба и практика</h2><p class="muted">Навыки растут от реальных задач. Можно выделить 75 минут и немного сил на одно упражнение в день. Учёба ускоряет прогресс, но не заменяет практику.</p></article>'+
 sk.tracks.map(t=>'<article class="card skill-card"><div class="eyebrow">'+esc(t.title)+'</div>'+row(t.name,t.xp+' опыта')+
   '<div class="bar" role="progressbar" aria-label="'+esc(t.name)+'" aria-valuenow="'+t.xp+'" aria-valuemax="32"><i style="width:'+100*t.xp/32+'%"></i></div>'+
   '<p class="muted">'+(t.nextXp===null?"Максимальный уровень.":"Далее: "+t.nextXp+" опыта и "+t.nextCases+" практических задач.")+' '+esc(t.benefit)+(t.perkActive?" Уже действует.":"")+'</p>'+
   '<h3>'+esc(t.exercise)+'</h3>'+decision(btn("study:"+t.id,"Практикум",!t.canStudy,"primary"),t.reason||"75 минут · 1 энергия")+'</article>').join("");
}
function rankingCard(){
 const r=VibeRank.standings(s);
 return '<article class="card rank-card"><div class="eyebrow">ИГРОВОЙ GITHUB · РЕПОЗИТОРИИ НЕДЕЛИ</div><h2>Рейтинг сообщества</h2><p class="muted">'+(r.rank?"Твой лучший проект: №"+r.rank+".":"Опубликуй проект и появишься в топе.")+(r.needed?" Для первого места не хватает "+r.needed+" ★.":r.firstDay?" Впервые лидерство взял в день "+r.firstDay+".":"")+'</p>'+
   '<div class="rank-table">'+r.all.map((x,i)=>'<div class="rank-row '+(x.player?"rank-player":"")+(x.id==="monolith"?" rank-monolith":"")+'"><span class="rank-num">'+(i+1)+'</span><span><strong>'+esc(x.name)+'</strong><small>'+esc(x.owner)+' · '+esc(x.description)+'</small></span><b>'+x.stars+' ★</b></div>').join("")+'</div><p class="muted">Здесь вымышленные авторы и звёзды. MONOLITH — игровая пасхалка.</p></article>';
}
function attentionCard(){
 const week=weekDates(), host=week.flatMap(d=>d.events).find(x=>x.kind==="hosting-incident");
 const now=week.slice(0,2).flatMap(d=>d.events.filter(x=>x.route==="rent"||d.day===s.day&&["team","pilot-report"].includes(x.kind)));
 if(host)now.unshift(host);
 const routes=new Set(),rows=now.filter(x=>{if(routes.has(x.route))return false;routes.add(x.route);return true;});
 if(!rows.length)return "";
 return '<aside class="card attention-board'+(host?' service-link':'')+'"><div class="eyebrow">СВОДКА СТУДИИ</div><h2>Требует внимания</h2>'+
   '<ul>'+rows.map(x=>'<li><span><strong>'+esc(x.label)+'</strong><small>'+esc(x.detail)+'</small></span>'+
   btn("agenda:open:"+x.route,"Открыть",false,"agenda-jump").replace("<button",'<button aria-label="'+esc("Открыть: "+x.label)+'"')+'</li>').join("")+'</ul>'+
   btn("desk:agenda","Весь план недели")+'</aside>';
}
function renderRail(d){
 const dates=weekDates(),today=dates[0],upcoming=dates.find(day=>day.events.length),first=upcoming?.events[0];
 const pin=today.pin;
 el("railDate").textContent=d.weekday+" · "+d.date;
 el("railSleep").textContent=d.plannedSleep+(d.plannedPenalty?" · −"+d.plannedPenalty+" энергии":" сна");
 el("railEventLabel").textContent=pin?"ЛИЧНЫЙ ПРИОРИТЕТ":first?"СЛЕДУЮЩЕЕ ДЕЛО · ДЕНЬ "+upcoming.day:"СЛЕДУЮЩЕЕ ДЕЛО";
 el("railEvent").textContent=pin?pin.label+(pin.done?" · готово":""):first?first.label:"На неделе нет обязательных дел";
}
function teamCard(){
 const m=VibeTeam.summary(s,teamProduct,daySummary().minutesLeft),a=m.active;
 const states=["В работе","Приёмка","Внедрение"];
 const current=a?["working","submitted","reviewed"].indexOf(a.stage):-1;
 const scope=m.scopes.find(b=>b.id===teamScope)||m.scopes[0];
 const toggle=(id,label,on)=>btn(id,label,false,on?"primary":"").replace("<button",'<button aria-pressed="'+on+'"');
 let out='<article class="card team-board"><header><div class="eyebrow">СТУДИЯ / РАБОТА С ЛЮДЬМИ</div><h2>Доска подрядчиков</h2><p>Одна задача за раз. Оплата из кошелька, срок в календаре, результат только после твоей приёмки.</p></header>';
 if(!m.unlocked)return out+'<div class="team-inner"><p>'+esc(m.unlockHint)+'</p>'+btn("studio:overview","Назад к продуктам")+'</div></article>';
 out+='<div class="team-inner">';
 if(a){
   out+='<section class="team-brief" data-stage="'+a.stage+'"><div class="eyebrow">'+esc(a.stageLabel)+' · ПОРУЧЕНИЕ '+a.id+'</div><h3>'+esc(a.scopeTitle)+'</h3>'+
     '<p>'+esc(a.product)+' · '+esc(a.personName)+'<br>Гонорар '+fmt(a.fee)+' · сборка в день '+a.due+(a.revisionBy?' · правки до дня '+a.revisionBy:'')+'</p>'+
     '<ol class="team-phases" aria-label="Этапы поручения">'+states.map((x,i)=>'<li data-step="'+(i===current?"current":i<current?"done":"waiting")+'">'+(i<current?"✓":i+1)+' · '+x+'</li>').join("")+'</ol>'+
     '<ul class="team-checks">'+a.checks.map(x=>'<li><span>'+esc(x.label)+'</span><b>'+ (x.passed===true?"Готово":x.passed===false?"Замечание":"Не проверено")+'</b></li>').join("")+'</ul>'+
     a.actions.map(x=>decision(btn("team:"+x.type+":"+a.id,x.label,!x.enabled,x.type==="cancel"?"":"primary"),[x.detail,x.minutes?VibeDay.duration(x.minutes):"",x.energy?x.energy+" энергии":"",x.reason].filter(Boolean).join(" · "))).join("")+
     (a.stage==="working"?btn("next","Следующий день"):"")+'</section>';
 }else{
   out+='<div class="eyebrow">ВЫБЕРИ ПРИЛОЖЕНИЕ</div><div class="buttons team-products">'+s.releases.map((r,i)=>toggle("team:product:"+i,r.name,i===teamProduct)).join("")+'</div>'+
   '<div class="eyebrow">БРИФ</div><div class="buttons team-scopes">'+m.scopes.map(b=>toggle("team:scope:"+b.id,b.title,b.id===scope.id)).join("")+'</div>'+
   '<section class="team-brief"><h3>'+esc(scope.title)+'</h3><p>'+esc(scope.brief)+'</p><p>'+esc(scope.benefit)+'</p>'+
   (scope.installed?'<p class="team-installed">Внедрено в день '+scope.installed.day+' · '+scope.installed.coverage+' из 3 пунктов</p>':
     '<div class="team-bids">'+scope.bids.map(b=>'<section class="team-bid"><div class="team-initial" aria-hidden="true">'+esc(b.name.split(" ").map(w=>w[0]).join(""))+'</div><div><h4>'+esc(b.name)+'</h4><small>'+esc(b.role)+(b.returning?' · скидка за повтор':'')+'</small>'+
      '<p><strong>'+fmt(b.fee)+'</strong> · '+b.days+' дн. · '+b.coverage+' из 3 пунктов в первой версии</p>'+
      decision(btn("team:hire:"+teamProduct+":"+scope.id+":"+b.person,"Поручить",!b.canHire,b.specialist?"primary":""),b.reason||"Бриф: 35 мин · 1 энергия")+'</div></section>').join("")+'</div>')+'</section>';
 }
 if(m.history.length)out+='<details class="team-history"><summary>Журнал поручений · '+m.history.length+'</summary>'+m.history.map(x=>'<p>День '+x.day+' · '+esc(x.scopeTitle)+' / '+esc(x.product)+'<br><small>'+esc(x.personName)+' · '+({accepted:"внедрено, "+x.coverage+" из 3",cancelled:"отменено",archived:"закрыто"})[x.outcome]+'</small></p>').join("")+'</details>';
 return out+'</div></article>';
}
function roadbookCard(){
 const r=VibeRoadbook.summary(s),p=r.selected;
 const n=v=>count(v);
 return '<article id="roadbook" class="card roadbook" data-color="'+p.theme+'">'+
   '<header class="roadbook-head"><div class="eyebrow">ЛИЧНОЕ ДЕЛО · ДЕНЬ '+s.day+'</div><h2>Маршрут студии</h2><p>Три пути. Переключайся свободно: прогресс засчитывается во всех.</p>'+
   '<div class="roadbook-stamp" aria-label="Вех пройдено '+r.done+' из '+r.total+'">'+r.done+'<small>/'+r.total+'</small></div></header>'+
   '<div class="roadbook-paths" aria-label="Направление развития">'+r.branches.map(b=>btn("roadbook:path:"+b.id,b.name,false,b.id===p.id?"primary":"").replace('<button','<button type="button" aria-pressed="'+(b.id===p.id)+'"')).join("")+'</div>'+
   '<p class="roadbook-hint">'+esc(p.hint)+'</p><ol class="roadbook-route">'+p.goals.map((g,i)=>
   '<li class="'+(g.earned?"roadbook-done":g.id===p.next?.id?"roadbook-next":"")+'"><span class="roadbook-node" aria-hidden="true">'+(g.earned?"✓":"0"+(i+1))+'</span><div class="roadbook-step">'+
   '<div class="roadbook-step-head"><h3>'+esc(g.label)+'</h3><span>'+(g.earned?"День "+g.earned:esc(g.metric)+" · "+n(Math.min(g.current,g.target))+" / "+n(g.target))+'</span></div>'+
   (!g.earned?'<p>'+esc(g.detail)+'</p><progress value="'+Math.min(g.current,g.target)+'" max="'+g.target+'" aria-label="'+esc(g.label)+'"></progress>'+btn("roadbook:go:"+g.view,g.button,false,"roadbook-link"):"")+
   '</div></li>').join("")+'</ol></article>';
}
function render(){
 sceneDay=daySummary();
 renderRail(sceneDay);
 const place=VibeWorkspace.summary(s,{clock:sceneDay.clock,weather:sceneDay.weather});
 scenePlace=place.activeId;
 const root=el("gameRoot");if(root?.dataset){root.dataset.location=scenePlace;root.dataset.housing=VibeHousing.id(s);}
 el("day").textContent="ДЕНЬ "+s.day+" / УР. "+level();
 const aiStock=hasSub(s.plan)?s.tokens:VibePay.apiBalance(s,s.plan);
 el("stats").innerHTML=[[fmt(s.money),"Баланс"],[s.energy+"/"+(6+s.tier),"Энергия"],[aiStock,hasSub(s.plan)?"Лимит ИИ":"Токены API"],[stars(),"Звёзды"]].map(([n,k])=>"<div><strong>"+n+"</strong><small>"+k+"</small></div>").join("");
 el("studio").textContent=(scenePlace==="home"?upgrades[s.tier][0]:place.activeLabel).toUpperCase();
 el("plan").textContent=plans[s.plan].name.toUpperCase();
 const summary=notice.includes("Подъём")?"День "+s.day+" · утренний итог":notice.split(/[.!?](?:\s|$)/,1)[0].slice(0,87);
 el("notice").innerHTML=notice.length>125?'<details><summary>'+esc(summary)+'</summary><p>'+esc(notice)+'</p></details>':esc(notice);
 // The long previous-day report is already available in the daily journal/notice, not duplicated on every tab.
 el("log").textContent=s.log&&s.log!==notice&&s.log.length<125?s.log:"";
 document.querySelectorAll("nav button").forEach(b=>{b.classList.toggle("active",b.dataset.act==="tab:"+tab);b.setAttribute("aria-pressed",b.dataset.act==="tab:"+tab)});
 const p=s.project;
 const life=VibeLife.summary(s);
 const homePending=VibeHome.get(s,sceneDay.minutesLeft);
 let body=tab==="work"?'<div class="work-switch">'+btn("workmode:tasks","Работа",false,workMode==="tasks"?"primary":"")+btn("workmode:home",homePending?"Быт · 1":"Быт",false,workMode==="home"?"primary":"")+btn("workmode:roadbook","Маршрут",false,workMode==="roadbook"?"primary":"")+btn("tip",tipOpen?"Закрыть подсказку":"?",false,"help-button")+'</div>'+hint():"";
 if(tab==="work"&&workMode==="roadbook"){
   body+=roadbookCard();
 }else if(tab==="work"&&workMode==="home"){
   body+=homeCard()+dayCard()+workspaceCard()+rentCard()+housingCard();
 }else if(tab==="work"){
   body+=quickstart()+revisionCard()+incidentCard()+attentionCard();
   if(s.won)body+='<article class="card ending"><div class="eyebrow">ПОСЛЕ ПЕРВОЙ ПОБЕДЫ</div><h2>Студия вышла в плюс</h2><p>Продукты уже окупают жизнь. Дальше можно собрать резерв, вырастить аудиторию или вывести свой репозиторий в топ.</p>'+'<div class="buttons">'+btn("workmode:roadbook","Открыть маршрут",false,"primary")+btn("studio:team","К подрядчикам")+'</div></article>';
   if(!p&&s.tourDone)body+='<article class="card hero-card"><div class="eyebrow">ПЛАН</div><h2>'+(eligible()?"Выбери следующий проект":"Собери портфолио")+'</h2><p class="muted">'+(eligible()?"Клиенты пишут на бирже. Между заказами можно работать над своим продуктом.":"Сделай демо, опубликуй его в ленте и набери 3 звезды. После этого выстави услугу на бирже.")+'</p><div class="buttons">'+btn(eligible()?"tab:jobs":"tab:profile",eligible()?"Открыть биржу":"Открыть профиль",false,"primary")+btn("next","Следующий день")+btn("feed:shift","Обычная работа")+'</div></article>';
   else if(p){
     const ready=p.progress>=p.goal,kind=p.kind==="job"?"Клиентский заказ":p.kind==="app"?"Свой продукт":"Проект в портфолио";
     const prize=p.kind==="job"?fmt(p.pay):p.kind==="app"?fmt(p.pay)+"/день":"Для профиля";
     body+=card('<div class="eyebrow">'+kind+'</div>'+row(p.name,prize)+'<div class="bar" role="progressbar" aria-valuenow="'+p.progress+'" aria-valuemax="'+p.goal+'"><i style="width:'+100*p.progress/p.goal+'%"></i></div><p>'+p.progress+'/'+p.goal+' сделано · Багов: '+p.bugs+(p.deadline?' · Сдать до дня '+p.deadline+(p.terms?' · Оплата через '+Math.max(1,p.terms-VibeSkills.perks(s).invoiceDaysOff)+' дн.':''):'')+'</p><div class="buttons">'+btn("code","Кодить с ИИ",ready||s.energy<1||!canQuery(),"primary")+btn("manual","Писать самому",ready||s.energy<VibeCareer.energy(s,"manual",VibeDay.init(s).clock/60))+btn("qa","Тестировать",!p.bugs||s.energy<1)+btn("next","Следующий день")+btn("ship",p.kind==="job"?"Сдать заказ":p.kind==="app"?"Выпустить":"В профиль",!ready||!!p.revision,"primary")+btn("cancel","Отменить")+'</div>');
     if(p.kind==="app")body+=launchCard(p);
     if(!p.steps&&!p.scope&&p.kind!=="demo")body+=card('<div class="eyebrow">ПЕРЕД ПЕРВОЙ СТРОКОЙ КОДА</div><h2>Определи объём</h2><p class="muted">Минимальная версия: −25% работы, −18% оплаты. Расширенная: +25% работы, +32% оплаты. Можно оставить исходный план и начать кодить.</p><div class="buttons">'+btn("scope:lean","Минимум")+btn("scope:full","Расширить")+'</div>');
   }
   if(!p&&!s.tourDone)body+=card('<div class="buttons">'+btn("next","Следующий день")+btn("feed:shift","Обычная работа")+'</div>');
   body+=portfolioSlot();
   body+=card(row("Перерыв",life.fatigue+" / "+life.maxFatigue)+'<p class="muted">Усталость растёт, если пахать без остановки. '+(life.penalty?"Сейчас темп ниже на "+life.penalty+".":"Сейчас темп нормальный.")+'</p>'+btn("rest",life.rested?"Перерыв уже был":"Отдохнуть",life.rested||(!life.fatigue&&s.energy>=6+s.tier)));
 }else if(tab==="jobs"){
   const retained=VibeMaintenance.summary(s);
   body+=card('<h2>Работа</h2><div class="agenda-tabs">'+btn("feed:code","Биржа",false,feed==="code"?"primary":"")+btn("feed:shift","Смены",false,feed==="shift"?"primary":"")+btn("feed:retain","Поддержка"+(retained.offers.length?" · "+retained.offers.length:""),false,feed==="retain"?"primary":"")+'</div>');
   if(feed==="retain"){body+=maintenanceCard();}
   else if(feed==="shift"){
      const w=VibeWork.summary(s);
      body+=card('<div class="eyebrow">ПОДРАБОТКИ И ГРАФИК</div><h2>Работа вне дома</h2><p class="muted">Одна смена в день. Разовые смены оплачиваются сразу. После трёх смен на одном месте можно взять график '+w.schedule+': выше ставка, но зарплата по понедельникам.'+(w.unpaid?' Уже начислено '+fmt(w.unpaid)+', выплата в день '+w.nextPay+'.':'')+'</p>'+btn("next","Следующий день"));
      for(const [i,[name,pay,energy]] of shifts.entries()){
        const q=VibeWork.offer(s,i,pay);
        body+=card(row(name,fmt(q.money))+'<p class="muted">Энергия −'+energy+' · '+esc(w.experience[i].level)+' · смен: '+w.experience[i].shifts+(q.scheduled?' · по графику, выплата в день '+q.day:' · разовая оплата')+'</p>'+
         '<div class="buttons">'+btn("shift:"+i,"Выйти на смену",s.shiftDay===s.day||s.energy<energy,"primary")+
         (q.canJoin?btn("contract:"+i,"Взять постоянный график"):q.canQuit?btn("contract:leave","Отказаться от графика"):"")+'</div>');
      }
   }else if(!s.market.listed){
      body+=card('<h2>Открыть свою услугу</h2><p class="muted">Нужен опубликованный проект и 3 звезды в профиле. Первый клиент напишет через 2 игровых дня после публикации услуги.</p><div class="buttons">'+btn("tab:profile","Портфолио")+btn("list","Выставить услугу",!eligible(),"primary")+'</div>');
   }else{
      const open=currentOffer();
      body+=card(row("Входящие",s.market.offers.length+" / 3")+'<p class="muted">Услуга «Разработка сайтов и приложений» опубликована. '+(s.market.offers.length>=3?"Ответь клиентам, чтобы освободить очередь.":"Следующий отклик не раньше дня "+s.market.next+".")+'</p>'+btn("next","Следующий день"));
      if(open){
        const j=jobs[open.job];
        body+=card('<div class="eyebrow">ЧАТ С КЛИЕНТОМ</div>'+row(clientNames[open.job],fmt(j[2]))+'<p class="muted">'+esc(j[0])+' · '+j[4]+' дн. после принятия</p><div class="chat-log">'+chatHistory(open).slice(-8).map(m=>'<p class="bubble '+(m.by==="you"?"mine":"")+'">'+esc(m.text)+'</p>').join("")+'</div><label class="chat-label" for="chatText">Сообщение без личных данных</label><textarea id="chatText" maxlength="160" placeholder="Например: что должно работать в первой версии?"></textarea><div class="buttons">'+btn("chat:offline","Ответ офлайн",!!inflight)+(window.VibeGemini?btn("chat:online","Ответ Gemini",!!inflight)+btn("chat:key","Настроить Gemini"):"")+btn("job:"+open.id,"Взять заказ",!!p,"primary")+btn("chat:close","К списку")+'</div>');
      }else for(const o of s.market.offers){
        const j=jobs[o.job];body+=card(row(clientNames[o.job]+" · "+j[0],fmt(j[2]))+'<p class="muted">Ответить до дня '+o.expires+'.</p>'+btn("chat:"+o.id,"Переписка",false,"primary"));
      }
   }
 }else if(tab==="profile"){
   body+='<div class="work-switch profile-switches">'+btn("profilemode:repos","Мои проекты",false,profileMode==="repos"?"primary":"")+btn("profilemode:rank","Топ GitHub",false,profileMode==="rank"?"primary":"")+btn("profilemode:skills","Навыки",false,profileMode==="skills"?"primary":"")+'</div>';
   if(profileMode==="rank"){body+=rankingCard();}
   else if(profileMode==="skills"){body+=skillCards();}
   else {
   body+=card('<div class="eyebrow">ЛЕНТА РАЗРАБОТЧИКОВ</div>'+row("Мой профиль",stars()+" ★")+'<p class="muted">Популярность: '+count(popularity())+' просмотров · Репутация у клиентов: '+s.rep+'. Звёзды и просмотры растут после публикации, а чистые релизы набирают их быстрее.</p>'+btn("next","Следующий день"));
   for(const [i,r] of s.repo.entries())body+=card('<div class="eyebrow">'+(r.day?"ПУБЛИЧНЫЙ РЕПОЗИТОРИЙ":"ЧЕРНОВИК")+'</div>'+row(r.name,r.day?r.stars+" ★":"Готов")+'<p class="muted">'+(r.day?count(r.views)+' просмотров · опубликовано в день '+r.day:'Готов к публикации в игровой ленте.')+'</p>'+(r.day?decision(btn("devlog:"+i,"Разбор изменений",VibeRank.details(s,i).disabled),VibeRank.details(s,i).detail):btn("post:"+i,"Опубликовать",false,"primary")));
   for(const [i,[name,steps]] of demos.entries())if(!s.repo.some(r=>r.name===name))body+=card(row(name,"Демо")+'<p class="muted">'+steps+' объём · без оплаты, для портфолио</p>'+btn("demo:"+i,"Начать демо",!!p));
   }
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
   const team=VibeTeam.summary(s,teamProduct,sceneDay.minutesLeft);
   if(team.unlocked||teamOpen)body+='<div class="work-switch team-switch">'+btn("studio:overview","Студия",false,teamOpen?"":"primary")+btn("studio:team",team.active?"Подрядчики · 1":"Подрядчики",false,teamOpen?"primary":"")+'</div>';
   if(teamOpen)body+=teamCard();
   else{
   body+=incidentCard()+productCards();
   body+=invoices()+rentCard()+budgetCard()+financeCard()+careerCards();
   body+=card('<h2>Управление</h2><div class="buttons">'+btn("handbook:open","Справочник")+btn("guide:open","Открыть обучение")+(window.VibeGemini?btn("chat:key","Настроить Gemini"):"")+(typeof VibeSound!=="undefined"?btn("audio",VibeSound.enabled()?"Звуки: включены":"Звуки: выключены"):"")+'</div>');
   const u=upgrades[s.tier+1];if(u)body+=card(row(u[0],fmt(u[1]))+'<p class="muted">Больше энергии и выше темп. Репутация '+u[2]+'+</p>'+btn("upgrade","Обустроить место",!!s.arrears||s.money<u[1]||s.rep<u[2]));
   for(const [i,[name,steps,pay,rep]] of products.entries()){
      const owned=s.releases.some(a=>a.name===name);
      body+=card(row(name,fmt(pay)+"/день")+'<p class="muted">'+steps+' объём · репутация '+rep+'+</p>'+btn("app:"+i,owned?"Уже выпущено":"Разрабатывать",!!p||s.rep<rep||owned));
   }
   body+=card(confirmReset?btn("reset:no","Не сбрасывать")+btn("reset:ok","Сбросить"):btn("reset","Начать заново"));
   }
 }
 el("panel").innerHTML=body;
 if(handbookFocus&&typeof document.querySelector==="function"){
   const heading=document.querySelector("#handbookName");
   if(heading){heading.focus({preventScroll:true});heading.scrollIntoView({block:"start"});}
   handbookFocus=false;
 }
 if(scrollNext){window.scrollTo(0,0);scrollNext=false;}
 if(scrollBudget&&typeof document.querySelector==="function"){document.querySelector(".budget-card")?.scrollIntoView({block:"start"});scrollBudget=false;}
 if(agendaTarget&&typeof document.querySelector==="function"){
   const heading=document.querySelector(agendaTarget);agendaTarget="";
   if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});heading.scrollIntoView({block:"start"});}
 }
 if(scrollProduct&&typeof document.querySelector==="function"){const dest=document.querySelector(".product-card");if(dest)dest.scrollIntoView({block:"start"});scrollProduct=false;}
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
if(window.VibeRoom)window.VibeRoom.start(el("room"),()=>{
 const d=sceneDay;return {tier:s.tier,day:s.day,plan:s.plan,working:scenePlace==="home"&&Date.now()<mood,project:!!s.project,hour:d.clock/60,weather:d.weather,activity:scenePlace!=="home"?"shift":Date.now()<activityUntil?activity:"",gear:VibeCareer.init(s).gear};
});
