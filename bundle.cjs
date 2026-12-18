// 可选：node bundle.cjs [目标 HTML]。只用 Node 标准库；静态站点本身无需构建。
const fs = require('node:fs');
const path = require('node:path');
const read = (name) => fs.readFileSync(path.join(__dirname, name), 'utf8');
const types = { '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const seen = new Map();
function inlineAsset(_, name) {
  if (!seen.has(name)) {
    const buf = fs.readFileSync(path.join(__dirname, 'assets', name));
    seen.set(name, 'url("data:' + types[path.extname(name)] + ';base64,' + buf.toString('base64') + '")');
  }
  return seen.get(name);
}
const credits = ['inter', 'newsreader', 'lucide'].map((x) => read('assets/' + x + '-LICENSE.txt')).join('\n');
const html = read('index.html')
  .replace(
    /<link rel="stylesheet" href="([^"]+)"\s*\/?>/g,
    (_, name) =>
      '<style>\n' + read(name).replace(/url\(\.\.\/assets\/([^)]+)\)/g, inlineAsset) + '\n</style>',
  )
  .replace(
    /<script src="([^"]+)"><\/script>/g,
    (_, name) => '<script>\n' + read(name).replace(/<\/script/gi, '<\\/script') + '\n</script>',
  )
  .replace('</head>', () => '<!--\n' + credits.replaceAll('-->', '-- >') + '\n-->\n</head>');
const target = process.argv[2] || path.join(__dirname, 'MSP-Prototype.html');
fs.writeFileSync(
  target,
  process.argv.includes('--design')
    ? html.replace('<html lang="en">', '<html lang="zh-CN" data-entry="design">')
    : html,
);
