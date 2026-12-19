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

const segment=name=>runBatch(file('channel/'+name),'csv',file('channel/rules.json'));
test('a 99.9% overall pass rate hides one failing row in a 10-order segment',()=>{
 const report=segment('channel.csv');
 assert.equal(report.summary.total,10);
 assert.equal(report.summary.after,9);
 assert.equal(report.summary.regressed,0);
 assert.equal(report.summary.hidden,1);
 assert.equal(report.issues[0].row,7);
 assert.equal(report.passed,false);
 assert.deepEqual(report.checks.filter(c=>!c.passed).map(c=>c.id),['passRate']);
 assert.equal(report.rules.minPassBps,9500);
 assert.equal((990+report.summary.after)/(990+report.summary.total),0.999);
});
test('correcting a single delivery cell passes the same threshold',()=>{
 const csv=file('channel/channel.csv');
 const fixed=file('channel/corrected.csv');
 const lines=csv.trim().split(/\r?\n/);
 const column=lines[0].split(',').indexOf('新版.delivery');
 assert.notEqual(column,-1);
 const target=lines[7].split(',');
 assert.equal(target[0],'R-997');
 assert.equal(target[column],'配送');
 target[column]='自提';
 assert.equal(csv.replace(lines[7],target.join(',')),fixed);
 const good=segment('corrected.csv');
 assert.equal(good.passed,true);assert.equal(good.summary.after,10);assert.equal(good.summary.hidden,0);
});
test('the channel CLI exposes a single failure then none in JUnit, without business values',()=>{
 for(const [name,status] of [['channel.csv',1],['corrected.csv',0]]){
   const cli=spawnSync(process.execPath,['acceptance/acceptance.mjs','acceptance/channel/'+name,'acceptance/channel/rules.json','--format','junit'],{encoding:'utf8'});
   assert.equal(cli.status,status);
   assert.ok(cli.stdout.includes('tests="6" failures="'+status+'"'));
   assert.doesNotMatch(cli.stdout,/R-997|未付款|备注漏提|配送/);
 }
});
test('agreement and coverage are independent on the two-order example',()=>{
 const folder='acceptance/coverage/';
 for(const [fixture,code,after,present,critical] of [['1-gap',1,2,1,0],['2-reference',1,1,2,1],['3-fixed',0,2,2,0]]){
  const cli=spawnSync(process.execPath,['acceptance/acceptance.mjs',folder+fixture+'.csv',folder+'rules.json','--format','json'],{encoding:'utf8'});
  assert.equal(cli.status,code);
  const run=JSON.parse(cli.stdout);
  assert.equal(run.summary.after,after);
  assert.equal(run.coverage[0].present,present);
  assert.equal(run.summary.criticalRows,critical);
  assert.doesNotMatch(cli.stdout,/DEMO-0|未付款|已付款/);
 }
});
