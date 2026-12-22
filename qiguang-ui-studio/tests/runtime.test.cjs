'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const readline = require('node:readline');

function startRuntime(entry) {
  const child = spawn(process.execPath, [entry], { stdio: ['pipe', 'pipe', 'pipe'] });
  const lines = readline.createInterface({ input: child.stdout });
  const pending = new Map();
  lines.on('line', (line) => {
    const response = JSON.parse(line);
    const resolve = pending.get(response.id);
    if (resolve) {
      pending.delete(response.id);
      resolve(response);
    }
  });
  let nextId = 1;
  return {
    child,
    request(method, params) {
      const id = nextId++;
      return new Promise((resolve, reject) => {
        pending.set(id, resolve);
        child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`, (error) => {
          if (error) {
            pending.delete(id);
            reject(error);
          }
        });
      });
    },
  };
}

test('AiCode runtime dispatches tool.invoke and ui.invoke JSON-RPC envelopes', async (context) => {
  const runtime = startRuntime(path.resolve(__dirname, '../dist/main.cjs'));
  context.after(() => runtime.child.kill());

  const tool = await runtime.request('tool.invoke', {
    handler: 'tools.search',
    args: { query: '键盘焦点', domain: 'ux', limit: 2 },
  });
  assert.equal(tool.result.domain, 'ux');
  assert.ok(tool.result.count > 0);

  const page = await runtime.request('ui.invoke', {
    handler: 'tools.review',
    args: { target: '移动端登录表单', platform: 'mobile', maxRules: 3 },
  });
  assert.equal(page.result.platform, 'mobile');
  assert.ok(page.result.rules.length > 0);

  const atlas = await runtime.request('tool.invoke', {
    handler: 'tools.style_atlas',
    args: { query: '数据看板', family: '数据可视化', limit: 4 },
  });
  assert.equal(atlas.result.family, '数据可视化');
  assert.ok(atlas.result.entries.some((entry) => entry.id === 'data-dense-dashboard'));

  const compare = await runtime.request('ui.invoke', {
    handler: 'tools.style_compare',
    args: { ids: ['glassmorphism', 'accessible-and-ethical'] },
  });
  assert.equal(compare.result.mode, 'compare');
  assert.equal(compare.result.entries.length, 2);

  const unknown = await runtime.request('tool.invoke', { handler: 'tools.missing', args: {} });
  assert.equal(unknown.error.code, 'METHOD_UNKNOWN');
});
