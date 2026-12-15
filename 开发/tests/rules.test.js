const test = require('node:test');
const assert = require('node:assert/strict');
const {Game,W,H,TOP,TYPES,SPELLS,blocks,board,info,total,copy} = require('../src/core');
function game(mode='classic',seed=4567) {
  const g=new Game(mode,seed);
  g.start(); g.drain(); return g;
}
function nearly(g,n=1,x=4) {
  for(let y=H-n;y<H;y++) {
    g.grid[y].fill('J');
    g.grid[y][x]='';
  }
  g.current={kind:'I',star:-1,x:x-2,y:TOP,r:1};
}
test('七袋、边界、旋转与活动格数量',()=>{
  for (let seed=1;seed<=200;seed++) {
    const g=game('classic',seed);
    assert.equal(new Set([g.current,...g.queue].map(p=>p.kind)).size,7);
    for (const kind of TYPES) {
      g.spawn(info(kind));
      assert.equal(blocks(g.current).length,4);
      const before=blocks(g.current);
      for(let i=0;i<4;i++) assert.ok(g.rotate());
      assert.deepEqual(blocks(g.current),before);
      while(g.move(-1)) {}
      assert.equal(Math.min(...blocks(g.current).map(a=>a[0])),0);
      for (let i=0;i<4;i++) {
        g.rotate(-1);
        assert.ok(g.fits(g.current));
      }
      while(g.move(1)) {}
      assert.equal(Math.max(...blocks(g.current).map(a=>a[0])),W-1);
    }
  }
});
test('长条左右贴墙与落地踢墙',()=>{
  const g=game();
  g.spawn(info('I'));g.rotate();
  while(g.move(-1)){}
  assert.equal(g.current.x,-2);assert.ok(g.rotate());
  g.rotate();while(g.move(1)){}
  assert.ok(g.rotate(-1));assert.ok(g.fits(g.current));
  g.current.y+=g.distance();
  assert.ok(g.rotate());assert.ok(g.fits(g.current));
});
test('影子落点、暂存交换、每次落地前只能暂存一次',()=>{
  const g=game();
  const first=g.current.kind, second=g.queue[0].kind;
  assert.ok(g.hold());
  assert.equal(g.held.kind,first);assert.equal(g.current.kind,second);
  assert.ok(!g.hold());
  const d=g.distance(), dest=blocks(g.current);
  g.hard();
  for (const [x,y,t] of dest) assert.equal(g.grid[y+d][x],t);
  assert.equal(g.score,2*d);assert.ok(g.hold());
  assert.equal(g.current.kind,first);assert.equal(g.current.r,0);
});
test('落地锁定、手动软降与暂停冻结',()=>{
  const g=game();
  g.advance(929);assert.equal(g.score,0);
  const y=g.current.y;g.advance(2);assert.equal(g.current.y,y+1);
  g.advance(130,true);assert.equal(g.score,4);
  while (g.down()) {}
  g.advance(479);assert.equal(g.placed,0);
  g.status='paused';const saved=g.save();
  g.advance(9000);g.hard();g.rotate();g.move(1);g.hold();
  assert.deepEqual(g.save(),saved);
  g.status='playing';g.advance(1);assert.equal(g.placed,1);
});
test('一次消一至四行，行压缩保留悬空格，四消全清和连击',()=>{
  for(let n=1;n<=4;n++){
    const g=game();nearly(g,n);
    g.grid[H-6][2]='Z';const d=g.distance();g.hard();
    assert.equal(g.lines,n);assert.equal(g.score,2*d+[0,100,300,500,800][n]);
    assert.equal(g.grid[H-6+n][2],'Z');
    assert.equal(total(g.grid),5-n);
  }
  const g=game();nearly(g,4);g.hard();
  assert.equal(total(g.grid),0);assert.ok(g.drain().some(e=>e.type==='perfect'));
  nearly(g,4);g.hard();assert.equal(g.drain().find(e=>e.type==='clear').gain,1250);
  nearly(g,4);g.hard();assert.equal(g.level,2);assert.ok(g.speed<930);
});
test('星星同色爆开后列重力连续两次消行',()=>{
  const g=game('modern');
  g.grid[H-1].fill('Z'); g.grid[H-1][4]='T*';g.grid[3][0]='T';
  for(let x=0;x<W;x++) g.grid[5+(x%5)][x]='L';
  g.resolve();
  const bursts=g.drain().filter(e=>e.type==='clear');
  assert.equal(g.lines,2);assert.equal(g.bonusStars,1);
  assert.equal(g.peakChain,2);assert.equal(bursts[0].cells.length,11);
  assert.equal(total(g.grid),0);
});
test('六个技能都能施放，重复施放和余额不足会被拒绝',()=>{
  for (let skill of Object.keys(SPELLS)){
    const g=game('modern');g.hard();g.hard();g.hard();g.hard();
    assert.ok(g.ready);assert.equal(new Set(g.choices).size,3);
    g.choices=[skill];
    assert.ok(g.cast(skill),skill);assert.ok(!g.cast(skill));
    assert.equal(g.magicCount,1);assert.ok(g.energy<10);assert.ok(g.live);
    assert.ok(g.fits(g.current));
    if (skill==='rain') assert.ok(g.lines>=2);
    if (skill==='bloom'){
      for(let i=0;i<3;i++){
        assert.equal(g.current.kind,'B');assert.equal(g.hold(),false);g.hard();
      }
      assert.notEqual(g.current.kind,'B');
    }
    if (skill==='express'){
      for (let i=0;i<4;i++){assert.equal(g.current.kind,'I');assert.ok(g.current.star>=0);g.hard()}
    }
    if (skill==='frost'){
      const before=copy(g.grid);const y=g.current.y;
      g.advance(30000);assert.deepEqual(before,g.grid);assert.equal(g.current.y,y);
      let score=g.score,d=g.distance();g.hard();assert.equal(g.score-score,d*6);
      assert.equal(g.frozen,5);
    }
  }
});
test('经典模式无魔法，顶部被堵后结束',()=>{
  const g=game();assert.ok(!g.ready);assert.ok(!g.cast('rain'));
  g.grid[TOP].fill('Z');g.spawn(info('S'));assert.equal(g.status,'over');
  assert.equal(g.current,null);assert.equal(g.drain().at(-1).type,'over');
});
test('储存后序列、手牌、随机数和得分都可复现，破损存档安全丢弃',()=>{
  const g=game('modern');g.hold();g.hard();g.rotate();g.advance(500);
  const raw=JSON.parse(JSON.stringify(g.save()));const back=Game.restore(raw,'modern');
  assert.equal(back.status,'paused');assert.deepEqual(back.save(),g.save());
  back.status='playing';
  for (let i=0;i<10;i++){back.hard();g.hard();assert.deepEqual(back.save(),g.save())}
  assert.equal(Game.restore({data:null},'classic'),null);
  assert.equal(Game.restore(raw,'classic'),null);
  assert.equal(Game.restore({...raw,level:NaN},'modern'),null);
  assert.equal(Game.restore({...raw,grid:[]},'modern'),null);
});
test('随机对局不越界、不重叠、不遗留整行，经典格子数量守恒',()=>{
  let n=87654321;
  const roll=max=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n/4294967296*max)};
  for (const mode of ['classic','modern']){
    for (let round=0;round<250;round++){
      const g=game(mode,round+5);
      for (let i=0;g.live&&i<90;i++){
        if (roll(3)===0) g.hold();
        if (g.live && g.ready && roll(2)) g.cast(g.choices[roll(3)]);
        if (!g.live) break;
        for (let j=0;j<20;j++) {
          switch(roll(6)){
            case 0:g.down();break;
            case 1:g.move(-1);break;
            case 2:g.move(1);break;
            case 3:g.rotate(-1);break;
            case 4:g.rotate();break;
          }
          assert.ok(g.fits(g.current));
        }
        g.hard();g.drain();
        assert.ok(g.grid.every(r=>r.length===W&&!r.every(Boolean)));
        if (!g.modern) assert.equal(total(g.grid),g.placed*4-g.lines*W);
        if (g.live) assert.ok(g.fits(g.current));
      }
    }
  }
});
test('三颗星触发五块派对，分散落点与预览完全一致',()=>{
  const g=game('modern');
  g.bonusStars=g.starMeter=2;nearly(g,1);
  g.grid[H-1][0]='T*';g.hard();
  assert.equal(g.party,5);assert.ok(g.drain().some(e=>e.type==='party'));
  const restored=Game.restore(JSON.parse(JSON.stringify(g.save())),'modern');
  assert.equal(restored.party,5);
  g.grid=board();g.grid[H-1][3]='J';g.grid[H-2][3]='J';g.grid[H-3][3]='J';
  g.spawn(info('I',1));
  const hit=g.landing();
  assert.deepEqual(hit.map(a=>a[1]),[H-4,H-1,H-1,H-1]);
  g.hard();assert.ok(g.drain().some(e=>e.type==='split'));
  for(const [x,y,k] of hit)assert.equal(g.grid[y][x],k);
  assert.equal(g.party,4);
  for(let i=0;i<4;i++) g.hard();
  assert.equal(g.party,0);
});
test('三消与技能的星星都可以触发派对，经典模式保持整块',()=>{
  const g=game('modern');g.bonusStars=g.starMeter=1;
  g.grid[H-1][0]='S*';g.grid[H-1][6]='T*';
  g.charge(10);g.choices=['rain'];g.cast('rain');
  assert.equal(g.bonusStars,3);assert.equal(g.party,5);
  const c=game('classic');c.grid[H-1][3]='J';c.spawn(info('I'));
  assert.ok(c.landing().every(b=>b[1]===H-2));c.hard();
  assert.equal(c.grid[H-1][4],'');assert.equal(c.party,0);
});
test('派对期间仍有星星加分、同色消除，但不无限延长',()=>{
  const g=game('modern');g.party=5;
  for(let i=0;i<5;i++){
    g.grid=board();nearly(g,1);
    g.grid[H-1][3]='T*';g.grid[H-1][5]='T*';
    g.hard();
    assert.equal(g.party,4-i);
    assert.equal(g.bonusStars,2*i+2);
    assert.equal(g.starMeter,0);
    assert.ok(g.drain().some(e=>e.type==='clear' && e.gain>=340 && e.style==='star'));
  }
  g.grid=board();nearly(g,1);g.grid[H-1][2]='Z*';g.hard();
  assert.equal(g.starMeter,1);assert.equal(g.party,0);
});
test('经典速度平滑上升至20级，最多每55毫秒一格',()=>{
  const g=game();let last=Infinity;
  for(let i=1;i<=20;i++){g.level=i;assert.ok(g.speed<last && g.speed>=55);last=g.speed}
  assert.equal(last,55);
});
