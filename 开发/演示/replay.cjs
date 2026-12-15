// Source of every shot is a seeded run of the shipped rules. A compact move
// records whether to swap, the rotation (-1..2), and horizontal displacement.
'use strict';
const {Game}=require('../src/core');
const assert=require('node:assert/strict');
function run(g,step) {
  if(typeof step==='string')assert(g.cast(step),step);
  else{
    const [r,dx,hold]=step;
    if(hold)assert(g.hold());
    for(let i=0;i<Math.abs(r);i++)assert(g.rotate(Math.sign(r)));
    for(let i=0;i<Math.abs(dx);i++)assert(g.move(Math.sign(dx)));
    g.hard();
  }
  assert(g.live);return g.drain();
}
function start(mode,seed,moves=[]) {
  const g=new Game(mode,seed);g.start();g.drain();
  moves.forEach(s=>run(g,s));
  return g;
}
module.exports={start,run};
