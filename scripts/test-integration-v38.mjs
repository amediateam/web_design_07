import {readFile,writeFile} from 'node:fs/promises';import {createServer} from 'node:http';import assert from 'node:assert/strict';import {chromium} from 'playwright';import {sampleTrack} from '../lab/motion/endpoint-v37.mjs';
const data=JSON.parse(await readFile('evidence/v38/integration-register.json','utf8')),candidates=data.tracks.filter(t=>t.status==='REPEATED_PATH_CANDIDATE');
const records=[],ui=[],failures=[];
const server=createServer(async(req,res)=>{const p=req.url,allowed=['/lab/motion/v38.html','/lab/motion/integration-v38.mjs','/lab/motion/endpoint-v37.mjs','/lab/motion/engine-v36.mjs','/evidence/v38/accepted-tracks.json'];if(req.method!=='GET'||!allowed.includes(p)){res.writeHead(404).end();return;}try{const b=await readFile('.'+p);res.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html':p.endsWith('.json')?'application/json':'text/javascript'}).end(b);}catch{res.writeHead(404).end();}});
const browser=await chromium.launch({headless:true});
try{
 for(let run=1;run<=5;run++)for(const viewport of ['desktop','mobile']){
 const ctx=await browser.newContext({viewport:viewport==='desktop'?{width:1440,height:900}:{width:390,height:844}}),page=await ctx.newPage();
 try{await page.setContent('<div id="host" style="display:grid"><div id="probe" style="width:100px;height:20px;transform-origin:0 0"></div></div><svg><path id="path" d="M0 0L100 0" stroke="black"/></svg>');
 for(const t of candidates.filter(t=>t.viewport===viewport)){
 const times=[0,.25,.5,.75,1].map(p=>t.delay+p*t.duration);
 const values=await page.evaluate(({t,times})=>{const el=document.querySelector(t.kind==='strokeDashoffset'?'#path':t.kind==='gridTemplateRows'?'#host':'#probe'),transform=t.property==='transform',f=v=>transform?{transform:t.kind+'('+v+t.unit+')'}:{[t.property]:String(v)+t.unit};const a=el.animate([{...f(t.from),easing:t.frameEasing},f(t.to)],{duration:t.duration,delay:t.delay,easing:t.easing,fill:'both'});a.pause();const values=times.map(ms=>{a.currentTime=ms;const s=getComputedStyle(el);if(!transform)return parseFloat(s[t.property]);const m=new DOMMatrixReadOnly(s.transform);return t.kind==='translateY'?m.m42:t.kind==='translateX'?m.m41:t.kind==='scaleY'?m.m22:m.m11;});a.cancel();return values;},{t,times});
 for(const [i,ms] of times.entries()){const expected=sampleTrack(t,ms),actual=values[i],error=Math.abs(expected-actual),tolerance=['width','height','gridTemplateRows'].includes(t.kind)?.05:.002;records.push({id:t.id,run,viewport,ms,expected,actual,error,tolerance,status:Number.isFinite(actual)&&error<=tolerance?'PASS':'HOLD'});}
 }
 }finally{await ctx.close();}
 }
 const accepted=candidates.filter(t=>{const r=records.filter(x=>x.id===t.id);return r.length===25&&new Set(r.map(x=>x.run)).size===5&&r.every(x=>x.status==='PASS');}).map(t=>({...t,status:'PASS_SAMPLED_PATH_ENDPOINT'}));
 await writeFile('evidence/v38/accepted-tracks.json',JSON.stringify({tracks:accepted,limitations:'Controlled fill both numeric probes. No original full UI, trigger or physical model parity.'},null,2)+'\n');
 assert.ok(accepted.length,'no accepted tracks');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/lab/motion/v38.html';
 for(let run=1;run<=5;run++)for(const viewport of ['desktop','mobile']){
 const ctx=await browser.newContext({viewport:viewport==='desktop'?{width:1440,height:900}:{width:390,height:844},reducedMotion:'no-preference'}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{await page.goto(url);await page.locator('body[data-ready=true]').waitFor();assert.equal(await page.locator('#tracks option').count(),accepted.length);
 const t=accepted.find(t=>t.viewport===viewport);assert.ok(t);await page.selectOption('#tracks',t.id);await page.locator('#clock').fill(String(t.delay+t.duration));const actual=Number(await page.locator('#value').innerText());assert.ok(Math.abs(actual-sampleTrack(t,t.delay+t.duration))<.002);
 await page.locator('#play').click();assert.equal(await page.evaluate(()=>document.getAnimations().length),1);await page.locator('#stop').click();assert.equal(await page.evaluate(()=>document.getAnimations().length),0);
 await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#play').click();assert.equal(await page.evaluate(()=>document.getAnimations().length),0);await page.locator('#reset').click();assert.equal(errors.length,0);ui.push({run,viewport,status:'PASS'});
 }catch(e){failures.push({run,viewport,error:e.message.slice(0,400)});}finally{await ctx.close();}
 }
 const summary={candidateTracks:candidates.length,acceptedTracks:accepted.length,heldTracks:candidates.length-accepted.length,numericComparisons:records.length,passed:records.filter(r=>r.status==='PASS').length,uiPassed:ui.length,uiFailed:failures.length,rolling585:accepted.filter(t=>t.duration===585).length,opacity146:accepted.filter(t=>t.duration===146.25&&t.property==='opacity').length,priorIntake:data.summary.priorIntake};
 await writeFile('evidence/v38/acceptance.json',JSON.stringify({summary,records,ui,failures,status:failures.length?'UI_HOLD':data.summary.priorIntake!=='COMPLETE_ARTIFACTS'?'PASS_LAB_HISTORICAL_ONLY':'PASS_LAB_SAMPLED',limitations:'Only tested endpoints promoted; full original state machine and thresholds remain HOLD.'},null,2)+'\n');console.log('V38_ACCEPT '+JSON.stringify(summary));if(failures.length)process.exitCode=1;
}finally{await browser.close();if(server.listening)await new Promise(r=>server.close(r));}
