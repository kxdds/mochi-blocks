/* A tiny sequencer. Music is generated locally after the first user gesture. */
class MochiSound {
  constructor(preferences){
    this.pref=preferences;this.ctx=null;this.bar=0;this.next=0;this.playing=false;this.lastMove=0;this.skin='meadow';
    this.progressions=[
      [[0,4,7,11],[7,11,14,16],[9,12,16,19],[4,7,11,14],[5,9,12,16],[0,4,7,12],[2,5,9,12],[7,11,14,17]],
      [[5,9,12,16],[7,11,14,17],[4,7,11,14],[9,12,16,19],[2,5,9,12],[7,11,14,17],[0,4,7,11],[0,4,9,12]],
      [[9,12,16,19],[5,9,12,16],[0,4,7,12],[7,11,14,19],[9,12,16,19],[2,5,9,12],[5,9,12,16],[7,11,14,17]],
      [[0,4,7,14],[2,5,9,12],[4,7,11,14],[5,9,12,19],[4,7,11,14],[2,5,9,12],[5,9,12,16],[7,12,14,17]],
      [[0,4,7,12],[5,9,12,16],[0,4,7,11],[4,7,11,14],[5,9,12,16],[9,12,16,19],[2,5,9,12],[7,11,14,17]],
      [[0,4,7,12],[9,12,16,19],[2,7,9,14],[7,9,14,19],[4,7,12,16],[9,12,16,19],[2,7,9,14],[0,4,7,12]]
    ];
    this.patterns=[
      [2,-1,1,2,3,-1,2,-1],[1,2,-1,3,2,-1,-1,0],[1,-1,2,1,-1,0,-1,-1],[0,-1,-1,-1,2,-1,1,-1],
      [3,2,-1,1,2,-1,1,0],[1,-1,-1,2,-1,3,-1,2],[2,-1,3,-1,2,-1,0,1],[2,-1,1,-1,0,-1,-1,-1]
    ];
  }
  unlock() {
    if(this.pref.muted) return;
    try {
      const Context=window.AudioContext||window.webkitAudioContext;
      if (!Context) return;
      if(!this.ctx){
        const c=this.ctx=new Context();
        this.bus=c.createGain();this.bus.gain.value=.66;
        this.music=c.createGain();this.music.gain.value=.0001;this.music.connect(this.bus);
        this.bus.connect(c.destination);
        const fx=c.createDelay(.5);fx.delayTime.value=.222;
        const send=c.createGain();send.gain.value=.13;
        this.music.connect(fx);fx.connect(send);send.connect(this.bus);
      }
      if(this.ctx.state==='suspended') this.ctx.resume().catch(()=>{});
    } catch {}
  }
  change(skin) {
    this.skin=skin;
    this.next=0;this.bar=0;
  }
  refresh() {
    const c=this.ctx;if(!c)return;
    this.bus.gain.setTargetAtTime(this.pref.muted ? 0 : .66,c.currentTime,.012);
  }
  tone(note,delay,len,amp,kind='sine',music=false,end=0) {
    const c=this.ctx;if(!c||this.pref.muted)return;
    const t=c.currentTime+Math.max(0,delay),g=c.createGain(),osc=c.createOscillator();
    const hz=440*2**((note-69)/12);
    osc.type=kind;osc.frequency.setValueAtTime(hz,t);
    if(end)osc.frequency.exponentialRampToValueAtTime(hz*2**(end/12),t+len*.78);
    g.gain.setValueAtTime(.0001,t);
    g.gain.linearRampToValueAtTime(amp,t+Math.min(len*.23,music?.02:.009));
    g.gain.exponentialRampToValueAtTime(.0001,t+len);
    osc.connect(g);g.connect(music?this.music:this.bus);
    osc.start(t);osc.stop(t+len+.03);
    osc.onended=()=>{osc.disconnect();g.disconnect()};
  }
  sfx(name,n=0) {
    if(!this.ctx||this.pref.muted||!this.pref.sfx)return;
    const t=this.ctx.currentTime;
    const sequence=(steps,len=.34,gap=.069,vol=.134)=>steps.forEach((v,i)=>{
      this.tone(v,i*gap,len,vol,this.skin==='pixel'?'triangle':'sine');
      this.tone(v+12,i*gap,len*.59,vol*.19);
    });
    switch(name){
      case 'move':
        if(t-this.lastMove>.055){this.tone(67,0,.068,.073,'sine',false,-7);this.lastMove=t}
        break;
      case 'rotate':this.tone(71,0,.106,.101,'sine',false,7);break;
      case 'land':this.tone(54,0,.16,.23,'sine',false,-16);this.tone(70,0,.081,.055,'triangle',false,-20);break;
      case 'hold':sequence([72,67],.23,.066,.105);break;
      case 'clear':sequence([72,76,79,83,84,88,91,96].slice(0,Math.min(8,3+n)),.43,.059);break;
      case 'perfect':case 'level':sequence([72,76,79,81,84,91],.55,.101,.115);break;
      case 'over':sequence([74,72,69,64,60],.66,.145,.14);break;
      case 'party':sequence([72,76,79,84,81,84,88,91],.51,.079,.102);break;
      case 'charged':sequence([81,88,93],.46,.085,.12);break;
      case 'spell':sequence([64,71,76,80,83,92,95],.53,.055,.115);break;
      case 'start':sequence([67,72,76,79,84],.39,.079,.124);break;
      case 'skin':sequence([[76,79,84],[79,83,86],[81,88,93],[74,81,86],[67,72,76],[72,79,81]][MochiArt.skins[this.skin].index],.34,.076);break;
      case 'pause':sequence([76,72],.35,.079,.115);break;
      case 'pet':{
        const k=[79,76,81,74,72,69][n];
        this.tone(k,0,.123,.124,'sine',false,7);
        this.tone(k+4,.094,.17,.141,'sine',false,-2);
        this.tone(k+12,.18,.31,.071,'sine',false,1);break;
      }
      case 'click':this.tone(78,0,.138,.106,'sine',false,3);break;
    }
  }
  update(live,party=false) {
    const c=this.ctx;if(!c||c.state!=='running')return;
    const enabled=live&&this.pref.music&&!this.pref.muted;
    if(this.playing!==enabled){
      this.playing=enabled;
      this.music.gain.setTargetAtTime(enabled?.44:.0001,c.currentTime,.052);
      this.next=c.currentTime+.06;
    }
    if(!enabled)return;
    const conf=MochiArt.skins[this.skin],i=conf.index,step=(party?25:30)/conf.beat;
    if(this.next<c.currentTime-.15)this.next=c.currentTime;
    while(this.next<c.currentTime+.14){
      const delay=Math.max(0,this.next-c.currentTime),bar=(this.bar>>3)%8,p=this.bar%8,phase=(this.bar>>6)%4;
      const chord=this.progressions[i][bar],base=60+[0,2,-2,5,-3,0][i],pixel=i===2;
      const pattern=this.patterns[(bar+2*phase+i*3)%8],melody=pattern[p];
      if(p===0||p===4){
        this.tone(base-24+chord[p?2:0],delay,step*4.1,.185,'sine',true);
        if(i===1||pixel)this.tone(43,delay,.16,.09,'sine',true,-16);
      }
      if((p%2===1&&phase!==3)||p===2){
        const v=chord[[0,1,2,3,2,1,2,1][p]];
        this.tone(base-12+v,delay,step*2.82,.084,pixel?'triangle':'sine',true);
      }
      if(melody>=0&&!(phase===2&&bar%2===1)){
        const pitch=base+chord[melody]+(phase===3&&bar%2?0:12);
        this.tone(pitch,delay,step*(pixel?1.15:i===3?3.9:2.65),pixel?.048:.118,pixel?'square':i===4?'triangle':'sine',true);
        if(!pixel)this.tone(pitch+12,delay,step*1.08,.022,'sine',true);
      }
      this.bar++;this.next+=step;
    }
  }
}
