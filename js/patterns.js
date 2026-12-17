/* ==========================================================================
   星际狂飙 · 星域地图生成器

   所有星区结构都建立在同一套“航线局部坐标”上：
     s —— 沿航线的累计航程（向前递增）
     x —— 航线横向偏移（右为正）
     y —— 航线垂直偏移（上为正）

   因此恒星、行星、行星环、小行星带、日冕弧与障碍物共享同一套
   路线基准，生成结果天然与航线贴合，而不是把天体摆在跑道旁边。
   ========================================================================== */

(function (global) {
  'use strict';

  var TAU = Math.PI * 2;
  var ROUTE_Y = 1.0;
  var CORRIDOR = { halfW: 4.65, halfH: 3.45 };
  var LANE_COLS = 3;
  var LANE_ROWS = 3;
  var LANE_X = [-3.0, 0.0, 3.0];
  var LANE_Y = [-2.15, 0.0, 2.15];
  var SHIP_RADIUS = 0.52;
  var SECTOR_LENGTH = 480;
  var GATE_OFFSET = 18;
  var GATE_CLEARANCE = 34;
  var FORK_INTERVAL = 4;
  var NORMAL_CONTENT_START = 44;
  var SECTOR_CONTENT_END = 30;
  var LANE_PATH_STEP = 12;
  var LANE_SWITCH_WINDOW = 6.0;
  var FORK_MERGE_IN_START_OFFSET = 8;
  var FORK_MERGE_IN_LEN = 28;
  var FORK_APPROACH_LEN = 44;
  var FORK_BRANCH_LEN = 50;
  var FORK_EXPAND_LEN = 28;
  var FORK_CONTENT_CLEARANCE = 14;
  var FORK_APPROACH_COL_X = 1.9;
  var FORK_BRANCH_X = 4.8;
  var FORK_PORTAL_RADIUS = 3.45;
  var FORK_RETIRE_MARGIN = 14;
  var SECTOR_NAME_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var CELESTIAL_BODY_SCALE = 5;
  var PICKUP_HAZARD_CLEARANCE = 0.95;
  var TIER_THRESHOLDS = [0, 280, 650, 1100, 1600];

  var THEMES = ['ringworld', 'belt', 'binary', 'corona'];
  var THEME_INFO = {
    ringworld: {
      name: '环行星系',
      nameEn: 'Ring World',
      code: 'HELIX RING',
      subtitle: '穿过行星环的冰晶缺口',
      subtitleEn: 'Thread the gap in a planetary ring',
      accent: '#7fe4ff'
    },
    belt: {
      name: '碎星带',
      nameEn: 'Asteroid Belt',
      code: 'ASTEROID BELT',
      subtitle: '沿星带中的自然通道穿行',
      subtitleEn: 'Follow the natural channel through an asteroid belt',
      accent: '#ffb45e'
    },
    binary: {
      name: '双星引力廊',
      nameEn: 'Binary Corridor',
      code: 'BINARY WELL',
      subtitle: '从双星之间的引力鞍部掠过',
      subtitleEn: 'Skim the gravity saddle between twin stars',
      accent: '#ff86b8'
    },
    corona: {
      name: '耀斑之海',
      nameEn: 'Solar Corona',
      code: 'SOLAR CORONA',
      subtitle: '贴着恒星边缘穿过日珥弧',
      subtitleEn: 'Skim the stellar edge through solar flares',
      accent: '#ffcf72'
    }
  };

  var POWER_TYPES = ['shield', 'magnet', 'boost'];
  var RINGWORLD_SKINS = ['teal', 'violet', 'rose'];
  var BELT_STAR_PALETTES = ['sun', 'ember'];

  /* ------------------------------------------------------------------------
     航线曲线
     ------------------------------------------------------------------------ */

  function routeX(p) {
    return 34 * Math.sin(p / 132) + 11 * Math.sin(p / 53 + 0.8);
  }

  function routeXPrime(p) {
    return (34 / 132) * Math.cos(p / 132) + (11 / 53) * Math.cos(p / 53 + 0.8);
  }

  function routeY(p) {
    return 16 * Math.sin(p / 158 + 0.4) + 5.5 * Math.sin(p / 69 + 1.7);
  }

  function routeYPrime(p) {
    return (16 / 158) * Math.cos(p / 158 + 0.4) + (5.5 / 69) * Math.cos(p / 69 + 1.7);
  }

  /* ------------------------------------------------------------------------
     随机数与基础工具
     ------------------------------------------------------------------------ */

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function range(rng, min, max) {
    return min + (max - min) * rng();
  }

  function pick(rng, list) {
    return list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
  }

  function hashSeed(seed) {
    var x = (seed | 0) ^ 0x45d9f3b;
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    return (x ^ (x >>> 16)) >>> 0;
  }

  function makeRng(seed) {
    var a = hashSeed(seed) || 1;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function tierForDistance(distance) {
    var tier = 0;
    for (var i = 0; i < TIER_THRESHOLDS.length; i++) {
      if (distance >= TIER_THRESHOLDS[i]) tier = i;
    }
    return tier;
  }

  function shuffledThemes(seed) {
    var rng = makeRng(seed);
    var bag = THEMES.slice();
    for (var i = bag.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = bag[i];
      bag[i] = bag[j];
      bag[j] = tmp;
    }
    return bag;
  }

  function themeBlockSeed(block, runSeed) {
    return hashSeed(
      (runSeed | 0) ^
      Math.imul(block + 1, 0x85ebca6b) ^
      0x27d4eb2f
    );
  }

  function themeBlock(block, runSeed) {
    var safeBlock = Math.max(0, block | 0);
    var bag = shuffledThemes(themeBlockSeed(safeBlock, runSeed));
    if (safeBlock > 0) {
      var previous = shuffledThemes(themeBlockSeed(safeBlock - 1, runSeed));
      var previousLast = previous[THEMES.length - 1];
      if (bag[0] === previousLast) {
        var swapIndex = bag[1] !== previousLast ? 1 : 2;
        var tmp = bag[0];
        bag[0] = bag[swapIndex];
        bag[swapIndex] = tmp;
      }
    }
    return bag;
  }

  function sectorTheme(index, runSeed) {
    var safeIndex = Math.max(0, index | 0);
    var block = Math.floor(safeIndex / THEMES.length);
    var offset = safeIndex % THEMES.length;
    return themeBlock(block, runSeed | 0)[offset];
  }

  function makeSectorName(index, runSeed, salt) {
    var seed = hashSeed(
      (runSeed | 0) ^
      Math.imul((index | 0) + 1, 0x27d4eb2f) ^
      Math.imul((salt | 0) + 1, 0x165667b1)
    );
    var rng = makeRng(seed);
    var letterCount = rng() < 0.35 ? 1 : 2;
    var digitCount = rng() < 0.55 ? 2 : 3;
    var letters = '';
    for (var i = 0; i < letterCount; i++) {
      letters += SECTOR_NAME_LETTERS[Math.floor(rng() * SECTOR_NAME_LETTERS.length)];
    }
    var min = digitCount === 2 ? 10 : 100;
    var max = digitCount === 2 ? 100 : 1000;
    return letters + String(min + Math.floor(rng() * (max - min)));
  }

  function sectorTitle(index, lang, runSeed) {
    var info = THEME_INFO[sectorTheme(index, runSeed)];
    return lang === 'en' ? info.nameEn : info.name;
  }

  function sectorSubtitle(index, lang, runSeed) {
    var info = THEME_INFO[sectorTheme(index, runSeed)];
    return lang === 'en' ? info.subtitleEn : info.subtitle;
  }

  function isForkSector(index, runSeed) {
    var safeIndex = index | 0;
    if (safeIndex < 1) return false;
    var phase = 1 + (hashSeed((runSeed | 0) ^ 0x51f15e) % (FORK_INTERVAL - 1));
    return (safeIndex + phase) % FORK_INTERVAL === 0;
  }

  function sectorCode(index) {
    var serial = String(index + 1);
    while (serial.length < 2) serial = '0' + serial;
    return 'S-' + serial;
  }

  /* ------------------------------------------------------------------------
     航线坐标系内的几何与收集物工具
     ------------------------------------------------------------------------ */

  function clampPickupX(x) {
    return clamp(x, -CORRIDOR.halfW + 0.65, CORRIDOR.halfW - 0.65);
  }

  function clampPickupY(y) {
    return clamp(y, ROUTE_Y - CORRIDOR.halfH + 0.7, ROUTE_Y + CORRIDOR.halfH - 0.7);
  }

  function addGem(plan, s, x, y) {
    plan.pickups.push({
      kind: 'gem',
      s: s,
      x: clampPickupX(x),
      y: clampPickupY(y),
      phase: ((s * 0.173) % TAU + TAU) % TAU
    });
  }

  function isPickupPointClear(plan, s, x, y) {
    for (var i = 0; i < plan.hazards.length; i++) {
      var hazard = plan.hazards[i];
      var clearance = hazard.radius + PICKUP_HAZARD_CLEARANCE;
      if (Math.abs(hazard.s - s) > clearance) continue;
      var dx = x - hazard.x;
      var dy = y - hazard.y;
      if (dx * dx + dy * dy < clearance * clearance) return false;
    }
    return true;
  }

  function addPower(plan, s, x, y) {
    var ptype = POWER_TYPES[(plan.index + plan.powerCount) % POWER_TYPES.length];
    plan.powerCount++;
    plan.pickups.push({
      kind: 'power',
      ptype: ptype,
      s: s,
      x: clampPickupX(x),
      y: clampPickupY(y),
      phase: 0.8 + plan.powerCount * 0.7
    });
  }

  function addHazard(plan, kind, s, x, y, radius, extra) {
    if (s < plan.start + GATE_CLEARANCE || s > plan.end - 18) return null;

    var item = {
      kind: kind,
      s: s,
      x: x,
      y: y,
      radius: radius,
      hp: kind === 'plasma' ? 0 : 1,
      phase: ((s * 0.731) % TAU + TAU) % TAU
    };

    if (extra) {
      for (var key in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, key)) item[key] = extra[key];
      }
    }

    plan.hazards.push(item);
    return item;
  }

  function laneX(col) {
    return LANE_X[col];
  }

  function laneY(row) {
    return ROUTE_Y + LANE_Y[row];
  }

  /**
   * 生成一条贯穿星区的安全航道路径。
   *
   * 路径在 3×3 航道格之间游走，每 10 距离最多横向或纵向移动一格，
   * 既保证玩家有足够时间换道，又让安全路线本身形成自然曲线而不是直线。
   */
  function buildLanePath(plan, rng) {
    var path = [];
    var start = plan.contentStart;
    var end = plan.contentEnd;
    if (end < start) {
      plan.lanePath = path;
      return;
    }

    var col = Math.floor(rng() * LANE_COLS);
    var row = Math.floor(rng() * LANE_ROWS);
    var count = Math.ceil((end - start) / LANE_PATH_STEP);
    var still = 0;

    for (var i = 0; i <= count; i++) {
      var s = Math.min(end, start + i * LANE_PATH_STEP);
      if (i > 0) {
        var moved = false;
        if (rng() < 0.62 || still >= 2) {
          if (rng() < 0.56) {
            var colDirs = [];
            if (col > 0) colDirs.push(-1);
            if (col < LANE_COLS - 1) colDirs.push(1);
            if (colDirs.length) {
              col += pick(rng, colDirs);
              moved = true;
            }
          } else {
            var rowDirs = [];
            if (row > 0) rowDirs.push(-1);
            if (row < LANE_ROWS - 1) rowDirs.push(1);
            if (rowDirs.length) {
              row += pick(rng, rowDirs);
              moved = true;
            }
          }
        }
        still = moved ? 0 : still + 1;
      }
      path.push({
        s: s,
        col: col,
        row: row,
        x: laneX(col),
        y: laneY(row)
      });
    }
    plan.lanePath = path;
  }

  function lanePathPointAt(plan, s) {
    var path = plan.lanePath;
    if (!path || !path.length) {
      return { s: s, col: 1, row: 1, x: laneX(1), y: laneY(1) };
    }
    if (s <= path[0].s) return path[0];
    var last = path[path.length - 1];
    if (s >= last.s) return last;
    var index = Math.floor((s - path[0].s) / LANE_PATH_STEP);
    if (index < 0) return path[0];
    if (index >= path.length - 1) return last;
    var a = path[index];
    var b = path[index + 1];
    var t = clamp((s - a.s) / Math.max(0.001, b.s - a.s), 0, 1);
    return {
      s: s,
      col: t < 0.5 ? a.col : b.col,
      row: t < 0.5 ? a.row : b.row,
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t
    };
  }

  function safeLaneCellsAt(plan, s) {
    var path = plan.lanePath;
    if (!path || !path.length) return [];
    var index = Math.floor((s - path[0].s) / LANE_PATH_STEP);
    if (index < 0) index = 0;
    if (index > path.length - 1) index = path.length - 1;
    while (index < path.length - 1 && path[index + 1].s <= s) index++;
    while (index > 0 && path[index].s > s) index--;

    var cells = [];
    function addCell(point) {
      if (!point) return;
      for (var c = 0; c < cells.length; c++) {
        if (cells[c].col === point.col && cells[c].row === point.row) return;
      }
      cells.push(point);
    }
    addCell(path[index]);
    if (index + 1 < path.length && s >= path[index + 1].s - LANE_SWITCH_WINDOW) {
      addCell(path[index + 1]);
    }
    if (index > 0 && s <= path[index].s + LANE_SWITCH_WINDOW) {
      addCell(path[index - 1]);
    }
    return cells;
  }

  function hazardBlocksLanePath(plan, s, x, y, radius) {
    var inflate = radius + SHIP_RADIUS + 0.16;
    var span = radius + SHIP_RADIUS + 0.55;
    var samples = Math.max(5, Math.ceil((span * 2) / 0.5));
    for (var i = 0; i <= samples; i++) {
      var sampleS = s - span + (span * 2) * (i / samples);
      var cells = safeLaneCellsAt(plan, sampleS);
      for (var c = 0; c < cells.length; c++) {
        var dx = x - cells[c].x;
        var dy = y - cells[c].y;
        if (dx * dx + dy * dy < inflate * inflate) return true;
      }
      if (cells.length > 1) {
        for (var a = 0; a < cells.length; a++) {
          for (var b = a + 1; b < cells.length; b++) {
            for (var k = 1; k <= 3; k++) {
              var t = k / 4;
              var sx = cells[a].x + (cells[b].x - cells[a].x) * t;
              var sy = cells[a].y + (cells[b].y - cells[a].y) * t;
              var sdx = x - sx;
              var sdy = y - sy;
              if (sdx * sdx + sdy * sdy < inflate * inflate) return true;
            }
          }
        }
      }
    }
    return false;
  }

  function addLaneHazard(plan, kind, s, x, y, radius, extra) {
    if (s < plan.contentStart || s > plan.contentEnd) return null;
    if (Math.abs(x) > CORRIDOR.halfW - 0.1) return null;
    if (Math.abs(y - ROUTE_Y) > CORRIDOR.halfH - 0.1) return null;
    if (hazardBlocksLanePath(plan, s, x, y, radius)) return null;
    return addHazard(plan, kind, s, x, y, radius, extra);
  }

  function addLaneRockAtCell(plan, rng, s, col, row, radius, kind, extra) {
    return addLaneHazard(
      plan,
      kind,
      s,
      laneX(col) + range(rng, -0.2, 0.2),
      laneY(row) + range(rng, -0.16, 0.16),
      radius,
      extra
    );
  }

  function addRockClusterChunk(plan, rng, theme, centerS) {
    var cells = [];
    var roll = rng();
    var c;
    var r;
    var k;

    if (roll < 0.34) {
      var horizontal = rng() < 0.5;
      if (horizontal) {
        var baseRow = Math.floor(rng() * LANE_ROWS);
        for (c = 0; c < LANE_COLS; c++) {
          cells.push({ col: c, row: baseRow, ds: range(rng, -6, 6) });
        }
        var jumpRow = baseRow === 0 ? 1 : (baseRow === 2 ? 1 : (rng() < 0.5 ? 0 : 2));
        for (c = 0; c < LANE_COLS; c++) {
          if (rng() < 0.42) cells.push({ col: c, row: jumpRow, ds: range(rng, -9, 9) });
        }
      } else {
        var baseCol = Math.floor(rng() * LANE_COLS);
        for (r = 0; r < LANE_ROWS; r++) {
          cells.push({ col: baseCol, row: r, ds: range(rng, -6, 6) });
        }
        var jumpCol = baseCol === 0 ? 1 : (baseCol === 2 ? 1 : (rng() < 0.5 ? 0 : 2));
        for (r = 0; r < LANE_ROWS; r++) {
          if (rng() < 0.42) cells.push({ col: jumpCol, row: r, ds: range(rng, -9, 9) });
        }
      }
    } else if (roll < 0.62) {
      var c0 = Math.floor(rng() * 2);
      var r0 = Math.floor(rng() * 2);
      for (c = c0; c <= c0 + 1; c++) {
        for (r = r0; r <= r0 + 1; r++) {
          if (cells.length && rng() < 0.15) continue;
          cells.push({ col: c, row: r, ds: range(rng, -5, 5) });
        }
      }
      if (rng() < 0.45) {
        cells.push({ col: Math.floor(rng() * 3), row: Math.floor(rng() * 3), ds: range(rng, -8, 8) });
      }
    } else if (roll < 0.82) {
      var dir = rng() < 0.5 ? 1 : -1;
      for (k = 0; k < 3; k++) {
        cells.push({ col: dir > 0 ? k : 2 - k, row: k, ds: range(rng, -6, 6) });
      }
    } else {
      var total = 3 + Math.floor(rng() * 2);
      for (k = 0; k < total; k++) {
        cells.push({ col: Math.floor(rng() * 3), row: Math.floor(rng() * 3), ds: range(rng, -8, 8) });
      }
    }

    var icyTheme = theme === 'ringworld';
    for (k = 0; k < cells.length; k++) {
      var cell = cells[k];
      var heavy = rng() < 0.18;
      var radius = heavy ? range(rng, 1.22, 1.46) : range(rng, 0.72, 1.05);
      var kind;
      if (icyTheme) kind = rng() < 0.72 ? 'ice' : 'rock';
      else kind = rng() < 0.68 ? 'rock' : 'ice';

      var extra = { hp: 1 };
      if (theme === 'belt' && kind === 'rock') extra.belt = true;
      if (kind === 'ice') extra.ring = false;
      addLaneRockAtCell(plan, rng, centerS + cell.ds, cell.col, cell.row, radius, kind, extra);

      if (rng() < 0.45) {
        var childKind = kind === 'rock' && rng() < 0.65 ? 'rock' : 'ice';
        var childExtra = { hp: 1 };
        if (theme === 'belt' && childKind === 'rock') childExtra.belt = true;
        if (childKind === 'ice') childExtra.ring = false;
        addLaneHazard(
          plan,
          childKind,
          centerS + cell.ds + range(rng, -3.2, 3.2),
          laneX(cell.col) + range(rng, -0.85, 0.85),
          laneY(cell.row) + range(rng, -0.68, 0.68),
          range(rng, 0.32, 0.58),
          childExtra
        );
      }
    }
  }

  function addPlasmaLink(plan, rng, hazard, star, palette) {
    var dx = hazard.x - star.x;
    var dy = hazard.y - star.y;
    var ds = hazard.s - star.s;
    var length = Math.sqrt(dx * dx + dy * dy + ds * ds) || 1;
    var start = {
      x: star.x + dx / length * star.radius * 0.96,
      y: star.y + dy / length * star.radius * 0.96,
      s: star.s + ds / length * star.radius * 0.96
    };
    var starSide = star.x >= 0 ? 1 : -1;
    addPlasmaTether(plan, rng, {
      x: start.x,
      y: start.y,
      s: start.s,
      bulgeX: starSide * range(rng, 1.6, 3.6),
      bulgeY: range(rng, -2.4, 2.4),
      bulgeS: range(rng, -7, 7)
    }, {
      x: hazard.x,
      y: hazard.y,
      s: hazard.s
    }, palette);
  }

  function addPlasmaBarrierChunk(plan, rng, theme, centerS) {
    var stars = [];
    for (var i = 0; i < plan.bodies.length; i++) {
      if (plan.bodies[i].kind === 'star') stars.push(plan.bodies[i]);
    }

    var cells = [];
    var horizontal = rng() < 0.5;
    if (rng() < 0.62) {
      if (horizontal) {
        var rBase = Math.floor(rng() * LANE_ROWS);
        for (var c = 0; c < LANE_COLS; c++) {
          cells.push({ col: c, row: rBase, ds: range(rng, -4, 4) });
        }
      } else {
        var cBase = Math.floor(rng() * LANE_COLS);
        for (var r = 0; r < LANE_ROWS; r++) {
          cells.push({ col: cBase, row: r, ds: range(rng, -4, 4) });
        }
      }
    } else {
      var c0 = Math.floor(rng() * 2);
      var r0 = Math.floor(rng() * 2);
      for (var cc = c0; cc <= c0 + 1; cc++) {
        for (var rr = r0; rr <= r0 + 1; rr++) {
          if (rng() < 0.15) continue;
          cells.push({ col: cc, row: rr, ds: range(rng, -4, 4) });
        }
      }
    }

    var placed = 0;
    for (var k = 0; k < cells.length; k++) {
      var cell = cells[k];
      var radius = range(rng, 0.74, 0.94);
      var star = stars.length ? stars[placed % stars.length] : null;
      var palette = star ? (star.palette || 'sun') : 'sun';
      var hazard = addLaneHazard(
        plan,
        'plasma',
        centerS + cell.ds,
        laneX(cell.col) + range(rng, -0.14, 0.14),
        laneY(cell.row) + range(rng, -0.12, 0.12),
        radius,
        { hp: 0, palette: palette }
      );
      if (!hazard) continue;
      placed++;
      if (star) addPlasmaLink(plan, rng, hazard, star, palette);
    }
  }

  /**
   * 在 3×3 航道截面内生成一片斜切椭圆碎星群。
   *
   * 碎星群厚度保持较薄、横向铺满多条航道，并沿安全路径留出天然缺口；
   * 全部石块可被舰炮击碎，与航道之外的装饰星带区分开。
   */
  function addLaneDebrisField(plan, rng, theme, centerS) {
    var halfDepth = range(rng, 5.0, 8.2);
    var slopeX = (rng() < 0.5 ? -1 : 1) * range(rng, 0.18, 0.34);
    var slopeY = (rng() < 0.5 ? -1 : 1) * range(rng, 0.08, 0.16);
    var rx = range(rng, 4.05, 4.55);
    var ry = range(rng, 2.75, 3.25);
    var roll = (rng() < 0.5 ? -1 : 1) * range(rng, 0.25, 0.7);
    var cosRoll = Math.cos(roll);
    var sinRoll = Math.sin(roll);
    var rocks = [];

    function fieldS(x, y, lateral) {
      return centerS + lateral + slopeX * x + slopeY * (y - ROUTE_Y);
    }

    var seeds = [];
    var attempts = 0;
    while (seeds.length < 20 && attempts < 420) {
      attempts++;
      var angle = rng() * TAU;
      var radial = Math.sqrt(rng()) * 0.94;
      var localX = Math.cos(angle) * rx * radial;
      var localY = Math.sin(angle) * ry * radial;
      var px = localX * cosRoll - localY * sinRoll;
      var py = ROUTE_Y + localX * sinRoll + localY * cosRoll;
      if (Math.abs(px) > CORRIDOR.halfW - 0.15) continue;
      if (Math.abs(py - ROUTE_Y) > CORRIDOR.halfH - 0.15) continue;
      var tooClose = false;
      for (var q = 0; q < seeds.length; q++) {
        var sdx = seeds[q].x - px;
        var sdy = seeds[q].y - py;
        if (sdx * sdx + sdy * sdy < 1.35 * 1.35) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) seeds.push({ x: px, y: py });
    }

    for (var i = 0; i < seeds.length; i++) {
      var seed = seeds[i];
      var big = rng() < 0.34;
      var radius = big ? range(rng, 0.96, 1.22) : range(rng, 0.68, 0.98);
      var lateral = range(rng, -halfDepth + 0.5, halfDepth - 0.5);
      var rock = addLaneHazard(
        plan,
        'rock',
        fieldS(seed.x, seed.y, lateral),
        seed.x,
        seed.y,
        radius,
        { hp: 1, field: true, fieldStyle: theme, phase: rng() * TAU }
      );
      if (rock) rocks.push(rock);

      var childCount = 2 + Math.floor(rng() * 3);
      for (var k = 0; k < childCount; k++) {
        var cx = seed.x + range(rng, -1.25, 1.25);
        var cy = seed.y + range(rng, -0.95, 0.95);
        var child = addLaneHazard(
          plan,
          'rock',
          fieldS(cx, cy, range(rng, -halfDepth + 0.3, halfDepth - 0.3)),
          cx,
          cy,
          range(rng, 0.28, 0.62),
          { hp: 1, field: true, fieldStyle: theme, phase: rng() * TAU }
        );
        if (child) rocks.push(child);
      }
    }

    var sStart = Infinity;
    var sEnd = -Infinity;
    for (var j = 0; j < rocks.length; j++) {
      sStart = Math.min(sStart, rocks[j].s - rocks[j].radius);
      sEnd = Math.max(sEnd, rocks[j].s + rocks[j].radius);
    }
    if (!rocks.length) {
      sStart = centerS - halfDepth;
      sEnd = centerS + halfDepth;
    }

    plan.fields.push({
      centerS: centerS,
      sStart: sStart,
      sEnd: sEnd,
      slopeX: slopeX,
      slopeY: slopeY,
      rockCount: rocks.length
    });
  }

  function buildLaneHazards(plan, rng, theme) {
    var contentStart = plan.contentStart;
    var contentEnd = plan.contentEnd;
    var length = contentEnd - contentStart;
    if (length < 60) return;

    var fieldS = contentStart + range(rng, 40, Math.min(72, length * 0.34));
    addLaneDebrisField(plan, rng, theme, fieldS);

    var s = contentStart + range(rng, 16, 26);
    while (s < contentEnd - 20) {
      if (Math.abs(s - fieldS) > 36) {
        if (rng() >= 0.12) {
          if ((theme === 'binary' || theme === 'corona') && rng() < 0.58) {
            addPlasmaBarrierChunk(plan, rng, theme, s);
          } else {
            addRockClusterChunk(plan, rng, theme, s);
          }
        }
      }
      s += range(rng, 68, 84);
    }
  }

  function isPickupSpotFree(plan, s, x, y, spacing) {
    for (var i = 0; i < plan.pickups.length; i++) {
      var pickup = plan.pickups[i];
      if (Math.abs(pickup.s - s) > spacing) continue;
      var dx = pickup.x - x;
      var dy = pickup.y - y;
      if (dx * dx + dy * dy < spacing * spacing * 0.55) return false;
    }
    return true;
  }

  function addSideGemCluster(plan, rng, centerS) {
    for (var attempt = 0; attempt < 10; attempt++) {
      var col = Math.floor(rng() * LANE_COLS);
      var row = Math.floor(rng() * LANE_ROWS);
      var pathPoint = lanePathPointAt(plan, centerS);
      var cx = laneX(col);
      var cy = laneY(row);
      if (Math.hypot(cx - pathPoint.x, cy - pathPoint.y) < 1.9) continue;

      var offsets = [
        { ds: -2.5, dx: 0, dy: 0 },
        { ds: -0.45, dx: 0.34, dy: 0.22 },
        { ds: 0.45, dx: -0.34, dy: 0.22 },
        { ds: 2.5, dx: 0, dy: 0 }
      ];
      var points = [];
      var clear = true;
      for (var i = 0; i < offsets.length; i++) {
        var s = centerS + offsets[i].ds;
        var x = clampPickupX(cx + offsets[i].dx);
        var y = clampPickupY(cy + offsets[i].dy);
        if (!isPickupPointClear(plan, s, x, y) || !isPickupSpotFree(plan, s, x, y, 1.7)) {
          clear = false;
          break;
        }
        points.push({ s: s, x: x, y: y });
      }
      if (!clear) continue;
      for (var k = 0; k < points.length; k++) {
        addGem(plan, points[k].s, points[k].x, points[k].y);
      }
      return true;
    }
    return false;
  }

  function addLanePowerup(plan, rng) {
    var length = plan.contentEnd - plan.contentStart;
    var desired = plan.contentStart + length * range(rng, 0.48, 0.68);
    var attempt;
    for (attempt = 0; attempt < 18; attempt++) {
      var s = attempt < 12
        ? desired + range(rng, -28, 28)
        : plan.contentStart + range(rng, 18, Math.max(19, length - 18));
      s = clamp(s, plan.contentStart + 10, plan.contentEnd - 10);
      var point = lanePathPointAt(plan, s);
      var x = clampPickupX(point.x + range(rng, -0.16, 0.16));
      var y = clampPickupY(point.y + range(rng, -0.14, 0.14));
      if (!isPickupPointClear(plan, s, x, y)) continue;
      if (!isPickupSpotFree(plan, s, x, y, 2.4)) continue;
      addPower(plan, s, x, y);
      return true;
    }

    for (var i = 0; i < plan.lanePath.length; i++) {
      var pt = plan.lanePath[i];
      if (!isPickupPointClear(plan, pt.s, pt.x, pt.y)) continue;
      for (var p = plan.pickups.length - 1; p >= 0; p--) {
        var pickup = plan.pickups[p];
        if (Math.abs(pickup.s - pt.s) < 2.5 &&
            Math.hypot(pickup.x - pt.x, pickup.y - pt.y) < 2.2) {
          plan.pickups.splice(p, 1);
        }
      }
      addPower(plan, pt.s, pt.x, pt.y);
      return true;
    }
    return false;
  }

  function buildLanePickups(plan, rng) {
    var start = plan.contentStart + 6;
    var end = plan.contentEnd - 6;
    if (end <= start) return;

    var s = start + range(rng, 0, 4);
    var spacing = range(rng, 4.8, 5.5);
    var index = 0;
    while (s <= end) {
      if (rng() < 0.9) {
        var point = lanePathPointAt(plan, s);
        var x = clampPickupX(point.x + range(rng, -0.22, 0.22));
        var y = clampPickupY(point.y + range(rng, -0.2, 0.2));
        if (isPickupPointClear(plan, s, x, y) && isPickupSpotFree(plan, s, x, y, 2.0)) {
          addGem(plan, s, x, y);
        }
      }
      if (index % 7 === 5 && s + 6 < end) {
        addSideGemCluster(plan, rng, s + 4.5);
      }
      s += spacing + range(rng, -0.35, 0.45);
      index++;
    }

    addLanePowerup(plan, rng);
  }

  function addNebula(plan, rng, palette) {
    var side = rng() < 0.5 ? -1 : 1;
    plan.bodies.push({
      kind: 'nebula',
      palette: palette || 'violet',
      s: plan.center + range(rng, -50, 55),
      x: side * range(rng, 24, 46),
      y: ROUTE_Y + range(rng, 4, 15),
      scale: range(rng, 88, 126),
      opacity: range(rng, 0.12, 0.2)
    });
  }

  function addGate(plan) {
    plan.bodies.push({
      kind: 'gate',
      s: plan.start + GATE_OFFSET,
      x: 0,
      y: ROUTE_Y,
      radius: 6.1,
      accent: plan.accent
    });
  }

  function addPlasmaTether(plan, rng, from, to, color) {
    var ctrl = {
      x: (from.x + to.x) * 0.5 + (from.bulgeX || 0),
      y: (from.y + to.y) * 0.5 + (from.bulgeY || 0),
      s: (from.s + to.s) * 0.5 + (from.bulgeS || 0)
    };

    var spanX = to.x - from.x;
    var spanY = to.y - from.y;
    var spanS = to.s - from.s;
    var distance = Math.sqrt(spanX * spanX + spanY * spanY + spanS * spanS);
    var steps = clamp(Math.round(distance / 2.4), 7, 22);
    for (var i = 1; i <= steps; i++) {
      var t = i / (steps + 1);
      var inv = 1 - t;
      var bx = inv * inv * from.x + 2 * inv * t * ctrl.x + t * t * to.x;
      var by = inv * inv * from.y + 2 * inv * t * ctrl.y + t * t * to.y;
      var bs = inv * inv * from.s + 2 * inv * t * ctrl.s + t * t * to.s;

      plan.bodies.push({
        kind: 'plasmaBead',
        s: bs,
        x: bx,
        y: by,
        color: color || 'sun',
        size: (1.18 - t * 0.48) * range(rng, 0.85, 1.14),
        phase: i * 0.8
      });
    }
  }

  /* ------------------------------------------------------------------------
     星区主题 1：环行星系

     行星环以行星为圆心、按航线局部坐标逐段生成。星环本身不参与碰撞，
     因此无需为跑道切出缺口，完整环带可以自然穿过航道。
     ------------------------------------------------------------------------ */

  function buildRingworld(plan, rng) {
    var side = rng() < 0.5 ? -1 : 1;
    var radius = range(rng, 4.3, 5.6) * CELESTIAL_BODY_SCALE;
    var planetX = side * (radius + range(rng, 8.5, 11.5));
    var planetY = ROUTE_Y + range(rng, -0.28, 0.28) * radius;
    var centerS = plan.center + range(rng, -24, 24);
    var skin = pick(rng, RINGWORLD_SKINS);
    var tilt = range(rng, 0.14, 0.26);
    var ringMid = radius * range(rng, 1.55, 1.85);
    var ringWidth = radius * range(rng, 0.12, 0.17);

    var ringInstances = [];

    function buildBand(segmentCount, baseRadius, width, thickness) {
      for (var i = 0; i < segmentCount; i++) {
        var theta = ((i + 0.5) / segmentCount) * TAU;
        var ringRadius = baseRadius + range(rng, -0.36, 0.36) * (radius / 5);

        ringInstances.push({
          radius: ringRadius,
          theta: theta,
          tilt: tilt,
          length: 2 * ringRadius * Math.tan(Math.PI / segmentCount) * 1.08,
          width: width * range(rng, 0.86, 1.12),
          thickness: thickness
        });
      }
    }

    buildBand(104, ringMid, ringWidth, radius * 0.028);
    buildBand(78, ringMid + ringWidth + radius * 0.08, ringWidth * 0.24, radius * 0.016);

    plan.bodies.push({
      kind: 'ringPlanet',
      s: centerS,
      x: planetX,
      y: planetY,
      radius: radius,
      skin: skin,
      moon: rng() < 0.65,
      ring: {
        instances: ringInstances
      }
    });

    addNebula(plan, rng, 'cool');
  }

  /* ------------------------------------------------------------------------
     星区主题 2：碎星带

     恒星位于航线侧方，碎星带以恒星为中心铺开。星带与航线重合的
     部分被清出一条蜿蜒通道，通道两侧的带内岩石即碰撞障碍。
     ------------------------------------------------------------------------ */

  function buildBelt(plan, rng) {
    var side = rng() < 0.5 ? -1 : 1;
    var centerS = plan.center + range(rng, -18, 18);
    var starRadius = range(rng, 3.4, 4.6) * CELESTIAL_BODY_SCALE;
    var starX = side * (starRadius + range(rng, 14, 18));
    var beltMid = Math.abs(starX) + range(rng, 0.8, 1.7);
    var beltHalfWidth = range(rng, 4.0, 5.0);
    var inner = beltMid - beltHalfWidth;
    var outer = beltMid + beltHalfWidth * 0.9;
    var tilt = range(rng, 0.04, 0.12);
    var sinTilt = Math.sin(tilt);
    var cosTilt = Math.cos(tilt);

    plan.bodies.push({
      kind: 'star',
      s: centerS,
      x: starX,
      y: ROUTE_Y,
      radius: starRadius,
      palette: pick(rng, BELT_STAR_PALETTES),
      corona: starRadius * 2.8,
      disk: true,
      diskRadius: starRadius * 1.9,
      diskTilt: 0.32
    });

    var instances = [];
    var instanceCount = 180;
    for (var i = 0; i < instanceCount; i++) {
      var theta = (i / instanceCount) * TAU + range(rng, -0.025, 0.025);
      var ringRadius = range(rng, inner, outer);
      var x = starX + ringRadius * Math.cos(theta);
      var y = ROUTE_Y + ringRadius * Math.sin(theta) * sinTilt + range(rng, -0.3, 0.3);
      var s = centerS + ringRadius * Math.sin(theta) * cosTilt;

      if (Math.abs(x) < CORRIDOR.halfW && Math.abs(y - ROUTE_Y) < CORRIDOR.halfH) continue;

      var rockScale = range(rng, 0.22, 0.72);
      instances.push({
        lx: x - starX,
        ly: y - ROUTE_Y,
        lz: centerS - s,
        s: s,
        radius: rockScale * 0.95,
        scale: rockScale,
        rx: rng() * TAU,
        ry: rng() * TAU,
        rz: rng() * TAU
      });
    }

    plan.bodies.push({
      kind: 'belt',
      s: centerS,
      x: starX,
      y: ROUTE_Y,
      inner: inner,
      outer: outer,
      tilt: tilt,
      instances: instances
    });

    addNebula(plan, rng, 'warm');
  }

  /* ------------------------------------------------------------------------
     星区主题 3：双星引力廊

     两颗恒星位于航线两侧，等离子流从恒星表面延伸到航道边缘。
     航线从双星之间的引力鞍部穿过，等离子团位于安全曲线两侧。
     ------------------------------------------------------------------------ */

  function buildBinary(plan, rng) {
    var side = rng() < 0.5 ? -1 : 1;
    var centerS = plan.center + range(rng, -12, 12);
    var radiusA = range(rng, 2.6, 3.2) * CELESTIAL_BODY_SCALE;
    var radiusB = range(rng, 2.4, 3.0) * CELESTIAL_BODY_SCALE;
    var ax = -side * range(rng, 20, 24);
    var ay = ROUTE_Y + range(rng, 13, 17);
    var bx = side * range(rng, 20, 24);
    var by = ROUTE_Y - range(rng, 11, 15);
    var sa = centerS - range(rng, 14, 20);
    var sb = centerS + range(rng, 14, 20);

    plan.bodies.push({
      kind: 'star',
      s: sa,
      x: ax,
      y: ay,
      radius: radiusA,
      palette: 'ember',
      corona: radiusA * 2.9,
      disk: true,
      diskRadius: radiusA * 1.7,
      diskTilt: 0.55
    });
    plan.bodies.push({
      kind: 'star',
      s: sb,
      x: bx,
      y: by,
      radius: radiusB,
      palette: 'ice',
      corona: radiusB * 2.9,
      disk: true,
      diskRadius: radiusB * 1.7,
      diskTilt: -0.42
    });

    addNebula(plan, rng, 'violet');
  }

  /* ------------------------------------------------------------------------
     星区主题 4：耀斑之海

     恒星紧贴航线一侧，日珥弧从恒星表面伸入航道。安全航线位于
     恒星另一侧，玩家必须贴着恒星边缘飞过，避开周期性喷发的等离子流。
     ------------------------------------------------------------------------ */

  function buildCorona(plan, rng) {
    var side = rng() < 0.5 ? -1 : 1;
    var radius = range(rng, 7.0, 8.4) * CELESTIAL_BODY_SCALE;
    var starX = side * (radius + range(rng, 13, 17));
    var starY = ROUTE_Y + range(rng, -2.6, 2.6);
    var centerS = plan.center + range(rng, -12, 12);

    plan.bodies.push({
      kind: 'star',
      s: centerS,
      x: starX,
      y: starY,
      radius: radius,
      palette: 'sun',
      corona: radius * 2.3,
      disk: false
    });

    addNebula(plan, rng, 'warm');
  }

  /* ------------------------------------------------------------------------
     星区生成入口
     ------------------------------------------------------------------------ */

  function forkThemes(index, runSeed) {
    var base = sectorTheme(index, runSeed);
    var previous = index > 0 ? sectorTheme(index - 1, runSeed) : null;
    var rng = makeRng(hashSeed((runSeed | 0) ^ Math.imul(index + 1, 0x7f4a7c15)));
    var candidates = [];
    var i;
    for (i = 0; i < THEMES.length; i++) {
      if (THEMES[i] !== base && THEMES[i] !== previous) candidates.push(THEMES[i]);
    }
    if (!candidates.length) {
      for (i = 0; i < THEMES.length; i++) {
        if (THEMES[i] !== base) candidates.push(THEMES[i]);
      }
    }
    var second = candidates[Math.floor(rng() * candidates.length)];
    if (rng() < 0.5) return { left: base, right: second };
    return { left: second, right: base };
  }

  function createSector(index, runSeed, options) {
    options = options || {};
    var theme = options.theme || sectorTheme(index, runSeed);
    var info = THEME_INFO[theme];
    var nameSalt = options.nameSalt || 0;
    var seed = hashSeed(
      (runSeed | 0) ^
      Math.imul(index + 1, 0x9e3779b1) ^
      Math.imul(nameSalt + 1, 0x85ebca6b)
    );
    var rng = makeRng(seed);
    var start = index * SECTOR_LENGTH;
    var contentStart = options.contentStart !== undefined
      ? options.contentStart
      : start + NORMAL_CONTENT_START;
    var contentEnd = start + SECTOR_LENGTH - SECTOR_CONTENT_END;

    var plan = {
      index: index,
      theme: theme,
      name: makeSectorName(index, runSeed, nameSalt),
      themeName: info.name,
      themeNameEn: info.nameEn,
      code: info.code,
      subtitle: info.subtitle,
      subtitleEn: info.subtitleEn,
      accent: info.accent,
      branchSide: options.branchSide || null,
      fork: !!options.isFork,
      start: start,
      end: start + SECTOR_LENGTH,
      center: start + SECTOR_LENGTH * 0.5,
      contentStart: contentStart,
      contentEnd: contentEnd,
      lanePath: [],
      bodies: [],
      hazards: [],
      pickups: [],
      fields: [],
      powerCount: 0
    };

    if (!options.skipGate) addGate(plan);
    buildLanePath(plan, rng);

    if (theme === 'ringworld') buildRingworld(plan, rng);
    else if (theme === 'belt') buildBelt(plan, rng);
    else if (theme === 'binary') buildBinary(plan, rng);
    else buildCorona(plan, rng);

    buildLaneHazards(plan, rng, theme);
    buildLanePickups(plan, rng);
    return plan;
  }

  function createForkSector(index, runSeed) {
    var themes = forkThemes(index, runSeed);
    var start = index * SECTOR_LENGTH;
    var mergeStartS = start + FORK_MERGE_IN_START_OFFSET;
    var mergeEndS = mergeStartS + FORK_MERGE_IN_LEN;
    var splitS = mergeEndS + FORK_APPROACH_LEN;
    var ringS = splitS + FORK_BRANCH_LEN;
    var expandEndS = ringS + FORK_EXPAND_LEN;
    var contentStart = expandEndS + FORK_CONTENT_CLEARANCE;
    var forkRng = makeRng(
      hashSeed((runSeed | 0) ^ Math.imul(index + 1, 0x2c1b3c6d) ^ 0x5bd1e995)
    );
    var centerMergeSide = forkRng() < 0.5 ? -1 : 1;
    var left = createSector(index, runSeed, {
      theme: themes.left,
      branchSide: 'left',
      isFork: true,
      skipGate: true,
      nameSalt: 17,
      contentStart: contentStart
    });
    var rightSalt = 43;
    var right = createSector(index, runSeed, {
      theme: themes.right,
      branchSide: 'right',
      isFork: true,
      skipGate: true,
      nameSalt: rightSalt,
      contentStart: contentStart
    });
    var guard = 0;
    while (right.name === left.name && guard < 8) {
      rightSalt += 31;
      right = createSector(index, runSeed, {
        theme: themes.right,
        branchSide: 'right',
        isFork: true,
        skipGate: true,
        nameSalt: rightSalt,
        contentStart: contentStart
      });
      guard++;
    }

    return {
      index: index,
      start: start,
      end: start + SECTOR_LENGTH,
      center: start + SECTOR_LENGTH * 0.5,
      mergeStartS: mergeStartS,
      mergeEndS: mergeEndS,
      splitS: splitS,
      decisionS: splitS,
      ringS: ringS,
      expandEndS: expandEndS,
      contentStart: contentStart,
      centerMergeSide: centerMergeSide,
      left: left,
      right: right
    };
  }

  global.AstroPatterns = {
    TAU: TAU,
    ROUTE_Y: ROUTE_Y,
    CORRIDOR: CORRIDOR,
    LANE_COLS: LANE_COLS,
    LANE_ROWS: LANE_ROWS,
    LANE_X: LANE_X,
    LANE_Y: LANE_Y,
    SHIP_RADIUS: SHIP_RADIUS,
    SECTOR_LENGTH: SECTOR_LENGTH,
    GATE_OFFSET: GATE_OFFSET,
    FORK_INTERVAL: FORK_INTERVAL,
    FORK_MERGE_IN_START_OFFSET: FORK_MERGE_IN_START_OFFSET,
    FORK_MERGE_IN_LEN: FORK_MERGE_IN_LEN,
    FORK_APPROACH_LEN: FORK_APPROACH_LEN,
    FORK_BRANCH_LEN: FORK_BRANCH_LEN,
    FORK_EXPAND_LEN: FORK_EXPAND_LEN,
    FORK_CONTENT_CLEARANCE: FORK_CONTENT_CLEARANCE,
    FORK_APPROACH_COL_X: FORK_APPROACH_COL_X,
    FORK_BRANCH_X: FORK_BRANCH_X,
    FORK_PORTAL_RADIUS: FORK_PORTAL_RADIUS,
    FORK_RETIRE_MARGIN: FORK_RETIRE_MARGIN,
    TIER_THRESHOLDS: TIER_THRESHOLDS,
    THEMES: THEMES,
    THEME_INFO: THEME_INFO,
    routeX: routeX,
    routeY: routeY,
    routeXPrime: routeXPrime,
    routeYPrime: routeYPrime,
    tierForDistance: tierForDistance,
    sectorTheme: sectorTheme,
    sectorName: makeSectorName,
    sectorTitle: sectorTitle,
    sectorSubtitle: sectorSubtitle,
    sectorCode: sectorCode,
    isForkSector: isForkSector,
    createForkSector: createForkSector,
    sectorIndexAt: function (distance) {
      return Math.max(0, Math.floor(distance / SECTOR_LENGTH));
    },
    createSector: createSector
  };
})(window);
