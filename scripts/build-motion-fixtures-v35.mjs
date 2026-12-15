import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const path='evidence/v34/motion-oracle.json',raw=await readFile(path),o=JSON.parse(raw);
const names=['HeroMockup','Planning','MembersMockup','ProjectMockup','InsightsMockup','Currency'];
const profiles=o.timelines.filter(x=>x.kind==='original').map(t=>({component:names[t.section-1],viewport:t.viewport,samples:t.points.map((p,i)=>({index:i,ms:p.relativeMs,tags:p.tags,svgCount:p.svgCount,controls:p.controls,animationCount:p.animations.length,scrollY:p.scrollY}))}));
assert.equal(profiles.length,12);
const specs=[
 [1,'fade',a=>a.name==='hero-fade'&&a.timing.delay===1110,'opacity',0,1],
 [1,'rise',a=>a.name==='hero-rise'&&a.timing.delay===1190,'translateY',6,0],
 [2,'press',a=>a.target==='BUTTON'&&a.timing.duration===200&&a.keyframes[1]?.transform==='scale(0.97)','scale',1,.97],
 [2,'panel',a=>a.timing.duration===300&&a.keyframes[0]?.transform==='translateY(4px)','translateY',4,0],
 [3,'member',a=>a.timing.duration===400&&a.keyframes[0]?.transform==='scale(0.85)','scale',.85,1],
 [4,'project',a=>a.timing.duration===600&&a.keyframes[0]?.transform==='translateY(6px)','translateY',6,0],
 [5,'bar',a=>a.timing.duration===1400&&a.timing.delay===440&&a.keyframes[0]?.transform==='scaleX(0)','scaleX',0,1],
 [6,'currency',a=>a.timing.duration===146.25&&a.keyframes[0]?.opacity==='0'&&a.keyframes[1]?.opacity==='1','opacity',0,1]
];
const tracks=[];
for(const viewport of ['desktop','mobile'])for(const [section,id,match,property,from,to] of specs){
 const t=o.timelines.find(x=>x.kind==='original'&&x.viewport===viewport&&x.section===section);
 let found=null;for(const [sample,p] of t.points.entries()){const a=p.animations.find(a=>a.keyframes?.length===2&&a.timing&&match(a));if(a){found={a,sample};break;}}
 assert.ok(found,viewport+':'+id);
 const {a,sample}=found;
 tracks.push({id:viewport+'-'+id,component:names[section-1],viewport,property,from,to,duration:a.timing.duration,delay:a.timing.delay,easing:a.timing.easing,frameEasing:a.keyframes[0].easing,source:{path,section,viewport,sample,target:a.target,originalName:a.name,timing:a.timing,keyframes:a.keyframes},status:'OBSERVED_TRACK_PARAMETERS_LAB_REPLAY'});
}
const output={sourceSha256:createHash('sha256').update(raw).digest('hex'),profiles,tracks,limitations:'State checkpoints replay observed structure only; transition times are sample times, not event onset. Selected complete two-keyframe numeric tracks; other properties, spring paths, target identity, trigger thresholds and full original state machines HOLD.'};
await mkdir('evidence/v35',{recursive:true});await writeFile('evidence/v35/motion-fixtures.json',JSON.stringify(output,null,2)+'\n');
console.log('V35_FIXTURES '+JSON.stringify({profiles:profiles.length,checkpoints:profiles.reduce((n,p)=>n+p.samples.length,0),tracks:tracks.length}));
