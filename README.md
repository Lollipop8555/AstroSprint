# 星际狂飙

星际狂飙（Star Rush）是一个基于 Three.js 的 3D 星际跑酷游戏，在浏览器中直接运行。飞船沿程序生成的航线自动前进，玩家在 3×3 航道里切换位置、收集星能和道具，并用舰炮清理挡路的陨石。

项目使用原生 HTML、CSS、JavaScript，没有运行时构建步骤；支持桌面键鼠、移动端触屏、中英双语和 PWA 离线启动。

## 玩法

- 飞船沿弯曲线路自动前进，航道横截面为 3×3。
- 障碍包括可击碎的岩石、冰晶，以及无法击碎的等离子流。
- 舰炮自动锁定当前航道上的可击碎目标，命中后在小范围内造成爆破。
- 星能用于计分和连击；道具包括护盾、磁铁和超频。
- 航线由环行星系、碎星带、双星引力廊、耀斑之海四类星区组成。
- 航道会周期性出现岔路：3×3 航道先并轨收束为 2×3，再分成左右两条支路；选定方向后穿过圆环，回到九航道中央。
- 未处于护盾或超频状态时，撞击障碍会结束本局。结算页显示得分、里程、沿途星区和航线缩略图，可分享或下载路线图。
- 最高分和最远距离保存在浏览器本地。

## 操作

桌面端：

- `WASD` 或方向键：左右换道、上下换层
- `J` / `Z` 或鼠标左键：开火，可按住连射
- `Space`：开始、暂停、继续，结算页重开
- `Enter`：在主菜单或结算页开始
- `Esc` / `P`：暂停或继续；结算页返回主菜单
- `M`：静音

移动端：

- 四向滑动或左下角十字键：切换航道
- 右下角开火键：开火，可按住连射
- 首页「隐藏十字键」开关：改为纯手势操作，开火键自动居中

## 本地运行

游戏本身是静态页面，用任意静态 HTTP 服务打开即可：

```bash
python3 -m http.server 8000
```

然后访问 `http://localhost:8000/`。直接打开 `index.html` 也能运行，但 Service Worker 和离线功能只在 HTTP/HTTPS 下生效。

## 项目结构

- `index.html`：页面结构、HUD、内联 SVG 图标
- `css/style.css`：界面样式、屏幕适配和移动端控制布局
- `js/patterns.js`：航线曲线、星区主题、障碍、道具和岔路生成
- `js/game.js`：场景渲染、输入、碰撞、计分、结算和 PWA 更新提示
- `js/audio.js`：基于 Web Audio 的音效与背景音乐合成
- `sw.js`：Service Worker，负责离线缓存和版本切换
- `manifest.webmanifest`：PWA 清单
- `scripts/sync-version.mjs`：将 `VERSION` 同步到静态资源查询参数和缓存名
- `scripts/vendor-fonts.mjs`：部署时将 Google Fonts 下载到站点本地
- `assets/`：PWA 图标与 favicon
- `vendor/`：Three.js

## 部署

仓库通过 GitHub Actions 发布到 GitHub Pages，工作流位于 `.github/workflows/deploy-pages.yml`。推送到 `main` 或 `master` 后，工作流会：

1. 用提交哈希写入资源版本号；
2. 将静态文件复制到 `_site`；
3. 下载并本地化 Google Fonts；
4. 上传并部署到 GitHub Pages。

仓库的 Pages 设置需要将来源设为 **GitHub Actions**。部署阶段需要访问 Google Fonts；离线运行时使用站点内的字体缓存。

版本同步和字体本地化脚本需要 Node.js 18 及以上。本地修改版本号可以执行：

```bash
node scripts/sync-version.mjs 60
```

## 许可证

GPL-3.0，完整文本见 `LICENSE`。Three.js、Lucide 图标和字体遵循各自的开源许可。
