'use strict';
// This file runs only inside an offline, throwaway browser page. No hooks are
// included in the playable HTML. The recording clock is independent of how
// fast a particular computer can encode video.
function clock(){
  let q=[],id=0,random=371789,tm=0;
  const timers=new Map();
  window.requestAnimationFrame=f=>{const n=++id;q.push({n,f});return n};
  window.cancelAnimationFrame=n=>{q=q.filter(a=>a.n!==n)};
  window.setTimeout=(f,d)=>{const n=++id;timers.set(n,{time:tm+d,f});return n};
  window.clearTimeout=n=>timers.delete(n);
  performance.now=()=>tm;
  Math.random=()=>{random^=random<<13;random^=random>>>17;random^=random<<5;return (random>>>0)/4294967296};
  window.simClock={
    time(t){tm=t;for(const [k,v] of timers)if(v.time<=t){timers.delete(k);v.f()}},
    paint(){const a=q;q=[];for(const {f} of a)f(tm);}
  };
}
function connect(config){
  const {events,fps}=config;
  const A=window.director;
  const {audio,render}=A;
  const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
  const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>x*x*(3-2*x);
  const range=(t,a,b)=>ease(clamp((t-a)/(b-a)));
  const span=(t,a,b,c,d)=>range(t,a,b)-range(t,c,d);
  const beats=[],sounds=[],notes=[],checks=[];
  let f=-1,t=0,ms=0,fx=null;
  const style=document.createElement('style');
  style.textContent='dialog.wide{zoom:1.48}button:focus-visible{outline:none!important}html *{cursor:none!important}'+
    '.shot-title{position:fixed;inset:0;z-index:25;pointer-events:none}'+
    '.shot-title .wordmark{position:absolute;transform-origin:0 0;overflow:visible;filter:drop-shadow(0 7px 0 #97523032) drop-shadow(0 10px 17px #ef955538)}'+
    '.shot-title .friend{position:absolute;margin:0;animation:none;width:8.5vw;filter:drop-shadow(0 3px 0 #ce66472e);transform-origin:50% 100%}'+
    '.shot-title .twinkle{position:absolute;transform-origin:50% 50%}'+
    '.console{transform-origin:center center}.header,footer{will-change:opacity,transform}'+
    '.shot-hover{border-color:var(--blushborder)!important;box-shadow:0 0 0 4px #ff8b9f,0 9px 0 #c9517142!important;filter:brightness(1.035)}'+
    '.hints kbd.hitting{background:var(--blush);color:white;box-shadow:inset 0 .2rem .3rem #ad3a5340;transform:translateY(.15rem)}'+
    'body:not(.teach) #toast{display:none!important}';
  document.head.append(style);
  const main=$('#app'),land=$('#landscape'),nav=$('.header'),foot=$('footer'),consoleBox=$('.console');
  const poster=document.createElement('div');
  poster.className='shot-title';
  const orig=$('.wordmark'),logo=orig.cloneNode(true);
  logo.querySelector('defs').remove();
  const friends=[],stars=[];
  for(let i=0;i<6;i++){
    const a=document.createElement('i');a.className='friend';
    a.style.setProperty('--pos',(i%3*50)+'% '+(Math.floor(i/3)*100)+'%');
    poster.append(a);friends.push(a);
  }
  for(let i=0;i<20;i++){
    const a=document.createElement('i');
    a.className='twinkle';
    const icon=['spark','star','spark','heart','spark'][i%5];
    a.innerHTML='<svg class="ic" style="width:100%;height:100%;display:block;color:'+
      (i%3?'#ffca52':'#ff91ad')+'"><use href="#i-'+icon+'"/></svg>';
    const size=i%5===1?2.1:i%2?1.55:1.25;
    a.style.width=a.style.height=size+'vw';
    poster.append(a);stars.push(a);
  }
  poster.append(logo);document.body.append(poster);
  const home=orig.getBoundingClientRect(),w=innerWidth,h=innerHeight;
  const logoW=w*.536,logoH=logoW*92/300;
  logo.style.width=logoW+'px';
  function cover(){
    const entry=t<2.28,end=t>=47.45;
    if(!entry&&!end){
      poster.style.display='none';orig.style.visibility='';main.style.opacity='';main.style.transform='';return;
    }
    poster.style.display='block';orig.style.visibility='hidden';
    const fly=entry?range(t,1.46,2.17):1-range(t,47.49,48.12);
    const show=entry?range(t,1.60,2.16):1-range(t,47.5,47.91);
    const blend=entry?1-range(t,1.29,1.63):range(t,47.99,48.37);
    const c=entry?t:t-50;
    main.style.opacity=show;
    main.style.transform='scale('+(.94+.06*show)+')';
    const bob=Math.sin(c*Math.PI*2)*h*.005*(1-fly);
    const swell=1+.009*Math.sin(c*Math.PI*2)*(1-fly);
    const k=(1-fly)*swell+fly*home.width/logoW;
    const cx=(w*.50)*(1-fly)+(home.x+home.width/2)*fly;
    const cy=(h*.563+bob)*(1-fly)+(home.y+home.height/2)*fly-4*fly*(1-fly)*h*.05;
    logo.style.transform='translate3d('+(cx-logoW*k/2)+'px,'+(cy-logoH*k/2)+'px,0) scale('+k+')';
    logo.style.filter='drop-shadow(0 '+(2+5*(1-fly))+'px 0 #97523032) drop-shadow(0 '+(10*(1-fly))+'px '+(17*(1-fly))+'px #ef955538)';
    friends.forEach((el,i)=>{
      const mid=i-2.5;
      const stamp=c-i*.113;
      const jump=(from,len)=>Math.sin(Math.PI*clamp((stamp-from)/len));
      const leap=jump(.08,.43)+jump(-1.6,.37);
      const shrink=jump(-.04,.12)+jump(.51,.14)+jump(-1.72,.12)+jump(-1.23,.13);
      const y=h*(.392+.003*mid*mid)-w*.085+bob;
      const z=(.64+.36*blend);
      const ay=y-h*.05*(1-blend)-h*.045*leap;
      const tilt=mid*2.7+Math.sin(2*c*Math.PI+i*1.15)*2+leap*5*(i%2?1:-1);
      el.style.opacity=blend;
      el.style.transform='translate3d('+(w*(.5+mid*.077-.0425))+'px,'+ay+'px,0) rotate('+tilt+'deg) scale('+(z+.063*shrink)+','+(z-.083*shrink)+')';
    });
    stars.forEach((el,i)=>{
      const a=(i+.28)*Math.PI*2/stars.length;
      const radius=.31+.019*Math.sin(i*82);
      const x=w*(.49+radius*Math.cos(a));
      const y=h*(.468+(.316+.031*Math.cos(i*3.8))*Math.sin(a));
      const phase=(.5+.5*Math.sin(Math.PI*2*c+i*231));
      el.style.opacity=blend*(.43+.57*phase);
      el.style.transform='translate3d('+x+'px,'+(y+h*.011*Math.sin(c*Math.PI*2+i))+'px,0) scale('+(blend*(.55+.52*phase))+') rotate('+(28*Math.sin(c*Math.PI*2+i))+'deg)';
    });
  }
  const anims=new WeakMap();
  function animate(){
    for(const a of document.getAnimations()){
      if(!anims.has(a)){anims.set(a,ms);a.pause()}
      const dt=ms-anims.get(a);
      a.currentTime=dt;
      if(a.constructor.name==='Animation'&&dt>a.effect.getComputedTiming().endTime){
        const obj=a.effect.target;
        a.cancel();
        if(obj?.classList.contains('heart-fx'))obj.remove();
      }
    }
  }
  // Keep the complete board on screen even during a close-up.
  function compose(){
    const b=span;
    const z=b(t,8.04,8.74,9.42,9.94)+b(t,14.28,14.9,15.46,15.98)+
      b(t,26,26.45,27.50,28.14)+b(t,30.25,30.65,31.36,31.87)+
      b(t,34,34.62,35.86,36.46)+b(t,38,38.51,39.4,40.15)+b(t,42,42.48,44.46,45.21);
    consoleBox.style.transform=z>0?'scale('+(1+.148*z)+')':'';
    nav.style.transform='translateY('+(-114*z)+'%)';
    foot.style.transform='translateY('+(119*z)+'%)';
    nav.style.opacity=foot.style.opacity=1-range(z,.02,.80);
    const zz=span(t,0,0.001,1.55,2.26)+range(t,47.40,48.0);
    land.style.transform='scale('+(1+.029*z+.018*(t===0?1:zz))+')';
    cover();
    document.body.classList.toggle('teach',t>=22&&t<24);
    for(const el of $$('.shot-hover'))el.classList.remove('shot-hover');
    const hovers=[
      [2.27,2.42,'#friend'],[3.06,3.4,'#start'],[9.74,10,'#wardrobe'],
      [11.34,12,'.land-card[data-name=cream]'],[15.78,16,'.swatch[data-skin-id=pixel]'],
      [20.06,20.25,'.mode-switch [data-mode=modern]'],[20.54,20.75,'.swatch[data-skin-id=ocean]'],
      [21.24,21.5,'#start'],[23.78,24,'#magic'],[25.23,26,'.spell-card[data-spell=whale]']
    ];
    for(const [a,b,selector] of hovers) {
      const node=$(selector);
      if(t<a||t>=b||!node)continue;
      if(selector.includes('card'))node.classList.add('shot-hover');
      const k=span(t,a,a+.12,b-.09,b);
      node.style.transform='scale('+(1+.045*k-.04*range(t,b-.10,b))+')';
      node.dataset.released=b;
    }
    for(const el of $$('[data-released]'))if(Number(el.dataset.released)<=t){delete el.dataset.released;el.style.transform=''}
  }
  const ticks={left:0,right:1,rotate:2,reverse:2,down:3,hard:4,hold:5};
  function hit(a){
    const key=$$('.hints kbd')[ticks[a]];if(!key||a==='reverse')return;
    key.classList.add('hitting');clearTimeout(key.tt);key.tt=setTimeout(()=>key.classList.remove('hitting'),140);
  }
  audio.unlock=()=>{};audio.update=()=>{};audio.refresh=()=>{};
  audio.ctx={get currentTime(){return t}};
  const sfx=audio.sfx.bind(audio);
  audio.tone=(m,d,l,v,w='sine',music=false,end=0)=>notes.push([t+d,m,l,v,w,end,fx,audio.skin]);
  audio.sfx=(name,n=0)=>{fx=name;sounds.push([f,name,n]);sfx(name,n);fx=null};
  const begin=render.begin.bind(render);
  render.begin=e=>{beats.push([f,e.type,e.spell||e.style||'',e.gain||0]);begin(e)};
  function assert(ok,why){if(!ok)throw new Error('Frame '+f+': '+why)}
  function cue([op,a,b,c,d,grid]) {
    if(op==='click'){
      const node=$(a);assert(node,'button '+a);node.click();node.blur();return;
    }
    if(op==='resume'){
      if(c){$('#start').click();assert(A.game().live,'start game')}
      A.resumeState(a,b);
      return;
    }
    const g=A.game();
    assert(g.live&&!render.busy,'Input during animation: '+op+' '+a);
    if(op==='rush'){
      A.quick(a);
      assert(g.placed===c&&JSON.stringify(g.grid)===JSON.stringify(b),'fast-forward position');
      checks.push([f,g.mode,g.placed,g.lines,g.score]);
    }else if(op==='spell'){
      assert(g.choices.includes(a),'spell not offered');
      if(b) $('.spell-card[data-spell='+a+']').click();
      else A.cast(a);
      assert(!g.ready,'spell did not fire');
    }else if(op==='move'){
      hit(a);A.action(a);
    }else if(op==='drop'){
      if(!g.usedHold)assert(g.current.kind===a,'wrong piece');
      if(!g.distance())assert(g.lock<480,'late drop');
      hit('hard');A.action('hard');
      assert(g.placed===b&&g.lines===c&&g.bonusStars===d,'unexpected score');
      assert(JSON.stringify(g.grid)===JSON.stringify(grid),'position diverged from replay');
      checks.push([f,g.mode,g.placed,g.lines,g.score]);
    }
  }
  function tick(){
    f++;t=f/fps;
    const slow=render.animations[0]?.e;
    const rates={rain:.59,whale:.59,express:.625,prism:.63,bloom:.77};
    ms+=1000/fps*(slow?.type==='spell'?rates[slow.spell]:1);
    window.simClock.time(ms);
    for(const c of events[f]||[])cue(c);
    window.simClock.paint();compose();animate();
  }
  window.exposeFilm={
    seek(frame){while(f<frame)tick();return f},
    report(){return {beats,checks,sounds,notes,poster:home.toJSON(),finalScore:A.game().score}}
  };
}
const bridge=`
window.director={
  game:()=>g,render,audio,action:doAction,
  resumeState(data,skin){
    resetInput();render.reset();
    g=games[data.mode]=Game.restore(data,data.mode);
    g.status='playing';pref.mode=g.mode;
    lastScore=g.score;records[g.mode]=g.score;lastProfile='';
    if(pref.skin!==skin)changeSkin(skin);
    hud(true);clock=performance.now();
  },
  quick([r,dx,hold]){
    if(hold)g.hold();
    for(let i=0;i<Math.abs(r);i++)g.rotate(Math.sign(r));
    for(let i=0;i<Math.abs(dx);i++)g.move(Math.sign(dx));
    g.hard();
    const landed=g.drain().find(e=>e.type==='land');
    for(const [x,y] of landed.cells)render.spark(x+.5,y-1.38,'#ff9b76',1,.54);
    render.need=true;hud();
  },
  cast(s){if(!g.cast(s))throw Error('invalid magic');update();render.need=true}
};
`;
module.exports={clock,connect,bridge};
