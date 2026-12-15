import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const r=JSON.parse(await readFile('evidence/v33/browser-report.json','utf8'));
const pairs=r.comparisons.filter(c=>c.kind==='local').map(c=>{const before=r.comparisons.find(x=>x.kind==='control'&&x.viewport===c.viewport&&x.scheme===c.scheme);assert.ok(before);const geometry=x=>x.sectionPairs.reduce((n,p)=>n+(p.target?Math.abs(p.original.y-p.target.y)+Math.abs(p.original.h-p.target.h):1e6),0)/x.sectionPairs.length;return {viewport:c.viewport,scheme:c.scheme,before:before.fraction,after:c.fraction,delta:c.fraction-before.fraction,geometryBefore:geometry(before),geometryAfter:geometry(c),pageHeightBefore:before.pageHeightError,pageHeightAfter:c.pageHeightError};});
assert.equal(pairs.length,6);
const localChecks=r.interactions.filter(x=>x.kind==='local').flatMap(x=>x.checks);
const regressions=pairs.filter(x=>x.delta>0.000001);
const report={pairs,meanBefore:pairs.reduce((n,x)=>n+x.before,0)/6,meanAfter:pairs.reduce((n,x)=>n+x.after,0)/6,regressions,localChecks,originalChecks:r.interactions.filter(x=>x.kind==='original').flatMap(x=>x.checks),status:regressions.length?'VISUAL_REGRESSION_HOLD':localChecks.every(x=>x.status==='PASS')?'PASS_SAMPLED_VIEWPORT_NONREGRESSION':'FUNCTIONAL_HOLD',limitations:'Viewport pixelmatch only; no full-page pixel parity, no original motion contract acceptance.'};
await writeFile('evidence/v33/acceptance.json',JSON.stringify(report,null,2)+'\n');console.log('V33_ACCEPTANCE '+JSON.stringify(report));
