import {chromium} from 'playwright';import {mkdir,writeFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
const dir='evidence/v36';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true});const runs=[],errors=[];
const origin='https://kontu.io';
try{for(let run=1;run<=5;run++)for(const viewport of ['desktop','mobile']){
 const ctx=await browser.newContext({viewport:viewport==='desktop'?{width:1440,height:900}:{width:390,height:844},reducedMotion:'no-preference',serviceWorkers:'block',locale:'en-US',timezoneId:'UTC'});const page=await ctx.newPage();
 await ctx.route('**/*',route=>{const req=route.request(),u=new URL(req.url());return u.origin===origin&&['GET','HEAD'].includes(req.method())&&!/\/(?:api|analytics|collect|track|capture)(?:\/|$)/i.test(u.pathname)?route.continue():route.abort();});
 try{
 const response=await page.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:45000});if(response.status()!==200)throw Error('HTTP '+response.status());await page.locator('main').waitFor({timeout:15000});await page.evaluate(()=>document.fonts.ready);
 const samples=[];for(let section=1;section<=6;section++){
  for(const fraction of [0,.25,.5,1]){
   await page.evaluate(({section,fraction})=>{const e=document.querySelectorAll('main section')[section];if(!e)throw Error('missing section');const r=e.getBoundingClientRect();scrollTo({top:Math.max(0,scrollY+r.top-innerHeight+Math.min(r.height,innerHeight)*fraction),behavior:'instant'});},{section,fraction});await page.waitForTimeout(150);
   samples.push(await page.evaluate(({section,fraction})=>{const e=document.querySelectorAll('main section')[section],r=e.getBoundingClientRect();const path=el=>{if(!(el instanceof Element))return null;const out=[];for(let n=el;n&&n!==e;n=n.parentElement){if(!e.contains(n))return null;out.unshift(n.tagName.toLowerCase()+':'+([...n.parentElement.children].indexOf(n)));}return out.join('/');};
    const props=['opacity','transform','width','height','gridTemplateRows','strokeDashoffset','strokeDasharray','backgroundColor','color'];
    const animations=e.getAnimations({subtree:true}).slice(0,100).map(a=>{const effect=a.effect,target=effect?.target;return {name:a.animationName||null,target:path(target),tag:target?.tagName||null,time:typeof a.currentTime==='number'?a.currentTime:null,timing:effect?.getTiming(),keyframes:effect?.getKeyframes?.().map(k=>({offset:k.computedOffset,easing:k.easing,...Object.fromEntries(props.filter(p=>k[p]!==undefined).map(p=>[p,k[p]]))})),playState:a.playState};});
    return {section,fraction,time:performance.now(),scrollY,intersection:Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))/Math.max(1,r.height),rect:{top:r.top,height:r.height,width:r.width},animations};
   },{section,fraction}));
  }
 }
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(200);const reduced=await page.evaluate(()=>({matches:matchMedia('(prefers-reduced-motion: reduce)').matches,animations:document.getAnimations().length,running:document.getAnimations().filter(a=>a.playState==='running').length}));runs.push({run,viewport,samples,reduced});
 }catch(e){errors.push({run,viewport,error:e.message.slice(0,300)});}finally{await ctx.close();}
}}finally{await browser.close();}
const summary={runs:runs.length,samples:runs.reduce((n,r)=>n+r.samples.length,0),animationRecords:runs.reduce((n,r)=>n+r.samples.reduce((m,s)=>m+s.animations.length,0),0),targetPaths:runs.reduce((n,r)=>n+r.samples.reduce((m,s)=>m+s.animations.filter(a=>a.target!==null).length,0),0),errors:errors.length};
await writeFile(dir+'/original-observations.json',JSON.stringify({summary,runs,errors,limitations:'Controlled public page; third parties blocked. Scroll commands and measured intersection not original observer threshold or event causality. Target paths local to sampled DOM; original full state machine HOLD.'},null,2)+'\n');console.log('V36_ORIGINAL '+JSON.stringify(summary));if(errors.length||runs.length!==10)process.exitCode=1;
