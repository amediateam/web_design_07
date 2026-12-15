import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {valueAt,stateAt,createMotionController} from '../lab/motion/engine.mjs';
const fixtures=JSON.parse(await readFile('evidence/v35/motion-fixtures.json','utf8'));
const records=[],stateChecks=[],lifecycle=[];
const browser=await chromium.launch({headless:true});
try{for(let run=1;run<=5;run++)for(const viewport of ['desktop','mobile']){
 const context=await browser.newContext({viewport:viewport==='desktop'?{width:1440,height:900}:{width:390,height:844},reducedMotion:'no-preference'});const page=await context.newPage();
 try{
 await page.setContent('<div id="probe" style="width:100px;height:20px;transform-origin:0 0"></div>');
 for(const t of fixtures.tracks.filter(x=>x.viewport===viewport)){
  const times=[t.delay,t.delay+t.duration*.25,t.delay+t.duration*.5,t.delay+t.duration*.75,t.delay+t.duration];
  const actual=await page.evaluate(({t,times})=>{const el=document.querySelector('#probe');const style=v=>t.property==='opacity'?{opacity:String(v)}:{transform:t.property+'('+v+(t.property==='translateY'?'px':'')+')'};const a=el.animate([{...style(t.from),offset:0,easing:t.frameEasing},{...style(t.to),offset:1}],{delay:t.delay,duration:t.duration,easing:t.easing,fill:'both'});a.pause();const results=times.map(ms=>{a.currentTime=ms;const s=getComputedStyle(el);if(t.property==='opacity')return +s.opacity;const m=new DOMMatrixReadOnly(s.transform);return t.property==='translateY'?m.m42:m.m11;});a.cancel();return results;},{t,times});
  for(let i=0;i<times.length;i++){const expected=valueAt(t,times[i]),error=Math.abs(actual[i]-expected);records.push({run,viewport,track:t.id,ms:times[i],expected,actual:actual[i],error});assert.ok(error<.002,t.id+' '+error);}
  assert.equal(valueAt(t,0,true),t.to);
 }
 for(const p of fixtures.profiles.filter(x=>x.viewport===viewport)){for(const s of p.samples){assert.deepEqual(stateAt(p,s.ms),s);stateChecks.push({run,viewport,component:p.component,sample:s.index,status:'PASS_REPLAY'});}}
 // Independent fake-clock lifecycle: exact resource accounting, not original browser cleanup proof.
 const profile=fixtures.profiles.find(x=>x.viewport===viewport),tracks=fixtures.tracks.filter(x=>x.viewport===viewport&&x.component===profile.component);let time=0,id=0,cb,listener,disconnected=0,removed=0;const frames=new Map(),renders=[];
 const preference={matches:false,addEventListener(_,f){listener=f;},removeEventListener(_,f){assert.equal(f,listener);removed++;}};
 const controller=createMotionController({profile,tracks,render:s=>renders.push(s),observe:f=>{cb=f;return()=>disconnected++;},preference,clock:()=>time,request:f=>{frames.set(++id,f);return id;},cancel:i=>frames.delete(i)});
 cb(true);assert.equal(frames.size,1);time=125;const [key,fn]=frames.entries().next().value;frames.delete(key);fn();assert.ok(renders.length>=2);cb(false);assert.equal(frames.size,0);cb(true);assert.equal(frames.size,1);preference.matches=true;listener();assert.equal(frames.size,0);assert.ok(renders.at(-1).reduced);controller.dispose();controller.dispose();assert.equal(disconnected,1);assert.equal(removed,1);assert.equal(frames.size,0);lifecycle.push({run,viewport,status:'PASS_FAKE_CLOCK',disconnected,removed,pending:frames.size});
 }finally{await context.close();}
}}finally{await browser.close();}
const summary={independentContexts:10,numericComparisons:records.length,maxError:Math.max(...records.map(r=>r.error)),stateReplayChecks:stateChecks.length,lifecycleChecks:lifecycle.length,tracks:fixtures.tracks.length};
await writeFile('evidence/v35/lab-acceptance.json',JSON.stringify({summary,records,stateChecks,lifecycle,status:'PASS_LAB_SAMPLED',limitations:'WAAPI comparison uses measured numeric parameters with a controlled both fill; no original live trajectory, trigger, fill behavior or full state-machine parity claimed.'},null,2)+'\n');console.log('V35_LAB '+JSON.stringify(summary));
