// Offline distribution, no server or runtime dependency.
const fs=require('node:fs'),path=require('node:path');
process.chdir(__dirname);
const read=p=>fs.readFileSync(p,'utf8');
const encode=(file,mime)=>'data:'+mime+';base64,'+fs.readFileSync(file).toString('base64');
const src=['core','tiles','sound','render','app'].map(n=>read('src/'+n+'.js')).join('\n');
const page=read('src/page.html').replace(/\[([a-z]+)\]/g,(_,n)=>'<svg class="ic" aria-hidden="true"><use href="#i-'+n+'"/></svg>');
const css=read('src/style.css').replace(/@asset\((\w+)\.(webp|woff2)\)/g,(_,file,ext)=>{
    const name='assets/'+file+'.'+ext;
    return 'url("'+encode(name,(ext==='woff2'?'font/':'image/')+ext)+'")';
});
const pieces={STYLE:css,CODE:src,ICONS:read('src/icons.svg'),LOGO:read('src/logo.svg'),
  MIT:read('../LICENSE'),LICENSE:read('assets/GenSen-OFL.txt')};
const html=page.replace(/@@(\w+)@@/g,(_,name)=>pieces[name]);
new Function(src);
if(html.includes('@@')||html.includes('@asset('))throw Error('Unfilled template token');
const target=path.resolve('../团子方块.html');
fs.writeFileSync(target,html);
console.log('已生成',target,(Buffer.byteLength(html)/1024/1024).toFixed(2)+' MiB');
