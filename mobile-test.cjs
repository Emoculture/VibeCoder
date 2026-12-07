const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path"),http=require("node:http"),fs=require("node:fs");
const assets=path.join(__dirname,"assets"), screenshots=process.env.VIBE_SCREENS;
const mime={".html":"text/html; charset=utf-8",".js":"application/javascript",".css":"text/css",".png":"image/png"};
const server=http.createServer((req,res)=>{
 const n=req.url==="/"?"index.html":req.url.slice(1);
 if(!/^[a-z0-9._-]+$/i.test(n))return res.writeHead(404).end();
 fs.readFile(path.join(assets,n),(err,data)=>err?res.writeHead(404).end():res.writeHead(200,{"Content-Type":mime[path.extname(n)]||"application/octet-stream"}).end(data));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:["--no-sandbox"]});
 try {
 for(const width of [320,393]){
  const page=await browser.newPage({viewport:{width,height:width===393?852:740},isMobile:true,hasTouch:true,deviceScaleFactor:screenshots&&width===393?2:1, reducedMotion:"reduce"});
  let errors=[];page.on("pageerror",err=>errors.push(err.message));
  const open=()=>page.goto("http://127.0.0.1:"+server.address().port);
  const tap=act=>page.locator('button[data-act="'+act+'"]:visible').first().tap();
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("vibecoder-0.1-save")));
  const screenshot=async name=>{if(screenshots&&width===393){await page.waitForTimeout(170);await page.screenshot({path:path.join(screenshots,name)});}};
  const noOverflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
  await open();await page.locator(".quickstart").waitFor();assert(await noOverflow());await screenshot("v3-01-studio.png");
  await tap("demo:0");for(let i=0;i<3;i++)await tap("code");await tap("qa");await tap("ship");
  await tap("tab:work");await tap("post:0");await tap("list");await tap("guide:done");await tap("next");await tap("next");
  let s=await state();assert.equal(s.repo[0].stars>3,true);assert.equal(s.market.offers.length,1);assert.equal(s.tourDone,true);
  await tap("tab:jobs");await tap("chat:"+s.market.offers[0].id);await page.locator("#chatText").fill("Когда срок?");
  await tap("chat:offline");assert((await state()).market.offers[0].chat.length>=3);assert(await noOverflow());await tap("chat:close");
  await tap("feed:shift");await tap("shift:0");s=await state();assert(s.life.ledger.some(e=>e.category==="shift"));
  await page.reload();assert.equal((await state()).tourDone,true);assert.equal(await page.locator(".quickstart").count(),0);
  // Seed the already-tested portfolio/contract progression before testing the product screen.
  await page.evaluate(()=>{const k="vibecoder-0.1-save", t=JSON.parse(localStorage.getItem(k));
   Object.assign(t,{rep:3,money:3800,energy:6,tokens:4,project:null,tier:1});localStorage.setItem(k,JSON.stringify(t));});
  await open();await tap("tab:studio");await tap("app:0");await tap("scope:lean");
  assert.equal((await state()).project.goal,15);
  for(let i=0;i<4;i++)await tap("code");
  await tap("qa");await tap("ship");assert.equal((await state()).releases.length,1);
  await tap("next");await tap("next");await page.locator(".incident").waitFor();
  assert(await page.locator(".incident").textContent().then(x=>x.includes("сервер лёг")));await screenshot("v3-02-incident.png");
  await tap("incident:scale");assert.equal(await page.locator(".incident").count(),0);
  await tap("tab:studio");let before=(await state()).releases[0].rate;
  await tap("maintain:0");assert((await state()).releases[0].rate>before);
  await page.locator(".ledger").scrollIntoViewIfNeeded();await screenshot("v3-03-ledger.png");
  await tap("tab:ai");assert(await noOverflow());assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log("Passed: 320/393 px touch controls, actual short tutorial, save/reload, client chat, MVP scope, viral outage, outage decision, patch release and ledger; no horizontal overflow or JS errors.");
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>server.close());
