'use strict';
const fs=require('node:fs'),path=require('node:path');
const {once}=require('node:events');
const {spawn}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const edit=require('./edit.cjs'),stage=require('./stage.cjs');
const out=path.resolve(process.argv[2]||'../output/intro');
const mode=process.argv[3]||'proof';
const width=1920,height=1080,dpr=1;
const filename=path.resolve(__dirname,'../../团子方块.html');
const a=Number(process.argv[4]||0),b=Number(process.argv[5]||edit.frames);
const sample=process.argv.slice(4).map(s=>Math.round(Number(s)*edit.fps));
const shotList=sample.length?sample:[0,.38,1.6,2.5,3.4,4,5,6.22,8.6,8.97,9.3,10.85,11.7,12.6,14,15.14,16.45,18.45,19.22,20.5,21.35,22.95,24.6,25.65,26.74,27.24,29.25,29.8,30.77,31.87,33.4,34.7,35.6,36.73,37.33,38.5,39.9,41.31,42.63,43.7,44.16,44.63,45.5,46.15,46.72,47.49,48.37,49.85].map(t=>Math.round(t*edit.fps));
const proof=mode==='proof'||mode==='dry';
function encode(){
 const ff=spawn(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','60','-threads','2','-vcodec','png','-i','pipe:0','-an',
   '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
   '-c:v','libx264','-preset','fast','-crf','16.5','-profile:v','high','-level:v','4.2','-maxrate','36M','-bufsize','48M','-g','120','-threads','4',
   '-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',path.join(out,mode+'.mp4')],{stdio:['pipe','ignore','inherit']});
 let failure;
 const done=new Promise(r=>{
   ff.on('error',e=>{failure=e;r()});ff.on('close',code=>{if(code)failure=new Error('FFmpeg '+code);r()});
   ff.stdin.on('error',e=>{failure=e});
 });
 return {
   async put(buf){if(failure)throw failure;if(!ff.stdin.write(buf))await Promise.race([once(ff.stdin,'drain'),done]);if(failure)throw failure},
   async close(){ff.stdin.end();await done;if(failure)throw failure}
 };
}
async function record(){
 fs.mkdirSync(path.join(out,'stills'),{recursive:true});
 const browser=await chromium.launch({headless:true,channel:'chrome',args:['--mute-audio','--force-color-profile=srgb','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 const issues=[];
 let pipe;
 try{
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,reducedMotion:'no-preference',locale:'zh-CN'});
  await page.context().setOffline(true);
  page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('External request')});
  page.on('pageerror',e=>{issues.push(e.message);console.error(e.message.slice(0,220))});
  const marker='makeSwatches();applyOptions();fit(true);changeSkin(pref.skin);';
  const file=fs.readFileSync(filename,'utf8');
  if(!file.includes(marker))throw Error('Missing instrumentation marker');
  const document=file.replace(marker,stage.bridge+'\n'+marker);
  await page.evaluate(stage.clock);
  await page.setContent(document,{waitUntil:'load'});
  await page.evaluate(async()=>{
    await document.fonts.ready;
    const imgs=[...document.querySelector('style').textContent.matchAll(/url\("(data:image\/webp;[^"]+)"\)/g)];
    if(imgs.length!==7)throw Error('asset count '+imgs.length);
    await Promise.all(imgs.map(async ([,url])=>{let image=new Image();image.src=url;await image.decode()}));
    director.render.resize();
  });
  await page.evaluate(stage.connect,edit);
  const session=await page.context().newCDPSession(page);
  const capture=async()=>{
    const {data}=await session.send('Page.captureScreenshot',{format:'png',optimizeForSpeed:true,fromSurface:true,captureBeyondViewport:false});
    const buf=Buffer.from(data,'base64');
    if(buf.readUInt32BE(16)!==1920||buf.readUInt32BE(20)!==1080){
      fs.writeFileSync(path.join(out,'unexpected.png'),buf);
      throw Error('Resolution mismatch '+buf.readUInt32BE(16)+'x'+buf.readUInt32BE(20)+' '+await page.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio].join('/')));
    }
    return buf;
  };
  const save=(buf,f)=>fs.writeFileSync(path.join(out,'stills','t'+String(f).padStart(4,'0')+'.png'),buf);
  const start=Date.now();
  if(!proof)pipe=encode();
  const target=proof?edit.frames:b;
  const from=proof?0:a;
  for(let frame=0;frame<target;frame++){
    const take=(proof?mode==='proof'&&shotList.includes(frame):frame>=from);
    if(!take&&frame!==target-1&&frame%60!==59)continue;
    await page.evaluate(f=>exposeFilm.seek(f),frame);
    if(issues.length)throw Error(issues.join(' ').slice(0,240));
    if(take){
      const buf=await capture();
      if(!proof)await pipe.put(buf);
      if(proof||frame%120===0)save(buf,frame);
    }
    if(!proof&&frame>=from&&(frame-from)%120===0)console.log('Frame',frame+'/'+target,'elapsed',((Date.now()-start)/1000).toFixed(1));
  }
  const stats=await page.evaluate(()=>exposeFilm.report());
  fs.writeFileSync(path.join(out,mode+'.json'),JSON.stringify(stats));
  console.log({mode,frames:target-from,actions:stats.checks.length,finalScore:stats.finalScore,beats:stats.beats.length,notes:stats.notes.length,elapsed:(Date.now()-start)/1000,issues});
 }finally{
  await browser.close();
  if(pipe)await pipe.close();
 }
}
record().catch(e=>{console.error(String(e.stack||e).slice(0,1250));process.exitCode=1});
