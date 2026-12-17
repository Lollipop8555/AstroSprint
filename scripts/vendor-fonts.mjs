/* ==========================================================================
   构建期字体本地化：
   - 从部署目录的 index.html 中读取 Google Fonts 样式表地址
   - 下载 CSS 与全部 woff2 字体文件到 <target>/assets/fonts/
   - 改写 CSS 内的字体地址为同源相对路径，移除 index.html 的 Google 外链
   - 将该 CSS 与小体积拉丁字体注入 sw.js CORE_ASSETS 预缓存；
     体积较大的中文子集字体文件同样部署在同源目录，由 Service Worker
     的 fetch 处理器在首次使用时运行时缓存，离线后仍可用
   用法：node scripts/vendor-fonts.mjs [targetDir]   （默认 _site）
   ========================================================================== */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const targetDir = resolve(root, process.argv[2] || '_site');
const indexFilePath = join(targetDir, 'index.html');
const swFilePath = join(targetDir, 'sw.js');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

let html = readFileSync(indexFilePath, 'utf8');
const fontLinkMatch = html.match(/https:\/\/fonts\.googleapis\.com\/css2\?[^"']+/);
if (!fontLinkMatch) {
  console.log('[vendor-fonts] no Google Fonts reference in ' + indexFilePath + ', skipping');
  process.exit(0);
}

const fontsCssUrl = fontLinkMatch[0].replace(/&amp;/g, '&');

const versionMatch = html.match(/[?&]v=([A-Za-z0-9._-]+)/);
if (!versionMatch) {
  console.error('[vendor-fonts] could not determine asset version from index.html');
  process.exit(1);
}
const version = versionMatch[1];

async function fetchBuffer(url, label) {
  const response = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!response.ok) {
    throw new Error(label + ' failed: HTTP ' + response.status + ' ' + url);
  }
  return Buffer.from(await response.arrayBuffer());
}

async function run() {
  console.log('[vendor-fonts] fetching stylesheet from Google Fonts');
  const cssText = (await fetchBuffer(fontsCssUrl, 'fonts css')).toString('utf8');

  const fontUrls = Array.from(
    new Set((cssText.match(/https:\/\/fonts\.gstatic\.com\/[^)'"\s]+/g) || []))
  ).sort();

  if (fontUrls.length === 0) {
    throw new Error('no gstatic font files referenced in CSS');
  }

  const fontsDir = join(targetDir, 'assets', 'fonts');
  mkdirSync(fontsDir, { recursive: true });

  const urlToFile = new Map();
  const usedNames = new Set();
  fontUrls.forEach(function (url, index) {
    const clean = url.split('?')[0].split('#')[0];
    let base = clean.substring(clean.lastIndexOf('/') + 1);
    if (!/^[A-Za-z0-9._-]+$/.test(base)) base = 'font-' + index + '.woff2';
    if (usedNames.has(base)) base = index + '-' + base;
    usedNames.add(base);
    urlToFile.set(url, base);
  });

  const entries = Array.from(urlToFile.entries());
  let bytesTotal = 0;
  const concurrency = 8;
  let cursor = 0;
  const workers = [];
  for (let w = 0; w < concurrency; w++) {
    workers.push((async function () {
      while (cursor < entries.length) {
        const current = entries[cursor++];
        const url = current[0];
        const fileName = current[1];
        const buffer = await fetchBuffer(url, 'font ' + fileName);
        bytesTotal += buffer.length;
        writeFileSync(join(fontsDir, fileName), buffer);
      }
    })());
  }
  await Promise.all(workers);

  let fontsCss = cssText;
  for (const [url, fileName] of urlToFile.entries()) {
    fontsCss = fontsCss.split(url).join('./' + fileName);
  }
  if (/https?:\/\/fonts\.gstatic\.com/.test(fontsCss)) {
    throw new Error('some remote font URLs were not rewritten');
  }
  writeFileSync(join(fontsDir, 'fonts.css'), fontsCss);

  const localLink = '  <link rel="stylesheet" href="assets/fonts/fonts.css?v=' + version + '">';
  const hadTrailingNewline = html.endsWith('\n');
  const lines = html.split('\n');
  const output = [];
  let replaced = false;
  for (const line of lines) {
    if (/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(line)) {
      if (/rel="stylesheet"/.test(line) && /media="print"/.test(line)) {
        output.push(localLink);
        replaced = true;
        continue;
      }
      if (/rel="preconnect"/.test(line) || /fonts\.googleapis\.com/.test(line) || /fonts\.gstatic\.com/.test(line)) {
        continue;
      }
    }
    output.push(line);
  }
  if (!replaced) {
    throw new Error('could not locate the Google Fonts stylesheet link in index.html');
  }
  html = output.join('\n');
  if (hadTrailingNewline && !html.endsWith('\n')) html += '\n';
  if (/https?:\/\/fonts\.(googleapis|gstatic)\.com/.test(html)) {
    throw new Error('Google Fonts links still remain in index.html after rewrite');
  }
  writeFileSync(indexFilePath, html);

  // 将字体样式表与小体积拉丁字体加入预缓存；中文子集文件留在同源目录按需运行时缓存
  const swJs = readFileSync(swFilePath, 'utf8');
  const corePattern = /(var CORE_ASSETS = \[\n)([\s\S]*?)(\n\];)/;
  const coreMatch = swJs.match(corePattern);
  if (!coreMatch) {
    throw new Error('CORE_ASSETS block not found in ' + swFilePath);
  }
  const existing = coreMatch[2]
    .split('\n')
    .map(function (line) { return line.trim(); })
    .filter(Boolean)
    .filter(function (line) { return line.indexOf('./assets/fonts/') === -1; })
    .map(function (line) { return line.replace(/,$/, ''); });

  const fontMeta = Array.from(urlToFile.entries()).map(function (entry) {
    return {
      url: entry[0],
      name: entry[1],
      isCjk: /\/s\/notosanssc\//i.test(entry[0]) || /notosanssc/i.test(entry[0])
    };
  });

  const precacheFonts = fontMeta
    .filter(function (font) { return !font.isCjk; })
    .map(function (font) { return font.name; })
    .sort();

  const newEntries = existing
    .concat(["'./assets/fonts/fonts.css?v=" + version + "'"])
    .concat(precacheFonts.map(function (name) { return "'./assets/fonts/" + name + "'"; }));

  const newCoreBlock = coreMatch[1] +
    newEntries.map(function (entry) { return '  ' + entry; }).join(',\n') +
    coreMatch[3];
  const newSwJs = swJs.replace(corePattern, newCoreBlock);
  writeFileSync(swFilePath, newSwJs);

  console.log(
    '[vendor-fonts] vendored ' + urlToFile.size + ' font files (' +
    (bytesTotal / 1024).toFixed(1) + ' KB); precached ' + precacheFonts.length +
    ' latin fonts + fonts.css, ' + (fontMeta.length - precacheFonts.length) +
    ' CJK slice files served same-origin and cached at runtime'
  );
}

run().catch(function (err) {
  console.error('[vendor-fonts] ' + (err && err.message ? err.message : err));
  process.exit(1);
});
