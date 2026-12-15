import {readFile,writeFile,mkdir} from 'node:fs/promises';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
import {parseLinearStops} from '../lab/motion/engine-v36.mjs';
const path='evidence/v34/motion-oracle.json',raw=await readFile(path),o=JSON.parse(raw),prev=JSON.parse(await readFile('evidence/v35/motion-fixtures.json','utf8'));
const curves=new Map(),tracks=[],incomplete=[];
const names=['HeroMockup','Planning','MembersMockup','ProjectMockup','InsightsMockup','Currency'];
function endpoints(a){
 if(a.keyframes?.length!==2)return null;
 const [f,g]=a.keyframes;
 if(f.transform===undefined||g.transform===undefined)return null;
 const parse=v=>{if(v==='none')return {property:'translateY',value:0};let m=/^translateY\(([-.\d]+)px\)$/.exec(v);if(m)return {property:'translateY',value:+m[1]};m=/^translate\(0px, ([-.\d]+)px\)$/.exec(v);return m?{property:'translateY',value:+m[1]}:null;};
 const x=parse(f.transform),y=parse(g.transform);return x&&y?{property:x.property,from:x.value,to:y.value}:null;
}
const seen=new Set();
for(const t of o.timelines.filter(t=>t.kind==='original'))for(const [sample,p] of t.points.entries())for(const a of p.animations){
 if(!a.timing?.easing?.startsWith('linear('))continue;
 const e=a.timing.easing,id=createHash('sha256').update(e).digest('hex').slice(0,16),c=curves.get(id)||{id,easing:e,stops:parseLinearStops(e),observations:0,durations:[],sources:[]};
 c.observations++;if(!c.durations.includes(a.timing.duration))c.durations.push(a.timing.duration);
 if(!c.sources.some(s=>s.section===t.section&&s.viewport===t.viewport))c.sources.push({section:t.section,viewport:t.viewport,sample});curves.set(id,c);
 if(a.timing.duration!==585)continue;
 const ep=endpoints(a),source={path,section:t.section,viewport:t.viewport,sample,target:a.target,timing:a.timing,keyframes:a.keyframes};
 if(!ep){incomplete.push({section:t.section,viewport:t.viewport,sample,properties:a.keyframes?.map(k=>k.properties),status:'HOLD_MISSING_OR_UNSUPPORTED_ENDPOINTS'});continue;}
 const key=JSON.stringify([t.section,t.viewport,e,ep,a.timing.delay]);if(seen.has(key))continue;seen.add(key);
 tracks.push({id:'roll-'+tracks.length,component:names[t.section-1],viewport:t.viewport,...ep,duration:585,delay:a.timing.delay,easing:e,frameEasing:a.keyframes[0].easing,source,status:'OBSERVED_TWO_ENDPOINT_TRACK'});
}
assert.ok(curves.size);const spring=[...curves.values()].find(c=>c.durations.includes(585));assert.ok(spring);assert.equal(spring.stops.length,39);
const output={...prev,tracks:[...prev.tracks,...tracks],curves:[...curves.values()],rollingTracks:tracks,incomplete,sourceSha256:createHash('sha256').update(raw).digest('hex'),limitations:'Historical source samples. Curves replay exact observed stops; full physics, omitted endpoints, original trigger and state machine remain HOLD.'};
await mkdir('evidence/v36',{recursive:true});await writeFile('evidence/v36/motion-fixtures.json',JSON.stringify(output,null,2)+'\n');console.log('V36_FIXTURES '+JSON.stringify({curves:curves.size,springObservations:spring.observations,springStops:spring.stops.length,rollingTracks:tracks.length,incomplete:incomplete.length,tracks:output.tracks.length}));
