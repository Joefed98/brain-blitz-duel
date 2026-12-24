import http from "http";import fs from "fs";import path from "path";
const S="/path/to/scratch";const T={".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".html":"text/html",".webp":"image/webp",".png":"image/png",".jpg":"image/jpeg",".svg":"image/svg+xml",".woff2":"font/woff2",".json":"application/json"};
http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split("?")[0]);let c=u.startsWith("/b/")?[S+"/build/"+u.slice(3)]:u.startsWith("/s/")?[S+"/art/"+u.slice(3)]:u.startsWith("/show/")?["/path/to/repo/docs/design/mockups-dec-2026/tv-show/"+u.slice(6)]:["/path/to/repo/public"+u,S+"/cap"+u.replace("/3d/captain","")];
for(const f of c)if(fs.existsSync(f)&&fs.statSync(f).isFile()){r.setHeader("content-type",T[path.extname(f)]||"application/octet-stream");return r.end(fs.readFileSync(f));}
console.log("404",u);r.statusCode=404;r.end();}).listen(8765);
