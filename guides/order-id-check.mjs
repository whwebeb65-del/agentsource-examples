// 源栈 · CN-003 长单号验收，Node.js 22+，独立免费示例，与付费工程包无关。
// node order-id-check.mjs             运行 3 次固定的本机 HTTP 测试，结束后关闭端口。
// node order-id-check.mjs 0012 order.json     本地核对，例如文件内容 {"id":"0012"}。
// 自有数据模式只读本地文件，不启动服务，不发送请求，不打印路径、原文和单号。
// 命令行参数可能保留在终端历史中，请用脱敏数据。保留前导零，不能恢复已丢失的数字。
// 退出码 0 为演示符合预期或单号一致，1 为单号不同，2 为输入错误或演示异常。

import { readFileSync, statSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';

const validId = value => typeof value === 'string' && /^[0-9]{1,40}$/.test(value);
const maxBytes = 64 * 1024;
class InputError extends Error {}

function checkExpected(value) {
  if (!validId(value)) throw new InputError('期望单号须为 1–40 位数字字符串。');
}

export function verifyOrder(expected, text) {
  checkExpected(expected);
  if (typeof text !== 'string' || Buffer.byteLength(text) > maxBytes) {
    throw new InputError('请传入不超过 64 KiB 的 JSON 文本。');
  }
  let order;
  try { order = JSON.parse(text); }
  catch { throw new InputError('JSON 无法解析。请检查双引号、括号和逗号。'); }
  if (!order || typeof order !== 'object' || Array.isArray(order) || !Object.hasOwn(order, 'id')) {
    throw new InputError('请提供一个顶层包含 id 的 JSON 对象。');
  }

  // JSON.parse 会覆盖重复键。语法验证后仅数顶层 id，兼容转义键名并跳过嵌套对象。
  let depth = 0, found = false;
  for (const [token, quoted, colon] of text.matchAll(/("(?:\\.|[^"\\])*")\s*(:)?|[{}\[\]]/g)) {
    if (!quoted) depth += token === '{' || token === '[' ? 1 : -1;
    else if (depth === 1 && colon && JSON.parse(quoted) === 'id') {
      if (found) throw new InputError('顶层 id 重复，请先确认原单号。');
      found = true;
    }
  }
  if (!validId(order.id)) throw new InputError('文件中的 id 须为 1–40 位数字字符串，请检查引号。');
  return order.id === expected;
}

export function checkLocalFile(expected, file) {
  checkExpected(expected);
  // 仅允许普通本地路径，保留 Windows 盘符，拒绝协议、网络共享路径和设备路径。
  const name = typeof file === 'string' ? file : '';
  const pathPart = process.platform === 'win32' ? name.replace(/^[A-Za-z]:[\\/]/, '') : name;
  if (!/\.json$/i.test(name) || name !== name.trim() || /^[\\/]{2}/.test(name) || /[:\x00-\x1f]/.test(pathPart)) {
    throw new InputError('只接受本地 .json 文件路径，不接受 URL 或网络共享。');
  }
  let buffer;
  try {
    const info = statSync(name);
    if (!info.isFile()) throw new InputError('请选择普通 JSON 文件。');
    if (info.size > maxBytes) throw new InputError('文件大小不能超过 64 KiB。');
    buffer = readFileSync(name);
  } catch (err) {
    if (err instanceof InputError) throw err;
    throw new InputError('文件读取失败。请检查本地路径和读取权限。');
  }
  let text;
  try { text = new TextDecoder('utf-8', {fatal:true}).decode(buffer); }
  catch { throw new InputError('请将文件保存为 UTF-8 编码。'); }
  return verifyOrder(expected, text);
}

const host = '127.0.0.1';
async function handle(req, res) {
  const send = (status, data) => {
    res.writeHead(status, {'Content-Type':'application/json', 'Connection':'close'});
    res.end(JSON.stringify(data));
  };
  if (req.method !== 'POST' || req.url !== '/id') return send(404, {error:'NOT_FOUND'});
  try {
    let text = '';
    req.setEncoding('utf8');
    for await (const piece of req) {
      text += piece;
      if (text.length > 1024) return send(413, {error:'TOO_LARGE'});
    }
    const id = JSON.parse(text)?.id;
    if (!validId(id)) return send(400, {error:'ID_STRING'});
    send(200, {id});
  } catch {
    if (!res.destroyed && !res.headersSent) send(400, {error:'INVALID_JSON'});
  }
}

function post(port, body) {
  return new Promise((resolve, reject) => {
    const req = request({
      host, port, path:'/id', method:'POST', agent:false,
      headers:{'Content-Type':'application/json'}, signal:AbortSignal.timeout(5000)
    }, res => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', part => { text += part; });
      res.on('end', () => resolve({status:res.statusCode, text}));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end(body);
  });
}

async function demo() {
  const expected = '9007199254740993', changed = '9007199254740992';
  const server = createServer({requestTimeout:5000, headersTimeout:5000}, handle);
  server.listen(0, host);
  await once(server, 'listening');
  try {
    const port = server.address().port;
    console.log('CN-003 · 合成订单 · 原单号 ' + expected);
    for (const [label, body, wanted] of [
      ['字符串 ' + expected, JSON.stringify({id:expected}), '原单核对通过'],
      ['字符串 ' + changed, JSON.stringify({id:changed}), '原单核对拦截'],
      // 直接发送数字原文，避免先在客户端转成 Number。
      ['数字 ' + expected, '{"id":' + expected + '}', '类型拦截（ID_STRING）']
    ]) {
      const {status, text} = await post(port, body);
      let result;
      if (status === 200) result = verifyOrder(expected, text) ? '原单核对通过' : '原单核对拦截';
      if (status === 400 && JSON.parse(text).error === 'ID_STRING') result = '类型拦截（ID_STRING）';
      if (result !== wanted) throw Error('Unexpected demo result');
      console.log(label + ' · HTTP ' + status + ' · ' + result);
    }
  } finally {
    await new Promise(resolve => {
      server.close(resolve);
      server.closeAllConnections();
    });
  }
  console.log('3 项演示通过。本例 HTTP 200 仅说明格式合规，仍须核对原单。');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  try {
    if (args.length === 0) await demo();
    else if (args.length === 2) {
      const ok = checkLocalFile(...args);
      console.log(ok ? '原单核对通过。' : '原单核对拦截。单号与期望值不一致，请回查原始记录。');
      process.exitCode = ok ? 0 : 1;
    } else throw new InputError('用法：node order-id-check.mjs [期望单号 本地文件.json]');
  } catch (err) {
    console.error(err instanceof InputError ? err.message : '演示失败。请确认 Node.js 22+ 可用且允许本机回环连接。');
    process.exitCode = 2;
  }
}
