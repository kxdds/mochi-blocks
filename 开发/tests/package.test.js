// Check the same file that will be distributed through Releases and Pages.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p));
const html=read('团子方块.html').toString('utf8');

test('offline build contains every image and its font',()=>{
  const files=fs.readdirSync(path.join(root,'开发/assets')).filter(f=>/\.(webp|woff2)$/.test(f));
  assert.ok(files.length>=8);
  for(const file of files){
    const type=file.endsWith('.webp')?'image/webp':'font/woff2';
    const uri='data:'+type+';base64,'+read('开发/assets/'+file).toString('base64');
    assert.ok(html.includes(uri),'Missing embedded asset '+file);
  }
  assert.ok(!/(?:src|href)\s*=\s*["'](?:https?:|file:|\/\/)|url\(["']?(?:https?:|file:|\/\/)/i.test(html),'External resource in the package');
  assert.ok(!html.includes('@@')&&!html.includes('@asset('),'Template placeholders in the package');
});

test('font notice and project license travel with the offline file',()=>{
  for(const p of ['LICENSE','开发/assets/GenSen-OFL.txt'])assert.ok(html.includes(read(p).toString('utf8')),p);
});

test('SVG icons resolve and the bundled script parses',()=>{
  const ids=new Set(Array.from(html.matchAll(/\bid="([\w-]+)"/g),m=>m[1]));
  for(const m of html.matchAll(/<use href="#([\w-]+)"/g))assert.ok(ids.has(m[1]),'Missing icon '+m[1]);
  const scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
  assert.equal(scripts.length,1);
  assert.doesNotThrow(()=>new Function(scripts[0]));
});

test('both README files and the development guide have valid local links',()=>{
  for(const p of ['README.md','README.en.md','开发/README.md']){
    const src=read(p).toString('utf8');
    for(const m of src.matchAll(/\]\(([^)]+)\)/g)){
      if(/^https?:|^#/.test(m[1]))continue;
      const link=decodeURIComponent(m[1].split('#')[0]);
      assert.ok(fs.existsSync(path.resolve(root,path.dirname(p),link)),p+' links to '+link);
    }
  }
});
