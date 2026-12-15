'use strict';
// 25 bars in 4/4. All times refer to the final 60 Hz master.
const runs=require('./runs.json');
const {start,run}=require('./replay.cjs');
const fps=60,frames=3000;
const events={};
const at=(sec,...cue)=>(events[Math.round(sec*fps)]??=[]).push(structuredClone(cue));
let game;
function cut(t,key,skin=key,fromHome=false){
  const {seed,path}=runs[key];
  game=start(key==='classic'?'classic':'modern',seed,fromHome?[]:path);
  at(t,'resume',game.save(),skin,fromHome);
}
function accelerate(key,first,last){
  const skip=runs[key].path.slice(game.placed);
  skip.forEach((step,i)=>{
    run(game,step);
    at(first+(last-first)*i/(skip.length-1),'rush',step,game.grid,game.placed);
  });
}
function spell(t,id,fromMenu=false){
  run(game,id);
  at(t,'spell',id,fromMenu);
}
function drop(t,r,dx,down=3,hold=0,span=.58) {
  const step=[r,dx,hold],before=game.current.kind;
  run(game,step);
  const moves=[];
  if(hold)moves.push('hold');
  for(let i=0;i<Math.abs(r);i++)moves.push(r===1||r===2?'rotate':'reverse');
  for(let i=0;i<Math.abs(dx);i++)moves.push(dx>0?'right':'left');
  const begin=t-span,lead=hold?.14:0;
  moves.forEach((action,i)=>{
    const tm=hold&&!i?0:lead+(i-hold)*Math.min(.1,(span-.17-lead)/Math.max(1,moves.length-hold-1));
    at(begin+tm,'move',action);
  });
  for(let i=0;i<down;i++)at(t-.074-(down-i-1)*.045,'move','down');
  at(t,'drop',before,game.placed,game.lines,game.bonusStars,game.grid);
}
// The title folds into the wordmark at the top left.
at(2.42,'click','#friend');
cut(3.4,'classic','meadow',true);
drop(4,0,-3,9,0,.50);
drop(4.5,0,-1,7,0,.37);
accelerate('classic',4.65,5.42);
drop(6,1,3,3);
drop(6.75,1,-4,3);
drop(7.50,0,-2,4);
drop(8.875,1,4,5,0,1.12);
at(10,'click','#wardrobe');
at(12,'click','.land-card[data-name=cream]');
drop(12.75,-1,1,5);
drop(13.75,2,-3,4,0,.75);
drop(15,1,4,5,0,.9);
at(16,'click','.swatch[data-skin-id=pixel]');
drop(16.50,0,-1,4,0,.4);
drop(17.25,-1,2,3);
drop(18,1,3,3);
drop(19.05,1,4,4,1,.88);
at(20.25,'click','.mode-switch [data-mode=modern]');
at(20.75,'click','.swatch[data-skin-id=ocean]');
cut(21.5,'ocean','ocean',true);
drop(22,0,-4,6,0,.42);
drop(22.375,0,-1,4,0,.28);
drop(22.75,0,2,4,0,.28);
drop(23.125,2,-3,4,0,.30);
accelerate('ocean',23.20,23.80);
at(24,'click','#magic');
spell(26,'whale',true);
drop(29,1,4,6,0,.93);
cut(30.25,'wool');
spell(30.25,'bloom');
drop(31.75,0,-3,6,0,.44);
drop(32.5,0,3,5,0,.29);
drop(33.25,0,0,6,0,.29);
cut(34,'ink');
spell(34,'rain');
drop(37,0,4,6,0,.65);
cut(38,'cream');
spell(38,'prism');
drop(41,0,4,7,0,.65);
cut(42,'end','meadow');
spell(42,'express');
drop(44,1,-5,2,0,.67);
drop(46,0,-3,10,0,.80);
module.exports={fps,frames,events};
