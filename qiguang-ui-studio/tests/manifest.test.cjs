'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'plugin.json'), 'utf8'));

test('AiCode manifest references complete runtime, page, skill, and tool files', () => {
  assert.equal(manifest.manifestVersion, 1);
  assert.match(manifest.id, /^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$/);
  assert.equal(manifest.publisher, manifest.id.split('.')[0]);
  assert.ok(manifest.engines.pluginApi);
  assert.ok(manifest.icon.endsWith('.png'));
  const iconPath = path.join(root, manifest.icon);
  assert.ok(fs.existsSync(iconPath));
  assert.ok(fs.statSync(iconPath).size <= 256 * 1024);
  const ids = manifest.contributes.tools.map((tool) => tool.id);
  assert.equal(new Set(ids).size, ids.length, 'tool ids are unique');
  for (const relative of [manifest.runtime.entry, manifest.contributes.configPage]) {
    assert.ok(fs.existsSync(path.join(root, relative)), `build output ${relative}`);
  }
  for (const skill of manifest.contributes.skills) {
    assert.ok(fs.readFileSync(path.join(root, skill.file), 'utf8').trim().length > 0);
  }
  for (const tool of manifest.contributes.tools) {
    const schema = JSON.parse(fs.readFileSync(path.join(root, tool.inputSchema), 'utf8'));
    assert.equal(schema.type, 'object');
    if (tool.id === 'review' || tool.id === 'recommend' || tool.id === 'search') {
      assert.ok(schema.required.includes(tool.id === 'review' ? 'target' : 'query'));
    }
  }
  const html = fs.readFileSync(path.join(root, 'pages/catalog.html'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'pages/assets/app.js'), 'utf8');
  const styles = fs.readFileSync(path.join(root, 'pages/assets/style.css'), 'utf8');
  assert.match(html, /\.\/assets\/app\.js/);
  assert.match(html, /\.\/assets\/style\.css/);
  assert.match(html, /data-action="save"/);
  assert.match(html, /保存到当前工作区/);
  assert.match(html, /data-action="share"/);
  assert.match(html, /系统分享面板/);
  assert.match(html, /data-tab="workspace-ai"/);
  assert.match(html, /id="workspace-files"/);
  assert.match(html, /id="list-workspace-files"/);
  assert.match(html, /id="install-ui-library"/);
  assert.match(html, /项目级 AI 技能/);
  assert.match(html, /id="reference-url"/);
  assert.match(html, /只读取你填写的文件/);
  assert.match(html, /不会读取 AiCode 应用私有源码/);
  assert.match(html, /AI 会在新聊天中以规划模式回复/);
  assert.match(html, /不会由插件直接修改文件/);
  assert.match(html, /id="mode-guide-title"/);
  assert.match(html, /id="result-content" role="region" tabindex="-1"/);
  assert.match(html, /保存位置和分享方式/);
  assert.match(app, /网上素材整合/);
  assert.match(html, /不会创建新工作区或代码项目/);
  assert.match(html, /id="operation-status" role="status"/);
  assert.match(html, /aria-describedby="query-hint query-error"/);
  assert.match(app, /aicode\.fs\.write/);
  assert.match(app, /aicode\.fs\.read/);
  assert.match(app, /aicode\.fs\.list/);
  assert.match(app, /aicode\.http\.request/);
  assert.match(app, /aicode\.chat\.createSession/);
  assert.match(app, /aicode\.chat\.sendMessage/);
  assert.match(app, /mode: 'plan'/);
  assert.match(app, /最多选择 8 个工作区文件/);
  assert.match(app, /工作区发生变化/);
  assert.match(app, /用户指定 HTTPS 网页摘录/);
  assert.match(app, /assertWorkspaceRequestActive/);
  assert.match(app, /最多 10000 字符/);
  assert.match(app, /readBundledLibraryFile/);
  assert.match(app, /\.aicode\/skills\/ui-ux-pro-max/);
  assert.match(app, /fs\.rename\(stage, target/);
  assert.ok(fs.existsSync(path.join(root, 'assets/ui-library/LICENSE.dsh-ui-ux-pro-max')));
  assert.ok(fs.existsSync(path.join(root, 'assets/ui-library/LICENSE.ui-ux-pro-max-skill')));
  assert.match(app, /aicode\.share\.text/);
  assert.match(app, /README\.md/);
  assert.match(app, /plan\.json/);
  assert.doesNotMatch(app, /currentAtlasEntries/);
  assert.match(app, /modeViews\.set\(mode/);
  assert.match(app, /content\.innerHTML = saved\.resultHtml/);
  assert.match(app, /actionsHidden: currentResult \? false : resultActions\.hidden/);
  assert.match(app, /focusNextResult/);
  assert.match(app, /setAttribute\('aria-valuetext'/);
  assert.match(app, /['"]aria-valuetext['"], `\$\{level\}\/10/);
  assert.match(app, /data-retry/);
  assert.match(styles, /@media \(max-width: 760px\)/);
  assert.match(styles, /\.mode-guide/);
  assert.match(styles, /\.export-help/);
  assert.match(styles, /:focus-visible/);
  assert.match(styles, /prefers-reduced-motion: reduce/);
  assert.ok(fs.existsSync(path.join(root, 'dist/pages/assets/app.js')));
  assert.ok(fs.existsSync(path.join(root, 'dist/pages/assets/style.css')));
  assert.ok(fs.existsSync(path.join(root, 'dist/pages/assets/atlas.css')));
  assert.ok(fs.existsSync(path.join(root, 'data/catalog.json')));
  assert.ok(fs.existsSync(path.join(root, 'data/style-atlas.json')));
  const uiLibrary = JSON.parse(fs.readFileSync(path.join(root, 'assets/ui-library/manifest.json'), 'utf8'));
  assert.equal(uiLibrary.format, 'qiguang-ui-ux-workspace-library');
  assert.equal(uiLibrary.totals.style, 89);
  assert.equal(uiLibrary.totals.color, 194);
  assert.equal(uiLibrary.totals.ux, 141);
  assert.equal(uiLibrary.fontCount, 1934);
  for (const shard of uiLibrary.shards) {
    assert.ok(fs.statSync(path.join(root, 'assets/ui-library', shard.name)).size < 512 * 1024, shard.name);
    assert.ok(fs.existsSync(path.join(root, 'dist/pages/assets/ui-library', shard.name)), shard.name);
  }
  for (const license of uiLibrary.source.licenseFiles) {
    assert.ok(fs.existsSync(path.join(root, 'assets/ui-library', license)), license);
  }
  assert.ok(fs.existsSync(path.join(root, 'THIRD_PARTY_NOTICES.md')));
  const atlas = JSON.parse(fs.readFileSync(path.join(root, 'data/style-atlas.json'), 'utf8'));
  assert.equal(atlas.source.license, 'MIT');
  assert.match(atlas.source.sourceCommit, /^[0-9a-f]{40}$/);
  const notices = fs.readFileSync(path.join(root, 'THIRD_PARTY_NOTICES.md'), 'utf8');
  assert.match(notices, new RegExp(atlas.source.sourceCommit));
  assert.match(notices, /MIT License/);
});
