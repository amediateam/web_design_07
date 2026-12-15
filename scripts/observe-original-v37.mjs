import {chromium} from 'playwright';import {mkdir,writeFile} from 'node:fs/promises';
const dir='evidence/v37';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true});const runs=[],errors=[],origin='https://kontu.io';
try{for(let run=1;run<=5;run++)for(const viewport of ['desktop','mobile']){
 const ctx=await browser.newContext({viewport:viewport==='desktop'?{width:1440,height:900}:{width:390,height:844},reducedMotion:'no-preference',serviceWorkers:'block',locale:'en-US',timezoneId:'UTC'});const page=await ctx.newPage();
 await ctx.route('**/*',route=>{const req=route.request(),u=new URL(req.url());return u.origin===origin&&['GET','HEAD'].includes(req.method())&&!/\/(?:api|analytics|collect|track|capture)(?:\/|$)/i.test(u.pathname)?route.continue():route.abort();});
 try{
 const response=await page.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:45000});if(response.status()!==200)throw Error('HTTP '+response.status());await page.locator('main').waitFor({timeout:15000});await page.evaluate(()=>document.fonts.ready);
 await page.evaluate(()=>{window.__kontuAudit={ids:new WeakMap(),animations:new WeakMap(),next:0,nextAnimation:0};});
 const samples=[];
 async function capture(section,phase,dwell){
 const batch=await page.evaluate(async({section,phase,dwell})=>{
  const e=document.querySelectorAll('main section')[section];if(!e)throw Error('missing section');const audit=window.__kontuAudit;
  const props=['opacity','transform','width','height','gridTemplateRows','strokeDashoffset','strokeDasharray','backgroundColor','color'];
  const path=el=>{if(!(el instanceof Element))return null;const out=[];for(let n=el;n&&n!==e;n=n.parentElement){if(!e.contains(n))return null;out.unshift(n.tagName.toLowerCase()+':'+([...n.parentElement.children].indexOf(n)));}return out.join('/');};
  const id=el=>{if(!el)return null;if(!audit.ids.has(el))audit.ids.set(el,++audit.next);return audit.ids.get(el);};
  const aid=a=>{if(!audit.animations.has(a))audit.animations.set(a,++audit.nextAnimation);return audit.animations.get(a);};
  const started=performance.now(),out=[];let n=0;
  do{const r=e.getBoundingClientRect();const animations=e.getAnimations({subtree:true}).slice(0,120).map(a=>{const f=a.effect,t=f?.target,style=t instanceof Element?getComputedStyle(t):null;return {id:aid(a),targetId:id(t),target:path(t),tag:t?.tagName||null,name:a.animationName||null,currentTime:typeof a.currentTime==='number'?a.currentTime:null,playState:a.playState,timing:f?.getTiming(),keyframes:f?.getKeyframes?.().map(k=>({offset:k.computedOffset,easing:k.easing,...Object.fromEntries(props.filter(p=>k[p]!==undefined).map(p=>[p,k[p]]))})),computed:style?Object.fromEntries(props.map(p=>[p,style[p]])):null};});
   const counts={};for(const el of e.querySelectorAll('*'))counts[el.tagName]=(counts[el.tagName]||0)+1;
   out.push({section,phase,index:n++,time:performance.now(),relativeMs:performance.now()-started,scrollY,intersection:Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))/Math.max(1,r.height),counts,animations});
   if(performance.now()-started>=dwell)break;await new Promise(r=>setTimeout(r,100));
  }while(n<50);return out;
 },{section,phase,dwell});samples.push(...batch);
 }
 for(let section=1;section<=6;section++){
  await page.evaluate(section=>{const e=document.querySelectorAll('main section')[section],r=e.getBoundingClientRect();scrollTo({top:Math.max(0,scrollY+r.top-innerHeight-8),behavior:'instant'});},section);
  await capture(section,'before',200);
  await page.evaluate(section=>{document.querySelectorAll('main section')[section].scrollIntoView({block:'center',behavior:'instant'});},section);
  await capture(section,'center',2400);
  await page.evaluate(section=>{const e=document.querySelectorAll('main section')[section],r=e.getBoundingClientRect();scrollTo({top:scrollY+r.bottom+8,behavior:'instant'});},section);
  await capture(section,'after',300);
 }
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(250);
 const reduced=await page.evaluate(()=>({matches:matchMedia('(prefers-reduced-motion: reduce)').matches,running:document.getAnimations().filter(a=>a.playState==='running').length}));
 runs.push({run,viewport,samples,reduced});
 }catch(e){errors.push({run,viewport,error:e.message.slice(0,500)});}finally{await ctx.close();}
}}finally{await browser.close();}
const summary={runs:runs.length,samples:runs.reduce((n,r)=>n+r.samples.length,0),animationRecords:runs.reduce((n,r)=>n+r.samples.reduce((m,s)=>m+s.animations.length,0),0),errors:errors.length};
await writeFile(dir+'/original-dwell.json',JSON.stringify({summary,runs,errors,limitations:'Passive sampled observations. IDs are per context, not stable across runs. Scroll phases are imposed; intersection does not prove original trigger threshold. Sampling can miss short-lived effects.'},null,2)+'\n');console.log('V37_ORIGINAL '+JSON.stringify(summary));if(errors.length||runs.length!==10)process.exitCode=1;
