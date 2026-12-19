import test from 'node:test';
import assert from 'node:assert/strict';
import {runBatch} from './acceptance/acceptance.mjs';

const policy=(changes={})=>JSON.stringify({
  minRows:1,minPassBps:0,maxRegressed:0,maxCriticalRows:0,
  minCoverageBps:10000,criticalFields:['paid'],...changes
});
const order=(id,expected,before=expected,after=expected)=>({id,expected,before,after});
const jsonl=rows=>rows.map(row=>JSON.stringify(row)).join('\n');
const check=(rows,changes)=>runBatch(jsonl(rows),'jsonl',policy(changes));
const failures=report=>report.checks.filter(x=>!x.passed).map(x=>x.id);

test('do not round 2/3 up to the 6667 bps threshold',()=>{
  const rows=[
    order('A',{paid:true}),order('B',{paid:false}),
    order('C',{paid:false,qty:2},{paid:false,qty:1},{paid:false,qty:1})
  ];
  const report=check(rows,{minPassBps:6667});
  assert.equal(report.passed,false);
  assert.deepEqual(failures(report),['passRate']);
  assert.equal(report.summary.after,2);
  assert.equal(check(rows,{minPassBps:6666}).passed,true);
});

test('unchanged seventh error still blocks a critical field, even with zero new paths',()=>{
  const expected={a:1,b:2,c:3,d:4,e:5,f:6,paid:false};
  const wrong={a:0,b:0,c:0,d:0,e:0,f:0,paid:'false'};
  const report=check([order('A',expected,wrong,wrong),order('B',expected,wrong,wrong)]);
  assert.deepEqual(failures(report),['critical']);
  assert.equal(report.summary.regressed,0);
  assert.equal(report.summary.criticalRows,2);
  assert.equal(report.coverage[0].errors,2);
  for(const issue of report.issues){
    assert.equal(issue.errors,7);
    assert.equal(issue.added,0);
    assert.deepEqual(issue.critical,['paid']);
  }
});

test('coverage counts missing, null, blank, false and zero independently for every field',()=>{
  const rows=[{}, {paid:null}, {paid:''}, {paid:' \t '}, {paid:false}, {paid:0}]
    .map((values,i)=>order('C'+i,{amount:0,...values}));
  const rules={criticalFields:['paid','amount'],minCoverageBps:3334};
  const report=check(rows,rules);
  assert.equal(report.summary.after,6);
  assert.deepEqual(report.coverage,[
    {name:'paid',present:2,missing:1,nulls:1,blank:2,errors:0},
    {name:'amount',present:6,missing:0,nulls:0,blank:0,errors:0}
  ]);
  assert.deepEqual(failures(report),['coverage0']);
  assert.equal(check(rows,{...rules,minCoverageBps:3333}).passed,true);
  assert.equal(check([order('X',{amount:0})],{minCoverageBps:1}).passed,false);
});

test('missing, extra and non-object predictions never hide critical mismatches',()=>{
  const expected={paid:false,qty:1};
  const rows=[null,false,0,'{}',[],{qty:1}].map((v,i)=>order(String(i),expected,expected,v));
  rows.push(order('extra',{qty:1},{qty:1},expected));
  const report=check(rows,{maxRegressed:7,minCoverageBps:1});
  assert.deepEqual(failures(report),['critical']);
  assert.equal(report.summary.criticalRows,7);
  assert.equal(report.coverage[0].errors,7);
  assert.equal(report.summary.regressed,7);
  assert.ok(report.issues.every(issue=>issue.critical.join()==='paid'));
});

test('multiple wrong subfields on the same order count once per key and once per order',()=>{
  const expected={paid:false,items:[{qty:2},{qty:3}],status:'待发货'};
  const wrong={...expected,status:'已发货'};
  const changed={...wrong,paid:true,items:[{qty:1},{qty:0}]};
  const rows=[order('bad',expected,wrong,changed),order('fixed',expected,changed,expected)];
  const rules={criticalFields:['items','paid']};
  const report=check(rows,rules);
  assert.deepEqual(report.summary,{total:2,before:0,after:1,regressed:0,fixed:1,hidden:1,criticalRows:1});
  assert.deepEqual(report.coverage.map(c=>c.errors),[1,1]);
  assert.deepEqual(report.issues[0],{row:1,state:'failed',added:3,resolved:0,errors:4,critical:['items','paid']});
  assert.deepEqual(report.issues[1].critical,[]);
  assert.equal(report.passed,false);
  assert.equal(check(rows,{...rules,maxCriticalRows:1}).passed,true);
});

test('equal total scores still fail an independent whole-order regression gate',()=>{
  const good={paid:true,n:1},bad={paid:true,n:2};
  const report=check([order('A',good,bad,good),order('B',good,good,bad)],{minPassBps:5000});
  assert.deepEqual(failures(report),['regressed']);
  assert.equal(report.summary.before,report.summary.after);
  assert.equal(report.summary.fixed,1);
  assert.equal(report.summary.regressed,1);
});

test('preserve long integers and exact decimal exponent equivalence through the gate',()=>{
  const text='{"id":"test","expected":{"ref":9007199254740993,"fee":0.01},'+
    '"before":{"fee":1e-2,"ref":90071992547409930e-1},'+
    '"after":{"fee":0.0100000000000000001,"ref":9007199254740992}}';
  const report=runBatch(text,'jsonl',policy({criticalFields:['ref','fee']}));
  assert.equal(report.summary.before,1);
  assert.equal(report.summary.after,0);
  assert.deepEqual(report.issues[0].critical,['ref','fee']);
  assert.equal(report.summary.criticalRows,1);
});

test('reject duplicate decoded rule or sample keys, malformed thresholds and missing fields',()=>{
  const input=jsonl([order('A',{paid:true})]);
  const duplicate=policy().replace('"minRows":1,','"minRows":1,"min\\u0052ows":2,');
  for(const invalid of [duplicate,policy({minPassBps:1.5}),policy({maxRegressed:-1}),
    policy({minRows:10001}),policy({minCoverageBps:0}),policy({criticalFields:['paid','paid']}),
    policy({minRows:undefined}),policy({unexpected:1})]){
    assert.throws(()=>runBatch(input,'jsonl',invalid));
  }
  assert.throws(()=>runBatch(input.replace('"paid":true','"paid":true,"pa\\u0069d":false'),'jsonl',policy()));
  for(const invalid of [[],[order('X',{})],[order('X',null)],[{id:'X',expected:{paid:1},before:{}}]]){
    assert.throws(()=>check(invalid));
  }
});

test('same textual fields match identically in three-column CSV and TSV groups',()=>{
  for(const [format,sep] of [['csv',','],['tsv','\t']]){
    const table=[['样本编号','旧版.paid','参考.paid','新版.paid'],['001','0','0','false'],['002','','','']]
      .map(row=>row.join(sep)).join('\r\n');
    const report=runBatch('\uFEFF'+table,format,'\uFEFF'+policy({minCoverageBps:5000}));
    assert.deepEqual(report.coverage,[{name:'paid',present:1,missing:0,nulls:0,blank:1,errors:1}]);
    assert.equal(report.issues[0].row,1);
    assert.deepEqual(failures(report),['regressed','critical']);
  }
});

test('reports and malformed-input errors exclude raw values, ids and arbitrary field paths',()=>{
  const ref={paid:'PRIVATE-value','PRIVATE-key':'PRIVATE-secret'};
  const row={...order('PRIVATE-id',ref,ref,{paid:'PRIVATE-after'}),source:'PRIVATE-source'};
  const report=check([row]);
  assert.doesNotMatch(JSON.stringify(report),/PRIVATE/);
  assert.equal(report.issues[0].row,1);
  assert.deepEqual(report.issues[0].critical,['paid']);
  for(const raw of [jsonl([row,row]),jsonl([row])+'PRIVATE-tail']){
    assert.throws(()=>runBatch(raw,'jsonl',policy()),e=>!e.message.includes('PRIVATE'));
  }
});

test('reject a duplicate id across the 1000-row boundary',()=>{
  const rows=Array.from({length:1000},(_,i)=>order('ID-'+i,{paid:false}));
  rows.push(order('ID-0',{paid:true}));
  assert.throws(()=>check(rows),/1001.*重复/);
});

test('process all 10000 orders, include a final-row failure and reject 10001',()=>{
  const rows=Array.from({length:10000},(_,i)=>order('Q'+i,{paid:false}));
  rows[9999].after={paid:'false'};
  const report=check(rows,{minRows:10000,minPassBps:9999,maxRegressed:1,maxCriticalRows:1});
  assert.equal(report.passed,true);
  assert.equal(report.summary.total,10000);
  assert.equal(report.summary.after,9999);
  assert.equal(report.coverage[0].present,10000);
  assert.equal(report.issues.length,1);
  assert.equal(report.issues[0].row,10000);
  assert.throws(()=>check([...rows,order('extra',{paid:true})]),/10,000/);
});

test('coverage excludes invisible-only labels but keeps booleans and zero',()=>{
 const labels=['\u200b','\u2060','\u0000','\u2800',' \uFE0F',false,0,'已付款'];
 const run=check(labels.map((paid,i)=>order(String(i),{paid})));
 assert.equal(run.passed,false);
 assert.equal(run.summary.after,8);
 assert.equal(run.coverage[0].present,3);
 assert.equal(run.coverage[0].blank,5);
 const different=check([order('x',{paid:'a\u200bb'},{paid:'a\u200bb'},{paid:'ab'})]);
 assert.equal(different.coverage[0].present,1);
 assert.equal(different.summary.criticalRows,1);
});
