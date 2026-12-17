// 로컬 미리보기용 간단 서버: node dev-server.js  → http://127.0.0.1:5173
const http=require("http"),fs=require("fs"),path=require("path");
const root=path.join(__dirname,"public"),types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json"};
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split("?")[0]);if(p==="/")p="/index.html";const f=path.join(root,p);
 if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end("not found");}
 r.writeHead(200,{"Content-Type":types[path.extname(f)]||"application/octet-stream"});fs.createReadStream(f).pipe(r);}).listen(5173,"127.0.0.1",()=>console.log("http://127.0.0.1:5173"));
