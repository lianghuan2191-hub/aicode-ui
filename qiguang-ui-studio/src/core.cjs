'use strict';

const catalog = require('../data/catalog.json');
const styleAtlas = require('../data/style-atlas.json');

const DOMAINS = new Set(['style', 'style-atlas', 'palette', 'typography', 'layout', 'ux', 'chart', 'motion', 'stack']);
const DOMAIN_LABELS = {
  style: '原创风格笔记', 'style-atlas': '精选风格图鉴', palette: '配色方案', typography: '字体与排版', layout: '页面结构',
  ux: '体验规范', chart: '图表选择', motion: '动效模式', stack: '技术栈实践',
};
const SHORT_QUERY_DOMAINS = { '图': 'chart', '色': 'palette', '字': 'typography', '动': 'motion' };
const SEVERITY_RANK = { critical: 0, high: 1, medium: 2, low: 3 };
const SEVERITY_LABEL = { critical: '严重', high: '高', medium: '中', low: '低' };
const ALIASES = new Map([
  ['金融', 'finance dashboard trust'], ['财务', 'finance dashboard data'], ['数据看板', 'dashboard metrics analytics'],
  ['仪表盘', 'dashboard metrics'], ['后台', 'admin dashboard enterprise'], ['监控', 'monitoring dashboard'],
  ['手机', 'mobile touch'], ['移动端', 'mobile touch'], ['手机端', 'mobile touch'], ['阅读', 'reading article'],
  ['笔记', 'notes knowledge'], ['健康', 'health wellness'], ['教育', 'education learning'],
  ['电商', 'commerce shopping'], ['购物', 'commerce shopping'], ['高端', 'premium luxury'],
  ['优雅', 'elegant premium'], ['简洁', 'calm clarity'], ['极简', 'minimal calm'], ['深色', 'dark midnight'],
  ['暗色', 'dark midnight'], ['浅色', 'light bright'], ['自然', 'nature green'], ['温暖', 'warm friendly'],
  ['活泼', 'playful bold'], ['对比度', 'contrast readability'], ['无障碍', 'accessibility keyboard'],
  ['触控', 'touch mobile'], ['按钮', 'button action'], ['表单', 'form validation error'],
  ['错误', 'error feedback'], ['加载', 'loading progress'], ['趋势', 'trend time series'],
  ['占比', 'share composition'], ['图表', 'chart metrics'], ['字体', 'typography readable'],
  ['排版', 'typography layout'], ['动效', 'motion animation'], ['动画', 'motion animation'],
  ['布局', 'layout grid'], ['导航', 'navigation back'], ['空状态', 'empty state results'],
  ['React Native', 'react-native mobile'], ['原生安卓', 'android-native kotlin'], ['桌面', 'desktop keyboard'],
  ['毛玻璃', 'glassmorphism frosted glass'], ['玻璃拟态', 'glassmorphism'], ['液态玻璃', 'liquid glass'],
  ['新拟态', 'neumorphism soft ui'], ['新粗野', 'neubrutalism'], ['粗野主义', 'brutalism'],
  ['瑞士网格', 'swiss grid'], ['瑞士风格', 'swiss grid minimalism'], ['包豪斯', 'bauhaus'],
  ['高密度', 'data dense dashboard'], ['数据密集', 'data dense dashboard'], ['经营驾驶舱', 'executive dashboard'],
  ['财务面板', 'financial dashboard'], ['移动终端', 'terminal cli mobile'], ['终端风', 'terminal cli'],
  ['原生体验', 'apple native experience'], ['无障碍界面', 'accessible inclusive'], ['纸感阅读', 'e-ink paper reading'],
  ['杂志网格', 'editorial grid magazine'], ['陶土拟态', 'claymorphism'], ['极光渐层', 'aurora gradient'],
  ['AI原生', 'ai native interface'], ['AI 原生', 'ai native interface'], ['仪表板', 'dashboard'],
]);

function tokenize(text) {
  const source = String(text || '').toLowerCase();
  const tokens = [];
  let latin = '';
  for (let index = 0; index < source.length;) {
    const char = source[index];
    if (/[a-z0-9_]/.test(char)) {
      latin += char;
      index += 1;
      continue;
    }
    if (latin) {
      if (latin.length > 1) tokens.push(latin);
      latin = '';
    }
    if (/[\u3400-\u9fff\uf900-\ufaff]/.test(char)) {
      let run = '';
      while (index < source.length && /[\u3400-\u9fff\uf900-\ufaff]/.test(source[index])) {
        run += source[index];
        index += 1;
      }
      if (run.length === 1) tokens.push(run);
      else {
        for (let offset = 0; offset < run.length - 1; offset += 1) tokens.push(run.slice(offset, offset + 2));
        tokens.push(run);
      }
      continue;
    }
    index += 1;
  }
  if (latin.length > 1) tokens.push(latin);
  return [...new Set(tokens)];
}

function queryTerms(query) {
  const terms = new Map();
  for (const token of tokenize(query)) terms.set(token, 1);
  for (const [phrase, aliases] of ALIASES) {
    if (String(query).toLowerCase().includes(phrase.toLowerCase())) {
      for (const token of tokenize(aliases)) {
        if (!terms.has(token)) terms.set(token, 0.6);
      }
    }
  }
  return terms;
}

function expandedTokens(query) {
  return new Set(queryTerms(query).keys());
}

function weightedText(entry) {
  return [entry.name, entry.summary, entry.check, entry.action, entry.bestFor, entry.caveat,
    ...(entry.tags || []), ...(entry.principles || []), ...(entry.recommendations || []),
    ...(entry.avoid || []), ...(entry.sections || []), entry.heading, entry.body, entry.recipe]
    .filter(Boolean).join(' ');
}

const SEARCH_FIELDS = [
  { id: 'name', boost: 3.5 },
  { id: 'tags', boost: 2.5 },
  { id: 'body', boost: 1 },
];
const INDEX = catalog.entries.map((entry) => {
  const documents = {
    name: tokenize(entry.name),
    tags: tokenize((entry.tags || []).join(' ')),
    body: tokenize(weightedText(entry)),
  };
  const fields = {};
  for (const field of SEARCH_FIELDS) {
    const frequencies = new Map();
    for (const token of documents[field.id]) frequencies.set(token, (frequencies.get(token) || 0) + 1);
    fields[field.id] = { frequencies, length: documents[field.id].length };
  }
  return { entry, fields };
});
const AVERAGE_LENGTHS = {};
const DOCUMENT_FREQUENCIES = {};
for (const field of SEARCH_FIELDS) {
  const frequencies = new Map();
  for (const indexed of INDEX) {
    AVERAGE_LENGTHS[field.id] = (AVERAGE_LENGTHS[field.id] || 0) + indexed.fields[field.id].length;
    for (const token of indexed.fields[field.id].frequencies.keys()) frequencies.set(token, (frequencies.get(token) || 0) + 1);
  }
  AVERAGE_LENGTHS[field.id] /= Math.max(INDEX.length, 1);
  DOCUMENT_FREQUENCIES[field.id] = frequencies;
}

function matchScore(indexed, terms) {
  const k1 = 1.5;
  const b = 0.75;
  let score = 0;
  let hits = 0;
  for (const [term, queryWeight] of terms) {
    let termScore = 0;
    for (const field of SEARCH_FIELDS) {
      const document = indexed.fields[field.id];
      const frequency = document.frequencies.get(term) || 0;
      if (!frequency) continue;
      const documentFrequency = DOCUMENT_FREQUENCIES[field.id].get(term) || 0;
      const inverseFrequency = Math.log(1 + (INDEX.length - documentFrequency + 0.5) / (documentFrequency + 0.5));
      const averageLength = AVERAGE_LENGTHS[field.id] || 1;
      const normalization = frequency + k1 * (1 - b + b * document.length / averageLength);
      termScore += field.boost * inverseFrequency * (frequency * (k1 + 1) / normalization);
    }
    if (termScore > 0) {
      score += queryWeight * termScore;
      hits += 1;
    }
  }
  if (!hits) return 0;
  const coverage = hits / Math.max(terms.size, 1);
  return score * (0.5 + coverage * 0.5);
}

function rankEntries(query, domain, limit = 5) {
  const terms = queryTerms(query);
  return INDEX.filter(({ entry }) => !domain || entry.domain === domain)
    .map((indexed) => ({ entry: indexed.entry, relevance: matchScore(indexed, terms) }))
    .filter((item) => item.relevance > 0)
    .sort((left, right) => right.relevance - left.relevance || left.entry.name.localeCompare(right.entry.name, 'zh-CN'))
    .slice(0, limit);
}

function defaultEntry(domain, query) {
  const ranked = query ? rankEntries(query, domain, 1) : [];
  if (ranked.length) return ranked[0].entry;
  const defaults = {
    style: 'style-calm-grid', palette: 'palette-pine-mist', typography: 'type-humanist-sans',
    layout: 'layout-workbench', ux: 'rule-feedback', chart: 'chart-time-series', motion: 'motion-confirmation',
    stack: 'stack-web-foundation',
  };
  if (defaults[domain]) return catalog.entries.find((entry) => entry.id === defaults[domain]) || null;
  return INDEX.filter(({ entry }) => entry.domain === domain).map(({ entry }) => entry)[0] || null;
}

function inputText(value, label, maxLength = 2000) {
  if (typeof value !== 'string') throw new Error(`${label} 必须是文本`);
  const text = value.trim();
  if (!text) throw new Error(`${label} 不能为空`);
  if (text.length > maxLength) throw new Error(`${label} 超过 ${maxLength} 个字符`);
  return text;
}

function clampDial(value, fallback = 5) {
  if (value === undefined || value === null || value === '') return fallback;
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(1, Math.min(10, Math.round(number)));
}

function dialLabel(value, labels) {
  return labels[Math.min(labels.length - 1, Math.floor((value - 1) / 3))];
}

function spacingForDensity(density) {
  const step = density <= 3 ? 8 : density <= 7 ? 6 : 4;
  return { xs: `${step}px`, sm: `${step * 2}px`, md: `${step * 3}px`, lg: `${step * 4}px`, xl: `${step * 6}px` };
}

function luminance(hex) {
  const channels = hex.slice(1).match(/.{2}/g).map((value) => parseInt(value, 16) / 255)
    .map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrastRatio(first, second) {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return Number(((values[0] + 0.05) / (values[1] + 0.05)).toFixed(2));
}

const STACK_REFERENCE_IDS = {
  web: 'stack-web-foundation',
  react: 'stack-react-state',
  vue: 'stack-vue-boundary',
  'react-native': 'stack-react-native',
  flutter: 'stack-flutter',
  'android-native': 'stack-android-native',
  desktop: 'stack-desktop',
};

function chooseDirectionEntry(domain, query) {
  if (domain === 'style') {
    const atlasMatch = styleAtlas.entries
      .map((entry) => ({ entry, relevance: styleSearchScore(entry, queryTerms(query)) }))
      .filter((item) => item.relevance > 0)
      .sort((left, right) => right.relevance - left.relevance)[0];
    if (atlasMatch) {
      const source = atlasMatch.entry;
      return {
        entry: {
          name: source.name,
          summary: source.summary,
          principles: [
            `适用场景：${source.bestFor}`,
            `视觉/交互提示：${source.effects}`,
            `可达性风险：${source.accessibilityRisk}；移动适配：${source.mobileFit}`,
          ],
          avoid: source.avoid ? [source.avoid] : [],
          sourceAttribution: `网上素材整合 · ${styleAtlas.source.license}`,
        },
        fallback: false,
      };
    }
  }
  const matched = rankEntries(query, domain, 1)[0]?.entry || null;
  return { entry: matched || defaultEntry(domain, ''), fallback: !matched };
}

function buildRecommendation(args) {
  const query = inputText(args.query, 'query', 1200);
  const styleChoice = chooseDirectionEntry('style', query);
  const paletteChoice = chooseDirectionEntry('palette', query);
  const typographyChoice = chooseDirectionEntry('typography', query);
  const layoutChoice = chooseDirectionEntry('layout', query);
  const style = styleChoice.entry;
  const palette = paletteChoice.entry;
  const typography = typographyChoice.entry;
  const layout = layoutChoice.entry;
  const chart = rankEntries(query, 'chart', 1)[0]?.entry || null;
  const stack = args.stack === undefined || args.stack === null || args.stack === '' ? '' : inputText(args.stack, 'stack', 40);
  if (stack && !Object.prototype.hasOwnProperty.call(STACK_REFERENCE_IDS, stack)) throw new Error(`不支持的技术栈：${stack}`);
  const stackEntry = stack ? catalog.entries.find((entry) => entry.id === STACK_REFERENCE_IDS[stack]) : null;
  const stackNotes = stackEntry ? [stackEntry] : [];
  const variance = clampDial(args.variance);
  const motion = clampDial(args.motion);
  const density = clampDial(args.density);
  const notes = [];
  if (variance >= 8) notes.push('可增加不对称构图或更鲜明的强调区，但每屏仍保留一个主视觉焦点。');
  if (variance <= 3) notes.push('维持对齐和低装饰密度，用内容层级而非视觉噪声制造变化。');
  if (motion >= 8) notes.push('将复杂动效限于进入与成功等少数节点，优先提供减少动态效果版本。');
  if (motion <= 3) notes.push('采用短促状态过渡，不用循环动效装饰静态内容。');
  if (density >= 8) notes.push('高密度区域保留行对齐、可扫描列名和明确筛选入口。');
  if (density <= 3) notes.push('扩大分组间距，但不要把关键操作推到首屏之外。');
  if (!notes.length) notes.push('先保证主任务可见、输入反馈明确，再逐步增加品牌差异。');
  const structure = {
    projectName: args.projectName === undefined || args.projectName === null || args.projectName === '' ? query : inputText(args.projectName, 'projectName', 120),
    query,
    direction: {
      style: { name: style.name, rationale: style.summary, principles: style.principles, avoid: style.avoid, sourceAttribution: style.sourceAttribution || '栖光原创离线条目', fallback: styleChoice.fallback },
      palette: {
        name: palette.name,
        fallback: paletteChoice.fallback,
        colors: palette.colors,
        contrast: {
          textOnSurface: contrastRatio(palette.colors.text, palette.colors.surface),
          mutedOnSurface: contrastRatio(palette.colors.muted, palette.colors.surface),
          primaryOnSurface: contrastRatio(palette.colors.primary, palette.colors.surface),
        },
      },
      typography: { name: typography.name, heading: typography.heading, body: typography.body, scale: typography.scale, notes: typography.notes, fallback: typographyChoice.fallback },
      layout: { name: layout.name, summary: layout.summary, sections: layout.sections, fallback: layoutChoice.fallback },
      chart: chart ? { name: chart.name, bestFor: chart.bestFor, caveat: chart.caveat } : null,
      stack: stack || null,
      stackNotes: stackNotes.map((entry) => ({ name: entry.name, recommendations: entry.recommendations })),
    },
    dials: {
      variance: { value: variance, label: dialLabel(variance, ['克制', '平衡', '鲜明', '实验']) },
      motion: { value: motion, label: dialLabel(motion, ['静稳', '轻柔', '灵动', '强动效']) },
      density: { value: density, label: dialLabel(density, ['宽松', '舒展', '紧凑', '高密度']), spacing: spacingForDensity(density) },
    },
    implementationNotes: notes,
    fallbackDomains: ['style', 'palette', 'typography', 'layout'].filter((domain) => ({ style: styleChoice, palette: paletteChoice, typography: typographyChoice, layout: layoutChoice })[domain].fallback),
    checklist: ['确认主任务在首屏清楚可见', '验证文本与交互状态的对比度', '检查加载、空、失败和完成状态', '在窄屏与大字体下复测布局'],
    dataSource: '栖光原创离线条目；命中的精选风格字段附 MIT 来源标记。',
  };
  return structure;
}

function targetPlatforms(platform) {
  if (platform === 'mobile') return new Set(['mobile', 'react-native', 'flutter', 'android-native', 'ios']);
  if (platform === 'desktop') return new Set(['desktop', 'web']);
  if (platform === 'ios') return new Set(['ios', 'mobile']);
  if (['react-native', 'flutter', 'android-native'].includes(platform)) return new Set([platform, 'mobile']);
  return new Set(['web', 'desktop']);
}

function buildReview(args) {
  const target = inputText(args.target, 'target', 1200);
  const platform = String(args.platform || 'web');
  const supportedPlatforms = new Set(['web', 'mobile', 'desktop', 'react-native', 'flutter', 'android-native', 'ios']);
  if (!supportedPlatforms.has(platform)) throw new Error(`不支持的审查平台：${platform}`);
  const platforms = targetPlatforms(platform);
  const limit = Math.max(1, Math.min(20, Number.isInteger(args.maxRules) ? args.maxRules : 8));
  const ranked = rankEntries(`${target} ${platform}`, 'ux', 40);
  const rows = ranked.map(({ entry, relevance }) => ({ entry, relevance }));
  for (const { entry } of INDEX) {
    if (entry.domain === 'ux' && !rows.some((row) => row.entry.id === entry.id) && entry.tags.some((tag) => tokenize(tag).some((term) => expandedTokens(target).has(term)))) {
      rows.push({ entry, relevance: 0 });
    }
  }
  const applicable = rows.filter(({ entry }) => entry.platforms?.some((item) => platforms.has(item)));
  const frameworkRules = ['react-native', 'flutter', 'android-native'].includes(platform)
    ? rankEntries(`${target} ${platform}`, 'stack', 4)
    : [];
  for (const { entry, relevance } of frameworkRules) {
    if (!applicable.some((row) => row.entry.id === entry.id)) {
      applicable.push({
        entry: {
          ...entry,
          summary: entry.summary,
          check: '核对该技术栈建议是否符合当前页面的真实依赖、交互和系统约束。',
          action: entry.recommendations.join('；'),
          severity: 'medium',
          platforms: [platform],
        },
        relevance,
        frameworkSpecific: true,
      });
    }
  }
  const baseline = ['rule-contrast', 'rule-feedback', 'rule-empty', 'rule-layout-resize'];
  for (const id of baseline) {
    const entry = catalog.entries.find((candidate) => candidate.id === id);
    if (entry && entry.platforms.some((item) => platforms.has(item)) && !applicable.some((row) => row.entry.id === id)) {
      applicable.push({ entry, relevance: 0 });
    }
  }
  applicable.sort((left, right) => (SEVERITY_RANK[left.entry.severity] ?? 9) - (SEVERITY_RANK[right.entry.severity] ?? 9) || right.relevance - left.relevance);
  const rules = applicable.slice(0, limit).map(({ entry, relevance }) => ({
    severity: entry.severity,
    severityLabel: SEVERITY_LABEL[entry.severity] || entry.severity,
    category: entry.name,
    issue: entry.summary,
    check: entry.check,
    action: entry.action,
    relevance: Number(relevance.toFixed(2)),
    generic: relevance === 0,
    frameworkSpecific: applicable.find((item) => item.entry.id === entry.id)?.frameworkSpecific === true,
  }));
  const bySeverity = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const rule of rules) bySeverity[rule.severity] += 1;
  return {
    target,
    platform,
    summary: { matchedRules: rules.length, bySeverity },
    rules,
    note: '这是待人工核对的审查清单；它不代表已检查项目源码或已验证界面。',
  };
}

function inferDomain(query) {
  const trimmed = String(query).trim();
  if (Object.prototype.hasOwnProperty.call(SHORT_QUERY_DOMAINS, trimmed)) return SHORT_QUERY_DOMAINS[trimmed];
  if (/玻璃|拟态|粗野|瑞士|极简|风格|看板|驾驶舱|数据面板|OLED|cyberpunk|neubrutalism|glassmorphism|liquid glass|minimalism|brutalism/i.test(trimmed)) return 'style-atlas';
  const terms = expandedTokens(query);
  const candidates = ['style-atlas', 'style', 'palette', 'typography', 'layout', 'ux', 'chart', 'motion', 'stack'];
  const atlasScore = styleAtlas.entries
    .map((entry) => styleSearchScore(entry, queryTerms(query)))
    .reduce((best, score) => Math.max(best, score), 0);
  const scores = candidates.map((domain) => ({ domain, score: domain === 'style-atlas' ? atlasScore : rankEntries(query, domain, 3).reduce((sum, hit) => sum + hit.relevance, 0) }));
  scores.sort((left, right) => right.score - left.score);
  if (scores[0]?.score > 0) return scores[0].domain;
  const hint = [...terms].find((term) => term === '色' || term === '配色' || term === '颜色');
  return hint ? 'palette' : 'style';
}

function searchCatalog(args) {
  const query = inputText(args.query, 'query', 1200);
  const domain = args.domain === 'auto' || !args.domain ? inferDomain(query) : args.domain;
  if (!DOMAINS.has(domain)) throw new Error(`不支持的检索领域：${domain}`);
  const requestedLimit = Number.isInteger(args.limit) ? args.limit : 5;
  const limit = Math.max(1, Math.min(domain === 'style-atlas' ? styleAtlas.entries.length : 10, requestedLimit));
  if (domain === 'style-atlas') {
    const atlas = searchStyleAtlas({ query, family: args.family, sort: args.sort, limit });
    return { ...atlas, domain, domainLabel: DOMAIN_LABELS[domain], results: atlas.entries, count: atlas.count };
  }
  let results = rankEntries(query, domain, limit);
  let fallback = false;
  if (!results.length) {
    const entry = defaultEntry(domain, query);
    if (entry) {
      results = [{ entry, relevance: 0 }];
      fallback = true;
    }
  }
  return {
    query, domain, domainLabel: DOMAIN_LABELS[domain], count: results.length,
    results: results.map(({ entry, relevance }) => ({ ...entry, relevance: Number(relevance.toFixed(2)), fallback: fallback && relevance === 0 })),
    note: fallback ? '未找到明确匹配，已提供该领域的默认参考项。' : '相关度是本次检索的排序信号，不是准确率或置信度。',
  };
}

const STYLE_FAMILIES = [...new Set(styleAtlas.entries.map((entry) => entry.family))].sort((a, b) => a.localeCompare(b, 'zh-CN'));
const STYLE_COMPLEXITY_RANK = { Low: 0, Medium: 1, High: 2 };
const STYLE_PALETTES = new Map(catalog.entries.filter((entry) => entry.domain === 'palette').map((entry) => [entry.id, entry]));

function styleSearchScore(entry, terms) {
  const nameTerms = new Set(tokenize(`${entry.name} ${entry.originalName}`));
  const tagTerms = new Set(tokenize(entry.tags.join(' ')));
  const bodyTerms = new Set(tokenize(`${entry.summary} ${entry.bestFor} ${entry.avoid} ${entry.family}`));
  let score = 0;
  let hits = 0;
  for (const [term, weight] of terms) {
    const fieldWeight = (nameTerms.has(term) ? 4 : 0) + (tagTerms.has(term) ? 2.5 : 0) + (bodyTerms.has(term) ? 1 : 0);
    if (fieldWeight) {
      score += weight * fieldWeight;
      hits += 1;
    }
  }
  return hits ? score * (0.5 + hits / Math.max(terms.size, 1) * 0.5) : 0;
}

function presentStyle(entry, relevance = 0) {
  const palette = STYLE_PALETTES.get(entry.paletteId);
  if (!palette) throw new Error(`风格缺少栖光配色映射：${entry.id}`);
  return {
    ...entry,
    paletteName: palette.name,
    palette: palette.colors,
    sourceAttribution: `网上素材整合 · ${styleAtlas.source.license}`,
    contrast: {
      textOnSurface: contrastRatio(palette.colors.text, palette.colors.surface),
      mutedOnSurface: contrastRatio(palette.colors.muted, palette.colors.surface),
      primaryOnSurface: contrastRatio(palette.colors.primary, palette.colors.surface),
    },
    relevance: Number(relevance.toFixed(2)),
  };
}

function searchStyleAtlas(args = {}) {
  const query = args.query === undefined || args.query === null || args.query === '' ? '' : inputText(args.query, 'query', 300);
  const family = args.family || '全部';
  if (family !== '全部' && !STYLE_FAMILIES.includes(family)) throw new Error(`不支持的风格分类：${family}`);
  const sort = args.sort || 'relevance';
  if (!['relevance', 'name', 'complexity'].includes(sort)) throw new Error(`不支持的排序方式：${sort}`);
  const limit = Math.max(1, Math.min(styleAtlas.entries.length, Number.isInteger(args.limit) ? args.limit : styleAtlas.entries.length));
  const terms = queryTerms(query);
  const ranked = styleAtlas.entries
    .filter((entry) => family === '全部' || entry.family === family)
    .map((entry) => ({ entry, relevance: query ? styleSearchScore(entry, terms) : 0 }))
    .filter(({ relevance }) => !query || relevance > 0);
  ranked.sort((left, right) => {
    if (sort === 'name') return left.entry.name.localeCompare(right.entry.name, 'zh-CN');
    if (sort === 'complexity') return (STYLE_COMPLEXITY_RANK[left.entry.complexity] ?? 9) - (STYLE_COMPLEXITY_RANK[right.entry.complexity] ?? 9) || left.entry.name.localeCompare(right.entry.name, 'zh-CN');
    return right.relevance - left.relevance || left.entry.name.localeCompare(right.entry.name, 'zh-CN');
  });
  return {
    query,
    family,
    sort,
    count: Math.min(limit, ranked.length),
    total: ranked.length,
    entries: ranked.slice(0, limit).map(({ entry, relevance }) => presentStyle(entry, relevance)),
    families: ['全部', ...STYLE_FAMILIES],
    source: styleAtlas.source,
    note: '风格提示经栖光整理；原始设计字段来自 MIT 授权资料。风格不是系统设计成品，实际交付需依据产品上下文复核。',
  };
}

function compareStyleAtlas(args = {}) {
  if (!Array.isArray(args.ids) || args.ids.length < 2 || args.ids.length > 3) throw new Error('比较需要选择 2–3 种风格');
  const ids = [...new Set(args.ids)];
  if (ids.length !== args.ids.length) throw new Error('比较列表不能包含重复风格');
  const entries = ids.map((id) => {
    const entry = styleAtlas.entries.find((candidate) => candidate.id === id);
    if (!entry) throw new Error(`未找到可比较风格：${id}`);
    return presentStyle(entry);
  });
  return { mode: 'compare', entries, dimensions: ['视觉方向', '适用场景', '避免场景', '无障碍风险', '移动适配', '实现复杂度'], source: styleAtlas.source };
}

function getCatalogStats() {
  const counts = {};
  for (const entry of catalog.entries) counts[entry.domain] = (counts[entry.domain] || 0) + 1;
  return {
    version: catalog.version,
    title: catalog.title,
    totalEntries: catalog.entries.length,
    curatedStyleEntries: styleAtlas.entries.length,
    styleFamilies: STYLE_FAMILIES,
    domains: counts,
    offline: true,
  };
}

module.exports = {
  tokenize,
  rankEntries,
  buildRecommendation,
  buildReview,
  searchCatalog,
  searchStyleAtlas,
  compareStyleAtlas,
  getCatalogStats,
  inputText,
  contrastRatio,
  DOMAIN_LABELS,
  SEVERITY_RANK,
  styleAtlas,
};
