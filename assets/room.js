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
     xwall(6.65,.264,1.56,3.44,1.12,lighting.far);
     xwall(6.65,.27,1.57,3.44,.45,lighting.near);
     for(let i=0;i<10;i++){
       const x=6.67+i*.339,h=.20+((i*57+7)%7)*.10;
       xwall(x,.28,1.57,.28,h,i%2?lighting.near:lighting.far);
       if(i%3&&phase!=="day")xwall(x+.07,.29,1.70,.07,.07,"#fbd99d");
       if(i%3===0)xwall(x+.15,.29,1.85,.06,.07,"#c0d0e7");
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
     if(train>10800&&train<16800){
       const xx=10.4-((train-10800)/6000)*5.5;
       xwall(xx,.34,1.86,.86,.22,"#759c98");for(let j=0;j<4;j++)xwall(xx+.07+j*.20,.35,1.96,.11,.06,phase==="night"?"#f7d097":"#d7e4c6");
     }
     g.restore();
     xwall(8.38,.36,1.49,.12,2.10,"#595b73");xwall(6.56,.36,2.53,3.63,.085,"#63667d");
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
     gear=o.gear||{};setReadout(hour);
     const backdrop=[tier,phase,weather].join(":"),key=[backdrop,plan,active,project,hour,location,!!gear.monitor,!!gear.chair,!!gear.tools].join(":");
     if(key!==previous||!reduce&&t-last>55){
       last=t;previous=key;
       if(layer){if(backdrop!==baseKey){if(baseKey&&!reduce)rememberScene(t);g=layer;background();architecture(tier);posters();sideRoom(tier);g=target;baseKey=backdrop;}g.drawImage(base,0,0,W,H);}
       else{background();architecture(tier);posters();sideRoom(tier);}
       windowLife(t);wallClock();office(tier,plan,active,project,t);cat(t,tier);ambience(t);fadeScene(t);
     }
     // Pausing completely offscreen and dropping the polling rate in reduced motion
     // prevents the decorative room from consuming a whole core on a phone.
     nextTimer=setTimeout(()=>{nextTimer=0;startFrames();},reduce?230:active?34:52);
   }
   startFrames();return ()=>{running=false;clearTimeout(nextTimer);if(raf)window.cancelAnimationFrame(raf);if(observer)observer.disconnect();document.removeEventListener("visibilitychange",onVisibility);if(mq){if(mq.removeEventListener)mq.removeEventListener("change",onMotion);else if(mq.removeListener)mq.removeListener(onMotion);}};
 }
 window.VibeRoom={start};
})();
