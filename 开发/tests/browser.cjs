// Runs solely against the final, offline HTML in fresh temporary browser profiles.
// Usage: node tests/browser.cjs [path-to-installed-playwright]
const {chromium}=require(process.argv[2]||'playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {Game,board,info,H,TOP}=require('../src/core.js');
const url=pathToFileURL(path.resolve(__dirname,'../../团子方块.html')).href;
const out=path.resolve(__dirname,'../output/playwright');
fs.mkdirSync(out,{recursive:true});
const stopped=[],external=[];
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const expectStatus=async (page,status)=>page.locator('body[data-status="'+status+'"]').waitFor({state:'attached',timeout:2500});
const snap=async (page,label)=>page.screenshot({path:path.join(out,label+'.png'),scale:'css'});
const get=async(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem('mochi3:'+k)),k);
const game=async(p,m='classic')=>get(p,'game-'+m);
const click=(p,sel)=>p.locator(sel).click({timeout:3000});
const press=(p,key)=>p.keyboard.press(key);
async function open(browser,opts={},initial=null){
  const context=await browser.newContext({offline:true,locale:'zh-CN',viewport:{width:1440,height:900},...opts});
  const p=await context.newPage();
  p.setDefaultTimeout(3700);
  p.on('request',r=>{if(!r.url().startsWith('data:')&&r.url()!==url)external.push(r.url().slice(0,70))});
  p.on('console',msg=>{if(msg.type()==='error')stopped.push(msg.text().slice(0,280))});
  p.on('pageerror',err=>stopped.push(String(err.stack).slice(0,330)));
  if(initial)await p.addInitScript(state=>{
    if(sessionStorage.getItem('fixture'))return;
    for(const k in state)localStorage.setItem('mochi3:'+k,JSON.stringify(state[k]));
    sessionStorage.setItem('fixture','1');
  },initial);
  await p.goto(url,{waitUntil:'load'});
  await p.evaluate(()=>document.fonts.ready);
  await p.locator('#swatches button').first().waitFor({state:'attached'});
  assert.ok(await p.evaluate(()=>document.fonts.check('16px Mochi','团子方块')),'font');
  return p;
}
async function geometry(p,tag){
 const result=await p.evaluate(()=>{
  const b=document.querySelector('#board').getBoundingClientRect();
  const box=[...document.querySelectorAll('.header,.console,.frame,.field,.tools,.panel,.mode-switch,.hints,.touchpad,.primary,.panel .caption,.points strong')].filter(el=>el.getClientRects().length).map(el=>{
     const r=el.getBoundingClientRect();return [el.className||el.id,r.x,r.y,r.right,r.bottom];
  });
  const clipped=box.filter(a=>a[1]<-1||a[2]<-1||a[3]>innerWidth+1||a[4]>innerHeight+1);
  const overlapping=[];
  const regions=[...document.querySelectorAll('.frame,.panel,.mode-switch,.tools,h1,.touchpad,.hints')].filter(el=>el.getClientRects().length);
  for(const [i,x] of regions.entries())for (const y of regions.slice(i+1)){
   const a=x.getBoundingClientRect(),b=y.getBoundingClientRect();
   if(Math.min(a.right,b.right)-Math.max(a.x,b.x)>1 && Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>1)overlapping.push([x.className,y.className]);
  }
  return {w:innerWidth,h:innerHeight,board:[b.width,b.height],clipped,overlapping};
 });
 assert.ok(Math.abs(result.board[1]-2*result.board[0])<2.1,tag+JSON.stringify(result));
 assert.deepEqual(result.clipped,[],tag+JSON.stringify(result));
 assert.deepEqual(result.overlapping,[],tag+JSON.stringify(result));
}
async function normal(b){
 const p=await open(b);
 await geometry(p,'desktop');
 assert.equal(await p.title(),'团子方块');
 await snap(p,'offline-home');
 await click(p,'#friend');
 assert.ok(await p.locator('.heart-fx').count()>0);
 await expectStatus(p,'idle');
 const assets=await p.evaluate(async()=>{
   const css=getComputedStyle(document.documentElement);
   const out=[];
   for(const n of ['--land-meadow','--land-cream','--land-pixel','--land-ocean','--land-wool','--land-ink','--friends']){
     const img=new Image();img.src=css.getPropertyValue(n).match(/url\("(.*)"\)/)[1];
     await img.decode();out.push([img.naturalWidth,img.naturalHeight]);
   }
   return out;
 });
 assert.equal(assets.length,7);assert.ok(assets.every(a=>a[0]>1400&&a[1]>850));
 await click(p,'#start');await expectStatus(p,'playing');
 for(const k of ['ArrowLeft','ArrowUp','z','Space','c','ArrowRight','Space','p'])await press(p,k);
 await expectStatus(p,'paused');
 const first=await game(p);
 assert.equal(first.placed,2);assert.ok(first.held);assert.ok(first.score>0);
 await p.reload();await expectStatus(p,'paused');assert.deepEqual(await game(p),first);
 await click(p,'#resume');await expectStatus(p,'playing');
 for(const id of ['cream','pixel','ocean','wool','ink','meadow']){
   await click(p,'#swatches button[data-skin-id="'+id+'"]');
   assert.equal((await get(p,'options')).skin,id);await expectStatus(p,'playing');
 }
 await click(p,'#wardrobe');
 assert.equal(await p.locator('.land-card').count(),6);
 await click(p,'.land-card[data-name=pixel]');
 await expectStatus(p,'playing');
 await click(p,'.mode-switch [data-mode=modern]');await expectStatus(p,'idle');
 assert.equal((await game(p)).placed,2);
 await press(p,'Space');
 await expectStatus(p,'playing');
 for(let i=0;i<4;i++)await press(p,'Space');
 assert.equal((await game(p,'modern')).energy,10);
 await press(p,'f');await p.locator('.spell-card').first().waitFor();
 assert.equal(await p.locator('.spell-card').count(),3);
 await click(p,'#later');
 await click(p,'#magic');await press(p,'1');
 await p.locator('#modal').waitFor({state:'hidden'});
 assert.equal((await game(p,'modern')).magicCount,1);
 await sleep(1100);await press(p,'p');await expectStatus(p,'paused');
 await click(p,'.mode-switch [data-mode=classic]');await expectStatus(p,'paused');
 assert.equal((await game(p)).score,first.score);
 await click(p,'#settings');
 for(const key of ['ghost','music','sfx','motion']){
   await click(p,'button[data-setting='+key+']');assert.equal((await get(p,'options'))[key],false);
 }
 await press(p,'Escape');await click(p,'#restart');await click(p,'#nope');await expectStatus(p,'paused');
 await click(p,'#restart');await click(p,'#sure');await expectStatus(p,'playing');
 assert.equal((await game(p)).placed,0);
 for(let k=0;k<27;k++){
   if(await p.locator('body').getAttribute('data-status')==='over')break;
   await press(p,'Space');
 }
 await expectStatus(p,'over');await snap(p,'gameover');
 assert.equal(await game(p),null);assert.ok(await get(p,'best-classic')>0);
 await click(p,'#resume');await expectStatus(p,'playing');
 await click(p,'#pause');await click(p,'#home');await click(p,'#sure');await expectStatus(p,'idle');
 assert.equal(await p.locator('#sound').getAttribute('aria-label'),'开启声音');
 await click(p,'#sound');assert.equal((await get(p,'options')).sfx,true);
 await click(p,'#sound');assert.equal((await get(p,'options')).muted,true);
 await click(p,'#sound');assert.equal((await get(p,'options')).muted,false);
 await p.context().close();
 console.log('OK file opens offline, art, keys, hold, settings, two saves, six skins, magic draft, game over, restart');
}
async function mobile(b){
 const p=await open(b,{hasTouch:true,isMobile:true,deviceScaleFactor:2,viewport:{width:390,height:844}});
 for(const [w,h] of [[320,568],[360,640],[375,812],[390,844],[414,896],[430,932],[768,1024],[844,390],[667,375],[1024,768],[896,414],[390,844]]){
  await p.setViewportSize({width:w,height:h});await sleep(105);await geometry(p,'touch');
  if((w===844||w===390||w===768))await snap(p,'touch-'+w);
 }
 await p.locator('#start').tap();await expectStatus(p,'playing');
 const box=await p.locator('#board').boundingBox();
 const point=(x,y)=>({x:Math.floor(box.x+box.width*x/10),y:Math.floor(box.y+box.height*y/20)});
 const cdp=await p.context().newCDPSession(p);
 const drag=async (from,to)=>{
    for (const [type,pts] of [['touchStart',[point(...from)]],['touchMove',[point(...to)]],['touchEnd',[]]]){
      await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
    }
 };
 const first=await game(p);
 await p.locator('#board').tap();
 await drag([4,6],[2,6]);await p.locator('#pause').tap();
 const left=await game(p);assert.notEqual(left.current.r,first.current.r);assert.equal(left.current.x,first.current.x-2);
 await p.locator('#resume').tap();
 await drag([3,8],[3,4]);await drag([5,9],[5,14]);
 await p.locator('[data-act=rotate]').tap();await p.locator('[data-act=hard]').tap();
 await p.locator('#pause').tap();
 const after=await game(p);assert.ok(after.held);assert.equal(after.placed,2);
 await p.locator('.mode-switch [data-mode=modern]').tap();await geometry(p,'mobile modern');
 await snap(p,'touch-modern');
 await p.locator('#wardrobe').tap();await p.locator('.land-card[data-name=cream]').tap();
 await p.locator('#start').tap();await expectStatus(p,'playing');
 for(let i=0;i<4;i++)await p.locator('[data-act=hard]').tap();
 await p.locator('#magic').tap();await p.locator('.spell-card').first().tap();
 await sleep(980);await p.locator('#pause').tap();await expectStatus(p,'paused');
 assert.equal((await game(p,'modern')).magicCount,1);
 await p.context().close();
 console.log('OK touch, swipe, drag, on-screen controls, portrait / landscape / tablet at 12 sizes');
}
async function layouts(b){
 const p=await open(b);
 for(const [w,h] of [[1024,768],[1280,720],[1280,800],[1366,768],[1440,900],[1600,900],[1920,1080],[2560,1080],[1280,1024],[800,800],[480,610],[820,500],[736,690]]){
   await p.setViewportSize({width:w,height:h});await sleep(105);await geometry(p,'wide');
 }
 await p.context().close();console.log('OK desktop layout at 13 sizes');
}
async function fixtures(b){
 const g=new Game('modern',97);g.start();
 g.grid[H-1].fill('J');g.grid[H-1][4]='';g.grid[H-1][2]='T*';
 g.current={kind:'I',star:-1,x:2,y:TOP,r:1};g.bonusStars=g.starMeter=2;
 const p=await open(b,{viewport:{width:1366,height:768}},{options:{mode:'modern'},'game-modern':g.save()});
 await click(p,'#resume');await press(p,'Space');await sleep(150);await snap(p,'star-clear');
 await sleep(750);await snap(p,'party-start');await press(p,'p');
 const state=await game(p,'modern');
 assert.equal(state.lines,1);assert.equal(state.party,5);assert.equal(state.bonusStars,3);
 await click(p,'#resume');await press(p,'Space');await press(p,'p');
 assert.equal((await game(p,'modern')).party,4);
 await p.context().close();
 for(const spell of ['rain','whale','express','bloom','frost','prism']){
   const f=new Game('modern',456);f.start();
   for(let i=0;i<4;i++)f.hard();
   f.choices=[spell,'express','whale'];
   const p=await open(b,{viewport:{width:1280,height:720}},{options:{mode:'modern'},'game-modern':f.save()});
   await click(p,'#resume');await press(p,'f');
   await p.locator('[data-spell='+spell+']').first().click();
   await sleep({whale:364,bloom:269,express:360,rain:420,prism:291,frost:250}[spell]);await snap(p,'cast-'+spell)
   await sleep(1200);
   await press(p,'Space');await press(p,'p');await expectStatus(p,'paused');
   const cast=await game(p,'modern');assert.equal(cast.magicCount,1);assert.equal(cast.placed,5,spell);
   await p.context().close();
 }
 console.log('OK star clear, party trigger, six spells visually resolved in the browser');
}
async function advanced(b){
 const g=new Game('modern',456);g.start();g.score=2849312;g.level=20;g.lines=304;
 for(let y=H-15;y<H;y++){
   const part='LSSJJIOTZZ';
   g.grid[y]=Array.from({length:10},(_,x)=>(x+y*9)%5?part[(x+y)%10]:'');
 }
 const p=await open(b,{viewport:{width:1440,height:900},deviceScaleFactor:2},
    {options:{mode:'modern',skin:'cream'},'game-modern':g.save(),'best-modern':7012255});
 await geometry(p,'long game');
 await click(p,'#resume');
 await sleep(175);await snap(p,'full-3d');await press(p,'p');
 await p.setViewportSize({width:360,height:640});await sleep(180);await geometry(p,'long phone');
 await snap(p,'long-phone');
 const clipped=await p.evaluate(()=>[...document.querySelectorAll('.points strong, .stats div')].filter(el=>el.scrollWidth-el.clientWidth>2).map(el=>el.innerText));
 assert.deepEqual(clipped,[],'7-digit scores');
 await p.context().close();
 const demo=await open(b,{viewport:{width:1366,height:768}},{options:{skin:'cream'}});
 await snap(demo,'cream-final');
 await click(demo,'#swatches [data-skin-id=pixel]');await sleep(450);await snap(demo,'pixel-final');
 await click(demo,'#swatches [data-skin-id=meadow]');await sleep(450);await snap(demo,'meadow-final');
 await demo.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw Error('Unavailable')}})});
 await demo.reload();await click(demo,'#start');await press(demo,'Space');await press(demo,'p');await expectStatus(demo,'paused');
 await demo.context().close();
 console.log('OK level 20, seven-digit scores, dense 3D board, and playback with storage unavailable');
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{await normal(b);await mobile(b);await layouts(b);await advanced(b);await fixtures(b)}
 finally{await b.close();console.log('Browser errors',stopped,'External requests',external)}
 assert.deepEqual(stopped,[]);assert.deepEqual(external,[]);
})().catch(e=>{console.error(e);process.exitCode=1});
