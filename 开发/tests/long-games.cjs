/* Exercise the same public moves as a player, with a simple surface evaluator. */
const {Game,H,TOP,W,copy,total}=require('../src/core');
const assert=require('node:assert/strict');
const fork=g=>Object.assign(new Game(g.mode,1),g,{grid:copy(g.grid),current:{...g.current},queue:g.queue.slice(),events:[]});
function evaluate(g){
 if (!g.live) return -1e9;
 let sum=0,prev=null,bumpy=0,max=0,holes=0,buried=0;
 for (let x=0;x<W;x++){
  let height=0,weight=0;
  for(let y=TOP;y<H;y++){
    if (g.grid[y][x]){if(!height)height=H-y;weight++}
    else if(height){holes++;buried+=weight}
  }
  sum+=height;max=Math.max(max,height);
  if(prev!==null)bumpy+=Math.abs(height-prev);
  prev=height;
 }
 return -sum*.6-holes*6.5-buried*1.5-bumpy*.39-max*.44;
}
function decisions(g){
 let best=-Infinity,keys=[];
 const turns=g.current.kind==='O'||g.current.kind==='B'?1:4;
 for(let i=0;i<turns;i++){
   const r=fork(g);
   for(let j=0;j<i;j++)r.rotate();
   let left=0;
   while(r.move(-1))left++;
   let shift=-left;
   do{
     const a=fork(r);a.hard();
     const score=evaluate(a)+1.15*(a.lines-g.lines);
     if(score>best){
       best=score;keys=Array(i).fill('ArrowUp').concat(Array(Math.abs(shift)).fill(shift<0?'ArrowLeft':'ArrowRight'));
     }
     shift++;
   }while(r.move(1));
 }
 return keys.concat('Space');
}
function play(g,keys,dt=0){
 for(const k of keys){
  if(!g.live)return;
  if(k==='ArrowUp')g.rotate();
  if(k==='ArrowLeft')g.move(-1);
  if(k==='ArrowRight')g.move(1);
  if(k==='Space')g.hard();
  if(k==='c')g.hold();
  if(dt)g.advance(dt);
 }
}
function simulate(mode,seed,moves,ms,spells){
 const g=new Game(mode,seed);g.start();
 const stats={mode,seed,pieces:0,lines:0,level:1,magic:0,chain:0,stars:0,partyTurns:0,longestParty:0,topQueue:0,points:0};
 for(let i=0;i<moves&&g.live;i++){
  if (spells&&g.ready){
    const ids=spells.filter(c=>g.choices.includes(c));
    if(ids.length)g.cast(ids[0]);
  }
  if (!g.live) break;
  const frozen=g.frozen;
  const keys=decisions(g);
  for(let j=0;j<5;j++)g.advance(ms);
  const was=g.placed;
  stats.topQueue=Math.max(stats.topQueue,g.queue.length);
  stats.longestParty=Math.max(g.party,stats.longestParty);
  stats.partyTurns+=g.party>0?1:0;
  play(g,keys,ms);
  const e=g.drain();
  if(g.live){
    assert.equal(g.placed,was+1);
    assert.ok(g.current && g.fits(g.current));
    assert.ok(g.grid.length===H && g.grid.every(r=>r.length===W&&!r.every(Boolean)));
    assert.ok(g.score>=stats.points&&Number.isFinite(g.score));
    assert.ok(g.level>=stats.level && g.level<=20 && g.speed>=55);
    assert.ok(g.energy>=0 && g.energy<=10);
    assert.ok(!e.some(ev=>ev.type==='clear'&&ev.cells.length<1));
    if(g.mode==='classic')assert.equal(total(g.grid),g.placed*4-g.lines*W);
    if(frozen)assert.equal(g.frozen,frozen-1);
    assert.ok(g.queue.length>=3);
    if(i%29===0){
      const reloaded=Game.restore(JSON.parse(JSON.stringify(g.save())),mode);
      assert.ok(reloaded);
      assert.deepEqual(reloaded.save(),g.save());
    }
  }
  Object.assign(stats,{pieces:g.placed,lines:g.lines,level:g.level,magic:g.magicCount,chain:g.peakChain,stars:g.bonusStars,points:g.score});
 }
 return stats;
}
if(require.main===module){
 const s=[];
 for(const seed of [7,681,932]) {
   s.push(simulate('classic',seed,800,19,null));
   s.push(simulate('modern',seed,800,19,['express','frost','rain','prism','bloom','whale']));
   s.push(simulate('modern',seed,800,19,['prism','whale','bloom','rain','express','frost']));
 }
 console.table(s);
 assert.ok(s.filter(x=>x.mode==='classic').some(x=>x.level===20));
 assert.ok(s.filter(x=>x.mode==='modern').some(x=>x.level===20));
}
module.exports={decisions,simulate,play};
