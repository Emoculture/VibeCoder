/* Presentation only; game actions and storage live elsewhere. */
(() => {
 "use strict";
 const byId=id=>document.getElementById(id);
 const main=byId("gameRoot"),dock=byId("dock"),panel=byId("panel"),stats=byId("stats"),inspect=byId("sceneInspect"),objects=byId("sceneObjects");
 if(!main||!dock||!panel||!stats||!inspect||!objects)return;
 const reduce=matchMedia("(prefers-reduced-motion: reduce)");
 const title=byId("deckTitle"),number=byId("deckNumber"),caption=byId("catCaption");
 const names={work:"Рабочий стол",jobs:"Входящие и смены",ai:"Инструменты",profile:"Портфолио",studio:"Управление студией"};
 let lastTab="",lastView="",lastIndex=0,lastProduct="",previous=[],timer=0,petCount=0,tabTimer=0,focused=null,lastBars=new Map();
 const switchPositions=new Map();
 function setInspect(yes){main.classList.toggle("room-open",yes);inspect.setAttribute("aria-expanded",String(yes));objects.hidden=!yes;if(!yes){caption.hidden=true;clearTimeout(timer);}}
 inspect.addEventListener("click",()=>setInspect(objects.hidden));
 byId("petCat").addEventListener("click",()=>{
   const words=["Кот потянулся к ладони.","Моторчик завёлся.","Теперь он здесь главный."];
   caption.textContent=words[(petCount++)%words.length];caption.hidden=false;
   const until=performance.now()+2200;
   main.dataset.petUntil=String(Math.round(until));
   clearTimeout(timer);timer=setTimeout(()=>{caption.hidden=true;},2200);
 });
 const hotTabs=Array.from(dock.querySelectorAll("button[data-act^='tab:']"));
 hotTabs.forEach((b,i)=>b.setAttribute("aria-keyshortcuts","Alt+"+(i+1)));
 document.addEventListener("keydown",ev=>{
   if(ev.defaultPrevented||ev.isComposing)return;
   if(ev.key==="Escape"&&!objects.hidden){setInspect(false);inspect.focus();return;}
   if(ev.key==="Escape"&&panel.querySelector("#playerHandbook")){
     const help=panel.querySelector("[data-act='tip']");
     if(help){ev.preventDefault();help.click();panel.querySelector("[data-act='tip']")?.focus({preventScroll:true});}
     return;
   }
   if(!ev.altKey||ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.repeat)return;
   const focused=ev.target;
   if(focused?.isContentEditable||focused?.closest?.("input,textarea,select,[role='textbox']"))return;
   const key=/^Digit([1-5])$/.exec(ev.code||"");
   if(!key)return;
   const next=hotTabs[+key[1]-1];
   if(next){ev.preventDefault();next.click();next.focus({preventScroll:true});}
 });
 function create(tag,cls,text){
   const el=document.createElement(tag);el.className=cls;if(text)el.textContent=text;return el;
 }
 function icon(cls){
   const i=create("span",cls);i.setAttribute("aria-hidden","true");return i;
 }
 function empty(parent,kind,text){
   if(parent.querySelector(".empty-state"))return;
   const note=create("p","empty-state",text);note.dataset.emptyIcon=kind;parent.append(note);
 }
 function decoratePhone(){
   const home=panel.querySelector(".home-story");
   if(home&&!home.classList.contains("phone-ready")){
     home.classList.add("phone-ready");
     const body=home.querySelector(".row + p"), sender=body?.querySelector("strong");
     const choices=Array.from(home.querySelectorAll(".decision"));
     if(sender){
       body.classList.add("phone-message");
       const person=sender.textContent.trim();
       const avatar=icon("phone-avatar");avatar.textContent=Array.from(person)[0]?.toUpperCase()||"•";
       body.prepend(avatar);
     }else if(body){
       body.classList.add("empty-state");body.dataset.emptyIcon="inbox";
     }
     if(choices.length){
       const replies=create("div","phone-replies");
       replies.append(create("span","reply-caption","БЫСТРЫЙ ОТВЕТ"));
       choices[0].before(replies);replies.append(...choices);
     }
     const diary=home.querySelector(".ledger");
     if(diary)diary.prepend(create("strong","phone-history-title","История переписки"));
   }
   for(const chat of panel.querySelectorAll(".card:has(.chat-log)")){
     chat.classList.add("client-phone");
     if(!chat.querySelector(".bubble"))empty(chat.querySelector(".chat-log"),"inbox","Напиши клиенту первым. Уточни задачу и сроки.");
   }
 }
 function decorateDesk(tab){
   for(const sw of panel.querySelectorAll(".work-switch,.dayboard > .buttons:has([data-act^='journal:']),.week-card > .buttons:has([data-act^='journal:'])")){
     sw.classList.add("desk-switch");
     const switches=Array.from(sw.querySelectorAll("button:not(.help-button)"));
     for(const b of switches)b.setAttribute("aria-pressed",String(b.classList.contains("primary")));
     sw.style.setProperty("--switch-count",String(switches.length));
     const selected=Math.max(0,switches.findIndex(b=>b.classList.contains("primary")));
     const family=switches[0]?.dataset.act?.split(":")[0]||"";
     const last=switchPositions.get(family);
     sw.style.setProperty("--switch-index",String(selected));
     if(!reduce.matches&&last!=null&&last!==selected){
       sw.style.setProperty("--switch-from",String(last));
       sw.classList.add("segment-moving");
     }
     switchPositions.set(family,selected);
     const help=sw.querySelector(".help-button");
     if(help){help.setAttribute("aria-label",help.textContent.trim()==="?"?"Открыть подсказку":"Закрыть подсказку");sw.classList.add("has-help");}
   }
   const heroes=panel.querySelectorAll(".hero-card");
   for(const hero of heroes)if(!hero.querySelector(".project-blueprint"))hero.prepend(icon("project-blueprint"));
   if(tab==="jobs"){
     const summary=panel.querySelector(".card:has([data-act='feed:code'])");
     if(summary)summary.classList.add("listing-switch");
     const listings=Array.from(panel.querySelectorAll(".card:has(button[data-act^='chat:']):not(.client-phone),.card:has([data-act^='shift:'])"));
     for(const entry of listings)entry.classList.add("classified");
     if(!listings.length&&!panel.querySelector(".client-phone")){
       const inbox=Array.from(panel.querySelectorAll(".card:has(button[data-act='next'])")).find(e=>e.querySelector(".row .gold")?.textContent.trim()==="0 / 3");
       if(inbox){inbox.classList.add("inbox-empty");empty(inbox,"inbox","Новых откликов пока нет.");}
     }
   }
   if(tab==="profile"&&!panel.querySelector(".rank-card")&&!panel.querySelector("[data-act^='post:'],[data-act^='devlog:']")){
     const overview=panel.querySelector(".card:has([data-act='next'])");
     if(overview)empty(overview,"repo","Твоё портфолио пока пустое. Выбери демо ниже, чтобы начать.");
   }
   if(tab==="studio"){
     const overview=panel.querySelector(".products-overview")||Array.from(panel.querySelectorAll(".card")).find(e=>e.querySelector("[data-act^='product:']")||e.querySelector(".row .gold")?.textContent.endsWith("/день"));
     if(overview){
       overview.classList.add("products-overview");
       if(!overview.querySelector("[data-act^='product:']"))empty(overview,"product","Пока нет приложений. Первый собственный релиз откроет график и отзывы.");
     }
     const journal=Array.from(panel.querySelectorAll(".ledger")).find(e=>e.children.length===1&&e.firstElementChild?.matches("p:not(:has(span,strong))"));
     if(journal){journal.firstElementChild.classList.add("empty-state");journal.firstElementChild.dataset.emptyIcon="journal";}
   }
 }
 function svgEl(tag,attrs){
   const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
   for(const [name,value] of Object.entries(attrs))el.setAttribute(name,value);
   return el;
 }
 function decorateAnalytics(motion){
   for(const card of panel.querySelectorAll(".product-card")){
     if(card.classList.contains("analytics-ready"))continue;
     card.classList.add("analytics-ready");
     const name=card.querySelector("h2")?.textContent||"";
     const newProduct=Boolean(name&&name!==lastProduct);
     if(motion&&newProduct&&typeof card.animate==="function"){
       card.animate([{opacity:.84,boxShadow:"inset 0 0 0 1px #98bdb299"},{opacity:1,boxShadow:"inset 0 1px #97c2b93a,0 2px 0 #102121"}],{duration:380,easing:"ease-out"});
     }
     lastProduct=name;
     const operations=Array.from(card.querySelectorAll(":scope > .decision"));
     const tariffs=operations.filter(e=>e.querySelector("button[data-act*=':price:']"));
     const work=operations.filter(e=>!tariffs.includes(e));
     if(tariffs.length){
       const group=create("div","product-tariffs");
       group.append(create("h3","product-action-heading","Тариф"));
       tariffs[0].before(group);group.append(...tariffs);
     }
     if(work.length){
       const group=create("div","product-operations");
       group.append(create("h3","product-action-heading","Работа с продуктом"));
       work[0].before(group);group.append(...work);
     }
     const graph=card.querySelector(".product-chart"),metrics=card.querySelector(".product-metrics");
     if(!graph&&metrics&&!card.querySelector(".empty-state")){
       const note=create("p","empty-state","График появится, когда накопятся данные за несколько дней.");
       note.dataset.emptyIcon="product";metrics.after(note);
     }
     const points=graph?.querySelector("polyline")?.getAttribute("points")?.trim().split(/\s+/).map(p=>p.split(",").map(Number));
     if(!points||points.length<2||points.some(p=>p.length!==2||!p.every(Number.isFinite)))continue;
     const existing=graph.querySelector("polyline");
     if(motion&&newProduct){
       graph.classList.add("chart-reading");
       existing.setAttribute("pathLength","1");
     }
     const [fx]=points[0],end=points[points.length-1],raw=graph.getAttribute("viewBox")?.trim().split(/\s+/).map(Number);
     const floor=raw&&Number.isFinite(raw[3])?raw[1]+raw[3]-3:61;
     const area=svgEl("polygon",{"class":"chart-fill","points":fx+","+floor+" "+existing.getAttribute("points")+" "+end[0]+","+floor,"aria-hidden":"true"});
     const line=svgEl("line",{"class":"chart-guide","x1":end[0],"y1":end[1],"x2":end[0],"y2":floor,"aria-hidden":"true"});
     const marker=svgEl("circle",{"class":"chart-end","cx":end[0],"cy":end[1],"r":3.35,"aria-hidden":"true"});
     const band=create("div","product-scope");band.append(create("span","","Активные пользователи"),create("span","scope-window","До 7 дней"));
     graph.before(band);existing.before(area,line);existing.after(marker);
   }
   if(!panel.querySelector(".product-card"))lastProduct="";
 }
 function decorateRank(){
   const table=panel.querySelector(".rank-table");if(!table||table.classList.contains("rank-ready"))return;
   table.classList.add("rank-ready");
   const head=create("div","rank-columns");head.setAttribute("aria-hidden","true");
   head.append(create("span","","№"),create("span","","РЕПОЗИТОРИЙ"),create("span","","ЗВЁЗДЫ"));table.prepend(head);
   const rows=table.querySelectorAll(".rank-row");
   rows.forEach((row,i)=>{
     row.style.setProperty("--rank-delay",String(Math.min(i,5)*24)+"ms");
     const details=row.children[1],name=details?.querySelector("strong");
     if(!name)return;
     const badge=icon("repo-emblem");badge.textContent=row.classList.contains("rank-monolith")?"M":row.classList.contains("rank-player")?"Я":Array.from(name.textContent.trim())[0]?.toUpperCase()||"•";
     details.classList.add("repo-details");details.prepend(badge);
     if(row.classList.contains("rank-player"))name.append(create("span","my-repo","Твой"));
   });
 }
 function paintProgress(motion,stableView){
   const next=new Map();
   panel.querySelectorAll(".bar[role='progressbar']").forEach((el,i)=>{
     const fill=el.firstElementChild;
     if(!fill)return;
     const key=(el.parentElement.querySelector("h2")?.textContent||"")+" "+i,val=fill.style.width,old=lastBars.get(key);
     if(motion&&stableView&&old&&val!==old&&typeof fill.animate==="function"){
       fill.animate([{width:old},{width:val}],{duration:280,easing:"cubic-bezier(.15,.72,.24,1)"});
     }
     next.set(key,val);
   });lastBars=next;
 }
 function animatePanel(){
   if(reduce.matches)return;
   panel.classList.remove("arrived");void panel.offsetWidth;panel.classList.add("arrived");
   clearTimeout(tabTimer);tabTimer=setTimeout(()=>panel.classList.remove("arrived"),425);
 }
 function refresh(){
   const buttons=Array.from(dock.querySelectorAll("button"));
   const idx=buttons.findIndex(b=>b.classList.contains("active"));
   if(idx<0)return;
   const tab=buttons[idx].dataset.act.split(":")[1];
   const mode=panel.querySelector("[data-act^='workmode:'].primary,[data-act^='profilemode:'].primary,[data-act^='feed:'].primary")?.dataset.act||"";
   const journal=panel.querySelector("[data-act^='journal:'].primary")?.dataset.act||"";
   const route=[tab,mode,journal,panel.querySelector(".client-phone,.chat-log")?"chat":""].join("|");
   if(tab!==lastTab){
     setInspect(false);main.dataset.tab=tab;dock.style.setProperty("--tab-index",idx);
     title.textContent=names[tab]||"Студия";number.textContent="ЛИСТ / 0"+(idx+1);
   }
   main.dataset.view=tab==="work"&&mode==="workmode:home"?"home":tab;
   panel.style.setProperty("--arrival-x",tab===lastTab?"0px":idx<lastIndex?"-6px":"6px");
   decoratePhone();decorateDesk(tab);decorateAnalytics(!reduce.matches);decorateRank();
   const changed=Boolean(lastView&&route!==lastView);
   if(changed)animatePanel();
   paintProgress(!reduce.matches,!changed);
   if(focused&&document.activeElement===document.body){
     const replacement=Array.from(panel.querySelectorAll("button[data-act]:not(:disabled)")).find(e=>e.dataset.act===focused);
     if(replacement)replacement.focus({preventScroll:true});
   }
   focused=null;lastView=route;lastTab=tab;lastIndex=idx;
   const next=Array.from(stats.querySelectorAll("strong")).map(el=>el.textContent);
   if(previous.length&&!reduce.matches){
     stats.querySelectorAll("strong").forEach((el,i)=>{if(next[i]!==previous[i])el.parentElement.classList.add("stat-changed");});
   }
   previous=next;
 }
 panel.addEventListener("click",ev=>{
   const button=ev.target.closest("button[data-act]");
   if(button&&ev.detail===0&&document.activeElement===button){focused=button.dataset.act;setTimeout(()=>{if(button.isConnected&&focused===button.dataset.act)focused=null;},0);}
 },true);
 new MutationObserver(refresh).observe(panel,{childList:true});
 refresh();
})();
