/* ==========================================================================
   星际狂飙 · 星域航行

   星区地图沿一条连续的三维航线流式展开：
     - 每个星区对应一个完整星系主题（环行星系 / 碎星带 / 双星 / 日冕）
     - 星体、星环、小行星带、日冕与障碍共享同一套航线坐标
     - 玩家在航道截面内自由控制横向与垂直位置
   ========================================================================== */

(function () {
  'use strict';

  var THREE = window.THREE;
  var AudioNS = window.AstroAudio;
  var Patterns = window.AstroPatterns;
  var dom = {};
  var LANG_STORE = 'xingji-kuangbiao-lang-v1';
  var currentLang = 'zh';
  var HAZARD_SPIKE_UP = new THREE.Vector3(0, 1, 0);
  var HAZARD_SPIKE_DIRS = [
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(0.62, 0.62, 0.48).normalize(),
    new THREE.Vector3(-0.62, -0.62, 0.48).normalize()
  ];
  var HIDDEN_MATRIX = new THREE.Matrix4().makeScale(0, 0, 0);

  var I18N = {
    zh: {
      'meta.title': '星际狂飙',
      'meta.description': '星际狂飙：一款可在浏览器直接运行的低模 3D 星际航行游戏。沿蜿蜒星路穿越完整星系，切开行星环、穿行碎星带、掠过双星与日冕。',
      'title.line1': '星际',
      'title.line2': '狂飙',
      'title.full': '星际狂飙',
      'stage.canvasAria': '星际狂飙三维游戏场景：星系航线与飞船',
      'start.eyebrow': '深空领航员',
      'start.map': '星图 07',
      'start.subtitleStrong': '星际狂飙',
      'start.subtitle': '驾驶星舰沿蜿蜒星路穿越一座座完整星系：切入行星环、穿行碎星带、掠过双星与日冕。',
      'start.start': '启动跃迁',
      'start.pressSpace': '按',
      'start.launch': '启航',
      'start.tapLaunch': '点击启航',
      'start.statsAria': '历史战绩',
      'start.best': '最高纪录',
      'start.farthest': '最远航程',
      'start.endless': '无限星图',
      'start.endlessSub': '蜿蜒星系航道 · 越飞越快',
      'start.metaMap': '星图 07',
      'start.metaReady': '跃迁航线就绪',
      'controls.title': '操作说明',
      'controls.keyboard': '键盘',
      'controls.touch': '触屏',
      'controls.lateral': '横向航行',
      'controls.vertical': '升降航向',
      'controls.fire': '舰炮开火',
      'controls.pause': '暂停 / 继续',
      'controls.touchStick': '左下摇杆',
      'controls.touchSteer': '控制航向',
      'controls.touchButton': '右下按钮',
      'controls.touchFire': '舰炮开火',
      'controls.noteMouseFire': '鼠标左键 开火',
      'controls.noteMute': '静音',
      'controls.notePause': '暂停 / 继续',
      'controls.joystickAria': '航行摇杆',
      'hud.aria': '游戏状态',
      'hud.score': '得分 / SCORE',
      'hud.best': '最高纪录',
      'hud.sector': '当前星区',
      'hud.sectorIdle': '星际航道',
      'hud.flightData': '飞行数据',
      'hud.energy': '星能',
      'hud.distance': '距离',
      'hud.speed': '速度',
      'hud.multiplier': '倍率',
      'hud.pause': '暂停游戏',
      'hud.pauseTitle': '暂停 (Space)',
      'mute.ariaMuted': '开启音效',
      'mute.ariaUnmuted': '静音',
      'mute.titleMuted': '开启音效 (M)',
      'mute.titleUnmuted': '静音 (M)',
      'mute.labelMuted': '音效关闭',
      'mute.labelUnmuted': '音效开启',
      'lang.switchAria': '切换语言',
      'powerups.aria': '生效中的道具',
      'power.shield.name': '护盾',
      'power.magnet.name': '磁力场',
      'power.boost.name': '超频 x2',
      'power.shield.title': '护盾上线',
      'power.shield.sub': '免疫并击碎星体碎块 · {seconds} 秒',
      'power.magnet.title': '磁力场展开',
      'power.magnet.sub': '前方奖励重排为航迹队列 · {seconds} 秒',
      'power.boost.title': '超频跃迁',
      'power.boost.sub': '航速飙升 · 得分翻倍 · 无敌',
      'hint.lateral': '横向航行',
      'hint.vertical': '升降航向',
      'hint.fire': '舰炮',
      'hint.pause': '暂停',
      'hint.touchMove': '左下摇杆控制航向',
      'hint.touchFire': '右下按钮舰炮开火',
      'fire.aria': '舰炮开火',
      'fire.title': '沿当前航向开火（J / Z / 鼠标左键）',
      'fire.label': '开火',
      'pause.closeAria': '继续游戏',
      'pause.closeTitle': '继续 (Esc)',
      'pause.tag': '任务暂停',
      'pause.title': '引擎待机',
      'pause.subtitle': '任务已暂停，星图航线已锁定。',
      'pause.score': '当前得分',
      'pause.distance': '已飞行',
      'pause.energy': '星能',
      'pause.resume': '继续航行',
      'pause.pressSpace': '按',
      'pause.continue': '继续',
      'pause.backToRoute': '回到星路',
      'pause.restart': '重新开始',
      'pause.home': '返回主界面',
      'over.tag': '信号中断',
      'over.title': '飞船失联',
      'over.subtitle': '星尘不会为谁停留，校准航线再启航。',
      'over.record': '新纪录 · NEW RECORD',
      'over.finalScore': '最终得分',
      'over.distance': '飞行距离',
      'over.energy': '收集星能',
      'over.speed': '最高速度',
      'over.sector': '抵达星区',
      'over.best': '历史最佳',
      'over.retry': '再次启航',
      'over.pressSpace': '按',
      'over.restart': '一键重开',
      'over.tapRetry': '一键重开',
      'over.home': '返回主界面',
      'over.routeMap': '航行轨迹',
      'over.routeMapTitle': '星际路线图',
      'over.share': '分享路线',
      'over.routeAria': '航行轨迹图：沿途星球与航线',
      'over.routeLegend': '实际航迹',
      'over.routePlanets': '沿途星体',
      'over.routeSummary': '{distance}m · {score} 分 · {sectors} 个星区',
      'over.routeSummaryOne': '{distance}m · {score} 分 · 1 个星区',
      'over.branchLeft': '左航道',
      'over.branchRight': '右航道',
      'fork.left': '左航道',
      'fork.right': '右航道',
      'fork.leftShort': '左航道',
      'fork.rightShort': '右航道',
      'share.title': '星际狂飙 · 航行轨迹',
      'share.text': '我在《星际狂飙》飞了 {distance}m，拿下 {score} 分，穿越 {sectors} 个星区：{route}',
      'share.textOne': '我在《星际狂飙》飞了 {distance}m，拿下 {score} 分，穿越 1 个星区：{route}',
      'share.savedTitle': '路线图已生成',
      'share.savedSub': '图片已保存，分享文案已复制',
      'share.failedTitle': '分享未完成',
      'share.failedSub': '请重试或检查浏览器分享权限',
      'map.start': '起点',
      'map.finish': '终点',
      'map.distance': '里程',
      'map.score': '积分',
      'map.sectors': '星区',
      'map.route': '航迹',
      'loader.loading': '正在绘制星图航线…',
      'fatal.missingLibs': '3D 引擎加载失败。请检查网络连接后刷新页面，或确认 vendor/three.min.js 存在。',
      'fatal.initPrefix': '无法启动 3D 引擎：',
      'fatal.unknown': '未知错误',
      'fatal.webgl': '。请确认浏览器支持 WebGL。',
      'toast.tierTitle': '航速层级 · LV.',
      'toast.tierSub': '星域航速与航道曲率同步提升',
      'toast.boostEndTitle': '超频结束',
      'toast.boostEndSub': '速度恢复 · 继续穿行星系',
      'toast.plasmaImmune': '等离子流 · 无法击穿',
      'toast.iceShatter': '冰晶击碎 +',
      'toast.rockClear': '星带碎石清除 +'
    },
    en: {
      'meta.title': 'Star Rush',
      'meta.description': 'Star Rush: a low-poly 3D space navigation game that runs in your browser. Follow a winding star route through complete star systems, threading planetary rings, asteroid belts, binary stars and solar coronas.',
      'title.line1': 'STAR',
      'title.line2': 'RUSH',
      'title.full': 'STAR RUSH',
      'stage.canvasAria': 'Star Rush 3D scene: galaxy route and starship',
      'start.eyebrow': 'DEEP SPACE NAVIGATOR',
      'start.map': 'STAR MAP 07',
      'start.subtitleStrong': 'STAR RUSH',
      'start.subtitle': 'Pilot your ship along a winding star route through complete star systems: thread planetary rings, cross asteroid belts, and skim binary stars and solar coronas.',
      'start.start': 'Launch Warp',
      'start.pressSpace': 'Press',
      'start.launch': 'to launch',
      'start.tapLaunch': 'Tap to launch',
      'start.statsAria': 'Records',
      'start.best': 'Best Score',
      'start.farthest': 'Farthest Run',
      'start.endless': 'Endless Map',
      'start.endlessSub': 'Winding lanes · faster and farther',
      'start.metaMap': 'STAR MAP 07',
      'start.metaReady': 'WARP ROUTE READY',
      'controls.title': 'Controls',
      'controls.keyboard': 'Keyboard',
      'controls.touch': 'Touch',
      'controls.lateral': 'Lateral flight',
      'controls.vertical': 'Vertical flight',
      'controls.fire': 'Fire cannons',
      'controls.pause': 'Pause / Resume',
      'controls.touchStick': 'Left stick',
      'controls.touchSteer': 'Steer',
      'controls.touchButton': 'Right button',
      'controls.touchFire': 'Fire',
      'controls.noteMouseFire': 'Left click to fire',
      'controls.noteMute': 'Mute',
      'controls.notePause': 'Pause / Resume',
      'controls.joystickAria': 'Flight joystick',
      'hud.aria': 'Game status',
      'hud.score': 'SCORE',
      'hud.best': 'BEST',
      'hud.sector': 'SECTOR',
      'hud.sectorIdle': 'Star Route',
      'hud.flightData': 'Flight data',
      'hud.energy': 'Energy',
      'hud.distance': 'Distance',
      'hud.speed': 'Speed',
      'hud.multiplier': 'Multiplier',
      'hud.pause': 'Pause game',
      'hud.pauseTitle': 'Pause (Space)',
      'mute.ariaMuted': 'Unmute',
      'mute.ariaUnmuted': 'Mute',
      'mute.titleMuted': 'Unmute (M)',
      'mute.titleUnmuted': 'Mute (M)',
      'mute.labelMuted': 'Sound Off',
      'mute.labelUnmuted': 'Sound On',
      'lang.switchAria': 'Switch language',
      'powerups.aria': 'Active power-ups',
      'power.shield.name': 'Shield',
      'power.magnet.name': 'Magnet',
      'power.boost.name': 'Overdrive x2',
      'power.shield.title': 'Shield Online',
      'power.shield.sub': 'Immune and shatter debris · {seconds}s',
      'power.magnet.title': 'Magnet Field',
      'power.magnet.sub': 'Upcoming rewards align to your flight path · {seconds}s',
      'power.boost.title': 'Overdrive Warp',
      'power.boost.sub': 'Speed surge · Double score · Invincible',
      'hint.lateral': 'Lateral',
      'hint.vertical': 'Vertical',
      'hint.fire': 'Cannons',
      'hint.pause': 'Pause',
      'hint.touchMove': 'Left stick to steer',
      'hint.touchFire': 'Right button to fire',
      'fire.aria': 'Fire cannons',
      'fire.title': 'Fire along heading (J / Z / Left click)',
      'fire.label': 'FIRE',
      'pause.closeAria': 'Resume game',
      'pause.closeTitle': 'Resume (Esc)',
      'pause.tag': 'PAUSED',
      'pause.title': 'Engine Standby',
      'pause.subtitle': 'Mission paused. The star route is locked.',
      'pause.score': 'Score',
      'pause.distance': 'Distance',
      'pause.energy': 'Energy',
      'pause.resume': 'Resume Flight',
      'pause.pressSpace': 'Press',
      'pause.continue': 'to resume',
      'pause.backToRoute': 'Back to route',
      'pause.restart': 'Restart',
      'pause.home': 'Main Menu',
      'over.tag': 'SIGNAL LOST',
      'over.title': 'Ship Lost',
      'over.subtitle': 'Star dust waits for no one. Recalibrate and launch again.',
      'over.record': 'NEW RECORD',
      'over.finalScore': 'Final Score',
      'over.distance': 'Distance',
      'over.energy': 'Energy Collected',
      'over.speed': 'Top Speed',
      'over.sector': 'Sector Reached',
      'over.best': 'All-Time Best',
      'over.retry': 'Launch Again',
      'over.pressSpace': 'Press',
      'over.restart': 'to retry',
      'over.tapRetry': 'Tap to retry',
      'over.home': 'Main Menu',
      'over.routeMap': 'FLIGHT TRAIL',
      'over.routeMapTitle': 'Star Route Map',
      'over.share': 'Share Route',
      'over.routeAria': 'Flight route map with visited planets and trail',
      'over.routeLegend': 'Flight trail',
      'over.routePlanets': 'Visited bodies',
      'over.routeSummary': '{distance}m · {score} pts · {sectors} sectors',
      'over.routeSummaryOne': '{distance}m · {score} pts · 1 sector',
      'over.branchLeft': 'Left lane',
      'over.branchRight': 'Right lane',
      'fork.left': 'Left Lane',
      'fork.right': 'Right Lane',
      'fork.leftShort': 'Left',
      'fork.rightShort': 'Right',
      'share.title': 'Star Rush · Flight Route',
      'share.text': 'I flew {distance}m in Star Rush, scored {score} pts, and crossed {sectors} sectors: {route}',
      'share.textOne': 'I flew {distance}m in Star Rush, scored {score} pts, and crossed 1 sector: {route}',
      'share.savedTitle': 'Route map saved',
      'share.savedSub': 'Image downloaded and caption copied',
      'share.failedTitle': 'Share failed',
      'share.failedSub': 'Please retry or check browser share permissions',
      'map.start': 'START',
      'map.finish': 'FINISH',
      'map.distance': 'DISTANCE',
      'map.score': 'SCORE',
      'map.sectors': 'SECTORS',
      'map.route': 'ROUTE',
      'loader.loading': 'Charting the star route…',
      'fatal.missingLibs': 'Failed to load the 3D engine. Please refresh the page or check that vendor/three.min.js exists.',
      'fatal.initPrefix': 'Failed to start the 3D engine: ',
      'fatal.unknown': 'Unknown error',
      'fatal.webgl': '. Please make sure WebGL is supported.',
      'toast.tierTitle': 'Speed Tier · LV.',
      'toast.tierSub': 'Speed and route curvature increased',
      'toast.boostEndTitle': 'Overdrive Ended',
      'toast.boostEndSub': 'Speed restored · Keep crossing systems',
      'toast.plasmaImmune': 'Plasma · Indestructible',
      'toast.iceShatter': 'Ice Shattered +',
      'toast.rockClear': 'Rock Cleared +'
    }
  };

  function t(key, vars) {
    var table = I18N[currentLang] || I18N.zh;
    var value = table[key];
    if (value === undefined) value = I18N.zh[key];
    if (value === undefined) return key;
    if (vars) {
      for (var name in vars) {
        if (Object.prototype.hasOwnProperty.call(vars, name)) {
          value = value.replace('{' + name + '}', String(vars[name]));
        }
      }
    }
    return value;
  }

  function detectLanguage() {
    try {
      var saved = window.localStorage.getItem(LANG_STORE);
      if (saved === 'zh' || saved === 'en') return saved;
    } catch (err) {
      /* 无法读取本地存储时继续使用设备语言 */
    }

    var candidates = [];
    if (navigator.languages && navigator.languages.length) candidates = navigator.languages;
    else if (navigator.language) candidates = [navigator.language];

    for (var i = 0; i < candidates.length; i++) {
      var value = String(candidates[i]).toLowerCase();
      if (value.indexOf('zh') === 0) return 'zh';
      if (value.indexOf('en') === 0) return 'en';
    }
    return 'en';
  }

  function applyLanguage(lang, staticOnly) {
    currentLang = lang === 'en' ? 'en' : 'zh';
    document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : 'en';
    document.title = t('meta.title');

    var description = document.querySelector('meta[name="description"]');
    if (description) description.setAttribute('content', t('meta.description'));

    var i18nNodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < i18nNodes.length; i++) {
      i18nNodes[i].textContent = t(i18nNodes[i].getAttribute('data-i18n'));
    }

    var ariaNodes = document.querySelectorAll('[data-i18n-aria]');
    for (var a = 0; a < ariaNodes.length; a++) {
      ariaNodes[a].setAttribute('aria-label', t(ariaNodes[a].getAttribute('data-i18n-aria')));
    }

    var titleNodes = document.querySelectorAll('[data-i18n-title]');
    for (var b = 0; b < titleNodes.length; b++) {
      titleNodes[b].setAttribute('title', t(titleNodes[b].getAttribute('data-i18n-title')));
    }

    var gameTitle = byId('gameTitle');
    if (gameTitle) gameTitle.setAttribute('aria-label', t('title.full'));

    var langLabel = currentLang === 'zh' ? 'EN' : '中';
    if (dom.menuLangLabel) dom.menuLangLabel.textContent = langLabel;
    if (dom.hudLangLabel) dom.hudLangLabel.textContent = langLabel;
    if (dom.sectorName && !run) dom.sectorName.textContent = t('hud.sectorIdle');

    if (staticOnly) return;

    updateMuteUi();
    if (run) {
      if (world.pendingFork) refreshForkLabels(world.pendingFork);
      if (run.sectorThemeKey) {
        run.sectorThemeName = themeNameByKey(run.sectorThemeKey);
        if (dom.sectorName) dom.sectorName.title = run.sectorThemeName;
      }
      hudCache = {};
      updateHud(true);
      updatePowerupHud(true);
      if (mode === 'over' && dom.routeMapCanvas) {
        if (dom.routeSummaryText && run.sectorHistory) {
          var summaryKey = run.sectorHistory.length === 1 ? 'over.routeSummaryOne' : 'over.routeSummary';
          dom.routeSummaryText.textContent = t(summaryKey, {
            distance: formatInt(Math.floor(run.distance)),
            score: formatInt(Math.floor(run.score)),
            sectors: run.sectorHistory.length
          });
        }
        renderRouteMap();
      }
    } else if (dom.sectorName) {
      dom.sectorName.textContent = t('hud.sectorIdle');
    }
    if (dom.toastLayer) dom.toastLayer.textContent = '';
  }

  function setLanguage(lang) {
    currentLang = lang === 'en' ? 'en' : 'zh';
    try {
      window.localStorage.setItem(LANG_STORE, currentLang);
    } catch (err) {
      /* 存储不可用时仅切换当前会话语言 */
    }
    applyLanguage(currentLang, false);
    if (sound) sound.uiClick();
  }

  /* ------------------------------------------------------------------------
     DOM 缓存与启动错误处理
     ------------------------------------------------------------------------ */

  function byId(id) {
    return document.getElementById(id);
  }

  function cacheDom() {
    dom.canvas = byId('gameCanvas');
    dom.loader = byId('loader');
    dom.loaderText = byId('loaderText');
    dom.hud = byId('hud');
    dom.scoreValue = byId('scoreValue');
    dom.tierHud = byId('tierHud');
    dom.hudBest = byId('hudBest');
    dom.gemValue = byId('gemValue');
    dom.distanceValue = byId('distanceValue');
    dom.speedValue = byId('speedValue');
    dom.multValue = byId('multValue');
    dom.sectorName = byId('sectorName');
    dom.hudMuteBtn = byId('hudMuteBtn');
    dom.pauseBtn = byId('pauseBtn');
    dom.statSpeed = document.querySelector('.hud-stat--speed');
    dom.statMult = document.querySelector('.hud-stat--mult');
    dom.powerups = byId('powerups');
    dom.toastLayer = byId('toastLayer');
    dom.touchHint = byId('touchHint');
    dom.joystick = byId('joystick');
    dom.joystickKnob = byId('joystickKnob');
    dom.fireBtn = byId('fireBtn');
    dom.floatLayer = byId('floatLayer');
    dom.forkLayer = byId('forkLayer');
    dom.forkLeft = byId('forkChoiceLeft');
    dom.forkRight = byId('forkChoiceRight');
    dom.forkLeftName = byId('forkLeftName');
    dom.forkLeftTheme = byId('forkLeftTheme');
    dom.forkRightName = byId('forkRightName');
    dom.forkRightTheme = byId('forkRightTheme');
    dom.startScreen = byId('startScreen');
    dom.startBtn = byId('startBtn');
    dom.controlPanel = byId('controlPanel');
    dom.controlToggle = byId('controlToggle');
    dom.menuMuteBtn = byId('menuMuteBtn');
    dom.menuMuteLabel = byId('menuMuteLabel');
    dom.menuLangBtn = byId('menuLangBtn');
    dom.menuLangLabel = byId('menuLangLabel');
    dom.menuBest = byId('menuBest');
    dom.menuBestDistance = byId('menuBestDistance');
    dom.hudLangBtn = byId('hudLangBtn');
    dom.hudLangLabel = byId('hudLangLabel');
    dom.pauseModal = byId('pauseModal');
    dom.pauseCloseBtn = byId('pauseCloseBtn');
    dom.pauseScore = byId('pauseScore');
    dom.pauseDistance = byId('pauseDistance');
    dom.pauseGems = byId('pauseGems');
    dom.resumeBtn = byId('resumeBtn');
    dom.pauseRestartBtn = byId('pauseRestartBtn');
    dom.pauseHomeBtn = byId('pauseHomeBtn');
    dom.overModal = byId('overModal');
    dom.overScore = byId('overScore');
    dom.overDistance = byId('overDistance');
    dom.overGems = byId('overGems');
    dom.overSpeed = byId('overSpeed');
    dom.overTier = byId('overTier');
    dom.overBest = byId('overBest');
    dom.recordBadge = byId('recordBadge');
    dom.routeMapCanvas = byId('routeMapCanvas');
    dom.routeSummaryText = byId('routeSummaryText');
    dom.shareRouteBtn = byId('shareRouteBtn');
    dom.retryBtn = byId('retryBtn');
    dom.overHomeBtn = byId('overHomeBtn');
    dom.warpFx = byId('warpFx');
    dom.hitFx = byId('hitFx');
  }

  function showFatal(message) {
    if (!dom.loader) cacheDom();
    if (!dom.loader) return;
    document.body.dataset.mode = 'loading';
    if (dom.loaderText) dom.loaderText.textContent = message;
    dom.loader.classList.add('is-error');
    dom.loader.classList.remove('is-done');
  }

  if (!THREE || !AudioNS || !Patterns) {
    cacheDom();
    applyLanguage(detectLanguage(), true);
    showFatal(t('fatal.missingLibs'));
    return;
  }

  /* ------------------------------------------------------------------------
     常量与全局状态
     ------------------------------------------------------------------------ */

  var TAU = Math.PI * 2;
  var BASE_Y = Patterns.ROUTE_Y;
  var PLAYER_RADIUS = 0.52;
  var BOUND_X = Patterns.CORRIDOR.halfW - 0.35;
  var BOUND_Y_MIN = BASE_Y - Patterns.CORRIDOR.halfH + 0.35;
  var BOUND_Y_MAX = BASE_Y + Patterns.CORRIDOR.halfH - 0.35;

  var MOVE_X_SPEED = 11.5;
  var MOVE_Y_SPEED = 7.8;
  var CANNON_RANGE = 46.0;
  var FIELD_CANNON_REACH = 26.0;
  var DECOR_CANNON_RANGE = 120.0;
  var CANNON_COOLDOWN = 0.18;
  var CANNON_IMPACT_MARGIN = 0.03;
  var CANNON_FORWARD_CONE = 0.55;

  var FORK_LANE_SPREAD = 4.8;
  var FORK_PORTAL_AHEAD = 24;
  var FORK_APPROACH_LEN = 20;
  var FORK_TURN_HOLD = 20;
  var FORK_TURN_PEAK = 3.0;
  var FORK_TURN_END = 132;
  var FORK_RETIRE_MARGIN = 30;
  var FORK_BRANCH_DASH_COUNT = 14;
  var FORK_PORTAL_SCALE = 2.0;
  var FORK_PREVIEW_SCALE = 1.1;

  var START_SPEED = 18.0;
  var MAX_SPEED = 46.0;
  var SPEED_GAIN = 0.02;
  var BOOST_MULT = 1.36;
  var SHIELD_TIME = 9.0;
  var MAGNET_TIME = 8.0;
  var BOOST_TIME = 5.5;

  var MAGNET_REARRANGE_RANGE = 60.0;
  var GEM_COLLECT_RADIUS = 2.0;
  var POWER_COLLECT_RADIUS = 2.35;
  var LOOKAHEAD = 330;
  var SECTOR_LOOKAHEAD = 170;

  var GUIDE_RANGE = 288;
  var GUIDE_DASH_SPACING = 3.2;
  var GUIDE_CENTER_COUNT = 90;
  var GUIDE_EDGE_SPACING = 4.5;
  var GUIDE_EDGE_COUNT = 64;
  var GUIDE_ARROW_SPACING = 30;
  var GUIDE_ARROW_COUNT = 10;

  var DUST_COUNT = 240;
  var DUST_RANGE = 316;
  var DEBRIS_MAX = 84;
  var DEBRIS_BATCH_CAP = DEBRIS_MAX / 2;
  var MENU_SPEED = 9.5;
  var MENU_SEED = 7;

  var FOG_COLOR = 0x05081c;
  var CAMERA_BASE_FOV = 62;

  var STORE_BEST = 'astro-sprint-best-v1';
  var STORE_DIST = 'astro-sprint-best-distance-v1';

  var POWER_META = {
    shield: { color: '#5fe6ff', hex: 0x5fe6ff, icon: 'shield', seconds: SHIELD_TIME },
    magnet: { color: '#cf8aff', hex: 0xcf8aff, icon: 'magnet', seconds: MAGNET_TIME },
    boost: { color: '#ffb648', hex: 0xffb648, icon: 'zap' }
  };

  var mode = 'loading';
  var run = null;
  var sound = null;
  var bestScore = 0;
  var bestDistance = 0;
  var elapsed = 0;
  var lastFrame = 0;
  var shake = 0;
  var hudCache = {};
  var prefersReduced = false;
  var controlsSeen = false;

  var renderer = null;
  var scene = null;
  var camera = null;
  var cameraRig = { pos: null, target: null, fov: CAMERA_BASE_FOV, bank: 0 };
  var dirLight = null;
  var hemiLight = null;
  var rimLight = null;

  var guide = {
    center: null,
    edges: null,
    arrows: null,
    dummy: null,
    centerDashes: [],
    edgeDashes: [],
    arrowsList: []
  };

  var dust = null;
  var dustPositions = null;
  var dustBaseX = null;
  var dustBaseY = null;

  var player = null;
  var menu = { x: 0, y: BASE_Y, dist: 0, time: 0 };
  var world = {
    seed: MENU_SEED,
    records: [],
    nextIndex: 0,
    pendingFork: null,
    retiringForks: [],
    forkTurn: null
  };

  var bursts = [];
  var shockwaves = [];
  var tracers = [];
  var debrisPieces = [];
  var debrisPool = [];
  var debrisFree = [];
  var debrisBatches = [];

  var bg = {
    starA: null,
    starB: null,
    starC: null,
    nebulas: [],
    galaxies: [],
    farPlanets: []
  };

  var geo = {};
  var mat = {};
  var tex = {};
  var spriteMats = {};
  var tmpV1 = null;
  var tmpV2 = null;
  var tmpV3 = null;
  var tmpMat4 = null;
  var tmpObj = null;

  var keyState = { left: false, right: false, up: false, down: false, fire: false };
  var touchInput = { x: 0, y: 0, fire: false };
  var pointer = { active: false, id: null, startX: 0, startY: 0, type: 'mouse', firing: false };
  var joystick = { active: false, id: null };

  /* ------------------------------------------------------------------------
     基础工具
     ------------------------------------------------------------------------ */

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function damp(current, target, lambda, dt) {
    return current + (target - current) * (1 - Math.exp(-lambda * dt));
  }

  function smoothstep01(value) {
    var t = clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
  }

  function padScore(value) {
    var s = String(Math.max(0, Math.floor(value)));
    while (s.length < 6) s = '0' + s;
    return s;
  }

  function formatInt(value) {
    return Math.floor(Number(value) || 0).toLocaleString('en-US');
  }

  function isCoarsePointer() {
    return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  }

  function loadNumber(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (raw === null) return fallback;
      var value = parseInt(raw, 10);
      return isFinite(value) && value >= 0 ? value : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function saveNumber(key, value) {
    try {
      window.localStorage.setItem(key, String(Math.floor(value)));
    } catch (err) {
      /* 无可用存储时分数仅保留在当前会话 */
    }
  }

  function blurActive() {
    try {
      if (document.activeElement && document.activeElement.blur) {
        document.activeElement.blur();
      }
    } catch (err) {
      /* 忽略焦点清理失败 */
    }
  }

  function parseAccentColor(value, fallback) {
    if (typeof value !== 'string') return fallback;
    var parsed = parseInt(value.replace('#', ''), 16);
    return isFinite(parsed) ? parsed : fallback;
  }

  function getRouteDistance() {
    return run ? run.distance : menu.dist;
  }

  /**
   * 岔路选择后的临时航道偏移。
   *
   * 选择瞬间偏移为 0，经过分流门时达到峰值，再平滑回归主航道。
   * 相机、飞船姿态、引导线和分支内障碍物统一使用该偏移，避免
   * 岔路切换时出现视角跳变或场景硬切。
   */
  function forkTurnOffsetX(s) {
    var turn = world.forkTurn;
    if (!turn) return 0;
    var u = s - turn.decisionS;
    if (u <= 0 || u >= turn.duration) return 0;
    var rampIn = smoothstep01(u / turn.portalAhead);
    var rampOut = 1 - smoothstep01((u - turn.portalAhead - turn.hold) / turn.fadeLength);
    return turn.sign * turn.peak * rampIn * rampOut;
  }

  function viewRouteX(s) {
    return Patterns.routeX(s) + forkTurnOffsetX(s);
  }

  function viewRouteXPrime(s) {
    var eps = 0.5;
    return (viewRouteX(s + eps) - viewRouteX(s - eps)) / (eps * 2);
  }

  function isInForkTurn(s) {
    var turn = world.forkTurn;
    return !!(turn && s > turn.decisionS - 1 && s < turn.decisionS + turn.duration + 1);
  }

  function isInForkMouth(s) {
    var fork = world.pendingFork;
    if (fork && s >= fork.decisionS - FORK_APPROACH_LEN && s <= fork.decisionS + FORK_PORTAL_AHEAD) {
      return true;
    }
    for (var i = 0; i < world.retiringForks.length; i++) {
      var retiring = world.retiringForks[i];
      if (s >= retiring.decisionS - FORK_APPROACH_LEN &&
          s <= retiring.decisionS + FORK_PORTAL_AHEAD) {
        return true;
      }
    }
    return false;
  }

  function curveX(z, p) {
    if (p === undefined) p = getRouteDistance();
    return viewRouteX(p - z) - viewRouteX(p);
  }

  function curveY(z, p) {
    if (p === undefined) p = getRouteDistance();
    return Patterns.routeY(p - z) - Patterns.routeY(p);
  }

  function pathYawAt(s) {
    return -Math.atan(viewRouteXPrime(s));
  }

  function pathPitchAt(s) {
    return Math.atan(Patterns.routeYPrime(s));
  }

  /* ------------------------------------------------------------------------
     材质、几何与共享资源
     ------------------------------------------------------------------------ */

  function linearColor(hex) {
    return new THREE.Color(hex).convertSRGBToLinear();
  }

  function stdMat(color, opts) {
    var params = {
      color: linearColor(color),
      roughness: 0.55,
      metalness: 0.3,
      flatShading: true
    };
    if (opts) {
      for (var key in opts) {
        if (Object.prototype.hasOwnProperty.call(opts, key)) {
          params[key] = key === 'emissive' ? linearColor(opts[key]) : opts[key];
        }
      }
    }
    return new THREE.MeshStandardMaterial(params);
  }

  function glowMat(color, opts) {
    var params = {
      color: linearColor(color),
      toneMapped: false,
      transparent: false,
      depthWrite: true
    };
    if (opts) {
      for (var key in opts) {
        if (Object.prototype.hasOwnProperty.call(opts, key)) {
          params[key] = key === 'color' ? linearColor(opts[key]) : opts[key];
        }
      }
    }
    return new THREE.MeshBasicMaterial(params);
  }

  function makeMesh(geometry, material, x, y, z) {
    var mesh = new THREE.Mesh(geometry, material);
    if (x !== undefined) mesh.position.set(x, y || 0, z || 0);
    return mesh;
  }

  function withShadow(mesh) {
    mesh.castShadow = true;
    return mesh;
  }

  function createChevronGeometry() {
    var positions = new Float32Array([
      -0.6, 0, 0.06, 0, 0, -0.46, 0, 0, -0.24,
      -0.6, 0, 0.06, 0, 0, -0.24, -0.6, 0, 0.24,
      0, 0, -0.46, 0.6, 0, 0.06, 0.6, 0, 0.24,
      0, 0, -0.46, 0.6, 0, 0.24, 0, 0, -0.24
    ]);
    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    return geometry;
  }

  function createHazardSpikeClusterGeometry() {
    var base = new THREE.ConeGeometry(0.24, 1.15, 4);
    var source = base.index ? base.toNonIndexed() : base;
    var posAttr = source.attributes.position;
    var normAttr = source.attributes.normal;
    var vertexCount = posAttr.count * HAZARD_SPIKE_DIRS.length;
    var positions = new Float32Array(vertexCount * 3);
    var normals = new Float32Array(vertexCount * 3);
    var matrix = new THREE.Matrix4();
    var normalMatrix = new THREE.Matrix3();
    var quaternion = new THREE.Quaternion();
    var position = new THREE.Vector3();
    var scale = new THREE.Vector3();
    var vec = new THREE.Vector3();
    var offset = 0;

    for (var i = 0; i < HAZARD_SPIKE_DIRS.length; i++) {
      var dir = HAZARD_SPIKE_DIRS[i];
      var width = 0.68 + (i % 3) * 0.07;
      position.set(dir.x * 0.56, dir.y * 0.56, dir.z * 0.56);
      quaternion.setFromUnitVectors(HAZARD_SPIKE_UP, dir);
      scale.set(width, 0.86, width);
      matrix.compose(position, quaternion, scale);
      normalMatrix.getNormalMatrix(matrix);

      for (var v = 0; v < posAttr.count; v++) {
        vec.set(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v)).applyMatrix4(matrix);
        positions[offset] = vec.x;
        positions[offset + 1] = vec.y;
        positions[offset + 2] = vec.z;
        vec.set(normAttr.getX(v), normAttr.getY(v), normAttr.getZ(v))
          .applyMatrix3(normalMatrix)
          .normalize();
        normals[offset] = vec.x;
        normals[offset + 1] = vec.y;
        normals[offset + 2] = vec.z;
        offset += 3;
      }
    }

    if (source !== base) source.dispose();
    base.dispose();

    var merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    return merged;
  }

  function createGlowTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    var ctx = canvas.getContext('2d');
    var gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255,255,255,0.96)');
    gradient.addColorStop(0.22, 'rgba(255,255,255,0.62)');
    gradient.addColorStop(0.55, 'rgba(255,255,255,0.16)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    var texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }

  function makeNebulaTexture(colors) {
    var size = 256;
    var canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    var ctx = canvas.getContext('2d');
    ctx.globalCompositeOperation = 'lighter';

    for (var i = 0; i < 16; i++) {
      var color = colors[i % colors.length];
      var cx = size * (0.2 + Math.random() * 0.6);
      var cy = size * (0.24 + Math.random() * 0.52);
      var radius = size * (0.1 + Math.random() * 0.24);
      var gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      gradient.addColorStop(0, 'rgba(' + color + ',0.4)');
      gradient.addColorStop(0.48, 'rgba(' + color + ',0.16)');
      gradient.addColorStop(1, 'rgba(' + color + ',0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, TAU);
      ctx.fill();
    }

    ctx.globalCompositeOperation = 'destination-in';
    var mask = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.5);
    mask.addColorStop(0, 'rgba(255,255,255,1)');
    mask.addColorStop(0.62, 'rgba(255,255,255,0.72)');
    mask.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, size, size);

    var texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    texture.needsUpdate = true;
    return texture;
  }

  function makeGalaxyTexture(coreColor, armColors) {
    var size = 384;
    var canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    var ctx = canvas.getContext('2d');
    var cx = size / 2;
    var cy = size / 2;

    ctx.globalCompositeOperation = 'lighter';
    var core = ctx.createRadialGradient(cx, cy, 0, cx, cy, 60);
    core.addColorStop(0, 'rgba(255,255,245,0.95)');
    core.addColorStop(0.25, 'rgba(' + coreColor + ',0.78)');
    core.addColorStop(1, 'rgba(' + coreColor + ',0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, size, size);

    var armCount = 3;
    for (var arm = 0; arm < armCount; arm++) {
      for (var i = 0; i < 54; i++) {
        var t = i / 53;
        var angle = arm * TAU / armCount + t * 4.5 + 0.25;
        var radius = 12 + t * 152;
        var baseX = cx + Math.cos(angle) * radius;
        var baseY = cy + Math.sin(angle) * radius * 0.56;
        var blobRadius = 3.5 + (1 - t) * 6 + Math.random() * 3;

        for (var k = 0; k < 2; k++) {
          var bx = baseX + (Math.random() - 0.5) * (6 + t * 20);
          var by = baseY + (Math.random() - 0.5) * (4 + t * 11);
          var color = armColors[(arm + i + k) % armColors.length];
          var alpha = 0.1 + (1 - t) * 0.18;
          var blob = ctx.createRadialGradient(bx, by, 0, bx, by, blobRadius);
          blob.addColorStop(0, 'rgba(' + color + ',' + alpha.toFixed(3) + ')');
          blob.addColorStop(1, 'rgba(' + color + ',0)');
          ctx.fillStyle = blob;
          ctx.beginPath();
          ctx.arc(bx, by, blobRadius, 0, TAU);
          ctx.fill();
        }
      }
    }

    ctx.globalCompositeOperation = 'destination-in';
    var mask = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.5);
    mask.addColorStop(0, 'rgba(255,255,255,1)');
    mask.addColorStop(0.65, 'rgba(255,255,255,0.76)');
    mask.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, size, size);

    var texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    texture.needsUpdate = true;
    return texture;
  }

  function makeDistantPlanetTexture(palette) {
    var size = 256;
    var canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    var ctx = canvas.getContext('2d');
    var cx = 128;
    var cy = 128;
    var radius = 102;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.clip();

    var base = ctx.createLinearGradient(0, cy - radius, 0, cy + radius);
    base.addColorStop(0, palette.light);
    base.addColorStop(0.5, palette.mid);
    base.addColorStop(1, palette.dark);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    for (var i = 0; i < 7; i++) {
      var y = 42 + i * 27;
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.bezierCurveTo(78, y - 18 + (i % 2) * 10, 174, y + 22 - (i % 2) * 8, 238, y - 4);
      ctx.strokeStyle = palette.band;
      ctx.globalAlpha = 0.12 + (i % 3) * 0.05;
      ctx.lineWidth = 5 + (i % 3) * 2;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    var shade = ctx.createRadialGradient(cx - 38, cy - 42, 8, cx, cy, radius * 1.28);
    shade.addColorStop(0, 'rgba(255,255,255,0.16)');
    shade.addColorStop(0.45, 'rgba(0,0,0,0)');
    shade.addColorStop(0.82, 'rgba(2,6,22,0.62)');
    shade.addColorStop(1, 'rgba(1,3,14,0.95)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, size, size);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, radius - 1, 0, TAU);
    ctx.strokeStyle = palette.rim;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    var texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    texture.needsUpdate = true;
    return texture;
  }

  /* ------------------------------------------------------------------------
     天体表面与行星构建
     ------------------------------------------------------------------------ */

  var PLANET_SKINS = [
    {
      id: 'violet',
      high: [0xe2ccff, 0xc9adff, 0xb89bff],
      mid: [0x8a70f4, 0x7259e8, 0x9c84ff],
      low: [0x4334c0, 0x3728a6, 0x5140d6],
      pole: [0xf1e6ff],
      ring: 0xbfa8ff,
      glow: 0xa177ff,
      emissive: 0x241660,
      moon: 0xd9ccff
    },
    {
      id: 'teal',
      high: [0xc8f8ff, 0x9cecff, 0x7bdcff],
      mid: [0x47b4ee, 0x389cd8, 0x5cc4f8],
      low: [0x1d4ea0, 0x1a408c, 0x2860b6],
      pole: [0xe4fbff],
      ring: 0x99ecff,
      glow: 0x55ddff,
      emissive: 0x0a2a4c,
      moon: 0xbfefff
    },
    {
      id: 'crimson',
      high: [0xffc4b6, 0xff9e88, 0xf88470],
      mid: [0xda565c, 0xbe4050, 0xe86c62],
      low: [0x7c2140, 0x651b3a, 0x912b48],
      pole: [0xffe6dd],
      ring: 0xffa99b,
      glow: 0xff6a72,
      emissive: 0x3a0d18,
      moon: 0xffd0c4
    },
    {
      id: 'amber',
      high: [0xffe8b0, 0xffd585, 0xffc56c],
      mid: [0xeaa24c, 0xd78d3e, 0xf3b463],
      low: [0x97532f, 0x7e432d, 0xa85f33],
      pole: [0xfff4d4],
      ring: 0xffd793,
      glow: 0xffb65a,
      emissive: 0x3b1e08,
      moon: 0xffe2b0
    },
    {
      id: 'rose',
      high: [0xffd2f2, 0xffb0e6, 0xf89ada],
      mid: [0xd266d2, 0xbd50c0, 0xdf78d9],
      low: [0x752f96, 0x612788, 0x8439a6],
      pole: [0xffe6f7],
      ring: 0xffb0ec,
      glow: 0xec74ff,
      emissive: 0x2e0d3a,
      moon: 0xffccf0
    }
  ];

  var STAR_SKINS = {
    sun: {
      id: 'sun',
      high: [0xfff8c8, 0xffec8f, 0xffdf6a],
      mid: [0xffc84a, 0xffb23c, 0xffd35c],
      low: [0xe8752d, 0xd45c22, 0xf58b34],
      pole: [0xfffbe6],
      ring: 0xffd88a,
      glow: 0xffb347,
      emissive: 0xff6a1a,
      moon: 0xffe3a0
    },
    ember: {
      id: 'ember',
      high: [0xffd2bd, 0xffb398, 0xff9677],
      mid: [0xff6e55, 0xe9543e, 0xff8161],
      low: [0x8f231e, 0x771a1b, 0xa52c24],
      pole: [0xffe8db],
      ring: 0xff9c76,
      glow: 0xff5a42,
      emissive: 0x9e2a18,
      moon: 0xffc2a8
    },
    ice: {
      id: 'ice',
      high: [0xf0fdff, 0xd4f4ff, 0xb8ecff],
      mid: [0x82d8ff, 0x67c6f6, 0x9be3ff],
      low: [0x2c5fc4, 0x224ba8, 0x3972db],
      pole: [0xffffff],
      ring: 0xa9eaff,
      glow: 0x57c9ff,
      emissive: 0x1a63a8,
      moon: 0xd2f4ff
    }
  };

  function skinById(id) {
    for (var i = 0; i < PLANET_SKINS.length; i++) {
      if (PLANET_SKINS[i].id === id) return PLANET_SKINS[i];
    }
    return PLANET_SKINS[0];
  }

  function createPlanetMesh(radius, skin, disposeList, detail) {
    var geometry = new THREE.IcosahedronGeometry(radius, detail === undefined ? 4 : detail);
    var positions = geometry.attributes.position;
    var colors = new Float32Array(positions.count * 3);
    var color = new THREE.Color();
    var seed = Math.random() * TAU;

    for (var face = 0; face < positions.count; face += 3) {
      var cx = (positions.getX(face) + positions.getX(face + 1) + positions.getX(face + 2)) / 3;
      var cy = (positions.getY(face) + positions.getY(face + 1) + positions.getY(face + 2)) / 3;
      var cz = (positions.getZ(face) + positions.getZ(face + 1) + positions.getZ(face + 2)) / 3;
      var nx = cx / radius;
      var ny = cy / radius;
      var nz = cz / radius;
      var lat = Math.asin(clamp(ny, -1, 1));
      var lon = Math.atan2(nz, nx);
      var band = Math.sin(lat * 7.5 + Math.sin(lon * 2.6 + seed) * 0.7) * 0.5 + 0.5;
      var blotch = Math.sin(nx * 5.2 + seed) * Math.cos(nz * 4.4 + seed * 0.6) * 0.5 + 0.5;
      var level = band * 0.66 + blotch * 0.34;
      var palette = Math.abs(ny) > 0.88
        ? skin.pole
        : (level > 0.64 ? skin.high : (level > 0.34 ? skin.mid : skin.low));

      color.setHex(palette[Math.floor(Math.random() * palette.length)]).convertSRGBToLinear();
      for (var k = 0; k < 3; k++) {
        colors[(face + k) * 3] = color.r;
        colors[(face + k) * 3 + 1] = color.g;
        colors[(face + k) * 3 + 2] = color.b;
      }
    }

    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    var material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.82,
      metalness: 0.08,
      flatShading: true,
      emissive: linearColor(skin.emissive),
      emissiveIntensity: 0.3,
      fog: true
    });

    if (disposeList) {
      disposeList.push(geometry, material);
    }
    return new THREE.Mesh(geometry, material);
  }

  function buildPlanetVisual(radius, skin, options) {
    options = options || {};
    var disposeList = [];
    var root = new THREE.Group();
    var planet = createPlanetMesh(radius, skin, disposeList);
    planet.rotation.set(
      (Math.random() - 0.5) * 0.32,
      Math.random() * TAU,
      (Math.random() - 0.5) * 0.28
    );
    root.add(planet);
    var spinners = [{
      mesh: planet,
      spin: (Math.random() < 0.5 ? -1 : 1) * (0.1 + Math.random() * 0.14)
    }];

    var ringChance = options.ringChance === undefined ? 0.72 : options.ringChance;
    if (options.ring !== false && Math.random() < ringChance) {
      var inner = radius * (1.1 + Math.random() * 0.05);
      var outer = radius * (1.38 + Math.random() * 0.12);
      var ringGeometry = new THREE.RingGeometry(inner, outer, 96, 1);
      var ringMaterial = new THREE.MeshBasicMaterial({
        color: linearColor(skin.ring),
        transparent: true,
        opacity: 0.16 + Math.random() * 0.1,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
        fog: true
      });
      var ring = new THREE.Mesh(ringGeometry, ringMaterial);
      ring.rotation.set(
        1.14 + (Math.random() - 0.5) * 0.2,
        (Math.random() - 0.5) * 0.3,
        (Math.random() - 0.5) * 0.4
      );
      ring.renderOrder = 2;
      root.add(ring);
      disposeList.push(ringGeometry, ringMaterial);
    }

    if (options.moon) {
      var moonRadius = radius * (0.11 + Math.random() * 0.05);
      var moonGeometry = new THREE.IcosahedronGeometry(moonRadius, 1);
      var moonMaterial = new THREE.MeshStandardMaterial({
        color: linearColor(skin.moon),
        roughness: 0.74,
        metalness: 0.12,
        flatShading: true,
        emissive: linearColor(skin.emissive),
        emissiveIntensity: 0.22,
        fog: true
      });
      var moon = new THREE.Mesh(moonGeometry, moonMaterial);
      moon.position.set(
        radius * (1.28 + Math.random() * 0.22),
        radius * (0.24 + Math.random() * 0.32),
        radius * (0.2 + Math.random() * 0.28)
      );
      moon.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      root.add(moon);
      disposeList.push(moonGeometry, moonMaterial);
      spinners.push({
        mesh: moon,
        spin: (Math.random() < 0.5 ? -1 : 1) * (0.22 + Math.random() * 0.25)
      });
    }

    var glowMaterial = new THREE.SpriteMaterial({
      map: tex.softGlow,
      color: linearColor(skin.glow),
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false
    });
    var glow = new THREE.Sprite(glowMaterial);
    glow.scale.set(radius * 2.25, radius * 2.25, 1);
    root.add(glow);
    disposeList.push(glowMaterial);

    return { group: root, planet: planet, spinners: spinners, disposeList: disposeList };
  }

  function buildPowerup(ptype) {
    var group = new THREE.Group();
    var coreGeo;
    var coreMat;
    var cageMat;
    var ringMat;
    var glowMatSprite;

    if (ptype === 'shield') {
      coreGeo = geo.powerShieldCore;
      coreMat = mat.powerShieldCore;
      cageMat = mat.powerCageShield;
      ringMat = mat.powerRingShield;
      glowMatSprite = mat.glowShield;
    } else if (ptype === 'magnet') {
      coreGeo = geo.powerMagnetCore;
      coreMat = mat.powerMagnetCore;
      cageMat = mat.powerCageMagnet;
      ringMat = mat.powerRingMagnet;
      glowMatSprite = mat.glowMagnet;
    } else {
      coreGeo = geo.powerBoostCore;
      coreMat = mat.powerBoostCore;
      cageMat = mat.powerCageBoost;
      ringMat = mat.powerRingBoost;
      glowMatSprite = mat.glowBoost;
    }

    var core = makeMesh(coreGeo, coreMat, 0, 0, 0);
    if (ptype === 'magnet') core.rotation.z = -Math.PI / 4;
    group.add(core);
    group.add(makeMesh(geo.powerCage, cageMat, 0, 0, 0));

    var ringA = makeMesh(geo.powerRing, ringMat, 0, 0, 0);
    ringA.rotation.x = Math.PI / 2;
    ringA.rotation.z = 0.35;
    group.add(ringA);

    var ringB = makeMesh(geo.powerRing, ringMat, 0, 0, 0);
    ringB.rotation.y = Math.PI / 2;
    ringB.rotation.x = 0.4;
    ringB.scale.setScalar(0.86);
    group.add(ringB);

    var halo = new THREE.Sprite(glowMatSprite);
    halo.scale.set(2.9, 2.9, 1);
    group.add(halo);
    return group;
  }

  function initSharedAssets() {
    tmpV1 = new THREE.Vector3();
    tmpV2 = new THREE.Vector3();
    tmpV3 = new THREE.Vector3();
    tmpMat4 = new THREE.Matrix4();
    tmpObj = new THREE.Object3D();

    tex.softGlow = createGlowTexture();
    tex.nebulaCool = makeNebulaTexture(['56,205,255', '92,128,255', '150,112,255']);
    tex.nebulaWarm = makeNebulaTexture(['255,176,88', '255,100,142', '120,86,255']);
    tex.nebulaViolet = makeNebulaTexture(['132,96,255', '255,92,208', '72,198,255']);
    tex.galaxyBlue = makeGalaxyTexture('255,234,190', ['110,190,255', '150,130,255', '80,225,255']);
    tex.galaxyViolet = makeGalaxyTexture('255,220,245', ['190,120,255', '255,120,205', '110,150,255']);
    tex.galaxyAmber = makeGalaxyTexture('255,242,205', ['255,170,90', '255,110,140', '180,110,255']);
    tex.farPlanetTeal = makeDistantPlanetTexture({
      light: '#b7efff',
      mid: '#4b9bd8',
      dark: '#1b346d',
      band: 'rgba(220,250,255,0.85)',
      rim: 'rgba(160,225,255,0.45)'
    });
    tex.farPlanetRose = makeDistantPlanetTexture({
      light: '#ffd0eb',
      mid: '#b65bd0',
      dark: '#3d1f68',
      band: 'rgba(255,220,250,0.78)',
      rim: 'rgba(255,170,240,0.4)'
    });
    tex.farPlanetAmber = makeDistantPlanetTexture({
      light: '#ffe7b5',
      mid: '#c97b3f',
      dark: '#4d243a',
      band: 'rgba(255,236,190,0.75)',
      rim: 'rgba(255,200,130,0.42)'
    });
    tex.farPlanetViolet = makeDistantPlanetTexture({
      light: '#e0d4ff',
      mid: '#7057d8',
      dark: '#241b6b',
      band: 'rgba(232,220,255,0.72)',
      rim: 'rgba(180,160,255,0.42)'
    });

    /* 星路与弹道 */
    geo.guideDash = new THREE.BoxGeometry(0.055, 0.025, 1.45);
    geo.guideEdge = new THREE.BoxGeometry(0.045, 0.02, 1.15);
    geo.guideArrow = createChevronGeometry();
    geo.guideArrow.scale(0.64, 1, 0.85);
    geo.tracer = new THREE.BoxGeometry(0.075, 0.075, 1);

    mat.guideCenter = glowMat(0x66e8ff, { transparent: true, opacity: 0.30, depthWrite: false });
    mat.guideEdge = glowMat(0x8d8cff, { transparent: true, opacity: 0.22, depthWrite: false });
    mat.guideArrow = glowMat(0x76ecff, {
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    mat.tracer = new THREE.MeshBasicMaterial({
      color: linearColor(0x9ff4ff),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false
    });

    /* 收集物与冲击波 */
    geo.gem = new THREE.OctahedronGeometry(0.32, 0);
    geo.gem.scale(0.82, 1.18, 0.82);
    mat.gem = new THREE.MeshStandardMaterial({
      color: linearColor(0xffc54d),
      emissive: linearColor(0xff8a1a),
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.32,
      flatShading: true
    });
    geo.shock = new THREE.RingGeometry(0.55, 0.76, 18, 1);
    geo.glowQuad = new THREE.PlaneGeometry(1, 1);

    /* 岩石与冰晶碎块 */
    geo.rock = new THREE.DodecahedronGeometry(1, 0);
    geo.rockIco = new THREE.IcosahedronGeometry(1, 0);
    geo.rockOcta = new THREE.OctahedronGeometry(1, 0);
    geo.rockTetra = new THREE.TetrahedronGeometry(1, 0);
    geo.beltRock = new THREE.DodecahedronGeometry(1, 0);
    geo.ringSegment = new THREE.BoxGeometry(1, 1, 1);
    geo.iceShard = new THREE.OctahedronGeometry(1, 0);
    geo.iceShard.scale(0.72, 1.28, 0.72);

    mat.meteorRock = stdMat(0x593220, {
      roughness: 0.82,
      metalness: 0.18,
      emissive: 0x321206,
      emissiveIntensity: 0.55
    });
    mat.meteorRock2 = stdMat(0x744324, {
      roughness: 0.78,
      metalness: 0.2,
      emissive: 0x321206,
      emissiveIntensity: 0.5
    });
    mat.rockDark = stdMat(0x4a3c5c, {
      roughness: 0.84,
      metalness: 0.16,
      emissive: 0x1d1228,
      emissiveIntensity: 0.5
    });
    mat.beltRock = stdMat(0x5a4664, {
      roughness: 0.86,
      metalness: 0.15,
      emissive: 0x24152c,
      emissiveIntensity: 0.42
    });
    mat.rubbleIce = stdMat(0x8fd8ef, {
      roughness: 0.3,
      metalness: 0.28,
      emissive: 0x1b6f91,
      emissiveIntensity: 0.55
    });
    mat.rubbleEmber = stdMat(0x8a4e44, {
      roughness: 0.84,
      metalness: 0.16,
      emissive: 0x3b1512,
      emissiveIntensity: 0.5
    });
    mat.ringIce = new THREE.MeshStandardMaterial({
      color: linearColor(0x9be6ff),
      emissive: linearColor(0x1e6d9f),
      emissiveIntensity: 0.62,
      roughness: 0.28,
      metalness: 0.34,
      flatShading: true
    });
    mat.iceShard = stdMat(0x9feaff, {
      roughness: 0.2,
      metalness: 0.32,
      emissive: 0x249ed2,
      emissiveIntensity: 0.95
    });
    mat.iceCore = glowMat(0xd0faff, {
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    /* 危险等离子障碍：带尖刺的矿雷轮廓，与圆形道具光效明确区分 */
    geo.hazardSpikes = createHazardSpikeClusterGeometry();
    mat.hazardCoreWarm = stdMat(0x2a0b0a, {
      roughness: 0.58,
      metalness: 0.32,
      emissive: 0x6e1208,
      emissiveIntensity: 0.75
    });
    mat.hazardCoreCool = stdMat(0x0a1730, {
      roughness: 0.52,
      metalness: 0.36,
      emissive: 0x0a326e,
      emissiveIntensity: 0.8
    });
    mat.hazardSpikeWarm = stdMat(0xff4f26, {
      roughness: 0.34,
      metalness: 0.28,
      emissive: 0xd82408,
      emissiveIntensity: 1.1
    });
    mat.hazardSpikeCool = stdMat(0x67d4ff, {
      roughness: 0.3,
      metalness: 0.3,
      emissive: 0x1668ff,
      emissiveIntensity: 1.1
    });

    /* 星门与轨道 */
    geo.gateMain = new THREE.TorusGeometry(1, 0.045, 6, 72);
    geo.gateThin = new THREE.TorusGeometry(1, 0.012, 4, 72);
    geo.gateArc = new THREE.TorusGeometry(1.08, 0.015, 4, 26, Math.PI * 0.62);
    mat.gateFrame = stdMat(0x26346c, {
      roughness: 0.35,
      metalness: 0.7,
      emissive: 0x101d54,
      emissiveIntensity: 0.7
    });

    /* 引擎火焰 */
    geo.flame = new THREE.ConeGeometry(0.19, 1.4, 6, 1, true);
    geo.flame.rotateX(Math.PI / 2);
    geo.flame.translate(0, 0, 0.7);

    /* 道具 */
    geo.powerCage = new THREE.IcosahedronGeometry(0.68, 0);
    geo.powerRing = new THREE.TorusGeometry(0.86, 0.032, 4, 14);
    geo.powerShieldCore = new THREE.IcosahedronGeometry(0.42, 0);
    geo.powerMagnetCore = new THREE.TorusGeometry(0.36, 0.16, 4, 8, Math.PI * 1.5);
    geo.powerBoostCore = new THREE.OctahedronGeometry(0.5, 0);
    geo.powerBoostCore.scale(0.82, 1.35, 0.82);

    mat.powerShieldCore = stdMat(0x3fe6ff, { roughness: 0.2, metalness: 0.35, emissive: 0x0a9ad0, emissiveIntensity: 1.0 });
    mat.powerMagnetCore = stdMat(0xd67dff, { roughness: 0.25, metalness: 0.4, emissive: 0x7b2bd6, emissiveIntensity: 0.9 });
    mat.powerBoostCore = stdMat(0xffb648, { roughness: 0.25, metalness: 0.35, emissive: 0xff6a1f, emissiveIntensity: 0.9 });
    mat.powerCageShield = glowMat(0xa9f6ff, { wireframe: true, transparent: true, opacity: 0.58, depthWrite: false });
    mat.powerCageMagnet = glowMat(0xf0c2ff, { wireframe: true, transparent: true, opacity: 0.58, depthWrite: false });
    mat.powerCageBoost = glowMat(0xffe0a3, { wireframe: true, transparent: true, opacity: 0.58, depthWrite: false });
    mat.powerRingShield = glowMat(0x6fe9ff, { transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false });
    mat.powerRingMagnet = glowMat(0xd58bff, { transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false });
    mat.powerRingBoost = glowMat(0xffb648, { transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false });

    function spriteMat(color, opacity) {
      return new THREE.SpriteMaterial({
        map: tex.softGlow,
        color: linearColor(color),
        transparent: true,
        opacity: opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        fog: false
      });
    }

    function quadGlowMat(color, opacity) {
      return new THREE.MeshBasicMaterial({
        map: tex.softGlow,
        color: linearColor(color),
        transparent: true,
        opacity: opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        fog: false,
        side: THREE.DoubleSide
      });
    }

    mat.glowShield = spriteMat(0x5fe6ff, 0.62);
    mat.glowMagnet = spriteMat(0xcf8aff, 0.62);
    mat.glowBoost = spriteMat(0xffb648, 0.62);
    mat.glowMeteor = spriteMat(0xff8a3d, 0.42);
    mat.iceGlowSprite = spriteMat(0x7fe4ff, 0.55);
    mat.plasmaBeadSun = quadGlowMat(0xffb85c, 0.7);
    mat.plasmaBeadWarm = quadGlowMat(0xff7b55, 0.7);
    mat.plasmaBeadCool = quadGlowMat(0x83e7ff, 0.7);

    initDebrisPool();
  }

  /* ------------------------------------------------------------------------
     渲染器、灯光与深空背景
     ------------------------------------------------------------------------ */

  function init() {
    prefersReduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    bestScore = loadNumber(STORE_BEST, 0);
    bestDistance = loadNumber(STORE_DIST, 0);
    sound = new AudioNS.SoundEngine();

    initRenderer();
    initSharedAssets();
    buildLights();
    buildBackground();
    buildGuideLines();
    buildDust();
    buildPlayer();
    buildPowerChips();
    bindEvents();
    setControlsExpanded(true);
    updateMuteUi();
    updateMenuStats();

    resetPlayerPose();
    world.seed = MENU_SEED;
    world.nextIndex = 0;
    world.records = [];
    menu.x = 0;
    menu.y = BASE_Y;
    menu.dist = 0;
    syncSectors(menu.dist, false);

    setMode('menu');
    updateCamera(12, 0);
    updateMenu(0.016, 0);
    lastFrame = 0;
  }

  function initRenderer() {
    renderer = new THREE.WebGLRenderer({
      canvas: dom.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.shadowMap.enabled = false;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.07;
    renderer.setClearColor(FOG_COLOR, 1);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(FOG_COLOR);
    scene.fog = new THREE.Fog(FOG_COLOR, 80, 380);

    camera = new THREE.PerspectiveCamera(
      CAMERA_BASE_FOV,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      980
    );
    cameraRig.pos = new THREE.Vector3(-2.8, 5.2, 13.4);
    cameraRig.target = new THREE.Vector3(0.5, 2.0, -20);
  }

  function buildLights() {
    hemiLight = new THREE.HemisphereLight(0x8fdcff, 0x2a155c, 0.8);
    scene.add(hemiLight);

    dirLight = new THREE.DirectionalLight(0xfff2dd, 1.18);
    dirLight.position.set(9, 21, 12);
    dirLight.target.position.set(0, 0, -9);
    scene.add(dirLight);
    scene.add(dirLight.target);

    rimLight = new THREE.DirectionalLight(0x6f7dff, 0.52);
    rimLight.position.set(-9, 7, -16);
    scene.add(rimLight);
  }

  function createStarLayer(count, rMin, rMax, size, palette, opacity) {
    var positions = new Float32Array(count * 3);
    var colors = new Float32Array(count * 3);
    var color = new THREE.Color();

    for (var i = 0; i < count; i++) {
      var theta = Math.random() * TAU;
      var phi = Math.acos(2 * Math.random() - 1);
      var radius = rMin + Math.random() * (rMax - rMin);
      var sinPhi = Math.sin(phi);

      positions[i * 3] = radius * sinPhi * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi) * 0.9;
      positions[i * 3 + 2] = radius * sinPhi * Math.sin(theta);

      color.setHex(palette[Math.floor(Math.random() * palette.length)]).convertSRGBToLinear();
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    var material = new THREE.PointsMaterial({
      size: size,
      sizeAttenuation: false,
      vertexColors: true,
      transparent: true,
      opacity: opacity,
      depthWrite: false,
      toneMapped: false,
      fog: false
    });

    var points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    points.renderOrder = -9;
    scene.add(points);
    return points;
  }

  function addStaticNebula(map, x, y, z, width, height, opacity, rotation) {
    var material = new THREE.SpriteMaterial({
      map: map,
      transparent: true,
      opacity: opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false
    });
    material.rotation = rotation || 0;
    var sprite = new THREE.Sprite(material);
    sprite.position.set(x, y, z);
    sprite.scale.set(width, height, 1);
    sprite.renderOrder = -5;
    scene.add(sprite);
    bg.nebulas.push(sprite);
    return sprite;
  }

  function addBackgroundGalaxy(map, x, y, z, width, height, opacity, rotation, spin) {
    var material = new THREE.SpriteMaterial({
      map: map,
      transparent: true,
      opacity: opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false
    });
    material.rotation = rotation || 0;
    var sprite = new THREE.Sprite(material);
    sprite.position.set(x, y, z);
    sprite.scale.set(width, height, 1);
    sprite.renderOrder = -7;
    sprite.userData.spin = spin || 0;
    scene.add(sprite);
    bg.galaxies.push(sprite);
    return sprite;
  }

  function addBackgroundPlanet(map, x, y, z, size, opacity) {
    var material = new THREE.SpriteMaterial({
      map: map,
      transparent: true,
      opacity: opacity,
      depthWrite: false,
      toneMapped: false,
      fog: false
    });
    var sprite = new THREE.Sprite(material);
    sprite.position.set(x, y, z);
    sprite.scale.set(size, size, 1);
    sprite.renderOrder = -6;
    scene.add(sprite);
    bg.farPlanets.push(sprite);
    return sprite;
  }

  function buildBackground() {
    addStaticNebula(tex.nebulaCool, -110, 58, -360, 300, 200, 0.20, 0.25);
    addStaticNebula(tex.nebulaViolet, 120, 40, -380, 320, 210, 0.18, -0.32);
    addStaticNebula(tex.nebulaWarm, -8, 94, -390, 260, 150, 0.13, 0.06);

    addBackgroundGalaxy(tex.galaxyBlue, -230, 112, -620, 340, 190, 0.42, 0.32, 0.0035);
    addBackgroundGalaxy(tex.galaxyViolet, 245, 72, -640, 300, 176, 0.38, -0.46, -0.0028);
    addBackgroundGalaxy(tex.galaxyAmber, 28, -52, -690, 330, 188, 0.24, 0.86, 0.0022);
    addBackgroundGalaxy(tex.galaxyBlue, -40, 238, -720, 540, 176, 0.16, 0.08, 0.0012);

    addBackgroundPlanet(tex.farPlanetTeal, -282, 152, -470, 66, 0.62);
    addBackgroundPlanet(tex.farPlanetAmber, 308, 154, -520, 86, 0.66);
    addBackgroundPlanet(tex.farPlanetRose, -172, -82, -540, 44, 0.50);
    addBackgroundPlanet(tex.farPlanetViolet, 188, 246, -500, 50, 0.52);

    bg.starA = createStarLayer(
      1600, 360, 700, 2.0,
      [0xffffff, 0xcfeaff, 0xffe6c2, 0xcdbcff, 0x9de9ff], 0.92
    );
    bg.starB = createStarLayer(
      320, 320, 600, 2.8,
      [0x7fe8ff, 0xffb3e6, 0xffffff, 0xffd28a], 0.78
    );
    bg.starC = createStarLayer(
      600, 420, 760, 1.5,
      [0x9b8cff, 0x73d7ff, 0xffd4b0], 0.5
    );
  }

  /* ------------------------------------------------------------------------
     星路流线与星尘
     ------------------------------------------------------------------------ */

  function buildGuideLines() {
    guide.dummy = new THREE.Object3D();

    var centerCount = GUIDE_CENTER_COUNT;
    var edgeCount = GUIDE_EDGE_COUNT * 2;
    var arrowCount = GUIDE_ARROW_COUNT;

    guide.center = new THREE.InstancedMesh(geo.guideDash, mat.guideCenter, centerCount);
    guide.edges = new THREE.InstancedMesh(geo.guideEdge, mat.guideEdge, edgeCount);
    guide.arrows = new THREE.InstancedMesh(geo.guideArrow, mat.guideArrow, arrowCount);

    [guide.center, guide.edges, guide.arrows].forEach(function (mesh) {
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(mesh);
    });

    var i;
    for (i = 0; i < centerCount; i++) {
      guide.centerDashes.push({
        z: 14 - i * GUIDE_DASH_SPACING,
        x: 0,
        y: BASE_Y + 0.02,
        index: i
      });
    }

    for (var side = -1; side <= 1; side += 2) {
      for (i = 0; i < GUIDE_EDGE_COUNT; i++) {
        guide.edgeDashes.push({
          z: 14 - i * GUIDE_EDGE_SPACING,
          x: side * (Patterns.CORRIDOR.halfW - 0.1),
          y: BASE_Y,
          index: guide.edgeDashes.length
        });
      }
    }

    for (i = 0; i < arrowCount; i++) {
      guide.arrowsList.push({
        z: 10 - i * GUIDE_ARROW_SPACING,
        x: 0,
        y: BASE_Y + 0.01,
        index: i
      });
    }

    updateGuideLines(0, true);
  }

  function refreshGuideItem(item, p) {
    var w = p - item.z;
    item.routeX = viewRouteX(w);
    item.routeY = Patterns.routeY(w);
    item.pitch = pathPitchAt(w);
    item.yaw = pathYawAt(w);
  }

  function setGuideInstance(mesh, item, index, pX, pY, scaleValue) {
    var dummy = guide.dummy;
    dummy.position.set(
      item.x + item.routeX - pX,
      item.y + item.routeY - pY,
      item.z
    );
    dummy.rotation.set(item.pitch, item.yaw, 0);
    dummy.scale.setScalar(scaleValue);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  }

  function updateGuideLines(dz, force) {
    if (!guide.dummy) return;

    var p = getRouteDistance();
    var pX = viewRouteX(p);
    var pY = Patterns.routeY(p);
    var i;

    for (i = 0; i < guide.centerDashes.length; i++) {
      var centerDash = guide.centerDashes[i];
      centerDash.z += dz;
      var centerWrapped = centerDash.z > 16;
      if (centerWrapped) centerDash.z -= GUIDE_RANGE;
      var centerW = p - centerDash.z;
      if (force || centerWrapped || isInForkTurn(centerW)) refreshGuideItem(centerDash, p);
      if (isInForkMouth(centerW)) {
        guide.center.setMatrixAt(centerDash.index, HIDDEN_MATRIX);
      } else {
        setGuideInstance(guide.center, centerDash, centerDash.index, pX, pY, 1);
      }
    }
    guide.center.instanceMatrix.needsUpdate = true;

    var edgeRange = GUIDE_EDGE_SPACING * GUIDE_EDGE_COUNT;
    for (i = 0; i < guide.edgeDashes.length; i++) {
      var edgeDash = guide.edgeDashes[i];
      edgeDash.z += dz;
      var edgeWrapped = edgeDash.z > 16;
      if (edgeWrapped) edgeDash.z -= edgeRange;
      var edgeW = p - edgeDash.z;
      if (force || edgeWrapped || isInForkTurn(edgeW)) refreshGuideItem(edgeDash, p);
      if (isInForkMouth(edgeW)) {
        guide.edges.setMatrixAt(edgeDash.index, HIDDEN_MATRIX);
      } else {
        setGuideInstance(guide.edges, edgeDash, edgeDash.index, pX, pY, 1);
      }
    }
    guide.edges.instanceMatrix.needsUpdate = true;

    var arrowRange = GUIDE_ARROW_SPACING * GUIDE_ARROW_COUNT;
    for (i = 0; i < guide.arrowsList.length; i++) {
      var arrow = guide.arrowsList[i];
      arrow.z += dz;
      var arrowWrapped = arrow.z > 16;
      if (arrowWrapped) arrow.z -= arrowRange;
      var arrowW = p - arrow.z;
      if (force || arrowWrapped || isInForkTurn(arrowW)) refreshGuideItem(arrow, p);
      if (isInForkMouth(arrowW)) {
        guide.arrows.setMatrixAt(arrow.index, HIDDEN_MATRIX);
      } else {
        setGuideInstance(guide.arrows, arrow, arrow.index, pX, pY, 1);
      }
    }
    guide.arrows.instanceMatrix.needsUpdate = true;
  }

  function buildDust() {
    dustPositions = new Float32Array(DUST_COUNT * 3);
    dustBaseX = new Float32Array(DUST_COUNT);
    dustBaseY = new Float32Array(DUST_COUNT);

    for (var i = 0; i < DUST_COUNT; i++) {
      dustBaseX[i] = (Math.random() * 2 - 1) * 13;
      dustBaseY[i] = BASE_Y + (Math.random() * 2 - 1) * 7.5;
      dustPositions[i * 3 + 2] = 16 - Math.random() * DUST_RANGE;
    }

    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    var material = new THREE.PointsMaterial({
      color: 0x8beaff,
      size: 0.2,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    dust = new THREE.Points(geometry, material);
    dust.frustumCulled = false;
    scene.add(dust);

    scrollDust(0);
  }

  function scrollDust(dz) {
    if (!dustPositions) return;

    var p = getRouteDistance();
    var pX = viewRouteX(p);
    var pY = Patterns.routeY(p);
    var move = dz * 1.3;

    for (var i = 0; i < DUST_COUNT; i++) {
      var index = i * 3;
      dustPositions[index + 2] += move;
      if (dustPositions[index + 2] > 16) {
        dustPositions[index + 2] -= DUST_RANGE;
        dustBaseX[i] = (Math.random() * 2 - 1) * 13;
        dustBaseY[i] = BASE_Y + (Math.random() * 2 - 1) * 7.5;
      }
      var z = dustPositions[index + 2];
      var w = p - z;
      dustPositions[index] = dustBaseX[i] + viewRouteX(w) - pX;
      dustPositions[index + 1] = dustBaseY[i] + Patterns.routeY(w) - pY;
    }

    dust.geometry.attributes.position.needsUpdate = true;
    dust.material.opacity = run && mode === 'playing' && run.boostTime > 0 ? 0.76 : 0.48;
  }

  /* ------------------------------------------------------------------------
     飞船
     ------------------------------------------------------------------------ */

  function pushTriangle(positions, a, b, c) {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  }

  function createPolygonPrism(profile, halfThickness, plane) {
    var positions = [];
    var count = profile.length;
    var thicknessList = Array.isArray(halfThickness) ? halfThickness : null;

    function point(index, sign) {
      var p = profile[index];
      var thickness = (thicknessList ? thicknessList[index] : halfThickness) * sign;
      if (plane === 'yz') return [thickness, p[1], p[0]];
      return [p[0], thickness, p[1]];
    }

    for (var i = 1; i < count - 1; i++) {
      pushTriangle(positions, point(0, 1), point(i, 1), point(i + 1, 1));
      pushTriangle(positions, point(0, -1), point(i + 1, -1), point(i, -1));
    }
    for (var j = 0; j < count; j++) {
      var next = (j + 1) % count;
      var a = point(j, 1);
      var b = point(next, 1);
      var c = point(next, -1);
      var d = point(j, -1);
      pushTriangle(positions, a, b, c);
      pushTriangle(positions, a, c, d);
    }

    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    return geometry;
  }

  function createHullGeometry() {
    var positions = [];
    var stations = [
      { z: -1.08, y: 0.03, w: 0.24, h: 0.15 },
      { z: -0.28, y: 0.05, w: 0.46, h: 0.29 },
      { z: 0.72, y: 0.04, w: 0.42, h: 0.25 },
      { z: 1.26, y: 0.03, w: 0.27, h: 0.18 }
    ];

    function makeRing(station) {
      return [
        [station.w, station.y, station.z],
        [station.w * 0.52, station.y + station.h * 0.82, station.z],
        [-station.w * 0.52, station.y + station.h * 0.82, station.z],
        [-station.w, station.y, station.z],
        [-station.w * 0.52, station.y - station.h * 0.72, station.z],
        [station.w * 0.52, station.y - station.h * 0.72, station.z]
      ];
    }

    var nose = [0, 0.0, -1.62];
    var rings = [];
    for (var i = 0; i < stations.length; i++) rings.push(makeRing(stations[i]));

    for (var n = 0; n < 6; n++) {
      pushTriangle(positions, nose, rings[0][n], rings[0][(n + 1) % 6]);
    }
    for (var s = 0; s < rings.length - 1; s++) {
      for (var k = 0; k < 6; k++) {
        var a = rings[s][k];
        var b = rings[s][(k + 1) % 6];
        var c = rings[s + 1][(k + 1) % 6];
        var d = rings[s + 1][k];
        pushTriangle(positions, a, b, c);
        pushTriangle(positions, a, c, d);
      }
    }

    var tail = [0, 0.03, 1.31];
    var last = rings[rings.length - 1];
    for (var m = 0; m < 6; m++) {
      pushTriangle(positions, tail, last[(m + 1) % 6], last[m]);
    }

    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    return geometry;
  }

  function buildPlayer() {
    var root = new THREE.Group();
    var ship = new THREE.Group();
    var model = new THREE.Group();
    root.add(ship);
    ship.add(model);
    ship.position.set(0, BASE_Y, 0.15);

    var white = stdMat(0xdde8ff, {
      roughness: 0.38,
      metalness: 0.25,
      emissive: 0x0c1834,
      emissiveIntensity: 0.4,
      side: THREE.DoubleSide
    });
    var blue = stdMat(0x1f52df, {
      roughness: 0.36,
      metalness: 0.42,
      emissive: 0x071a58,
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide
    });
    var navy = stdMat(0x0e1c4c, {
      roughness: 0.42,
      metalness: 0.62,
      emissive: 0x06123a,
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide
    });
    var orange = stdMat(0xff7a2d, {
      roughness: 0.4,
      metalness: 0.3,
      emissive: 0xff5a1f,
      emissiveIntensity: 0.4,
      side: THREE.DoubleSide
    });
    var canopyMat = stdMat(0x1ecdf5, {
      roughness: 0.16,
      metalness: 0.5,
      emissive: 0x0d88c9,
      emissiveIntensity: 0.85,
      side: THREE.DoubleSide
    });
    var cyanGlow = glowMat(0x62e0ff);
    var stripeMat = glowMat(0x58e3ff, { transparent: true, opacity: 0.85, depthWrite: false });

    model.add(withShadow(makeMesh(createHullGeometry(), white, 0, 0, 0)));

    var wingProfiles = [
      [[0.28, -0.55], [1.22, 0.04], [1.5, 0.72], [0.3, 0.98]],
      [[-0.28, -0.55], [-1.22, 0.04], [-1.5, 0.72], [-0.3, 0.98]]
    ];
    for (var w = 0; w < wingProfiles.length; w++) {
      var wingGeo = createPolygonPrism(
        wingProfiles[w],
        [0.065, 0.032, 0.032, 0.065],
        'xz'
      );
      model.add(withShadow(makeMesh(wingGeo, blue, 0, 0.035, 0)));
    }

    var wingletGeometry = createPolygonPrism(
      [[0.5, 0.06], [0.62, 0.35], [0.94, 0.37], [0.9, 0.06]],
      0.035,
      'yz'
    );
    for (var s = -1; s <= 1; s += 2) {
      var winglet = wingletGeometry.clone();
      winglet.translate(s * 1.38, 0, 0);
      model.add(withShadow(makeMesh(winglet, orange, 0, 0, 0)));
    }

    var finGeo = createPolygonPrism(
      [[0.42, 0.2], [0.7, 0.82], [1.08, 0.82], [1.3, 0.2]],
      0.055,
      'yz'
    );
    model.add(withShadow(makeMesh(finGeo, blue, 0, 0, 0)));

    var canopyGeo = new THREE.SphereGeometry(0.3, 6, 4, 0, TAU, 0, Math.PI / 2);
    canopyGeo.scale(0.84, 0.8, 1.45);
    model.add(makeMesh(canopyGeo, canopyMat, 0, 0.275, -0.12));

    var stripeGeo = new THREE.BoxGeometry(0.52, 0.022, 0.085);
    for (var st = -1; st <= 1; st += 2) {
      var stripe = makeMesh(stripeGeo, stripeMat, st * 0.87, 0.082, 0.16);
      stripe.rotation.y = -st * 0.76;
      model.add(stripe);
    }

    var gunGeo = new THREE.CylinderGeometry(0.045, 0.065, 0.95, 5, 1);
    gunGeo.rotateX(Math.PI / 2);
    var muzzleGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.09, 5, 1);
    muzzleGeo.rotateX(Math.PI / 2);
    var pylonGeo = new THREE.BoxGeometry(0.16, 0.14, 0.42);
    for (var g = -1; g <= 1; g += 2) {
      model.add(withShadow(makeMesh(pylonGeo, navy, g * 0.8, 0.045, 0.03)));
      model.add(withShadow(makeMesh(gunGeo, navy, g * 0.8, 0.135, -0.34)));
      model.add(makeMesh(muzzleGeo, cyanGlow, g * 0.8, 0.135, -0.835));
    }

    var podGeo = new THREE.CylinderGeometry(0.16, 0.2, 1.05, 6, 1);
    podGeo.rotateX(Math.PI / 2);
    var intakeGeo = new THREE.CylinderGeometry(0.215, 0.215, 0.12, 6, 1);
    intakeGeo.rotateX(Math.PI / 2);
    var nozzleGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.08, 6, 1);
    nozzleGeo.rotateX(Math.PI / 2);
    for (var side = -1; side <= 1; side += 2) {
      model.add(withShadow(makeMesh(podGeo, navy, side * 0.72, -0.02, 0.86)));
      model.add(makeMesh(intakeGeo, white, side * 0.72, -0.02, 0.35));
      model.add(makeMesh(nozzleGeo, cyanGlow, side * 0.72, -0.02, 1.39));
    }

    var centerPodGeo = new THREE.CylinderGeometry(0.18, 0.23, 0.58, 6, 1);
    centerPodGeo.rotateX(Math.PI / 2);
    var centerNozzleGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.08, 6, 1);
    centerNozzleGeo.rotateX(Math.PI / 2);
    model.add(withShadow(makeMesh(centerPodGeo, navy, 0, 0.03, 1.45)));
    model.add(makeMesh(centerNozzleGeo, cyanGlow, 0, 0.03, 1.75));

    var flameMat = new THREE.MeshBasicMaterial({
      color: linearColor(0x4fe8ff),
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      fog: false
    });
    var flames = [];
    var flameDefs = [
      { x: -0.72, y: -0.02, z: 1.41, w: 0.72, len: 0.85 },
      { x: 0.72, y: -0.02, z: 1.41, w: 0.72, len: 0.85 },
      { x: 0, y: 0.03, z: 1.76, w: 0.95, len: 0.95 }
    ];
    for (var f = 0; f < flameDefs.length; f++) {
      var def = flameDefs[f];
      var flame = new THREE.Mesh(geo.flame, flameMat);
      flame.position.set(def.x, def.y, def.z);
      flame.scale.set(def.w, def.w, def.len);
      flame.renderOrder = 5;
      flame.frustumCulled = false;
      flame.userData.width = def.w;
      flame.userData.len = def.len;
      model.add(flame);
      flames.push(flame);
    }

    var glowLight = new THREE.PointLight(0x4bdcff, 0.55, 8, 2);
    glowLight.position.set(0, 0.3, 1.2);
    model.add(glowLight);

    var shieldGroup = new THREE.Group();
    shieldGroup.position.set(0, 0.03, 0.12);
    var bubbleGeo = new THREE.IcosahedronGeometry(2.0, 1);
    shieldGroup.add(new THREE.Mesh(bubbleGeo, new THREE.MeshBasicMaterial({
      color: linearColor(0x4fe8ff),
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false
    })));
    shieldGroup.add(new THREE.Mesh(bubbleGeo, new THREE.MeshBasicMaterial({
      color: linearColor(0x9af5ff),
      wireframe: true,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false
    })));
    shieldGroup.visible = false;
    ship.add(shieldGroup);

    var magnetGroup = new THREE.Group();
    magnetGroup.position.set(0, 0.03, 0.12);
    var orbitGeo = new THREE.TorusGeometry(2.05, 0.05, 4, 28);
    var magnetMat = new THREE.MeshBasicMaterial({
      color: linearColor(0xd38aff),
      transparent: true,
      opacity: 0.84,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false
    });
    var magnetRingA = new THREE.Mesh(orbitGeo, magnetMat);
    magnetRingA.rotation.x = Math.PI / 2;
    var magnetRingB = new THREE.Mesh(orbitGeo, magnetMat);
    magnetRingB.rotation.x = 0.4;
    magnetRingB.scale.setScalar(0.96);
    magnetGroup.add(magnetRingA, magnetRingB);
    magnetGroup.visible = false;
    ship.add(magnetGroup);

    var boostGroup = new THREE.Group();
    boostGroup.position.set(0, -0.26, 0.12);
    var boostRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.9, 0.05, 4, 22),
      new THREE.MeshBasicMaterial({
        color: linearColor(0xffb648),
        transparent: true,
        opacity: 0.86,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        fog: false
      })
    );
    boostRing.rotation.x = Math.PI / 2;
    boostGroup.add(boostRing);
    boostGroup.visible = false;
    ship.add(boostGroup);

    scene.add(root);

    player = {
      root: root,
      ship: ship,
      modelGroup: model,
      flames: flames,
      flameMat: flameMat,
      flameBoosting: null,
      shieldGroup: shieldGroup,
      magnetGroup: magnetGroup,
      magnetRingA: magnetRingA,
      magnetRingB: magnetRingB,
      boostGroup: boostGroup
    };
  }

  function setFlameColor(boosting) {
    if (player.flameBoosting === boosting) return;
    player.flameBoosting = boosting;
    player.flameMat.color.copy(linearColor(boosting ? 0xffb347 : 0x4fe8ff));
  }

  function animateFlames(time, factor, boosting) {
    var flick = 0.86 + Math.sin(time * 42) * 0.1 + Math.sin(time * 27 + 1.7) * 0.07;
    var lengthScale = (boosting ? 1.75 : 1) * flick * factor;
    for (var i = 0; i < player.flames.length; i++) {
      var flame = player.flames[i];
      flame.scale.set(flame.userData.width, flame.userData.width, flame.userData.len * lengthScale);
    }
  }

  function resetPlayerPose() {
    player.root.position.set(0, 0, 0);
    player.ship.visible = true;
    player.ship.position.set(0, BASE_Y, 0.15);
    player.ship.rotation.set(0, 0, 0);
    player.modelGroup.rotation.set(0, 0, 0);
    player.ship.scale.set(1, 1, 1);
    player.shieldGroup.visible = false;
    player.magnetGroup.visible = false;
    player.boostGroup.visible = false;
    setFlameColor(false);
  }

  /* ------------------------------------------------------------------------
     星区实例化与回收
     ------------------------------------------------------------------------ */

  function buildStarBody(body, record) {
    var skin = STAR_SKINS[body.palette] || STAR_SKINS.sun;
    var group = new THREE.Group();
    var mesh = createPlanetMesh(body.radius, skin, record.disposeList, 3);
    mesh.material.emissiveIntensity = 1.2;
    mesh.material.fog = false;
    mesh.material.needsUpdate = true;
    mesh.rotation.set(0.2, (body.s * 0.37) % TAU, 0.1);
    group.add(mesh);

    var coronaMaterial = new THREE.SpriteMaterial({
      map: tex.softGlow,
      color: linearColor(skin.glow),
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false
    });
    record.disposeList.push(coronaMaterial);
    var corona = new THREE.Sprite(coronaMaterial);
    var coronaSize = body.corona || body.radius * 6.5;
    corona.scale.set(coronaSize, coronaSize, 1);
    group.add(corona);

    var disk = null;
    if (body.disk) {
      var diskRadius = body.diskRadius || body.radius * 2.5;
      var diskGeometry = new THREE.RingGeometry(body.radius * 1.35, diskRadius, 64, 1);
      diskGeometry.rotateX(-Math.PI / 2 + (body.diskTilt || 0.3));
      var diskMaterial = new THREE.MeshBasicMaterial({
        color: linearColor(skin.ring),
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        fog: false
      });
      disk = new THREE.Mesh(diskGeometry, diskMaterial);
      disk.renderOrder = 2;
      group.add(disk);
      record.disposeList.push(diskGeometry, diskMaterial);
    }

    scene.add(group);
    record.roots.push(group);
    record.visuals.push({
      kind: 'star',
      obj: group,
      s: body.s,
      x: body.x,
      y: body.y,
      mesh: mesh,
      corona: corona,
      coronaSize: coronaSize,
      disk: disk,
      spin: 0.05 + (body.s % 0.07),
      phase: body.s * 0.013
    });
  }

  function buildPlanetBody(body, record) {
    var visual = buildPlanetVisual(body.radius, skinById(body.skin), {
      ringChance: body.ring ? 1 : 0,
      moon: !!body.moon
    });
    scene.add(visual.group);
    record.roots.push(visual.group);
    for (var i = 0; i < visual.disposeList.length; i++) {
      record.disposeList.push(visual.disposeList[i]);
    }
    record.visuals.push({
      kind: 'planet',
      obj: visual.group,
      s: body.s,
      x: body.x,
      y: body.y,
      spinners: visual.spinners
    });
  }

  function buildRingPlanetBody(body, record) {
    var visual = buildPlanetVisual(body.radius, skinById(body.skin), {
      ringChance: 0,
      moon: !!body.moon
    });
    scene.add(visual.group);
    record.roots.push(visual.group);
    for (var i = 0; i < visual.disposeList.length; i++) {
      record.disposeList.push(visual.disposeList[i]);
    }
    record.visuals.push({
      kind: 'planet',
      obj: visual.group,
      s: body.s,
      x: body.x,
      y: body.y,
      spinners: visual.spinners
    });

    var ringInstances = body.ring && body.ring.instances ? body.ring.instances : [];
    if (!ringInstances.length) return;

    var mesh = new THREE.InstancedMesh(geo.ringSegment, mat.ringIce, ringInstances.length);
    mesh.frustumCulled = false;
    for (var r = 0; r < ringInstances.length; r++) {
      var inst = ringInstances[r];
      var cosT = Math.cos(inst.theta);
      var sinT = Math.sin(inst.theta);
      var sinTilt = Math.sin(inst.tilt);
      var cosTilt = Math.cos(inst.tilt);

      var radial = tmpV1.set(cosT, sinT * sinTilt, -sinT * cosTilt).normalize();
      var tangent = tmpV2.set(-sinT, cosT * sinTilt, -cosT * cosTilt).normalize();
      var normal = tmpV3.crossVectors(tangent, radial).normalize();
      tmpMat4.makeBasis(tangent, radial, normal);
      tmpObj.position.set(
        radial.x * inst.radius,
        radial.y * inst.radius,
        radial.z * inst.radius
      );
      tmpObj.quaternion.setFromRotationMatrix(tmpMat4);
      tmpObj.scale.set(inst.length, inst.width, inst.thickness);
      tmpObj.updateMatrix();
      mesh.setMatrixAt(r, tmpObj.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    visual.group.add(mesh);
  }

  function buildBeltBody(body, record) {
    var root = new THREE.Group();

    var hazeGeometry = new THREE.RingGeometry(body.inner, body.outer, 96, 1);
    hazeGeometry.rotateX(-Math.PI / 2 + body.tilt);
    var hazeMaterial = new THREE.MeshBasicMaterial({
      color: linearColor(0xffc879),
      transparent: true,
      opacity: 0.07,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: true
    });
    var haze = new THREE.Mesh(hazeGeometry, hazeMaterial);
    haze.renderOrder = 1;
    root.add(haze);

    var orbitRadius = (body.inner + body.outer) * 0.5;
    var orbitPoints = [];
    for (var i = 0; i < 96; i++) {
      var angle = (i / 96) * TAU;
      orbitPoints.push(new THREE.Vector3(Math.cos(angle) * orbitRadius, Math.sin(angle) * orbitRadius, 0));
    }
    var orbitGeometry = new THREE.BufferGeometry().setFromPoints(orbitPoints);
    orbitGeometry.rotateX(-Math.PI / 2 + body.tilt);
    var orbitMaterial = new THREE.LineBasicMaterial({
      color: linearColor(0xffd89b),
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: true
    });
    root.add(new THREE.LineLoop(orbitGeometry, orbitMaterial));
    record.disposeList.push(hazeGeometry, hazeMaterial, orbitGeometry, orbitMaterial);

    scene.add(root);
    record.roots.push(root);
    record.visuals.push({
      kind: 'static',
      obj: root,
      s: body.s,
      x: body.x,
      y: body.y
    });

    var instances = body.instances || [];
    if (!instances.length) return;

    var beltMesh = new THREE.InstancedMesh(geo.beltRock, mat.beltRock, instances.length);
    beltMesh.frustumCulled = false;
    var anchorOX = viewRouteX(body.s);
    var anchorOY = Patterns.routeY(body.s);
    for (var rockIndex = 0; rockIndex < instances.length; rockIndex++) {
      var rock = instances[rockIndex];
      tmpObj.position.set(rock.lx, rock.ly, rock.lz);
      tmpObj.quaternion.setFromEuler(new THREE.Euler(rock.rx, rock.ry, rock.rz));
      tmpObj.scale.set(rock.scale, rock.scale * 0.88, rock.scale * 0.94);
      tmpObj.updateMatrix();
      beltMesh.setMatrixAt(rockIndex, tmpObj.matrix);
      record.decorRocks.push({
        kind: 'rock',
        decor: true,
        dead: false,
        mesh: beltMesh,
        instanceIndex: rockIndex,
        anchorX: body.x,
        anchorY: body.y,
        anchorS: body.s,
        anchorOX: anchorOX,
        anchorOY: anchorOY,
        localX: rock.lx,
        localY: rock.ly,
        localZ: rock.lz,
        s: rock.s,
        radius: rock.radius
      });
    }
    beltMesh.instanceMatrix.needsUpdate = true;
    root.add(beltMesh);
  }

  function buildNebulaBody(body, record) {
    var map = tex.nebulaViolet;
    if (body.palette === 'cool') map = tex.nebulaCool;
    else if (body.palette === 'warm') map = tex.nebulaWarm;

    var material = new THREE.SpriteMaterial({
      map: map,
      transparent: true,
      opacity: body.opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false
    });
    record.disposeList.push(material);
    var sprite = new THREE.Sprite(material);
    sprite.scale.set(body.scale * 1.25, body.scale, 1);
    sprite.renderOrder = -2;
    scene.add(sprite);
    record.roots.push(sprite);
    record.visuals.push({
      kind: 'static',
      obj: sprite,
      s: body.s,
      x: body.x,
      y: body.y
    });
  }

  function buildGateBody(body, record) {
    var accent = parseAccentColor(body.accent, 0x6fe6ff);
    var group = new THREE.Group();
    group.rotation.order = 'YXZ';

    var frame = new THREE.Mesh(geo.gateMain, mat.gateFrame);
    frame.scale.setScalar(body.radius);
    group.add(frame);

    var glowMaterial = glowMat(accent, {
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var ring = new THREE.Mesh(geo.gateThin, glowMaterial);
    ring.scale.setScalar(body.radius * 1.03);
    group.add(ring);
    record.disposeList.push(glowMaterial);

    var arcGroup = new THREE.Group();
    var arcMaterial = glowMat(accent, {
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var arcA = new THREE.Mesh(geo.gateArc, arcMaterial);
    arcA.scale.setScalar(body.radius);
    var arcB = new THREE.Mesh(geo.gateArc, arcMaterial);
    arcB.scale.setScalar(body.radius);
    arcB.rotation.z = Math.PI;
    arcGroup.add(arcA, arcB);
    group.add(arcGroup);
    record.disposeList.push(arcMaterial);

    var glowSpriteMaterial = new THREE.SpriteMaterial({
      map: tex.softGlow,
      color: linearColor(accent),
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false
    });
    var halo = new THREE.Sprite(glowSpriteMaterial);
    halo.scale.setScalar(body.radius * 4.6);
    group.add(halo);
    record.disposeList.push(glowSpriteMaterial);

    scene.add(group);
    record.roots.push(group);
    record.visuals.push({
      kind: 'gate',
      obj: group,
      s: body.s,
      x: body.x,
      y: body.y,
      arcGroup: arcGroup,
      phase: body.s * 0.01
    });
  }

  function createHazardObject(hazard, record) {
    var group = new THREE.Group();
    var spinParts = null;
    var seed = Math.floor(hazard.phase * 10);

    if (hazard.kind === 'rock') {
      var rockGeos = [geo.rock, geo.rockIco, geo.rockOcta, geo.rockTetra];
      var rockMats;
      if (hazard.stream || hazard.belt) {
        rockMats = [mat.beltRock, mat.rockDark];
      } else if (hazard.tint === 'dark') {
        rockMats = [mat.rockDark, mat.meteorRock2];
      } else {
        rockMats = [mat.meteorRock, mat.meteorRock2];
      }
      var mainMesh = makeMesh(
        rockGeos[seed % rockGeos.length],
        rockMats[seed % rockMats.length]
      );
      mainMesh.scale.set(
        hazard.radius * 1.14,
        hazard.radius * 0.94,
        hazard.radius * 1.04
      );
      mainMesh.rotation.set(seed * 0.7, seed * 1.3, seed * 0.5);
      group.add(mainMesh);

      for (var i = 1; i <= 2; i++) {
        var chunk = makeMesh(
          rockGeos[(seed + i) % rockGeos.length],
          rockMats[(seed + i) % rockMats.length]
        );
        var chunkScale = hazard.radius * (0.38 + i * 0.08);
        chunk.scale.set(chunkScale, chunkScale * 0.9, chunkScale);
        chunk.position.set(
          Math.cos(seed + i * 2.1) * hazard.radius * 0.55,
          Math.sin(seed + i * 1.7) * hazard.radius * 0.42,
          (i - 1.5) * hazard.radius * 0.34
        );
        chunk.rotation.set(seed + i, seed * 0.7 + i, i * 1.2);
        group.add(chunk);
      }

      var rockGlow = new THREE.Sprite(mat.glowMeteor);
      rockGlow.scale.setScalar(hazard.radius * 3.1);
      group.add(rockGlow);
    } else if (hazard.kind === 'ice') {
      for (var s = 0; s < 3; s++) {
        var shard = makeMesh(
          geo.iceShard,
          s === 0 ? mat.iceCore : mat.iceShard
        );
        var shardScale = hazard.radius * (s === 0 ? 0.86 : 0.56);
        shard.scale.set(shardScale, shardScale * 1.25, shardScale);
        shard.position.set(
          (s - 1) * hazard.radius * 0.44,
          Math.sin(seed + s) * hazard.radius * 0.28,
          Math.cos(seed + s) * hazard.radius * 0.24
        );
        shard.rotation.set(seed + s * 0.8, seed * 0.5 + s, s * 0.9);
        group.add(shard);
      }
      var iceGlow = new THREE.Sprite(mat.iceGlowSprite);
      iceGlow.scale.setScalar(hazard.radius * 3.2);
      group.add(iceGlow);
    } else {
      var isCool = hazard.palette === 'ice';
      var coreMat = isCool ? mat.hazardCoreCool : mat.hazardCoreWarm;
      var spikeMat = isCool ? mat.hazardSpikeCool : mat.hazardSpikeWarm;
      var spikeGroup = new THREE.Group();

      var core = makeMesh(geo.rockIco, coreMat);
      core.scale.set(hazard.radius * 0.68, hazard.radius * 0.58, hazard.radius * 0.68);
      core.rotation.set(seed * 0.9, seed * 1.1, seed * 0.6);
      spikeGroup.add(core);

      var spikes = makeMesh(geo.hazardSpikes, spikeMat);
      spikes.scale.setScalar(hazard.radius);
      spikeGroup.add(spikes);

      spikeGroup.rotation.set(seed * 0.4, seed * 0.7, seed * 0.3);
      group.add(spikeGroup);
      spinParts = [spikeGroup];
    }

    scene.add(group);
    record.roots.push(group);

    return {
      data: hazard,
      kind: hazard.kind,
      obj: group,
      s: hazard.s,
      x: hazard.x,
      y: hazard.y,
      radius: hazard.radius,
      hp: hazard.hp,
      field: !!hazard.field,
      ox: viewRouteX(hazard.s),
      oy: Patterns.routeY(hazard.s),
      maxHp: hazard.hp || 1,
      dead: false,
      phase: hazard.phase,
      spinRate: (hazard.kind === 'rock' ? 0.42 : 0.28) * (0.7 + (hazard.phase % 0.6)),
      hitFlash: 0,
      tankCooldown: 0,
      spinParts: spinParts
    };
  }

  function createPickupObject(pickup, record) {
    var group = buildPowerup(pickup.ptype);
    group.visible = false;
    scene.add(group);
    record.roots.push(group);
    return {
      data: pickup,
      kind: 'power',
      ptype: pickup.ptype,
      obj: group,
      s: pickup.s,
      x: pickup.x,
      y: pickup.y,
      ox: viewRouteX(pickup.s),
      oy: Patterns.routeY(pickup.s),
      phase: pickup.phase,
      visible: false,
      dead: false
    };
  }

  function createSectorRecord(plan) {
    var record = {
      plan: plan,
      index: plan.index,
      roots: [],
      disposeList: [],
      visuals: [],
      hazards: [],
      decorRocks: [],
      fields: [],
      pickups: [],
      fieldRockMeshes: [],
      plasmaBeadBatches: [],
      fieldMinS: Infinity,
      fieldMaxS: -Infinity,
      gemMesh: null,
      announced: false
    };

    var plasmaBeadGroups = { sun: [], warm: [], cool: [] };
    for (var i = 0; i < plan.bodies.length; i++) {
      var body = plan.bodies[i];
      if (body.kind === 'star') buildStarBody(body, record);
      else if (body.kind === 'planet') buildPlanetBody(body, record);
      else if (body.kind === 'ringPlanet') buildRingPlanetBody(body, record);
      else if (body.kind === 'belt') buildBeltBody(body, record);
      else if (body.kind === 'nebula') buildNebulaBody(body, record);
      else if (body.kind === 'gate') buildGateBody(body, record);
      else if (body.kind === 'plasmaBead') {
        var beadKey = body.color === 'ember' ? 'warm' : (body.color === 'ice' ? 'cool' : 'sun');
        plasmaBeadGroups[beadKey].push(body);
      }
    }

    var beadKeys = ['sun', 'warm', 'cool'];
    var beadMaterials = {
      sun: mat.plasmaBeadSun,
      warm: mat.plasmaBeadWarm,
      cool: mat.plasmaBeadCool
    };
    for (var bk = 0; bk < beadKeys.length; bk++) {
      var beadKeyName = beadKeys[bk];
      var beadBodies = plasmaBeadGroups[beadKeyName];
      if (!beadBodies.length) continue;

      var beadMesh = new THREE.InstancedMesh(geo.glowQuad, beadMaterials[beadKeyName], beadBodies.length);
      beadMesh.frustumCulled = false;
      beadMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      var beadItems = [];
      var beadMinS = Infinity;
      var beadMaxS = -Infinity;
      for (var bi = 0; bi < beadBodies.length; bi++) {
        var beadBody = beadBodies[bi];
        beadMesh.setMatrixAt(bi, HIDDEN_MATRIX);
        beadItems.push({
          x: beadBody.x,
          y: beadBody.y,
          s: beadBody.s,
          ox: viewRouteX(beadBody.s),
          oy: Patterns.routeY(beadBody.s),
          size: beadBody.size * 2.05,
          phase: beadBody.phase
        });
        if (beadBody.s < beadMinS) beadMinS = beadBody.s;
        if (beadBody.s > beadMaxS) beadMaxS = beadBody.s;
      }
      beadMesh.instanceMatrix.needsUpdate = true;
      scene.add(beadMesh);
      record.roots.push(beadMesh);
      record.plasmaBeadBatches.push({
        mesh: beadMesh,
        items: beadItems,
        minS: beadMinS,
        maxS: beadMaxS
      });
    }

    for (var f = 0; f < plan.fields.length; f++) {
      var field = plan.fields[f];
      record.fields.push({
        centerS: field.centerS,
        sStart: field.sStart,
        sEnd: field.sEnd,
        rockCount: field.rockCount
      });
    }

    var fieldRockGeos = [geo.rock, geo.rockIco, geo.rockOcta, geo.rockTetra];
    var fieldRockMats;
    if (plan.theme === 'ringworld') fieldRockMats = [mat.rubbleIce, mat.beltRock];
    else if (plan.theme === 'binary' || plan.theme === 'corona') fieldRockMats = [mat.rubbleEmber, mat.meteorRock2];
    else fieldRockMats = [mat.beltRock, mat.rockDark];
    var fieldRockBuckets = {};

    for (var h = 0; h < plan.hazards.length; h++) {
      var planHazard = plan.hazards[h];
      if (!planHazard.field) {
        record.hazards.push(createHazardObject(planHazard, record));
        continue;
      }

      var seed = Math.floor(planHazard.phase * 10);
      var geoIndex = seed % fieldRockGeos.length;
      var matIndex = seed % fieldRockMats.length;
      var bucketKey = geoIndex + ':' + matIndex;
      var bucket = fieldRockBuckets[bucketKey];
      if (!bucket) {
        bucket = { geoIndex: geoIndex, matIndex: matIndex, items: [] };
        fieldRockBuckets[bucketKey] = bucket;
      }

      var rockHazard = {
        data: planHazard,
        kind: 'rock',
        obj: null,
        mesh: null,
        instanceIndex: -1,
        s: planHazard.s,
        x: planHazard.x,
        y: planHazard.y,
        ox: viewRouteX(planHazard.s),
        oy: Patterns.routeY(planHazard.s),
        radius: planHazard.radius,
        hp: planHazard.hp,
        field: true,
        instancedField: true,
        maxHp: planHazard.hp || 1,
        dead: false,
        phase: planHazard.phase,
        spinRate: 0,
        hitFlash: 0,
        tankCooldown: 0,
        spinParts: null,
        quaternion: new THREE.Quaternion().setFromEuler(
          new THREE.Euler(seed * 0.7, seed * 1.3, seed * 0.5)
        ),
        scaleX: planHazard.radius * 1.14,
        scaleY: planHazard.radius * 0.94,
        scaleZ: planHazard.radius * 1.04
      };
      bucket.items.push(rockHazard);
      record.hazards.push(rockHazard);
      if (rockHazard.s - rockHazard.radius < record.fieldMinS) {
        record.fieldMinS = rockHazard.s - rockHazard.radius;
      }
      if (rockHazard.s + rockHazard.radius > record.fieldMaxS) {
        record.fieldMaxS = rockHazard.s + rockHazard.radius;
      }
    }

    for (var bucketKey2 in fieldRockBuckets) {
      if (!Object.prototype.hasOwnProperty.call(fieldRockBuckets, bucketKey2)) continue;
      var rockBucket = fieldRockBuckets[bucketKey2];
      var fieldMesh = new THREE.InstancedMesh(
        fieldRockGeos[rockBucket.geoIndex],
        fieldRockMats[rockBucket.matIndex],
        rockBucket.items.length
      );
      fieldMesh.frustumCulled = false;
      for (var ri = 0; ri < rockBucket.items.length; ri++) {
        var rockItem = rockBucket.items[ri];
        rockItem.mesh = fieldMesh;
        rockItem.instanceIndex = ri;
        tmpObj.position.set(rockItem.x + rockItem.ox, rockItem.y + rockItem.oy, -rockItem.s);
        tmpObj.quaternion.copy(rockItem.quaternion);
        tmpObj.scale.set(rockItem.scaleX, rockItem.scaleY, rockItem.scaleZ);
        tmpObj.updateMatrix();
        fieldMesh.setMatrixAt(ri, tmpObj.matrix);
      }
      fieldMesh.instanceMatrix.needsUpdate = true;
      scene.add(fieldMesh);
      record.roots.push(fieldMesh);
      record.fieldRockMeshes.push(fieldMesh);
    }

    var gemCount = 0;
    for (var pc = 0; pc < plan.pickups.length; pc++) {
      if (plan.pickups[pc].kind === 'gem') gemCount++;
    }
    if (gemCount > 0) {
      var gemMesh = new THREE.InstancedMesh(geo.gem, mat.gem, gemCount);
      gemMesh.frustumCulled = false;
      gemMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (var gi = 0; gi < gemCount; gi++) gemMesh.setMatrixAt(gi, HIDDEN_MATRIX);
      gemMesh.instanceMatrix.needsUpdate = true;
      scene.add(gemMesh);
      record.roots.push(gemMesh);
      record.gemMesh = gemMesh;
    }

    var gemIndex = 0;
    for (var p = 0; p < plan.pickups.length; p++) {
      var planPickup = plan.pickups[p];
      if (planPickup.kind === 'gem') {
        record.pickups.push({
          data: planPickup,
          kind: 'gem',
          obj: null,
          mesh: record.gemMesh,
          instanceIndex: gemIndex++,
          s: planPickup.s,
          x: planPickup.x,
          y: planPickup.y,
          ox: viewRouteX(planPickup.s),
          oy: Patterns.routeY(planPickup.s),
          phase: planPickup.phase,
          spin: planPickup.phase,
          visible: false,
          dead: false
        });
      } else {
        record.pickups.push(createPickupObject(planPickup, record));
      }
    }

    for (var vi = 0; vi < record.visuals.length; vi++) {
      var visual = record.visuals[vi];
      visual.ox = viewRouteX(visual.s);
      visual.oy = Patterns.routeY(visual.s);
    }

    return record;
  }

  function disposeSectorRecord(record) {
    var i;
    for (i = 0; i < record.roots.length; i++) {
      var root = record.roots[i];
      if (root && root.parent) root.parent.remove(root);
    }
    for (i = 0; i < record.disposeList.length; i++) {
      var item = record.disposeList[i];
      if (item && item.dispose) item.dispose();
    }
  }

  function clearWorldSectors() {
    if (world.pendingFork) {
      disposeForkPreview(world.pendingFork);
      world.pendingFork = null;
    }
    for (var f = 0; f < world.retiringForks.length; f++) {
      disposeForkPreview(world.retiringForks[f]);
    }
    world.retiringForks.length = 0;
    world.forkTurn = null;
    for (var i = 0; i < world.records.length; i++) {
      disposeSectorRecord(world.records[i]);
    }
    world.records.length = 0;
    world.nextIndex = 0;
  }

  function clearEffects() {
    var i;
    for (i = 0; i < bursts.length; i++) {
      scene.remove(bursts[i].points);
      bursts[i].points.geometry.dispose();
      bursts[i].points.material.dispose();
    }
    bursts.length = 0;

    for (i = 0; i < shockwaves.length; i++) {
      scene.remove(shockwaves[i].mesh);
      shockwaves[i].mesh.material.dispose();
    }
    shockwaves.length = 0;

    for (i = 0; i < tracers.length; i++) {
      scene.remove(tracers[i].mesh);
      tracers[i].mesh.material.dispose();
    }
    tracers.length = 0;

    if (debrisBatches.length) {
      for (i = 0; i < debrisPieces.length; i++) {
        var debris = debrisPieces[i];
        var batch = debrisBatches[debris.batchIndex];
        batch.mesh.setMatrixAt(debris.instanceIndex, HIDDEN_MATRIX);
        batch.dirty = true;
        debris.active = false;
      }
      for (var db = 0; db < debrisBatches.length; db++) {
        var batchState = debrisBatches[db];
        batchState.active = 0;
        batchState.mesh.visible = false;
        if (batchState.dirty) {
          batchState.mesh.instanceMatrix.needsUpdate = true;
          batchState.dirty = false;
        }
      }
      debrisPieces.length = 0;
      debrisFree.length = 0;
      for (var dp = 0; dp < debrisPool.length; dp++) {
        debrisPool[dp].active = false;
        debrisFree.push(dp);
      }
    }
  }

  function planThemeName(plan) {
    return currentLang === 'en' ? plan.themeNameEn : plan.themeName;
  }

  function themeNameByKey(theme) {
    var info = Patterns.THEME_INFO[theme];
    if (!info) return '';
    return currentLang === 'en' ? info.nameEn : info.name;
  }

  function planSubtitle(plan) {
    return currentLang === 'en' ? plan.subtitleEn : plan.subtitle;
  }

  function syncSectors(distance, gameplay) {
    var horizon = distance + LOOKAHEAD + SECTOR_LOOKAHEAD;
    var guard = 0;

    while (guard < 4 && !world.pendingFork && world.nextIndex * Patterns.SECTOR_LENGTH < horizon) {
      guard++;
      var index = world.nextIndex;
      if (gameplay && Patterns.isForkSector(index, world.seed)) {
        var fork = Patterns.createForkSector(index, world.seed);
        world.pendingFork = fork;
        buildForkPreview(fork);
        refreshForkLabels(fork);
        world.nextIndex++;
        break;
      }

      var plan = Patterns.createSector(index, world.seed);
      var record = createSectorRecord(plan);
      world.records.push(record);
      world.nextIndex++;
    }

    while (world.records.length && world.records[0].plan.end < distance - 48) {
      disposeSectorRecord(world.records.shift());
    }
  }

  function setForkMaterialsOpacity(materials, factor) {
    for (var i = 0; i < materials.length; i++) {
      var item = materials[i];
      item.material.opacity = item.opacity * factor;
    }
  }

  function buildForkPortalVisual(side, accent, disposeList) {
    var portal = new THREE.Group();
    var ringMat = glowMat(accent, {
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var ring = makeMesh(geo.gateMain, ringMat);
    ring.scale.setScalar(FORK_PORTAL_SCALE);
    portal.add(ring);

    var innerMat = glowMat(accent, {
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var inner = makeMesh(geo.gateThin, innerMat);
    inner.scale.setScalar(FORK_PORTAL_SCALE + 0.04);
    portal.add(inner);

    var arc = makeMesh(geo.gateArc, ringMat);
    arc.scale.setScalar(FORK_PORTAL_SCALE);
    arc.rotation.z = side > 0 ? 0.4 : 2.45;
    portal.add(arc);

    var haloMat = new THREE.SpriteMaterial({
      map: tex.softGlow,
      color: linearColor(accent),
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false
    });
    var halo = new THREE.Sprite(haloMat);
    halo.scale.set(FORK_PORTAL_SCALE * 3.1, FORK_PORTAL_SCALE * 3.1, 1);
    portal.add(halo);

    disposeList.push(ringMat, innerMat, haloMat);
    return {
      group: portal,
      materials: [
        { material: ringMat, opacity: 0.92 },
        { material: innerMat, opacity: 0.36 },
        { material: haloMat, opacity: 0.22 }
      ]
    };
  }

  function buildForkBranchVisual(accent, disposeList) {
    var group = new THREE.Group();
    var dashMat = glowMat(accent, {
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var dashes = new THREE.InstancedMesh(geo.guideDash, dashMat, FORK_BRANCH_DASH_COUNT);
    dashes.frustumCulled = false;
    dashes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (var i = 0; i < FORK_BRANCH_DASH_COUNT; i++) {
      dashes.setMatrixAt(i, HIDDEN_MATRIX);
    }
    dashes.instanceMatrix.needsUpdate = true;
    group.add(dashes);

    var arrowMat = glowMat(accent, {
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    var arrowTs = [0.36, 0.65, 0.9];
    var arrows = [];
    for (var ai = 0; ai < arrowTs.length; ai++) {
      var arrow = makeMesh(geo.guideArrow, arrowMat);
      arrow.rotation.order = 'YXZ';
      arrow.scale.setScalar(0.92);
      group.add(arrow);
      arrows.push(arrow);
    }

    disposeList.push(dashMat, arrowMat);
    return {
      group: group,
      dashes: dashes,
      arrows: arrows,
      arrowTs: arrowTs,
      materials: [
        { material: dashMat, opacity: 0.82 },
        { material: arrowMat, opacity: 0.78 }
      ]
    };
  }

  function buildForkPreviewBody(plan, disposeList, accent) {
    var group = new THREE.Group();
    var theme = plan.theme;
    var ringBody = null;
    var starBody = null;
    for (var i = 0; i < plan.bodies.length; i++) {
      var body = plan.bodies[i];
      if (body.kind === 'ringPlanet' && !ringBody) ringBody = body;
      else if (body.kind === 'star' && !starBody) starBody = body;
    }

    if (theme === 'ringworld') {
      var skin = skinById((ringBody && ringBody.skin) || 'teal');
      group.add(createPlanetMesh(0.92, skin, disposeList, 2));
      var ringGeo = new THREE.RingGeometry(1.28, 1.78, 40, 1);
      var ringMat = new THREE.MeshBasicMaterial({
        color: linearColor(skin.ring),
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false
      });
      var ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.set(1.08, 0, 0.28);
      group.add(ring);
      disposeList.push(ringGeo, ringMat);
    } else if (theme === 'binary') {
      var ember = createPlanetMesh(0.56, STAR_SKINS.ember, disposeList, 2);
      ember.position.set(-0.6, 0.16, 0);
      group.add(ember);
      var ice = createPlanetMesh(0.5, STAR_SKINS.ice, disposeList, 2);
      ice.position.set(0.62, -0.12, 0.08);
      group.add(ice);
    } else {
      var palette = theme === 'belt' && starBody ? starBody.palette : 'sun';
      var starSkin = STAR_SKINS[palette] || STAR_SKINS.sun;
      var star = createPlanetMesh(theme === 'corona' ? 1.02 : 0.9, starSkin, disposeList, 2);
      star.material.emissiveIntensity = 1.15;
      group.add(star);
      if (theme === 'belt') {
        var beltGeo = new THREE.RingGeometry(1.2, 1.58, 36, 1);
        var beltMat = new THREE.MeshBasicMaterial({
          color: linearColor(starSkin.ring),
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false
        });
        var belt = new THREE.Mesh(beltGeo, beltMat);
        belt.rotation.x = 1.22;
        group.add(belt);
        disposeList.push(beltGeo, beltMat);
      }
    }

    var glowMatSprite = new THREE.SpriteMaterial({
      map: tex.softGlow,
      color: linearColor(accent),
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false
    });
    var glow = new THREE.Sprite(glowMatSprite);
    glow.scale.set(4.4, 4.4, 1);
    group.add(glow);
    disposeList.push(glowMatSprite);
    return group;
  }

  /**
   * 构建岔路预览。
   *
   * 分流门位于决策点前方，左右门与星球缩略图在航道横向拉开；分支
   * 指示线由 updateForkBranchVisual 按航道曲线逐帧计算，保证与主航道
   * 及弯道走向一致，而不是固定在旋转后的局部坐标中。
   */
  function buildForkPreview(fork) {
    var group = new THREE.Group();
    var disposeList = [];
    var sidesVisual = [];
    var sides = [
      { side: -1, plan: fork.left },
      { side: 1, plan: fork.right }
    ];
    for (var i = 0; i < sides.length; i++) {
      var side = sides[i].side;
      var plan = sides[i].plan;
      var accent = parseAccentColor(plan.accent, 0x7fe4ff);
      var portal = buildForkPortalVisual(side, accent, disposeList);
      group.add(portal.group);
      var model = buildForkPreviewBody(plan, disposeList, accent);
      model.scale.setScalar(FORK_PREVIEW_SCALE);
      group.add(model);
      var branch = buildForkBranchVisual(accent, disposeList);
      group.add(branch.group);
      sidesVisual.push({
        side: side,
        portal: portal.group,
        portalMaterials: portal.materials,
        model: model,
        branch: branch,
        labelPoint: new THREE.Vector3(),
        spin: side > 0 ? 0.62 : -0.5
      });
    }

    scene.add(group);
    fork.preview = {
      group: group,
      disposeList: disposeList,
      sides: sidesVisual,
      dummy: new THREE.Object3D(),
      resolvedSide: 0,
      resolveAge: 0
    };
  }

  function disposeForkPreview(fork) {
    if (!fork || !fork.preview) {
      hideForkOverlay();
      return;
    }
    var group = fork.preview.group;
    if (group && group.parent) group.parent.remove(group);
    for (var i = 0; i < fork.preview.disposeList.length; i++) {
      var item = fork.preview.disposeList[i];
      if (item && item.dispose) item.dispose();
    }
    fork.preview = null;
    hideForkOverlay();
  }

  function hideForkOverlay() {
    if (dom.forkLayer) dom.forkLayer.classList.add('is-hidden');
  }

  function refreshForkLabels(fork) {
    if (!fork || !dom.forkLayer) return;
    if (dom.forkLeftName) dom.forkLeftName.textContent = fork.left.name;
    if (dom.forkLeftTheme) dom.forkLeftTheme.textContent = planThemeName(fork.left);
    if (dom.forkRightName) dom.forkRightName.textContent = fork.right.name;
    if (dom.forkRightTheme) dom.forkRightTheme.textContent = planThemeName(fork.right);
    if (dom.forkLeft) dom.forkLeft.style.setProperty('--fork-color', fork.left.accent);
    if (dom.forkRight) dom.forkRight.style.setProperty('--fork-color', fork.right.accent);
  }

  function updateForkLabels(fork, visible) {
    if (!dom.forkLayer) return;
    if (!visible || !fork.preview) {
      dom.forkLayer.classList.add('is-hidden');
      return;
    }

    var width = window.innerWidth;
    var height = window.innerHeight;
    var items = [
      { element: dom.forkLeft, point: fork.preview.sides[0] ? fork.preview.sides[0].labelPoint : null },
      { element: dom.forkRight, point: fork.preview.sides[1] ? fork.preview.sides[1].labelPoint : null }
    ];
    var marginX = Math.min(78, width * 0.2);
    var minY = Math.max(118, height * 0.18);
    var maxY = Math.max(minY + 20, height - 120);
    var projected = [];

    for (var i = 0; i < items.length; i++) {
      var element = items[i].element;
      if (!element || !items[i].point) {
        projected.push({ valid: false });
        continue;
      }
      tmpV1.copy(items[i].point);
      tmpV1.project(camera);
      projected.push({
        valid: !(tmpV1.z > 1 || tmpV1.z < -1),
        x: (tmpV1.x * 0.5 + 0.5) * width,
        y: (-tmpV1.y * 0.5 + 0.5) * height
      });
    }

    var leftEl = items[0].element;
    var rightEl = items[1].element;
    if (!leftEl || !rightEl) return;
    var minSeparation = ((leftEl.offsetWidth || 112) + (rightEl.offsetWidth || 112)) * 0.5 + 14;
    var leftPx = projected[0].valid ? clamp(projected[0].x, marginX, width - marginX) : width * 0.24;
    var rightPx = projected[1].valid ? clamp(projected[1].x, marginX, width - marginX) : width * 0.76;
    var labelY = projected[0].valid
      ? clamp(projected[0].y, minY, maxY)
      : height * 0.32;

    if (!projected[0].valid || !projected[1].valid || rightPx - leftPx < minSeparation) {
      leftPx = width * 0.24;
      rightPx = width * 0.76;
      labelY = clamp(height * 0.32, minY, maxY);
    }

    leftEl.style.left = leftPx.toFixed(1) + 'px';
    leftEl.style.top = labelY.toFixed(1) + 'px';
    leftEl.style.opacity = '1';
    rightEl.style.left = rightPx.toFixed(1) + 'px';
    rightEl.style.top = labelY.toFixed(1) + 'px';
    rightEl.style.opacity = '1';
    dom.forkLayer.classList.remove('is-hidden');
  }

  function updateForkBranchVisual(visual, fork, p, pX, pY, portalS, startS, span) {
    if (!fork.preview) return;
    var dummy = fork.preview.dummy;
    var side = visual.side;
    var count = FORK_BRANCH_DASH_COUNT;

    for (var i = 0; i < count; i++) {
      var t = i / Math.max(1, count - 1);
      var smooth = smoothstep01(t);
      var s = startS + t * span;
      var spread = side * FORK_LANE_SPREAD * smooth;
      var spreadSlope = side * FORK_LANE_SPREAD * (6 * t * (1 - t)) / span;
      var slope = Patterns.routeXPrime(s) + spreadSlope;
      var dashScale = 0.72 + smooth * 0.58;
      dummy.position.set(
        spread + Patterns.routeX(s) - pX,
        BASE_Y + Patterns.routeY(s) - pY - 0.28,
        p - s
      );
      dummy.rotation.set(pathPitchAt(s), -Math.atan(slope), 0);
      dummy.scale.set(dashScale * 1.7, dashScale * 1.25, dashScale);
      dummy.updateMatrix();
      visual.branch.dashes.setMatrixAt(i, dummy.matrix);
    }
    visual.branch.dashes.instanceMatrix.needsUpdate = true;

    for (var a = 0; a < visual.branch.arrows.length; a++) {
      var tArrow = visual.branch.arrowTs[a];
      var arrowSmooth = smoothstep01(tArrow);
      var arrowS = startS + tArrow * span;
      var arrowSpread = side * FORK_LANE_SPREAD * arrowSmooth;
      var arrowSpreadSlope = side * FORK_LANE_SPREAD * (6 * tArrow * (1 - tArrow)) / span;
      var arrowSlope = Patterns.routeXPrime(arrowS) + arrowSpreadSlope;
      var arrow = visual.branch.arrows[a];
      arrow.position.set(
        arrowSpread + Patterns.routeX(arrowS) - pX,
        BASE_Y + Patterns.routeY(arrowS) - pY - 0.26,
        p - arrowS
      );
      arrow.rotation.set(pathPitchAt(arrowS), -Math.atan(arrowSlope), 0);
    }
  }

  /**
   * 每帧更新岔路预览的位置与退场状态。
   *
   * 做出选择后未选分支平滑淡出，星球缩略图收束消失；已选分流门继续
   * 随航道后退，直到完全落到相机后方才销毁，避免经过岔路时出现闪烁。
   */
  function updateForkPreview(fork, p, pX, pY, dt) {
    if (!fork || !fork.preview) return;
    var preview = fork.preview;
    var portalS = fork.decisionS + FORK_PORTAL_AHEAD;
    var startS = fork.decisionS - FORK_APPROACH_LEN;
    var span = FORK_APPROACH_LEN + FORK_PORTAL_AHEAD;
    var decisionZ = p - fork.decisionS;
    var visible = mode === 'playing' &&
      decisionZ >= -(LOOKAHEAD + 190) &&
      decisionZ <= FORK_PORTAL_AHEAD + FORK_RETIRE_MARGIN + 4;
    preview.group.visible = visible;
    if (!visible) {
      if (!preview.resolvedSide) hideForkOverlay();
      return;
    }

    var portalOX = Patterns.routeX(portalS);
    var portalOY = Patterns.routeY(portalS);
    var portalYaw = pathYawAt(portalS);
    var portalPitch = pathPitchAt(portalS);
    var baseZ = p - portalS;
    var resolved = preview.resolvedSide;
    if (resolved !== 0) preview.resolveAge += dt;
    var fade = 1 - smoothstep01(preview.resolveAge / 0.42);
    var modelScale = FORK_PREVIEW_SCALE * (1 - smoothstep01(preview.resolveAge / 0.36));

    for (var i = 0; i < preview.sides.length; i++) {
      var visual = preview.sides[i];
      var portalX = visual.side * FORK_LANE_SPREAD + portalOX - pX;
      var portalY = BASE_Y + portalOY - pY;
      visual.portal.position.set(portalX, portalY, baseZ);
      visual.portal.rotation.set(portalPitch, portalYaw, 0);

      var sideFade = (resolved === 0 || resolved === visual.side) ? 1 : fade;
      if (sideFade <= 0.01) {
        visual.portal.visible = false;
      } else {
        visual.portal.visible = true;
        setForkMaterialsOpacity(visual.portalMaterials, sideFade);
      }

      visual.model.position.set(portalX, portalY + 3.9, baseZ - 0.4);
      visual.model.rotation.y += dt * visual.spin;
      visual.model.scale.setScalar(Math.max(0.001, modelScale));
      visual.model.visible = modelScale > 0.015;
      visual.labelPoint.set(portalX, portalY + 6.7, baseZ - 0.4);

      var branchFade = (resolved === 0 || resolved === visual.side) ? 1 : fade;
      if (branchFade <= 0.01) {
        visual.branch.group.visible = false;
      } else {
        visual.branch.group.visible = true;
        setForkMaterialsOpacity(visual.branch.materials, branchFade);
        updateForkBranchVisual(visual, fork, p, pX, pY, portalS, startS, span);
      }
    }

    if (resolved === 0) updateForkLabels(fork, portalS - p <= 300);
    else hideForkOverlay();
  }

  function resolvePendingFork(p) {
    var fork = world.pendingFork;
    if (!fork || p < fork.decisionS) return false;

    var side = run && run.x < 0 ? 'left' : 'right';
    var sideSign = side === 'left' ? -1 : 1;
    var plan = side === 'left' ? fork.left : fork.right;
    if (run) {
      if (!run.forkHistory) run.forkHistory = [];
      run.forkHistory.push({
        index: fork.index,
        side: side,
        name: plan.name,
        leftName: fork.left.name,
        rightName: fork.right.name
      });
    }

    world.forkTurn = {
      decisionS: fork.decisionS,
      sign: sideSign,
      peak: FORK_TURN_PEAK,
      portalAhead: FORK_PORTAL_AHEAD,
      hold: FORK_TURN_HOLD,
      duration: FORK_TURN_END,
      fadeLength: Math.max(1, FORK_TURN_END - FORK_PORTAL_AHEAD - FORK_TURN_HOLD)
    };

    if (fork.preview) {
      fork.preview.resolvedSide = sideSign;
      fork.preview.resolveAge = 0;
      fork.retireS = fork.decisionS + FORK_PORTAL_AHEAD + FORK_RETIRE_MARGIN;
      world.retiringForks.push(fork);
    } else {
      disposeForkPreview(fork);
    }
    world.pendingFork = null;
    hideForkOverlay();

    var record = createSectorRecord(plan);
    record.forkChoice = side;
    record.announceS = fork.decisionS + FORK_PORTAL_AHEAD;
    record.intro = 0;
    record.introDuration = 0.9;
    world.records.push(record);
    syncSectors(p, true);
    return true;
  }

  /* ------------------------------------------------------------------------
     星区对象更新与碰撞
     ------------------------------------------------------------------------ */

  function onEnterSector(record) {
    if (!run) return;
    var sectorName = record.plan.name;
    var themeName = planThemeName(record.plan);
    run.sectorIndex = record.plan.index;
    run.sectorName = sectorName;
    run.sectorThemeKey = record.plan.theme;
    run.sectorThemeName = themeName;
    if (dom.sectorName) {
      dom.sectorName.textContent = sectorName;
      dom.sectorName.title = themeName;
    }
    soundsWarp();
    recordSectorHistory(record);
    var title = sectorName + ' · ' + themeName;
    if (record.plan.branchSide) {
      title += ' · ' + t(record.plan.branchSide === 'left' ? 'fork.leftShort' : 'fork.rightShort');
    }
    toast(title, planSubtitle(record.plan), record.plan.accent, 'orbit');
  }

  function soundsWarp() {
    if (sound && typeof sound.warp === 'function') sound.warp();
  }

  function tryHazardCollision(hazard, hz, prevP) {
    if (!run || hazard.dead || hazard.tankCooldown > 0) return true;

    var hzPrev = prevP - hazard.s;
    var sumRadius = PLAYER_RADIUS + hazard.radius;
    var near = hz > -sumRadius && hz < sumRadius;
    var crossed = hzPrev <= 0 && hz >= 0;
    if (!near && !crossed) return true;

    var dx = run.x - hazard.x;
    var dy = run.y - hazard.y;
    if (dx * dx + dy * dy >= sumRadius * sumRadius) return true;
    return handleHazardCollision(hazard);
  }

  function updateWorld(p, prevP, dt, time, playing) {
    var pX = viewRouteX(p);
    var pY = Patterns.routeY(p);

    if (world.pendingFork) {
      updateForkPreview(world.pendingFork, p, pX, pY, dt);
    }
    for (var rf = world.retiringForks.length - 1; rf >= 0; rf--) {
      var retiringFork = world.retiringForks[rf];
      updateForkPreview(retiringFork, p, pX, pY, dt);
      if (p >= retiringFork.retireS) {
        disposeForkPreview(retiringFork);
        world.retiringForks.splice(rf, 1);
      }
    }

    for (var r = 0; r < world.records.length; r++) {
      var record = world.records[r];
      var plan = record.plan;

      if (plan.end < p - 60) continue;

      var announceAt = record.announceS === undefined
        ? plan.start + Patterns.GATE_OFFSET
        : record.announceS;
      if (playing && !record.announced && p >= announceAt) {
        record.announced = true;
        onEnterSector(record);
      }

      if (record.intro !== undefined && record.intro < record.introDuration) {
        record.intro += dt;
        var introScale = smoothstep01(record.intro / record.introDuration);
        for (var iv = 0; iv < record.visuals.length; iv++) {
          var introVisual = record.visuals[iv];
          if (introVisual.kind === 'star' || introVisual.kind === 'planet') {
            introVisual.obj.scale.setScalar(introScale);
          }
        }
      }

      if (record.fieldRockMeshes.length) {
        var fieldVisible = record.fieldMaxS >= p - 42 &&
          record.fieldMinS <= p + LOOKAHEAD + 160;
        for (var fm = 0; fm < record.fieldRockMeshes.length; fm++) {
          var fieldMesh = record.fieldRockMeshes[fm];
          fieldMesh.visible = fieldVisible;
          if (fieldVisible) fieldMesh.position.set(-pX, -pY, p);
        }
      }

      if (record.plasmaBeadBatches.length) {
        for (var pb = 0; pb < record.plasmaBeadBatches.length; pb++) {
          var beadBatch = record.plasmaBeadBatches[pb];
          var beadVisible = beadBatch.maxS >= p - 60 &&
            beadBatch.minS <= p + LOOKAHEAD + 170;
          beadBatch.mesh.visible = beadVisible;
          if (!beadVisible) continue;

          beadBatch.mesh.position.set(-pX, -pY, p);
          for (var bi = 0; bi < beadBatch.items.length; bi++) {
            var bead = beadBatch.items[bi];
            var beadPulse = 1 + Math.sin(time * 2.6 + bead.phase) * 0.12;
            var beadScale = bead.size * beadPulse;
            tmpObj.position.set(bead.x + bead.ox, bead.y + bead.oy, -bead.s);
            tmpObj.quaternion.copy(camera.quaternion);
            tmpObj.scale.set(beadScale, beadScale, beadScale);
            tmpObj.updateMatrix();
            beadBatch.mesh.setMatrixAt(bi, tmpObj.matrix);
          }
          beadBatch.mesh.instanceMatrix.needsUpdate = true;
        }
      }

      var i;

      for (i = 0; i < record.visuals.length; i++) {
        var visual = record.visuals[i];
        var vz = p - visual.s;

        if (vz > 95 || vz < -LOOKAHEAD - 170) {
          visual.obj.visible = false;
          continue;
        }
        visual.obj.visible = true;
        visual.obj.position.set(
          visual.x + visual.ox - pX,
          visual.y + visual.oy - pY,
          vz
        );

        if (visual.kind === 'star') {
          visual.mesh.rotation.y += dt * visual.spin;
          var pulse = 1 + Math.sin(time * 1.35 + visual.phase) * 0.055;
          visual.corona.scale.set(visual.coronaSize * pulse, visual.coronaSize * pulse, 1);
          if (visual.disk) visual.disk.rotation.y += dt * 0.1;
        } else if (visual.kind === 'planet') {
          for (var sp = 0; sp < visual.spinners.length; sp++) {
            var spinner = visual.spinners[sp];
            spinner.mesh.rotation.y += dt * spinner.spin;
          }
        } else if (visual.kind === 'gate') {
          visual.obj.rotation.y = pathYawAt(visual.s);
          visual.obj.rotation.x = pathPitchAt(visual.s);
          visual.arcGroup.rotation.z += dt * 0.32;
          var gatePulse = 1 + Math.sin(time * 2.2 + visual.phase) * 0.03;
          visual.arcGroup.scale.setScalar(gatePulse);
        }
      }

      for (i = 0; i < record.hazards.length; i++) {
        var hazard = record.hazards[i];
        if (hazard.dead) continue;

        var hz = p - hazard.s;
        if (hz > 42 || hz < -LOOKAHEAD - 160) {
          if (!hazard.instancedField) hazard.obj.visible = false;
          continue;
        }
        if (hazard.instancedField) {
          if (playing && !tryHazardCollision(hazard, hz, prevP)) return;
          continue;
        }

        hazard.obj.visible = true;
        hazard.obj.position.set(
          hazard.x + hazard.ox - pX,
          hazard.y + hazard.oy - pY,
          hz
        );

        if (hazard.kind === 'plasma') {
          var plasmaScale = 1 + Math.sin(time * 3.3 + hazard.phase) * 0.055 + hazard.hitFlash * 0.16;
          hazard.obj.scale.setScalar(plasmaScale);
          if (hazard.spinParts) {
            for (var partIndex = 0; partIndex < hazard.spinParts.length; partIndex++) {
              hazard.spinParts[partIndex].rotation.y += dt * 0.85;
              hazard.spinParts[partIndex].rotation.x += dt * 0.32;
            }
          }
        } else {
          hazard.obj.rotation.y += dt * hazard.spinRate;
          hazard.obj.rotation.x += dt * hazard.spinRate * 0.35;
          if (hazard.hitFlash > 0) {
            var flashScale = 1 + hazard.hitFlash * 0.14;
            hazard.obj.scale.setScalar(flashScale);
          }
        }

        if (hazard.hitFlash > 0) {
          hazard.hitFlash = Math.max(0, hazard.hitFlash - dt * 5.5);
        }
        if (hazard.tankCooldown > 0) {
          hazard.tankCooldown = Math.max(0, hazard.tankCooldown - dt);
        }

        if (playing && !tryHazardCollision(hazard, hz, prevP)) {
          return;
        }
      }

      var gemDirty = false;
      if (record.gemMesh) {
        record.gemMesh.position.set(-pX, -pY, p);
      }

      for (i = 0; i < record.pickups.length; i++) {
        var pickup = record.pickups[i];
        if (pickup.dead) {
          if (pickup.mesh) {
            if (pickup.visible) {
              pickup.mesh.setMatrixAt(pickup.instanceIndex, HIDDEN_MATRIX);
              gemDirty = true;
            }
          } else if (pickup.obj) {
            pickup.obj.visible = false;
          }
          pickup.visible = false;
          continue;
        }

        var pz = p - pickup.s;
        if (pz > 34 || pz < -LOOKAHEAD - 160) {
          if (pickup.mesh) {
            if (pickup.visible) {
              pickup.mesh.setMatrixAt(pickup.instanceIndex, HIDDEN_MATRIX);
              gemDirty = true;
            }
          } else if (pickup.obj) {
            pickup.obj.visible = false;
          }
          pickup.visible = false;
          continue;
        }
        pickup.visible = true;

        if (playing && run.magnetTime > 0) {
          var ahead = pickup.s - p;
          if (ahead > -4 && ahead < MAGNET_REARRANGE_RANGE) {
            var laneX = clamp(
              run.x + Math.sin(ahead * 0.24 + pickup.phase) * 0.18,
              -Patterns.CORRIDOR.halfW + 0.65,
              Patterns.CORRIDOR.halfW - 0.65
            );
            var laneY = clamp(
              run.y + Math.cos(ahead * 0.21 + pickup.phase) * 0.14,
              BASE_Y - Patterns.CORRIDOR.halfH + 0.7,
              BASE_Y + Patterns.CORRIDOR.halfH - 0.7
            );
            var align = 1 - Math.exp(-dt * 7.5);
            pickup.x += (laneX - pickup.x) * align;
            pickup.y += (laneY - pickup.y) * align;
          }
        }

        var bob = Math.sin(time * 3.1 + pickup.phase) * 0.13;
        if (pickup.mesh) {
          pickup.spin += dt * 2.5;
          tmpObj.position.set(
            pickup.x + pickup.ox,
            pickup.y + pickup.oy + bob,
            -pickup.s
          );
          tmpObj.rotation.set(0, pickup.spin, 0);
          tmpObj.scale.set(1, 1, 1);
          tmpObj.updateMatrix();
          pickup.mesh.setMatrixAt(pickup.instanceIndex, tmpObj.matrix);
          gemDirty = true;
        } else {
          pickup.obj.visible = true;
          pickup.obj.position.set(
            pickup.x + pickup.ox - pX,
            pickup.y + pickup.oy + bob - pY,
            pz
          );
          pickup.obj.rotation.y += dt * 1.7;
        }

        if (playing) {
          var pzPrev = prevP - pickup.s;
          var collectRadius = pickup.kind === 'gem' ? GEM_COLLECT_RADIUS : POWER_COLLECT_RADIUS;
          var pNear = pz > -collectRadius && pz < collectRadius;
          var pCrossed = pzPrev <= 0 && pz >= 0;
          if (pNear || pCrossed) {
            var pdx = run.x - pickup.x;
            var pdy = run.y - pickup.y;
            if (pdx * pdx + pdy * pdy < collectRadius * collectRadius) {
              collectPickup(pickup, p, pX, pY);
            }
          }
        }
      }

      if (gemDirty && record.gemMesh) {
        record.gemMesh.instanceMatrix.needsUpdate = true;
      }
    }

    if (world.forkTurn && p > world.forkTurn.decisionS + world.forkTurn.duration + 120) {
      world.forkTurn = null;
    }
  }

  function handleHazardCollision(hazard) {
    var tanking = run.boostTime > 0 || run.shieldTime > 0;

    if (!tanking) {
      crash();
      return false;
    }

    if (hazard.kind === 'plasma') {
      hazard.tankCooldown = 0.55;
      var wp = worldPositionOf(hazard.x, hazard.y, hazard.s);
      spawnBurst(wp.x, wp.y, wp.z, 0xffd6a0, 12, 6, 0.18, 0, 0.38);
      spawnShockwave(wp.x, wp.y, wp.z, 0xffca85, 1.8);
      if (run.shieldTime > 0) sound.shieldHit();
      else sound.boostCrash();
      shake = Math.max(shake, 0.18);
      return true;
    }

    destroyHazard(hazard, run.shieldTime > 0 ? 'shield' : 'boost');
    return true;
  }

  function collectPickup(pickup, p, pX, pY) {
    pickup.dead = true;
    if (pickup.mesh) {
      pickup.mesh.setMatrixAt(pickup.instanceIndex, HIDDEN_MATRIX);
      pickup.mesh.instanceMatrix.needsUpdate = true;
    } else if (pickup.obj) {
      pickup.obj.visible = false;
    }
    pickup.visible = false;

    var wx = pickup.x + pickup.ox - pX;
    var wy = pickup.y + pickup.oy - pY;
    var wz = clamp(p - pickup.s, -2.0, 2.0);

    if (pickup.kind === 'gem') {
      collectGem(pickup, wx, wy, wz);
    } else {
      activatePowerup(pickup.ptype, wx, wy, wz);
    }
  }

  function worldPositionOf(x, y, s) {
    var p = run ? run.distance : menu.dist;
    return {
      x: x + viewRouteX(s) - viewRouteX(p),
      y: y + Patterns.routeY(s) - Patterns.routeY(p),
      z: p - s
    };
  }

  function decorRockWorldPosition(decor, p) {
    var pX = viewRouteX(p);
    var pY = Patterns.routeY(p);
    return {
      x: decor.anchorX + decor.localX + decor.anchorOX - pX,
      y: decor.anchorY + decor.localY + decor.anchorOY - pY,
      z: p - decor.anchorS + decor.localZ
    };
  }

  /* ------------------------------------------------------------------------
     玩家物理与菜单展示
     ------------------------------------------------------------------------ */

  function getInputX() {
    var value = (keyState.right ? 1 : 0) - (keyState.left ? 1 : 0) + touchInput.x;
    return clamp(value, -1, 1);
  }

  function getInputY() {
    var value = (keyState.up ? 1 : 0) - (keyState.down ? 1 : 0) + touchInput.y;
    return clamp(value, -1, 1);
  }

  function updatePlayer(dt, time) {
    var targetVx = getInputX() * MOVE_X_SPEED;
    var targetVy = getInputY() * MOVE_Y_SPEED;

    run.vx = damp(run.vx, targetVx, targetVx !== 0 ? 11 : 7.5, dt);
    run.vy = damp(run.vy, targetVy, targetVy !== 0 ? 11 : 7.5, dt);
    run.x = clamp(run.x + run.vx * dt, -BOUND_X, BOUND_X);
    run.y = clamp(run.y + run.vy * dt, BOUND_Y_MIN, BOUND_Y_MAX);

    if (run.x <= -BOUND_X || run.x >= BOUND_X) run.vx *= 0.2;
    if (run.y <= BOUND_Y_MIN || run.y >= BOUND_Y_MAX) run.vy *= 0.2;
    if (run.fireCooldown > 0) run.fireCooldown = Math.max(0, run.fireCooldown - dt);

    var p = run.distance;
    var pathYaw = pathYawAt(p);
    var pathPitch = pathPitchAt(p);
    var pathBank = clamp(-viewRouteXPrime(p) * 0.42, -0.32, 0.32);
    var ship = player.ship;

    player.root.position.set(run.x, 0, 0);
    ship.position.set(0, run.y + Math.sin(time * 2.1) * 0.025, 0.15);

    var targetYaw = pathYaw + clamp(-run.vx * 0.024, -0.24, 0.24);
    var targetPitch = pathPitch + clamp(run.vy * 0.03, -0.22, 0.22) + 0.02;
    var targetBank = pathBank + clamp(-run.vx * 0.055, -0.42, 0.42);
    ship.rotation.y = damp(ship.rotation.y, targetYaw, 10, dt);
    ship.rotation.x = damp(ship.rotation.x, targetPitch, 10, dt);
    player.modelGroup.rotation.z = damp(player.modelGroup.rotation.z, targetBank, 8, dt);

    var boosting = run.boostTime > 0;
    setFlameColor(boosting);
    animateFlames(time, boosting ? 1.05 : 1, boosting);

    player.shieldGroup.visible = run.shieldTime > 0;
    if (run.shieldTime > 0) {
      player.shieldGroup.rotation.y += dt * 0.7;
      player.shieldGroup.rotation.x = Math.sin(time * 1.3) * 0.2;
      var shieldScale = 1 + Math.sin(time * 5) * 0.025;
      player.shieldGroup.scale.set(shieldScale, shieldScale * 0.86, shieldScale);
    }

    player.magnetGroup.visible = run.magnetTime > 0;
    if (run.magnetTime > 0) {
      player.magnetGroup.rotation.y += dt * 2.4;
      player.magnetRingA.rotation.z += dt * 1.7;
      player.magnetRingB.rotation.z -= dt * 1.4;
    }

    player.boostGroup.visible = boosting;
    if (boosting) {
      player.boostGroup.rotation.y += dt * 4.5;
      var boostScale = 1 + Math.sin(time * 14) * 0.06;
      player.boostGroup.scale.set(boostScale, boostScale, boostScale);
    }
  }

  function updateMenu(dt, time) {
    menu.time = time;
    var dz = MENU_SPEED * dt;
    var prevP = menu.dist;
    menu.dist += dz;

    updateGuideLines(dz);
    scrollDust(dz);
    syncSectors(menu.dist, false);
    updateWorld(menu.dist, prevP, dt, time, false);

    var p = menu.dist;
    var targetX = Math.sin(time * 0.42) * 1.35;
    var targetY = BASE_Y + Math.sin(time * 0.31 + 1.1) * 0.7;
    var prevX = menu.x;
    menu.x = damp(menu.x, targetX, 2.2, dt);
    menu.y = damp(menu.y, targetY, 2.0, dt);
    var vx = (menu.x - prevX) / Math.max(dt, 0.001);

    var pathYaw = pathYawAt(p);
    var pathPitch = pathPitchAt(p);
    var pathBank = clamp(-viewRouteXPrime(p) * 0.42, -0.32, 0.32);

    player.root.position.set(menu.x, 0, 0);
    player.ship.visible = true;
    player.ship.scale.set(1, 1, 1);
    player.ship.position.set(0, menu.y + Math.sin(time * 1.8) * 0.04, 0.15);
    player.ship.rotation.y = damp(
      player.ship.rotation.y,
      pathYaw + clamp(-vx * 0.025, -0.2, 0.2),
      4,
      dt
    );
    player.ship.rotation.x = damp(
      player.ship.rotation.x,
      pathPitch + Math.sin(time * 1.1) * 0.02,
      4,
      dt
    );
    player.modelGroup.rotation.z = damp(
      player.modelGroup.rotation.z,
      pathBank + clamp(-vx * 0.05, -0.34, 0.34),
      5,
      dt
    );

    player.shieldGroup.visible = false;
    player.magnetGroup.visible = false;
    player.boostGroup.visible = false;
    setFlameColor(false);
    animateFlames(time, 0.85, false);
  }

  function resetMenuState() {
    menu.x = 0;
    menu.y = BASE_Y;
    menu.dist = 0;
    menu.time = 0;
    resetPlayerPose();
    updateGuideLines(0, true);
  }

  /* ------------------------------------------------------------------------
     开火、道具与碰撞结果
     ------------------------------------------------------------------------ */

  function fireCannons() {
    if (mode !== 'playing' || !run || run.fireCooldown > 0) return;

    run.fireCooldown = CANNON_COOLDOWN;
    markHintUsed();
    sound.cannon();
    if (dom.fireBtn) dom.fireBtn.classList.add('is-firing');
    window.setTimeout(function () {
      if (dom.fireBtn) dom.fireBtn.classList.remove('is-firing');
    }, 130);

    var p = run.distance;
    var target = findCannonTarget(p);
    var targetX;
    var targetY;
    var targetZ;

    if (target) {
      if (target.decor) {
        var decorTarget = decorRockWorldPosition(target, p);
        targetX = decorTarget.x;
        targetY = decorTarget.y;
        targetZ = decorTarget.z;
      } else {
        targetX = target.x + target.ox - viewRouteX(p);
        targetY = target.y + Patterns.routeY(target.s) - Patterns.routeY(p);
        targetZ = p - target.s;
      }
    } else {
      var reach = p + CANNON_RANGE;
      targetX = run.x + viewRouteX(reach) - viewRouteX(p);
      targetY = run.y + Patterns.routeY(reach) - Patterns.routeY(p);
      targetZ = -CANNON_RANGE;
    }

    spawnTracer(run.x - 0.8, run.y + 0.135, -0.82, targetX, targetY, targetZ);
    spawnTracer(run.x + 0.8, run.y + 0.135, -0.82, targetX, targetY, targetZ);
    spawnBurst(run.x - 0.8, run.y + 0.135, -0.88, 0x8ff3ff, 3, 2.8, 0.12, 0, 0.2);
    spawnBurst(run.x + 0.8, run.y + 0.135, -0.88, 0x8ff3ff, 3, 2.8, 0.12, 0, 0.2);
    shake = Math.max(shake, target ? 0.06 : 0.025);

    if (!target) return;

    if (target.kind === 'plasma') {
      var wp = worldPositionOf(target.x, target.y, target.s);
      target.hitFlash = 1;
      spawnBurst(wp.x, wp.y, wp.z, 0xffe6b0, 9, 6.5, 0.15, 0, 0.34);
      spawnBurst(wp.x, wp.y, wp.z, 0xff8f4a, 7, 5, 0.18, 0, 0.4);
      spawnShockwave(wp.x, wp.y, wp.z, 0xffe6b0, 1.7);
      sound.armorPing();
      if (run.time - (run.lastImmuneHint || -10) > 0.9) {
        run.lastImmuneHint = run.time;
        spawnFloatingScore(wp.x, wp.y + 1.1, wp.z, t('toast.plasmaImmune'), '#ffb784');
      }
      return;
    }

    destroyHazard(target, 'cannon');
  }

  /**
   * 在航道局部坐标系内选择航道障碍目标。
   *
   * 航道本身会弯曲，若按世界坐标比较横向距离，远处同航道的岩石会被
   * 误判到侧面。这里直接使用与碰撞检测一致的航道坐标，并按优先级锁定：
   *   1. 位于当前碰撞带内的最近障碍，保证不放过正前方的致命威胁；
   *   2. 正前方锥形区内的障碍，按偏轴比例排序，正前方优先于近处侧方；
   *   3. 碎星群补位目标，仅在正前方没有可锁定岩石时启用。
   */
  function findCannonHazard(p) {
    var shipX = run.x;
    var shipY = run.y;
    var impactBest = null;
    var impactBestDistance = CANNON_RANGE + 1;
    var forwardBest = null;
    var forwardBestGap = Infinity;
    var forwardBestDistance = CANNON_RANGE + 1;
    var fieldBest = null;
    var fieldBestGap = Infinity;
    var fieldBestDistance = CANNON_RANGE + 1;

    for (var r = 0; r < world.records.length; r++) {
      var hazards = world.records[r].hazards;
      for (var i = 0; i < hazards.length; i++) {
        var hazard = hazards[i];
        if (hazard.dead) continue;

        var distance = hazard.s - p;
        if (distance < 0 || distance > CANNON_RANGE) continue;

        var dx = hazard.x - shipX;
        var dy = hazard.y - shipY;
        var lateral = Math.sqrt(dx * dx + dy * dy);

        if (lateral <= hazard.radius + PLAYER_RADIUS + CANNON_IMPACT_MARGIN) {
          if (distance < impactBestDistance) {
            impactBestDistance = distance;
            impactBest = hazard;
          }
          continue;
        }

        var gap = Math.max(0, lateral - hazard.radius) / Math.max(distance, 1);
        if (gap <= CANNON_FORWARD_CONE) {
          if (gap < forwardBestGap - 0.0001 ||
              (Math.abs(gap - forwardBestGap) <= 0.0001 && distance < forwardBestDistance)) {
            forwardBestGap = gap;
            forwardBestDistance = distance;
            forwardBest = hazard;
          }
          continue;
        }

        if (!hazard.field || lateral > FIELD_CANNON_REACH) continue;
        if (gap < fieldBestGap - 0.0001 ||
            (Math.abs(gap - fieldBestGap) <= 0.0001 && distance < fieldBestDistance)) {
          fieldBestGap = gap;
          fieldBestDistance = distance;
          fieldBest = hazard;
        }
      }
    }

    return impactBest || forwardBest || fieldBest;
  }

  function findDecorCannonTarget(p) {
    var decorBest = null;
    var decorBestScore = Infinity;
    var decorBestDistance = DECOR_CANNON_RANGE + 1;
    var pX = viewRouteX(p);
    var pY = Patterns.routeY(p);

    for (var r = 0; r < world.records.length; r++) {
      var decorRocks = world.records[r].decorRocks;
      for (var d = 0; d < decorRocks.length; d++) {
        var decor = decorRocks[d];
        if (decor.dead) continue;

        var decorDistance = decor.s - p;
        if (decorDistance < 0 || decorDistance > DECOR_CANNON_RANGE) continue;

        var decorX = decor.anchorX + decor.localX + decor.anchorOX - pX;
        var decorY = decor.anchorY + decor.localY + decor.anchorOY - pY;
        var decorDx = decorX - run.x;
        var decorDy = decorY - run.y;
        var decorLateralSq = decorDx * decorDx + decorDy * decorDy;
        var decorScore = decorLateralSq / Math.max(4, decorDistance * decorDistance);
        if (decorScore < decorBestScore - 0.0001 ||
            (Math.abs(decorScore - decorBestScore) <= 0.0001 && decorDistance < decorBestDistance)) {
          decorBestScore = decorScore;
          decorBestDistance = decorDistance;
          decorBest = decor;
        }
      }
    }
    return decorBest;
  }

  function findCannonTarget(p) {
    return findCannonHazard(p) || findDecorCannonTarget(p);
  }

  function destroyHazard(hazard, cause) {
    if (hazard.dead) return;
    hazard.dead = true;

    var wp;
    if (hazard.decor) {
      hazard.mesh.setMatrixAt(hazard.instanceIndex, HIDDEN_MATRIX);
      hazard.mesh.instanceMatrix.needsUpdate = true;
      wp = decorRockWorldPosition(hazard, run ? run.distance : menu.dist);
    } else if (hazard.instancedField) {
      hazard.mesh.setMatrixAt(hazard.instanceIndex, HIDDEN_MATRIX);
      hazard.mesh.instanceMatrix.needsUpdate = true;
      var p = run ? run.distance : menu.dist;
      wp = {
        x: hazard.x + hazard.ox - viewRouteX(p),
        y: hazard.y + hazard.oy - Patterns.routeY(p),
        z: p - hazard.s
      };
    } else {
      hazard.obj.visible = false;
      var p2 = run ? run.distance : menu.dist;
      wp = {
        x: hazard.x + hazard.ox - viewRouteX(p2),
        y: hazard.y + hazard.oy - Patterns.routeY(p2),
        z: p2 - hazard.s
      };
    }

    var color = hazard.kind === 'ice' ? 0x8feaff : 0xff9a4d;

    spawnDebrisPieces(wp.x, wp.y, wp.z, 8);
    spawnBurst(wp.x, wp.y, wp.z + 0.1, color, 22, 8.2, 0.24, -2.2, 0.6);
    spawnBurst(wp.x, wp.y, wp.z + 0.1, 0xffffff, 8, 5.2, 0.15, -2, 0.42);
    spawnShockwave(wp.x, wp.y, wp.z + 0.2, color, hazard.radius > 0.85 ? 3.6 : 2.7);

    if (cause === 'shield') {
      sound.shieldHit();
      shake = Math.max(shake, 0.32);
    } else if (cause === 'boost') {
      sound.boostCrash();
      shake = Math.max(shake, 0.26);
    } else {
      sound.meteorBreak();
      shake = Math.max(shake, 0.12);
    }

    var bonus = Math.round(35 * run.multiplier);
    run.score += bonus;
    spawnFloatingScore(
      wp.x,
      wp.y + 0.9,
      wp.z,
      (hazard.kind === 'ice' ? t('toast.iceShatter') : t('toast.rockClear')) + bonus,
      '#ffd166'
    );
  }

  function crash() {
    if (mode !== 'playing') return;

    run.deathTimer = 0;
    clearInputs();
    setMode('dying');
    sound.stopMusic();
    sound.crash();
    shake = 1.25;

    dom.hitFx.classList.remove('is-active');
    void dom.hitFx.offsetWidth;
    dom.hitFx.classList.add('is-active');

    player.ship.visible = false;
    player.shieldGroup.visible = false;
    player.magnetGroup.visible = false;
    player.boostGroup.visible = false;

    spawnBurst(run.x, run.y + 0.2, 0.25, 0xff8a3d, 46, 12.5, 0.3, -7, 1.0);
    spawnBurst(run.x, run.y + 0.2, 0.25, 0x5fe6ff, 28, 8.5, 0.22, -5, 0.85);
    spawnBurst(run.x, run.y + 0.2, 0.25, 0xfff1c9, 14, 6, 0.18, -4, 0.6);
    spawnShockwave(run.x, run.y + 0.35, 0.4, 0xff9a55, 6);
    spawnShockwave(run.x, run.y + 0.35, 0.2, 0x5fe6ff, 3.8);

    dom.warpFx.classList.remove('is-boost');
    dom.warpFx.style.opacity = '0';
  }

  function recordTrailPoint() {
    if (!run) return;
    if (!run.trailPoints) run.trailPoints = [];
    var points = run.trailPoints;
    var last = points.length ? points[points.length - 1] : null;
    if (last && run.distance - last.d < 18) return;
    points.push({ d: run.distance, x: run.x, y: run.y });
    if (points.length > 260) {
      var reduced = [];
      for (var i = 0; i < points.length; i += 2) reduced.push(points[i]);
      if (points.length % 2 === 0) reduced.push(points[points.length - 1]);
      run.trailPoints = reduced;
    }
  }

  function describeSector(record) {
    var plan = record.plan;
    var summary = {
      index: plan.index,
      name: plan.name,
      theme: plan.theme,
      start: plan.start,
      end: plan.end,
      branch: record.forkChoice || plan.branchSide || null,
      skin: null,
      palette: null,
      palettes: null
    };
    var starPalettes = [];
    for (var i = 0; i < plan.bodies.length; i++) {
      var body = plan.bodies[i];
      if (body.kind === 'ringPlanet') summary.skin = body.skin;
      else if (body.kind === 'star') {
        starPalettes.push(body.palette);
        if (!summary.palette) summary.palette = body.palette;
      }
    }
    if (starPalettes.length) summary.palettes = starPalettes;
    return summary;
  }

  function recordSectorHistory(record) {
    if (!run) return;
    if (!run.sectorHistory) run.sectorHistory = [];
    var summary = describeSector(record);
    var history = run.sectorHistory;
    if (history.length && history[history.length - 1].index === summary.index) {
      history[history.length - 1] = summary;
    } else {
      history.push(summary);
    }
  }

  function routeColorHex(value) {
    var hex = (Number(value) >>> 0).toString(16);
    while (hex.length < 6) hex = '0' + hex;
    return '#' + hex;
  }

  function roundedRectPath(ctx, x, y, width, height, radius) {
    var r = Math.min(radius, width * 0.5, height * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function fitCanvasText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    var value = text;
    while (value.length > 1 && ctx.measureText(value + '…').width > maxWidth) {
      value = value.slice(0, -1);
    }
    return value + '…';
  }

  function routePseudo(index, salt) {
    var value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
    return value - Math.floor(value);
  }

  function drawRouteSphere(ctx, cx, cy, radius, light, mid, dark) {
    var grad = ctx.createRadialGradient(
      cx - radius * 0.35,
      cy - radius * 0.38,
      radius * 0.08,
      cx,
      cy,
      radius * 1.15
    );
    grad.addColorStop(0, light);
    grad.addColorStop(0.56, mid);
    grad.addColorStop(1, dark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.26)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawRouteBody(ctx, cx, cy, radius, summary) {
    var info = Patterns.THEME_INFO[summary.theme] || Patterns.THEME_INFO.ringworld;
    ctx.save();
    ctx.shadowColor = info.accent;
    ctx.shadowBlur = 18;

    if (summary.theme === 'ringworld') {
      var skin = skinById(summary.skin || 'teal');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.34);
      ctx.strokeStyle = routeColorHex(skin.ring);
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = Math.max(2, radius * 0.16);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.68, radius * 0.54, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
      drawRouteSphere(
        ctx,
        cx,
        cy,
        radius,
        routeColorHex(skin.high[0]),
        routeColorHex(skin.mid[0]),
        routeColorHex(skin.low[0])
      );
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.34);
      ctx.strokeStyle = routeColorHex(skin.ring);
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = Math.max(2, radius * 0.16);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.68, radius * 0.54, 0, 0.12, Math.PI - 0.12);
      ctx.stroke();
      ctx.restore();
    } else if (summary.theme === 'binary') {
      var ember = STAR_SKINS.ember;
      var ice = STAR_SKINS.ice;
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(160,220,255,0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius * 1.24, radius * 0.62, -0.5, 0, TAU);
      ctx.stroke();
      ctx.shadowBlur = 14;
      drawRouteSphere(
        ctx,
        cx - radius * 0.38,
        cy - radius * 0.22,
        radius * 0.68,
        routeColorHex(ember.high[0]),
        routeColorHex(ember.mid[0]),
        routeColorHex(ember.low[0])
      );
      drawRouteSphere(
        ctx,
        cx + radius * 0.38,
        cy + radius * 0.22,
        radius * 0.6,
        routeColorHex(ice.high[0]),
        routeColorHex(ice.mid[0]),
        routeColorHex(ice.low[0])
      );
    } else {
      var palette = summary.theme === 'belt' ? (summary.palette || 'sun') : 'sun';
      var starSkin = STAR_SKINS[palette] || STAR_SKINS.sun;
      if (summary.theme === 'belt') {
        ctx.shadowBlur = 0;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.32);
        ctx.strokeStyle = 'rgba(255,214,150,0.62)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.ellipse(0, 0, radius * 1.48, radius * 0.48, 0, 0, TAU);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,205,115,0.42)';
        ctx.lineWidth = 1.5;
        for (var ray = 0; ray < 12; ray++) {
          var angle = (ray / 12) * TAU;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(angle) * radius * 1.18, cy + Math.sin(angle) * radius * 1.18);
          ctx.lineTo(cx + Math.cos(angle) * radius * 1.58, cy + Math.sin(angle) * radius * 1.58);
          ctx.stroke();
        }
      }
      ctx.shadowBlur = 16;
      drawRouteSphere(
        ctx,
        cx,
        cy,
        summary.theme === 'corona' ? radius * 1.04 : radius,
        routeColorHex(starSkin.high[0]),
        routeColorHex(starSkin.mid[0]),
        routeColorHex(starSkin.low[0])
      );
    }
    ctx.restore();
  }

  function drawRouteStat(ctx, x, y, width, height, label, value, accent) {
    roundedRectPath(ctx, x, y, width, height, 8);
    ctx.fillStyle = 'rgba(9, 16, 42, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 180, 255, 0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(x + 12, y, 28, 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '600 11px "Chakra Petch", "Noto Sans SC", sans-serif';
    ctx.fillStyle = 'rgba(169, 195, 232, 0.84)';
    ctx.fillText(label, x + 12, y + 20);
    var fontSize = value.length > 9 ? 18 : 23;
    ctx.font = '700 ' + fontSize + 'px "Chakra Petch", "Noto Sans SC", sans-serif';
    ctx.fillStyle = '#f5f9ff';
    ctx.fillText(value, x + 12, y + 46);
  }

  function renderRouteMap() {
    if (!run || !dom.routeMapCanvas) return;
    var canvas = dom.routeMapCanvas;
    if (!canvas.getContext) return;
    var W = 1200;
    var H = 540;
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;

    var ctx = canvas.getContext('2d');
    var fontUi = '"Chakra Petch", "Noto Sans SC", sans-serif';
    var fontDisplay = '"Orbitron", "Chakra Petch", sans-serif';
    var fontBody = '"Noto Sans SC", "Chakra Petch", sans-serif';
    var totalDistance = Math.max(1, run.distance);
    var finalDistance = Math.floor(run.distance);
    var finalScore = Math.floor(run.score);
    var history = run.sectorHistory || [];
    var sectorCount = history.length;

    ctx.clearRect(0, 0, W, H);
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#070b20');
    bg.addColorStop(0.52, '#0c163b');
    bg.addColorStop(1, '#080c22');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var glow = ctx.createRadialGradient(W * 0.68, H * 0.32, 20, W * 0.68, H * 0.32, 460);
    glow.addColorStop(0, 'rgba(95, 170, 255, 0.17)');
    glow.addColorStop(0.55, 'rgba(160, 95, 255, 0.08)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    for (var starIndex = 0; starIndex < 110; starIndex++) {
      var sx = routePseudo(starIndex, 3.7) * W;
      var sy = routePseudo(starIndex, 11.2) * H;
      var sr = 0.6 + routePseudo(starIndex, 5.9) * 1.6;
      ctx.fillStyle = 'rgba(205,232,255,' + (0.12 + routePseudo(starIndex, 8.4) * 0.36).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, TAU);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(125, 180, 255, 0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, W - 40, H - 40);

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(135, 190, 255, 0.8)';
    ctx.font = '700 14px ' + fontUi;
    ctx.fillText(t('title.full') + ' // ' + t('map.route'), 58, 62);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 36px ' + fontBody;
    ctx.fillText(t('over.routeMapTitle'), 58, 104);

    var statWidth = 150;
    var statGap = 10;
    var statX = W - 58 - statWidth * 3 - statGap * 2;
    drawRouteStat(ctx, statX, 40, statWidth, 68, t('map.distance'), formatInt(finalDistance) + ' m', '#5fe6ff');
    drawRouteStat(ctx, statX + statWidth + statGap, 40, statWidth, 68, t('map.score'), formatInt(finalScore), '#ffb648');
    drawRouteStat(
      ctx,
      statX + (statWidth + statGap) * 2,
      40,
      statWidth,
      68,
      t('map.sectors'),
      String(sectorCount),
      '#b59aff'
    );

    var mapX = 74;
    var mapW = W - 148;
    var trail = run.trailPoints && run.trailPoints.length ? run.trailPoints.slice() : [];
    if (!trail.length || trail[0].d > 0.5) trail.unshift({ d: 0, x: 0, y: BASE_Y });
    var lastTrail = trail[trail.length - 1];
    if (lastTrail && run.distance - lastTrail.d > 0.5) {
      trail.push({ d: run.distance, x: run.x, y: run.y });
    }

    function sampleTrail(distance) {
      if (trail.length === 1) return trail[0];
      var prev = trail[0];
      for (var i = 1; i < trail.length; i++) {
        var cur = trail[i];
        if (cur.d >= distance) {
          var span = Math.max(0.001, cur.d - prev.d);
          var t = clamp((distance - prev.d) / span, 0, 1);
          return {
            d: distance,
            x: prev.x + (cur.x - prev.x) * t,
            y: prev.y + (cur.y - prev.y) * t
          };
        }
        prev = cur;
      }
      return trail[trail.length - 1];
    }

    function mapPoint(point) {
      var ratio = totalDistance > 0.001 ? clamp(point.d / totalDistance, 0, 1) : 0;
      var px = mapX + ratio * mapW;
      var wave = Math.sin(ratio * Math.PI * 3.1 + 0.55) * 44;
      var py = 298 + wave -
        ((point.y - BASE_Y) / 2.25) * 20 -
        (point.x / 3.9) * 9;
      return { x: px, y: clamp(py, 162, 430), ratio: ratio };
    }

    ctx.save();
    ctx.setLineDash([3, 9]);
    ctx.strokeStyle = 'rgba(130, 198, 255, 0.22)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (var bi = 0; bi <= 64; bi++) {
      var basePoint = mapPoint({ d: (bi / 64) * totalDistance, x: 0, y: BASE_Y });
      if (bi === 0) ctx.moveTo(basePoint.x, basePoint.y);
      else ctx.lineTo(basePoint.x, basePoint.y);
    }
    ctx.stroke();
    ctx.restore();

    var trailPoints = [];
    for (var tp = 0; tp < trail.length; tp++) {
      trailPoints.push(mapPoint(trail[tp]));
    }
    if (!trailPoints.length) trailPoints.push(mapPoint({ d: 0, x: 0, y: BASE_Y }));

    function traceTrail() {
      ctx.beginPath();
      for (var i = 0; i < trailPoints.length; i++) {
        if (i === 0) ctx.moveTo(trailPoints[i].x, trailPoints[i].y);
        else ctx.lineTo(trailPoints[i].x, trailPoints[i].y);
      }
      ctx.stroke();
    }

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(95, 230, 255, 0.16)';
    ctx.lineWidth = 13;
    traceTrail();
    var trailGrad = ctx.createLinearGradient(mapX, 0, mapX + mapW, 0);
    trailGrad.addColorStop(0, '#5fe6ff');
    trailGrad.addColorStop(0.55, '#b8f4ff');
    trailGrad.addColorStop(1, '#ffb648');
    ctx.strokeStyle = trailGrad;
    ctx.lineWidth = 4.5;
    traceTrail();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.3;
    traceTrail();
    ctx.restore();

    var startPoint = trailPoints[0];
    var endPoint = trailPoints[trailPoints.length - 1];
    ctx.strokeStyle = '#5fe6ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(startPoint.x, startPoint.y, 8, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#e8fbff';
    ctx.beginPath();
    ctx.arc(startPoint.x, startPoint.y, 3.5, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = '#ffb648';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(endPoint.x, endPoint.y, 9, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#fff3dc';
    ctx.beginPath();
    ctx.arc(endPoint.x, endPoint.y, 4, 0, TAU);
    ctx.fill();

    ctx.font = '700 11px ' + fontUi;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(185, 235, 255, 0.85)';
    ctx.fillText(t('map.start'), startPoint.x - 2, startPoint.y + 30);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255, 214, 148, 0.92)';
    ctx.fillText(t('map.finish'), endPoint.x + 2, endPoint.y + 30);

    var shown = [];
    if (history.length <= 8) {
      shown = history.slice();
    } else {
      for (var hi = 0; hi < 8; hi++) {
        var pickIndex = Math.round((hi * (history.length - 1)) / 7);
        if (!shown.length || shown[shown.length - 1].index !== history[pickIndex].index) {
          shown.push(history[pickIndex]);
        }
      }
    }

    for (var mi = 0; mi < shown.length; mi++) {
      var summary = shown[mi];
      var visitedEnd = Math.min(summary.end, totalDistance);
      var midD = clamp((summary.start + visitedEnd) * 0.5, 0, totalDistance);
      var sample = sampleTrail(midD);
      var anchor = mapPoint(sample);
      var preferAbove = mi % 2 === 0;
      var thumbY = anchor.y + (preferAbove ? -78 : 80);
      var placeAbove = preferAbove;
      if (thumbY < 205) {
        placeAbove = false;
        thumbY = anchor.y + 80;
      } else if (thumbY > 382) {
        placeAbove = true;
        thumbY = anchor.y - 78;
      }
      thumbY = clamp(thumbY, 205, 382);
      var thumbX = clamp(anchor.x, 118, W - 118);
      var thumbRadius = shown.length > 6 ? 18 : 21;
      var info = Patterns.THEME_INFO[summary.theme] || Patterns.THEME_INFO.ringworld;

      ctx.save();
      ctx.strokeStyle = 'rgba(175, 220, 255, 0.26)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y);
      ctx.lineTo(thumbX, thumbY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(220, 245, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(anchor.x, anchor.y, 3, 0, TAU);
      ctx.fill();

      drawRouteBody(ctx, thumbX, thumbY, thumbRadius, summary);

      if (summary.branch) {
        var badgeX = thumbX + thumbRadius * 0.76;
        var badgeY = thumbY - thumbRadius * 0.76;
        ctx.fillStyle = summary.branch === 'left' ? '#5fe6ff' : '#ffb648';
        ctx.beginPath();
        ctx.arc(badgeX, badgeY, 10, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#071026';
        ctx.font = '700 12px ' + fontUi;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(summary.branch === 'left' ? '←' : '→', badgeX, badgeY + 0.5);
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var nameY = placeAbove ? thumbY - thumbRadius - 27 : thumbY + thumbRadius + 18;
      var themeY = placeAbove ? thumbY - thumbRadius - 11 : thumbY + thumbRadius + 33;
      ctx.font = '700 15px ' + fontUi;
      ctx.fillStyle = '#f5faff';
      ctx.fillText(summary.name, thumbX, nameY);
      ctx.font = '600 10.5px ' + fontUi;
      ctx.fillStyle = info.accent;
      var themeLabel = currentLang === 'en' ? info.nameEn : info.name;
      ctx.fillText(fitCanvasText(ctx, themeLabel, 122), thumbX, themeY);
    }

    ctx.strokeStyle = 'rgba(125, 180, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(58, 462);
    ctx.lineTo(W - 58, 462);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '600 12px ' + fontUi;
    ctx.fillStyle = 'rgba(170, 198, 236, 0.86)';
    var routeNames = shown.length
      ? shown.map(function (item) { return item.name; }).join(' → ')
      : '—';
    ctx.fillText(fitCanvasText(ctx, routeNames, 720), 58, 496);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(130, 170, 230, 0.72)';
    ctx.font = '600 12px ' + fontDisplay;
    ctx.fillText('STAR RUSH // ' + t('map.route'), W - 58, 496);
  }

  function routeShareText() {
    var names = (run && run.sectorHistory ? run.sectorHistory : []).map(function (sector) {
      return sector.name;
    });
    var sectors = run && run.sectorHistory ? run.sectorHistory.length : 0;
    var key = sectors === 1 ? 'share.textOne' : 'share.text';
    return t(key, {
      distance: formatInt(Math.floor(run ? run.distance : 0)),
      score: formatInt(Math.floor(run ? run.score : 0)),
      sectors: sectors,
      route: names.length ? names.join(' → ') : '—'
    });
  }

  function dataUrlToBlob(dataUrl) {
    var parts = dataUrl.split(',');
    var mimeMatch = parts[0].match(/:(.*?);/);
    var mime = mimeMatch ? mimeMatch[1] : 'image/png';
    var binary = atob(parts[1]);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }

  function fallbackRouteDownload(dataUrl, fileName, text) {
    var link = document.createElement('a');
    link.href = dataUrl;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () {
        /* 剪贴板不可用时仅保留图片下载 */
      });
    }
    toast(t('share.savedTitle'), t('share.savedSub'), '#ffd166', 'sparkles');
  }

  function shareRouteMap() {
    if (!run || mode !== 'over') return;
    renderRouteMap();
    var canvas = dom.routeMapCanvas;
    if (!canvas) return;

    var text = routeShareText();
    var title = t('share.title');
    var fileName = 'star-rush-route-' + Math.floor(run.distance) + 'm.png';
    var dataUrl;
    try {
      dataUrl = canvas.toDataURL('image/png');
    } catch (err) {
      toast(t('share.failedTitle'), t('share.failedSub'), '#ff8b9b', 'alert');
      return;
    }

    var file = null;
    var blob = dataUrlToBlob(dataUrl);
    try {
      file = new File([blob], fileName, { type: 'image/png' });
    } catch (err) {
      file = null;
    }

    if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({
        files: [file],
        title: title,
        text: text
      }).catch(function (shareError) {
        if (shareError && shareError.name === 'AbortError') return;
        fallbackRouteDownload(dataUrl, fileName, text);
      });
      return;
    }

    fallbackRouteDownload(dataUrl, fileName, text);
  }

  function finalizeGameOver() {
    var finalScore = Math.floor(run.score);
    var finalDistance = Math.floor(run.distance);
    var trail = run.trailPoints;
    if (trail && trail.length) {
      var lastPoint = trail[trail.length - 1];
      if (run.distance - lastPoint.d > 0.5) {
        trail.push({ d: run.distance, x: run.x, y: run.y });
      }
    }

    run.newRecord = finalScore > bestScore;
    if (run.newRecord) bestScore = finalScore;
    if (finalDistance > bestDistance) bestDistance = finalDistance;

    saveNumber(STORE_BEST, bestScore);
    saveNumber(STORE_DIST, bestDistance);
    updateMenuStats();

    dom.overScore.textContent = formatInt(finalScore);
    dom.overDistance.textContent = formatInt(finalDistance);
    dom.overGems.textContent = formatInt(run.gems);
    dom.overSpeed.textContent = formatInt(Math.round(run.maxSpeed * 3.6));
    dom.overTier.textContent = run.sectorName || Patterns.sectorName(run.sectorIndex, world.seed);
    dom.overBest.textContent = formatInt(bestScore);
    dom.recordBadge.classList.toggle('is-hidden', !run.newRecord);
    if (dom.routeSummaryText) {
      var summaryKey = run.sectorHistory.length === 1 ? 'over.routeSummaryOne' : 'over.routeSummary';
      dom.routeSummaryText.textContent = t(summaryKey, {
        distance: formatInt(finalDistance),
        score: formatInt(finalScore),
        sectors: run.sectorHistory.length
      });
    }
    renderRouteMap();

    setMode('over');
    sound.gameOver();
    blurActive();
  }

  function updateDying(dt) {
    run.deathTimer += dt;
    updateBursts(dt);
    updateShockwaves(dt);
    updateTracers(dt);
    updateDebrisPieces(dt);

    if (run.deathTimer >= 0.78) {
      finalizeGameOver();
    }
  }

  /* ------------------------------------------------------------------------
     收集物与道具
     ------------------------------------------------------------------------ */

  function collectGem(pickup, wx, wy, wz) {
    run.gems++;
    run.score += 25 * run.multiplier;
    run.gemStreak++;
    run.gemStreakTimer = 1.15;
    sound.collect(run.gemStreak - 1);
    spawnBurst(wx, wy, wz, 0xffc857, 8, 3.8, 0.16, -2.5, 0.45);
  }

  function activatePowerup(type, wx, wy, wz) {
    var typeKey = POWER_META[type] ? type : 'shield';
    var meta = POWER_META[typeKey];
    var info = {
      color: meta.color,
      hex: meta.hex,
      icon: meta.icon,
      title: t('power.' + typeKey + '.title'),
      sub: t('power.' + typeKey + '.sub', { seconds: meta.seconds || '' })
    };
    run.lastPowerType = typeKey;

    if (typeKey === 'shield') {
      run.shieldTime = Math.max(run.shieldTime, SHIELD_TIME);
    } else if (typeKey === 'magnet') {
      run.magnetTime = Math.max(run.magnetTime, MAGNET_TIME);
    } else {
      run.boostTime = Math.max(run.boostTime, BOOST_TIME);
      shake = Math.max(shake, 0.16);
    }

    sound.powerup(typeKey);
    spawnBurst(wx, wy, clamp(wz, -1.2, 1.2) + 0.2, info.hex, 26, 6.5, 0.22, -3, 0.7);
    spawnShockwave(wx, wy, clamp(wz, -1.2, 1.2) + 0.4, info.hex, 4.6);
    toast(info.title, info.sub, info.color, info.icon);
    updatePowerupHud(true);
  }

  function endBoost() {
    if (dom.warpFx) dom.warpFx.classList.remove('is-boost');
    if (hudCache.boost === true && dom.statSpeed && dom.statMult) {
      dom.statSpeed.classList.remove('is-boost');
      dom.statMult.classList.remove('is-boost');
      hudCache.boost = false;
    }
    toast(t('toast.boostEndTitle'), t('toast.boostEndSub'), '#a9b8ff', 'gauge');
  }

  /* ------------------------------------------------------------------------
     粒子、冲击波与弹道
     ------------------------------------------------------------------------ */

  function spawnTracer(ox, oy, oz, tx, ty, tz) {
    var from = new THREE.Vector3(ox, oy, oz);
    var to = new THREE.Vector3(tx, ty, tz);
    var mesh = new THREE.Mesh(geo.tracer, mat.tracer.clone());
    var distance = from.distanceTo(to);

    mesh.position.copy(from).lerp(to, 0.5);
    mesh.lookAt(to);
    mesh.scale.set(1, 1, Math.max(0.1, distance));
    mesh.renderOrder = 7;
    mesh.frustumCulled = false;
    scene.add(mesh);
    tracers.push({ mesh: mesh, life: 0.16, maxLife: 0.16 });
  }

  function updateTracers(dt) {
    for (var i = tracers.length - 1; i >= 0; i--) {
      var tracer = tracers[i];
      tracer.life -= dt;

      if (tracer.life <= 0) {
        scene.remove(tracer.mesh);
        tracer.mesh.material.dispose();
        tracers.splice(i, 1);
        continue;
      }

      var k = tracer.life / tracer.maxLife;
      tracer.mesh.material.opacity = k * 0.95;
      var width = 0.55 + k * 0.85;
      tracer.mesh.scale.x = width;
      tracer.mesh.scale.y = width;
    }
  }

  function spawnBurst(x, y, z, color, count, speed, size, gravity, life) {
    count = count || 10;
    speed = speed || 5;
    size = size || 0.2;
    gravity = gravity === undefined ? -10 : gravity;
    life = life || 0.6;

    var positions = new Float32Array(count * 3);
    var velocities = new Float32Array(count * 3);

    for (var i = 0; i < count; i++) {
      var theta = Math.random() * TAU;
      var u = Math.random() * 2 - 1;
      var s = Math.sqrt(Math.max(0, 1 - u * u));
      var spd = speed * (0.35 + Math.random() * 0.75);
      var k = i * 3;
      velocities[k] = s * Math.cos(theta) * spd;
      velocities[k + 1] = (u * 0.75 + 0.35) * spd;
      velocities[k + 2] = s * Math.sin(theta) * spd * 0.6;
    }

    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    var material = new THREE.PointsMaterial({
      color: color,
      size: size,
      sizeAttenuation: true,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false
    });

    var points = new THREE.Points(geometry, material);
    points.position.set(x, y, z);
    points.frustumCulled = false;
    scene.add(points);
    bursts.push({
      points: points,
      velocities: velocities,
      count: count,
      life: life,
      maxLife: life,
      gravity: gravity
    });
  }

  function updateBursts(dt) {
    for (var i = bursts.length - 1; i >= 0; i--) {
      var burst = bursts[i];
      burst.life -= dt;

      if (burst.life <= 0) {
        scene.remove(burst.points);
        burst.points.geometry.dispose();
        burst.points.material.dispose();
        bursts.splice(i, 1);
        continue;
      }

      var pos = burst.points.geometry.attributes.position.array;
      var vel = burst.velocities;
      var drag = Math.exp(-dt * 1.2);
      for (var j = 0; j < burst.count; j++) {
        var k = j * 3;
        vel[k] *= drag;
        vel[k + 1] = vel[k + 1] * drag + burst.gravity * dt;
        vel[k + 2] *= drag;
        pos[k] += vel[k] * dt;
        pos[k + 1] += vel[k + 1] * dt;
        pos[k + 2] += vel[k + 2] * dt;
      }
      burst.points.geometry.attributes.position.needsUpdate = true;
      burst.points.material.opacity = Math.min(1, (burst.life / burst.maxLife) * 1.5);
    }
  }

  function spawnShockwave(x, y, z, color, size) {
    var material = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false
    });
    var mesh = new THREE.Mesh(geo.shock, material);
    mesh.position.set(x, y, z);
    mesh.lookAt(camera.position);
    mesh.scale.setScalar(size * 0.35);
    mesh.renderOrder = 6;
    scene.add(mesh);
    shockwaves.push({ mesh: mesh, life: 0.45, maxLife: 0.45, size: size });
  }

  function updateShockwaves(dt) {
    for (var i = shockwaves.length - 1; i >= 0; i--) {
      var shock = shockwaves[i];
      shock.life -= dt;

      if (shock.life <= 0) {
        scene.remove(shock.mesh);
        shock.mesh.material.dispose();
        shockwaves.splice(i, 1);
        continue;
      }

      var u = 1 - shock.life / shock.maxLife;
      var scale = shock.size * (0.35 + u * 1.55);
      shock.mesh.scale.setScalar(scale);
      shock.mesh.material.opacity = (1 - u) * 0.85;
    }
  }

  function initDebrisPool() {
    debrisBatches.length = 0;
    debrisPool.length = 0;
    debrisFree.length = 0;
    debrisPieces.length = 0;

    var configs = [
      { geometry: geo.rockIco, material: mat.meteorRock },
      { geometry: geo.rock, material: mat.meteorRock2 }
    ];
    for (var b = 0; b < configs.length; b++) {
      var mesh = new THREE.InstancedMesh(configs[b].geometry, configs[b].material, DEBRIS_BATCH_CAP);
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (var i = 0; i < DEBRIS_BATCH_CAP; i++) {
        mesh.setMatrixAt(i, HIDDEN_MATRIX);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.visible = false;
      scene.add(mesh);
      debrisBatches.push({ mesh: mesh, dirty: false, active: 0 });
    }

    for (var s = 0; s < DEBRIS_MAX; s++) {
      debrisPool.push({
        poolIndex: s,
        batchIndex: s % 2,
        instanceIndex: Math.floor(s / 2),
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        sx: 0,
        sy: 0,
        sz: 0,
        s0x: 1,
        s0y: 1,
        s0z: 1,
        life: 0,
        maxLife: 1
      });
      debrisFree.push(s);
    }
  }

  function spawnDebrisPieces(wx, wy, wz, count) {
    count = count || 6;
    if (!debrisBatches.length) return;

    for (var i = 0; i < count; i++) {
      if (!debrisFree.length) {
        var oldest = debrisPieces.shift();
        if (oldest) {
          oldest.active = false;
          debrisBatches[oldest.batchIndex].active--;
          debrisFree.push(oldest.poolIndex);
        }
      }

      var poolIndex = debrisFree.pop();
      if (poolIndex === undefined) return;
      var debris = debrisPool[poolIndex];
      var batch = debrisBatches[debris.batchIndex];
      var size = 0.15 + Math.random() * 0.2;

      debris.active = true;
      debris.x = wx + (Math.random() - 0.5) * 1.1;
      debris.y = wy + (Math.random() - 0.5) * 0.9;
      debris.z = wz + (Math.random() - 0.5) * 0.7;
      debris.vx = (Math.random() - 0.5) * 10;
      debris.vy = (Math.random() - 0.25) * 6.5;
      debris.vz = 1.5 + Math.random() * 5.5;
      debris.rx = Math.random() * 3;
      debris.ry = Math.random() * 3;
      debris.rz = Math.random() * 3;
      debris.sx = (Math.random() - 0.5) * 11;
      debris.sy = (Math.random() - 0.5) * 11;
      debris.sz = (Math.random() - 0.5) * 11;
      debris.s0x = size * (0.8 + Math.random() * 0.5);
      debris.s0y = size * (0.7 + Math.random() * 0.5);
      debris.s0z = size * (0.8 + Math.random() * 0.5);
      debris.life = 0.72 + Math.random() * 0.5;
      debris.maxLife = debris.life;

      tmpObj.position.set(debris.x, debris.y, debris.z);
      tmpObj.rotation.set(debris.rx, debris.ry, debris.rz);
      tmpObj.scale.set(debris.s0x, debris.s0y, debris.s0z);
      tmpObj.updateMatrix();
      batch.mesh.setMatrixAt(debris.instanceIndex, tmpObj.matrix);
      batch.mesh.visible = true;
      batch.active++;
      batch.dirty = true;
      debrisPieces.push(debris);
    }

    for (var db = 0; db < debrisBatches.length; db++) {
      if (debrisBatches[db].dirty) {
        debrisBatches[db].mesh.instanceMatrix.needsUpdate = true;
        debrisBatches[db].dirty = false;
      }
    }
  }

  function updateDebrisPieces(dt) {
    if (!debrisBatches.length) return;

    var drag = Math.exp(-dt * 0.7);
    for (var i = debrisPieces.length - 1; i >= 0; i--) {
      var debris = debrisPieces[i];
      debris.life -= dt;
      var batch = debrisBatches[debris.batchIndex];

      if (debris.life <= 0) {
        debris.active = false;
        batch.active--;
        batch.mesh.setMatrixAt(debris.instanceIndex, HIDDEN_MATRIX);
        batch.dirty = true;
        debrisFree.push(debris.poolIndex);
        debrisPieces.splice(i, 1);
        continue;
      }

      debris.vx *= drag;
      debris.vy *= drag;
      debris.vz *= drag;
      debris.x += debris.vx * dt;
      debris.y += debris.vy * dt;
      debris.z += debris.vz * dt;
      debris.rx += debris.sx * dt;
      debris.ry += debris.sy * dt;
      debris.rz += debris.sz * dt;
      var shrink = Math.min(1, debris.life / (debris.maxLife * 0.32));
      tmpObj.position.set(debris.x, debris.y, debris.z);
      tmpObj.rotation.set(debris.rx, debris.ry, debris.rz);
      tmpObj.scale.set(
        debris.s0x * shrink,
        debris.s0y * shrink,
        debris.s0z * shrink
      );
      tmpObj.updateMatrix();
      batch.mesh.setMatrixAt(debris.instanceIndex, tmpObj.matrix);
      batch.dirty = true;
    }

    for (var db = 0; db < debrisBatches.length; db++) {
      var batchState = debrisBatches[db];
      if (batchState.active <= 0) {
        batchState.active = 0;
        batchState.mesh.visible = false;
      }
      if (batchState.dirty) {
        batchState.mesh.instanceMatrix.needsUpdate = true;
        batchState.dirty = false;
      }
    }
  }

  function spawnFloatingScore(wx, wy, wz, text, color) {
    if (!dom.floatLayer) return;
    if (dom.floatLayer.children.length >= 8) {
      dom.floatLayer.removeChild(dom.floatLayer.firstChild);
    }
    var vector = tmpV1.set(wx, wy, wz).project(camera);
    if (vector.z > 1 || vector.x < -1.02 || vector.x > 1.02 ||
        vector.y < -1.02 || vector.y > 1.02) return;
    var element = document.createElement('span');
    element.className = 'float-text';
    element.textContent = text;
    element.style.left = ((vector.x * 0.5 + 0.5) * window.innerWidth).toFixed(1) + 'px';
    element.style.top = ((-vector.y * 0.5 + 0.5) * window.innerHeight).toFixed(1) + 'px';
    if (color) element.style.color = color;
    dom.floatLayer.appendChild(element);
    window.setTimeout(function () {
      if (element.parentNode) element.parentNode.removeChild(element);
    }, 980);
  }

  /* ------------------------------------------------------------------------
     相机与视口
     ------------------------------------------------------------------------ */

  function updateCamera(dt, time) {
    var targetPos = tmpV1;
    var targetLook = tmpV2;
    var targetFov = CAMERA_BASE_FOV;
    var targetBank = 0;
    var p = getRouteDistance();
    var baseSlope = Patterns.routeXPrime(p);
    var slope = viewRouteXPrime(p);

    if (mode === 'menu' || mode === 'loading') {
      var wide = window.innerWidth >= 860 && !isCoarsePointer();
      var camZMenu = 13.4;
      var lookZMenu = -20;
      var cxCM = curveX(camZMenu, p);
      var cyCM = curveY(camZMenu, p);
      var cxAM = curveX(lookZMenu, p);
      var cyAM = curveY(lookZMenu, p);

      if (wide) {
        targetPos.set(
          -2.8 + cxCM * 0.92 + Math.sin(time * 0.21) * 0.3,
          5.2 + cyCM * 0.55 + Math.sin(time * 0.34) * 0.1,
          camZMenu
        );
        targetLook.set(
          0.55 + cxAM * 0.92 + menu.x * 0.18,
          2.0 + cyAM * 0.6 + (menu.y - BASE_Y) * 0.2,
          lookZMenu
        );
        targetFov = 60;
      } else {
        targetPos.set(
          cxCM * 0.95 + Math.sin(time * 0.22) * 0.4,
          5.6 + cyCM * 0.55 + Math.sin(time * 0.36) * 0.08,
          camZMenu + 0.4
        );
        targetLook.set(
          0.1 + cxAM * 0.95 + menu.x * 0.12,
          1.7 + cyAM * 0.6 + (menu.y - BASE_Y) * 0.2,
          lookZMenu
        );
        targetFov = 63;
      }
      targetBank = clamp(slope * 0.12, -0.08, 0.08);
    } else {
      var active = run;
      var boosting = !!(active && active.boostTime > 0);
      var shipX = active ? active.x : 0;
      var shipY = active ? active.y : BASE_Y;
      var speedT = active
        ? clamp((active.speed - START_SPEED) / (MAX_SPEED - START_SPEED), 0, 1)
        : 0;
      var chaseZ = 11.4 - (boosting ? 0.4 : 0);
      var lookZChase = -17;
      var cxC = curveX(chaseZ, p);
      var cyC = curveY(chaseZ, p);
      var cxA = curveX(lookZChase, p);
      var cyA = curveY(lookZChase, p);

      targetPos.set(
        shipX * 0.25 + cxC * 0.72,
        shipY + 4.45 + cyC * 0.55 + (active ? Math.sin(time * 1.5) * 0.03 : 0),
        chaseZ
      );
      targetLook.set(
        shipX * 0.18 + cxA * 0.88,
        shipY + 0.25 + cyA * 0.58,
        lookZChase
      );
      targetFov = CAMERA_BASE_FOV + speedT * 4 + (boosting ? 8 : 0);
      targetBank = clamp(slope * 0.18 + (slope - baseSlope) * 0.5, -0.24, 0.24);

      if (mode === 'dying' || mode === 'over') targetFov = 59;
    }

    var follow = (mode === 'menu' || mode === 'loading') ? 2.3 : 4.6;
    var k = 1 - Math.exp(-dt * follow);
    cameraRig.pos.lerp(targetPos, k);
    cameraRig.target.lerp(targetLook, k);
    cameraRig.fov += (targetFov - cameraRig.fov) * k;
    cameraRig.bank = damp(cameraRig.bank, targetBank, 3.2, dt);

    shake *= Math.exp(-dt * 5.5);
    if (shake < 0.002) shake = 0;

    var sx = 0;
    var sy = 0;
    if (shake > 0 && !prefersReduced) {
      sx = (Math.random() * 2 - 1) * shake * 0.55;
      sy = (Math.random() * 2 - 1) * shake * 0.5;
    }

    camera.position.set(cameraRig.pos.x + sx, cameraRig.pos.y + sy, cameraRig.pos.z);
    camera.up.set(Math.sin(cameraRig.bank), Math.cos(cameraRig.bank), 0);
    camera.lookAt(
      cameraRig.target.x + sx * 0.35,
      cameraRig.target.y + sy * 0.35,
      cameraRig.target.z
    );

    if (Math.abs(camera.fov - cameraRig.fov) > 0.01) {
      camera.fov = cameraRig.fov;
      camera.updateProjectionMatrix();
    }
  }

  function onResize() {
    if (!renderer || !camera) return;
    var width = window.innerWidth;
    var height = Math.max(1, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  /* ------------------------------------------------------------------------
     HUD、道具栏与提示
     ------------------------------------------------------------------------ */

  function buildPowerChips() {
    dom.chips = {};
    var types = ['shield', 'magnet', 'boost'];
    for (var i = 0; i < types.length; i++) {
      var type = types[i];
      var root = dom.powerups.querySelector('.powerup--' + type);
      if (!root) continue;
      dom.chips[type] = {
        root: root,
        time: root.querySelector('.powerup__time'),
        bar: root.querySelector('.powerup__bar i'),
        active: false,
        lastText: '',
        lastScale: -1
      };
    }
  }

  function updatePowerupHud(force) {
    if (!run || !dom.chips) return;
    var types = ['shield', 'magnet', 'boost'];

    for (var i = 0; i < types.length; i++) {
      var type = types[i];
      var chip = dom.chips[type];
      if (!chip) continue;

      var time = run[type + 'Time'];
      var active = time > 0.001;
      if (force || active !== chip.active) {
        chip.root.classList.toggle('is-active', active);
        chip.active = active;
      }
      if (!active) continue;

      var text = time.toFixed(1) + 's';
      if (force || text !== chip.lastText) {
        chip.time.textContent = text;
        chip.lastText = text;
      }

      var maxTime = type === 'shield' ? SHIELD_TIME : (type === 'magnet' ? MAGNET_TIME : BOOST_TIME);
      var scale = Math.round(clamp(time / maxTime, 0, 1) * 1000) / 1000;
      if (force || scale !== chip.lastScale) {
        chip.bar.style.transform = 'scaleX(' + scale + ')';
        chip.lastScale = scale;
      }
    }
  }

  function updateHud(force) {
    if (!run) return;

    var scoreText = padScore(run.score);
    if (force || scoreText !== hudCache.score) {
      dom.scoreValue.textContent = scoreText;
      hudCache.score = scoreText;
    }

    if (force || run.gems !== hudCache.gems) {
      dom.gemValue.textContent = formatInt(run.gems);
      hudCache.gems = run.gems;
    }

    var distance = Math.floor(run.distance);
    if (force || distance !== hudCache.dist) {
      dom.distanceValue.textContent = formatInt(distance);
      hudCache.dist = distance;
    }

    var speed = Math.round(run.speed * 3.6);
    if (force || speed !== hudCache.speed) {
      dom.speedValue.textContent = String(speed);
      hudCache.speed = speed;
    }

    var multText = 'x' + run.multiplier.toFixed(1);
    if (force || multText !== hudCache.mult) {
      dom.multValue.textContent = multText;
      hudCache.mult = multText;
    }

    var tierText = 'LV.' + (run.tier + 1);
    if (force || tierText !== hudCache.tier) {
      dom.tierHud.textContent = tierText;
      hudCache.tier = tierText;
    }

    if (force || run.sectorName !== hudCache.sectorName) {
      if (dom.sectorName) {
        dom.sectorName.textContent = run.sectorName || Patterns.sectorName(0, world.seed);
        if (run.sectorThemeName) dom.sectorName.title = run.sectorThemeName;
      }
      hudCache.sectorName = run.sectorName;
    }

    var boosting = run.boostTime > 0;
    if (force || boosting !== hudCache.boost) {
      dom.statSpeed.classList.toggle('is-boost', boosting);
      dom.statMult.classList.toggle('is-boost', boosting);
      hudCache.boost = boosting;
    }
  }

  function updateMenuStats() {
    if (!dom.menuBest) return;
    dom.menuBest.textContent = formatInt(bestScore);
    dom.menuBestDistance.textContent = formatInt(bestDistance);
    dom.hudBest.textContent = formatInt(bestScore);
    dom.overBest.textContent = formatInt(bestScore);
  }

  function updateWarpFx() {
    if (!run) return;
    var boosting = run.boostTime > 0;
    var opacity = 0;

    if (mode === 'playing') {
      if (boosting) opacity = 0.6;
      else opacity = clamp((run.speed - 31) / (MAX_SPEED + 8 - 31), 0, 1) * 0.2;
    }

    if (dom.warpFx.classList.contains('is-boost') !== boosting) {
      dom.warpFx.classList.toggle('is-boost', boosting);
    }
    var opacityText = opacity.toFixed(2);
    if (dom.warpFx.style.opacity !== opacityText) {
      dom.warpFx.style.opacity = opacityText;
    }
  }

  function toast(title, sub, color, iconId) {
    if (!dom.toastLayer) return;

    while (dom.toastLayer.children.length >= 3) {
      dom.toastLayer.removeChild(dom.toastLayer.firstChild);
    }

    var element = document.createElement('div');
    element.className = 'toast';
    if (color) element.style.setProperty('--toast-color', color);

    var icon = document.createElement('span');
    icon.className = 'toast__icon';
    icon.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-' + iconId + '"></use></svg>';

    var copy = document.createElement('span');
    copy.className = 'toast__copy';

    var titleElement = document.createElement('b');
    titleElement.textContent = title;
    copy.appendChild(titleElement);

    if (sub) {
      var subElement = document.createElement('small');
      subElement.textContent = sub;
      copy.appendChild(subElement);
    }

    element.appendChild(icon);
    element.appendChild(copy);
    dom.toastLayer.appendChild(element);

    window.setTimeout(function () {
      if (element.parentNode) element.parentNode.removeChild(element);
    }, 2300);
  }

  function onTierUp(tier) {
    sound.tierUp();
    toast(t('toast.tierTitle') + (tier + 1), t('toast.tierSub'), '#5fe6ff', 'gauge');
    hudCache.tier = '';
  }

  function updateMuteUi() {
    if (!sound || !dom.hudMuteBtn) return;

    var muted = sound.muted;
    var hudUse = dom.hudMuteBtn.querySelector('use');
    if (hudUse) hudUse.setAttribute('href', muted ? '#i-mute' : '#i-volume');
    dom.hudMuteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    dom.hudMuteBtn.setAttribute('aria-label', muted ? t('mute.ariaMuted') : t('mute.ariaUnmuted'));
    dom.hudMuteBtn.title = muted ? t('mute.titleMuted') : t('mute.titleUnmuted');

    if (dom.menuMuteBtn) {
      var menuUse = dom.menuMuteBtn.querySelector('use');
      if (menuUse) menuUse.setAttribute('href', muted ? '#i-mute' : '#i-volume');
      dom.menuMuteBtn.classList.toggle('is-muted', muted);
      dom.menuMuteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
      dom.menuMuteBtn.setAttribute('aria-label', muted ? t('mute.ariaMuted') : t('mute.ariaUnmuted'));
      dom.menuMuteBtn.title = muted ? t('mute.titleMuted') : t('mute.titleUnmuted');
    }
    if (dom.menuMuteLabel) {
      dom.menuMuteLabel.textContent = muted ? t('mute.labelMuted') : t('mute.labelUnmuted');
    }
  }

  function toggleMute() {
    if (!sound) return;
    sound.resume();

    var wasMuted = sound.muted;
    var muted = sound.toggleMute();
    updateMuteUi();

    if (mode === 'playing') {
      if (muted) sound.stopMusic();
      else sound.startMusic();
    }

    if (wasMuted && !muted) sound.uiClick();
    blurActive();
  }

  /* ------------------------------------------------------------------------
     模式切换与游戏流程
     ------------------------------------------------------------------------ */

  function setControlsExpanded(expanded) {
    if (!dom.controlPanel || !dom.controlToggle) return;
    dom.controlPanel.classList.toggle('is-collapsed', !expanded);
    dom.controlToggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  }

  function clearInputs() {
    keyState.left = false;
    keyState.right = false;
    keyState.up = false;
    keyState.down = false;
    keyState.fire = false;
    touchInput.x = 0;
    touchInput.y = 0;
    touchInput.fire = false;
    pointer.active = false;
    pointer.id = null;
    pointer.firing = false;
    releaseJoystick();
  }

  function setMode(next) {
    mode = next;
    document.body.dataset.mode = next;

    var isMenu = next === 'menu';
    var showHud = next === 'playing' || next === 'paused' || next === 'dying' || next === 'over';
    var showPower = (next === 'playing' || next === 'paused') && !!run;
    var showHint = next === 'playing' && !!run && run.hintTimer > 0.4;

    dom.startScreen.classList.toggle('is-hidden', !isMenu);
    dom.hud.classList.toggle('is-hidden', !showHud);
    dom.pauseModal.classList.toggle('is-hidden', next !== 'paused');
    dom.overModal.classList.toggle('is-hidden', next !== 'over');
    dom.powerups.classList.toggle('is-hidden', !showPower);
    dom.touchHint.classList.toggle('is-hidden', !showHint);
    if (dom.joystick) {
      dom.joystick.classList.toggle('is-hidden', next !== 'playing');
    }
    dom.fireBtn.classList.toggle('is-hidden', next !== 'playing');
    dom.fireBtn.classList.remove('is-firing');

    if (next !== 'playing' && dom.floatLayer) {
      dom.floatLayer.textContent = '';
    }
    if (next !== 'playing') {
      hideForkOverlay();
    }

    if (next !== 'playing' && next !== 'dying') {
      dom.warpFx.style.opacity = '0';
      dom.warpFx.classList.remove('is-boost');
      clearInputs();
    }
  }

  function startGame() {
    if (mode === 'loading' || mode === 'dying' || mode === 'playing') return;

    controlsSeen = true;
    sound.resume();
    resetRun();
    setMode('playing');
    sound.start();
    sound.startMusic();
    blurActive();
  }

  function pauseGame() {
    if (mode !== 'playing') return;

    clearInputs();
    setMode('paused');
    dom.pauseScore.textContent = formatInt(run.score);
    dom.pauseDistance.textContent = formatInt(run.distance);
    dom.pauseGems.textContent = formatInt(run.gems);

    sound.stopMusic();
    sound.uiClick();
    blurActive();
  }

  function resumeGame() {
    if (mode !== 'paused') return;

    sound.resume();
    setMode('playing');
    sound.startMusic();
    sound.uiClick();
    blurActive();
  }

  function goMenu() {
    if (mode === 'loading' || mode === 'dying') return;

    sound.stopMusic();
    sound.uiBack();
    clearWorldSectors();
    clearEffects();
    run = null;
    dom.hitFx.classList.remove('is-active');
    if (dom.toastLayer) dom.toastLayer.textContent = '';

    resetMenuState();
    world.seed = MENU_SEED;
    world.nextIndex = 0;
    syncSectors(menu.dist, false);
    if (dom.sectorName) dom.sectorName.textContent = t('hud.sectorIdle');

    setControlsExpanded(!controlsSeen);
    setMode('menu');
    blurActive();
  }

  function handlePrimary() {
    if (mode === 'menu') startGame();
    else if (mode === 'playing') pauseGame();
    else if (mode === 'paused') resumeGame();
    else if (mode === 'over') startGame();
  }

  function resetRun() {
    clearWorldSectors();
    clearEffects();
    dom.hitFx.classList.remove('is-active');
    if (dom.toastLayer) dom.toastLayer.textContent = '';
    hudCache = {};

    run = {
      score: 0,
      distance: 0,
      gems: 0,
      baseSpeed: START_SPEED,
      speed: START_SPEED,
      maxSpeed: START_SPEED,
      distanceMult: 1,
      multiplier: 1,
      x: 0,
      y: BASE_Y,
      vx: 0,
      vy: 0,
      fireCooldown: 0,
      shieldTime: 0,
      magnetTime: 0,
      boostTime: 0,
      lastPowerType: null,
      sectorIndex: 0,
      sectorName: '',
      sectorThemeKey: '',
      sectorThemeName: '',
      trailPoints: [{ d: 0, x: 0, y: BASE_Y }],
      sectorHistory: [],
      forkHistory: [],
      tier: 0,
      time: 0,
      gemStreak: 0,
      gemStreakTimer: 0,
      hintTimer: 9,
      deathTimer: 0,
      newRecord: false,
      bestAtStart: bestScore,
      lastImmuneHint: -10
    };

    resetPlayerPose();
    updateGuideLines(0, true);
    clearInputs();
    dom.tierHud.textContent = 'LV.1';
    dom.warpFx.classList.remove('is-boost');
    dom.warpFx.style.opacity = '0';

    if (dom.chips) {
      for (var type in dom.chips) {
        if (Object.prototype.hasOwnProperty.call(dom.chips, type)) {
          dom.chips[type].lastText = '';
          dom.chips[type].lastScale = -1;
        }
      }
    }

    world.seed = (Math.random() * 0x7fffffff) | 0;
    world.nextIndex = 0;
    world.records = [];
    world.pendingFork = null;
    world.retiringForks.length = 0;
    world.forkTurn = null;
    syncSectors(0, true);
    run.sectorName = Patterns.sectorName(0, world.seed);
    run.sectorThemeKey = Patterns.sectorTheme(0, world.seed);
    run.sectorThemeName = themeNameByKey(run.sectorThemeKey);
    if (dom.sectorName) {
      dom.sectorName.textContent = run.sectorName;
      dom.sectorName.title = run.sectorThemeName;
    }

    updateHud(true);
    updatePowerupHud(true);
  }

  function markHintUsed() {
    if (mode === 'playing' && run && run.hintTimer > 0.5) {
      run.hintTimer = 0.5;
    }
  }

  function updateRun(dt, time) {
    run.time += dt;

    run.baseSpeed = Math.min(MAX_SPEED, START_SPEED + run.distance * SPEED_GAIN);
    var boosting = run.boostTime > 0;
    run.speed = run.baseSpeed * (boosting ? BOOST_MULT : 1);
    if (run.speed > run.maxSpeed) run.maxSpeed = run.speed;

    var dz = run.speed * dt;
    var prevP = run.distance;
    run.distance += dz;

    run.distanceMult = 1 + Math.min(8, Math.floor(run.distance / 300)) * 0.5;
    run.multiplier = run.distanceMult * (boosting ? 2 : 1);
    run.score += dz * 1.55 * run.multiplier;

    if (run.shieldTime > 0) run.shieldTime = Math.max(0, run.shieldTime - dt);
    if (run.magnetTime > 0) run.magnetTime = Math.max(0, run.magnetTime - dt);
    if (run.boostTime > 0) {
      run.boostTime = Math.max(0, run.boostTime - dt);
      if (run.boostTime === 0) endBoost();
    }
    if (run.gemStreakTimer > 0) {
      run.gemStreakTimer -= dt;
      if (run.gemStreakTimer <= 0) run.gemStreak = 0;
    }

    var newTier = Patterns.tierForDistance(run.distance);
    if (newTier > run.tier) {
      run.tier = newTier;
      onTierUp(newTier);
    }

    updatePlayer(dt, time);
    recordTrailPoint();
    updateGuideLines(dz);
    scrollDust(dz);
    syncSectors(run.distance, true);
    resolvePendingFork(run.distance);
    updateWorld(run.distance, prevP, dt, time, true);

    if (mode !== 'playing') {
      animateFlames(time, 1, run.boostTime > 0);
      setFlameColor(run.boostTime > 0);
      updateBursts(dt);
      updateShockwaves(dt);
      updateTracers(dt);
      updateDebrisPieces(dt);
      updatePowerupHud(false);
      return;
    }

    if (keyState.fire || touchInput.fire || pointer.firing) {
      fireCannons();
    }

    updateBursts(dt);
    updateShockwaves(dt);
    updateTracers(dt);
    updateDebrisPieces(dt);

    run.hintTimer -= dt;
    var hideHint = run.hintTimer <= 0.4;
    if (hideHint !== dom.touchHint.classList.contains('is-hidden')) {
      dom.touchHint.classList.toggle('is-hidden', hideHint);
    }

    updateHud(false);
    updatePowerupHud(false);
    updateWarpFx();
  }

  /* ------------------------------------------------------------------------
     输入：键盘、拖动与开火按钮
     ------------------------------------------------------------------------ */

  function updateJoystickFromPointer(event) {
    if (!dom.joystick) return;

    var rect = dom.joystick.getBoundingClientRect();
    var centerX = rect.left + rect.width * 0.5;
    var centerY = rect.top + rect.height * 0.5;
    var maxRadius = rect.width * 0.32;
    var dx = event.clientX - centerX;
    var dy = event.clientY - centerY;
    var distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > maxRadius) {
      dx = dx / distance * maxRadius;
      dy = dy / distance * maxRadius;
    }

    var nx = clamp(dx / maxRadius, -1, 1);
    var ny = clamp(-dy / maxRadius, -1, 1);
    var deadZone = 0.08;
    touchInput.x = Math.abs(nx) < deadZone ? 0 : nx;
    touchInput.y = Math.abs(ny) < deadZone ? 0 : ny;

    if (dom.joystickKnob) {
      dom.joystickKnob.style.transform =
        'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
    }
    if (Math.abs(nx) > 0.25 || Math.abs(ny) > 0.25) markHintUsed();
  }

  function releaseJoystick(event) {
    if (event && joystick.id !== null && event.pointerId !== joystick.id) return;

    joystick.active = false;
    joystick.id = null;
    touchInput.x = 0;
    touchInput.y = 0;
    if (dom.joystick) dom.joystick.classList.remove('is-active');
    if (dom.joystickKnob) dom.joystickKnob.style.transform = 'translate(0px, 0px)';
  }

  function bindJoystick() {
    if (!dom.joystick) return;

    dom.joystick.addEventListener('pointerdown', function (event) {
      if (mode !== 'playing') return;
      event.preventDefault();
      event.stopPropagation();
      joystick.active = true;
      joystick.id = event.pointerId;
      dom.joystick.classList.add('is-active');
      if (dom.joystick.setPointerCapture) {
        try {
          dom.joystick.setPointerCapture(event.pointerId);
        } catch (err) {
          /* 某些浏览器不支持指针捕获时仍可通过普通 move 事件拖动 */
        }
      }
      updateJoystickFromPointer(event);
    }, { passive: false });

    dom.joystick.addEventListener('pointermove', function (event) {
      if (!joystick.active || event.pointerId !== joystick.id) return;
      event.preventDefault();
      event.stopPropagation();
      updateJoystickFromPointer(event);
    }, { passive: false });

    var stopJoystick = function (event) {
      event.stopPropagation();
      releaseJoystick(event);
    };
    dom.joystick.addEventListener('pointerup', stopJoystick);
    dom.joystick.addEventListener('pointercancel', stopJoystick);
    dom.joystick.addEventListener('lostpointercapture', stopJoystick);

    window.addEventListener('pointermove', function (event) {
      if (!joystick.active || event.pointerId !== joystick.id) return;
      if (event.cancelable) event.preventDefault();
      updateJoystickFromPointer(event);
    }, { passive: false });

    window.addEventListener('pointerup', function (event) {
      if (!joystick.active || event.pointerId !== joystick.id) return;
      releaseJoystick(event);
    }, { passive: true });

    window.addEventListener('pointercancel', function (event) {
      if (!joystick.active || event.pointerId !== joystick.id) return;
      releaseJoystick(event);
    }, { passive: true });
  }

  function isInteractiveTarget(target) {
    return !!(target && target.closest &&
      target.closest('button, a, input, select, textarea, [data-no-swipe]'));
  }

  function onKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    var code = e.code;
    var key = e.key;
    var interactive = isInteractiveTarget(e.target);
    var isSpace = code === 'Space' || key === ' ';
    var isEnter = key === 'Enter';

    if (isSpace || isEnter) {
      if (interactive) return;
      if (isEnter && !(mode === 'menu' || mode === 'over')) return;
      e.preventDefault();
      if (e.repeat) return;
      if (isSpace) handlePrimary();
      else startGame();
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (e.repeat) return;
      if (mode === 'playing') {
        e.preventDefault();
        pauseGame();
      } else if (mode === 'paused') {
        e.preventDefault();
        resumeGame();
      } else if (mode === 'over') {
        e.preventDefault();
        goMenu();
      }
      return;
    }

    if (code === 'KeyM') {
      if (!e.repeat) toggleMute();
      return;
    }

    if (mode !== 'playing' || e.repeat) return;

    switch (code) {
      case 'ArrowLeft':
      case 'KeyA':
        e.preventDefault();
        keyState.left = true;
        markHintUsed();
        break;
      case 'ArrowRight':
      case 'KeyD':
        e.preventDefault();
        keyState.right = true;
        markHintUsed();
        break;
      case 'ArrowUp':
      case 'KeyW':
        e.preventDefault();
        keyState.up = true;
        markHintUsed();
        break;
      case 'ArrowDown':
      case 'KeyS':
        e.preventDefault();
        keyState.down = true;
        markHintUsed();
        break;
      case 'KeyJ':
      case 'KeyZ':
        e.preventDefault();
        keyState.fire = true;
        fireCannons();
        markHintUsed();
        break;
      default:
        break;
    }
  }

  function onKeyUp(e) {
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        keyState.left = false;
        break;
      case 'ArrowRight':
      case 'KeyD':
        keyState.right = false;
        break;
      case 'ArrowUp':
      case 'KeyW':
        keyState.up = false;
        break;
      case 'ArrowDown':
      case 'KeyS':
        keyState.down = false;
        break;
      case 'KeyJ':
      case 'KeyZ':
        keyState.fire = false;
        break;
      default:
        break;
    }
  }

  function onPointerDown(e) {
    if (mode !== 'playing') return;
    if (isInteractiveTarget(e.target)) return;
    if (e.pointerType !== 'mouse' && joystick.active) return;

    if (e.pointerType === 'mouse') {
      if (e.button !== 0) return;
      pointer.firing = true;
      fireCannons();
      return;
    }

    pointer.active = true;
    pointer.id = e.pointerId;
    pointer.startX = e.clientX;
    pointer.startY = e.clientY;
    pointer.type = e.pointerType || 'touch';
    touchInput.x = 0;
    touchInput.y = 0;
  }

  function onPointerMove(e) {
    if (!pointer.active || e.pointerId !== pointer.id) return;
    if (mode !== 'playing') {
      pointer.active = false;
      pointer.id = null;
      touchInput.x = 0;
      touchInput.y = 0;
      return;
    }
    if (e.cancelable) e.preventDefault();

    var dx = e.clientX - pointer.startX;
    var dy = e.clientY - pointer.startY;
    var deadZone = 7;
    touchInput.x = Math.abs(dx) > deadZone ? clamp(dx / 46, -1, 1) : 0;
    touchInput.y = Math.abs(dy) > deadZone ? clamp(-dy / 40, -1, 1) : 0;
    if (Math.abs(dx) > 18 || Math.abs(dy) > 18) markHintUsed();
  }

  function onPointerUp(e) {
    if (e.pointerType === 'mouse') {
      pointer.firing = false;
    }
    if (!pointer.active || e.pointerId !== pointer.id) return;
    pointer.active = false;
    pointer.id = null;
    touchInput.x = 0;
    touchInput.y = 0;
  }

  function onPointerCancel(e) {
    if (pointer.id !== null && e.pointerId !== pointer.id) return;
    pointer.active = false;
    pointer.id = null;
    pointer.firing = false;
    touchInput.x = 0;
    touchInput.y = 0;
  }

  function bindEvents() {
    dom.startBtn.addEventListener('click', startGame);
    if (dom.menuLangBtn) {
      dom.menuLangBtn.addEventListener('click', function () {
        setLanguage(currentLang === 'zh' ? 'en' : 'zh');
      });
    }
    if (dom.hudLangBtn) {
      dom.hudLangBtn.addEventListener('click', function () {
        setLanguage(currentLang === 'zh' ? 'en' : 'zh');
      });
    }
    if (dom.controlToggle) {
      dom.controlToggle.addEventListener('click', function () {
        var collapsed = dom.controlPanel.classList.contains('is-collapsed');
        setControlsExpanded(collapsed);
      });
    }
    dom.menuMuteBtn.addEventListener('click', toggleMute);
    dom.hudMuteBtn.addEventListener('click', toggleMute);
    dom.pauseBtn.addEventListener('click', pauseGame);
    dom.pauseCloseBtn.addEventListener('click', resumeGame);
    dom.resumeBtn.addEventListener('click', resumeGame);
    dom.pauseRestartBtn.addEventListener('click', startGame);
    dom.pauseHomeBtn.addEventListener('click', goMenu);
    dom.retryBtn.addEventListener('click', startGame);
    dom.overHomeBtn.addEventListener('click', goMenu);
    if (dom.shareRouteBtn) {
      dom.shareRouteBtn.addEventListener('click', shareRouteMap);
    }

    var lastFirePointerAt = 0;
    dom.fireBtn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (mode !== 'playing') return;
      lastFirePointerAt = Date.now();
      touchInput.fire = true;
      dom.fireBtn.classList.add('is-firing');
      if (dom.fireBtn.setPointerCapture) {
        try {
          dom.fireBtn.setPointerCapture(e.pointerId);
        } catch (err) {
          /* 指针捕获不可用时依赖 pointerleave 释放 */
        }
      }
      fireCannons();
    });
    var releaseFire = function () {
      touchInput.fire = false;
      dom.fireBtn.classList.remove('is-firing');
    };
    dom.fireBtn.addEventListener('pointerup', releaseFire);
    dom.fireBtn.addEventListener('pointerleave', releaseFire);
    dom.fireBtn.addEventListener('pointercancel', releaseFire);
    dom.fireBtn.addEventListener('lostpointercapture', releaseFire);
    dom.fireBtn.addEventListener('click', function (e) {
      if (e.detail === 0 || Date.now() - lastFirePointerAt > 400) {
        fireCannons();
      }
    });

    bindJoystick();

    dom.hitFx.addEventListener('animationend', function () {
      dom.hitFx.classList.remove('is-active');
    });

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerCancel, { passive: true });
    window.addEventListener('blur', clearInputs);

    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && mode === 'playing') pauseGame();
    });
  }

  /* ------------------------------------------------------------------------
     主循环与诊断接口
     ------------------------------------------------------------------------ */

  function frame(now) {
    window.requestAnimationFrame(frame);

    if (!lastFrame) lastFrame = now;
    var dt = Math.min(0.05, Math.max(0.0001, (now - lastFrame) / 1000));
    lastFrame = now;

    if (mode !== 'paused') {
      elapsed += dt;

      if (bg.starA) bg.starA.rotation.y += dt * 0.0028;
      if (bg.starB) bg.starB.rotation.y -= dt * 0.004;
      if (bg.starC) bg.starC.rotation.y += dt * 0.0018;
      for (var galaxyIndex = 0; galaxyIndex < bg.galaxies.length; galaxyIndex++) {
        var galaxy = bg.galaxies[galaxyIndex];
        galaxy.material.rotation += dt * galaxy.userData.spin;
      }

      if (mode === 'menu') updateMenu(dt, elapsed);
      else if (mode === 'playing') updateRun(dt, elapsed);
      else if (mode === 'dying') updateDying(dt);
    }

    updateCamera(dt, elapsed);
    renderer.render(scene, camera);
  }

  function getSnapshot() {
    var activeHazards = [];
    var activePickups = [];
    var activeFields = [];
    var records = [];
    var p = getRouteDistance();

    for (var r = 0; r < world.records.length; r++) {
      var record = world.records[r];
      records.push({
        index: record.index,
        name: record.plan.name,
        themeName: planThemeName(record.plan),
        theme: record.plan.theme,
        start: record.plan.start,
        end: record.plan.end,
        branch: record.forkChoice || record.plan.branchSide || null
      });

      for (var h = 0; h < record.hazards.length; h++) {
        var hazard = record.hazards[h];
        if (hazard.dead) continue;
        if (hazard.s < p - 5 || hazard.s > p + 120) continue;
        activeHazards.push({
          kind: hazard.kind,
          s: Number(hazard.s.toFixed(2)),
          x: Number(hazard.x.toFixed(2)),
          y: Number(hazard.y.toFixed(2)),
          radius: hazard.radius,
          hp: hazard.hp,
          field: !!hazard.field
        });
      }

      for (var k = 0; k < record.pickups.length; k++) {
        var pickup = record.pickups[k];
        if (pickup.dead) continue;
        if (pickup.s < p - 5 || pickup.s > p + 120) continue;
        activePickups.push({
          kind: pickup.kind,
          ptype: pickup.ptype || '',
          s: Number(pickup.s.toFixed(2)),
          x: Number(pickup.x.toFixed(2)),
          y: Number(pickup.y.toFixed(2))
        });
      }

      for (var f = 0; f < record.fields.length; f++) {
        var field = record.fields[f];
        var fieldStart = field.sStart;
        var fieldEnd = field.sEnd;
        if (fieldEnd < p - 5 || fieldStart > p + 160) continue;
        activeFields.push({
          sStart: Number(fieldStart.toFixed(2)),
          sEnd: Number(fieldEnd.toFixed(2)),
          centerS: Number(field.centerS.toFixed(2)),
          rockCount: field.rockCount,
          passed: p > fieldEnd
        });
      }
    }

    activeHazards.sort(function (a, b) { return a.s - b.s; });
    activePickups.sort(function (a, b) { return a.s - b.s; });
    activeFields.sort(function (a, b) { return a.sStart - b.sStart; });
    var snapshotPickups = activePickups.filter(function (pickup) {
      return pickup.kind === 'power';
    }).slice(0, 4);
    var snapshotGems = activePickups.filter(function (pickup) {
      return pickup.kind === 'gem';
    }).slice(0, 14);

    return {
      mode: mode,
      lang: currentLang,
      score: run ? Math.floor(run.score) : 0,
      distance: run ? Math.floor(run.distance) : 0,
      gems: run ? run.gems : 0,
      speed: run ? Number(run.speed.toFixed(2)) : 0,
      speedKmh: run ? Math.round(run.speed * 3.6) : 0,
      maxSpeedKmh: run ? Math.round(run.maxSpeed * 3.6) : 0,
      multiplier: run ? run.multiplier : 1,
      x: run ? Number(run.x.toFixed(3)) : 0,
      y: run ? Number(run.y.toFixed(3)) : BASE_Y,
      vx: run ? Number(run.vx.toFixed(3)) : 0,
      vy: run ? Number(run.vy.toFixed(3)) : 0,
      fireCooldown: run ? Number(run.fireCooldown.toFixed(2)) : 0,
      shieldTime: run ? Number(run.shieldTime.toFixed(2)) : 0,
      magnetTime: run ? Number(run.magnetTime.toFixed(2)) : 0,
      boostTime: run ? Number(run.boostTime.toFixed(2)) : 0,
      tier: run ? run.tier : 0,
      sectorIndex: run ? run.sectorIndex : 0,
      sectorName: run ? run.sectorName : '',
      sectorTheme: Patterns.sectorTheme(run ? run.sectorIndex : 0, world.seed),
      fork: world.pendingFork ? {
        index: world.pendingFork.index,
        decisionS: world.pendingFork.decisionS,
        left: { name: world.pendingFork.left.name, theme: world.pendingFork.left.theme },
        right: { name: world.pendingFork.right.name, theme: world.pendingFork.right.theme }
      } : null,
      records: records,
      tally: {
        sectors: world.records.length,
        hazards: activeHazards.length,
        pickups: activePickups.length,
        fields: activeFields.length,
        bursts: bursts.length,
        tracers: tracers.length,
        debrisPieces: debrisPieces.length
      },
      upcomingHazards: activeHazards.slice(0, 16),
      upcomingPickups: snapshotGems.concat(snapshotPickups),
      upcomingFields: activeFields.slice(0, 4),
      bestScore: bestScore,
      bestDistance: bestDistance,
      muted: sound ? sound.muted : false,
      musicOn: sound ? sound.musicOn : false,
      themes: Patterns.THEMES.slice(),
      tiers: Patterns.TIER_THRESHOLDS
    };
  }

  window.AstroSprint = { getSnapshot: getSnapshot };

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (window.location.protocol !== 'https:' && window.location.protocol !== 'http:') return;

    var hadController = !!navigator.serviceWorker.controller;
    var reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (reloading || !hadController) return;
      reloading = true;
      window.location.reload();
    });

    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', {
        scope: './',
        updateViaCache: 'none'
      }).then(function (registration) {
        if (registration && registration.update) registration.update();
      }).catch(function () {
        /* 离线能力不可用时不影响正常游戏 */
      });
    });
  }

  function boot() {
    cacheDom();
    applyLanguage(detectLanguage(), true);

    try {
      init();
    } catch (err) {
      if (window.console && console.error) console.error('[AstroSprint] init failed', err);
      showFatal(
        t('fatal.initPrefix') +
        (err && err.message ? err.message : t('fatal.unknown')) +
        t('fatal.webgl')
      );
      return;
    }

    window.requestAnimationFrame(frame);
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        if (dom.loader) dom.loader.classList.add('is-done');
      });
    });
  }

  registerServiceWorker();
  boot();
})();
