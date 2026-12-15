import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const lock=JSON.parse(await readFile('apps/kontu-next/package-lock.json','utf8'));const manifest=JSON.parse(await readFile('apps/kontu-next/package.json','utf8'));const versions=Object.fromEntries([...Object.keys(manifest.dependencies),...Object.keys(manifest.devDependencies)].map(k=>[k,lock.packages['node_modules/'+k]?.version]));for(const [k,v] of Object.entries(versions))assert.ok(v,k);console.log('V21_RESOLVED '+JSON.stringify(versions));
