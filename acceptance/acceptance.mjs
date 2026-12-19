// AgentSource 1.0 · Order extraction acceptance · Node.js 22+
// node acceptance.mjs orders.csv rules.json --format md
// No network calls. Use de-identified, local files only.
class Decimal {
  constructor(raw) {
    this.raw=raw;
    const [base,exp='0']=raw.replace(/^-/,'').toLowerCase().split('e');
    if(exp.length>8)throw Error('数字指数过长。');
    const fraction=base.includes('.')?base.split('.')[1].length:0;
    const digits=base.replace('.','').replace(/^0+/,'');
    let end=digits.length;
    while(end&&digits[end-1]==='0')end--;
    const core=digits.slice(0,end);
    this.key=digits?(raw[0]==='-'?'-':'')+core+'e'+(Number(exp)-fraction+digits.length-core.length):'0';
  }
}

// JSON.parse validates grammar only. Re-read the original tokens so rounding
// cannot merge distinct integers and repeated keys cannot silently disappear.
function parse(text){
  try{JSON.parse(text);}catch{throw Error('JSON 语法错误，每个对象请独占一行。');}
  const tokens=text.match(/"(?:\\.|[^"\\])*"|[{}\[\]]|true|false|null|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g);
  let pos=0;
  function next(depth){
    if(depth>48)throw Error('嵌套过深。');
    const t=tokens[pos++];
    if(t==='{'){
      const o=Object.create(null);
      while(tokens[pos]!=='}'){
        const k=JSON.parse(tokens[pos++]);
        if(Object.hasOwn(o,k))throw Error('存在重复字段。');
        o[k]=next(depth+1);
      }
      pos++;return o;
    }
    if(t==='['){
      const a=[];
      while(tokens[pos]!==']')a.push(next(depth+1));
      pos++;return a;
    }
    return /^[-0-9]/.test(t)?new Decimal(t):JSON.parse(t);
  }
  return next(0);
}
const kind=v=>v instanceof Decimal?'number':Array.isArray(v)?'array':v===null?'null':typeof v;
function print(v){
  if(v===undefined)return '（缺失）';
  if(kind(v)==='object')return '{'+Object.keys(v).map(k=>JSON.stringify(k)+':'+print(v[k])).join(',')+'}';
  if(Array.isArray(v))return '['+v.map(print).join(',')+']';
  return v instanceof Decimal?v.raw:JSON.stringify(v);
}
const pathPart=k=>/^[a-zA-Z_$][\w$]*$/.test(k)?'.'+k:'['+JSON.stringify(k)+']';
function compare(a,b,paths){
  const entries=[];
  let total=0;
  function diff(x,y,p){
    if(p.length>1024)throw Error('字段路径超过 1024 个字符。');
    const type=kind(x);
    if(type===kind(y)){
      if(type==='object'||type==='array'){
        const keys=new Set([...Object.keys(x),...Object.keys(y)]);
        for(const k of keys)diff(x[k],y[k],p+(type==='object'?pathPart(k):'['+k+']'));
        return;
      }
      if(type==='number'?x.key===y.key:x===y)return;
    }
    total++;
    paths?.add(p);
    if(entries.length<6)entries.push({path:p,expected:print(x),got:print(y)});
  }
  diff(a,b,'$');
  return {total,entries};
}


// Input adapter only. The caller validates JSON and checks IDs across all batches.
const MAX_CHARS=5_000_000, MAX_ROWS=10_000, MAX_LINE=30_000;
const versions=new Map([['参考','expected'],['旧版','before'],['新版','after']]);
const hidden=/[\x00-\x1f\x7f-\x9f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/;

function fail(row,col,message){
  throw Error('第 '+row+' 行'+(col?'第 '+col+' 列':'')+' · '+message);
}

// Count logical rows. Quoted tabs, delimiters and CR/LF are part of the cell.
function* table(text,sep){
  const end=c=>c===sep||c==='\r'||c==='\n';
  for(let i=0,row=1;i<text.length;row++){
    const cells=[], rowStart=i;
    for(;;){
      const col=cells.length+1;
      if(col>16384)fail(row,col,'超过列数上限。');
      if(text[i]==='"'){
        const start=++i;
        for(;;){
          i=text.indexOf('"',i);
          if(i<0)fail(row,col,'双引号没有闭合。');
          if(i-start>MAX_LINE)fail(row,col,'单元格过长。');
          if(text[i+1]!=='"')break;
          i+=2;
        }
        cells.push(text.slice(start,i++).replaceAll('""','"'));
        if(i<text.length&&!end(text[i]))fail(row,col,'结束引号后应为分隔符或换行。');
      }else{
        const start=i;
        while(i<text.length&&!end(text[i]))i++;
        if(i-start>MAX_LINE)fail(row,col,'单元格过长。');
        const cell=text.slice(start,i);
        if(sep===','&&cell.includes('"'))fail(row,col,'CSV 单元格中的引号需要转义。');
        cells.push(cell);
      }
      if(text[i]!==sep)break;
      i++;
    }
    if(i>rowStart)yield {row,cells};
    if(text[i]==='\r')i++;
    if(text[i]==='\n')i++;
  }
}

function schema(cells,row){
  if(cells[0]!=='样本编号')fail(row,1,'首列标题不正确，请检查文件格式。');
  if(cells.length<2)fail(row,1,'至少需要一组字段。');
  const groups=new Map(), columns=[];
  for(let i=1;i<cells.length;i++){
    const dot=cells[i].indexOf('.');
    const version=versions.get(cells[i].slice(0,dot));
    const key=cells[i].slice(dot+1);
    if(dot<1||!version||!key||hidden.test(key)||key.trim()!==key)fail(row,i+1,'表头格式有误。');
    const length=/^[a-zA-Z_$][\w$]*$/.test(key)?key.length+2:JSON.stringify(key).length+3;
    if(length>1024)fail(row,i+1,'字段名过长。');
    if(!groups.has(key))groups.set(key,{col:i+1,seen:new Set()});
    const {seen}=groups.get(key);
    if(seen.has(version))fail(row,i+1,'表头重复。');
    seen.add(version);
    columns.push({i,version,key});
  }
  for(const {col,seen} of groups.values()){
    if(seen.size!==3)fail(row,col,'该字段缺少对照列。');
  }
  return columns;
}

export function batchRows(text,format){
  if(typeof text!=='string')throw Error('请输入文本。');
  if(!['csv','tsv','jsonl'].includes(format))throw Error('不支持的文件格式。');
  if(text.length>MAX_CHARS)throw Error('输入超过 500 万字符。');
  text=text.replace(/^\uFEFF/,'');
  const lines=[];
  let size=0;
  function append(line,row){
    if(lines.length>=MAX_ROWS)fail(row,0,'超过 10,000 条样本。');
    if(line.length>MAX_LINE)fail(row,0,'每条最多 30,000 字符。');
    size+=line.length+(lines.length?1:0);
    if(size>MAX_CHARS)fail(row,0,'转换后超过 500 万字符。');
    lines.push(line);
  }
  if(format==='jsonl'){
    let row=0;
    for(const [,line] of text.matchAll(/([^\r\n]*)(?:\r\n?|\n|$)/g)){
      row++;
      if(line.trim())append(line,row);
    }
  }else{
    let columns;
    for(const {row,cells} of table(text,format==='csv'?',':'\t')){
      if(!columns){columns=schema(cells,row);continue;}
      if(cells.length!==columns.length+1)fail(row,0,'列数与表头不匹配。');
      const id=cells[0];
      if(!id.trim()||id.length>120||hidden.test(id))fail(row,1,'编号格式有误。');
      const item={id,expected:Object.create(null),before:Object.create(null),after:Object.create(null)};
      for(const {i,version,key} of columns)item[version][key]=cells[i];
      append(JSON.stringify(item),row);
    }
  }
  if(!lines.length)throw Error('没有可检查的样本。');
  return lines;
}

// Only explicitly selected aggregate metrics, rule labels, counts, row ordinals
// and configured key names may leave the page. Never serialize the raw report.
const states = new Map([
  ['regressed', '旧对新错'],
  ['failed', '两版都错'],
  ['fixed', '旧错新对']
]);

function count(n) {
  if (!Number.isSafeInteger(n) || n < 0) throw new TypeError('报告中的数量须为非负整数。');
  return n;
}

function ordinal(row) {
  if (count(row) < 1) throw new TypeError('样本序号须从 1 开始。');
  return row;
}

// Keep one line per cell. The Unicode flag preserves valid surrogate pairs.
function text(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value !== 'string') return '';
  return value.replace(/[\uD800-\uDFFF\uFFFE\uFFFF]/gu, '\uFFFD')
    .replace(/[\x00-\x1F\x7F-\x9F\u2028\u2029]+/gu, ' ')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/gu, '')
    .trim();
}

function keyNames(issue) {
  if (!Array.isArray(issue.critical)) return [];
  return [...new Set(issue.critical
    .filter(key => typeof key === 'string')
    .map(text)
    .filter(key => key && !/^(?:\$(?:[.\[]|$)|\/)/u.test(key))
  )];
}

// CSV quoting alone does not stop Excel/WPS from evaluating a leading formula.
function literal(value) {
  const s = text(value);
  return /^[=+\-@]/u.test(s.normalize('NFKC').trimStart()) ? "'" + s : s;
}
function cell(value) {
  return '"' + literal(value).replaceAll('"', '""') + '"';
}

export function reportCsv(report) {
  const lines = [['样本序号','状态','新版差异数','新增差异数','已消除差异数','关键字段名']];
  for (const issue of report.issues) {
    lines.push([
      ordinal(issue.row), states.get(issue.state) ?? '待核对', count(issue.errors),
      count(issue.added), count(issue.resolved), keyNames(issue).map(literal).join('、')
    ]);
  }
  return '\uFEFF' + lines.map(row => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

const entities = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;'};
const xml = value => text(value).replace(/[&<>"']/g, char => entities[char]);

export function reportJUnit(report) {
  const failures = report.checks.filter(check => check.passed !== true).length;
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<testsuite name="源栈订单提取验收" tests="' + report.checks.length +
      '" failures="' + failures + '" errors="0" skipped="0">'
  ];
  report.checks.forEach((check, index) => {
    const name = xml(check.label) || '验收规则 ' + (index + 1);
    const tag = '  <testcase classname="AgentSource.OrderAcceptance" name="' + name + '"';
    if (check.passed === true) {
      lines.push(tag + '/>');
    } else {
      const detail = '实际 ' + xml(check.actual) + '，目标 ' + xml(check.target);
      lines.push(tag + '>', '    <failure type="AssertionError" message="' + detail +
        '">' + detail + '</failure>', '  </testcase>');
    }
  });
  lines.push('</testsuite>');
  return lines.join('\n') + '\n';
}

const markdown = value => text(value)
  .replace(/[&<>]/g, char => entities[char])
  .replace(/[\\|*_[\]()!~\x60]/g, '\\$&');

function reason(issue) {
  const keys = keyNames(issue);
  const notes = [states.get(issue.state) ?? '待核对', '新版差异 ' + count(issue.errors) + ' 处'];
  if (issue.added) notes.push('新增 ' + count(issue.added) + ' 处');
  if (keys.length) {
    const names = keys.slice(0, 3).map(markdown).join('、');
    notes.push('关键字段 ' + names + (keys.length > 3 ? ' 等 ' + keys.length + ' 项' : ''));
  }
  return notes.join('，');
}

export function reportMarkdown(report) {
  const s = report.summary;
  const total = count(s.total);
  const lines = [
    '# AI 订单提取验收摘要', '',
    report.passed === true ? '**验收通过**' : '**验收未通过**', '',
    '共 ' + total + ' 条样本，旧版通过 ' + count(s.before) + ' 条，新版通过 ' + count(s.after) + ' 条。',
    '退步 ' + count(s.regressed) + ' 条，修复 ' + count(s.fixed) + ' 条，两版都错且新增差异 ' +
      count(s.hidden) + ' 条，涉及关键字段 ' + count(s.criticalRows) + ' 条。', '',
    '## 规则结果', '',
    '| 验收规则 | 实测 | 目标 | 结果 |',
    '| --- | --- | --- | --- |'
  ];
  report.checks.forEach((check, index) => {
    const label = markdown(check.label) || '验收规则 ' + (index + 1);
    lines.push('| ' + [label, markdown(check.actual), markdown(check.target),
      check.passed === true ? '通过' : '未通过'].join(' | ') + ' |');
  });
  const failed = report.issues.filter(issue => issue.state !== 'fixed' && issue.errors > 0);
  lines.push('', '## 新版错单复核', '');
  if (!failed.length) {
    lines.push('未发现新版错单。');
  } else {
    lines.push('| 样本序号 | 复核原因 |', '| --- | --- |');
    for (const issue of failed.slice(0, 10)) {
      lines.push('| ' + ordinal(issue.row) + ' | ' + reason(issue) + ' |');
    }
    if (failed.length > 10) lines.push('', '其余 ' + (failed.length - 10) + ' 条错单请在复核表中查看。');
  }
  lines.push('', '样本序号对应输入顺序，从 1 开始。汇总中的分类可能重叠。');
  return lines.join('\n') + '\n';
}


// Only rule names, approved field names and ordinal counts belong in reports.
// Never put user data, sample keys, source text or raw paths in a result.
const fields=['minRows','minPassBps','maxRegressed','maxCriticalRows','minCoverageBps','criticalFields'];
const pct=bps=>(bps/100).toFixed(2)+'%';
const hiddenChars=/[\x00-\x1f\x7f-\x9f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/;
export function rulesFrom(text){
  let source;
  if(typeof text!=='string'||new TextEncoder().encode(text).length>16384)throw Error('规则 JSON 文件过大或为空。');
  try{source=parse(text.replace(/^\uFEFF/,''));}catch{throw Error('规则文件需要格式正确的 JSON 对象，不能有重复键。');}
  if(kind(source)!=='object'||Object.keys(source).length!==fields.length||fields.some(k=>!Object.hasOwn(source,k)))throw Error('规则字段不完整或存在未知字段，请下载规则模板。');
  const rules={};
  for(const key of fields.slice(0,-1)){
    const value=source[key];
    if(kind(value)!=='number'||!/^\d{1,5}$/.test(value.raw)||Number(value.raw)>10000||(['minRows','minCoverageBps'].includes(key)&&Number(value.raw)===0)){
      throw Error('请检查规则 '+key+' 的整数范围。');
    }
    rules[key]=Number(value.raw);
  }
  const list=source.criticalFields;
  if(!Array.isArray(list)||!list.length||list.length>20||new Set(list).size!==list.length||
      list.some(k=>typeof k!=='string'||!/^[\p{L}_][\p{L}\p{N}_ -]{0,47}$/u.test(k)||k!==k.trim())){
    throw Error('请填写 1 至 20 个不重复的顶层关键字段，使用中英文、数字、下划线、空格或短横线，由字母或下划线开头。');
  }
  rules.criticalFields=list;
  return rules;
}

function rate(id,label,part,total,min){
  // Acceptance is based on cross-multiplication. Truncate only for display.
  return {id,label,actual:part+' / '+total+' · '+pct(Math.floor(part*10000/total)),target:'≥ '+pct(min),passed:part*10000>=total*min};
}
function within(id,label,actual,max){
  return {id,label,actual:String(actual),target:'≤ '+max,passed:actual<=max};
}
// Coverage only. Do not normalize or strip characters in a value comparison.
export function blankReference(v){
  return typeof v==='string'&&!/[^\s\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}\u2800]/u.test(v);
}
const missing=v=>v===undefined?'missing':v===null?'nulls':blankReference(v)?'blank':null;
export function runBatch(text,format,ruleText){
  const rules=rulesFrom(ruleText);
  const lines=batchRows(text,format);
  const coverage=rules.criticalFields.map(name=>({name,present:0,missing:0,blank:0,nulls:0,errors:0}));
  const summary={total:lines.length,before:0,after:0,regressed:0,fixed:0,hidden:0,criticalRows:0};
  const issues=[],seen=new Set();
  for(const [i,raw] of lines.entries()){
    const row=i+1;
    let item;
    try{item=parse(raw);}catch{throw Error('样本 '+row+' 无法解析，请检查 JSON 语法、重复键、深度与数字指数。');}
    if(kind(item)!=='object'||typeof item.id!=='string'||!item.id.trim()||item.id.length>120||hiddenChars.test(item.id))
      throw Error('样本 '+row+' 的 id 应为 1 至 120 字符的非空文本。');
    if(seen.has(item.id))throw Error('样本 '+row+' 的编号重复。');
    seen.add(item.id);
    const {expected,before,after}=item;
    if(kind(expected)!=='object'||!Object.keys(expected).length||before===undefined||after===undefined)
      throw Error('样本 '+row+' 必须提供非空参考对象 expected 和 before、after 两次结果。');
    const old=new Set(),now=new Set();
    try{compare(expected,before,old);compare(expected,after,now);}
    catch{throw Error('样本 '+row+' 字段路径过长。');}
    const critical=[];
    for(const c of coverage){
      const val=expected[c.name];
      const absent=missing(val);
      if(absent)c[absent]++;else c.present++;
      // Detect key mismatches even when the entire output has the wrong type
      // or when the first six display paths do not contain this field.
      const hasRef=Object.hasOwn(expected,c.name),hasResult=kind(after)==='object'&&Object.hasOwn(after,c.name);
      if(hasRef!==hasResult||(hasRef&&compare(val,after[c.name]).total)){
        critical.push(c.name);c.errors++;
      }
    }
    if(critical.length)summary.criticalRows++;
    if(!old.size)summary.before++;
    if(!now.size)summary.after++;
    if(!old.size&&!now.size)continue;
    let added=0;
    for(const path of now)if(!old.has(path))added++;
    const resolved=old.size-now.size+added;
    const state=old.size?(now.size?'failed':'fixed'):'regressed';
    if(state==='failed'){if(added)summary.hidden++;}else summary[state]++;
    issues.push({row,state,added,resolved,errors:now.size,critical});
  }
  const checks=[
    {id:'minRows',label:'样本数量',actual:String(summary.total),target:'≥ '+rules.minRows,passed:summary.total>=rules.minRows},
    rate('passRate','新版整单通过率',summary.after,summary.total,rules.minPassBps),
    within('regressed','整单退步数',summary.regressed,rules.maxRegressed),
    within('critical','关键字段错单数',summary.criticalRows,rules.maxCriticalRows),
    ...coverage.map((c,i)=>rate('coverage'+i,'参考覆盖 · '+c.name,c.present,summary.total,rules.minCoverageBps))
  ];
  return {version:'1.0',passed:checks.every(c=>c.passed),summary,rules,checks,coverage,issues};
}

if(typeof process!=='undefined'&&process.versions?.node&&process.argv[1]){
  const {pathToFileURL}=await import('node:url');
  if(import.meta.main ?? (import.meta.url===pathToFileURL(process.argv[1]).href)){
    const fs=await import('node:fs');
    const path=await import('node:path');
    const help=[
      '用法  node acceptance.mjs orders.csv rules.json [--format md|json|junit|csv]',
      '数据  本地 UTF-8 文件，扩展名 .jsonl、.csv 或 .tsv，最多 20,000,000 字节。',
      '规则  本地 UTF-8 的 .json 文件，最多 16,384 字节。两份文件均允许 UTF-8 BOM。',
      '报告  默认输出 Markdown。只向标准输出写入报告，错误写入标准错误。',
      '退出  0 通过，1 拦截，2 参数、输入或运行错误。',''
    ].join('\n');

    function localFile(arg,allowed){
      const win=process.platform==='win32';
      const leaf=win?arg.replace(/^[A-Za-z]:(?=[\\/])/,''):arg;
      // Reject URI schemes, drive-relative paths, alternate streams and UNC
      // paths before any filesystem operation, even for mixed separators.
      if(!arg||arg.startsWith('-')||/[\x00-\x1f:]/.test(leaf)||/^[\\/]{2}/.test(leaf))throw Error();
      const absolute=path.resolve(arg);
      if(/^[\\/]{2}/.test(absolute))throw Error();
      if(win&&absolute.split(/[\\/]/).some(s=>/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(s)))throw Error();
      const format=path.extname(absolute).slice(1).toLowerCase();
      if(!allowed.includes(format))throw Error();
      return {absolute,format};
    }

    function readUtf8({absolute},limit){
      // On Windows a directory junction can silently redirect to a share.
      if(process.platform==='win32'){
        let current=path.parse(absolute).root;
        for(const part of absolute.slice(current.length).split(path.sep).slice(0,-1)){
          current=path.join(current,part);
          if(fs.lstatSync(current).isSymbolicLink())throw Error();
        }
      }
      const file=fs.lstatSync(absolute);
      if(!file.isFile()||file.size>limit)throw Error();
      const flags=fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW??0)|(fs.constants.O_NONBLOCK??0);
      const fd=fs.openSync(absolute,flags);
      try{
        const stat=fs.fstatSync(fd);
        if(!stat.isFile()||stat.dev!==file.dev||stat.ino!==file.ino||stat.size>limit)throw Error();
        // Keep reads bounded even if the file grows after the size check.
        const bytes=Buffer.alloc(stat.size+1);
        let n=0;
        while(n<bytes.length){
          const got=fs.readSync(fd,bytes,n,bytes.length-n,null);
          if(!got)break;
          n+=got;
        }
        if(n!==stat.size)throw Error();
        return new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,n));
      }finally{fs.closeSync(fd);}
    }

    const args=process.argv.slice(2);
    let error='参数或文件格式有误。请使用 --help 查看用法。';
    process.stdout.on('error',()=>{process.exitCode=2;});
    try{
      if(args.length===1&&['--help','-h'].includes(args[0])){
        process.stdout.write(help);
        process.exitCode=0;
      }else{
        if(args.length!==2&&(args.length!==4||args[2]!=='--format'))throw Error();
        const mode=args[3]??'md';
        if(!['md','json','junit','csv'].includes(mode))throw Error();
        const data=localFile(args[0],['csv','tsv','jsonl']);
        const rules=localFile(args[1],['json']);
        error='无法读取数据文件。请检查本地文件、UTF-8 编码及 20,000,000 字节上限。';
        const input=readUtf8(data,20_000_000);
        error='无法读取规则文件。请检查本地文件、UTF-8 编码及 16,384 字节上限。';
        const ruleText=readUtf8(rules,16_384);
        error='验收输入有误。请检查样本及规则内容。';
        const report=runBatch(input,data.format,ruleText);
        error='无法生成验收报告。';
        if(typeof report?.passed!=='boolean')throw Error();
        const output=mode==='md'?reportMarkdown(report):mode==='csv'?reportCsv(report):
          mode==='junit'?reportJUnit(report):JSON.stringify(report,null,2);
        if(typeof output!=='string'||!output.length)throw Error();
        process.stdout.write(output);
        process.exitCode=report.passed?0:1;
      }
    }catch{
      // Do not echo OS exceptions, user paths, invalid arguments or payloads.
      process.stderr.write(error+'\n');
      process.exitCode=2;
    }
  }
}
