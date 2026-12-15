/* 团子方块 · 浏览器和测试共用的规则。坐标包含顶部两行缓冲区。 */
const MochiCore = (() => {
  'use strict';
  const W = 10, H = 22, TOP = 2, LIMIT = 10;
  const TYPES = ['I','J','L','O','S','T','Z'];
  const FORMS = {
    I: [[0,1],[1,1],[2,1],[3,1]], O: [[0,0],[1,0],[0,1],[1,1]],
    J: [[0,0],[0,1],[1,1],[2,1]], L: [[2,0],[0,1],[1,1],[2,1]],
    S: [[1,0],[2,0],[0,1],[1,1]], T: [[1,0],[0,1],[1,1],[2,1]],
    Z: [[0,0],[1,0],[1,1],[2,1]], B: [[0,0]]
  };
  const SPELLS = {
    rain:    ['流星糖雨','用星星填满最下面两行，立即消除。','meteor'],
    whale:   ['鲸鲸开饭','小鲸鱼游过棋盘，吃掉最上面三层。','whale'],
    bloom:   ['樱桃派对','当前和接下来两块变成小樱桃，落地时炸开一片花。','cherry'],
    frost:   ['冰淇淋时光','六块内停止自动下落，得分变为三倍。','ice'],
    express: ['极光列车','当前和接下来三块变成带星星的长条。','train'],
    prism:   ['彩虹泡泡','把数量最多的两种颜色变成泡泡，一起飘走。','rainbow']
  };
  const ROT = {};
  for (const [key,base] of Object.entries(FORMS)) {
    ROT[key] = [base];
    for (let i=1;i<4;i++) {
      ROT[key].push(key==='O'||key==='B' ? base :
        ROT[key][i-1].map(([x,y])=>[(key==='I'?3:2)-y,x]));
    }
  }
  // Kick offsets in screen coordinates, keyed by starting and ending orientation.
  const NORMAL = {
    '01': [[-1,0],[-1,-1],[0,2],[-1,2]], '10': [[1,0],[1,1],[0,-2],[1,-2]],
    '12': [[1,0],[1,1],[0,-2],[1,-2]], '21': [[-1,0],[-1,-1],[0,2],[-1,2]],
    '23': [[1,0],[1,-1],[0,2],[1,2]], '32': [[-1,0],[-1,1],[0,-2],[-1,-2]],
    '30': [[-1,0],[-1,1],[0,-2],[-1,-2]], '03': [[1,0],[1,-1],[0,2],[1,2]]
  };
  const BAR = {
    '01': [[-2,0],[1,0],[-2,1],[1,-2]], '10': [[2,0],[-1,0],[2,-1],[-1,2]],
    '12': [[-1,0],[2,0],[-1,-2],[2,1]], '21': [[1,0],[-2,0],[1,2],[-2,-1]],
    '23': [[2,0],[-1,0],[2,-1],[-1,2]], '32': [[-2,0],[1,0],[-2,1],[1,-2]],
    '30': [[1,0],[-2,0],[1,2],[-2,-1]], '03': [[-1,0],[2,0],[-1,-2],[2,1]]
  };
  const row = () => Array(W).fill('');
  const board = () => Array.from({length:H}, row);
  const shape = (kind,r=0) => ROT[kind][r];
  const blocks = p => shape(p.kind,p.r).map(([x,y],i)=>[x+p.x,y+p.y,p.kind+(i===p.star?'*':'')]);
  const info = (kind,star=-1) => ({kind,star});
  const bounds = a => {
    const xx=a.map(b=>b[0]), yy=a.map(b=>b[1]);
    return [Math.min(...xx),Math.min(...yy),Math.max(...xx),Math.max(...yy)];
  };
  const clamp = (a,b,c) => Math.max(b,Math.min(c,a));
  const copy = map => map.map(line=>line.slice());
  const total = grid => grid.reduce((n,line)=>n+line.filter(Boolean).length,0);
  class Game {
    constructor(mode='classic',seed=(Math.random()*0xffffffff)>>>0) {
      this.mode=mode;
      this.seed=seed||27;
      this.status='idle';
      this.grid=board();
      this.score=0;
      this.lines=0;
      this.level=1;
      this.placed=0;
      this.multis=0;
      this.combos=0;
      this.combo=-1;
      this.b2b=false;
      this.peakChain=0;
      this.bonusStars=0;
      this.starMeter=0;
      this.party=0;
      this.elapsed=0;
      this.generated=0;
      this.current=null;
      this.queue=[];
      this.held=null;
      this.usedHold=false;
      this.energy=this.modern?6:0;
      this.frozen=0;
      this.magicCount=0;
      this.choices=[];
      this.fall=0;
      this.lock=0;
      this.resets=0;
      this.lastTurn=false;
      this.events=[];
    }
    get modern() {return this.mode==='modern'}
    get live() {return this.status==='playing'}
    get ready() {return this.modern && this.energy===LIMIT}
    get speed() {return Math.max(55,Math.round(930*Math.pow(.86,this.level-1)))}
    rand() {
      let n=this.seed;
      n^=n<<13; n^=n>>>17; n^=n<<5;
      this.seed=n>>>0;
      return this.seed/4294967296;
    }
    shuffle(a) {
      for (let i=a.length-1;i>0;i--) {
        const j=Math.floor(this.rand()*(i+1));
        [a[i],a[j]]=[a[j],a[i]];
      }
      return a;
    }
    refill() {
      while (this.queue.length<7) {
        for (const kind of this.shuffle(TYPES.slice())) {
          const star=this.modern && (++this.generated%3===2) ? Math.floor(this.rand()*4) : -1;
          this.queue.push(info(kind,star));
        }
      }
    }
    start() {
      if (this.status!=='idle') return;
      this.status='playing';
      this.spawn();
      this.emit('start');
    }
    emit(type,data={}) {this.events.push({type,...data})}
    drain() {return this.events.splice(0)}
    spawn(piece=null) {
      this.refill();
      const p=piece||this.queue.shift();
      const w=p.kind==='O'||p.kind==='B'?4:3;
      this.current={...p,x:w,y:p.kind==='I'?TOP-1:TOP,r:0};
      this.fall=this.lock=this.resets=0;
      this.lastTurn=false;
      if (!this.fits(this.current)) this.finish();
    }
    finish() {
      this.current=null;
      this.status='over';
      this.emit('over');
    }
    fits(p,dx=0,dy=0,r=p.r) {
      const x=p.x+dx, y=p.y+dy;
      return shape(p.kind,r).every(([a,b])=>x+a>=0 && x+a<W && y+b>=0 && y+b<H && !this.grid[y+b][x+a]);
    }
    distance() {
      let d=0; const p=this.current;
      while (p && this.fits(p,0,d+1)) d++;
      return d;
    }
    hold() {
      if (!this.live || this.usedHold || this.current.kind==='B') return false;
      const prev=this.held;
      this.held=info(this.current.kind,this.current.star);
      this.usedHold=true;
      this.emit('hold');
      this.spawn(prev);
      return true;
    }
    adjust(dx,dy,rotation,isTurn) {
      const p=this.current;
      if (!this.fits(p,dx,dy,rotation)) return false;
      if (!this.fits(p,0,1) && this.resets<15) {
        this.lock=0;
        this.resets++;
      }
      p.x+=dx; p.y+=dy; p.r=rotation;
      this.lastTurn=isTurn;
      this.emit(isTurn?'rotate':'move',{dx,dy});
      return true;
    }
    move(dir) {
      return this.live && Math.abs(dir)===1 && this.adjust(dir,0,this.current.r,false);
    }
    rotate(dir=1) {
      if (!this.live || Math.abs(dir)!==1) return false;
      const p=this.current;
      if (p.kind==='O'||p.kind==='B') return this.adjust(0,0,(p.r+dir+4)%4,true);
      const r=(p.r+dir+4)%4;
      const kicks=(p.kind==='I'?BAR:NORMAL)[''+p.r+r];
      return [[0,0],...kicks].some(([x,y])=>this.adjust(x,y,r,true));
    }
    down(manual=true) {
      if (!this.live || !this.fits(this.current,0,1)) return false;
      this.current.y++;
      this.fall=0;
      this.lastTurn=false;
      if (manual) this.score+=this.frozen?3:1;
      return true;
    }
    hard() {
      if (!this.live) return;
      const d=this.distance();
      if (d>0) {
        this.emit('speed',{from:blocks(this.current),d});
        this.score+=d*(this.frozen?6:2);
        this.lastTurn=false;
        this.current.y+=d;
      }
      this.place();
    }
    advance(ms,soft=false) {
      if (!this.live) return;
      this.elapsed+=ms;
      const interval=soft?Math.min(32,this.speed):this.speed;
      if (!this.frozen || soft) {
        this.fall+=ms;
        while (this.fall>=interval) {
          const remain=this.fall-interval;
          if (!this.down(soft)) {this.fall=0;break}
          this.fall=remain;
        }
      }
      if (!this.fits(this.current,0,1) && (!this.frozen || soft)) {
        this.lock+=ms;
        if (this.lock>=480) this.place();
      }
    }
    spin() {
      const p=this.current;
      if (!this.lastTurn || p.kind!=='T') return false;
      let cnt=0;
      for (let x of [p.x,p.x+2]) for (let y of [p.y,p.y+2])
        if (x<0||x>=W||y<0||y>=H||this.grid[y][x]) cnt++;
      return cnt>=3;
    }
    // 星愿派对时，一个团子的每一小格都会独立下落。预览也遵循同一规则。
    landing() {
      if (!this.current) return [];
      const cells=blocks(this.current),dd=this.distance();
      if (!this.party || this.current.kind==='B')
        return cells.map(([x,y,k])=>[x,y+dd,k]);
      const empty=this.grid[0].map((_,x)=>H-this.grid.reduce((sum,r)=>sum+Number(!!r[x]),0));
      return cells.sort((a,b)=>b[1]-a[1]).map(([x,,k])=>[x,--empty[x],k]);
    }
    settle(){
      const moves=[],grid=this.grid;
      for(let x=0;x<W;x++) {
        let dst=H-1;
        for(let y=H-1;y>=0;y--) if(grid[y][x]) {
          moves.push([x,y,grid[y][x],dst-y]);
          grid[dst--][x]=grid[y][x];
        }
        while(dst>=0) grid[dst--][x]='';
      }
      return moves;
    }
    partyReward(previous,alreadyActive){
      // Chain rewards can still score during the five turns, but never stack
      // extra turns. Start the next set of stars when this party ends.
      if(alreadyActive||!this.modern)return;
      this.starMeter+=this.bonusStars-previous;
      if (this.starMeter>=3) {
        this.party=5;
        this.starMeter=0;
        this.emit('party',{count:this.party});
      }
    }
    place() {
      const p=this.current, spin=this.spin(), cells=blocks(p),prev=this.bonusStars;
      const dancing=this.party>0;
      cells.forEach(([x,y,t])=>this.grid[y][x]=t);
      this.placed++; this.usedHold=false;
      this.emit('land',{cells});
      this.current=null;
      if (this.modern) this.charge(1);
      if(this.party>0) {
        this.party--;
        if(p.kind!=='B'){
          const moves=this.settle();
          if(moves.some(m=>m[3])) this.emit('split',{moves});
        }
      }
      if (p.kind==='B') {
        const hit=[];
        for (let y=0;y<H;y++) for (let x=0;x<W;x++) {
          if (this.grid[y][x] && Math.abs(x-p.x)+Math.abs(y-p.y)<=2) hit.push([x,y]);
        }
        this.erase([],hit,'bloom',0,false);
      }
      this.resolve(spin);
      this.partyReward(prev,dancing);
      if (this.frozen>0) this.frozen--;
      for (let y=0;y<TOP;y++) if (this.grid[y].some(Boolean)) return this.finish();
      this.spawn();
    }
    resolve(spin=false,magic=false) {
      let depth=0;
      const wasLevel=this.level;
      while (true) {
        const full=[];
        this.grid.forEach((line,i)=>{if (line.every(Boolean)) full.push(i)});
        if (!full.length) break;
        depth++;
        if (depth===1) this.combo++;
        this.peakChain=Math.max(this.peakChain,depth);
        this.combos=Math.max(this.combos,this.combo+1);
        const colors=new Set();
        if (this.modern) {
          for (const y of full) for (const v of this.grid[y]) if (v[1]==='*') colors.add(v[0]);
        }
        const extra=[];
        if (colors.size) {
          for (let y=0;y<H;y++) if (!full.includes(y)) {
            this.grid[y].forEach((v,x)=>{if (v && colors.has(v[0])) extra.push([x,y])});
          }
        }
        this.erase(full,extra,colors.size?'star':'line',depth,spin && depth===1,magic);
        if (!this.modern) break;
      }
      if (!depth && !magic) {
        this.combo=-1;
        if (spin) {
          const gain=400*this.level*(this.frozen?3:1);
          this.score+=gain;
          this.emit('spin',{gain});
        }
      }
      if (depth && !total(this.grid)) {
        this.score+=1500*this.level*(this.frozen?3:1);
        this.emit('perfect');
      }
      if (this.level>wasLevel) this.emit('level',{level:this.level});
    }
    erase(lines,extra,style,depth,spin,magic=false) {
      const n=lines.length, grid=this.grid, cells=[];
      let stars=0;
      const take=(x,y)=>{
        if (!grid[y][x]) return;
        if (grid[y][x][1]==='*') stars++;
        cells.push([x,y,grid[y][x]]);
        grid[y][x]='';
      };
      for (const y of lines) for (let x=0;x<W;x++) take(x,y);
      for (const [x,y] of extra) take(x,y);
      const moves=this.modern?this.settle():[];
      if (!this.modern) {
        const keep=grid.filter((_,y)=>!lines.includes(y));
        grid.forEach((line,y)=>{
          const d=lines.filter(i=>i>y).length;
          line.forEach((v,x)=>{if (v) moves.push([x,y,v,d])});
        });
        this.grid=Array.from({length:n},row).concat(keep);
      }
      const big=n>=4||spin;
      const base=spin ? [400,800,1200,1600][Math.min(3,n)] : [0,100,300,500,800][Math.min(n,4)]+Math.max(0,n-4)*300;
      let gain=base*(this.b2b && big?1.5:1)+extra.length*18+stars*120;
      if (n>0) {
        this.b2b=big;
        gain+=Math.max(0,this.combo)*50;
        if (n>=4) this.multis++;
      }
      gain=Math.round(gain*this.level*Math.max(1,depth)*(this.frozen?3:1));
      this.score+=gain;
      this.lines+=n;
      this.bonusStars+=stars;
      this.level=Math.min(20,1+Math.floor(this.lines/10));
      if (this.modern && !magic) this.charge(n+stars);
      this.emit('clear',{cells,moves,lines,style,depth,spin,gain,combo:this.combo,stars});
    }
    charge(value) {
      const prev=this.ready;
      this.energy=Math.min(LIMIT,this.energy+value);
      if (this.ready && !prev) {
        this.choices=this.shuffle(Object.keys(SPELLS)).slice(0,3);
        this.emit('charged');
      }
    }
    cast(spell) {
      if (!this.live || !this.ready || !this.choices.includes(spell)) return false;
      const grid=this.grid, colors={}, rows=[], hit=[],previous=this.bonusStars;
      grid.forEach((line,y)=>{
        if (line.some(Boolean)) rows.push(y);
        for (const v of line) if (v) colors[v[0]]=(colors[v[0]]||0)+1;
      });
      if (!rows.length && ['rain','whale','prism'].includes(spell)) return false;
      this.magicCount++;
      this.energy=0;
      this.choices=[];
      this.emit('spell',{spell,before:copy(grid),top:rows[0]??H-1});
      if (spell==='frost') {
        this.frozen=6; this.fall=this.lock=0;
      } else if (spell==='bloom'||spell==='express') {
        const cherry=spell==='bloom';
        this.queue.unshift(...Array.from({length:cherry?2:3},(_,i)=>cherry?info('B'):info('I',i)));
        this.spawn(cherry?info('B'):info('I',2));
      } else {
        if (spell==='rain') {
          const fill=[];
          for (const y of [H-2,H-1]) for (let x=0;x<W;x++) if (!grid[y][x]) {
            const kind=TYPES[(x+y)%7]; grid[y][x]=kind;
            fill.push([x,y,kind]);
          }
          this.events[this.events.length-1].fill=fill;
        } else {
          const common=Object.keys(colors).sort((a,b)=>colors[b]-colors[a]).slice(0,2);
          grid.forEach((line,y)=>line.forEach((v,x)=>{
            if (v && (spell==='whale'?y<=rows[0]+2:common.includes(v[0]))) hit.push([x,y]);
          }));
          this.erase([],hit,spell,0,false,true);
        }
        this.resolve(false,true);
        this.partyReward(previous,this.party>0);
        // Clearing below the moving piece may also move a cell into its path.
        if (!this.fits(this.current)) this.spawn(info(this.current.kind,this.current.star));
        this.lock=0;
      }
      return true;
    }
    save() {
      return {...this,events:[],status:this.live?'paused':this.status};
    }
    static restore(data,mode) {
      try {
        if(data && data.party===undefined) data={...data,party:0};
        if(data && data.starMeter===undefined) data={...data,party:clamp(data.party,0,5),starMeter:data.party?0:data.bonusStars%3};
        const validPiece=p=>p && (TYPES.includes(p.kind)||(p.kind==='B'&&mode==='modern')) &&
          Number.isInteger(p.star) && p.star>=-1 && p.star<4;
        if (!data || data.status!=='paused' || data.mode!==mode || !validPiece(data.current) ||
            !Array.isArray(data.grid)||data.grid.length!==H||!data.grid.every(r=>r.length===W&&r.every(v=>typeof v==='string'&&/^(?:[IJLOSTZ]\*?)?$/.test(v)))||
            !Array.isArray(data.queue)||data.queue.length<3||!data.queue.every(validPiece) ||
            (data.held&&!validPiece(data.held)) || !Array.isArray(data.choices) || data.choices.some(c=>!Object.hasOwn(SPELLS,c))) return null;
        const g=new Game(mode);
        for (const key of Object.keys(g)) {
          if (typeof g[key]==='number' && !Number.isFinite(data[key])) return null;
          g[key]=data[key];
        }
        g.events=[];
        if (!Number.isInteger(g.current.x)||!Number.isInteger(g.current.y)||!g.fits(g.current)) return null;
        return g;
      } catch {return null}
    }
  }
  return {Game,W,H,TOP,LIMIT,TYPES,SPELLS,blocks,shape,info,bounds,clamp,board,copy,total};
})();
if (typeof module!=='undefined' && module.exports) module.exports=MochiCore;
