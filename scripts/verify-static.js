const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const results = [];

function check(rel, required = true) {
  const full = path.join(root, rel);
  const exists = fs.existsSync(full);
  const isFile = exists && fs.statSync(full).isFile();
  results.push({ file: rel, exists, isFile, required, ok: exists && isFile });
  return exists && isFile;
}

const appRoot = 'src/pwa';

// manifest validation
let manifestOk = false;
try {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, appRoot, 'manifest.webmanifest'), 'utf8'));
  manifestOk = !!manifest.name && !!manifest.start_url && Array.isArray(manifest.icons) && manifest.icons.length > 0;
  results.push({ file: `${appRoot}/manifest.webmanifest`, exists: true, isFile: true, required: true, ok: manifestOk, note: 'valid JSON + required fields' });
} catch (e) {
  results.push({ file: `${appRoot}/manifest.webmanifest`, exists: true, isFile: true, required: true, ok: false, note: e.message });
}

// sw.js precache files (resolve relative to src/)
const swJs = fs.readFileSync(path.join(root, appRoot, 'sw.js'), 'utf8');
const precacheMatch = swJs.match(/const PRECACHE = \[([\s\S]*?)\];/);
let precacheFiles = [];
if (precacheMatch) {
  precacheFiles = precacheMatch[1].match(/"[^"]+"/g).map(s => s.replace(/"/g, ''));
}
precacheFiles.forEach(f => {
  const rel = path.posix.normalize(path.posix.join(appRoot, f));
  const full = path.join(root, rel);
  if (fs.existsSync(full) && fs.statSync(full).isDirectory()) {
    results.push({ file: rel + '/', exists: true, isFile: false, required: true, ok: true, note: 'directory (precache root)' });
    return;
  }
  check(rel, true);
});

// app.html datasets (resolve relative to src/)
const appHtml = fs.readFileSync(path.join(root, appRoot, 'app.html'), 'utf8');
const datasetMatches = appHtml.match(/"(?:\.\.\/)?data\/[^"]+"/g) || [];
const datasets = [...new Set(datasetMatches.map(s => s.replace(/"/g, '')))];
datasets.forEach(f => {
  const rel = path.posix.normalize(path.posix.join(appRoot, f));
  check(rel, true);
});

// Check demo (旧 udc2026/index.html) embedded spots count
const demoHtml = fs.readFileSync(path.join(root, appRoot, 'demo.html'), 'utf8');
const spotCount = (demoHtml.match(/id:\s*"/g) || []).length;
results.push({ file: `${appRoot}/demo.html spots`, exists: true, isFile: true, required: true, ok: spotCount === 3, note: `embedded spots: ${spotCount}` });

// Check DATASETS keys include wakayama-max
const hasMax = appHtml.includes('"wakayama-max"');
results.push({ file: `${appRoot}/app.html wakayama-max alias`, exists: true, isFile: true, required: true, ok: hasMax, note: 'wakayama-max alias present' });

// pinpoint.html: page exists + dataset file referenced
const pinpointPath = path.join(root, appRoot, 'pinpoint.html');
const pinpointJsPath = path.join(root, appRoot, 'js/pinpoint.js');
results.push({ file: `${appRoot}/pinpoint.html`, exists: fs.existsSync(pinpointPath), isFile: true, required: true, ok: fs.existsSync(pinpointPath), note: 'pinpoint page' });
results.push({ file: `${appRoot}/js/pinpoint.js`, exists: fs.existsSync(pinpointJsPath), isFile: true, required: true, ok: fs.existsSync(pinpointJsPath), note: 'pinpoint logic module' });
if (fs.existsSync(pinpointJsPath)) {
  const pinpointJs = fs.readFileSync(pinpointJsPath, 'utf8');
  const pinpointDs = pinpointJs.match(/"\.\.\/data\/[^"]+"/g) || [];
  [...new Set(pinpointDs.map(s => s.replace(/"/g, '')))].forEach(f => {
    const rel = path.posix.normalize(path.posix.join(appRoot, f));
    check(rel, true);
  });
  results.push({ file: `${appRoot}/js/pinpoint.js SPOTS_PATH`, exists: true, isFile: true, required: true, ok: pinpointJs.includes('pinpoint-bon-odori.geojson'), note: 'pinpoint dataset ref' });
}

// Output summary
const okCount = results.filter(r => r.ok).length;
const total = results.length;
console.log(`Verification: ${okCount}/${total} passed`);
results.filter(r => !r.ok).forEach(r => console.log('FAIL:', r.file, r.note || ''));

// Write log
const log = `# 静的検証ログ（2026-12-23）

## 対象コミット
- main: ${fs.readFileSync(path.join(root, '.git/refs/heads/main'), 'utf8').trim().slice(0, 7)}

## 検証方法
Node.jsでファイル存在・JSON構文・必要フィールド・コード内参照整合性をチェック。

## 結果概要
- **PASS: ${okCount}/${total}**
${results.filter(r => !r.ok).length > 0 ? '- FAIL項目を下記に記載' : '- 全項目PASS'}

## 詳細
| 項目 | 結果 | 備考 |
|---|---|---|
${results.map(r => `| ${r.file} | ${r.ok ? 'PASS' : 'FAIL'} | ${r.note || ''} |`).join('\n')}

## 判定
${okCount === total ? '提出前の静的整合性は確保されている。' : 'FAIL項目は手動で確認が必要。'}
`;

fs.writeFileSync(path.join(root, 'docs/06-ops/verification-log-20261223.md'), log);
console.log('Log written to docs/06-ops/verification-log-20261223.md');
