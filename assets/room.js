/* Original cutaway illustration, rendered procedurally. No downloaded sprites. */
(() => {
 "use strict";
 const W=520,H=340;
 function start(canvas,getState){
   if(!canvas||!canvas.getContext)return;
   const target=canvas.getContext("2d");if(!target)return;
   let g=target;
   const mq=typeof matchMedia==="function"?matchMedia("(prefers-reduced-motion: reduce)"):null;
   let reduce=!!(mq&&mq.matches);
   const get=id=>document.getElementById(id);
   const clock=get("sceneClock"),phaseLabel=get("sceneAtmosphere"),weatherIcon=get("sceneWeatherIcon"),main=get("gameRoot"),catHit=get("petCat");
   const phases={
     morning:{bg:["#486355","#74867a","#b2b18b"],left:"#b8a78c",right:"#91aaa1",sky:"#bce0d4",far:"#8bbaa8",near:"#6b958d",light:"#ffe5a827",name:"Утро"},
     day:{bg:["#3d6261","#68958a","#99aca0"],left:"#b5a68d",right:"#95aab3",sky:"#b4e1e3",far:"#8dbcbc",near:"#719b9c",light:"#fff0b83b",name:"День"},
     evening:{bg:["#49384d","#8c6866","#ca927b"],left:"#ba918c",right:"#9690a5",sky:"#f3ab8b",far:"#ca9896",near:"#987c90",light:"#ffb8664e",name:"Вечер"},
     night:{bg:["#152638","#304151","#404858"],left:"#817c90",right:"#6c7792",sky:"#7188b0",far:"#566d94",near:"#465a7e",light:"#a2cde012",name:"Ночь"}
   };
   const weatherNames={clear:"ясно",cloud:"облачно",rain:"дождь",snow:"снег",storm:"гроза"};
   let lighting=phases.morning, phase="morning",weather="clear",hour=8,gear={},location="desk";
   function normalizeWeather(raw){const v=String(raw||"clear").toLowerCase();return /snow|снег/.test(v)?"snow":/storm|гроз/.test(v)?"storm":/rain|дожд/.test(v)?"rain":/cloud|overcast|облач|пасмур/.test(v)?"cloud":"clear";}
   const normalizeHour=h=>((Number.isFinite(h)?h:8)%24+24)%24;
   const phaseFor=h=>h>=6&&h<11?"morning":h>=11&&h<17?"day":h>=17&&h<22?"evening":"night";
   const locFor=(activity,active)=>active?"desk":/shift|смена|курьер|walk|прогулка/i.test(activity)?"away":/rest|sleep|перерыв|отдых|сон|отбой/i.test(activity)?"sofa":/meal|еда|обед/i.test(activity)?"meal":"desk";
   const weatherSky=()=>weather==="rain"||weather==="storm"?"#8b9baf":weather==="snow"?"#c6d6d9":weather==="cloud"?(phase==="night"?"#77829a":"#b3c5bf"):lighting.sky;
   const dpr=Math.min(2,Math.max(1,window.devicePixelRatio||1));
   canvas.width=W*dpr;canvas.height=H*dpr;
   g.scale(dpr,dpr);
   const p=(x,y,z=0)=>[255+(x-y)*20,114+(x+y)*10-z*23];
   const draw=(pts,color)=>{g.beginPath();for(let i=0;i<pts.length;i++)(i?g.lineTo(...pts[i]):g.moveTo(...pts[i]));g.closePath();g.fillStyle=color;g.fill();};
   const poly=(q,c)=>draw(q.map(v=>p(...v)),c);
   const plane=(x,y,w,d,z,c)=>poly([[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],c);
   const xwall=(x,y,z,w,h,c)=>poly([[x,y,z],[x+w,y,z],[x+w,y,z+h],[x,y,z+h]],c);
   const ywall=(x,y,z,d,h,c)=>poly([[x,y,z],[x,y+d,z],[x,y+d,z+h],[x,y,z+h]],c);
   const box=(x,y,z,w,d,h,c)=>{
      const xx=x+w,yy=y+d,zz=z+h;
      ywall(xx,y,z,d,h,c[2]);xwall(x,yy,z,w,h,c[1]);plane(x,y,w,d,zz,c[0]);
   };
   const end=(x,y,z,X,Y,Z,c,width=1)=>{g.beginPath();g.moveTo(...p(x,y,z));g.lineTo(...p(X,Y,Z));g.lineWidth=width;g.strokeStyle=c;g.stroke();};
   const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
   const halo=(x,y,r,inward,outward)=>{const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,inward);a.addColorStop(1,outward);g.fillStyle=a;g.fillRect(x-r,y-r,r*2,r*2);};
   const colors=(a,b,c)=>[a,b,c];
   const wood=colors("#e0a372","#a7644c","#774557"),metal=colors("#67718b","#444f75","#303954");
   const ochre=colors("#f8ce81","#bc7952","#8e5361"),paper=colors("#f8dfae","#ccb19d","#a2858d");
   const wallL=colors("#987ba2","#80698e","#685c89"),wallR=colors("#7b80ad","#575f8d","#43537d");
   const pine=colors("#a0cc9e","#589b84","#467382"),pine2=colors("#84b0a1","#477c72","#3c586f");
   const base=document.createElement("canvas");base.width=W*dpr;base.height=H*dpr;
   const layer=base.getContext("2d");if(layer)layer.scale(dpr,dpr);
   // One snapshot per light/season/tier change; not a new buffer on each frame.
   let priorScene=null,priorContext=null,fadeStarted=-Infinity;
   const FADE_MS=680;
   function rememberScene(t){
     if(!priorScene){
       priorScene=document.createElement("canvas");
       priorScene.width=W*dpr;priorScene.height=H*dpr;
       priorContext=priorScene.getContext("2d");
     }
     if(!priorContext)return;
     priorContext.clearRect(0,0,priorScene.width,priorScene.height);
     priorContext.drawImage(canvas,0,0);
     fadeStarted=t;
   }
   function fadeScene(t){
     const u=Math.min(1,(t-fadeStarted)/FADE_MS);
     if(reduce||!priorScene||u>=1){delete canvas.dataset.fading;return;}
     if(canvas.dataset.fading!=="true")canvas.dataset.fading="true";
     g.save();g.globalAlpha=(1-u)*(1-u)*(1+2*u);
     g.drawImage(priorScene,0,0,W,H);g.restore();
   }
   function plant(x,y,size){
     box(x,y,0,.68*size,.68*size,.54*size,colors("#e7a285","#b36b62","#824e64"));
     plane(x+.07*size,y+.07*size,.54*size,.54*size,.55*size,"#554261");
     box(x+.25*size,y+.25*size,.55*size,.15*size,.14*size,.57*size,pine2);
     box(x+.11*size,y+.05*size,.82*size,.48*size,.37*size,.35*size,pine2);
     box(x-.02*size,y+.27*size,1.10*size,.46*size,.5*size,.32*size,pine);
     box(x+.31*size,y+.05*size,.97*size,.53*size,.35*size,.37*size,pine2);
     box(x+.19*size,y+.20*size,1.38*size,.37*size,.30*size,.23*size,pine);
   }
   function windowPane(){
     xwall(6.38,.22,1.30,3.98,2.50,"#494663");
     xwall(6.56,.23,1.49,3.62,2.10,"#687785");
     xwall(6.60,.24,1.53,3.54,2.02,weatherSky());
     if(housing==="yard"){
       const dim=phase==="night"||phase==="evening",brick=dim?"#5c5264":"#927e85",glass=dim?"#f5cb92":"#b3c9c4";
       for(let j=0;j<4;j++){
         const x=6.67+j*.88,h=.76+(j%3)*.17;
         xwall(x,.26,1.77,.68,h,brick);
         xwall(x-.02,.27,1.77+h,.71,.075,lighting.far);
         for(let k=0;k<2;k++)for(let v=0;v<2;v++)xwall(x+.10+k*.28,.28,1.94+v*.31,.11,.14,glass);
       }
       xwall(6.63,.285,1.56,3.48,.21,dim?"#454a59":"#778d8d");
       for(let j=0;j<6;j++)xwall(6.74+j*.57,.29,1.63,.23,.023,"#d4c194");
     }else if(housing==="quiet"){
       const shadow=phase==="night"?"#4a6672":"#608c79",leaf=phase==="night"?"#62797c":"#85a984",meadow=phase==="night"?"#455d63":"#779780";
       xwall(6.64,.264,1.56,3.46,.36,meadow);
       xwall(7.31,.27,1.61,1.27,.13,phase==="night"?"#73706c":"#bbad8a");
       const tint=weather==="snow"?"#dae5d3":leaf;
       for(const [x,h] of [[6.92,.94],[7.54,.74],[8.93,1.20],[9.67,.88]]){
         const [cx,cy]=p(x,.279,1.83+h*.43);
         xwall(x-.04,.278,1.63,.075,h*.55,"#8d8470");
         dot(cx,cy,h*10.2,shadow);dot(cx-2,cy-3,h*7.3,tint);dot(cx+3,cy+1,h*5.2,leaf);
       }
       xwall(8.31,.285,1.79,.45,.055,"#a18c73");xwall(8.34,.286,1.65,.04,.16,"#77766d");xwall(8.68,.286,1.65,.04,.16,"#77766d");
     }else{
       xwall(6.65,.264,1.56,3.44,1.12,lighting.far);
       xwall(6.65,.27,1.57,3.44,.45,lighting.near);
       for(let i=0;i<10;i++){
         const x=6.67+i*.339,h=.20+((i*57+7)%7)*.10;
         xwall(x,.28,1.57,.28,h,i%2?lighting.near:lighting.far);
         if(i%3&&phase!=="day")xwall(x+.07,.29,1.70,.07,.07,"#fbd99d");
         if(i%3===0)xwall(x+.15,.29,1.85,.06,.07,"#c0d0e7");
       }
     }
     xwall(8.38,.30,1.49,.12,2.10,"#524c72");xwall(6.56,.3,2.53,3.63,.085,"#55547c");
     if(weather==="clear"){
       const orb=p(phase==="morning"?7.26:9.46,.30,phase==="evening"?2.82:3.17);
       dot(orb[0],orb[1],phase==="night"?5:5.8,phase==="evening"?"#ffdb98":"#fff0bd");
       if(phase==="night")dot(orb[0]+2.5,orb[1]-1.6,4.2,weatherSky());
     }
     box(6.27,0.19,1.27,4.19,.47,.12,wood);
     for(const a of [6.24,10.36])for(let i=0;i<3;i++)box(a+i*.17,.09,1.37,.19,.25,2.47,i%2?wallR:wallL);
     box(5.96,.14,3.89,5.18,.16,.12,ochre);
   }
   function background(){
     const fill=g.createLinearGradient(0,0,0,H);
     fill.addColorStop(0,lighting.bg[0]);fill.addColorStop(.58,lighting.bg[1]);fill.addColorStop(1,lighting.bg[2]);
     g.fillStyle=fill;g.fillRect(0,0,W,H);
     halo(252,125,236,"#a088ca52","#a088ca00");
     halo(395,136,157,"#ef92704a","#ab577400");
     for(let i=0;i<(phase==="night"?43:17);i++){
       const x=(i*119+27)%W,y=(i*41+8)%252;
       g.fillStyle=i%8?"#8b85ac67":"#d7cbae9c";g.fillRect(x,y,i%8?1:2,i%8?1:2);
     }
     for(const [x,y,r] of [[85,68,4],[452,62,3],[63,151,3],[463,174,3],[473,118,2],[36,109,2]]){
       g.fillStyle="#aaa1c1a8";g.fillRect(x-r,y,2*r+1,1);g.fillRect(x,y-r,1,2*r+1);
     }
     for(let i=-21;i<22;i++){
       end(-12+i,-4,0,5+i,13,0,"#a49cba16");
       end(-12,-4+i,0,5,13+i,0,"#a49cba16");
     }
   }
   function architecture(tier){
     for(const [a,alpha] of [[.85,"#15183138"],[.56,"#1518313d"],[.27,"#1518315e"]])
       poly([[-a,0,-.8],[11.3+a,0,-.8],[11.3+a,10.0+a,-.8],[0,10.0+a,-.8]],alpha);
     box(0,0,-.70,11.3,10.0,.70,colors("#d19d92","#52465e","#403851"));
     end(.05,10,-.18,11.25,10,-.18,"#967278",2);end(11.25,.04,-.18,11.25,9.98,-.18,"#765f75",2);
     for(let y=0;y<10;y++){
       const plank=["#d69d7f","#daa180","#e0a982","#d89d83","#d19a80"][y%5];
       plane(.15,y,11.14,.99,0,plank);
       for(let x=0;x<5;x++){
         const xx=.35+(x*2.7+y*.69)%10.68;
         end(xx,y+.04,0,xx,y+.92,0,"#945d654c");
         if(x%2===0)end(xx+.07,y+.80,0,Math.min(11.29,xx+.76),y+.80,0,"#f4bf991d");
       }
       end(.19,y,0,11.29,y,0,"#965f685e");
     }
     const left=lighting.left,right=lighting.right;
     box(-.08,0,0,.23,10,4.05,[wallL[0],wallL[1],left]);
     box(.15,0,0,11.14,.22,4.05,[wallR[0],right,wallR[2]]);
     ywall(.16,.27,.11,9.71,.19,"#716082");
     xwall(.16,.23,.11,11.10,.19,"#5e688b");
     for(let i=1;i<10;i++)ywall(.165,i,.41,.018,3.49,"#a58ba62c");
     for(let i=1;i<12;i++)xwall(i,.225,.41,.018,3.49,"#a2adcf2b");
     end(.16,0,4,.16,9.95,4,"#caa7b0",1.3);
     end(.18,.22,4,11.28,.22,4,"#b7b2c8",1.3);
     windowPane();
     poly([[7.03,.22,1.27],[10.23,.22,1.27],[9.88,5.6,.01],[5.53,5.6,.01]],weather==="clear"?lighting.light:"#cadbe417");
   }
   function posters(){
     ywall(.166,1.12,2.10,1.07,1.35,"#715c80");
     ywall(.171,1.19,2.17,.92,1.20,"#ead1a2");
     ywall(.174,1.37,2.40,.56,.67,"#665587");
     ywall(.178,1.46,2.51,.35,.42,"#db8d8a");
     ywall(.173,2.55,2.56,.66,.72,"#c0b9da");
     ywall(.178,2.65,2.76,.46,.32,"#7462a1");
     xwall(.81,.228,2.63,2.25,.88,"#5c526f");xwall(.89,.232,2.70,2.10,.74,"#6b607f");
     for(const [i,l] of [[0,1.38],[1,1.05],[2,.75]])xwall(1.02+i*.18,.24,3.20-i*.16,l,.06,i===1?"#c4b8af":"#f5c381");
     // Pinned tram ticket and the scratched timetable: keepsakes of the early shifts.
     ywall(.181,7.40,2.02,.92,1.12,"#8f694e");ywall(.184,7.46,2.1,.79,.96,"#e8c68a");
     ywall(.187,7.53,2.5,.57,.45,"#e9dfbc");ywall(.190,7.62,2.66,.35,.08,"#8d9d90");
     ywall(.190,7.62,2.51,.35,.055,"#ad8565");ywall(.192,7.70,2.90,.10,.10,"#aa5f42");
     // Small fern and colourful disks on the shelf.
     box(.55,3.31,2,1.08,1.50,.12,wood);
     for(let i=0;i<5;i++)box(.68,3.48+i*.22,2.12,.64,.13,.69-(i%3)*.10,[paper,wallR,pine,wood,ochre][i]);
   }
   function sideRoom(tier){
     // Back bookcase, rose sofa, low notebook table and a woven rug.
     box(.28,.65,0,1.08,2.33,1.93,wood);
     for(let i=0;i<3;i++){
       const z=.24+i*.52;
       ywall(1.366,.78,z,2.09,.38,"#674763");
       for(let j=0;j<7;j++){
         if((i+j)%5===0)continue;
         const c=[paper,wallR,pine,ochre,wallL][(i+j)%5],yy=.84+j*.266;
         box(1.22,yy,z,.18,.17,.23+(j%3)*.04,c);
       }
       box(.27,.65,z+.365,1.1,2.33,.08,wood);
     }
     box(.52,1.89,1.94,.37,.45,.37,ochre);
     box(.55,1.96,2.28,.29,.26,.33,pine2);
     if(!tier){
       box(.36,5.00,.04,1.63,3.16,.27,colors("#e89d9f","#ab6e8d","#875375"));
       box(.34,5.00,.30,1.63,3.16,.43,colors("#dda2a3","#a56a86","#885978"));
       box(.22,5.00,.43,.39,3.16,.71,colors("#f0afab","#bd7391","#8d5b79"));
       for(const y of [5,7.88])box(.52,y,.58,1.45,.29,.45,colors("#e8a7a5","#b77290","#8a5477"));
       for(const y of [5.4,6.65])box(.64,y,.70,1.10,1.17,.14,colors("#edafaf","#c4849b","#a46a8a"));
       box(.65,5.44,.82,.59,.66,.20,ochre);
       box(.72,7.03,.82,.55,.57,.17,wallR);
     }else{
       box(.29,4.83,0,1.51,3.31,1.03,wood);
       box(.25,4.75,.99,1.68,3.45,.18,ochre);
       box(.47,5.01,1.17,.87,1.10,.16,metal);
       box(.55,4.92,1.33,.76,.19,1.00,wallR);
       box(.68,7.18,1.17,.74,.57,.76,metal);
     }
     for(const y of [5.15,7.95])box(.16,y,0,.23,.26,.22,wood);
     plane(4.0,5.17,4.5,3.76,.014,"#695880");
     plane(4.11,5.27,4.28,3.56,.018,"#a185aa");
     plane(4.25,5.42,4,3.26,.022,"#8b719a");
     for(let i=0;i<14;i++){
       const xx=4.18+i*.314;
       end(xx,5.11,.02,xx,5.26,.02,"#a790ad");
       end(xx,8.80,.02,xx,8.99,.02,"#a790ad");
     }
     for(let i=0;i<5;i++){
       const a=.43+i*.71;
       poly([[4.31+a,7.16,.025],[4.54+a,7.39,.025],[4.31+a,7.62,.025],[4.08+a,7.39,.025]],"#b592b0");
     }
     for(const [xx,yy] of [[2.88,6.3],[3.56,6.3],[2.88,7.45],[3.56,7.45]])box(xx,yy,0,.13,.13,.54,wood);
     box(2.81,6.22,.55,1,1.48,.13,ochre);
     box(2.91,6.42,.68,.53,.62,.060,wallR);
     box(3.21,7.30,.68,.32,.28,.21,wallL);
     plant(.52,8.88,.8);
   }
   function monitor(x,y,z,wide,color,active){
     box(x+.32,y+.36,z,wide-.64,.28,.08,metal);
     box(x+wide*.48,y+.44,z+.07,.14,.12,.34,metal);
     box(x,y,z+.25,wide,.24,1.05,colors("#7f829d","#41475f","#323754"));
     const screen=y+.246;
     xwall(x+.08,screen,z+.34,wide-.16,.86,color);
     xwall(x+.10,screen+.005,z+1.12,wide-.19,.06,"#2727478f");
     for(let i=0;i<4;i++){
       const len=(active?(i%2?.61:.79):[.73,.42,.66,.30][i])*(wide-.28);
       xwall(x+.22+(i%2)*.10,screen+.01,z+1.00-i*.135,len,.055,i%3?"#473f731a":"#f7e9bcba");
     }
     xwall(x+.13,screen+.011,z+.29,.08,.04,"#b3edbb");
   }
   function office(tier,plan,active,project,t){
     // Task light, warm desk, a second monitor after a studio upgrade.
     const lampX=10.03,lampY=2.06;
     box(lampX-.20,lampY-.16,0,.44,.44,.11,metal);
     box(lampX,lampY,.11,.08,.11,2.66,ochre);
     box(lampX-.20,lampY-.29,2.73,.51,.51,.36,ochre);
     plane(lampX-.12,lampY-.22,.34,.34,2.73,"#ffdd9b");
     const light=p(lampX+.02,lampY-.04,2.72);
     if(phase==="night"||phase==="evening"||weather==="rain")halo(light[0],light[1],55,"#ffd4929e","#ffae7700");
     plant(9.95,3.10,1.20);
     const x=4.16,y=1.86;
     plane(x+.16,y+.23,4.83,2.28,.015,"#693b6028");
     for(const xx of [x+.12,x+4.43])for(const yy of [y+.12,y+1.85])box(xx,yy,0,.22,.21,1.49,wood);
     box(x,y,1.49,4.70,2.11,.23,ochre);
     box(x+.1,y+.08,1.725,4.50,1.93,.035,wood);
     plane(x+1.12,y+1.23,2.43,.57,1.764,"#635b7b");
     box(x+1.27,y+1.31,1.765,1.37,.36,.065,metal);
     for(let j=0;j<3;j++)for(let i=0;i<9;i++)plane(x+1.33+i*.14,y+1.38+j*.079,.091,.042,1.834,"#e3cfccd0");
     box(x+3.01,y+1.34,1.765,.27,.33,.09,paper);
     const screenColor=active?"#f8cb7c":gear.tools?"#a4d8ec":location==="away"?"#637689":plan?"#a1dec1":"#a8b8ec";
     monitor(x+.94,y+.25,1.75,2.22,screenColor,active);
     // A live caret and a little moving render line, not particles floating through walls.
     const flash=reduce?true:Math.floor(t/(active?125:720))%2===0;
     if(location==="desk"&&flash)xwall(x+1.30,y+.506,2.31,.10,.08,"#fdf2d5");
     if(gear.tools)box(x+.19,y+.73,1.77,.37,.31,.16,colors("#a0daee","#5982ba","#395570"));
     if(tier||plan||gear.monitor)monitor(x+3.28,y+.29,1.75,1.17,"#aa99d8",active);
     else{
       box(x+3.81,y+.69,1.76,.41,.36,.29,ochre);
       plane(x+3.87,y+.75,.26,.23,2.054,"#916264");
     }
     if(project){
       box(x+.37,y+1.45,1.755,.63,.39,.042,paper);
       end(x+.44,y+1.53,1.80,x+.89,y+1.53,1.80,"#ad847e",1);
     }
     if(tier>=2){
       box(8.96,4.62,0,1.25,1.01,1.72,metal);
       xwall(9.06,5.65,1.09,.86,.43,"#85c5b7");
       for(let i=0;i<3;i++)xwall(9.06+i*.27,5.67,1.22,.12,.07,"#e3e1a3");
     }
     const bounce=reduce?0:active?Math.sin(t/90)*.038:Math.sin(t/1450)*.014,dx=6.31,dy=4.63;
     if(!reduce&&location!=="away"&&(t%4600)<3150){
       const steam=p(x+4.0,y+.87,2.1);
       g.save();g.strokeStyle="#fff6d477";g.lineWidth=1.15;
       for(let i=0;i<2;i++){const f=((t/1900+i*.52)%1);g.globalAlpha=(1-f)*.8;g.beginPath();g.moveTo(steam[0]+i*2,steam[1]-f*9);g.quadraticCurveTo(steam[0]-3+Math.sin(f*7)*2,steam[1]-3-f*9,steam[0]+i*2,steam[1]-6-f*9);g.stroke();}g.restore();
     }
     plane(dx-.53,dy-.22,1.64,1.65,.01,"#503f6036");
     box(dx+.18,dy+.33,0,.23,.23,.58,metal);
     box(dx-.09,dy+.09,.56,.91,.85,.23,metal);
     box(dx-.14,dy+.68,.72,.95,.16,gear.chair?1.26:.99,gear.chair?pine2:wallR);
     if(gear.chair){box(dx-.21,dy+.18,1.02,.15,.57,.14,metal);box(dx+.72,dy+.18,1.02,.15,.57,.14,metal);}
     if(location!=="desk"){
       if(location==="sofa"&&!tier){
         box(.60,5.63,.88,.57,.56,.45,pine);box(.73,5.38,1.23,.46,.43,.42,colors("#eab698","#cf9784","#9d6f70"));
         box(.68,5.34,1.56,.52,.45,.12,colors("#624653","#4c384a","#3b3544"));
       } else if(location==="meal"){
         box(2.69,6.52,.71,.40,.42,.12,paper);box(2.82,6.57,.82,.16,.14,.08,ochre);
       }
       return;
     }
     box(dx+.04,dy+.04,.78,.62,.49,.63,pine2);
     const skin=colors("#f1c29b","#d1978e","#ae777f"),hair=colors("#4f3d54","#382943","#34263b");
     box(dx+.03,dy+.015,1.40+bounce,.64,.60,.59,skin);
     box(dx-.005,dy+.005,1.85+bounce,.72,.64,.20,hair);
     xwall(dx+.07,dy+.615,1.64+bounce,.50,.23,"#553b57");
     box(dx-.12,dy+.08,1.02,.16,.55,.20,pine2);
     box(dx+.65,dy-.05,1.15,.16,.57,.17,skin);
     if(!reduce&&active){
       const [u,v]=p(dx+.51,dy-.42,1.61);
       dot(u+7,v-4+(t%140)/40,2,"#fff2b3");
     }
   }
   const catPositions={rug:[7.60,7.86,.02],bed:[.88,7.13,.91],desk:[7.94,3.41,1.79],shelf:[3.04,6.85,.72],workbench:[.94,7.00,1.19]};
   let catFrom=null,catTo=null,catSince=0,catCurrent=null,catPosKey="",lastAtmosphere="";
   function cat(t,tier){
     const key=phase==="night"?(tier?"workbench":"bed"):phase==="evening"?"desk":location==="away"?"shelf":phase==="day"?"desk":"rug";
     if(catPosKey!==key){catFrom=catCurrent||catPositions[key];catTo=catPositions[key];catSince=t;catPosKey=key;}
     const f=reduce?1:Math.min(1,(t-catSince)/1300),u=f*f*(3-2*f);
     catCurrent=catFrom.map((v,i)=>v+(catTo[i]-v)*u);
     const [x,y,z0]=catCurrent,z=z0+(f<1?Math.sin(f*Math.PI)*.52:0);
     const pet=!reduce&&main&&Number(main.dataset.petUntil||0)>t;
     const m=reduce?0:Math.sin(t/(f<1?82:520))*(f<1?.06:.025);
     const sleeping=phase==="night"&&!pet&&f===1;
     const fur=colors("#838493","#5c6575","#434b61"),nose=colors("#edbcab","#bf8c90","#946979");
     plane(x-.07,y+.01,.84,.48,z+.01,"#293a4430");
     box(x,y,z+.04,.73,.47,(sleeping?.19:.25)+m,fur);
     box(x+.50,y+.02,z+(sleeping?.06:.16)+(pet?.055:0),.35,.39,sleeping?.22:.29,fur);
     for(const a of [y+.035,y+.27])box(x+.65,a,z+(sleeping?.24:.41)+(pet?.055:0),.14,.11,.13,fur);
     box(x+.75,y+.32,z+(sleeping?.15:.26),.12,.11,.065,nose);
     end(x,y+.27,z+.17,x-.33,y+.14+m*4,z+(pet?.33:.12),"#596078",3);
     const blink=sleeping||(!reduce&&t%4900>4740);
     end(x+.69,y+.405,z+(sleeping?.20:.34),x+.77,y+.405,z+(sleeping?.20:.34),blink?"#303b4f":"#f4daa0",blink?1:1.75);
     if(sleeping&&!reduce){const [cx,cy]=p(x+.47,y+.05,z+.5),n=t%2300/2300;g.globalAlpha=1-n;g.fillStyle="#edecca";g.font="bold 8px monospace";g.fillText("z",cx+n*7,cy-5-n*7);g.globalAlpha=1;}
     if(catHit){const [cx,cy]=p(x+.4,y+.22,z+.45);catHit.style.left=(100*cx/W)+"%";catHit.style.top=(100*cy/H-3)+"%";}
   }
   function windowLife(t){
     g.save();const v=[[6.62,.25,1.55],[10.09,.25,1.55],[10.09,.25,3.50],[6.62,.25,3.50]].map(k=>p(...k));
     g.beginPath();v.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();
     const slide=reduce?0:t/1000;
     if(weather==="rain"||weather==="storm"||weather==="snow"){
       for(let i=0;i<24;i++){
          const n=(i*163)%77,q=(i*119+slide*(weather==="snow"?10:49))%91;
          const cx=380+n+(weather==="snow"?Math.sin(q/9+i)*2:0),cy=85+q;
          if(weather==="snow"){dot(cx,cy,i%3===0?1.45:.85,"#eff9ecb5");}
          else {g.strokeStyle="#e1eff0ac";g.lineWidth=.85;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx-1.6,cy+4);g.stroke();}
       }
     }else if(phase==="morning"||phase==="day"){
       for(let i=0;i<3;i++){const bx=378+(slide*4+i*8)%95,by=114+Math.sin(slide*.65+i)*2+i;g.beginPath();g.strokeStyle="#5c77758c";g.lineWidth=1;g.moveTo(bx-2,by-1);g.lineTo(bx,by);g.lineTo(bx+2,by-1);g.stroke();}
     }
     // Local rail line. At night the windows travel in a tiny amber ribbon.
     const train=reduce?0:t%22700;
     if(housing==="yard"&&!reduce){
       const pass=t%7700;
       if(pass>1500&&pass<5900){
         const x=6.08+(pass-1500)/965,z=1.61;
         xwall(x,.34,z,.50,.15,phase==="night"?"#72938b":"#b76f78");
         xwall(x+.11,.345,z+.13,.27,.11,"#8097a4");
         xwall(x+.45,.35,z+.055,.085,.044,"#fff0bd");
       }
     }else if(housing==="normal"&&train>10800&&train<16800){
       const xx=10.4-((train-10800)/6000)*5.5;
       xwall(xx,.34,1.86,.86,.22,"#759c98");for(let j=0;j<4;j++)xwall(xx+.07+j*.20,.35,1.96,.11,.06,phase==="night"?"#f7d097":"#d7e4c6");
     }
     g.restore();
     xwall(8.38,.36,1.49,.12,2.10,"#595b73");xwall(6.56,.36,2.53,3.63,.085,"#63667d");
   }
   // Two field locations, not skins on the apartment. Architecture, furniture,
   // neighbouring people and inspect targets all change together on a commute.
   const routes={
     home:{label:"Изометрическая студия с окном, рабочим столом и котом",inspect:"Осмотреть комнату",desk:[68,47,"Стол"],shelf:[32,37,"Полка"]},
     library:{label:"Городская библиотека: читальный зал со стеллажами, зелёными лампами и столом с ноутбуком",inspect:"Осмотреть читальный зал",desk:[59,63,"Ноутбук"],shelf:[30,37,"Каталог"]},
     cowork:{label:"Коворкинг: общий остров со столами, стеклянная переговорная и доска проектов",inspect:"Осмотреть коворкинг",desk:[57,64,"Ноутбук"],shelf:[47,36,"Проекты"]}
   };
   let site="home",housing="normal",lastSite="";
   function signalSite(){
     const key=site+":"+housing;
     if(key===lastSite)return;
     const r=routes[site];lastSite=key;
     canvas.dataset.place=site;canvas.dataset.housing=housing;
     canvas.setAttribute("aria-label",r.label+(housing==="yard"?", за окном проспект":housing==="quiet"?", за окном тихий двор с деревьями":""));
     const inspect=get("sceneInspect"), objects=get("sceneObjects");
     if(inspect)inspect.setAttribute("aria-label",r.inspect);
     if(catHit){catHit.hidden=site!=="home";catHit.style.display=catHit.hidden?"none":"";}
     if(site!=="home"&&get("catCaption"))get("catCaption").hidden=true;
     if(objects)for(const [key,selector] of [["desk",".desk-object"],["shelf",".shelf-object"]]){
       const hit=objects.querySelector(selector);if(!hit)continue;
       hit.style.left=r[key][0]+"%";hit.style.top=r[key][1]+"%";hit.textContent=r[key][2];
     }
   }
   const ink=colors("#53626a","#384851","#293743"),brass=colors("#d6bb78","#a58152","#856143");
   const walnut=colors("#b99169","#956c51","#674c44"),chalk=colors("#f1e4c4","#d0c4aa","#b1a898");
   const jade=colors("#689983","#426b60","#30564d"),teal=colors("#7eb8ae","#4f8c87","#3d686f");
   const lilac=colors("#b2a1c8","#897aaa","#6c628d");
   function wallWord(str,x,y,z,c,side="x",font=6){
     const [a,b]=p(x,y,z);g.save();g.transform(1,side==="x"?.5:-.5,0,1,a,b);
     g.fillStyle=c;g.font="bold "+font+"px monospace";g.textBaseline="alphabetic";g.fillText(str,0,0);g.restore();
   }
   function foundation(lib){
     // Public reading rooms carry honey wood and verdigris. The coworking floor
     // is pale terrazzo, with exposed rails and a persimmon wayfinding stripe.
     for(const [a,alpha] of [[.78,"#15253327"],[.48,"#17233739"],[.22,"#16253355"]])
       poly([[-a,0,-.8],[11.3+a,0,-.8],[11.3+a,10.0+a,-.8],[0,10.0+a,-.8]],alpha);
     box(0,0,-.65,11.3,10,.65,lib?colors("#c9ad84","#615b54","#474b4d"):colors("#d9d3bb","#657e81","#4b646f"));
     plane(.03,.03,11.22,9.94,.008,lib?"#cdb68b":"#c3c5b7");
     for(let row=0;row<8;row++)for(let col=0;col<9;col++){
       const x=col*1.25+.035,y=row*1.24+.045;
       if(lib){plane(x,y,1.22,1.20,.012,(col+row)%2?"#cfb991":"#b9a17c");}
       else{plane(x,y,1.215,1.20,.012,(col+row)%3?"#cbcaba":"#d6d3bf");
         for(let j=0;j<3;j++){const h=(col*23+row*11+j*7)%17;plane(x+.12+(h%7)*.14,y+.12+(h%5)*.2,.06+(j%2)*.025,.035,.02,j%2?"#a8b4ab":"#acaca4");}
       }
     }
     box(-.07,0,0,.24,10,4.05,lib?colors("#a19171","#8e866e","#b8b596"):colors("#617b79","#6c817d","#8fb1a5"));
     box(.17,0,0,11.13,.22,4.05,lib?colors("#9c957d","#c0c6a9","#798b85"):colors("#8a9e97","#c6cec0","#74918c"));
     ywall(.185,.22,.07,9.76,lib?1.06:.34,lib?"#66887b":"#607e7a");xwall(.18,.23,.07,11.09,lib?1.06:.34,lib?"#739081":"#738581");
     if(lib){
       end(.19,.28,1.1,.19,9.95,1.1,"#e6cc98",2);end(.20,.24,1.1,11.28,.24,1.1,"#ddd1a9",2);
       for(let i=1;i<11;i++)end(i,.24,.1,i,.24,.99,"#57776d",1.3);
       for(let i=1;i<10;i++)end(.19,i,.1,.19,i,.99,"#53766a",1.3);
     }else{
       end(.18,.26,3.8,.18,9.94,3.8,"#3d6261",2.5);
       end(.18,.26,3.73,11.27,.26,3.73,"#5a7376",2);
       for(let j=0;j<3;j++){const yy=1.20+j*2.7;
         ywall(.205,yy,3.57,1.45,.09,"#ecedde");}
     }
     windowPane();
     poly([[7.03,.22,1.27],[10.23,.22,1.27],[9.88,5.6,.03],[5.53,5.6,.03]],weather==="clear"?lighting.light:"#cadbe414");
   }
   function bench(x,y,w,d,h,mat,legs=ink){
     plane(x+.12,y+.14,w+.08,d+.08,.035,"#3e47432b");
     for(const a of [x+.07,x+w-.19])for(const b of [y+.09,y+d-.19])box(a,b,0,.12,.12,h-.12,legs);
     box(x,y,h-.12,w,d,.12,mat);
   }
   function bookcase(y,seed){
     const w=2.54;
     box(.24,y,0,.87,w,3.0,walnut);
     ywall(1.116,y+.09,.14,w-.18,2.7,"#65574c");
     const spines=["#cfa075","#739087","#aca7b6","#b98a69","#94b7a3","#ddd2a9","#b79f9d"];
     for(let k=0;k<4;k++){
       const z=.24+k*.64;
       for(let j=0;j<10;j++){
         if((j+2*k+seed)%11===0)continue;
         const yy=y+.17+j*.218,h=.35+((seed+j*13+k*5)%4)*.06;
         const c=spines[(j*3+k+seed)%spines.length];
         ywall(1.14,yy,z,.18,h,c);
         if((j+k)%3===0)ywall(1.143,yy+.023,z+.085,.14,.037,"#eeddb38c");
       }
       box(.24,y,z+.545,.95,w,.075,walnut);
     }
     for(const b of [y+.025,y+w-.08])box(1.10,b,.12,.095,.07,2.82,walnut);
   }
   function openBook(x,y,z,size=1){
     const dx=.62*size,dy=.58*size;
     poly([[x,y,z],[x+dx,y,z+.08],[x+dx,y+dy,z+.08],[x,y+dy,z]],"#fff2d6");
     poly([[x+dx,y,z+.08],[x+2*dx,y,z],[x+2*dx,y+dy,z],[x+dx,y+dy,z+.08]],"#e1d3af");
     for(let i=1;i<4;i++){const v=y+dy*i/5;end(x+.08,v,z+.026,x+dx-.06,v,z+.075,"#aaac9c",.7);}
   }
   function bankLamp(x,y,h){
     box(x-.17,y-.12,h,.36,.33,.06,brass);box(x-.025,y+.005,h+.06,.075,.09,.59,brass);
     box(x-.35,y-.19,h+.61,.72,.36,.19,jade);
     plane(x-.29,y-.13,.59,.22,h+.608,"#fae09c");
     if(phase==="evening"||phase==="night"||weather!=="clear"){
       const [a,b]=p(x,y,h+.57);halo(a,b,22,"#ffe2a042","#ffe3ae00");
     }
   }
   function seat(x,y,c,reverse=false){
     bench(x,y,.76,.76,.62,c);box(x+.015,y+(reverse?.01:.67),.60,.73,.11,.73,c);
   }
   function terminal(x,y,z,open=true){
     box(x,y,z,1.05,.74,.055,ink);
     plane(x+.12,y+.16,.80,.30,z+.06,"#92a3a4");
     plane(x+.37,y+.52,.30,.15,z+.061,"#b7bdb7");
     if(open){
       poly([[x,y,z+.04],[x+1.05,y,z+.04],[x+1.05,y-.14,z+.72],[x,y-.14,z+.72]],"#3b4959");
       xwall(x+.07,y-.025,z+.16,.90,.44,"#9ecab6");
       xwall(x+.14,y-.02,z+.47,.50,.045,"#476f6b");xwall(x+.14,y-.02,z+.34,.63,.036,"#659187");
     }
   }
   function library(){
     for(let i=0;i<3;i++)bookcase(.62+i*2.94,i*7);
     // A brass blade sign and its open book pictogram read at phone scale.
     xwall(1.00,.24,2.33,2.57,1.22,"#6e7465");xwall(1.08,.245,2.41,2.40,1.06,"#385f56");
     wallWord("ЗАЛ 01",1.33,.25,2.66,"#f0d7a4","x",7);
     for(const [x,w] of [[1.37,.41],[1.84,.41]])xwall(x,.252,3.08,w,.17,"#d4c997");
     // Long rug, two oak reading tables, returning cart and card index.
     plane(3.13,3.45,5.40,4.48,.038,"#6f8878");plane(3.25,3.56,5.16,4.24,.04,"#b0a47c");
     plane(3.35,3.66,4.96,4.04,.042,"#809584");
     for(const y of [3.86,7.44])for(let i=0;i<12;i++)
       plane(3.50+i*.39,y,.20,.10,.043,"#c8bea091");
     const z=1.29;
     bench(4.42,3.12,3.55,1.56,z,walnut,walnut);
     seat(5.11,4.78,jade);seat(7.10,4.78,jade);
     openBook(6.65,3.60,z+.01,.69);terminal(4.96,3.50,z+.01);
     bankLamp(6.1,3.38,z);
     bench(3.15,6.51,2.99,1.49,z,walnut,walnut);
     seat(4.51,8.11,jade);openBook(4.36,6.90,z+.01,.85);bankLamp(3.71,6.85,z);
     box(8.35,2.10,.02,1.46,1.45,1.47,walnut);
     for(let i=0;i<3;i++)for(let j=0;j<2;j++){
       const a=8.42+j*.66,b=.23+i*.41;
       xwall(a,3.561,b,.60,.34,"#c3996e");xwall(a+.15,3.563,b+.16,.28,.07,"#e0c995");}
     box(8.30,2.03,1.49,1.56,1.58,.12,walnut);
     for(let i=0;i<3;i++)box(8.65,2.54,1.61+i*.085,.61,.46,.085,[jade,chalk,lilac][i]);
     bench(1.93,8.32,1.40,.77,.95,ink);box(1.96,8.36,.32,1.34,.69,.085,walnut);
     for(let i=0;i<4;i++)box(2.12+i*.26,8.41,.4,.19,.47,.42,[jade,chalk,lilac,brass][i]);
     plant(9.80,4.32,.93);
   }
   function cowork(){
     // Wired pegboard on the solid wall, team tasks under three columns.
     xwall(.83,.24,1.47,3.14,1.72,"#45696a");xwall(.91,.25,1.53,2.97,1.58,"#dce2cd");
     for(let i=0;i<3;i++){
       const a=1+i*.94;
       xwall(a,.255,2.86,.75,.10,["#dd896f","#719aa0","#a69ab8"][i]);
       for(let j=0;j<3-i%2;j++)xwall(a+.03+(j%2)*.1,.257,2.53-j*.29,.61,.18,["#be9c74","#93b6a5","#b1a3b4"][(i+j)%3]);
     }
     // Frosted meeting booth. A single mullion, visible worktop and a soft
     // pendant suggest glass without drawing a stack of transparent panes.
     plane(.44,5.18,2.28,3.54,.034,"#769396");
     bench(.80,6.03,1.43,1.62,1.17,chalk);
     seat(.97,7.72,teal);terminal(.92,6.19,1.17);
     for(const [xx,yy] of [[.41,5.10],[2.67,5.10],[.41,8.7],[2.67,8.7]])
       box(xx,yy,.035,.095,.10,2.85,ink);
     ywall(2.71,5.25,.25,3.28,2.49,"#a4d2d13d");
     xwall(.54,8.72,.24,2.10,2.51,"#a5cbce54");
     end(2.73,6.71,.12,2.73,6.71,2.83,"#66888b",1.3);
     ywall(2.74,5.28,1.45,3.26,.12,"#d0e5db");
     box(.39,5.07,2.86,2.41,3.77,.16,teal);
     box(.55,5.22,3.02,2.09,3.47,.05,colors("#b4bda9","#899b90","#729391"));
     // Drop cable with warm acoustic panel, then modular plywood islands.
     end(5.12,.28,3.54,5.12,2.36,3.54,"#718582",1.3);
     end(5.12,2.36,3.54,5.12,2.36,3.04,"#526468",1.5);
     box(4.56,2.17,2.91,1.88,.38,.14,brass);
     plane(4.62,2.21,1.74,.28,2.907,"#fff1c1");
     bench(4.64,3.13,3.53,1.58,1.36,chalk,teal);
     bench(4.64,4.76,3.53,1.64,1.36,chalk,teal);
     box(4.68,4.61,1.37,3.45,.21,.53,teal);
     seat(5.04,6.48,ink);seat(7.04,6.49,lilac);
     terminal(5.02,5.28,1.37);terminal(6.90,5.22,1.37);
     box(5.02,3.72,1.37,1.26,.14,.83,ink);
     box(6.81,3.71,1.37,1.17,.12,.64,lilac);
     box(7.81,6.03,1.37,.18,.19,.17,ochre);
     plane(5.49,6.74,1.69,.13,.033,"#dc947567");
     // Wall branding and guest passes sit in the staffed reception area.
     ywall(.19,.78,1.33,3.72,1.83,"#396967");
     for(let i=0;i<3;i++)ywall(.195,3.70-i*.28,2.58-i*.11,.19,.34+i*.11,["#f0cb8e","#cce0b8","#97cabc"][i]);
     wallWord("СМЕНА",.206,3.89,1.81,"#f4dfb6","y",7.5);
     box(8.98,2.28,.06,1.27,1.85,1.25,teal);box(8.88,2.20,1.3,1.47,2,.14,chalk);
     for(let j=0;j<3;j++)box(9.21+j*.23,2.95,1.449,.15,.25,.04,[brass,teal,lilac][j]);
     plant(9.66,5.11,1.02);
   }
   function sitter(x,y,suit,skin,hair,t,sleeve,reading=false){
     const breath=reduce?0:Math.sin(t/1400+x)*.016;
     box(x+.06,y+.06,.64,.59,.46,.57,suit);
     box(x+.08,y+.02,1.22+breath,.54,.48,.48,skin);
     box(x+.055,y,1.60+breath,.59,.53,.15,hair);
     xwall(x+.12,y+.51,1.37+breath,.44,.17,hair[1]);
     box(x-.047,y-.03,1.00,.16,.44,.16,suit);
     box(x+.57,y-.08,.99,.14,.43,.15,skin);
     if(reading&&!reduce){const [a,b]=p(x+.52,y-.55,1.34);const u=(t/3800+x)%1;
       if(u>.84){g.save();g.strokeStyle=sleeve;g.lineWidth=.85;g.beginPath();g.moveTo(a,b);g.quadraticCurveTo(a+4,b-4*Math.sin((u-.84)/.16*Math.PI),a+7,b-1);g.stroke();g.restore();}}
   }
   function guests(t){
     if(site==="library"){
       sitter(5.15,4.86,pine2,colors("#f1c29b","#d1978e","#ae777f"),ink,t,"#f6e5bb");
       sitter(4.53,8.14,lilac,colors("#bf927e","#a57060","#805b56"),walnut,t,"#f6e5bb",true);
     }else{
       sitter(5.09,6.51,pine2,colors("#f1c29b","#d1978e","#ae777f"),ink,t,"#e4d8c4");
       sitter(7.08,6.53,colors("#cb9c7d","#b07e69","#8f675e"),colors("#bd957e","#a37466","#875e56"),ink,t,"#e4d8c4");
       const [a,b]=p(5.55,5.29,1.73);if(reduce||t%1600<850){g.fillStyle="#eaf7ce";g.fillRect(a,b,1.35,1.35);}
     }
   }
   function drawBase(tier){
     background();
     if(site==="home"){architecture(tier);posters();sideRoom(tier);}
     else{foundation(site==="library");if(site==="library")library();else cowork();}
   }
   function wallClock(){
     const [x,y]=p(4.33,.27,3.04);
     dot(x,y,7.1,"#665a60");dot(x,y,5.8,"#f0dfb6");
     for(const [angle,len,weight] of [[(hour%12)/12*2*Math.PI,3.5,1.3],[(hour%1)*2*Math.PI,4.8,1]]){
       g.beginPath();g.strokeStyle="#655762";g.lineWidth=weight;g.moveTo(x,y);g.lineTo(x+Math.sin(angle)*len,y-Math.cos(angle)*len);g.stroke();
     }
     dot(x,y,1,"#aa725e");
   }
   function ambience(t){
     if(phase==="night"){g.fillStyle="#26395822";g.fillRect(0,0,W,H);const [sx,sy]=p(6.3,2.4,2.19);halo(sx,sy,35,"#c0d2f520","#adcbe600");}
     if(phase==="evening"){g.fillStyle="#d8854a0e";g.fillRect(0,0,W,H);}
     if(!reduce&&phase!=="night"&&weather==="clear")for(let i=0;i<8;i++){const n=(t/6500+i*.57)%1;const x=282+(i*53)%118+n*14,y=122+(i*31)%89+n*17;dot(x,y,.6+i%3*.19,"#fff9d155");}
   }
   function setReadout(h){
     const mins=Math.round(h*60)%1440;
     const time=String(Math.floor(mins/60)).padStart(2,"0")+":"+String(mins%60).padStart(2,"0");
     const key=time+phase+weather;
     if(key===lastAtmosphere)return;
     if(clock){clock.textContent=time;clock.setAttribute("datetime",time);if(!reduce&&lastAtmosphere){const a=clock.parentElement.parentElement;a.classList.remove("tick");void a.offsetWidth;a.classList.add("tick");}}
     if(phaseLabel)phaseLabel.textContent=lighting.name+" · "+weatherNames[weather];
     if(weatherIcon)weatherIcon.dataset.kind=weather==="clear"&&phase==="night"?"night":weather;
     if(main)main.dataset.phase=phase;
     lastAtmosphere=key;
   }
   let last=-1000,previous="",baseKey="",running=true,onScreen=true,raf=0,nextTimer=0;
   function startFrames(){if(running&&!document.hidden&&onScreen&&!raf&&!nextTimer)raf=window.requestAnimationFrame(frame);}
   const onVisibility=()=>{if(document.hidden||!onScreen){if(raf)window.cancelAnimationFrame(raf);raf=0;clearTimeout(nextTimer);nextTimer=0;}else{last=-1000;startFrames();}};
   let observer=null;if(typeof IntersectionObserver!=="undefined"){observer=new IntersectionObserver(entries=>{onScreen=entries.some(e=>e.isIntersecting);onVisibility();},{rootMargin:"80px"});observer.observe(canvas);}
   const onMotion=()=>{reduce=!!mq.matches;fadeStarted=-Infinity;delete canvas.dataset.fading;last=-1000;previous="";startFrames();};if(mq){if(mq.addEventListener)mq.addEventListener("change",onMotion);else if(mq.addListener)mq.addListener(onMotion);}
   document.addEventListener("visibilitychange",onVisibility);
   function frame(t){
     raf=0;if(!running||document.hidden||!onScreen)return;
     const o=getState()||{},tier=Number(o.tier)||0,plan=Number(o.plan)||0,active=!!o.working,project=!!o.project;
     hour=normalizeHour(Number(o.hour));phase=phaseFor(hour);lighting=phases[phase];weather=normalizeWeather(o.weather);location=locFor(String(o.activity||""),active);
     gear=o.gear||{};const selected=o.place||main?.dataset.location;site=selected==="library"||selected==="cowork"?selected:"home";
     const home=o.housing||main?.dataset.housing;
     housing=site==="home"&&(home==="yard"||home==="quiet")?home:"normal";
     signalSite();setReadout(hour);
     const backdrop=[site,housing,tier,phase,weather].join(":"),key=[backdrop,plan,active,project,hour,location,!!gear.monitor,!!gear.chair,!!gear.tools].join(":");
     if(key!==previous||!reduce&&t-last>55){
       last=t;previous=key;
       if(layer){if(backdrop!==baseKey){if(baseKey&&!reduce)rememberScene(t);g=layer;drawBase(tier);g=target;baseKey=backdrop;}g.drawImage(base,0,0,W,H);}
       else{drawBase(tier);}
       windowLife(t);wallClock();if(site==="home"){office(tier,plan,active,project,t);cat(t,tier);}else guests(t);ambience(t);fadeScene(t);
     }
     // Pausing completely offscreen and dropping the polling rate in reduced motion
     // prevents the decorative room from consuming a whole core on a phone.
     nextTimer=setTimeout(()=>{nextTimer=0;startFrames();},reduce?230:active?34:52);
   }
   startFrames();return ()=>{running=false;clearTimeout(nextTimer);if(raf)window.cancelAnimationFrame(raf);if(observer)observer.disconnect();document.removeEventListener("visibilitychange",onVisibility);if(mq){if(mq.removeEventListener)mq.removeEventListener("change",onMotion);else if(mq.removeListener)mq.removeListener(onMotion);}};
 }
 window.VibeRoom={start};
})();
