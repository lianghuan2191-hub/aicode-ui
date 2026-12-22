'use strict';

const fs = require('node:fs');
const path = require('node:path');

const CURATION = {
  'minimalism-and-swiss-style': { name: '极简瑞士网格', family: '通用视觉', summary: '用清楚的网格、明确的标题层级与克制留白组织界面，让内容和操作先于装饰。', preview: 'swiss', palette: 'palette-ink-citrus' },
  neumorphism: { name: '柔和浮雕', family: '通用视觉', summary: '以浅色表面、柔影和轻微按压反馈建立触感；仅用于层级简单、对比度易控制的局部组件。', preview: 'neumorph', palette: 'palette-clay-rose' },
  glassmorphism: { name: '雾面玻璃', family: '通用视觉', summary: '通过半透明表层和背景层次表达浮层关系；玻璃效果不能替代可读背景和文字对比。', preview: 'glass', palette: 'palette-orchid-lime' },
  brutalism: { name: '原生粗野主义', family: '通用视觉', summary: '直接使用硬边界、强对比和不对称排版，把内容语气放在精致装饰之前。', preview: 'brutal', palette: 'palette-berry-snow' },
  'dark-mode-oled': { name: 'OLED 深色', family: '通用视觉', summary: '用深色层级与少量状态强调色服务低光环境；纯黑区域和亮字需结合长时间阅读测试。', preview: 'oled', palette: 'palette-midnight-aqua' },
  'accessible-and-ethical': { name: '包容与可达', family: '通用视觉', summary: '把键盘操作、焦点可见、语义和动态效果偏好纳入基础视觉方案，而不是上线前补丁。', preview: 'accessible', palette: 'palette-ink-citrus' },
  claymorphism: { name: '陶土软拟态', family: '通用视觉', summary: '使用圆润形状和轻柔层次形成亲和感；文字、边界及交互状态仍需保持清楚。', preview: 'clay', palette: 'palette-clay-rose' },
  'aurora-ui': { name: '极光渐层', family: '通用视觉', summary: '用低频渐层塑造氛围，适合品牌首屏或小块背景，不应干扰长文本与高密度信息。', preview: 'aurora', palette: 'palette-orchid-lime' },
  'retro-futurism': { name: '复古未来', family: '通用视觉', summary: '融合复古几何和未来感信号，适合有明确品牌叙事的内容与娱乐产品。', preview: 'retro', palette: 'palette-midnight-aqua' },
  'flat-design': { name: '清晰扁平', family: '通用视觉', summary: '以颜色、排版和间距建立层级，减少装饰性阴影，适合跨端效率界面。', preview: 'flat', palette: 'palette-pine-mist' },
  'data-dense-dashboard': { name: '高密度数据面板', family: '数据可视化', summary: '通过对齐、分组和紧凑控件承载高频数据；保留筛选、表头、状态与读取顺序。', preview: 'dense', palette: 'palette-slate-coral' },
  'executive-dashboard': { name: '经营摘要面板', family: '数据可视化', summary: '先给决策者关键指标和变化方向，再逐层提供原因与可追溯细节。', preview: 'executive', palette: 'palette-ink-citrus' },
  'real-time-monitoring': { name: '实时监控面板', family: '数据可视化', summary: '突出运行状态、异常信号和更新时效，避免把闪烁动画当作实时性说明。', preview: 'realtime', palette: 'palette-midnight-aqua' },
  'financial-dashboard': { name: '财务数据面板', family: '数据可视化', summary: '让金额、统计口径、期间和盈亏方向一起呈现；颜色只作辅助编码。', preview: 'financial', palette: 'palette-pine-mist' },
  'neubrutalism': { name: '新粗野主义', family: '通用视觉', summary: '以粗边框、硬投影和明亮色块塑造鲜明态度，操作对象与焦点仍应易于辨识。', preview: 'neo', palette: 'palette-berry-snow' },
  'bento-box-grid': { name: '便当式模块网格', family: '通用视觉', summary: '用大小不一的模块组织一组相关信息，适合功能概览和轻量仪表盘。', preview: 'bento', palette: 'palette-ink-citrus' },
  'cyberpunk-ui': { name: '赛博信号', family: '通用视觉', summary: '以暗底、霓虹强调和终端线索营造未来感，谨慎控制辉光、动画和长文对比度。', preview: 'cyberpunk', palette: 'palette-midnight-aqua' },
  'organic-biophilic': { name: '有机自然', family: '通用视觉', summary: '借自然色和柔和形态传达舒适、生态与健康感，避免纹理抢占信息层级。', preview: 'organic', palette: 'palette-moss-cream' },
  'ai-native-ui': { name: 'AI 原生工作流', family: '通用视觉', summary: '为输入、生成、引用来源、修订和失败恢复设计连续状态，让模型能力可理解、可控。', preview: 'ai', palette: 'palette-orchid-lime' },
  'e-ink-paper': { name: '纸感阅读', family: '通用视觉', summary: '以温和纸色、清晰正文和克制控件降低阅读干扰，优先维护字号、行长和段落节奏。', preview: 'paper', palette: 'palette-moss-cream' },
  'terminal-cli-mobile': { name: '移动终端面板', family: '移动应用', summary: '将命令行语言适配到触控设备，需补足可发现操作、手指目标和非等宽阅读体验。', preview: 'terminal', palette: 'palette-midnight-aqua' },
  'material-you-md3-mobile': { name: 'Material 3 Expressive', family: '移动应用', summary: '围绕动态色彩、系统组件和 Android 导航习惯构建界面；按真实平台能力实施。', preview: 'material', palette: 'palette-orchid-lime' },
  'enterprise-saas-mobile': { name: '企业 SaaS 移动端', family: '移动应用', summary: '把桌面工作流压缩成单手可操作任务，保留状态、权限、提交反馈和上下文。', preview: 'enterprise', palette: 'palette-slate-coral' },
  'apple-native-experience': { name: 'Apple 原生体验', family: '系统设计', summary: '适配 iOS、iPadOS 与 macOS 的平台节奏、系统语义色和导航方式，不把 Liquid Glass 当成唯一风格。', preview: 'apple', palette: 'palette-slate-coral' },
  'fluent-2': { name: 'Fluent 2', family: '系统设计', summary: '用语义令牌、克制层次和一致的跨平台反馈服务 Microsoft 生态与企业工作流。', preview: 'fluent', palette: 'palette-ink-citrus' },
  'shopify-polaris': { name: 'Shopify Polaris', family: '系统设计', summary: '面向商家后台、订单与商品管理流程，优先让任务状态和批量操作清楚可见。', preview: 'shopify', palette: 'palette-moss-cream' },
  'spectrum-design-system': { name: 'Adobe Spectrum', family: '系统设计', summary: '适用于创作、媒体和专业工具界面的密集工作流与跨产品一致性。', preview: 'spectrum', palette: 'palette-berry-snow' },
  'liquid-glass': { name: 'Liquid Glass', family: '系统设计', summary: '以透光材质强调系统层级与导航关系；应尊重平台实现条件、减少透明度设置和对比度需求。', preview: 'liquid', palette: 'palette-midnight-aqua' },
  'editorial-grid-magazine': { name: '杂志编辑网格', family: '内容阅读', summary: '通过有节奏的栏网、标题与图像编排呈现深度内容，不牺牲正文阅读宽度。', preview: 'editorial', palette: 'palette-clay-rose' },
  'pixel-art': { name: '像素复古', family: '通用视觉', summary: '使用有限色阶、像素边缘和复古符号构建游戏或怀旧语气，确保正文仍易读。', preview: 'pixel', palette: 'palette-orchid-lime' },
  'nature-distilled': { name: '自然提炼', family: '通用视觉', summary: '用克制的自然色与细腻留白传达安定、手作和生活方式气质。', preview: 'nature', palette: 'palette-moss-cream' },
  'motion-driven': { name: '动效叙事', family: '通用视觉', summary: '让动画解释状态、空间和内容顺序；为减少动态效果偏好准备静态替代。', preview: 'motion', palette: 'palette-orchid-lime' },
  'micro-interactions': { name: '微交互反馈', family: '通用视觉', summary: '用短而明确的状态过渡确认按压、提交和成功，不让动画拖慢高频任务。', preview: 'micro', palette: 'palette-berry-snow' },
  'swiss-modernism-2-0': { name: '瑞士现代主义 2.0', family: '通用视觉', summary: '以清晰基线、排版秩序与现代组件构建可靠的专业信息层级。', preview: 'swiss', palette: 'palette-ink-citrus' },
};

function text(value) {
  return String(value || '').trim();
}

function keywords(value) {
  return text(value).split(',').map((item) => item.trim()).filter(Boolean);
}

function risk(value) {
  const match = String(value || '').match(/risk:([a-z-]+)/i);
  return match ? match[1].toLowerCase() : 'unknown';
}

function build(sourcePath) {
  const source = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
  const sourceStyles = source.domains && source.domains.style;
  if (!Array.isArray(sourceStyles)) throw new Error('Source file must contain domains.style rows');
  const selected = [];
  for (const [id, labels] of Object.entries(CURATION)) {
    const row = sourceStyles.find((candidate) => candidate['Style ID'] === id);
    if (!row) throw new Error(`Missing upstream style row: ${id}`);
    if (!['active', 'supplemental'].includes(String(row.Status).toLowerCase())) {
      throw new Error(`Refusing non-current style: ${id} (${row.Status})`);
    }
    selected.push({
      id,
      name: labels.name,
      originalName: row['Style Category'],
      family: labels.family,
      summary: labels.summary,
      tags: keywords(row.Keywords),
      paletteId: labels.palette,
      preview: labels.preview,
      status: String(row.Status).toLowerCase(),
      bestFor: text(row['Best For']),
      avoid: text(row['Do Not Use For']),
      effects: text(row['Effects & Animation']),
      accessibilityRisk: risk(row.Accessibility),
      performanceCost: (String(row.Performance || '').match(/cost:([a-z-]+)/i) || [,'unknown'])[1].toLowerCase(),
      mobileFit: text(row['Mobile-Friendly']),
      complexity: text(row.Complexity),
    });
  }
  return {
    schemaVersion: 1,
    title: '栖光精选风格图鉴',
    source: {
      project: '网上素材整合',
      url: 'https://github.com/ChenYiming-aaa/dsh-ui-ux-pro-max',
      website: 'https://chenyiming-aaa.github.io/dsh-ui-ux-pro-max/gallery/index.html',
      license: 'MIT',
      sourceCommit: '6c417b8c84862404b1ded6c1e7b5f502b45ba73a',
      datasetSource: 'https://github.com/nextlevelbuilder/ui-ux-pro-max-skill',
      datasetLicense: 'MIT',
      fieldOrigins: ['Style ID', 'Style Category', 'Type', 'Keywords', 'Status', 'Best For', 'Do Not Use For', 'Effects & Animation', 'Accessibility', 'Performance', 'Mobile-Friendly', 'Complexity'],
    },
    rules: {
      inclusion: 'Curated active and supplemental entries; deprecated styles are excluded.',
      transformations: 'Chinese names, summaries, preview recipes, family labels, and palette mappings were authored for Qiguang. Palette values are selected from Qiguang’s own palette catalog.',
    },
    entries: selected,
  };
}

const input = process.argv[2];
if (!input) throw new Error('Usage: node scripts/build-style-atlas.cjs /path/to/upstream/data/index.json');
const result = build(path.resolve(input));
const output = path.resolve(__dirname, '../data/style-atlas.json');
fs.writeFileSync(output, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
console.log(`Wrote ${result.entries.length} curated styles to ${output}`);
