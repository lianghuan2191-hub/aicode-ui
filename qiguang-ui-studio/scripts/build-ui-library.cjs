'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const sourceDir = path.join(root, 'data/ui-library-source');
const indexPath = path.join(sourceDir, 'index.json');
const fontsPath = path.join(sourceDir, 'fonts.json');
const outputDir = path.join(root, 'assets/ui-library');
const pageAssetDir = path.join(root, 'pages/assets/ui-library');

function writeJson(filePath, value) {
  fs.writeFileSync(filePath, `${JSON.stringify(value)}\n`);
}

function main() {
  const database = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  const fonts = JSON.parse(fs.readFileSync(fontsPath, 'utf8'));
  if (!database.domains || !database.stacks || !Array.isArray(database.reasoning)) {
    throw new Error('上游 UI/UX 数据结构不完整。');
  }
  fs.rmSync(outputDir, { recursive: true, force: true });
  fs.mkdirSync(outputDir, { recursive: true });

  const names = [];
  for (const [domain, entries] of Object.entries(database.domains)) {
    const name = `${domain}.json`;
    writeJson(path.join(outputDir, name), { domain, entries });
    names.push({ name, count: entries.length });
  }
  for (const [stack, entries] of Object.entries(database.stacks)) {
    const name = `stack-${stack}.json`;
    writeJson(path.join(outputDir, name), { stack, entries });
    names.push({ name, count: entries.length });
  }
  writeJson(path.join(outputDir, 'reasoning.json'), { entries: database.reasoning });
  names.push({ name: 'reasoning.json', count: database.reasoning.length });

  const fontEntries = Array.isArray(fonts.googleFonts) ? fonts.googleFonts : [];
  for (let offset = 0; offset < fontEntries.length; offset += 150) {
    const part = offset / 150 + 1;
    const name = `fonts-${String(part).padStart(3, '0')}.json`;
    const entries = fontEntries.slice(offset, offset + 150);
    writeJson(path.join(outputDir, name), { entries });
    names.push({ name, count: entries.length });
  }

  const manifest = {
    format: 'qiguang-ui-ux-workspace-library',
    formatVersion: 1,
    source: {
      gallery: 'https://chenyiming-aaa.github.io/dsh-ui-ux-pro-max/gallery/index.html',
      repository: 'https://github.com/ChenYiming-aaa/dsh-ui-ux-pro-max',
      sourceCommit: '6c417b8c84862404b1ded6c1e7b5f502b45ba73a',
      upstreamDataset: database.source,
      upstreamRef: database.upstreamRef,
      licenseFiles: ['LICENSE.dsh-ui-ux-pro-max', 'LICENSE.ui-ux-pro-max-skill'],
    },
    totals: database.counts,
    fontCount: fontEntries.length,
    shards: names,
  };
  writeJson(path.join(outputDir, 'manifest.json'), manifest);
  fs.copyFileSync(path.join(root, 'data/ui-library-skill.md'), path.join(outputDir, 'SKILL.md'));
  fs.copyFileSync(path.join(sourceDir, 'LICENSE.dsh-ui-ux-pro-max'), path.join(outputDir, 'LICENSE.dsh-ui-ux-pro-max'));
  fs.copyFileSync(path.join(sourceDir, 'LICENSE.ui-ux-pro-max-skill'), path.join(outputDir, 'LICENSE.ui-ux-pro-max-skill'));

  fs.rmSync(pageAssetDir, { recursive: true, force: true });
  fs.cpSync(outputDir, pageAssetDir, { recursive: true });
  const files = fs.readdirSync(outputDir).sort();
  const total = files.reduce((sum, file) => sum + fs.statSync(path.join(outputDir, file)).size, 0);
  console.log(`Built ${files.length} workspace UI/UX library files (${total} bytes).`);
}

try {
  main();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
