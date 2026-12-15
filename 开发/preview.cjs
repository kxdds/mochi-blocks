const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const file=path.resolve(__dirname,'../团子方块.html');
const server=http.createServer((req,res)=>{
 if(!['/','/index.html'].includes(req.url.split('?')[0])){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'});
 fs.createReadStream(file).pipe(res);
});
server.listen(21636,'127.0.0.1',()=>console.log('http://127.0.0.1:21636/'));
