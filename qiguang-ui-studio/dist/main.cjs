'use strict';

const core = require('./core.cjs');

const handlers = {
  'tools.recommend': async (args) => core.buildRecommendation(args || {}),
  'tools.review': async (args) => core.buildReview(args || {}),
  'tools.search': async (args) => core.searchCatalog(args || {}),
  'tools.style_atlas': async (args) => core.searchStyleAtlas(args || {}),
  'tools.style_compare': async (args) => core.compareStyleAtlas(args || {}),
};

function respond(message, payload) {
  if (message.id === undefined || message.id === null) return;
  process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id: message.id, ...payload })}\n`);
}

async function dispatch(message) {
  if (!message || typeof message !== 'object' || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
    respond(message || {}, { error: { code: 'INVALID_REQUEST', message: '无效的 JSON-RPC 请求' } });
    return;
  }
  const forwarded = ['tool.invoke', 'ui.invoke'].includes(message.method);
  const handlerName = forwarded && message.params && message.params.handler;
  const handler = typeof handlerName === 'string' && Object.prototype.hasOwnProperty.call(handlers, handlerName)
    ? handlers[handlerName]
    : null;
  if (!forwarded || !handler || (message.method === 'tool.invoke' && !handlerName.startsWith('tools.'))) {
    respond(message, { error: { code: 'METHOD_UNKNOWN', message: `未注册的方法：${handlerName || message.method}` } });
    return;
  }
  try {
    const handlerArgs = message.params.args || {};
    if (!handlerArgs || typeof handlerArgs !== 'object' || Array.isArray(handlerArgs)) throw new Error('工具参数必须是 JSON 对象');
    const result = await handler(handlerArgs);
    respond(message, { result });
  } catch (error) {
    respond(message, { error: { code: 'PLUGIN_ERROR', message: error instanceof Error ? error.message : String(error) } });
  }
}

let buffer = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  buffer += chunk;
  let newline;
  while ((newline = buffer.indexOf('\n')) !== -1) {
    const line = buffer.slice(0, newline).trim();
    buffer = buffer.slice(newline + 1);
    if (!line) continue;
    try {
      void dispatch(JSON.parse(line));
    } catch (error) {
      process.stderr.write(`Invalid plugin request JSON: ${error.message}\n`);
    }
  }
});
process.stdin.on('end', () => {
  const finalLine = buffer.trim();
  if (!finalLine) return;
  try {
    void dispatch(JSON.parse(finalLine));
  } catch (error) {
    process.stderr.write(`Invalid final plugin request JSON: ${error.message}\n`);
  }
});

module.exports = { handlers, dispatch };
