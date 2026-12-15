import {readFile,writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const r=JSON.parse(await readFile('evidence/v33/browser-report.json','utf8'));
const prior=JSON.parse(await readFile('evidence/v33/acceptance.json','utf8'));
const pairs=prior.pairs;assert.equal(pairs.length,6);assert.equal(new Set(pairs.map(p=>p.viewport+'|'+p.scheme)).size,6);
const required=['faq-toggle','billing-radio-label','budget-slider','mockup-structure','member-filter','insights-mode','dynamic-reduced-motion'];
const checks=[];for(const view of ['desktop','mobile']){const v=r.interactions.find(x=>x.kind==='local'&&x.viewport===view);for(const name of [...required,...(view==='mobile'?['mobile-menu']:[])])checks.push({view,name,status:v?.checks.find(c=>c.name===name)?.status||'MISSING'});}
const regressions=pairs.filter(p=>p.delta>0.000001);
const geometryRegressions=pairs.filter(p=>p.geometryAfter>p.geometryBefore+1||p.pageHeightAfter>p.pageHeightBefore+1);
const failures=checks.filter(x=>x.status!=='PASS');
const status=regressions.length||geometryRegressions.length||failures.length||r.summary.localPageErrors?'HOLD':'PASS_SAMPLED_NONREGRESSION';
const report={status,pairs,regressions,geometryRegressions,checks,failures,limitations:'Comparison of measured viewport and section geometry; full source, typography, animation and visual parity remain HOLD. No automatic promotion.'};
await mkdir('evidence/v34',{recursive:true});await writeFile('evidence/v34/acceptance.json',JSON.stringify(report,null,2)+'\n');console.log('V34_ACCEPTANCE '+JSON.stringify({status,regressions,geometryRegressions,failures}));
