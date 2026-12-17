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
  var CORRIDOR = { halfW: 4.25, halfH: 2.25 };
  var SECTOR_LENGTH = 480;
  var GATE_OFFSET = 18;
  var GATE_CLEARANCE = 34;
  var FORK_INTERVAL = 4;
  var FORK_DECISION_OFFSET = 48;
  var SECTOR_NAME_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var CELESTIAL_BODY_SCALE = 5;
  var FIELD_CENTER_OFFSET_MIN = 110;
  var FIELD_CENTER_OFFSET_MAX = 128;
  var FIELD_THICKNESS_MIN = 10;
  var FIELD_THICKNESS_MAX = 20;
  var FIELD_MAJOR_RADIUS_MIN = 14;
  var FIELD_MAJOR_RADIUS_MAX = 15;
  var FIELD_MINOR_RADIUS_MIN = 10.5;
  var FIELD_MINOR_RADIUS_MAX = 13;
  var FIELD_ROLL_MIN = 0.35;
  var FIELD_ROLL_MAX = 0.85;
  var FIELD_SLOPE_X_MIN = 0.22;
  var FIELD_SLOPE_X_MAX = 0.42;
  var FIELD_SLOPE_Y_MIN = 0.12;
  var FIELD_SLOPE_Y_MAX = 0.24;
  var FIELD_STATIC_CLEARANCE = 0.62;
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

  function findClearPickupPoint(plan, s, preferredX, preferredY) {
    var x = clampPickupX(preferredX);
    var y = clampPickupY(preferredY);
    if (isPickupPointClear(plan, s, x, y)) return { x: x, y: y };

    var radii = [0.8, 1.6, 2.4, 3.2];
    for (var r = 0; r < radii.length; r++) {
      for (var d = 0; d < 8; d++) {
        var angle = (d / 8) * TAU;
        var candidateX = clampPickupX(preferredX + Math.cos(angle) * radii[r]);
        var candidateY = clampPickupY(preferredY + Math.sin(angle) * radii[r]);
        if (isPickupPointClear(plan, s, candidateX, candidateY)) {
          return { x: candidateX, y: candidateY };
        }
      }
    }
    return null;
  }

  function addGemTrail(plan, s0, s1, xFn, yFn, spacing) {
    var length = Math.abs(s1 - s0);
    spacing = spacing || 5.2;
    var count = Math.max(1, Math.round(length / spacing));
    for (var i = 0; i <= count; i++) {
      var u = i / count;
      var s = s0 + (s1 - s0) * u;
      var point = findClearPickupPoint(plan, s, xFn(s), yFn(s));
      if (point) addGem(plan, s, point.x, point.y);
    }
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

  /**
   * 生成一片旋转椭圆形的斜切碎星群。
   *
   * 碎星群在横截面内呈随机旋转的椭圆分布，在航线方向上保持较浅厚度，
   * 并以随机倾角斜切航道，避免矩形边界和沿航线形成管道。全部石块都是
   * 可碰撞、可击碎的实体障碍；锚点岩块保证任意固定飞行坐标都会撞上
   * 障碍，岩群之间的天然空档则提供穿行路线。
   */
  function addDebrisField(plan, rng, theme) {
    var centerS = plan.start + range(rng, FIELD_CENTER_OFFSET_MIN, FIELD_CENTER_OFFSET_MAX);
    var halfDepth = range(rng, FIELD_THICKNESS_MIN, FIELD_THICKNESS_MAX) * 0.5;
    var slopeX = (rng() < 0.5 ? -1 : 1) * range(rng, FIELD_SLOPE_X_MIN, FIELD_SLOPE_X_MAX);
    var slopeY = (rng() < 0.5 ? -1 : 1) * range(rng, FIELD_SLOPE_Y_MIN, FIELD_SLOPE_Y_MAX);
    var majorRadius = range(rng, FIELD_MAJOR_RADIUS_MIN, FIELD_MAJOR_RADIUS_MAX);
    var minorRadius = range(rng, FIELD_MINOR_RADIUS_MIN, FIELD_MINOR_RADIUS_MAX);
    var roll = (rng() < 0.5 ? -1 : 1) * range(rng, FIELD_ROLL_MIN, FIELD_ROLL_MAX);
    var cosRoll = Math.cos(roll);
    var sinRoll = Math.sin(roll);
    var rocks = [];

    function fieldBandS(x, y, lateral) {
      return centerS + lateral +
        slopeX * x +
        slopeY * (y - ROUTE_Y);
    }

    function ellipsePoint(radiusFraction, angle) {
      var localX = Math.cos(angle) * majorRadius * radiusFraction;
      var localY = Math.sin(angle) * minorRadius * radiusFraction;
      return {
        x: localX * cosRoll - localY * sinRoll,
        y: ROUTE_Y + localX * sinRoll + localY * cosRoll
      };
    }

    function insideField(x, y) {
      var dx = x;
      var dy = y - ROUTE_Y;
      var localX = dx * cosRoll + dy * sinRoll;
      var localY = -dx * sinRoll + dy * cosRoll;
      var nx = localX / majorRadius;
      var ny = localY / minorRadius;
      return nx * nx + ny * ny <= 1;
    }

    function conflictsWithPickup(s, x, y, radius) {
      for (var i = 0; i < plan.pickups.length; i++) {
        var pickup = plan.pickups[i];
        if (Math.abs(pickup.s - s) > radius + 2.0) continue;
        var dx = pickup.x - x;
        var dy = pickup.y - y;
        if (dx * dx + dy * dy < (radius + 1.7) * (radius + 1.7)) return true;
      }
      return false;
    }

    function addRock(x, y, lateral, radius) {
      if (!insideField(x, y)) return null;
      if (lateral < -halfDepth || lateral > halfDepth) return null;

      var s = fieldBandS(x, y, lateral);
      if (s < plan.start + 42 || s > plan.end - 36) return null;
      if (conflictsWithPickup(s, x, y, radius)) return null;

      var rock = addHazard(plan, 'rock', s, x, y, radius, {
        hp: 1,
        field: true,
        fieldStyle: theme,
        phase: rng() * TAU
      });
      if (rock) rocks.push(rock);
      return rock;
    }

    for (var anchorCol = 0; anchorCol < 5; anchorCol++) {
      for (var anchorRow = 0; anchorRow < 2; anchorRow++) {
        addRock(
          -3.2 + anchorCol * 1.6 + range(rng, -0.1, 0.1),
          0.15 + anchorRow * 1.7 + range(rng, -0.1, 0.1),
          range(rng, -halfDepth + 0.8, halfDepth - 0.8),
          range(rng, 0.9, 1.05)
        );
      }
    }

    var clusters = [];
    var clusterTarget = 25;
    var clusterAttempts = 0;
    while (clusters.length < clusterTarget && clusterAttempts < 600) {
      clusterAttempts++;
      var clusterAngle = rng() * TAU;
      var clusterRadius = Math.sqrt(rng()) * 0.88;
      var clusterPoint = ellipsePoint(clusterRadius, clusterAngle);
      var tooClose = false;
      for (var c = 0; c < clusters.length; c++) {
        var clusterDx = clusterPoint.x - clusters[c].x;
        var clusterDy = clusterPoint.y - clusters[c].y;
        if (clusterDx * clusterDx + clusterDy * clusterDy < 3.7 * 3.7) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) clusters.push(clusterPoint);
    }

    var lateralSpread = Math.min(0.9, halfDepth * 0.2);
    for (var ci = 0; ci < clusters.length; ci++) {
      var clusterX = clusters[ci].x;
      var clusterY = clusters[ci].y;
      var clusterLateral = range(rng, -halfDepth + lateralSpread, halfDepth - lateralSpread);

      addRock(
        clusterX,
        clusterY,
        clusterLateral,
        range(rng, 0.85, 1.08)
      );

      var clusterRocks = 4 + Math.floor(rng() * 4);
      for (var k = 0; k < clusterRocks; k++) {
        addRock(
          clusterX + range(rng, -1.5, 1.5),
          clusterY + range(rng, -1.2, 1.2),
          clusterLateral + range(rng, -lateralSpread, lateralSpread),
          range(rng, 0.3, 0.66)
        );
      }
    }

    for (var i = 0; i < 12; i++) {
      var scatterPoint = ellipsePoint(Math.sqrt(rng()) * 0.93, rng() * TAU);
      addRock(
        scatterPoint.x,
        scatterPoint.y,
        range(rng, -halfDepth + 0.4, halfDepth - 0.4),
        range(rng, 0.3, 0.68)
      );
    }

    var coverXMin = -CORRIDOR.halfW + 0.35;
    var coverXMax = CORRIDOR.halfW - 0.35;
    var coverYMin = ROUTE_Y - CORRIDOR.halfH + 0.35;
    var coverYMax = ROUTE_Y + CORRIDOR.halfH - 0.35;
    for (var gx = coverXMin; gx <= coverXMax + 0.001; gx += 0.65) {
      for (var gy = coverYMin; gy <= coverYMax + 0.001; gy += 0.6) {
        var covered = false;
        for (var r = 0; r < rocks.length; r++) {
          var rock = rocks[r];
          var cover = rock.radius + FIELD_STATIC_CLEARANCE;
          var dx = gx - rock.x;
          var dy = gy - rock.y;
          if (dx * dx + dy * dy <= cover * cover) {
            covered = true;
            break;
          }
        }
        if (!covered) {
          addRock(
            gx + range(rng, -0.2, 0.2),
            gy + range(rng, -0.2, 0.2),
            range(rng, -halfDepth + 0.8, halfDepth - 0.8),
            range(rng, 0.72, 0.92)
          );
        }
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

    var safeX = function (s) {
      return Math.sin((s - centerS) * 0.062) * 2.05;
    };
    var safeY = function (s) {
      return ROUTE_Y + Math.sin((s - centerS) * 0.05 + 0.4) * 0.9;
    };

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

    addPower(plan, centerS + 96, safeX(centerS + 96), safeY(centerS + 96));
    addNebula(plan, rng, 'cool');
    return { safeX: safeX, safeY: safeY };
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

    var safeX = function (s) {
      return Math.sin((s - centerS) * 0.066) * 2.05;
    };
    var safeY = function (s) {
      return ROUTE_Y + Math.sin((s - centerS) * 0.052 + 0.4) * 0.85;
    };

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

      var dx = x - safeX(s);
      var dy = y - safeY(s);
      if (dx * dx + dy * dy < 2.15 * 2.15) continue;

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

    var offsets = [-16, -7, 2, 10, 19];
    for (var k = 0; k < offsets.length; k++) {
      var sHazard = centerS + offsets[k];
      var safe = safeX(sHazard);
      var hazardSide = k % 2 === 0 ? -1 : 1;
      var hazardRadius = range(rng, 0.58, 0.82);
      var hazardX = safe + hazardSide * range(rng, 2.05, 2.65);

      if (Math.abs(hazardX - safe) < hazardRadius + 1.05) {
        hazardX = safe + hazardSide * (hazardRadius + 1.2);
      }
      hazardX = clamp(hazardX, -CORRIDOR.halfW + 0.2, CORRIDOR.halfW - 0.2);
      if (Math.abs(hazardX - safe) < hazardRadius + 0.95) continue;

      var hazardY = clamp(
        ROUTE_Y + range(rng, -1.25, 1.25),
        ROUTE_Y - CORRIDOR.halfH + 0.4,
        ROUTE_Y + CORRIDOR.halfH - 0.4
      );

      addHazard(plan, 'rock', sHazard, hazardX, hazardY, hazardRadius, {
        hp: 1,
        tint: 'rock',
        belt: true
      });

      if (rng() < 0.55) {
        var secondX = safe - hazardSide * range(rng, 2.3, 3.0);
        if (Math.abs(secondX) < CORRIDOR.halfW - 0.15 &&
            Math.abs(secondX - safe) > 1.9) {
          addHazard(plan, 'ice', sHazard + range(rng, -2.2, 2.2), secondX,
            ROUTE_Y + range(rng, -1.1, 1.1), range(rng, 0.5, 0.68), {
              hp: 1,
              ring: false
            });
        }
      }
    }

    addPower(plan, centerS + 102, safeX(centerS + 102), safeY(centerS + 102));
    addNebula(plan, rng, 'warm');
    return { safeX: safeX, safeY: safeY };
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

    var safeX = function (s) {
      return Math.sin((s - centerS) * 0.06 + 0.35) * 2.0;
    };
    var safeY = function (s) {
      return ROUTE_Y + Math.sin((s - centerS) * 0.05 + 0.7) * 0.85;
    };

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

    var offsets = [-38, -18, 2, 22, 42];
    for (var k = 0; k < offsets.length; k++) {
      var sHazard = centerS + offsets[k];
      var safe = safeX(sHazard);
      var fromA = k % 2 === 0;
      var star = fromA ? { x: ax, y: ay, s: sa, r: radiusA } : { x: bx, y: by, s: sb, r: radiusB };
      var starSide = star.x - safe >= 0 ? 1 : -1;
      var hazardRadius = range(rng, 0.72, 0.9);
      var hazardX = safe + starSide * range(rng, 2.45, 2.85);
      hazardX = clamp(hazardX, -CORRIDOR.halfW + 0.15, CORRIDOR.halfW - 0.15);

      if (Math.abs(hazardX - safe) < hazardRadius + 1.15) {
        hazardX = safe - starSide * range(rng, 2.45, 2.85);
        hazardX = clamp(hazardX, -CORRIDOR.halfW + 0.15, CORRIDOR.halfW - 0.15);
      }
      if (Math.abs(hazardX - safe) < hazardRadius + 1.0) continue;

      var hazardY = clamp(
        ROUTE_Y + range(rng, -1.05, 1.05),
        ROUTE_Y - CORRIDOR.halfH + 0.35,
        ROUTE_Y + CORRIDOR.halfH - 0.35
      );
      var palette = fromA ? 'ember' : 'ice';

      addHazard(plan, 'plasma', sHazard, hazardX, hazardY, hazardRadius, {
        hp: 0,
        palette: palette
      });

      var dx = hazardX - star.x;
      var dy = hazardY - star.y;
      var ds = sHazard - star.s;
      var length = Math.sqrt(dx * dx + dy * dy + ds * ds) || 1;
      var start = {
        x: star.x + dx / length * star.r * 0.96,
        y: star.y + dy / length * star.r * 0.96,
        s: star.s + ds / length * star.r * 0.96
      };

      addPlasmaTether(plan, rng, {
        x: start.x,
        y: start.y,
        s: start.s,
        bulgeX: starSide * range(rng, 1.8, 3.8),
        bulgeY: fromA ? range(rng, 1.5, 3.5) : -range(rng, 1.5, 3.5),
        bulgeS: range(rng, -7, 7)
      }, { x: hazardX, y: hazardY, s: sHazard }, palette);
    }

    addPower(plan, centerS + 106, safeX(centerS + 106), safeY(centerS + 106));
    addNebula(plan, rng, 'violet');
    return { safeX: safeX, safeY: safeY };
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

    var safeX = function (s) {
      return -side * 0.9 + Math.sin((s - centerS) * 0.062 + 0.4) * 2.0;
    };
    var safeY = function (s) {
      return ROUTE_Y + Math.sin((s - centerS) * 0.05 + 1.1) * 0.85;
    };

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

    var offsets = [-44, -12, 22, 56];
    for (var k = 0; k < offsets.length; k++) {
      var sHazard = centerS + offsets[k];
      var safe = safeX(sHazard);
      var hazardRadius = range(rng, 0.72, 0.9);
      var targetY = clamp(
        safeY(sHazard) + (k % 2 === 0 ? 1 : -1) * range(rng, 1.0, 1.7),
        ROUTE_Y - CORRIDOR.halfH + 0.35,
        ROUTE_Y + CORRIDOR.halfH - 0.35
      );
      var targetX = side * range(rng, 1.25, 2.1);

      if (Math.abs(targetX - safe) < hazardRadius + 1.15) {
        targetX = side * (Math.abs(safe) + hazardRadius + 1.3);
      }
      targetX = clamp(targetX, -CORRIDOR.halfW + 0.2, CORRIDOR.halfW - 0.2);
      if (Math.abs(targetX - safe) < hazardRadius + 1.0) continue;

      addHazard(plan, 'plasma', sHazard, targetX, targetY, hazardRadius, {
        hp: 0,
        palette: 'sun'
      });

      var dx = targetX - starX;
      var dy = targetY - starY;
      var ds = sHazard - centerS;
      var length = Math.sqrt(dx * dx + dy * dy + ds * ds) || 1;
      var start = {
        x: starX + dx / length * radius * 0.96,
        y: starY + dy / length * radius * 0.96,
        s: centerS + ds / length * radius * 0.96
      };

      addPlasmaTether(plan, rng, {
        x: start.x,
        y: start.y,
        s: start.s,
        bulgeX: side * range(rng, 2.5, 4.5),
        bulgeY: range(rng, -2.5, 2.5),
        bulgeS: range(rng, -10, 10)
      }, { x: targetX, y: targetY, s: sHazard }, 'sun');
    }

    addPower(plan, centerS + 112, safeX(centerS + 112), safeY(centerS + 112));
    addNebula(plan, rng, 'warm');
    return { safeX: safeX, safeY: safeY };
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
      bodies: [],
      hazards: [],
      pickups: [],
      fields: [],
      powerCount: 0
    };

    if (!options.skipGate) addGate(plan);

    var route;
    if (theme === 'ringworld') route = buildRingworld(plan, rng);
    else if (theme === 'belt') route = buildBelt(plan, rng);
    else if (theme === 'binary') route = buildBinary(plan, rng);
    else route = buildCorona(plan, rng);

    addDebrisField(plan, rng, theme);
    addGemTrail(plan, plan.start + 44, plan.end - 30, route.safeX, route.safeY, 5.4);
    return plan;
  }

  function createForkSector(index, runSeed) {
    var themes = forkThemes(index, runSeed);
    var left = createSector(index, runSeed, {
      theme: themes.left,
      branchSide: 'left',
      isFork: true,
      skipGate: true,
      nameSalt: 17
    });
    var rightSalt = 43;
    var right = createSector(index, runSeed, {
      theme: themes.right,
      branchSide: 'right',
      isFork: true,
      skipGate: true,
      nameSalt: rightSalt
    });
    var guard = 0;
    while (right.name === left.name && guard < 8) {
      rightSalt += 31;
      right = createSector(index, runSeed, {
        theme: themes.right,
        branchSide: 'right',
        isFork: true,
        skipGate: true,
        nameSalt: rightSalt
      });
      guard++;
    }

    var start = index * SECTOR_LENGTH;
    return {
      index: index,
      start: start,
      end: start + SECTOR_LENGTH,
      center: start + SECTOR_LENGTH * 0.5,
      decisionS: start + FORK_DECISION_OFFSET,
      left: left,
      right: right
    };
  }

  global.AstroPatterns = {
    TAU: TAU,
    ROUTE_Y: ROUTE_Y,
    CORRIDOR: CORRIDOR,
    SECTOR_LENGTH: SECTOR_LENGTH,
    GATE_OFFSET: GATE_OFFSET,
    FORK_INTERVAL: FORK_INTERVAL,
    FORK_DECISION_OFFSET: FORK_DECISION_OFFSET,
    FIELD_CENTER_OFFSET_MIN: FIELD_CENTER_OFFSET_MIN,
    FIELD_CENTER_OFFSET_MAX: FIELD_CENTER_OFFSET_MAX,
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
