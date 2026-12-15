import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {endpointPair} from '../lab/motion/endpoint-v37.mjs';
import {easingAt} from '../lab/motion/engine-v36.mjs';
const out='evidence/v38';await mkdir(out,{recursive:true});
const hash=v=>createHash('sha256').update(v).digest('hex');
const sources=[],groups=new Map(),intervals=[],identity=[],gaps={},counts={};
const addGap=k=>{gaps[k]=(gaps[k]||0)+1};
const load=async path=>{try{const b=await readFile(path);sources.push({path,sha256:hash(b),bytes:b.length});return JSON.parse(b);}catch(e){if(e.code==='ENOENT')return null;throw e;}};
const historical=await load('evidence/v36/original-observations.json');
assert.ok(historical);assert.equal(historical.summary.runs,10);
const dwell=await load('evidence/v37/original-dwell.json');
const previous=await load('evidence/v37/endpoint-register.json');
const acceptance=await load('evidence/v37/acceptance.json');
const complete=!!(dwell&&previous&&acceptance&&dwell.summary.runs===10&&!dwell.summary.errors);
assert.ok(complete,'V3.7 artifacts required');assert.equal(acceptance.status,'PASS_SAMPLED_ENDPOINTS');assert.equal(acceptance.summary.failed,0);assert.equal(previous.summary.repeatedTracks,acceptance.summary.tracks);assert.equal(dwell.runs.length,10);assert.equal(dwell.runs.reduce((n,r)=>n+r.samples.length,0),dwell.summary.samples);assert.equal(dwell.runs.reduce((n,r)=>n+r.samples.reduce((m,s)=>m+s.animations.length,0),0),dwell.summary.animationRecords);
const gridPairs=new Map(),durationCounts={};let computedRecords=0;
for(const r of dwell.runs)for(const s of r.samples)for(const a of s.animations){if(a.computed)computedRecords++;const d=String(a.timing?.duration);durationCounts[d]=(durationCounts[d]||0)+1;if(a.keyframes?.some(k=>k.gridTemplateRows!==undefined)){const key=JSON.stringify(a.keyframes.map(k=>k.gridTemplateRows??null));const g=gridPairs.get(key)||{values:JSON.parse(key),observations:0};g.observations++;gridPairs.set(key,g);}}
for(const [source,data] of [['v36',historical],['v37',dwell]]){if(!data)continue;
 const seenRuns=new Set();
 for(const r of data.runs){const context=source+'|'+r.viewport+'|'+r.run;assert.ok(!seenRuns.has(context),'duplicate context');seenRuns.add(context);
 const ids=new Map(),sectionSamples=new Map();
 for(const [ordinal,s] of r.samples.entries()){
  const arr=sectionSamples.get(s.section)||[];arr.push(s);sectionSamples.set(s.section,arr);
  for(const a of s.animations){
   const duration=a.timing?.duration;counts[source+'|'+s.section+'|'+duration]=(counts[source+'|'+s.section+'|'+duration]||0)+1;
   if(a.targetId!=null){const k=String(a.targetId),v=ids.get(k)||{targetId:a.targetId,paths:new Set(),animationIds:new Set(),tags:new Set()};if(a.target!=null)v.paths.add(a.target);if(a.id!=null)v.animationIds.add(a.id);v.tags.add(a.tag);ids.set(k,v);}
   const t=a.timing,k=a.keyframes;
   if(!t||!Number.isFinite(t.duration)||t.duration<=0||!Number.isFinite(t.delay)||t.iterations!==1||t.direction!=='normal'||k?.length!==2||k[0].offset!==0||k[1].offset!==1){addGap('timing');continue;}
   for(const property of ['opacity','transform','width','height','gridTemplateRows','strokeDashoffset']){
    if(k[0][property]===undefined&&k[1][property]===undefined)continue;
    const ep=endpointPair(property,k[0][property],k[1][property]);if(!ep){addGap(property);continue;}
    if(!a.target){addGap('target');continue;}
    try{easingAt(t.easing,.5);easingAt(k[0].easing,.5);}catch{addGap('easing');continue;}
    const signature={viewport:r.viewport,section:s.section,property,...ep,duration:t.duration,delay:t.delay,easing:t.easing,frameEasing:k[0].easing,target:a.target,tag:a.tag};
    const id=hash(JSON.stringify(signature)).slice(0,24),g=groups.get(id)||{id,...signature,observations:0,bySource:{},refs:[]};g.observations++;
    const contexts=g.bySource[source]||[];if(!contexts.includes(context)){contexts.push(context);g.refs.push({source,context,ordinal,animationId:a.id??null,targetId:a.targetId??null});}g.bySource[source]=contexts;groups.set(id,g);
   }
  }
 }
 for(const v of ids.values())identity.push({context,targetId:v.targetId,paths:[...v.paths],animationIds:[...v.animationIds],tags:[...v.tags],status:v.paths.size>1?'PATH_CHANGED_WITHIN_CONTEXT':'CONTEXT_LOCAL_ID'});
 if(source==='v37')for(const [section,ss] of sectionSamples){for(let i=1;i<ss.length;i++){const a=ss[i-1],b=ss[i];const active=x=>x.animations.filter(a=>a.playState==='running').map(a=>a.id).sort();const before=active(a),after=active(b);if(JSON.stringify(before)!==JSON.stringify(after)||JSON.stringify(a.counts)!==JSON.stringify(b.counts))intervals.push({context,section,lowerMs:a.time,upperMs:b.time,phase:b.phase,intersection:[a.intersection,b.intersection],started:after.filter(x=>!before.includes(x)),ended:before.filter(x=>!after.includes(x)),status:'OBSERVED_INTERVAL_NOT_CAUSAL_TRIGGER'});}}
 }
}
const tracks=[...groups.values()].map(g=>({...g,status:Object.values(g.bySource).some(a=>a.length>=5)?'REPEATED_PATH_CANDIDATE':'HOLD_INSUFFICIENT_REPEATS'}));
const repeated=tracks.filter(g=>g.status==='REPEATED_PATH_CANDIDATE');
const summary={freshSamples:dwell.summary.samples,freshAnimationRecords:dwell.summary.animationRecords,computedRecords,constantTracks:repeated.filter(t=>t.from===t.to).length,changing585:repeated.filter(t=>t.duration===585&&t.from!==t.to).length,priorIntake:complete?'COMPLETE_ARTIFACTS':'HOLD_V37_ARTIFACTS_INCOMPLETE',priorAcceptance:acceptance?.status??null,tracks:tracks.length,repeatedPathTracks:repeated.length,rolling585:repeated.filter(t=>t.duration===585).length,opacity146:repeated.filter(t=>t.duration===146.25&&t.property==='opacity').length,byProperty:Object.fromEntries(['opacity','transform','width','height','gridTemplateRows','strokeDashoffset'].map(p=>[p,repeated.filter(t=>t.property===p).length])),identityRecords:identity.length,pathChanges:identity.filter(x=>x.status==='PATH_CHANGED_WITHIN_CONTEXT').length,eventIntervals:intervals.length,gaps};
await writeFile(out+'/integration-register.json',JSON.stringify({summary,sources,tracks,identity,intervals,counts,durationCounts,gridPairs:[...gridPairs.values()],limitations:'Path repetition is not cross-context object identity. Independent contexts counted within one source and viewport; no mixing run numbers. Missing properties and exact event causality remain HOLD.'},null,2)+'\n');
console.log('V38_INTAKE '+JSON.stringify(summary));
