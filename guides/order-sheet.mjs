// Each column is literal text. An empty cell is the empty string; a missing
// column invalidates the row. Never infer a number, a date, or a formula.
export const sheetTemplate = [
  ['样本编号','参考.付款状态','旧版.付款状态','新版.付款状态','参考.备注','旧版.备注','新版.备注'],
  ['A-001','未付款','未付款','已付款','门口放','打电话','门口放'],
  ['A-002','已付款','未付款','已付款','自提','自提','自提'],
  ['A-003','已退款','已退款','已付款','只退运费','只退运费','只退运费']
].map(row=>row.join('\t')).join('\n');

const limit=1000000;
const versions=new Map([['参考','expected'],['旧版','before'],['新版','after']]);
const errorAt=(row,msg)=>Error('表格第 '+row+' 行 · '+msg);

// Parse a tab-separated clipboard range. Treat a quoted field as one cell
// even if it spans physical lines. Retain trailing tabs and embedded quotes.
function* sheetRows(text){
  let index=0, row=1;
  const boundary=c=>c==='\t'||c==='\n'||c==='\r';
  while(index<text.length){
    const cells=[];
    for(;;){
      let value='';
      if(text[index]==='"'){
        index++;
        for(;;){
          const end=text.indexOf('"',index);
          if(end<0)throw errorAt(row,'单元格的双引号没有闭合。');
          value+=text.slice(index,end);
          index=end+1;
          if(text[index]!=='"')break;
          value+='"';
          index++;
        }
        if(index<text.length&&!boundary(text[index]))throw errorAt(row,'结束引号后只能是制表符或换行。');
      }else{
        const start=index;
        while(index<text.length&&!boundary(text[index]))index++;
        value=text.slice(start,index);
      }
      cells.push(value);
      if(cells.length>16384)throw errorAt(row,'列数超过 16,384。');
      if(text[index]!=='\t')break;
      index++;
    }
    if(text[index]==='\r')index++;
    if(text[index]==='\n')index++;
    if(cells.length>1||cells[0]!=='')yield {row,cells};
    row++;
  }
}

function columnMap(cells){
  if(cells[0]!=='样本编号')throw Error('请连同表头复制，第一列必须是“样本编号”。');
  if(cells.length<2)throw Error('至少需要一组字段，如参考.付款状态、旧版.付款状态、新版.付款状态。');
  const fields=new Map();
  const columns=[];
  for(let i=1;i<cells.length;i++){
    const name=cells[i];
    const dot=name.indexOf('.');
    const version=name.slice(0,dot);
    const field=name.slice(dot+1);
    if(dot<1||!versions.has(version)||!field||field!==field.trim()||/[\x00-\x1f\x7f]/.test(field)){
      throw Error('第 '+(i+1)+' 列表头格式有误，请使用“参考.字段名”“旧版.字段名”或“新版.字段名”。');
    }
    const pathLength=/^[a-zA-Z_$][\w$]*$/.test(field)?field.length+2:JSON.stringify(field).length+3;
    if(pathLength>1024)throw Error('第 '+(i+1)+' 列字段名过长，请缩短。');
    if(!fields.has(field))fields.set(field,new Set());
    const present=fields.get(field);
    if(present.has(version))throw Error('第 '+(i+1)+' 列表头重复，请检查字段名和版本。');
    present.add(version);
    columns.push({index:i,version:versions.get(version),field});
  }
  for(const [field,present] of fields){
    for(const version of versions.keys()){
      if(!present.has(version))throw Error('表头缺少“'+version+'.'+field+'”列。');
    }
  }
  return columns;
}

export function parseSheet(text){
  if(typeof text!=='string')throw Error('请粘贴 Excel 或 WPS 的表格文本。');
  if(text.length>limit)throw Error('粘贴内容超过 100 万字符，请分批检查。');
  const ids=new Map(), output=[];
  let columns, size=0;
  for(const {row,cells} of sheetRows(text.replace(/^\uFEFF/,''))){
    if(!columns){columns=columnMap(cells);continue;}
    if(output.length>=1000)throw Error('最多 1,000 条样本，请分批检查。');
    if(cells.length!==columns.length+1)throw errorAt(row,'应有 '+(columns.length+1)+' 列，实际 '+cells.length+' 列。空单元格也要保留所在列。');
    const id=cells[0];
    if(!id.trim()||id.length>120||/[\x00-\x1f\x7f]/.test(id))throw errorAt(row,'样本编号不能为空、含控制字符或超过 120 字符。');
    if(ids.has(id))throw errorAt(row,'样本编号与第 '+ids.get(id)+' 行重复。');
    ids.set(id,row);
    const record={id,expected:Object.create(null),before:Object.create(null),after:Object.create(null)};
    for(const {index,version,field} of columns)record[version][field]=cells[index];
    const line=JSON.stringify(record);
    if(line.length>30000)throw errorAt(row,'转换后超过 30,000 字符，请减少字段或缩短内容。');
    size+=line.length+(output.length?1:0);
    if(size>limit)throw Error('转换后超过 100 万字符，请分批检查。');
    output.push(line);
  }
  if(!columns)throw Error('请粘贴包含表头的表格。');
  if(!output.length)throw Error('表头下面至少要有一条样本。');
  return output.join('\n');
}

const states=new Map([['regressed','退步'],['fixed','修复'],['failed','两版都错'],['stable','两版都对']]);
const csvRow=values=>values.map(s=>'"'+s.replaceAll('"','""')+'"').join(',');

// Only IDs and paths come from user-controlled text. A visible ID prefix
// keeps leading zeros and prevents spreadsheet formula/number interpretation.
// Paths emitted by the comparison engine always start with a literal $.
export function reviewCsv(result){
  const lines=[csvRow(['样本编号','版本','整单状态','字段路径（每单每版前6项）'])];
  for(const {id,state,prev,now} of result.rows){
    for(const [label,check] of [['旧版',prev],['新版',now]]){
      for(const {path} of check.entries.slice(0,6)){
        const safePath=path.startsWith('$')?path:'字段 '+path;
        lines.push(csvRow(['ID '+id,label,states.get(state)||'待复核',safePath]));
      }
    }
  }
  return '\uFEFF'+lines.join('\r\n')+'\r\n';
}
