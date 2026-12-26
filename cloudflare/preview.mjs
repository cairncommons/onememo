// Local look at the public page and the endpoint. Dummy key only, storage is discarded on exit.
//   node preview.mjs [path to miniflare] [port]
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const root=new URL('./',import.meta.url);
const {Miniflare,convertV4MiniflareOptions=o=>o}=createRequire(import.meta.url)(process.argv[2]||'miniflare');
const dummy='om_'+'0'.repeat(64);
const mf=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,cf:false,workers:[{name:'onememo',modules:true,
  script:readFileSync(new URL('dist/worker.mjs',root),'utf8'),compatibilityDate:'2026-09-26',d1Databases:{ONEMEMO_DB:'om-preview-dummy'},
  bindings:{ONEMEMO_KEY_SHA256:createHash('sha256').update(dummy).digest('hex')},serviceBindings:{ASSETS:async req=>{const body=readFileSync(new URL('public'+new URL(req.url).pathname,root));return new Response(body,{headers:{'content-length':String(body.length)}});}},outboundService:()=>new Response(null,{status:403})}]}));
for(const file of ['0001_init','0002_passes','0003_state','0004_users','0005_apps','0006_uses','0007_share'])await (await mf.getD1Database('ONEMEMO_DB')).exec(readFileSync(new URL(`migrations/${file}.sql`,root),'utf8').trim());
const server=createServer(async(req,res)=>{
  const chunks=[];for await(const c of req)chunks.push(c);
  const {host,connection,'content-length':length,...headers}=req.headers;
  if(headers.origin==='http://'+host)headers.origin='https://cairncommons.dev';
  const r=await mf.dispatchFetch('https://cairncommons.dev'+req.url,{method:req.method,headers,body:chunks.length?Buffer.concat(chunks):undefined});
  res.writeHead(r.status,Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
});
server.listen(Number(process.argv[3]||8788),'127.0.0.1',()=>console.log(`http://127.0.0.1:${server.address().port}/onememo/`));
for(const s of ['SIGINT','SIGTERM'])process.on(s,async()=>{server.close();await mf.dispose();process.exit(0);});
