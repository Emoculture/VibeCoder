/* Original cutaway illustration, rendered procedurally. No downloaded sprites. */
(() => {
 "use strict";
 const W=520,H=340;
 function start(canvas,getState){
   if(!canvas||!canvas.getContext)return;
   const target=canvas.getContext("2d");if(!target)return;
   let g=target;
   const reduce=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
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
     xwall(6.56,.23,1.49,3.62,2.10,"#6e75a0");
     xwall(6.60,.24,1.53,3.54,2.02,"#8d98c0");
     xwall(6.65,.264,1.56,3.44,1.49,"#5a6f9c");
     xwall(6.65,.27,1.57,3.44,.45,"#414e78");
     for(let i=0;i<10;i++){
       const x=6.67+i*.339,h=.20+((i*57+7)%7)*.10;
       xwall(x,.28,1.57,.28,h,i%2?"#404772":"#4d507c");
       if(i%3)xwall(x+.07,.29,1.70,.07,.07,"#fbd99d");
       if(i%3===0)xwall(x+.15,.29,1.85,.06,.07,"#c0d0e7");
     }
     xwall(8.38,.30,1.49,.12,2.10,"#524c72");xwall(6.56,.3,2.53,3.63,.085,"#55547c");
     const moon=p(9.46,.30,3.11);dot(moon[0],moon[1],5,"#f4daa8");dot(moon[0]+2.5,moon[1]-1.6,4.2,"#8d98c0");
     box(6.27,0.19,1.27,4.19,.47,.12,wood);
     for(const a of [6.24,10.36])for(let i=0;i<3;i++)box(a+i*.17,.09,1.37,.19,.25,2.47,i%2?wallR:wallL);
     box(5.96,.14,3.89,5.18,.16,.12,ochre);
   }
   function background(){
     const fill=g.createLinearGradient(0,0,0,H);
     fill.addColorStop(0,"#181b35");fill.addColorStop(.58,"#343455");fill.addColorStop(1,"#48405c");
     g.fillStyle=fill;g.fillRect(0,0,W,H);
     halo(252,125,236,"#a088ca52","#a088ca00");
     halo(395,136,157,"#ef92704a","#ab577400");
     for(let i=0;i<43;i++){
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
     const left=tier>=2?"#a892ad":"#9d839f",right=tier>=2?"#8b94be":"#7f83aa";
     box(-.08,0,0,.23,10,4.05,[wallL[0],wallL[1],left]);
     box(.15,0,0,11.14,.22,4.05,[wallR[0],right,wallR[2]]);
     ywall(.16,.27,.11,9.71,.19,"#716082");
     xwall(.16,.23,.11,11.10,.19,"#5e688b");
     for(let i=1;i<10;i++)ywall(.165,i,.41,.018,3.49,"#a58ba62c");
     for(let i=1;i<12;i++)xwall(i,.225,.41,.018,3.49,"#a2adcf2b");
     end(.16,0,4,.16,9.95,4,"#caa7b0",1.3);
     end(.18,.22,4,11.28,.22,4,"#b7b2c8",1.3);
     windowPane();
     poly([[7.03,.22,1.27],[10.23,.22,1.27],[9.88,5.6,.01],[5.53,5.6,.01]],"#ffcf9423");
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
     halo(light[0],light[1],55,"#ffd49292","#ffae7700");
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
     monitor(x+.94,y+.25,1.75,2.22,active?"#ffc873":plan?"#a1dec1":"#a8b8ec",active);
     if(tier||plan)monitor(x+3.28,y+.29,1.75,1.17,"#aa99d8",active);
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
     const bounce=active&&!reduce?Math.sin(t/84)*.035:0,dx=6.31,dy=4.63;
     plane(dx-.53,dy-.22,1.64,1.65,.01,"#503f6036");
     box(dx+.18,dy+.33,0,.23,.23,.58,metal);
     box(dx-.09,dy+.09,.56,.91,.85,.23,metal);
     box(dx-.14,dy+.68,.72,.95,.16,.99,wallR);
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
   function cat(t){
     const x=7.6,y=7.86,m=reduce?0:Math.sin(t/480)*.026;
     box(x,y,0,.71,.46,.23+m,metal);
     box(x+.53,y-.04,.08,.32,.41,.30,metal);
     for(const a of [y-.035,y+.28])box(x+.68,a,.34,.13,.12,.13,metal);
     end(x,y+.27,.14,x-.40,y+.13+m*3,.11,"#635675",3);
     end(x+.76,y+.37,.25,x+.84,y+.37,.25,"#ffe4a8",1.8);
   }
   let last=-1,previous="",previousTier=-1,running=true;
   function frame(t){
     if(!running)return;
     const o=getState()||{},tier=Number(o.tier)||0,plan=Number(o.plan)||0,active=!!o.working,project=!!o.project;
     const key=[tier,plan,active,project].join(":");
     if(!document.hidden&&(key!==previous||(!reduce&&t-last>47))){
       last=t;previous=key;
       if(layer){
         if(tier!==previousTier){g=layer;background();architecture(tier);posters();sideRoom(tier);g=target;previousTier=tier;}
         g.drawImage(base,0,0,W,H);
       }else{background();architecture(tier);posters();sideRoom(tier);}
       office(tier,plan,active,project,t);cat(t);
     }
     window.requestAnimationFrame(frame);
   }
   window.requestAnimationFrame(frame);return ()=>{running=false;};
 }
 window.VibeRoom={start};
})();
