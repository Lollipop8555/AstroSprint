/* ==========================================================================
   统一同步版本号：
   - 读取 VERSION（或命令行参数）作为唯一版本来源
   - 更新 index.html 中所有静态资源的 ?v= 查询参数
   - 更新 sw.js 的 CACHE_NAME 与 CORE_ASSETS 中的 ?v= 查询参数
   用法：node scripts/sync-version.mjs [version]
   ========================================================================== */

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const versionArg = process.argv[2];
const version = (versionArg || readFileSync(join(root, 'VERSION'), 'utf8')).trim();

if (!/^[A-Za-z0-9._-]+$/.test(version)) {
  console.error('[sync-version] invalid version: ' + JSON.stringify(version));
  process.exit(1);
}

const indexAsset = 'index.html';
const swAsset = 'sw.js';
const indexFilePath = join(root, indexAsset);
const swFilePath = join(root, swAsset);

let indexHtml = readFileSync(indexFilePath, 'utf8');
let swJs = readFileSync(swFilePath, 'utf8');

let indexUpdated = 0;
indexHtml = indexHtml.replace(/([?&]v=)[A-Za-z0-9._-]+/g, function (match, prefix) {
  indexUpdated += 1;
  return prefix + version;
});

if (indexUpdated === 0) {
  console.error('[sync-version] no ?v= asset references found in index.html');
  process.exit(1);
}

const cacheNamePattern = /var CACHE_NAME = 'xingji-kuangbiao-v[^']+';/;
if (!cacheNamePattern.test(swJs)) {
  console.error('[sync-version] CACHE_NAME not found in sw.js');
  process.exit(1);
}
swJs = swJs.replace(cacheNamePattern, "var CACHE_NAME = 'xingji-kuangbiao-v" + version + "';");

let swUpdated = 0;
swJs = swJs.replace(/(\.\/[^'\n]*\?v=)[A-Za-z0-9._-]+/g, function (match, prefix) {
  swUpdated += 1;
  return prefix + version;
});

if (swUpdated === 0) {
  console.error('[sync-version] no ?v= entries found in sw.js CORE_ASSETS');
  process.exit(1);
}

writeFileSync(indexFilePath, indexHtml);
writeFileSync(swFilePath, swJs);

console.log(
  '[sync-version] version ' + version +
  ': index.html (' + indexUpdated + ' refs), sw.js (' + swUpdated + ' refs, CACHE_NAME xingji-kuangbiao-v' + version + ')'
);
