(()=>{
  'use strict';
  const {Game,LIMIT,SPELLS,info,total,clamp}=MochiCore;
  const {skins,portrait}=MochiArt;
  const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
  const put=(el,val)=>{if(el.textContent!==String(val))el.textContent=val};
  const svg=name=>'<svg class="ic" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
  const keys=name=>'<kbd>'+name+'</kbd>';
  const body=document.body;
  const modal=$('#modal'),content=$('#modal-content');
  const modes=['classic','modern'],names=['经典模式','现代模式'];
  const kv={
    read(key,def) {try{return JSON.parse(localStorage.getItem('mochi3:'+key))??def}catch{return def}},
    save(key,val){try{localStorage.setItem('mochi3:'+key,JSON.stringify(val))}catch{}}
  };
  const defaults={skin:'meadow',mode:'classic',sfx:true,music:true,ghost:true,muted:false,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches};
  const pref={...defaults},stored=kv.read('options',{});
  for (const key in pref) if(typeof stored[key]===typeof pref[key])pref[key]=stored[key];
  if(!Object.hasOwn(skins,pref.skin))pref.skin='meadow';
  if(!modes.includes(pref.mode))pref.mode='classic';
  const games={},records={};
  for(const m of modes){
    const record=kv.read('best-'+m,0);
    records[m]=Number.isFinite(record)&&record>=0?record:0;
    games[m]=Game.restore(kv.read('game-'+m,null),m)||new Game(m);
  }
  const audio=new MochiSound(pref);
  const render=new MochiRenderer($('#board'),$('#effects'),pref,audio);
  const previews=$$('#queue canvas');
  const el={score:$('#score'),best:$('#best'),level:$('#level'),lines:$('#lines'),hold:$('#hold'),held:$('#hold-preview'),magic:$('#magic'),stars:$$('#stars .ic'),party:$('#party-time'),ice:$('#ice-time'),stage:$('#intermission')};
  let g=games[pref.mode],lastScore=0,lastProfile='',lastHold='',lastState='',lastItems='';
  let repeat=null,soft=false,gesture=null,buffer=null,clock=0,toastTimer=0,modalKind='';
  let previousRecord=records[pref.mode],savedAt=0,fitToken=0;
  const position=index=>[index%3*50+'%',Math.floor(index/3)*100+'%'].join(' ');
  const modeName=()=>names[modes.indexOf(g.mode)];
  const save=()=>{
    kv.save('game-'+g.mode,g.live||g.status==='paused'?g.save():null);
    kv.save('best-'+g.mode,records[g.mode]);
    savedAt=performance.now();
  };
  const savePref=()=>kv.save('options',pref);
  const toast=msg=>{
    const t=$('#toast');put(t,msg);t.classList.remove('on');
    clearTimeout(toastTimer);t.getBoundingClientRect();t.classList.add('on');
    toastTimer=setTimeout(()=>t.classList.remove('on'),1890);
  };
  function fit(first=false){
    const w=window.innerWidth,h=window.innerHeight;
    const css=getComputedStyle($('#app'));
    const safeH=h-(parseFloat(css.paddingTop)||0)-(parseFloat(css.paddingBottom)||0);
    const phone=w/safeH<1.055;
    const touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0;
    body.dataset.touch=touch;
    const landscape=touch&&!phone&&h<590&&w/safeH>1.48;
    body.dataset.landtouch=landscape;
    body.dataset.layout=phone?'phone':'wide';
    const scale=phone?Math.min(w/418,safeH/770):Math.min(w/1000,safeH/(landscape?962:touch?918:900));
    document.documentElement.style.fontSize=(scale*10)+'px';
    cancelAnimationFrame(fitToken);
    // Draw a full-size first frame even when a hidden WebView throttles RAF.
    if(first===true)render.resize();
    else fitToken=requestAnimationFrame(()=>{render.resize();render.draw(g,performance.now(),true)});
  }
  function control(icon,title,node) {
    node.querySelector('use').setAttribute('href','#i-'+icon);
    node.title=title;node.setAttribute('aria-label',title);
  }
  function applyOptions(){
    body.classList.toggle('calm',!pref.motion);
    const silent=pref.muted||(!pref.music&&!pref.sfx);
    control(silent?'mute':'sound',silent?'开启声音':'静音',$('#sound'));
    audio.refresh();render.need=true;
  }
  function makeSwatches(){
    Object.entries(skins).forEach(([id,s])=>{
      const b=document.createElement('button');
      b.className='swatch';b.title=s.title+' · '+s.style;b.dataset.skinId=id;
      b.setAttribute('aria-label',b.title);
      b.style.setProperty('--swatch',s.sky);
      const f=document.createElement('span');f.className='friend';f.style.setProperty('--pos',position(s.index));b.append(f);
      b.onclick=()=>changeSkin(id,true);
      $('#swatches').append(b);
    });
    const wind=$('#breeze');
    for(let i=0;i<15;i++){
      const flake=document.createElement('i');
      flake.style.setProperty('--x',(i%2===0?i*7.342%26+1:73+i*8.744%26)+'%');
      flake.style.setProperty('--s',(.62+(i*9%17)/13)+'rem');
      flake.style.setProperty('--dur',(12+(i*7%10))+'s');
      flake.style.setProperty('--delay',(-((i*1.737+4)%20))+'s');
      flake.style.setProperty('--y',(i*23%99)+'%');wind.append(flake);
    }
  }
  function changeSkin(id,animate=false) {
    const skin=skins[id];pref.skin=id;
    body.dataset.skin=id;$('#friend').style.setProperty('--pos',position(skin.index));
    $('.finish-friend .friend').style.setProperty('--pos',position(skin.index));
    const nickname='摸摸'+skin.friend;
    $('#friend').title=nickname;$('#friend').setAttribute('aria-label',nickname);
    $('meta[name="theme-color"]').content=skin.sky;
    for(const btn of $$('.swatch'))btn.setAttribute('aria-pressed',btn.dataset.skinId===id);
    audio.change(id);render.change(id);
    lastHold=lastItems='';hud(true);
    if(animate) {
      savePref();audio.sfx('skin');render.celebrate();
      if(pref.motion && $('#landscape').animate)$('#landscape').animate([{opacity:.3},{opacity:1}],{duration:360,easing:'ease-out'});
    }
  }
  function fixDigits(node,n,limit,base){
    const narrow=body.dataset.layout==='phone';
    const factor=Math.min(1,limit/Math.max(1,n.length));
    node.style.fontSize=factor<1?((narrow?base[1]:base[0])*factor)+'rem':'';
  }
  function hud(force=false) {
    const idle=g.status==='idle',skin=pref.skin;
    if(g.status!==lastState)$('#toast').classList.remove('on');
    if(g.score>records[g.mode])records[g.mode]=g.score;
    if(g.status!==lastState || force){
      lastState=g.status;body.dataset.status=g.status;body.dataset.mode=g.mode;
      el.stage.hidden=g.live||idle;
      control(g.status==='paused'?'play':'pause',g.status==='paused'?'继续游戏':'暂停游戏',$('#pause'));
      for (const b of $$('.mode-switch button'))b.setAttribute('aria-pressed',b.dataset.mode===g.mode);
      if(!el.stage.hidden){
        const over=g.status==='over',record=over&&g.score>previousRecord;
        put($('#banner-title'),over?(record?'新纪录！':'本局结束'):'已暂停');
        put($('#banner-note'),over?'得分 '+g.score+'   ·   消行 '+g.lines+'\n'+
          (g.modern?'施放魔法 '+g.magicCount+' 次  ·  星星 '+g.bonusStars+' 颗':'放下 '+g.placed+' 块  ·  等级 '+g.level):'');
        $('#resume').innerHTML=svg('play')+(over?'再来一局':'继续游戏');
        $('#restart').hidden=over;
      }
      render.need=true;
    }
    const sig=[g.mode,g.score,g.level,g.lines,g.energy,g.frozen,g.bonusStars,g.party,g.placed,g.usedHold,g.current?.kind].join('/');
    if(sig!==lastProfile||force){
      lastProfile=sig;
      const score=String(g.score).padStart(6,'0'),best=String(records[g.mode]);
      put(el.score,score);put(el.best,best);put(el.level,g.level);put(el.lines,g.lines);
      fixDigits(el.score,score,6,[3.94,2.21]);fixDigits(el.best,best,4.45,[2.45,1.62]);
      if(lastScore<g.score && g.score-lastScore>=70 && pref.motion && el.score.animate)el.score.animate([{transform:'scale(1.11)'},{transform:'scale(1)'}],{duration:300});
      lastScore=g.score;
      el.hold.setAttribute('aria-disabled',String(!!(g.usedHold||g.current?.kind==='B')));
      el.magic.classList.toggle('full',g.ready);
      $('.meter span').style.width=(100*g.energy/LIMIT)+'%';
      put($('#spell-label'),g.ready?'释放魔法':'星愿魔法');
      el.magic.title=g.ready?'释放魔法 (F)':'星愿能量 '+g.energy+' / '+LIMIT;
      el.magic.setAttribute('aria-label',el.magic.title);
      body.dataset.party=g.party>0&&g.live;
      body.dataset.frozen=g.frozen>0&&g.live;
      body.classList.toggle('danger',g.live&&g.grid.slice(2,6).some(row=>row.some(Boolean)));
      if(g.modern){
        const count=g.starMeter;
        el.stars.forEach((star,i)=>star.classList.toggle('earned',count>i));
        $('#stars').hidden=g.party>0;
        el.party.hidden=!g.party;el.ice.hidden=!g.frozen;
        put(el.party,'派对 '+g.party);
        put(el.ice,'冻结 '+g.frozen+' ×3');
        el.magic.title+=' · '+(g.party?'派对剩余 '+g.party+' 块':'集星 '+count+' / 3')+(g.frozen?' · 三倍冻结剩余 '+g.frozen+' 块':'');
        el.magic.setAttribute('aria-label',el.magic.title);
      }
    }
    const list=idle?[info('O'),info('Z',g.modern?1:-1),info('S')]:g.queue.slice(0,3);
    const signature=list.map(a=>a.kind+a.star).join('.');
    if(signature!==lastItems||force){
      lastItems=signature;
      previews.forEach((canvas,i)=>portrait(canvas,skin,list[i],i===0?33:30));
      $('#queue').setAttribute('aria-label','接下来的方块 '+list.map(p=>p.kind==='B'?'樱桃':p.kind).join('、'));
    }
    const key=skin+(g.held?.kind||'-')+(g.held?.star??'');
    if(lastHold!==key||force){
      lastHold=key;
      portrait(el.held,skin,g.held,32);
      el.held.classList.toggle('filled',!!g.held);
      $('#hold .empty').hidden=!!g.held;
    }
    if(force)render.draw(g,performance.now(),true);
  }
  function resetInput(){
    repeat=null;soft=false;gesture=null;buffer=null;
    $$('[data-act]').forEach(b=>b.classList.remove('pressed'));
  }
  function update() {
    let checkpoint=false;
    for(const e of g.drain()){
      render.event(e);
      if(e.type==='land'||e.type==='hold'||e.type==='spell'||e.type==='over')checkpoint=true;
      if(e.type==='charged')toast(body.dataset.layout==='phone'?'魔法就绪，点右侧释放':'魔法就绪，按 F 三选一');
      if(e.type==='over') resetInput();
    }
    hud();if(checkpoint)save();
  }
  function changeMode(m) {
    if(g.mode===m)return;
    if(g.live)g.status='paused';
    resetInput();save();render.reset();
    pref.mode=m;savePref();g=games[m];previousRecord=records[m];
    audio.sfx('click');hud(true);
    if(g.status==='paused')toast('已保留上次进度');
  }
  function start(){
    if(modal.open)return;
    audio.unlock();resetInput();render.reset();previousRecord=records[g.mode];
    g=games[g.mode]=new Game(g.mode);g.start();
    update();save();hud(true);clock=performance.now();
  }
  function goHome(){
    resetInput();render.reset();
    g=games[g.mode]=new Game(g.mode);save();hud(true);
  }
  function pause(silent=false){
    if(!g.live)return;
    g.status='paused';resetInput();save();audio.update(false);
    if(!silent)audio.sfx('pause');
    hud(true);
  }
  function resume(){
    if(g.status==='over'||g.status==='idle'){start();return}
    audio.unlock();g.status='playing';resetInput();clock=performance.now();
    audio.sfx('click');hud(true);
  }
  function togglePause(){
    if(modal.open)return;
    if(g.live)pause();else if(g.status==='paused')resume();
  }
  function doAction(a){
    if(!g.live||modal.open)return;
    if(render.busy){
      if(['rotate','reverse','hold','left','right','magic'].includes(a))buffer=a;
      return;
    }
    switch(a) {
      case 'left':g.move(-1);break;
      case 'right':g.move(1);break;
      case 'down':g.down();break;
      case 'hard':g.hard();break;
      case 'rotate':g.rotate();break;
      case 'reverse':g.rotate(-1);break;
      case 'hold':if(!g.hold())toast(g.current?.kind==='B'?'小樱桃需要直接落地':'下一块落下后才能再暂存');break;
      case 'magic':openSpells();return;
      default:return;
    }
    render.need=true;update();
  }
  function push(a) {
    if(!g.live||modal.open)return;
    if(a==='left'||a==='right')repeat={a,wait:147};
    if(a==='down')soft=true;
    doAction(a);
  }
  function release(a){
    if(a==='down')soft=false;
    if(repeat?.a===a)repeat=null;
  }
  function run(now){
    const dt=clamp(now-clock,0,65);clock=now;
    const moving=!modal.open&&!document.hidden;
    const live=g.live&&moving;
    audio.update(live,g.party>0);
    if(moving && (g.live||g.status==='idle')){
      render.step(dt);
      if(live && !render.busy){
        if(buffer){const a=buffer;buffer=null;doAction(a)}
        if(repeat && g.live){
          repeat.wait-=dt;
          if(repeat.wait<=0){doAction(repeat.a);repeat.wait+=46}
        }
        const y=g.current?.y;g.advance(dt,soft);
        if(g.current?.y!==y||g.lock)render.need=true;
        if(g.events.length||g.score!==lastScore)update();
        if(now-savedAt>3500 && g.live)save();
      }
      render.draw(g,now);
    }else if(render.need)render.draw(g,now,true);
    requestAnimationFrame(run);
  }
  const keymap={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'down',KeyS:'down',
    ArrowUp:'rotate',KeyW:'rotate',KeyX:'rotate',KeyZ:'reverse',Space:'hard',KeyC:'hold',ShiftLeft:'hold',ShiftRight:'hold',KeyF:'magic'};
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
    if(modal.open){
      if(modalKind==='spells' && /^Digit[123]$/.test(e.code) && !e.repeat) {
        const c=$$('.spell-card')[Number(e.key)-1];if(c)c.click();
      }
      return;
    }
    const code=e.code;
    if((code==='Space'||code==='Enter') && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))return;
    if(code==='KeyP'||code==='Escape'){e.preventDefault();if(!e.repeat)togglePause();return}
    if(code==='KeyM'){e.preventDefault();if(!e.repeat)$('#sound').click();return}
    if((code==='Space'||code==='Enter')&&!g.live){
      e.preventDefault();if(!e.repeat)resume();return;
    }
    const a=keymap[code];
    if(!a || !g.live)return;
    if(e.target instanceof HTMLButtonElement)e.target.blur();
    e.preventDefault();
    if(!e.repeat)push(a);
  });
  document.addEventListener('keyup',e=>release(keymap[e.code]));
  document.addEventListener('pointerdown',()=>audio.unlock(),{capture:true});
  document.addEventListener('click',e=>{
    if(e.detail && e.target.closest('button'))e.target.closest('button').blur();
  });
  for(const b of $$('[data-act]')){
    let pid;
    b.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      e.preventDefault();pid=e.pointerId;
      b.setPointerCapture(pid);
      if(!g.live){if(g.status==='idle')toast('先点开始游戏吧');return}
      b.classList.add('pressed');push(b.dataset.act);
    });
    b.addEventListener('lostpointercapture',e=>{
      if(pid!==e.pointerId)return;
      b.classList.remove('pressed');release(b.dataset.act);pid=null;
    });
    b.addEventListener('click',e=>{if(e.detail===0)doAction(b.dataset.act)});
    b.addEventListener('contextmenu',e=>e.preventDefault());
  }
  const field=$('#board');
  field.addEventListener('pointerdown',e=>{
    if(e.button!==0||gesture||!g.live||modal.open||render.busy)return;
    const step=field.getBoundingClientRect().width/10;
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,step,time:performance.now(),piece:g.current};
    field.setPointerCapture(e.pointerId);e.preventDefault();
  });
  field.addEventListener('pointermove',e=>{
    const p=gesture;if(p?.id!==e.pointerId||!g.live||p.piece!==g.current)return;
    const dx=clamp(Math.round((e.clientX-p.x)/p.step),-12,12);
    while(p.dx!==dx){
      doAction(p.dx<dx?'right':'left');
      p.dx+=p.dx<dx?1:-1;
    }
    const dy=clamp(Math.floor((e.clientY-p.y)/p.step),0,20);
    if(performance.now()-p.time>190){
      while(dy>p.dy){doAction('down');p.dy++}
    }
  });
  field.addEventListener('pointerup',e=>{
    const p=gesture;if(p?.id!==e.pointerId)return;gesture=null;
    if(!g.live||p.piece!==g.current)return;
    const dy=(e.clientY-p.y)/p.step,dt=performance.now()-p.time;
    if(dy>1.24 && dt<415 && dy>Math.abs(p.dx)*.8)doAction('hard');
    else if(dy< -1.6 && Math.abs(p.dx)<2)doAction('hold');
    else if(p.dx===0&&p.dy===0&&Math.abs(dy)<.85&&dt<400)doAction('rotate');
  });
  field.addEventListener('lostpointercapture',e=>{if(gesture?.id===e.pointerId)gesture=null});
  field.addEventListener('contextmenu',e=>{e.preventDefault();doAction('reverse')});
  function showDialog(type,icon,title,html,wide=false){
    resetInput();audio.sfx('click');audio.update(false);
    if(g.live)save();
    $('#toast').classList.remove('on');
    modalKind=type;modal.classList.toggle('wide',wide);
    $('#modal-title').innerHTML=svg(icon)+title;modal.setAttribute('aria-labelledby','modal-title');
    content.innerHTML=html;
    if(!modal.open)modal.showModal();
    content.scrollTop=0;
  }
  function closeDialog(){
    if(modal.open)modal.close();
    modalKind='';clock=performance.now();render.need=true;
  }
  modal.addEventListener('click',e=>{
    if(e.target!==modal)return;
    const b=modal.getBoundingClientRect();
    if(e.clientX<b.left||e.clientY<b.top||e.clientX>b.right||e.clientY>b.bottom)closeDialog();
  });
  modal.addEventListener('cancel',e=>{e.preventDefault();closeDialog()});
  modal.addEventListener('close',()=>{clock=performance.now();document.activeElement?.blur()});
  $('.close').onclick=closeDialog;
  function openCloset(){
    const cards=Object.entries(skins).map(([id,s])=>{
      const active=id===pref.skin;
      return '<button class="land-card" data-name="'+id+'" aria-pressed="'+active+'" aria-label="'+s.title+' '+s.style+'">'+
        '<span class="photo" style="--photo:var(--land-'+id+')"><span class="friend" style="--pos:'+position(s.index)+'"></span><b>'+s.style+'</b>'+(active?svg('ok'):'')+'</span>'+
        '<span class="tag">'+s.title+'<canvas width="240" height="132"></canvas></span></button>';
    }).join('');
    showDialog('skins','shirt','团子衣橱','<div class="choice-grid">'+cards+'</div>',true);
    $$('.land-card').forEach(b=>{
      portrait(b.querySelector('canvas'),b.dataset.name,info('T'),38);
      b.onclick=()=>{changeSkin(b.dataset.name,true);closeDialog()};
    });
  }
  function openHelp(){
    const modern=g.modern;
    const text=modern?'消掉带星星的行，同色团子也会消失。悬空团子落下后可以继续连消。<br><strong>集齐三颗星</strong>开启派对，接下来五块落地会散开填空。派对结束后重新集星。<br>落块和消行都能蓄能。<strong>能量满后，点释放魔法或按 F 三选一。</strong>':
      '把团子拼满一整行就能消除。<strong>同时消掉多行或连续消行</strong>，分数会更高。每消 10 行升一级，落速也会加快。别让团子堆到顶！';
    const ops=[
      ['左右移动',['←','→']],['顺时针旋转',['↑','X']],['逆时针旋转',['Z']],['加速下落',['↓']],['直接落地',['空格']],['暂存或交换',['C']],['暂停或继续',['P','Esc']]
    ];
    if(modern)ops.splice(6,0,['释放魔法',['F']]);
    const touch=body.dataset.layout==='phone'||body.dataset.touch==='true';
    const gestures=[['轻点棋盘','旋转'],['左右拖动','移动'],['向上滑','暂存或交换'],['快速下滑','直接落地'],['长按方向键','连续移动或加速']];
    showDialog('help',modern?'wand':'pad',modeName()+'玩法',
      '<div class="help-lead">'+text+'</div>'+
      '<div class="help-list">'+(touch?gestures.map(([gesture,action])=>'<div><span>'+gesture+'</span><span>'+action+'</span></div>'):ops.map(([label,items])=>'<div><span>'+label+'</span><span>'+items.map(keys).join('')+'</span></div>')).join('')+'</div>'+
      '<p class="footnote">'+(touch?'按底部粉色键也能直落。':'也可以在棋盘上点击旋转，左右拖动移动，快速下滑直落。')+'每块落地前只能暂存一次。两种模式各自保存进度。</p>'+
      '<div class="modal-row"><button class="primary" id="got-it">知道啦</button></div>');
    $('#got-it').onclick=closeDialog;
  }
  function settings(){
    const toggle=(key,name,icon)=>'<button class="setting" data-setting="'+key+'" aria-pressed="'+pref[key]+'"><span class="desc">'+svg(icon)+name+'</span><span aria-hidden="true" class="switch"></span></button>';
    const full=document.fullscreenEnabled||document.webkitFullscreenEnabled;
    const fullText=()=>document.fullscreenElement||document.webkitFullscreenElement?'退出全屏':'全屏玩';
    const actions=(full?'<button id="fullscreen" class="secondary">'+svg('full')+fullText()+'</button>':'')+
      (g.status!=='idle'?'<button id="reset-game" class="secondary">'+svg('rotate')+'重新开始</button>':'');
    showDialog('settings','settings','游戏设置',toggle('music','背景音乐','music')+toggle('sfx','游戏音效','sound')+
      toggle('ghost','落点提示','drop')+toggle('motion','粒子与动画','spark')+(actions?'<div class="modal-row">'+actions+'</div>':''));
    $$('[data-setting]').forEach(b=>b.onclick=()=>{
      const key=b.dataset.setting;pref[key]=!pref[key];
      if((key==='sfx'||key==='music')&&pref[key])pref.muted=false;
      b.setAttribute('aria-pressed',pref[key]);savePref();applyOptions();audio.unlock();audio.sfx('click');
      if(key==='motion'&&!pref.motion)render.reset();
      hud(true);
    });
    if($('#reset-game'))$('#reset-game').onclick=()=>askReset(false);
    if(full)$('#fullscreen').onclick=async ()=>{
      try{
        const el=document.documentElement;
        if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
        else await (el.requestFullscreen||el.webkitRequestFullscreen).call(el);
        closeDialog();fit();
      }catch{closeDialog();toast('当前浏览器不支持全屏')}
    };
  }
  function askReset(home) {
    const go=()=>home?goHome():start();
    if(g.status==='over' || g.status==='idle'){closeDialog();go();return}
    showDialog('reset','rotate',home?'返回首页？':'重新开始？',
      '<p class="confirm-note">本局进度将结束，最高分会保留。</p><div class="modal-row"><button class="secondary" id="nope">再想想</button><button class="primary" id="sure">'+(home?'返回首页':'重新开始')+'</button></div>');
    $('#nope').onclick=closeDialog;
    $('#sure').onclick=()=>{closeDialog();go()};
  }
  function spellArt(id){
    const motifs={
      rain:'<path d="M9 72 47 28M33 79 67 39M11 50 42 16" stroke="#ffb35b" stroke-width="6"/><path d="m63 12 10 19 22 3-15 17 3 21-20-10-20 10 3-21-15-17 22-3Z" fill="#ffde58"/><path d="M55 41v4m15-4v4m-10 6q3 5 6 0"/>',
      whale:'<path d="M60 49Q78 51 76 28Q90 27 86 43Q98 39 97 48Q93 58 81 54Q72 75 43 74" fill="#68bffa"/><ellipse cx="39" cy="49" rx="34" ry="26" fill="#8dd8ff"/><path d="M9 60q36-12 57 5Q32 89 9 60" fill="white"/><path d="M19 45v4m18-4v4m-12 3q4 6 7 0M36 17Q27 1 24 13M42 17Q50 1 53 12"/>',
      bloom:'<path d="M44 36Q43 15 69 6M48 23Q13 25 17 6Q39 1 48 23Z" fill="#8ee19d"/><circle cx="49" cy="53" r="29" fill="#ff788c"/><path d="M36 49v4m23-4v4M43 56q5 9 10 0"/><path d="M29 42q2-7 9-8" stroke="white"/>',
      frost:'<path d="M42 58V80Q49 88 56 80V58Z" fill="#ffc17c"/><path d="M27 29C27 0 71 0 71 29V61Q53 70 27 61Z" fill="#91e9f6"/><path d="M27 42V28C27 0 71 0 71 28V48Q65 59 60 43Q54 35 49 44Q43 53 40 44Q36 36 27 42Z" fill="#ff99c5"/><path d="M39 27v4m21-4v4m-14 3q3 4 7 0"/>',
      express:'<g transform="rotate(-26 50 43)">'+[4,27,50,73].map((x,i)=>'<rect x="'+x+'" y="31" width="23" height="24" rx="6" fill="'+['#9eeff3','#87dbff','#8dbeff','#cbaafa'][i]+'"/><path d="M'+(x+6)+' 41v2m10-2v2m-6 4h2"/>').join('')+'</g><path stroke="#f7c354" d="M14 32l15-9M12 22l8-5M70 66l17-9"/>',
      prism:'<g fill="none" stroke-width="9"><path d="M12 60A38 38 0 0 1 88 60" stroke="#ff7391"/><path d="M21 60A29 29 0 0 1 79 60" stroke="#ffda5e"/><path d="M30 60A20 20 0 0 1 70 60" stroke="#67d8cb"/></g><path d="M18 71C0 72 0 55 11 54Q21 37 31 54C46 54 41 71 34 71ZM71 71C53 72 53 55 64 54Q74 37 84 54C99 54 98 71 87 71Z" fill="white"/>'
    };
    return '<svg viewBox="0 0 100 90" fill="none" stroke="#804539" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+motifs[id]+'</svg>';
  }
  function openSpells(){
    if(!g.modern)return;
    if(g.status==='idle'){openHelp();return}
    if(g.status==='paused'){toast('继续游戏后就能使用魔法');return}
    if(!g.live)return;
    if(render.busy){buffer='magic';return}
    if(!g.ready){toast('能量 '+g.energy+' / '+LIMIT+' · '+(g.party?'派对剩余 '+g.party+' 块':'集星 '+g.starMeter+' / 3'));return}
    const empty=total(g.grid)===0;
    showDialog('spells','wand','挑一个星愿魔法','<div class="choice-grid spells">'+g.choices.map(id=>{
      const wait=empty&&['prism','whale','rain'].includes(id);
      return '<button class="spell-card" data-spell="'+id+'" '+(wait?'disabled':'')+'>'+spellArt(id)+'<b>'+SPELLS[id][0]+'</b><span>'+SPELLS[id][1]+'</span>'+(wait?'<small>棋盘上有团子时可用</small>':'')+'</button>';
    }).join('')+'</div><div class="modal-row"><button class="secondary" id="later">稍后再用</button></div>',true);
    $('#later').onclick=closeDialog;
    $$('.spell-card').forEach(card=>card.onclick=()=>{
      if(g.cast(card.dataset.spell)){closeDialog();update();render.need=true}
    });
  }
  $$('.mode-switch button').forEach(b=>b.onclick=()=>changeMode(b.dataset.mode));
  $('#sound').onclick=()=>{
    if(!pref.music&&!pref.sfx){pref.sfx=true;pref.music=true;pref.muted=false}
    else pref.muted=!pref.muted;
    savePref();applyOptions();audio.unlock();audio.sfx('click');
  };
  let lastPet=-500;
  $('#friend').onclick=()=>{
    const now=performance.now();if(now-lastPet<475)return;
    lastPet=now;render.celebrate();audio.sfx('pet',skins[pref.skin].index);
    if(!pref.motion || !Element.prototype.animate){toast(skins[pref.skin].friend+'陪你玩！');return}
    const box=$('.companion');
    for(let i=0;i<5;i++){
      const h=document.createElement('span');
      h.className='heart-fx';h.innerHTML=svg(i%2?'heart':'spark');
      box.append(h);
      const side=i%2?1:-1,dx=(14+i*8)*side;
      const motion=h.animate([
        {opacity:0,transform:'translate(-50%,0) scale(.35)'},
        {opacity:1,transform:'translate('+dx/2+'%,-70%) scale(1.1)',offset:.27},
        {opacity:0,transform:'translate('+dx*4+'%,-275%) scale(.68) rotate('+side*26+'deg)'}
      ],{delay:i*64,duration:760,easing:'ease-out',fill:'both'});
      motion.onfinish=()=>h.remove();
    }
  };
  $('#settings').onclick=settings;$('#help').onclick=openHelp;$('#pause').onclick=togglePause;
  $('#wardrobe').onclick=openCloset;
  $('#start').onclick=start;$('#resume').onclick=resume;
  $('#home').onclick=()=>askReset(true);$('#restart').onclick=()=>askReset(false);
  el.magic.onclick=openSpells;
  el.hold.onclick=()=>{
    if(g.live)doAction('hold');
    else if(g.status==='idle')toast('开局后，可把当前团子暂存在这里');
    else if(g.status==='paused')toast('继续游戏后可以暂存');
  };
  window.addEventListener('resize',()=>{fit();hud(true)});
  window.visualViewport?.addEventListener('resize',fit);
  window.addEventListener('blur',()=>{resetInput();if(!modal.open)pause(true)});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){pause(true);audio.update(false)}
    else{clock=performance.now();fit()}
  });
  window.addEventListener('pagehide',()=>{pause(true);save()});
  makeSwatches();applyOptions();fit(true);changeSkin(pref.skin);
  requestAnimationFrame(run);
})();
