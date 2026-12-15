const MochiRenderer=(()=>{
  const {H,W,TOP,blocks,bounds,board,clamp,SPELLS}=MochiCore;
  const {tone,block,star,dot,path,rect,mix,gradient,TAU}=MochiArt;
  const ease=t=>1-(1-clamp(t,0,1))**3;
  const demo=board();
  [
    '.........I',
    '.T.....OOI',
    'TTT...LOOI',
    'LLJJ.SLLLI',
    'L.ZJ.SSZZJ',
    'LZZJ.OOSZJ',
    'IIII.OOSJJ'
  ].forEach((s,i,rows)=>demo[H-rows.length+i]=s.split('').map(a=>a==='.'?'':a));
  const moodSeed=[0,0,1,0,3,0,1,0,0,2,0,4,0,1,0,0,3,0,0,0,5];
  const styleIcons={
    meadow:['berry','star','flower'],cream:['heart','star','berry'],pixel:['star','spark','star'],
    ocean:['star','heart','spark'],wool:['flower','heart','flower'],ink:['flower','spark','heart']
  };
  const delays={split:220,party:290,clear:405,perfect:75,level:70};
  const spellTimes={express:770,whale:830,rain:610,frost:620,bloom:705,prism:620};
  class Renderer {
    constructor(canvas,fx,prefs,audio) {
      this.canvas=canvas;this.fx=fx;this.pref=prefs;this.audio=audio;
      this.c=canvas.getContext('2d');this.f=fx.getContext('2d');
      this.plate=document.getElementById('plate');this.friend=document.querySelector('#friend .friend');
      this.bubble=document.getElementById('callout');
      this.skin=prefs.skin;this.reset();
      this.time=0;this.lastDraw=0;this.need=true;
    }
    reset(){
      this.animations=[];this.fragments=[];this.trail=null;this.nudge=null;
      this.fxDirty=true;this.need=true;this.impact=null;
      this.bubble.classList.remove('show');this.bubble.hidden=true;
    }
    get busy(){return this.animations.length>0}
    resize(){
      const dpr=Math.max(1.5,Math.min(3,window.devicePixelRatio||1));
      const box=this.canvas.getBoundingClientRect(),fx=this.fx.getBoundingClientRect();
      const size=Math.max(16,Math.round(box.width*dpr/10));
      this.canvas.width=size*10;this.canvas.height=size*20;
      this.fx.width=Math.round(fx.width*dpr);this.fx.height=Math.round(fx.height*dpr);
      this.c.setTransform(size,0,0,size,0,0);
      this.f.setTransform(box.width*dpr/10,0,0,box.height*dpr/20,(box.x-fx.x)*dpr,(box.y-fx.y)*dpr);
      this.c.lineCap=this.c.lineJoin=this.f.lineCap=this.f.lineJoin='round';
      this.c.imageSmoothingQuality='high';
      this.need=true;
    }
    change(skin){
      this.skin=skin;
      styleIcons[skin].forEach((name,i)=>{
        const elem=document.getElementById('badge-'+['a','b','c'][i]);
        elem.style.color=skin==='ocean'?'#66b4f2':'#ff869e';
        elem.querySelector('use').setAttribute('href','#i-'+name);
      });
      this.need=true;
    }
    talk(text,detail=''){
      const b=this.bubble;b.hidden=false;b.classList.remove('show');b.replaceChildren();
      const t=document.createElement('strong');t.textContent=text;b.append(t);
      if(detail){const s=document.createElement('em');s.textContent=detail;b.append(s)}
      clearTimeout(this.callTimer);
      b.getBoundingClientRect();
      b.classList.add('show');
      this.callTimer=setTimeout(()=>{b.hidden=true;b.classList.remove('show')},960);
      document.getElementById('announcement').textContent=text+' '+detail;
    }
    celebrate(){
      if(!this.pref.motion||!this.friend.animate)return;
      this.friend.animate([
        {transform:'scale(1,1)'},{transform:'scale(1.08,.84)',offset:.18},
        {transform:'translateY(-13%) scale(.93,1.04) rotate(7deg)',offset:.48},
        {transform:'scale(1.04,.95)',offset:.8},{transform:'scale(1,1)'}
      ],{duration:490,easing:'ease-out'});
    }
    spark(x,y,color,n=4,force=1){
      if(!this.pref.motion)return;
      for(let i=0;i<n && this.fragments.length<240;i++){
        const a=(Math.random()-.5)*5.75,dist=(2+Math.random()*4)*force;
        this.fragments.push({x,y,color:i%4===0?'#ffda53':i%4===1?'#fffdf5':color,
          vx:Math.sin(a)*dist,vy:-Math.cos(a)*dist-1.9*force,t:0,dur:.34+Math.random()*.52,
          size:(.055+Math.random()*.15)*force,rot:Math.random()*TAU,k:i%4});
      }
      this.fxDirty=true;
    }
    event(e) {
      this.need=true;
      switch(e.type) {
        case 'speed':
          if(this.pref.motion && e.d>1)this.trail={...e,t:0};
          return;
        case 'land': {
          this.nudge=null;
          this.audio.sfx('land');
          const y=bounds(e.cells)[3];
          for(const [x,yy,t] of e.cells) if(yy>=y-1)this.spark(x+.5,yy-TOP+.87,tone(this.skin,t[0]),4,.82);
          this.impact={t:0,cells:e.cells};
          if(this.pref.motion&&this.plate.animate){
            this.plate.animate([{transform:'translateY(0)'},{transform:'translateY(0.29rem)'},{transform:'translateY(0)'}],{duration:132});
          }
          return;
        }
        case 'move':case 'rotate':
          this.nudge={t:0,x:e.dx,y:e.dy,turn:e.type==='rotate'};
          this.audio.sfx(e.type);return;
        case 'hold':this.nudge=null;this.audio.sfx(e.type);return;
        case 'party':case 'split':case 'clear':case 'spell':case 'perfect':case 'level':
          this.animations.push({e,ms:0,run:false,duration:spellTimes[e.spell]||delays[e.type]});
          return;
        case 'spin':this.talk('旋转加分','+'+e.gain);return;
        case 'charged':this.audio.sfx('charged');this.celebrate();return;
        default:this.audio.sfx(e.type);
      }
    }
    begin(e) {
      if(e.type==='clear'){
        const n=e.lines.length;
        const name=e.depth>1?e.depth+' 连锁！':e.spin?'旋转消除！':e.style==='star'?'星星连爆！':
          e.style==='bloom'?'樱桃开花！':e.style==='whale'?'一口吃掉！':e.style==='prism'?'彩虹泡泡！':
          ['','消除！','双消！','三消！','四消！'][n]||n+' 行大消除！';
        this.talk(name,'+'+e.gain+(e.combo>0&&n?'  ·  '+(e.combo+1)+' 连击':''));
        this.audio.sfx('clear',n+e.stars+Math.max(0,e.depth-1));
        this.celebrate();
        for(const [x,y,t] of e.cells)this.spark(x+.5,y-TOP+.5,tone(this.skin,t[0]),6,1.1);
      }else if(e.type==='spell'){
        this.talk(SPELLS[e.spell][0]);this.celebrate();this.audio.sfx('spell');
        for(let i=0;i<10;i++)this.spark(i+.5,8,tone(this.skin,'ZSTIOLJ'[i%7]),5);
      }else if(e.type==='party'){
        this.talk('星愿派对！',e.count+' 块自动填空');
        this.audio.sfx('party');this.celebrate();
        for(let i=0;i<9;i++)this.spark(i+1,6,tone(this.skin,'IJLOSTZ'[i%7]),12,1.5);
      }else if(e.type==='perfect'){
        this.talk('全清啦！');this.audio.sfx('perfect');this.celebrate();
        for(let i=0;i<10;i++)this.spark(i+.5,12,tone(this.skin,'IJLOSTZ'[i%7]),12,1.75);
      }else if(e.type==='level'){
        this.talk('升到 '+e.level+' 级！');
        this.audio.sfx('level');this.celebrate();
      }
    }
    step(dt){
      this.time+=dt;
      const a=this.animations[0];
      if (a) {
        if(!a.run){this.begin(a.e);a.run=true}
        a.ms+=dt;
        if(a.ms>=a.duration || !this.pref.motion)this.animations.shift();
        this.need=true;
      }
      for(const key of ['trail','impact','nudge'])if(this[key]){
        this[key].t+=dt;
        if(this[key].t>(key==='trail'?175:key==='impact'?139:85))this[key]=null;
        this.need=true;
      }
      if(this.fragments.length){
        const interval=dt/1000;
        for (const f of this.fragments) {
          f.t+=interval;f.x+=f.vx*interval;f.y+=f.vy*interval;f.vy+=14*interval;
        }
        this.fragments=this.fragments.filter(f=>f.t<f.dur);this.fxDirty=true;
      }
    }
    drawEffects(){
      if(!this.fxDirty)return;
      const c=this.f;c.clearRect(-5,-4,20,29);
      for(const f of this.fragments){
        const t=f.t/f.dur,r=f.size*(1-t*.63);
        c.globalAlpha=Math.min(1,(1-t)*3);
        if(this.skin==='pixel'){c.fillStyle=f.color;c.fillRect(f.x-r,f.y-r,r*2,r*2)}
        else if(this.skin==='ocean'||f.k===1)dot(c,f.x,f.y,r,r,f.color+'91',f.color,.024);
        else if(f.k===0)star(c,f.x,f.y,r*1.67,f.color,'#ed935d',.024,5,f.rot+t*5);
        else if(f.k===2)star(c,f.x,f.y,r*1.6,f.color,'#fffcf1',.025,4,f.rot+t*4);
        else {c.save();c.translate(f.x,f.y);c.rotate(f.rot+t*7);rect(c,-r/2,-r,r,r*2,.034,f.color);c.restore()}
      }
      c.globalAlpha=1;this.fxDirty=false;
    }
    drawCell(x,y,t,ear,mood,sz=1,offset=0,yaw=.26) {
      if(!t||y<-1.2)return;
      const c=this.c;
      const seed=Math.abs(Math.floor(x*11+y*5+t.charCodeAt(0)*13));
      if(mood==null)mood=moodSeed[seed%moodSeed.length];
      if(this.pref.motion && (this.time+seed*757)%4100<117 && mood!==1)mood=4;
      block(c,this.skin,t,x+(1-sz)/2,y+1-sz+offset,sz,ear,mood,yaw);
    }
    field(map,visible){
      for(let y=TOP;y<H;y++)for(let x=0;x<W;x++) {
        const code=map[y][x];if(!code||(visible&&!visible(x,y)))continue;
        const ear=!map[y-1][x] && ((x+y)%2===1 || code[0]==='T');
        const hit=this.pref.motion && this.impact && this.impact.cells.some(a=>a[0]===x&&a[1]===y);
        const shrink=hit?.11*Math.sin(Math.PI*this.impact.t/140):0;
        this.drawCell(x,y-TOP,code,ear,hit?5:null,1-shrink);
      }
    }
    ghost(cells) {
      const c=this.c,pixel=this.skin==='pixel',kind=cells[0][2][0];
      const col=tone(this.skin,kind);
      c.save();c.setLineDash(pixel?[.15,.12]:[.125,.098]);
      for(const [x,y] of cells) {
        if(y<TOP)continue;
        rect(c,x+.068,y-TOP+.068,.864,.864,pixel?.04:.193,col+(pixel?'44':'36'),mix(col,pixel?'#ffffff':'#984858',pixel?.28:.18),.051);
      }
      c.restore();
    }
    active(g,idle){
      const c=this.c,tm=this.time,motion=this.pref.motion;
      const p=idle?{kind:'T',x:3,y:TOP+3,r:0,star:g.modern?2:-1}:g.current;
      if(!p)return;
      const a=blocks(p),[l,top,r,base]=bounds(a);
      let sx=0,sy=0;
      if(idle){
        sy=motion?Math.sin(tm*.00255)*.125:0;
        if(this.pref.ghost) {
          let d=0;
          while(a.every(([x,y])=>y+d+1<H&&!demo[y+d+1][x]))d++;
          this.ghost(a.map(([x,y,k])=>[x,y+d,k]));
        }
        c.save();
        const c1=this.skin==='pixel'?'#fff4be':'#ffca5d';
        for(const [x,y,j] of [[2.37,3.91,0],[6.72,3.13,1],[6.29,5.61,2],[3.05,2.12,3]]) {
          const pi=motion?Math.sin(tm*.0031+j*4):0;
          star(c,x,y+pi*.08,.19+pi*.048,j===3?'#ffa2b7':c1,j===3?'#e4877b':'#e69d44',.024,4);
        }
        const line=tone(this.skin,'T')+'b8';
        for(const [x,y,ln] of [[3.56,3.09,.53],[4.55,1.68,.61],[5.39,2.81,.73]]){
          path(c,'M'+x+' '+(y+sy)+'v'+ln,null,line,.086);
          dot(c,x,y+sy-.21,.045,.045,line);
        }
        c.restore();
      }else{
        const d=g.distance();
        if(this.pref.ghost && (d>0||g.party))this.ghost(g.landing());
        if(motion&&this.nudge){
          sx=-this.nudge.x*(1-ease(this.nudge.t/83))*.9;
          sy=-this.nudge.y*(1-ease(this.nudge.t/83))*.72;
        }
      }
      const bx=(l+r+1)*.5,by=(top+base+1)*.5-TOP;
      c.save();c.translate(sx,sy);
      const turn=!idle && this.nudge?.turn;
      if(motion&&turn){
        const t=1-ease(this.nudge.t/85);
        c.translate(bx,by);c.rotate(-.21*t);c.scale(1+t*.056,1-t*.058);c.translate(-bx,-by);
      }
      if(motion&&g.lock>0&&!idle && !g.distance()){
        const h=base-TOP+1;c.translate(0,h);c.scale(1,1-.041*Math.min(1,g.lock/500));c.translate(0,-h);
      }
      let yaw=.26;
      if(motion && this.skin==='cream'){
        if(idle) yaw=[.17,.22,.26,.31,.36][Math.round(2+Math.sin(tm*.00174)*2)];
        else if(turn)yaw=this.nudge.t<39?.36:.31;
        else if(this.nudge)yaw=this.nudge.x<0?.17:.36;
      }
      if(idle || (!g.lock && g.distance()>0)) {
        c.fillStyle='#94425d23';
        for(const [x,y] of a)rect(c,x+.05,y-TOP+.15,.92,.91,.23,'#85384d20');
      }
      a.forEach(([x,y,t],i)=>{
        const ear=!a.some(([xx,yy])=>xx===x&&yy===y-1)&&i%2===0;
        const mood=idle?[0,1,0,3][i]:[0,3,1,0][i];
        this.drawCell(x,y-TOP,t,ear,mood,1,0,yaw);
        if(g.party && !idle && motion){
          const ang=tm*.003+i*2.5;
          star(c,x+.5+Math.cos(ang)*.65,y-TOP+.49+Math.sin(ang)*.64,.145,'#ffe557','#b85742',.023,4);
        }
        if(t[1]==='*'&&motion && Math.sin(tm*.006)>.36)star(c,x+.89,y-TOP+.12,.13,'#fff',null,0,4);
      });
      c.restore();
    }
    swipe() {
      const trail=this.trail;if(!trail)return;
      const c=this.c,t=trail.t/175;
      c.save();c.globalAlpha=Math.max(0,(1-t)*.55);
      for (const [x,y,v] of trail.from){
        const end=y-TOP+trail.d+.62,start=end-trail.d*(1-t);
        const col=tone(this.skin,v[0]);
        rect(c,x+.13,start,.74,end-start,.09,gradient(c,start,end,col+'00',col+'99',col));
        rect(c,x+.39,start,.13,end-start,.05,'#ffffff99');
      }
      c.restore();
    }
    clearing(e,t){
      const c=this.c,moves=e.moves;
      const a=clamp(t/.52,0,1),fall=clamp((t-.5)/.48,0,1);
      for (const [x,y,v,dy] of moves) {
        this.drawCell(x,y-TOP+dy*fall*fall,v,false,null);
      }
      if(e.style==='bloom'){
        const center=e.cells.find(p=>p[2]==='B')||e.cells[0];
        if(center){
          for(let i=0;i<12;i++){
            const angle=TAU*i/12,d=(2+i%2)*ease(t);
            this.flower(center[0]+.5+Math.cos(angle)*d,center[1]-TOP+.5+Math.sin(angle)*d,.43*Math.sin(t*Math.PI),t*7+i);
          }
        }
      }
      if(a<1 && e.style!=='whale'){
        for(const [x,y,v] of e.cells){
          c.save();
          const scale=1-Math.max(0,a-.28)/.72;
          c.globalAlpha=clamp(scale*2,0,1);
          c.translate(x+.5,y-TOP+.5-(e.style==='prism'?a*a*1.8:0));
          c.rotate(((x+y)%2-.5)*a*.9);
          c.scale(scale,scale);
          if(e.style==='prism'){
            dot(c,0,0,.64,.64,'#a1f7ff9b','#70bbec',.042);
            dot(c,-.25,-.37,.119,.078,'#ffffff');
          }
          block(c,this.skin,v,-.5,-.5,1,false,5);
          c.restore();
        }
        for(const y of e.lines) {
          const sy=y-TOP;
          c.save();c.globalAlpha=Math.sin(a*Math.PI);
          rect(c,-.1,sy+a*.35,10.2,1-a*.7,.13,gradient(c,sy,sy+1,'#ffec61','#ffffff','#fff197'));
          c.restore();
        }
      }
    }
    snow(x,y,r,a) {
      const c=this.c;
      c.save();c.translate(x,y);c.rotate(a);c.scale(r,r);
      for(let i=0;i<6;i++){
        c.rotate(TAU/6);
        path(c,'M0 0V-1M-.27 -.83L0 -.58 .27 -.83',null,'#63baf1',.215);
        path(c,'M0 0V-1M-.27 -.83L0 -.58 .27 -.83',null,'#edffff',.122);
      }
      dot(c,0,0,.17,.17,'white');c.restore();
    }
    flower(x,y,r,angle) {
      const c=this.c;
      c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);
      for (let i=0;i<5;i++) {
        c.rotate(TAU/5);dot(c,0,-.57,.39,.52,'#ffb8d0','#eb6286',.058);
        dot(c,.08,-.79,.12,.16,'#fff3ea');
      }
      dot(c,0,0,.38,.38,'#ffdc48','#ef8a42',.075);c.restore();
    }
    train(t) {
      const c=this.c;
      const front=20*t-1.65,trail=front-5.5;
      c.save();c.globalAlpha=.74;
      for(let i=0;i<4;i++){
        rect(c,trail-8,11.43+i*.23,8,.21,.08,gradient(c,11.5,12.7,'#ffd07c','#fff377','#71eec9','#84beff'));
      }
      c.restore();
      for(let i=0;i<4;i++){
        const x=front-i*1.49,y=11.45+.34*Math.sin(t*TAU*1.6-i*.52);
        const body=1.39;
        c.save();c.translate(x,y);
        rect(c,-.86,.35,1.74,.45,.12,'#4873a5','#44426c',.074);
        for(const w of [-.46,.46]){
          dot(c,w,.82,.242,.242,'#ffba57','#713d4a',.069);
          dot(c,w+.1*Math.cos(t*38),.82+.1*Math.sin(t*38),.054,.054,'#fff4d2');
        }
        block(c,this.skin,'I',-body/2,-body/2,body,false,[1,0,3,1][i]);
        if(i===0){
          rect(c,-.77,-.75,1.54,.26,.12,'#ff748b','#923952',.065);
          rect(c,-.48,-1.03,.96,.31,.13,'#ffcc6a','#923952',.06);
          star(c,.05,-.93,.35,'#ffed77','#943a3c',.06);
        } else star(c,.4,-.58,.32,'#ffe75d','#994c20',.057,5,.2);
        c.restore();
      }
      for(let i=0;i<7;i++){
        const x=front-.55-i*.6,y=10.29-Math.sin(t*5+i)*.19-i*.27;
        dot(c,x,y,.17+i*.03,.15+i*.028,'#ffffffdb','#9dd6f0',.043);
      }
    }
    whale(e,t) {
      const c=this.c,x=14-t*18;
      c.save();c.translate(x,Math.min(18.2,e.top-TOP+1.41)+.22*Math.sin(t*11));
      c.rotate(Math.sin(t*14)*.12);c.scale(.044,.044);
      for(let i=0;i<6;i++) {
        const r=3+((i+2)%3)*2;
        dot(c,83+i*9,-(i%3)*19+13*Math.sin(t*11-i),r,r,'#c8f6ffba','#78c5ec',1.5);
      }
      c.save();c.translate(34,8);c.rotate(Math.sin(t*18)*.28);c.translate(-34,-8);
      path(c,'M25 0 Q53 4 58 -14 Q61 -38 78 -29 Q75 -15 65 -11 Q92 -16 86 0 Q72 15 61 5 Q52 29 6 29Z','#6fc5fa','#3b5b95',3);
      c.restore();
      dot(c,0,0,48,38,gradient(c,-37,39,'#b4eaff','#59b7fc','#5195ef'),'#3b5b95',3);
      path(c,'M-43 14 Q-17 -2 36 21 Q15 46 -23 32Q-38 27 -43 14','#fffbf6');
      path(c,'M-32 -22Q-26 -28 -16 -29',null,'#e9ffff',4.8);
      dot(c,-26,-6,5,6,'#332a51');dot(c,-27,-8,1.8,1.8,'white');dot(c,-17,4,7,3.8,'#ff91b4');
      dot(c,17,10,14,7,'#63aefb','#3b5b95',2,.55+.22*Math.sin(t*19));
      c.save();c.translate(-40,8);c.scale(1,.64+.34*Math.sin(t*TAU*5));
      path(c,'M-9 -6Q-1 -2 8 -5Q7 12 -1 12Q-8 10 -9 -6Z','#602e48','#3b384b',2);
      dot(c,0,7.6,4.5,2.9,'#ff96aa');c.restore();
      star(c,6,-31,13,'#ffdc56','#975025',2);
      dot(c,3,-34,2,2,'#fff2ab');
      c.restore();
    }
    magic(e,t){
      const c=this.c;
      if(e.spell==='whale'){
        const mouth=12.5-18*t;
        this.field(e.before,(x,y)=>y>e.top+2||x<mouth);
        this.whale(e,t);
        return;
      }
      this.field(e.before);
      if(e.spell==='rain'){
        for(const [x,y] of e.fill){
          const pt=clamp((t-(x%4)*.035)*1.16,0,1),ey=y-TOP+.5;
          const h=-1+(ey+1)*pt*pt;
          const g=gradient(c,h-5,h,'#ffd76100','#ffe578','#ff8f84');
          rect(c,x+.29,h-5,.42,5,.21,g);
          star(c,x+.5,h,.57,'#ffed61','#d47736',.055,5,t*TAU);
        }
      }else if(e.spell==='express'){
        this.train(t);
      }else if(e.spell==='frost'){
        c.save();c.globalAlpha=.72*Math.sin(t*Math.PI);
        c.fillStyle=gradient(c,0,20,'#f2ffffa6','#8edfff9b','#52ceffdf');c.fillRect(0,0,W,20);c.restore();
        for(let i=0;i<32;i++){
          const phase=(i*37%100)/100;
          this.snow((i*.713)%10+Math.sin(t*5+i)*.52,-2+phase*20+t*4,(.21+.53*phase)*Math.sin(t*Math.PI),t*4+i*.84);
        }
      }else if(e.spell==='bloom'){
        c.save();c.globalAlpha=Math.min(1,Math.sin(t*Math.PI)*2);
        for(let i=0;i<17;i++){
          const r=2+(i%5)*1.61,a=t*4+i*2.39;
          this.flower(5+r*Math.cos(a),10+1.33*r*Math.sin(a),.25+.11*(i%4),t*6-i);
        }
        for(let i=0;i<3;i++){
          const s=1.7+.6*Math.sin(Math.PI*t),x=2.6+i*2.42,y=11.6+Math.sin(2*TAU*t-i*1.6)*.66;
          block(c,this.skin,'B',x-s/2,y-s/2,s);
        }
        c.restore();
      }else{
        c.save();c.globalAlpha=Math.min(1,Math.sin(t*Math.PI)*2);
        for(let i=0;i<7;i++){
          const y=t*24-1-i*.47;
          const col=tone(this.skin,'TLOSIJZ'[i]);
          c.beginPath();c.moveTo(-1,y);c.bezierCurveTo(2,y-3.4,8,y-3.4,11,y);c.strokeStyle=col;c.lineWidth=.5;c.stroke();
          star(c,1+1.32*i,y-2,.25,'#fff',null,0,4);
        }
        for(let j=0;j<18;j++){
          const r=.14+(j%5)*.075,x=(j*3.73)%10,y=20-((t*10+j*1.3)%21);
          dot(c,x,y,r,r,'#ffffff77','#80c8ee',.036);dot(c,x-r*.3,y-r*.36,r*.15,r*.15,'white');
        }
        c.restore();
      }
    }
    draw(g,now,forced=false) {
      if(!forced && !this.need && (now-this.lastDraw<45 || !this.pref.motion))return;
      this.lastDraw=now;this.need=false;
      const c=this.c;
      c.clearRect(-1,-1,12,22);
      const a=this.animations[0];
      if(g.status==='idle'){
        this.field(demo);this.active(g,true);
      }else if(a && a.e.type==='clear')this.clearing(a.e,a.ms/a.duration);
      else if(a && a.e.type==='spell')this.magic(a.e,a.ms/a.duration);
      else if(a && a.e.type==='split'){
        const u=a.ms/a.duration;
        for(const [x,y,v,dy] of a.e.moves){
          const sy=y-TOP+dy*u*u;
          this.drawCell(x,sy,v,false,dy?1:null,1-(dy?.12*Math.sin(u*Math.PI):0));
          if(dy)star(c,x+.68,sy-.21,.18,'#ffe557','#ba6648',.026,4);
        }
      }
      else{
        this.field(g.grid);
        this.swipe();
        this.active(g,false);
      }
      this.drawEffects();
    }
  }
  return Renderer;
})();
