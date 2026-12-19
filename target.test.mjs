import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('./acceptance/target/check-target.mjs',import.meta.url));
const text=readFileSync(new URL('./acceptance/target/comparison.json',import.meta.url),'utf8');
const sample=JSON.parse(text);
const aliases=new Set(sample.candidates.flatMap(c=>c.groups.map(g=>g.alias)));

function verify(status,input=text,args=['2']){
  const result=spawnSync(process.execPath,[cli,...args],{
    input:typeof input==='string'?input:JSON.stringify(input),
    encoding:'utf8',windowsHide:true,timeout:10000
  });
  assert.ifError(result.error);
  const output=result.stdout+result.stderr;
  assert.doesNotMatch(output,/PRIVATE|QA-0|synthetic-|file:\/\/|check-target\.mjs:\d+/i);
  for(const alias of aliases)assert.ok(!output.includes(alias),'unexpected group alias in output');
  assert.equal(result.status,status);
}

function changed(edit){
  const report=structuredClone(sample);
  edit(report);
  return report;
}

test('the public 999/998/999 comparison approves the designated second candidate',()=>{
  assert.equal(sample.target,2);
  assert.equal(sample.passed,true);
  assert.deepEqual(sample.candidates.map(c=>[c.index,c.overall.summary.total,c.overall.summary.after,c.passed]),[
    [1,1000,999,false],[2,1000,998,true],[3,1000,999,false]
  ]);
  const [first,,third]=sample.candidates;
  assert.equal(first.overall.passed,true);
  assert.deepEqual(first.groups[1].checks.filter(c=>!c.passed).map(c=>c.id),['passRate']);
  assert.deepEqual(third.overall.checks.filter(c=>!c.passed).map(c=>c.id),['critical']);
  verify(0);
});

test('a valid blocked target exits 1 even when another candidate passes',()=>{
  for(const target of [1,3])verify(1,{...sample,target,passed:false},[String(target)]);
});

test('the expected target is mandatory, unique and must match the report',()=>{
  for(const args of [[],['1'],['0'],['9'],['2.5'],['2','PRIVATE-ARG']])verify(2,text,args);
});

test('conflicting decisions at the report, candidate, scope and check levels fail closed',()=>{
  for(const edit of [
    r=>{r.passed=false;},
    r=>{r.candidates[1].passed=false;},
    r=>{r.candidates[1].overall.passed=false;},
    r=>{r.candidates[1].groups[0].passed=false;},
    r=>{r.candidates[1].groups[0].checks[0].passed=false;}
  ])verify(2,changed(edit));
});

test('inconsistent summary and rule values invalidate an otherwise passing report',()=>{
  verify(2,changed(r=>{r.candidates[1].overall.summary.after=1000;}));
  verify(2,changed(r=>{
    r.candidates[1].overall.checks.find(c=>c.id==='passRate').actual='1000 / 1000 · 100.00%';
  }));
});

test('a missing segment cannot hide behind valid individual checks and a passing total',()=>{
  // Remove the same passing-target segment everywhere. Candidate decisions
  // and the shared policy still agree, but 10 records cannot add up to 1000.
  verify(2,changed(r=>{for(const c of r.candidates)c.groups.shift();}));
});

test('ambiguous candidate indexes and malformed or empty stdin are invalid',()=>{
  verify(2,changed(r=>{r.candidates[2].index=2;}));
  for(const input of ['', '{"PRIVATE-SOURCE":', 'null'])verify(2,input);
});

test('successful validation and errors never echo aliases or malformed input values',()=>{
  const report=changed(r=>{
    for(const candidate of r.candidates)candidate.groups[0].alias='PRIVATE-GROUP';
  });
  verify(0,report);
  report.candidates[1].overall.summary.total='PRIVATE-VALUE';
  verify(2,report);
});
