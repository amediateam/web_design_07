import ts from 'typescript';
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const prior=JSON.parse(await readFile('evidence/v21/classification.json','utf8'));
const chunks=JSON.parse(await readFile('evidence/v2-original/deep-v2.json','utf8')).chunks;
const dir='evidence/v3';await mkdir(dir,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const walk=(n,f)=>{f(n);ts.forEachChild(n,x=>walk(x,f));};
const literal=n=>n&&(ts.isNumericLiteral(n)||ts.isStringLiteral(n))?n.text:null;
const prop=n=>ts.isPropertyAccessExpression(n)?n.name.text:ts.isElementAccessExpression(n)?literal(n.argumentExpression):null;
const targetIds=new Set(prior.imports.filter(x=>!x.factoryCandidates.length).map(x=>x.id));
const assignments=[],missingIdSites=[],chunkRecords=[],errors=[];
for(const c of chunks){try{const u=new URL(c.url);if(u.origin!=='https://kontu.io')throw Error('origin');const r=await fetch(u,{redirect:'manual',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('HTTP '+r.status);const rd=r.body.getReader(),parts=[];let size=0;try{while(true){const {done,value}=await rd.read();if(done)break;size+=value.byteLength;if(size>12*1024*1024)throw Error('size limit');parts.push(Buffer.from(value));}}finally{await rd.cancel().catch(()=>{});}const b=Buffer.concat(parts),digest=hash(b),sf=ts.createSourceFile(c.url,b.toString(),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
walk(sf,n=>{if(u.pathname.includes('turbopack-')&&ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.EqualsToken&&['r','i','s'].includes(prop(n.left))){const rhs=n.right;assignments.push({method:prop(n.left),offset:n.getStart(sf),receiver:ts.SyntaxKind[n.left.expression.kind],receiverText:n.left.expression.getText(sf).slice(0,80),rhsKind:ts.SyntaxKind[rhs.kind],rhsName:ts.isIdentifier(rhs)?rhs.text:null,rhsHash:hash(rhs.getText(sf)),digestMatch:digest===c.sha256,status:'ASSIGNMENT_CANDIDATE'});}
const id=literal(n);if(targetIds.has(id)){const p=n.parent;missingIdSites.push({id,chunk:c.url,offset:n.getStart(sf),parentKind:ts.SyntaxKind[p.kind],parentProperty:ts.isCallExpression(p)?prop(p.expression):null,digestMatch:digest===c.sha256,status:'LITERAL_SITE_NOT_FACTORY_PROOF'});}});
chunkRecords.push({url:c.url,digest,match:digest===c.sha256,parseDiagnostics:sf.parseDiagnostics.length});}catch(e){errors.push({url:c.url,error:e.message});}}
const report={upstream:{r:'CommonJS require',i:'ESM import',s:'ESM export registration'},assignments,missingIdSites,chunkRecords,errors,summary:{chunks:chunkRecords.length,matching:chunkRecords.filter(c=>c.match).length,assignmentCandidates:assignments.length,missingIdSites:missingIdSites.length,missingIdsWithSites:new Set(missingIdSites.map(x=>x.id)).size,unresolvedIds:[...targetIds],errors:errors.length}};
await writeFile(dir+'/runtime-static.json',JSON.stringify(report,null,2)+'\n');console.log('V3_STATIC '+JSON.stringify({summary:report.summary,assignments}));if(errors.length||chunkRecords.length!==chunks.length)process.exitCode=1;
