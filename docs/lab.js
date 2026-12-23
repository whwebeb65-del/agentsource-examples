import {inspectAlignment} from './alignment.js';

const byId = id => document.getElementById(id);
const copy = {
  csv:'三份样表 ↗', label:'AI 提取评测　 /　 10 单合成实验', title:'表格换了顺序，分数就变了？',
  intro:'同一批配送方式的提取结果，可能对 1 单，也可能对 9 单。切换对比方式，查看每一行对应的订单。',
  dataset:'新版数据', orig:'原始结果', fix:'修正 T-007', miss:'删除 T-007',
  align:'对比方式', line:'按行位置', key:'按订单编号', old:'旧版一致', new:'新版一致',
  proof:'自己验证一次', how:'点第 7 单，切换为按订单编号比较，再选“修正 T-007”。最后选“删除 T-007”，查看缺号时为什么停止评分。',
  trial:'免费试对三份脱敏 CSV · 在本机抽查 1–10 单的一个字段',
  team:'整批复验与分渠道验收 · 企业版 ¥199 一次，最多 5 人内用',
  source:'查看示例源码 ↗', agent:'用 WebMCP 复现',
  limits:'只处理内置合成数据。此操作不读文件，不修改页面。',
  footer:'核对配送方式一个字段 · 合成数据 · 不调用模型'
};
const originals = new Map([...document.querySelectorAll('[data-i]')].map(el => [el,el.textContent]));
let chinese = location.hash === '#zh' || (location.hash !== '#en' && navigator.language.startsWith('zh'));
let mode = 'position', selected = 6, enabled = false;
const say = (en,zh) => chinese ? zh : en;
function setLanguage(){
  document.documentElement.lang = chinese ? 'zh-CN' : 'en';
  document.title = say('Order alignment lab · AgentSource','订单对齐实验 · 源栈');
  for (const [element,value] of originals) element.textContent = chinese ? copy[element.dataset.i] : value;
  byId('lang').textContent = say('中文','English');
  byId('lang').lang = chinese ? 'en' : 'zh-CN';
  byId('grid').setAttribute('aria-label',say('Reference orders and candidate results','参考订单与新版结果'));
  byId('agentStatus').textContent = enabled
    ? say('Action available. Try the same inputs in your browser agent.','页面工具已就绪。浏览器智能体可用下方参数重现当前结果。')
    : say('WebMCP is unavailable here. The buttons run the same comparison.','当前浏览器没有可用的 WebMCP 接口，页面按钮也能运行同一套比较。');
}
function detail(rows){
  for(const [i,btn] of [...byId('grid').children].entries())btn.setAttribute('aria-pressed',String(i===selected));
  const r = rows[selected];
  byId('chosen').textContent = say('Reference order ','参考订单 ')+r.id;
  const fields = [
    [say('Reference','参考表'),r.id,r.expected],
    [say('Baseline','旧版表'),r.oldId,r.oldValue],
    [say('Candidate','新版表'),r.newId,r.newValue]
  ];
  byId('cards').replaceChildren(...fields.map(([name,id,value])=>{
    const card=document.createElement('div');
    const label=document.createElement('small');
    const bold=document.createElement('b');
    label.textContent=name+' · '+id;
    bold.textContent=say(value==='自提'?'Pickup':'Delivery',value);
    if(r.id!==id || r.expected!==value)card.className='mismatch';
    card.append(label,bold);
    return card;
  }));
  byId('verdict').textContent = mode==='position' ? say(
    'These rows refer to different orders. Even matching text here is a coincidence.',
    '这三行的订单号不同。即使文字碰巧相同，也无法判断这单是否提取正确。')
    : !r.after ? say('New error. The baseline matched the reference. The candidate changed pickup to delivery.','新增差异。旧版符合参考，新版把自提写成了配送。')
    : !r.before ? say('Fixed. The baseline said pickup. The candidate now matches delivery.','已修正。旧版把配送写成了自提，新版已改回配送。')
    : say('Both versions match the reference for the same order.','同一单的两个版本都符合参考答案。');
}
function render(){
  const input={variant:byId('variant').value,mode};
  const result=inspectAlignment(input);
  byId('query').textContent='agentsource_check_alignment\n'+JSON.stringify(input,null,2);
  for(const method of ['position','id'])byId(method).setAttribute('aria-pressed',String(method===mode));
  for(const name of ['before','after'])byId(name).textContent=result.valid?result[name]+' / '+result.total:'—';
  byId('grid').replaceChildren();
  byId('explain').hidden=!result.valid;
  byId('reason').className=result.valid?'':'block';
  if(!result.valid){
    byId('reason').textContent=say(
      'Scoring stopped. The candidate file is missing T-007. Restore the missing prediction or investigate it before comparing.',
      '停止评分。新版表缺少 T-007。请先核查漏行原因，补齐对应结果后再比较。');
    for(const name of ['chosen','cards','verdict'])byId(name).replaceChildren();
    return;
  }
  const fixed=input.variant==='fixed';
  byId('reason').textContent=mode==='position'
    ? (fixed?say('No candidate rows match by position. Try matching by ID to check all ten orders.','按行比较，新版没有一行一致。试试按编号核对这十单。')
      :say('Only row 8 matches in the candidate column. Check the IDs below, then select “By order ID”.','按行比较，新版只有第 8 行碰巧相同。点选任意行查看编号，再切换到“按订单编号”。'))
    : (fixed?say('All ten predictions now match. Switch to position to see how a row offset hides the fix.','修正后十单全对。切回按行位置，看看错位会如何掩盖修复。')
      :say('The scores match, but the mistakes moved. Inspect T-004 and T-007 below.','两版都是 9/10。点第 4 和第 7 单，看看改好了哪一单，又多错了哪一单。'));
  result.rows.forEach((r,index)=>{
    const button=document.createElement('button');
    const tag=document.createElement('b');
    tag.textContent=r.id;
    const state=document.createElement('span');
    state.textContent=mode==='position'?(r.after?say('Same','同值'):say('Diff','不同')):
      !r.after?say('New error','新增差异'):r.before?say('Match','一致'):say('Fixed','已修正');
    if(!r.after)button.className='bad';
    button.append(tag,state);
    button.addEventListener('click',()=>{selected=index;detail(result.rows);});
    byId('grid').append(button);
  });
  detail(result.rows);
}
byId('lang').addEventListener('click',()=>{
  chinese=!chinese;
  history.replaceState(null,'',chinese?'#zh':'#en');
  setLanguage();render();
});
for(const name of ['position','id'])byId(name).addEventListener('click',()=>{
  mode=name;render();
});
byId('variant').addEventListener('change',()=>{selected=6;render();});
setLanguage();render();
const registry=document.modelContext ?? navigator.modelContext;
if(typeof registry?.registerTool==='function'){
  try{
    const lifetime=new AbortController();
    await registry.registerTool({
      name:'agentsource_check_alignment',
      description:'Compare ten public synthetic delivery predictions against the same reference orders. Try position versus id, then fixed or missing. Returns match counts and per-row synthetic pairs. Only the included example runs. No model call, files, network or visible changes.',
      inputSchema:{type:'object',additionalProperties:false,required:['variant','mode'],properties:{
        variant:{type:'string',enum:['original','fixed','missing']},mode:{type:'string',enum:['position','id']}
      }},
      annotations:{readOnlyHint:true,untrustedContentHint:false},
      execute:async input=>inspectAlignment(input)
    },{signal:lifetime.signal});
    window.addEventListener('pagehide',event=>{if(!event.persisted)lifetime.abort();},{once:true});
    enabled=true;
    setLanguage();
  }catch{enabled=false;}
}
