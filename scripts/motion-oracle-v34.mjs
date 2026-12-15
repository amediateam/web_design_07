import {readFile,writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const dir='evidence/v34';await mkdir(dir,{recursive:true});
const r=JSON.parse(await readFile('evidence/v33/browser-report.json','utf8'));
const profiles=r.mockupProfiles||[];
const rows=[],timelines=[],gaps=[];
for(const p of profiles)for(const rec of p.records){
 const samples=rec.samples;const first=samples[0]?.sampleTime;
 const points=samples.map(s=>({time:s.sampleTime,relativeMs:Number.isFinite(first)&&Number.isFinite(s.sampleTime)?s.sampleTime-first:null,scrollY:s.scrollY,svgCount:s.svgs.length,tags:s.tags,overflow:s.overflow,controls:s.controls,animations:s.animations.map(a=>({name:a.name,target:a.target,state:a.state,currentTime:a.currentTime,timing:a.timing,computedTiming:a.computedTiming,keyframes:a.keyframes}))}));
 const states=new Set(points.map(s=>JSON.stringify({tags:s.tags,controls:s.controls,svgCount:s.svgCount})));
 const signatures=new Set(points.flatMap(s=>s.animations.map(a=>JSON.stringify([a.name,a.target,a.timing,a.keyframes]))));
 const row={kind:p.kind,viewport:p.viewport,section:rec.index,samples:samples.length,svgMin:Math.min(...points.map(s=>s.svgCount)),svgMax:Math.max(...points.map(s=>s.svgCount)),maxAnimations:Math.max(...points.map(s=>s.animations.length)),uniqueAnimationSignatures:signatures.size,observedStructuralStates:states.size,overflowSamples:points.filter(s=>s.overflow).length};
 rows.push(row);timelines.push({...row,points});
 if(p.kind==='original'&&samples.length!==5)gaps.push({section:rec.index,viewport:p.viewport,status:'HOLD_INCOMPLETE_SAMPLING'});
}
const comparisons=[];
for(const a of rows.filter(x=>x.kind==='original')){const b=rows.find(x=>x.kind==='local'&&x.viewport===a.viewport&&x.section===a.section);if(b)comparisons.push({viewport:a.viewport,section:a.section,original:a,candidate:b,status:'OBSERVATION_NOT_STATE_MACHINE_PROOF'});else gaps.push({viewport:a.viewport,section:a.section,status:'HOLD_MISSING_CANDIDATE'});}
const localChecks=r.interactions.filter(x=>x.kind==='local').flatMap(x=>x.checks);
const originalChecks=r.interactions.filter(x=>x.kind==='original').flatMap(x=>x.checks);
const summary={profiles:profiles.length,sections:rows.length,samples:rows.reduce((n,x)=>n+x.samples,0),componentPairs:comparisons.length,originalStructuralStateChanges:rows.filter(x=>x.kind==='original'&&x.observedStructuralStates>1).length,localPassed:localChecks.filter(x=>x.status==='PASS').length,originalPassed:originalChecks.filter(x=>x.status==='PASS').length,originalUnresolved:originalChecks.filter(x=>x.status!=='PASS').length,motionChecks:(r.motionChecks||[]).length,gaps:gaps.length};
await writeFile(dir+'/motion-oracle.json',JSON.stringify({summary,rows,timelines,comparisons,gaps,localChecks,originalChecks,motionChecks:r.motionChecks||[],limitations:'Five nonuniform wall-clock samples per section. Structural state signatures omit text, attribute changes and SVG path values. No proof of exact transition function or lifecycle cleanup.'},null,2)+'\n');
console.log('V34_MOTION '+JSON.stringify(summary));
assert.equal(profiles.length,6);assert.equal(comparisons.length,12);assert.equal(summary.samples,180);
