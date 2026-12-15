import assert from 'node:assert/strict';
const base=process.env.SMOKE_BASE||'http://127.0.0.1:3100';
const routes=[['/',200,'Make a plan for your money.'],['/privacy',200,'Open original document'],['/terms',200,'Open original document'],['/missing-recovery-page',404,'Page not found']];
for(const [path,status,marker] of routes){const response=await fetch(base+path);const body=await response.text();assert.equal(response.status,status,path);assert.ok(body.includes(marker),path+' marker');assert.ok(body.includes('noindex'),path+' robots');console.log('PASS',path,status);}
const home=await (await fetch(base)).text();assert.ok(home.includes('https://app.kontu.io/signup'));assert.ok(home.includes('Personal budget'));assert.ok(home.includes('Billing period'));console.log('PASS SSR links and client island initial markup');
