const fs = require('node:fs/promises');
const path = require('node:path');

const root = __dirname;
const files = [
  ['src/main.cjs', 'dist/main.cjs'],
  ['src/core.cjs', 'dist/core.cjs'],
  ['icons/qiguang-ui-256.png', 'dist/icons/qiguang-ui-256.png'],
  ['pages/catalog.html', 'dist/pages/catalog.html'],
  ['pages/assets/app.js', 'dist/pages/assets/app.js'],
  ['pages/assets/style.css', 'dist/pages/assets/style.css'],
  ['pages/assets/atlas.css', 'dist/pages/assets/atlas.css'],
];

(async () => {
  require('./scripts/build-ui-library.cjs');
  for (const [source, target] of files) {
    const destination = path.join(root, target);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.copyFile(path.join(root, source), destination);
  }
  await fs.cp(path.join(root, 'pages/assets/ui-library'), path.join(root, 'dist/pages/assets/ui-library'), { recursive: true, force: true });
  console.log(`Built ${files.length} AiCode plugin files and workspace UI/UX library assets.`);
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
