// Isolated documentation fixture. Serves the built UI with fictional data.
// Never forwards API requests or executes fwknop. Run: node scripts/docs-preview.mjs
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const root = resolve(import.meta.dirname, '../web/dist');
const options = {namedConfig:'example-host', access:'tcp/22',allowIp:'203.0.113.24',ipMode:'allow',useHmac:true};
const command = 'fwknop -n example-host -A tcp/22 -a 203.0.113.24 --use-hmac';
const history = [{id:'demo-history',at:Date.UTC(2026,11,24,10,30),name:'Example SSH',options,optionsFull:options,ok:true,exitCode:0,command,stdout:'Documentation example: packet transmission simulated.',stderr:'',durationMs:18}];
http.createServer(async(req,res)=>{
 try {
  const url = new URL(req.url,'http://localhost');
  if(url.pathname.startsWith('/api/')){
   let data;
   if(url.pathname==='/api/auth/me') data={disabled:true};
   else if(url.pathname==='/api/meta') data={version:'2.6.10',bin:'fwknop',stanzas:[{name:'example-host',hints:{SPA_SERVER:'spa.example.com'}}]};
   else if(url.pathname==='/api/presets' && req.method==='GET') data=[{id:'ssh',name:'Example SSH',options},{id:'web',name:'Example HTTPS',options:{...options,access:'tcp/443'}}];
   else if(url.pathname==='/api/history') data=history;
   else if(url.pathname==='/api/preview') data={command};
   else if(url.pathname==='/api/knock') data={result:{...history[0],spawnError:null},historyId:'demo-history'};
   else {res.writeHead(405);res.end('Documentation fixture: action unavailable');return;}
   res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));return;
  }
  if(url.pathname.startsWith('/auth/')){res.writeHead(403);res.end('No authentication in fixture');return;}
  const file=resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
  if(!file.startsWith(root+'/')){res.writeHead(403);res.end();return;}
  let body=await readFile(file);
  if(file.endsWith('.html'))body=Buffer.from(body.toString().replace('<head>',`<head><script>localStorage.setItem('fwknop-theme','dark');const originalFetch=window.fetch;window.fetch=(url,options)=>String(url).startsWith('https://ip.joor.net')?Promise.resolve(new Response('203.0.113.24')):originalFetch(url,options);</script>`));
  res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png'})[extname(file)]||'application/octet-stream');res.end(body);
 } catch {res.writeHead(404);res.end('Not found');}
}).listen(Number(process.env.DOCS_PORT||18879),'0.0.0.0',()=>console.log('Documentation fixture: http://localhost:18879'));
