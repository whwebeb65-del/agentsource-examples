import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmdirSync,unlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {evaluate,makeTask,reportJSON} from './guides/order-regression.mjs';

const script=fileURLToPath(new URL('./guides/order-regression.mjs',import.meta.url));
const fixture=fileURLToPath(new URL('./guides/orders.jsonl',import.meta.url));
const orders=readFileSync(fixture,'utf8');
const lines=rows=>rows.map(row=>JSON.stringify(row)).join('\n');
const one=(expected,before,after)=>lines([{id:'A',expected,before,after}]);

test('equal scores hide two new failures and two fixes in the twelve synthetic orders',()=>{
  const {summary,rows}=evaluate(orders);
  assert.deepEqual(summary,{total:12,before:10,after:10,regressed:2,fixed:2,failed:0,stable:8});
  assert.deepEqual(rows.filter(x=>x.state==='regressed').map(x=>x.id),['CN-001','CN-003']);
  assert.deepEqual(rows.filter(x=>x.state==='fixed').map(x=>x.id),['CN-002','CN-004']);
  assert.deepEqual(rows[0].now.entries,[{path:'$.paid',expected:'false',got:'"false"'}]);
  assert.deepEqual(rows[2].now.entries,[{path:'$.id',expected:'"9007199254740993"',got:'"9007199254740992"'}]);
});

test('model task contains only the case id, source and instruction, without answer keys',()=>{
  const prompt=makeTask(orders);
  const input=orders.trim().split('\n').map(line=>JSON.parse(line));
  const tasks=prompt.split('\n').filter(line=>line.startsWith('{')).map(line=>JSON.parse(line));
  assert.deepEqual(tasks,input.map(({id,source,task})=>({id,source,task})));
  const blind=makeTask(lines([{id:'A',source:'原文',task:'规则',expected:'PRIVATE1',before:'PRIVATE2',after:'PRIVATE3'}]));
  assert.doesNotMatch(blind,/PRIVATE/);
  assert.throws(()=>makeTask('{"id":"A","source":"text"}'),/task/);
});

test('decimal equivalence does not collapse large adjacent integers, underflow or overflow',()=>{
  const line='{"id":"D","expected":[9007199254740993,0.0100,1e-500,1e500,0],'+
    '"before":[90071992547409930e-1,1e-2,0.1e-499,100e498,-0],'+
    '"after":[9007199254740992,0.0100000000000000001,0,2e500,0]}';
  const [row]=evaluate(line).rows;
  assert.equal(row.state,'regressed');
  assert.equal(row.now.total,4);
  assert.deepEqual(row.now.entries[0],{path:'$[0]',expected:'9007199254740993',got:'9007199254740992'});
  assert.equal(row.raw,line);
});

test('ignore object order but track array order, null, missing, extra and unusual keys',()=>{
  const [row]=evaluate(one(
    {'x.y':[true,null],n:1}, {n:1,'x.y':[true,null]}, {'x.y':[null,true],extra:null}
  )).rows;
  assert.equal(row.state,'regressed');
  assert.deepEqual(row.now.entries.map(e=>e.path).sort(),['$["x.y"][0]','$["x.y"][1]','$.n','$.extra'].sort());
  const quoted='{"id":"P","expected":{"__proto__":2},"before":{"__proto__":2},"after":{}}';
  assert.equal(evaluate(quoted).rows[0].now.entries[0].path,'$.__proto__');
});

test('align by id across shuffled fenced responses, then export and replay exact values',()=>{
  const refs='{"id":"A","expected":9007199254740993}\n{"id":"B","expected":{"flag":true}}';
  const before='{"id":"B","output":{"flag":false}}\n{"id":"A","output":9007199254740993}';
  const after='{"id":"A","output":9007199254740992}\n{"id":"B","output":{"flag":true}}';
  const pair=evaluate(refs,'\x60\x60\x60jsonl\r\n'+before+'\r\n\x60\x60\x60',after);
  assert.deepEqual(pair.rows.map(r=>[r.id,r.state]),[['A','regressed'],['B','fixed']]);
  assert.equal(pair.rows[0].now.entries[0].expected,'9007199254740993');
  assert.deepEqual(evaluate(pair.rows.map(r=>r.raw).join('\n')),pair);
});

test('reject duplicate decoded keys, missing fields, repeated ids and incomplete batches',()=>{
  const valid=one(1,1,1);
  const out='{"id":"A","output":1}';
  for(const bad of ['', '[]', '{', '{"id":"A"}', valid+'\n'+valid,
    '{"id":"A","expected":{"x":1,"\\u0078":2},"before":1,"after":1}']){
    assert.throws(()=>evaluate(bad));
  }
  for(const bad of [out.replace('"A"','"Z"'), out+'\n'+out, '{}',out+'\n{"id":"Z","output":1}']){
    assert.throws(()=>evaluate(valid,bad,out));
    assert.throws(()=>evaluate(valid,out,bad));
  }
  assert.throws(()=>evaluate(valid,out));
  assert.throws(()=>evaluate(valid,undefined,out));
});

test('enforce row, line length, file and depth limits before producing a score',()=>{
  const batch=lines(Array.from({length:1000},(_,i)=>({id:String(i),expected:1,before:1,after:1})));
  assert.equal(evaluate(batch).summary.stable,1000);
  assert.throws(()=>evaluate(batch+'\n'+one(1,1,1)));
  assert.throws(()=>evaluate(one('a'.repeat(30000),1,1)));
  assert.throws(()=>evaluate(' '.repeat(1000000)+one(1,1,1)));
  assert.throws(()=>evaluate('{"id":"A","expected":'+'['.repeat(50)+'1'+']'.repeat(50)+',"before":1,"after":1}'));
});

test('reports contain ids, counts and limited paths without the source or field values',()=>{
  const data=lines([{id:'X',source:'PRIVATE1',expected:Array(9).fill('PRIVATE2'),before:[],after:Array(9).fill('PRIVATE3')}]);
  const result=evaluate(data);
  const report=reportJSON(result);
  assert.doesNotMatch(report,/PRIVATE|expected|source|raw/);
  const {summary,rows:[row]}=JSON.parse(report);
  assert.equal(summary.failed,1);
  assert.equal(row.afterErrors,9);
  assert.equal(row.afterPaths.length,6);
  assert.equal(row.beforeErrors,9);
  assert.equal(row.beforePaths.length,6);
});

const cli=(...files)=>spawnSync(process.execPath,[script,...files],{encoding:'utf8',windowsHide:true,timeout:10000});
test('CLI exits 1 for regressions and 2 for invalid model files, with no partial report',()=>{
  const sample=cli(fixture);
  assert.equal(sample.status,1,sample.stderr);
  assert.deepEqual(JSON.parse(sample.stdout),JSON.parse(reportJSON(evaluate(orders))));
  const invalid=cli(fixture,fixture,fixture);
  assert.equal(invalid.status,2);
  assert.equal(invalid.stdout,'');
  assert.match(invalid.stderr,/output/);
});

test('CLI exits 0 when both predictions remain wrong and no case regresses',t=>{
  const dir=mkdtempSync(join(tmpdir(),'agent-source-regression-'));
  const input=join(dir,'no regression.jsonl');
  t.after(()=>{unlinkSync(input);rmdirSync(dir);});
  writeFileSync(input,one(true,false,false),'utf8');
  const result=cli(input);
  assert.equal(result.status,0,result.stderr);
  assert.equal(JSON.parse(result.stdout).summary.failed,1);
});
