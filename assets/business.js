"use strict";

// Fictional, deterministic product operations. No networking, timers or sales outside the game.
// release.rate is deliberately read-only here: the outage and patch systems own it.
const VibeBiz = (() => {
  const tariffs = {
    community: {label:"Доступный", price:0.72, convert:1.55, loss:0.72},
    standard:  {label:"Базовый",   price:1.00, convert:1.00, loss:1.00},
    pro:       {label:"Профи",     price:1.42, convert:0.70, loss:1.35}
  };
  const names=["Лёня","Маша","Ира","Кирилл","Даша","Рустам","Алиса","Никита","Денис","Вика"];
  const MAX_USERS=100000, MAX_TICKETS=40, MAX_HISTORY=14, MAX_REVIEWS=5;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const int=(n,fallback=0,lo=0,hi=10000000)=>Number.isFinite(n)?clamp(Math.round(n),lo,hi):fallback;
  const day=s=>int(s.day,1,1);
  function hash(t) {
    let a=2166136261;
    for (let i=0;i<t.length;i++) a=Math.imul(a^t.charCodeAt(i),16777619);
    return a>>>0;
  }
  const inWindow=(deadline,today)=>!!deadline&&today<=deadline;
  const push=(list,entry,limit)=>{list.unshift(entry);if(list.length>limit)list.length=limit;};

  function get(s,release){
    const today=day(s);
    if(!release.biz||release.biz.version!==1){
      // Bootstrap at today, never bill/reroll events for days before migration.
      const qualityEntry=(Array.isArray(s.repo)?s.repo:[]).find(x=>x.name===release.name);
      const quality=int(qualityEntry&&qualityEntry.quality,2,1,3);
      const initial=Math.max(14,Math.round(int(release.rate,0)/7));
      release.biz={version:1,start:today,settled:today,seed:hash(String(release.name)),
        base:initial,users:initial,quality:55+quality*5+(release.patched?8:0),trust:67,
        price:"standard",changedDay:0,campaignUntil:0,campaignDay:0,interviewDay:0,supportDay:0,
        insightUntil:0,partnerUntil:0,organicUntil:0,deal:"none",deadline:0,
        visits:0,joins:0,churn:0,tickets:Math.max(1,Math.floor(initial/28)),history:[],reviews:[]};
    }
    return release.biz;
  }
  function init(s){
    for(const release of s.releases||[])get(s,release);
  }
  function usable(s,index){
    return Number.isSafeInteger(index)&&index>=0&&Array.isArray(s.releases)&&index<s.releases.length;
  }
  function quote(release,b,settlementDay){
    const plan=tariffs[b.price]||tariffs.standard;
    // A royalty is already withheld from the store payout, never counted as a second cash charge.
    const share=inWindow(b.partnerUntil,settlementDay)?0.22:0;
    const grossSales=int(Math.round(int(release.rate)*b.users/Math.max(1,b.base)*plan.price));
    const royalty=Math.round(grossSales*share);
    const gross=grossSales-royalty;
    const hostingListPrice=Math.round(16+0.58*b.users+(b.campaignUntil>=settlementDay?8:0));
    // Starter-host contract is usage-capped at the store payout. A product cannot bankrupt the save.
    const hosting=Math.min(gross,hostingListPrice);
    return {gross,hosting,net:gross-hosting,royalty,grossSales};
  }
  function forecast(s){
    const sum={gross:0,hosting:0,net:0,royalty:0};
    for(const r of s.releases||[]){
      const v=quote(r,get(s,r),day(s)+1);for(const k of Object.keys(sum))sum[k]+=v[k];
    }
    return sum;
  }
  function newReview(b,today,stars,text) {
    const by=names[(b.seed+today*13+b.reviews.length*3)%names.length];
    push(b.reviews,{day:today,stars,by,text},MAX_REVIEWS);
  }
  function rating(b){
    const q=2.1+b.quality/100+b.trust*.0135-Math.min(.8,b.tickets/Math.max(8,b.base*.5))+
      (b.price==="community"?.16:0);
    return Math.round(clamp(q,1,5)*10)/10;
  }
  function advance(s,r,b,today){
    const plan=tariffs[b.price]||tariffs.standard;
    const seed=hash(b.seed+":"+today),age=today-b.start;
    const power=clamp(b.users/(b.base*5.2),0,1.05); // finite reachable audience: growth slows near saturation
    const noise=.87+(seed%31)/100;
    const wave=((today-1)%7===5||(today-1)%7===6)?0.83:1.04;
    const paid=inWindow(b.campaignUntil,today), feature=inWindow(b.partnerUntil,today), earned=inWindow(b.organicUntil,today);
    const outage=(s.life&&Array.isArray(s.life.events)?s.life.events:[]).some(e=>e.kind==="viral"&&e.name===r.name);
    const traffic=(11+b.base*.30+Math.sqrt(b.users)*1.5)*(1+b.trust/215)*noise*wave*
      (paid?2.45:1)*(feature?1.55:1)*(earned?1.20:1);
    const visits=Math.max(2,Math.round(traffic));
    const joinRate=(.095+b.quality*.00065+b.trust*.00034)*(1-Math.min(.9,power))*
      plan.convert*(inWindow(b.insightUntil,today)?1.22:1)*(outage?.45:1);
    const joinNoise=((seed>>>8)%100)/100;
    const joins=int(Math.floor(visits*joinRate+joinNoise),0,0,MAX_USERS-b.users);
    const load=Math.min(1,b.tickets/Math.max(8,b.base*.25));
    const churnRate=(.014+(100-b.trust)*.00022+load*.018+(outage?.032:0))*plan.loss;
    const churn=int(Math.floor(b.users*churnRate+((seed>>>16)%100)/100),0,0,b.users);
    b.users=clamp(b.users+joins-churn,0,MAX_USERS);
    // New users ask setup questions; unresolved support requests also lower recommendation and retention.
    const inflow=Math.floor(joins*(.052+(100-b.quality)*.0011)+b.users*.002+((seed>>>3)%100)/100);
    b.tickets=clamp(b.tickets+inflow-(b.tickets>4&&today%3===0?1:0),0,MAX_TICKETS);
    b.trust=clamp(b.trust+(load>.65?-2:load<.22&&today%3===0?1:0)-(outage?2:0),15,96);
    b.visits=visits;b.joins=joins;b.churn=churn;
    if(age>0&&(age===1||age%3===0)){
      if(outage)newReview(b,today,2,"После поста друзей попытался войти. Регистрация так и не открылась.");
      else if(load>.6)newReview(b,today,2,"Второй раз пишу в поддержку. Приложение нравится, но ответа так и нет.");
      else if(b.price==="pro"&&b.quality<76)newReview(b,today,3,"Профи-тариф дороговат. За такую цену жду меньше шероховатостей.");
      else if(inWindow(b.insightUntil,today))newReview(b,today,5,"Меня спросили, что мешает начать. Здорово, что разработчик слушает.");
      else if(b.supportDay&&today-b.supportDay<=2)newReview(b,today,5,"Мне ответил сам автор. За пять минут разобрались, оставляю подписку.");
      else if(b.price==="community")newReview(b,today,4,"Взял доступный тариф. Уже посоветовал ребятам из чата.");
      else if(b.quality>=77)newReview(b,today,5,"После обновления всё работает ровно. Теперь это мой ежедневный инструмент.");
      else newReview(b,today,4,age%2?"Поставил на пробу, а теперь открываю каждый день.":"Наткнулась в подборке. Пока удобно, пару мелочей бы допилить.");
    }
    if(b.deal==="none"&&age>=6){b.deal="offered";b.deadline=today+2;return "«"+r.name+"»: редакция каталога предложила место в подборке.";}
    if(b.deal==="offered"&&today>b.deadline){b.deal="expired";return "«"+r.name+"»: выпуск подборки закрыт. Продукт остаётся независимым.";}
    return "";
  }
  function next(s){
    const today=day(s),sum={gross:0,hosting:0,net:0,royalty:0,message:""};
    const messages=[];
    for(const r of s.releases||[]){
      const b=get(s,r);
      if(b.settled>=today)continue;
      // Split the opening user cohort's revenue and costs, then settle acquisition and churn for the following payout.
      const value=quote(r,b,today);
      for(const k of ["gross","hosting","net","royalty"])sum[k]+=value[k];
      const message=advance(s,r,b,today);if(message)messages.push(message);
      push(b.history,{day:today,users:b.users,net:value.net,visits:b.visits,joins:b.joins,churn:b.churn},MAX_HISTORY);
      b.settled=today;
    }
    sum.message=messages.join(" ");
    return sum;
  }
  function offer(b){
    if(b.deal!=="offered")return null;
    return {title:"Письмо из редакции",body:"Редакция независимого каталога зовёт в подборку: больше посетителей, но 22% выручки уйдут площадке на 12 дней. Вместо этого можно написать в свой блог бесплатно.",deadline:b.deadline};
  }
  function actions(s,b){
    const today=day(s), items=[];
    function add(id,label,detail,disabled){items.push({id,label,detail,disabled:!!disabled});}
    for(const k of Object.keys(tariffs)){
      const cooldown=b.changedDay>0&&today<b.changedDay+3;
      let text={community:"Цена −28%. Быстрее набираешь аудиторию, меньше уходов.",standard:"Баланс цены и удержания.",pro:"Цена +42%. Дороже с каждого, но меньше покупок и больше уходов."}[k];
      if(cooldown&&k!==b.price)text+=" Доступно в день "+(b.changedDay+3)+".";
      add("price:"+k,tariffs[k].label,text,k===b.price||cooldown);
    }
    add("support","Разобрать обращения","1 энергия. Ответишь до 8 пользователям, вырастет доверие.",!b.tickets||s.energy<1||b.supportDay===today);
    add("interview","Поговорить с пользователем","1 энергия. Улучшает продукт и конверсию на три дня. Один разговор в 4 дня.",
      s.energy<1||(b.interviewDay>0&&today<b.interviewDay+4));
    add("campaign","Купить показ в сообществе","480 ₽ и 1 энергия. Три дня дополнительного трафика. Повтор раз в 6 дней.",
      s.money<480||s.energy<1||(b.campaignDay>0&&today<b.campaignDay+6));
    if(offer(b)){
      add("partner","Попасть в подборку","12 дней на витрине; площадка удержит 22% продаж.",false);
      add("independent","Написать в свой блог","Без комиссии. Небольшой всплеск интереса на 3 дня.",false);
    }
    return items;
  }
  function dashboard(s,i){
    if(!usable(s,i))return null;
    const r=s.releases[i],b=get(s,r),tomorrow=day(s)+1;
    const value=quote(r,b,tomorrow);
    return {name:r.name,users:b.users,visits:b.visits,joins:b.joins,churn:b.churn,tickets:b.tickets,
      rating:rating(b),trust:b.trust,price:b.price,priceLabel:tariffs[b.price].label,
      gross:value.gross,hosting:value.hosting,net:value.net,royalty:value.royalty,
      history:b.history.map(x=>({...x})),reviews:b.reviews.map(x=>({...x})),
      offer:offer(b),actions:actions(s,b),deal:b.deal,
      partnerDays:Math.max(0,b.partnerUntil-day(s)),campaignDays:Math.max(0,b.campaignUntil-day(s))};
  }
  function act(s,i,id){
    if(!usable(s,i))return {ok:false,message:"Продукт не найден."};
    const b=get(s,s.releases[i]), choice=actions(s,b).find(x=>x.id===id);
    if(!choice)return {ok:false,message:"Такого решения сейчас нет."};
    if(choice.disabled)return {ok:false,message:"Сейчас недоступно: "+choice.detail};
    const today=day(s);let message="";
    if(id.startsWith("price:")){
      const k=id.slice(6);b.price=k;b.changedDay=today;
      message="Тариф «"+tariffs[k].label+"»: новый расчёт со следующего дня. Менять снова можно в день "+(today+3)+".";
    }else if(id==="campaign"){
      s.money-=480;s.energy--;b.campaignDay=today;b.campaignUntil=today+3;
      message="Объявление вышло. Три ближайших дня смотри посещения и регистрации.";
    }else if(id==="support"){
      const closed=Math.min(8,b.tickets);b.tickets-=closed;s.energy--;b.supportDay=today;
      b.trust=clamp(b.trust+Math.min(5,2+Math.floor(closed/3)),15,96);
      message="Ответы в поддержке отправлены: закрыто "+closed+". Доверие выросло.";
    }else if(id==="interview"){
      s.energy--;b.interviewDay=today;b.insightUntil=today+3;b.quality=clamp(b.quality+2,0,96);
      b.trust=clamp(b.trust+2,15,96);
      message="Собрали интервью и упростили первый запуск. Следующие три дня посетители охотнее регистрируются.";
    }else if(id==="partner"){
      b.deal="accepted";b.partnerUntil=today+12;
      message="Договор с каталогом подписан. Ближайшие 12 дней получаешь больше показов и отдаёшь 22% продаж.";
    }else if(id==="independent"){
      b.deal="independent";b.organicUntil=today+3;b.trust=clamp(b.trust+2,15,96);
      message="Пост в блоге опубликован: три дня органического трафика. Вся выручка остаётся тебе.";
    }
    return {ok:true,message};
  }
  function onPatch(s,i){
    if(!usable(s,i))return;
    const r=s.releases[i],existing=!!(r.biz&&r.biz.version===1),b=get(s,r);
    if(b.patchApplied)return;
    if(existing)b.quality=clamp(b.quality+8,0,96);
    b.patchApplied=true;b.tickets=Math.max(0,b.tickets-4);b.trust=clamp(b.trust+2,15,96);
    newReview(b,day(s),5,"Заметил, что в версии 1.1 исправили мелочи из отзывов. Спасибо!");
  }
  function onBetaLaunch(s,i,bonus){
    if(!usable(s,i)||!bonus)return;
    const b=get(s,s.releases[i]);
    if(b.betaApplied)return;
    b.betaApplied=true;
    const pct=Number.isFinite(bonus.usersPct)?clamp(bonus.usersPct,0,.16):0;
    b.users=clamp(b.users+Math.min(25,Math.round(b.base*pct)),0,MAX_USERS);
    b.quality=clamp(b.quality+int(bonus.quality,0,0,4),0,96);
    b.trust=clamp(b.trust+int(bonus.trust,0,0,5),15,96);
  }
  return {init,forecast,next,dashboard,act,onPatch,onBetaLaunch};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=VibeBiz;
