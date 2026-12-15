/* Small reusable block portraits. Geometry stays in game-space units. */
const MochiArt=(()=>{
  'use strict';
  const {shape,bounds}=MochiCore;
  const skins={
    meadow:{title:'莓莓原野',style:'2D 手绘',friend:'莓莓兔',index:0,
      tones:['#69dcf1','#8cafff','#ffad65','#ffdb59','#77e1ac','#ff8faf','#c6a0ff'],outline:'#7c4238',sky:'#caedff',beat:105},
    cream:{title:'布丁乐园',style:'3D 软糖',friend:'布丁喵',index:1,
      tones:['#52dae7','#7796fd','#ff9443','#ffd128','#69de91','#ff729f','#be87fc'],outline:'#733e35',sky:'#ffe1c1',beat:115},
    pixel:{title:'像素星夜',style:'像素',friend:'星星企鹅',index:2,
      tones:['#58defb','#809dff','#ff9f5a','#ffdf65','#5ee9ac','#ff7ead','#d496ff'],outline:'#302050',sky:'#5456a9',beat:128},
    ocean:{title:'泡泡海湾',style:'水晶',friend:'蓝蓝鲸',index:3,
      tones:['#35cfe7','#658aff','#ff9161','#ffd03e','#32d69e','#fc7db2','#ab85fb'],outline:'#43446d',sky:'#9be9f1',beat:91},
    wool:{title:'毛线森林',style:'针织',friend:'绒绒熊',index:4,
      tones:['#64c7cf','#779cdd','#f69258','#f9cb54','#94c96c','#f37f91','#b394e0'],outline:'#663e36',sky:'#cfebcf',beat:95},
    ink:{title:'竹影小筑',style:'水墨',friend:'竹团团',index:5,
      tones:['#60bdc7','#779ed4','#ef9459','#e7bb47','#70b589','#ed7880','#ae8fca'],outline:'#353d39',sky:'#ede4d4',beat:82}
  };
  const order='IJLOSTZ';
  const TAU=Math.PI*2;
  const spriteCache=new Map(), shadeCache=new Map();
  const white='#ffffff';
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const mix=(a,b,t)=>{const ca=rgb(a),cb=rgb(b);return '#'+ca.map((c,i)=>Math.round(c+(cb[i]-c)*t).toString(16).padStart(2,'0')).join('')};
  const tone=(skin,kind)=>skins[skin].tones[order.indexOf(kind)]||'#fa5265';
  function gradient(c,y0,y1,...colors){
    const g=c.createLinearGradient(0,y0,0,y1);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function paint(c,fill,stroke,w=1) {
    if (fill) {c.fillStyle=fill;c.fill()}
    if (stroke && w) {c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
  }
  function rect(c,x,y,w,h,r,fill,stroke,l){
    c.beginPath();c.roundRect(x,y,w,h,r);paint(c,fill,stroke,l);
  }
  function dot(c,x,y,w,h,color,stroke,l,rot=0) {
    c.beginPath();c.ellipse(x,y,w,h,rot,0,TAU);paint(c,color,stroke,l);
  }
  function path(c,d,fill,stroke,w=1) {
    const line=new Path2D(d);
    if(fill) {c.fillStyle=fill;c.fill(line)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(line)}
  }
  function star(c,x,y,r,fill,stroke,w=2,points=5,rot=0){
    c.beginPath();
    const v=[];
    for(let i=0;i<points*2;i++){
      let u=rot+Math.PI*(i/points-.5),s=i%2?r*(points===4?.36:.57):r;
      v.push([x+Math.cos(u)*s,y+Math.sin(u)*s]);
    }
    const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    c.moveTo(...mid(v[0],v.at(-1)));
    for(let i=0;i<v.length;i++){
      const p=v[i],q=v[(i+1)%v.length],k=i%2?.2:.29;
      c.lineTo(p[0]+(v[(i+v.length-1)%v.length][0]-p[0])*k,p[1]+(v[(i+v.length-1)%v.length][1]-p[1])*k);
      c.quadraticCurveTo(...p,p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k);
    }
    c.closePath();paint(c,fill,stroke,w);
  }
  function face(c,kind,mood,skin) {
    const ink=skin==='ink'?'#302823':skin==='ocean'?'#303763':'#582e32';
    const blush=kind==='T'||kind==='B'?'#ef4770':kind==='L'?'#ff6752':'#ff8092';
    c.save();
    if(skin==='cream'){c.translate(46,57);c.transform(.91,.038,0,.94,0,0);c.translate(-50,-50)}
    if(skin==='ocean') c.translate(0,4);
    if(skin==='ink') c.translate(-1,0);
    c.globalAlpha=.76;
    for(let x of [20,80]) {
      dot(c,x,61,8.7,5.1,blush,null,1,x===20?.15:-.15);
      if(skin==='wool'){
        path(c,'M'+(x-3)+' 63l2-4m2 4l2-4',null,'#fff5e1',1.5);
      }
    }
    c.globalAlpha=1;
    for(const x of [30.8,69.2]){
      c.save(); c.translate(x,48);
      if(mood===1 || (mood===3&&x>50)) {
        path(c,'M-6 2 Q0 -9 6 2',null,ink,4.8);
      } else if(mood===4) {
        path(c,'M-6 0 Q0 8 6 0',null,ink,4.6);
      } else if(mood===5){
        c.scale(x>50?-1:1,1);
        path(c,'M-5 -6 L4 0 -5 5',null,ink,4.6);
      } else {
        if(skin==='cream')dot(c,0,1.5,6.5,8,'#4213263d','#ffffff42',2);
        dot(c,0,0,5.3,7.1,ink);
        dot(c,-1.5,-2.7,1.9,2,white);
        if(skin==='wool')dot(c,1,2.2,1.3,1.3,'#ffd9ca');
      }
      c.restore();
    }
    if (kind==='O') {
      path(c,'M42 55 Q49 49 58 55 Q56 62 50 63 Q44 62 42 55Z','#ff9037','#a74c21',2.3);
    } else if (mood===2) dot(c,50,58,4.5,5.8,'#8e4252',ink,2.5);
    else if(mood===1||mood===5) {
      path(c,'M41 54 Q49 56 59 54 Q58 66 50 66 Q42 65 41 54Z','#74323d',ink,2.9);
      dot(c,50,62.4,5.2,2.7,'#ff96a2');
    } else if(kind==='T'||kind==='Z'||kind==='J') {
      if (kind==='J') dot(c,50,55,10,7,'#fff7e4ce');
      path(c,'M40 55 C40 62 48 62 50 55 C52 62 60 62 60 55',null,ink,3.5);
      if (kind==='J')dot(c,50,52,3.3,2.3,ink);
    } else {
      path(c,'M43 54 Q50 65 57 54',null,ink,3.9);
    }
    c.restore();
  }
  function buds(c,kind,col,line,skin) {
    const light=mix(col,white,.46),fill=gradient(c,-21,15,light,col);
    if (kind==='T') {
      for (let x of [32,68]){
        const a=x===32?-.23:.25;
        dot(c,x,-2,10.7,22.5,fill,line,4,a);
        dot(c,x,-5,4.7,11.6,'#ff5b87',null,1,a);
      }
    } else if(kind==='L'||kind==='Z'){
      path(c,'M7 28Q6 -12 13 -11Q23 -13 41 11L69 8Q91 -14 93 -4Q96 8 92 31Z',fill,line,4);
      path(c,'M13 13L15 -3L27 11M77 10L88 1L88 16','#ff9696');
    } else if (kind==='O'||kind==='I') {
      if(kind==='O'){
        path(c,'M49 6 Q32 -15 42 -15 Q50 -17 52 -6 Q59 -21 65 -13 Q70 -7 55 6Z',fill,line,3.5);
      }else{
        path(c,'M37 6 Q44 -14 53 -12 Q64 -12 62 8Z',fill,line,3.5);
      }
    } else {
      for(let x of [23,77]){
        dot(c,x,6,14,14.5,fill,line,4);
        dot(c,x,6,7,7,kind==='S'?light:'#ffb89b');
      }
    }
    if (skin==='wool') {
      c.globalAlpha=.5;
      for(let i=0;i<3;i++)dot(c,19+i*18,5,3,5,white);
      c.globalAlpha=1;
    }
  }
  function jelly(c,kind,col,skin,ear,mood){
    const line=mix(col,skins[skin].outline,skin==='ink'?.76:.62);
    const light=mix(col,white,.38), high=mix(col,white,.68), deep=mix(col,'#902d50',.24);
    const r=skin==='ocean'?35:skin==='wool'?21:23;
    if(ear)buds(c,kind,col,line,skin);
    if(skin==='ink'){
      path(c,'M7 21 Q9 5 23 6 L81 5 Q95 6 95 21 L96 80 Q95 95 78 94 L24 95 Q5 95 5 75 Z',gradient(c,9,97,high,col,light),line,4.5);
      c.save();c.globalAlpha=.35;
      path(c,'M5 65 Q1 11 14 10 M89 93 Q95 87 94 73 M15 92 L47 94',null,'#26241c',3.4);
      for(let i=0;i<24;i++){
        dot(c,10+((i*47)%76),13+((i*31)%70),1+i%4,2+i%3,i%2?high:deep);
      }
      c.restore();
      path(c,'M13 31Q14 11 42 12',null,'#fffff2aa',4);
    }else if(skin==='wool'){
      rect(c,3,3,94,94,r,gradient(c,0,95,light,col,deep),line,4);
      c.save();
      rect(c,6,6,88,84,18);c.clip();
      for(let y=0;y<104;y+=12)for(let x=0;x<98;x+=11){
        dot(c,x+1,y,2.7,6,'#fff6d752',null,0,-.45);
        dot(c,x+6,y,2.8,6,'#5a251920',null,0,.45);
      }
      c.restore();
      c.setLineDash([6.8,6.5]);
      rect(c,11,11,78,76,14,null,'#fffadcdb',3.7);
      c.setLineDash([]);
    }else if(skin==='ocean') {
      const g=c.createRadialGradient(39,30,1,50,54,63);
      g.addColorStop(0,mix(col,white,.56));g.addColorStop(.71,col);g.addColorStop(1,deep);
      rect(c,3,3,94,94,r,g,line,3);
      rect(c,6,5,88,88,r-2,null,'#ffffffc9',3.3);
      path(c,'M15 31 C18 9 53 4 73 16 Q80 21 67 25 Q44 24 22 36 Q12 39 15 31Z','#ffffff97');
      dot(c,26,21,10,4,'white',null,1,-.55);
      path(c,'M18 77 Q40 91 80 74 Q80 88 57 89 Q27 92 18 77Z','#e6ffffa9');
      dot(c,81,32,5,5,'#ffffffc9'); dot(c,72,72,3,3,white);
      star(c,84,57,8,white,null,0,4);
    }else{
      rect(c,3.3,3.3,93.4,93.4,r,gradient(c,26,97,col,deep),line,4.1);
      rect(c,5.6,5.2,88.8,82,21,gradient(c,3,85,light,col,col));
      path(c,'M9 34 Q8 10 28 9 L70 9 Q84 10 88 22 Q70 16 53 20 Q24 21 9 34Z','#ffffff35');
      path(c,'M14 26 Q17 14 30 14',null,'#fffffff2',6.6);
      dot(c,40,13.4,3.3,2.65,'#ffffffd9');
      path(c,'M76 82Q84 80 86 73',null,'#ffffff66',4.6);
    }
    face(c,kind,mood,skin);
  }

  // Orthographic ray casting onto a rounded solid. Store normals once, then
  // shade the geometry in the seven candy colors, including a softbox reflection.
  function cubeSurface(yaw) {
    if (shadeCache.has(yaw)) return shadeCache.get(yaw);
    const n=150, v=new Float32Array(n*n*4), ax=.32,cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(ax),sx=Math.sin(ax);
    function dist(x,y,z){
      const a=Math.abs(x)-.57,b=Math.abs(y)-.58,c=Math.abs(z)-.32;
      const dx=Math.max(a,0),dy=Math.max(b,0),dz=Math.max(c,0);
      return Math.sqrt(dx*dx+dy*dy+dz*dz)+Math.min(Math.max(a,b,c),0)-.26;
    }
    for(let py=0;py<n;py++)for(let px=0;px<n;px++){
      const u=(px+.5-n*.5)*2.05/n,w=(n*.5-py-.5)*2.05/n;
      let z=2.2;
      for(let q=0;q<32&&z>-2;q++){
        const a=cy*u+sy*(cx*z-sx*w),b=w*cx+z*sx,d=cy*(cx*z-sx*w)-sy*u;
        const s=dist(a,b,d);
        if(s<.001){
          const x=(dist(a+.002,b,d)-s)*500,y=(dist(a,b+.002,d)-s)*500,k=(dist(a,b,d+.002)-s)*500;
          const nx=cy*x-sy*k,ny=cx*y-sx*(sy*x+cy*k),nz=sx*y+cx*(sy*x+cy*k);
          const local=(py*n+px)*4;
          const diffuse=Math.max(0,-.41*nx+.69*ny+.57*nz);
          const spec=Math.pow(Math.max(0,-.33*nx+.51*ny+.794*nz),22);
          const side=Math.pow(Math.max(0,.81*nx+.21*ny+.54*nz),15);
          v[local]=.765+.34*diffuse+.065*w;
          v[local+1]=.045+.09*Math.max(0,ny)+.12*Math.max(0,1-nz)+.42*spec+.29*side;
          v[local+2]=Math.pow(spec,3)*.74+Math.pow(side,3)*.31;
          v[local+3]=1;
          break;
        }
        z-=s;
      }
    }
    const result={n,v};shadeCache.set(yaw,result);return result;
  }
  function cube(c,kind,col,ear,mood,yaw) {
    const {n,v}=cubeSurface(yaw),key=col+':'+yaw;
    if (!shadeCache.has(key)) {
      const bitmap=document.createElement('canvas');bitmap.width=bitmap.height=n;
      const g=bitmap.getContext('2d');
      const rgba=g.createImageData(n,n),base=rgb(col);
      for(let i=0;i<v.length;i+=4) if(v[i+3]) {
        for(let j=0;j<3;j++) {
          const x=base[j]*v[i],l=v[i+1];
          rgba.data[i+j]=x+(255-x)*l+v[i+2]*220;
        }
        rgba.data[i+3]=255;
      }
      g.putImageData(rgba,0,0);shadeCache.set(key,bitmap);
    }
    if(ear){
      for(const x of [23,72]){
        const r=kind==='T'?10:13,h=kind==='T'?22:14;
        const g=c.createRadialGradient(x-5,0,0,x,5,h);
        g.addColorStop(0,white);g.addColorStop(.26,mix(col,white,.38));g.addColorStop(.62,col);g.addColorStop(1,mix(col,'#571730',.4));
        dot(c,x,5,r,h,g,null,0,x<50?-.27:.27);
      }
    }
    c.drawImage(shadeCache.get(key),-.5,-.5,101,101);
    path(c,'M13 32Q15 25 24 24',null,'#ffffffad',5.8);
    face(c,kind,mood,'cream');
  }
  function pixel(c,kind,col,ear,mood) {
    c.save();c.scale(6.25,6.25);
    const dk='#392454',lo=mix(col,'#342052',.32),lt=mix(col,white,.54);
    const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    if(ear)for(const x of [2,10]){
      const y=kind==='T'?-3:-1;
      box(x,y,4,6,dk);box(x+1,y-1,2,8,dk);box(x+1,y,2,5,lt);box(x+1,y+1,1,4,col);
    }
    box(2,0,12,16,dk);box(0,2,16,12,dk);box(1,1,14,14,dk);
    box(2,1,12,14,lo);box(1,2,14,12,lo);
    box(2,1,11,12,col);box(1,2,13,10,col);box(2,1,11,2,lt);box(1,2,2,9,lt);
    box(3,2,2,1,white);box(2,3,1,2,white);box(6,2,1,1,white);
    box(12,12,1,1,lt);box(11,13,1,1,lt);
    for(const x of [4,10]){
      if (mood===1 || mood===5){
        box(x,6,2,1,dk);box(x-1,7,1,1,dk);box(x+2,7,1,1,dk);
      } else if (mood===4 || (mood===3&&x>6)) box(x,7,2,1,dk);
      else {box(x,6,2,3,dk);box(x,6,1,1,white)}
      box(x<6?2:11,9,3,1,'#ff7898');
    }
    box(7,9,2,mood===2||mood===1?2:1,kind==='O'?'#cf611b':dk);
    if (!mood) {box(6,8,1,1,dk);box(9,8,1,1,dk)}
    c.restore();
  }
  function berry(c,skin) {
    path(c,'M50 26 Q44 0 73 -15',null,'#775034',6);
    path(c,'M50 13Q27 -17 15 5 Q18 21 50 13Z','#80d978','#557839',3.6);
    const g=c.createRadialGradient(37,35,2,53,55,43);
    g.addColorStop(0,'#ff9faf');g.addColorStop(.65,'#ff4c70');g.addColorStop(1,'#dc234c');
    dot(c,50,55,43,42,g,'#923945',4);dot(c,32,29,9,4,white,null,1,-.53);
    face(c,'B',1,skin);
  }
  function sprite(skin,code,ear=false,mood=0,yaw=.26) {
    const key=[skin,code,+ear,mood,skin==='cream'?yaw:0].join('.');
    if(spriteCache.has(key))return spriteCache.get(key);
    const kind=code[0],col=tone(skin,kind),px=skin==='pixel';
    const s=document.createElement('canvas');s.width=px?16:150;s.height=px?21:195;
    const c=s.getContext('2d');
    c.translate(0,s.height-s.width);c.scale(s.width/100,s.width/100);
    c.lineJoin=c.lineCap='round';
    if(kind==='B') berry(c,skin);
    else if(px) pixel(c,kind,col,ear,mood);
    else if(skin==='cream') cube(c,kind,col,ear,mood,yaw);
    else jelly(c,kind,col,skin,ear,mood);
    if(code[1]==='*'){
      if(px) {
        c.fillStyle='#ff9c24';c.fillRect(62,0,38,23);c.fillRect(70,-7,23,39);c.fillStyle='#fff384';c.fillRect(69,0,23,22);
      }else{
        star(c,76,21,23,'#ffe844','#994c20',3.8,5,.17);
        star(c,76,21,15,null,'#fff5b5',2,5,.17);
        dot(c,73,16,3,3,white);
      }
    }
    if(spriteCache.size>240)spriteCache.delete(spriteCache.keys().next().value);
    spriteCache.set(key,s);
    return s;
  }
  function block(c,skin,code,x,y,size,ear=false,mood=0,yaw=.26) {
    const s=sprite(skin,code,ear,mood,yaw);
    c.imageSmoothingEnabled=skin!=='pixel';
    c.drawImage(s,x,y-size*(s.height/s.width-1),size,size*s.height/s.width);
  }
  function portrait(canvas,skin,piece,unit=30,ears=true) {
    const c=canvas.getContext('2d');
    c.imageSmoothingQuality='high';
    const {width,height}=canvas;
    c.clearRect(0,0,width,height);
    if(!piece)return;
    const a=shape(piece.kind),[x1,y1,x2,y2]=bounds(a);
    const n=Math.min(unit*width/160, width/(x2-x1+1),height/(y2-y1+1.29));
    const sx=(width-n*(x2+x1+1))/2,sy=(height-n*(y2+y1+1))/2+n*.055;
    a.forEach(([x,y],i)=>{
      const ear=ears && !a.some(([xx,yy])=>xx===x && yy===y-1);
      block(c,skin,piece.kind+(piece.star===i?'*':''),x*n+sx,y*n+sy,n,ear&&i%2===0,[0,1,0,3][i]);
    });
  }
  return {skins,tone,block,portrait,dot,rect,star,path,mix,gradient,TAU};
})();
