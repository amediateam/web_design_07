import {readFile,writeFile,mkdir} from 'node:fs/promises';import {createHash} from 'node:crypto';import {endpointPair} from '../lab/motion/endpoint-v37.mjs';import {easingAt} from '../lab/motion/engine-v36.mjs';
const dir='evidence/v37';await mkdir(dir,{recursive:true});
const sources=['evidence/v36/original-observations.json',dir+'/original-dwell.json'];
const groups=new Map(),sequences=[],gaps={};let observations=0;
const hash=x=>createHash('sha256').update(x).digest('hex');
for(const path of sources){
 let data;try{data=JSON.parse(await readFile(path,'utf8'));}catch(e){if(e.code==='ENOENT')continue;throw e;}
 for(const r of data.runs){
  for(const s of r.samples)for(const a of s.animations){observations++;
   const t=a.timing,k=a.keyframes;if(!t||typeof t.duration!=='number'||t.duration<=0||k?.length!==2||k[0].offset!==0||k[1].offset!==1||t.iterations!==1||t.direction!=='normal'){gaps.unsupportedTiming=(gaps.unsupportedTiming||0)+1;continue;}
   for(const property of ['opacity','transform','width','height','gridTemplateRows','strokeDashoffset']){
    if(k[0][property]===undefined&&k[1][property]===undefined)continue;
    const ep=endpointPair(property,k[0][property],k[1][property]);if(!ep){gaps[property]=(gaps[property]||0)+1;continue;}
    try{easingAt(t.easing,.5);easingAt(k[0].easing,.5);}catch{gaps.easing=(gaps.easing||0)+1;continue;}
    const signature={viewport:r.viewport,section:s.section,property,...ep,duration:t.duration,delay:t.delay,easing:t.easing,frameEasing:k[0].easing};
    const key=hash(JSON.stringify(signature));const g=groups.get(key)||{id:key.slice(0,20),...signature,sources:[],targets:[]};
    const origin={path,run:r.run,viewport:r.viewport,section:s.section,sample:s.index??s.fraction,target:a.target,animationId:a.id??null};
    if(!g.sources.some(x=>x.path===path&&x.run===r.run))g.sources.push(origin);
    if(!g.targets.includes(a.target)&&a.target!==null)g.targets.push(a.target);groups.set(key,g);
   }
  }
  if(path.endsWith('original-dwell.json'))for(let section=1;section<=6;section++){
   const samples=r.samples.filter(s=>s.section===section);if(!samples.length)continue;
   const start=samples[0].time;const checkpoints=samples.map(s=>({ms:s.time-start,phase:s.phase,intersection:s.intersection,counts:s.counts,active:s.animations.filter(a=>a.playState==='running').length}));
   const changes=[];for(let i=1;i<checkpoints.length;i++){const a=checkpoints[i-1],b=checkpoints[i];if(JSON.stringify(a.counts)!==JSON.stringify(b.counts)||a.active!==b.active)changes.push({lowerMs:a.ms,upperMs:b.ms,from:a.active,to:b.active,phase:b.phase});}
   sequences.push({viewport:r.viewport,run:r.run,section,checkpoints,changes,status:'OBSERVED_INTERVALS_NOT_EVENT_CAUSALITY'});
  }
 }
}
const all=[...groups.values()].map(g=>({...g,independentRuns:new Set(g.sources.map(s=>s.run)).size,status:new Set(g.sources.map(s=>s.run)).size>=5?'REPEATED_ENDPOINT_CANDIDATE':'HOLD_INSUFFICIENT_RUNS'}));
// Exact per-viewport signatures; no cross-run target-identity claim.
const accepted=all.filter(g=>g.status==='REPEATED_ENDPOINT_CANDIDATE');
const summary={observations,uniqueTracks:all.length,repeatedTracks:accepted.length,rolling585:accepted.filter(t=>t.duration===585).length,opacity146:accepted.filter(t=>t.duration===146.25&&t.property==='opacity').length,byProperty:Object.fromEntries(['opacity','transform','width','height','gridTemplateRows','strokeDashoffset'].map(p=>[p,accepted.filter(t=>t.property===p).length])),sequences:sequences.length,transitionIntervals:sequences.reduce((n,s)=>n+s.changes.length,0),gaps};
await writeFile(dir+'/endpoint-register.json',JSON.stringify({summary,tracks:all,sequences,limitations:'Repeated signatures across five run numbers, not proof of stable DOM identity or full original physics. Missing/unsupported endpoints retained as gaps.'},null,2)+'\n');console.log('V37_ENDPOINTS '+JSON.stringify(summary));
