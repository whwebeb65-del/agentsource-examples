import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,evaluateSingle,gradeOne,reportJSON} from './guides/order-regression.mjs';
import {sheetTemplate,parseSheet} from './guides/order-sheet.mjs';
import {readFileSync} from 'node:fs';

test('when both answers fail, a newly lost field is not hidden by the row result',()=>{
 const r=evaluate(parseSheet(sheetTemplate));
 assert.equal(r.summary.failed,1);
 assert.equal(r.summary.regressed,1);
 assert.equal(r.fieldChanges.hiddenByFailedRows,1);
 assert.equal(r.fieldChanges.added,2);
 assert.deepEqual(r.rows[0].added,{count:1,paths:['$["付款状态"]']});
 assert.deepEqual(r.rows[0].resolved,{count:1,paths:['$["备注"]']});
 assert.ok(!reportJSON(r).includes('门口放'));
});
test('path changes do not depend on the first six differences shown',()=>{
 const repeated=Array(12).fill(false);
 const r=evaluate(JSON.stringify({id:'X',expected:repeated,before:[...Array(11).fill(true),false],after:Array(12).fill(true)}));
 assert.equal(r.rows[0].now.entries.length,6);
 assert.deepEqual(r.rows[0].added,{count:1,paths:['$[11]']});
 assert.equal(r.fieldChanges.hiddenByFailedRows,1);
});
test('a single prediction has no synthetic baseline or generated before status',()=>{
 const e='{"id":"A","expected":{"paid":false}}';
 const one=evaluateSingle(e,'[{"id":"A","output":{"paid":"false"}}]');
 assert.deepEqual(one.summary,{total:1,pass:0,error:1,errors:1});
 assert.equal(one.rows[0].now.entries[0].path,'$.paid');
 assert.ok(!reportJSON(one).includes('before'));
 assert.equal(evaluateSingle(e,'{"id":"A","output":{"paid":false}}').summary.pass,1);
});
test('mixed batches with equivalent decimal representations preserve raw integer precision',()=>{
 const input='[{"id":"X","expected":9007199254740993}]';
 const answer='[{"id":"X","output":9007199254740992}]';
 const one=evaluateSingle(input,answer);
 assert.equal(one.summary.error,1);
 const pair=evaluate(input,'{"id":"X","output":90071992547409930e-1}',answer);
 assert.equal(pair.summary.regressed,1);
 assert.ok(pair.rows[0].raw.includes('9007199254740993'));
 assert.throws(()=>evaluateSingle(input,'[{"id":"X","output":{},"\\u006futput":true}]'),/重复/);
});
test('equal row counts report named missing and extra IDs, without source text',()=>{
 assert.throws(()=>evaluateSingle('{"id":"A","expected":1}','{"id":"B","output":1}'),/缺少 "A".*多出 "B"/);
});
test('template matches the copyable rows and preserves UTF-8 BOM',()=>{
 const f=readFileSync(new URL('./guides/orders-template.tsv',import.meta.url),'utf8');
 assert.ok(f.startsWith('\uFEFF'));
 assert.equal(f.trim().replaceAll('\r\n','\n'),sheetTemplate);
});
test('one-question mode accepts pretty and fenced JSON while rejecting lost keys',()=>{
 const sample='{"id":"X","expected":{"id":"0012","paid":false}}';
 const wrong=JSON.stringify({id:'0012',paid:'false'},null,2);
 const right=JSON.stringify({id:'0012',paid:false},null,2);
 assert.equal(gradeOne(sample,wrong).summary.error,1);
 assert.equal(gradeOne(sample,'\x60\x60\x60json\r\n'+right+'\r\n\x60\x60\x60').summary.pass,1);
 assert.throws(()=>gradeOne(sample,'{"id":"0012","paid":true,"paid":false}'),/重复/);
 assert.throws(()=>gradeOne(sample,'[]'),/对象/);
});
