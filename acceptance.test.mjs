import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {runBatch} from './acceptance/acceptance.mjs';
const file=name=>readFileSync('acceptance/'+name,'utf8');
const normalize=s=>s.replaceAll('\r\n','\n');
const command=(input,format)=>spawnSync(process.execPath,['acceptance/acceptance.mjs','acceptance/'+input,'acceptance/rules.json','--format',format],{encoding:'utf8'});
test('CSV and JSONL give the same blocked report. A single paid flag correction fixes it',()=>{
 const run=name=>runBatch(file(name),name.split('.').pop(),file('rules.json'));
 const report=run('orders.csv');
 assert.deepEqual(report,run('orders.jsonl'));
 assert.equal(report.summary.after,99);
 assert.equal(report.summary.regressed,0);
 assert.equal(report.issues[0].row,17);
 assert.deepEqual(report.issues[0].critical,['paid']);
 assert.equal(report.passed,false);
 assert.equal(run('corrected.jsonl').passed,true);
});
test('runner supports exit codes 1, 0 and 2',()=>{
 for(const [fixture,status] of [['orders.csv',1],['corrected.jsonl',0],['missing.jsonl',2]]){
   const result=command(fixture,'json');
   assert.equal(result.status,status);
   if(status===2)assert.equal(result.stdout,'');
   else assert.equal(JSON.parse(result.stdout).passed,status===0);
 }
});
test('built-in reports agree with provided fixtures and omit example identifiers',()=>{
 for(const [fmt,ext] of [['junit','xml'],['csv','csv'],['md','md']]){
   const out=command('orders.csv',fmt);
   assert.equal(out.status,1);
   assert.equal(normalize(out.stdout),normalize(file('expected.'+ext)));
   assert.doesNotMatch(out.stdout,/SO-700017|T-017|电话联系/);
 }
});
