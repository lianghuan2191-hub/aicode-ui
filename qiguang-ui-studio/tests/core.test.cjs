'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../data/catalog.json');
const {
  buildRecommendation, buildReview, searchCatalog, searchStyleAtlas, compareStyleAtlas, getCatalogStats, contrastRatio, tokenize, rankEntries, inputText,
} = require('../src/core.cjs');

test('original catalog is self-consistent and contains all supported domains', () => {
  assert.ok(catalog.entries.length >= 60);
  assert.equal(new Set(catalog.entries.map((entry) => entry.id)).size, catalog.entries.length);
  for (const entry of catalog.entries) {
    assert.ok(entry.id && entry.name && entry.summary && entry.domain);
  }
  const stats = getCatalogStats();
  assert.equal(stats.totalEntries, catalog.entries.length);
  assert.equal(stats.curatedStyleEntries, 34);
  for (const domain of ['style', 'palette', 'typography', 'layout', 'ux', 'chart', 'motion', 'stack']) {
    assert.ok(stats.domains[domain] > 0, `${domain} must have content`);
  }
});

test('CJK and English search ranks matching design entries with deterministic relevance', () => {
  assert.equal(tokenize('财务数据看板 dark UI').includes('财务'), true);
  assert.equal(searchCatalog({ query: '金融 数据看板', domain: 'style' }).results[0].id, 'style-calm-grid');
  assert.equal(searchCatalog({ query: '深色监控', domain: 'palette' }).results[0].id, 'palette-midnight-aqua');
  assert.equal(searchCatalog({ query: '表单 校验', domain: 'ux' }).results[0].id, 'rule-form-error');
  assert.ok(rankEntries('accessible keyboard', 'ux', 3).length > 0);
});

test('recommendation returns original design direction, actual palette contrast and bounded dials', () => {
  const result = buildRecommendation({
    query: '金融数据看板 深色', projectName: '资产工作台', stack: 'react',
    variance: 99, motion: 0, density: 8,
  });
  assert.equal(result.projectName, '资产工作台');
  assert.equal(result.direction.style.name, '财务数据面板');
  assert.match(result.direction.style.sourceAttribution, /MIT/);
  assert.equal(result.direction.palette.name, '午夜与海蓝');
  assert.equal(result.dials.variance.value, 10);
  assert.equal(result.dials.motion.value, 1);
  assert.equal(result.dials.density.spacing.md, '12px');
  assert.equal(result.direction.palette.contrast.textOnSurface, contrastRatio('#EDF4FA', '#1A293A'));
  assert.ok(result.direction.stackNotes[0].recommendations.length > 0);
  assert.deepEqual(result.fallbackDomains, []);
  assert.ok(result.checklist.length >= 4);
  const broad = buildRecommendation({ query: 'qzxv impossible phrase' });
  assert.deepEqual(broad.fallbackDomains, ['style', 'palette', 'typography', 'layout']);
  assert.throws(() => buildRecommendation({ query: 'valid design request', stack: 'unknown-stack' }), /不支持的技术栈/);
});

test('review ranks applicable rules by severity and clearly identifies fallback checks', () => {
  const mobile = buildReview({ target: '移动端登录表单 校验', platform: 'mobile', maxRules: 12 });
  const web = buildReview({ target: '登录表单 键盘焦点', platform: 'web', maxRules: 12 });
  assert.ok(mobile.rules.some((rule) => rule.category === '触控面积与间距'));
  assert.ok(web.rules.some((rule) => rule.category === '键盘焦点可见'));
  assert.ok(mobile.rules.some((rule) => rule.category === '表单错误定位'));
  for (let index = 1; index < mobile.rules.length; index += 1) {
    const previous = mobile.rules[index - 1];
    const current = mobile.rules[index];
    const order = { critical: 0, high: 1, medium: 2, low: 3 };
    assert.ok(order[previous.severity] <= order[current.severity]);
  }
  assert.match(mobile.note, /不代表/);
});

test('domain search supplies explicit fallback semantics and clamps result count', () => {
  const result = searchCatalog({ query: 'qzxv impossible phrase', domain: 'palette', limit: 100 });
  assert.equal(result.count, 1);
  assert.equal(result.results[0].fallback, true);
  assert.match(result.note, /默认参考/);
  assert.equal(searchCatalog({ query: '色' }).domain, 'palette');
  assert.equal(searchCatalog({ query: '玻璃拟态' }).domain, 'style-atlas');
  assert.equal(searchCatalog({ query: '毛玻璃 深色' }).domain, 'style-atlas');
  assert.equal(searchCatalog({ query: '财务数据看板 经营驾驶舱' }).domain, 'style-atlas');
  assert.equal(searchCatalog({ query: '图' }).domain, 'chart');
  assert.equal(searchCatalog({ query: '字' }).domain, 'typography');
  assert.equal(searchCatalog({ query: '动' }).domain, 'motion');
  assert.throws(() => searchCatalog({ query: 'test', domain: 'unknown' }), /不支持/);
  assert.throws(() => searchCatalog({ query: '' }), /不能为空/);
  assert.throws(() => searchCatalog({ query: 'a'.repeat(1201) }), /超过/);
});

test('style atlas imports a curated, attributed current-style subset and supports filter/compare', () => {
  const { styleAtlas } = require('../src/core.cjs');
  assert.equal(styleAtlas.entries.length, 34);
  assert.equal(styleAtlas.source.sourceCommit, '6c417b8c84862404b1ded6c1e7b5f502b45ba73a');
  assert.ok(styleAtlas.entries.every((entry) => ['active', 'supplemental'].includes(entry.status)));
  assert.equal(styleAtlas.source.license, 'MIT');
  assert.equal(styleAtlas.source.project, '网上素材整合');
  assert.ok(styleAtlas.source.url.includes('github.com/ChenYiming-aaa/dsh-ui-ux-pro-max'));
  const all = searchStyleAtlas({});
  assert.equal(all.entries.length, 34);
  assert.equal(all.source.license, 'MIT');
  assert.ok(all.entries.every((entry) => entry.palette && entry.contrast && entry.sourceAttribution));
  assert.ok(all.entries.every((entry) => entry.contrast.textOnSurface > 3));
  const mobile = searchStyleAtlas({ family: '移动应用', sort: 'name', limit: 8 });
  assert.ok(mobile.entries.length > 0 && mobile.entries.every((entry) => entry.family === '移动应用'));
  const glass = searchStyleAtlas({ query: '毛玻璃 深色', family: '全部' });
  assert.equal(glass.entries[0].id, 'glassmorphism');
  assert.deepEqual(compareStyleAtlas({ ids: ['glassmorphism', 'accessible-and-ethical'] }).entries.map((entry) => entry.id), ['glassmorphism', 'accessible-and-ethical']);
  assert.throws(() => compareStyleAtlas({ ids: ['glassmorphism'] }), /2–3/);
  assert.throws(() => compareStyleAtlas({ ids: ['glassmorphism', 'glassmorphism'] }), /重复/);
  assert.throws(() => searchStyleAtlas({ family: 'unknown' }), /不支持的风格分类/);
});

test('all original palettes use valid hex colors', () => {
  for (const entry of catalog.entries.filter((item) => item.domain === 'palette')) {
    for (const color of Object.values(entry.colors)) assert.match(color, /^#[0-9A-Fa-f]{6}$/);
    assert.ok(contrastRatio(entry.colors.text, entry.colors.surface) > 3);
  }
});
