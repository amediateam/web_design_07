import { mkdir,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const origin='https://kontu.io';
const MAX=80, LIMIT=12*1024*1024;
const records=[], edges=[], maps=[], skipped=[], queue=[], seen=new Set();
function safe(u){const x=new URL(u);x.search='';x.hash='';return x.href}
function add(ref,base,kind,reason){try{const u=new URL(ref,base);if(u.origin!==origin||u.username||u.password||u.protocol!=='https:'){skipped.push({kind,reason:'outside same origin'});return}u.hash='';edges.push({from:safe(base),to:safe(u),kind,reason});if(!seen.has(u.href)){seen.add(u.href);queue.push({url:u.href,kind});}}catch{}}
async function fetchBounded(url){const response=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'user-agent':'KontuRecoveryAudit/1.0'}});const reader=response.body?.getReader();const chunks=[];let size=0;try{if(reader)while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>LIMIT)throw Error('body limit exceeded');chunks.push(Buffer.from(value));}}finally{await reader?.cancel().catch(()=>{});}return {response,body:Buffer.concat(chunks)}}
function verifyMap(body,url){try{const m=JSON.parse(body.toString('utf8'));const ordinary=m.version===3&&Array.isArray(m.sources)&&typeof m.mappings==='string';const indexed=m.version===3&&Array.isArray(m.sections);return {url,valid:ordinary||indexed,kind:ordinary?'ordinary':indexed?'indexed':'invalid',sourceCount:ordinary?m.sources.length:null,embeddedCount:ordinary&&Array.isArray(m.sourcesContent)?m.sourcesContent.filter(s=>typeof s==='string').length:null,sectionCount:indexed?m.sections.length:null}}catch{return {url,valid:false,reason:'not JSON'}}}
function addMap(ref,base,reason){if(ref.startsWith('data:')){try{const comma=ref.indexOf(',');if(comma<0)throw Error('invalid data');const meta=ref.slice(0,comma);const payload=ref.slice(comma+1);const body=meta.includes(';base64')?Buffer.from(payload,'base64'):Buffer.from(decodeURIComponent(payload));maps.push(verifyMap(body,safe(base)+'#inline-map'))}catch{maps.push({url:safe(base)+'#inline-map',valid:false})}return}add(ref,base,'map',reason)}
function attr(tag,name){return tag.match(new RegExp('\\b'+name+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))','i'))?.slice(1).find(v=>v!==undefined)}
add('/',origin,'html','entry'); 
for(let i=0;i<queue.length&&i<MAX;i++){
 const {url,kind}=queue[i];try{
 const {response:r,body}=await fetchBounded(url), type=r.headers.get('content-type')||'', status=r.status;
 records.push({url:safe(url),kind,status,type,bytes:body.length,sha256:createHash('sha256').update(body).digest('hex')});
 if(status>=300&&status<400){const loc=r.headers.get('location');if(loc)add(loc,url,kind,'redirect');continue}
 if(!r.ok)continue;
 const content=body.toString('utf8');if(kind==='map'){maps.push(verifyMap(body,safe(url)));continue}
 const html=/text\/html/i.test(type)||/^\s*<!doctype html/i.test(content);
 if(html){if(kind!=='html')continue;for(const [tag] of content.matchAll(/<(?:script|link)\b[^>]*>/gi)){const src=attr(tag,'src'),href=attr(tag,'href'),rel=attr(tag,'rel')||'',as=attr(tag,'as')||'';if(src&&/^<script/i.test(tag))add(src,url,'js','script-src');if(href&&(/stylesheet/i.test(rel)||as==='style'))add(href,url,'css','stylesheet');if(href&&(/modulepreload/i.test(rel)||as==='script'))add(href,url,'js','preload');}continue}
 for(const key of ['sourcemap','x-sourcemap']){const ref=r.headers.get(key);if(ref)addMap(ref,url,key);}
 for(const match of content.matchAll(/(?:\/\/[#@]\s*sourceMappingURL\s*=\s*([^\s]+)|\/\*[#@]\s*sourceMappingURL\s*=\s*([^\s*]+)\s*\*\/)/g))addMap(match[1]||match[2],url,'sourceMappingURL');
 if(/\.(?:m?js|css)(?:$|\?)/i.test(url)){const x=new URL(url);x.pathname+='.map';add(x.href,url,'map','conventional suffix');}
 if(kind==='js'){for(const m of content.matchAll(/(?:\b(?:import|export)\s*(?:[^"'();]{0,200}?\bfrom\s*)?|\bimport\s*\(\s*)["']([^"']+)["']/g)){if(/^(?:\.{1,2}\/|\/|https:\/\/)/.test(m[1])&&/\.(?:m?js|css)(?:$|\?)/i.test(m[1]))add(m[1],url,/\.css(?:$|\?)/i.test(m[1])?'css':'js','literal import');}}
 if(kind==='css'){for(const m of content.matchAll(/@import\s+(?:url\(\s*)?["']([^"']+)["']/g))add(m[1],url,'css','css import');}
 }catch(e){records.push({url:safe(url),kind,error:String(e.message).slice(0,200)})}
}
const result={origin,generatedAt:new Date().toISOString(),limits:{maxRequests:MAX,maxBytes:LIMIT,scope:'same origin, literal imports only'},discovered:queue.length,truncated:queue.length>MAX,records,edges,maps,skippedCount:skipped.length};
await mkdir('evidence',{recursive:true});await writeFile('evidence/production-audit.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
if(!records.some(r=>r.kind==='html'&&r.status===200))process.exitCode=1;
