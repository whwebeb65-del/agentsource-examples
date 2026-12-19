import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate} from './guides/order-regression.mjs';
import {sheetTemplate,parseSheet,reviewCsv} from './guides/order-sheet.mjs';

const head='样本编号\t参考.编号\t旧版.编号\t新版.编号';
const sheet=(...rows)=>[head,...rows].join('\r\n');
const first=text=>JSON.parse(parseSheet(text).split('\n')[0]);

test('sheet template includes a corrected note that hides a newly wrong payment status',()=>{
  const {summary,rows,fieldChanges}=evaluate(parseSheet(sheetTemplate));
  assert.equal(summary.total,3);
  assert.equal(fieldChanges.hiddenByFailedRows,1);
  assert.equal(fieldChanges.added,2);
  assert.equal(fieldChanges.resolved,2);
  assert.deepEqual(rows.map(r=>r.state),['failed','fixed','regressed']);
  assert.equal(rows[0].prev.entries[0].path,'$["备注"]');
  assert.equal(rows[0].now.entries[0].path,'$["付款状态"]');
});

test('arbitrary field and version order maps by name and preserves special keys safely',()=>{
  const text=[
    '样本编号\t新版.订单.号\t旧版.__proto__\t参考.订单.号\t新版.__proto__\t旧版.订单.号\t参考.__proto__',
    'A\tNN\tOP\tRN\tNP\tON\tRP'
  ].join('\n');
  const data=first(text);
  assert.deepEqual(data.expected,{'订单.号':'RN',['__proto__']:'RP'});
  assert.deepEqual(data.before,{'订单.号':'ON',['__proto__']:'OP'});
  assert.deepEqual(data.after,{'订单.号':'NN',['__proto__']:'NP'});
  assert.equal(evaluate(parseSheet(text)).rows[0].now.total,2);
});

test('spreadsheet values remain exact text, including leading zeros, dates and spaces',()=>{
  const long='000090071992547409931234567890';
  const data=first('\uFEFF'+sheet(long+'\t'+long+'\t 01/02 \t1e10',''));
  assert.equal(data.id,long);
  assert.equal(data.expected.编号,long);
  assert.equal(data.before.编号,' 01/02 ');
  assert.equal(data.after.编号,'1e10');
  assert.equal(evaluate(parseSheet(sheet('A\t001\t1\t001'))).summary.fixed,1);
});

test('quoted fields support tabs, doubled quotes, embedded line breaks and trailing empty cells',()=>{
  const data=first(sheet('"A"\t"前\t后"\t"他说""可以""\r\n下一行"\t',''));
  assert.equal(data.expected.编号,'前\t后');
  assert.equal(data.before.编号,'他说"可以"\r\n下一行');
  assert.equal(data.after.编号,'');
  assert.equal(first(sheet('A\t\t""\tX')).expected.编号,'');
  assert.equal(first(sheet('A\t\t""\tX')).after.编号,'X');
  assert.equal(first(sheet('A\t退"货\t"0"\t""')).expected.编号,'退"货');
});

test('reject unclosed or misplaced closing quotes without shifting subsequent columns',()=>{
  assert.throws(()=>parseSheet(sheet('A\t"X\tY\tZ')),/第 2 行.*没有闭合/);
  assert.throws(()=>parseSheet(sheet('A\t"X"Y\tY\tZ')),/第 2 行.*结束引号/);
});

test('reject invalid, repeated or incomplete headers and mismatched row widths',()=>{
  assert.throws(()=>parseSheet(''),/粘贴/);
  assert.throws(()=>parseSheet('订单号\ta\tb\tc'),/样本编号/);
  assert.throws(()=>parseSheet('样本编号'),/至少需要一组/);
  assert.throws(()=>parseSheet(head),/至少要有一条/);
  assert.throws(()=>parseSheet(head+'\t旧版.编号'),/重复/);
  assert.throws(()=>parseSheet(head+'\t参考.备注'),/旧版\.备注/);
  assert.throws(()=>parseSheet(head+'\t样本编号'),/表头格式/);
  assert.throws(()=>parseSheet(head+'\t新版.'),/表头格式/);
  assert.throws(()=>parseSheet(head+'\t参考.'+'x'.repeat(1024)),/字段名过长/);
  assert.throws(()=>parseSheet(sheet('A\t1\t1')),/应有 4 列，实际 3 列/);
  assert.throws(()=>parseSheet(sheet('A\t1\t1\t1\t')),/应有 4 列，实际 5 列/);
});

test('duplicate, blank and invalid sample ids cannot silently overwrite records',()=>{
  assert.throws(()=>parseSheet(sheet('A\t1\t1\t1','A\t2\t2\t2')),/第 3 行.*第 2 行重复/);
  for(const id of ['',' ','"A\tB"','x'.repeat(121)]){
    assert.throws(()=>parseSheet(sheet(id+'\t1\t1\t1')),/样本编号/);
  }
});

test('headers reject hidden whitespace and honor the evaluator path length limit',()=>{
  for(const header of ['参考. 编号','参考.编号 ','"参考.编号\t"','"参考.编号\r\n"']){
    assert.throws(()=>parseSheet(sheet('A\t0\t0\t0').replace('参考.编号',header)),/第 2 列表头/);
  }
  for(const key of ['x'.repeat(1022),'号'.repeat(1019)]){
    const put=name=>sheet('A\t1\t1\t0').replaceAll('.编号','.'+name);
    assert.equal(evaluate(parseSheet(put(key))).rows[0].now.entries[0].path.length,1024);
    assert.throws(()=>parseSheet(put(key+'x')),/字段名过长/);
  }
});

test('enforce source length, sample count, encoded record and JSONL total limits',()=>{
  const many=Array.from({length:1000},(_,i)=>i+'\t1\t2\t3');
  assert.equal(parseSheet(sheet(...many)).split('\n').length,1000);
  assert.throws(()=>parseSheet(sheet(...many,'X\t1\t2\t3')),/1,000 条/);
  assert.throws(()=>parseSheet('x'.repeat(1000001)),/粘贴内容超过/);
  assert.throws(()=>parseSheet(sheet('A\t1\t1\t'+'x'.repeat(30000))),/第 2 行.*30,000/);
  assert.throws(()=>parseSheet(sheet(...many.map(row=>row+'x'.repeat(950)))),/转换后超过 100 万/);
});

test('review CSV emits only issue paths, prefixes all IDs, and quotes every cell',()=>{
  const ids=['00009007199254740993','=1+2','-1',' +3','@x','＝x','A",=2','2026/12/20'];
  const source=ids.map(id=>JSON.stringify({id,source:'原文不可导出',
    expected:{'备注,"=1':'敏感值'},before:{'备注,"=1':'敏感值'},after:{'备注,"=1':'另一值'}})).join('\n');
  const csv=reviewCsv(evaluate(source));
  assert.ok(csv.startsWith('\uFEFF"样本编号","版本","整单状态","字段路径（每单每版前6项）"\r\n'));
  assert.doesNotMatch(csv,/原文不可导出|敏感值|另一值/);
  const records=csv.trimEnd().split('\r\n').slice(1);
  assert.equal(records.length,ids.length);
  for(const [i,row] of records.entries()){
    const cols=[...row.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(m=>m[1].replaceAll('""','"'));
    assert.deepEqual(cols,['ID '+ids[i],'新版','退步','$["备注,\\"=1"]']);
  }
});

test('review CSV skips successful checks and shows up to six paths per version',()=>{
  const rows=evaluate(JSON.stringify({id:'001',expected:Array(9).fill(true),before:[],after:[]}));
  const csv=reviewCsv(rows);
  assert.equal(csv.match(/"旧版"/g).length,6);
  assert.equal(csv.match(/"新版"/g).length,6);
  assert.ok(csv.includes('$[5]')&&!csv.includes('$[6]'));
  assert.equal(reviewCsv(evaluate(parseSheet(sheet('A\t1\t1\t1')))).trimEnd().split('\n').length,1);
});
