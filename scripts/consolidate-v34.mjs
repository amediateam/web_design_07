import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const out='evidence/v34';await mkdir(out,{recursive:true});
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const v2=await read('evidence/v2-original/deep-v2.json');
const v31=await read('evidence/v31/runtime-semantic.json');
const v32=await read('evidence/v32/runtime-semantic.json');
const v33=await read('evidence/v33/runtime-semantic.json');
assert.equal(v33.summary.matching,10);assert.equal(v33.summary.errors,0);
const groups=new Map(),byId=new Map();
function add(chunk,start,end,bodyHash,ids,source){
  assert.ok(chunk&&Number.isInteger(start)&&Number.isInteger(end)&&/^[a-f0-9]{64}$/.test(bodyHash));
  const key=[chunk,start,end,bodyHash].join('|');
  const g=groups.get(key)||{key,chunk,start,end,bodyHash,ids:[],sources:[]};
  g.ids=[...new Set([...g.ids,...ids.map(String)])].sort();g.sources=[...new Set([...g.sources,source])];groups.set(key,g);
  for(const id of ids.map(String)){const keys=byId.get(id)||new Set();keys.add(key);byId.set(id,keys);}
}
for(const m of v2.modules)add(m.url,m.start,m.end,m.bodyHash,m.ids,'V2');
for(const a of v32.returnArrays)for(const m of a.entries)add(a.chunk,m.start,m.end,m.hash,[m.id],'V32_RETURN');
for(const a of v33.registrationProofs)for(const m of a.entries)add(a.chunk,m.start,m.end,m.bodyHash,[m.id],'V33_IIFE');
const conflicts=[...byId].filter(([,keys])=>keys.size>1).map(([id,keys])=>({id,keys:[...keys],status:'CONFLICT_HOLD'}));
const sites=new Map();
function call(c,source){
 const key=[c.chunk,c.offset,c.method].join('|');const ids=(c.from||[c.id]).map(String);const row=sites.get(key)||{key,chunk:c.chunk,offset:c.offset,method:c.method,targets:[],sourceIds:[],sources:[]};
 row.targets=[...new Set([...row.targets,c.to===null||c.to===undefined?null:String(c.to)])];row.sourceIds=[...new Set([...row.sourceIds,...ids])];row.sources=[...new Set([...row.sources,source])];sites.set(key,row);
}
for(const e of v31.edges)call(e,'V31');for(const e of v33.edges)call(e,'V33');for(const e of v33.expandedCalls)call(e,'V33_RETURN');
const calls=[...sites.values()].map(s=>({...s,category:s.method==='s'?'EXPORT_REGISTRATION_CANDIDATE':s.method==='r'?'CJS_REQUIRE_CANDIDATE':'ESM_IMPORT_CANDIDATE',targetObserved:s.method!=='s'&&s.targets.length===1&&byId.has(s.targets[0]),status:'LEXICAL_ONLY_RUNTIME_HOLD'}));
const flight=v2.flightImports.map(f=>({...f,factoryKeys:[...(byId.get(String(f.id))||[])],status:byId.has(String(f.id))?'STATIC_FACTORY_CANDIDATE':'HOLD'}));
const methods=v33.methods.map(m=>({...m,upstreamInterpretation:{r:'CommonJS require',i:'ESM import',s:'ESM export registration'}[m.method],status:'LEXICAL_TARGET_VERIFIED_RUNTIME_CONTRACT_HOLD'}));
const summary={factoryGroups:groups.size,uniqueIds:byId.size,aliasGroups:[...groups.values()].filter(g=>g.ids.length>1).length,conflictingIds:conflicts.length,uniqueCallSites:calls.length,importCandidates:calls.filter(c=>c.method!=='s').length,exportCandidates:calls.filter(c=>c.method==='s').length,knownImportTargets:calls.filter(c=>c.targetObserved).length,ambiguousCallTargets:calls.filter(c=>c.targets.length>1).length,flightRows:flight.length,flightRowsMatched:flight.filter(f=>f.factoryKeys.length).length,flightUniqueMatched:new Set(flight.filter(f=>f.factoryKeys.length).map(f=>String(f.id))).size,registrationSites:v33.registrationProofs.length,consumerCandidates:v33.runtimeConsumerSites.length};
const report={summary,groups:[...groups.values()],conflicts,calls,flight,methods,runtimeConsumerSites:v33.runtimeConsumerSites,limitations:'Static metadata only. No execution proof for runtime consumer or semantic graph; aliases are shared byte ranges, not necessarily interchangeable exports.'};
await writeFile(out+'/module-graph.json',JSON.stringify(report,null,2)+'\n');
const csv=rows=>rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n')+'\n';
await writeFile(out+'/module-index.csv',csv([['chunk','start','end','body_sha256','ids','sources'],...report.groups.map(g=>[g.chunk,g.start,g.end,g.bodyHash,g.ids.join('|'),g.sources.join('|')])]));
const evidencePaths=['evidence/v2-original/deep-v2.json','evidence/v31/runtime-semantic.json','evidence/v32/runtime-semantic.json','evidence/v33/runtime-semantic.json'];
await writeFile(out+'/source-digests.json',JSON.stringify(await Promise.all(evidencePaths.map(async path=>({path,sha256:createHash('sha256').update(await readFile(path)).digest('hex')}))),null,2)+'\n');
console.log('V34_GRAPH '+JSON.stringify(summary));
