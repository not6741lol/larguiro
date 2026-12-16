/* ============================================================
   Limpia la Casa de Larguiro — motor del juego
   Generación de suciedad, fregado, robot, pistas, partículas...
   ============================================================ */
(function () {
  'use strict';

  const D = window.LarguiroData;
  const B = D.BASE;
  const LEVELS = D.LEVELS;
  const A = window.LarguiroArt;
  const r = A.r;
  const S = window.LarguiroSprites;
  const SFX = window.LarguiroSound;

  const W = B.W, H = B.H, CELL = B.CELL, GW = B.GW, GH = B.GH;
  const SIZE = GW * GH;
  const SAVE_KEY = 'larguiro-save-v1';

  /* ============================================================
     UTILIDADES
     ============================================================ */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function idxOf(gx, gy) { return gy * GW + gx; }
  function cellX(idx) { return (idx % GW) * CELL + CELL / 2; }
  function cellY(idx) { return Math.floor(idx / GW) * CELL + CELL / 2; }
  function cellPxX(idx) { return (idx % GW) * CELL; }
  function cellPxY(idx) { return Math.floor(idx / GW) * CELL; }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function emit(name, payload) {
    const app = window.LarguiroApp;
    if (!app) return;
    const fn = app['on' + name.charAt(0).toUpperCase() + name.slice(1)];
    if (typeof fn === 'function') fn(payload);
  }

  /* ============================================================
     GUARDADO
     ============================================================ */
  function defaultSave() {
    return {
      version: 1,
      coins: 0,
      unlocked: 0,
      upgrades: { brush: 0, soap: 0, robot: 0, tip: 0 },
      levels: {},
      muted: false
    };
  }

  function sanitizeSave(raw) {
    const d = defaultSave();
    if (!raw || typeof raw !== 'object') return d;
    d.coins = Math.max(0, Math.floor(Number(raw.coins) || 0));
    d.muted = !!raw.muted;
    d.unlocked = clamp(Math.floor(Number(raw.unlocked) || 0), 0, LEVELS.length - 1);
    D.UPGRADES.forEach((u) => {
      const v = raw.upgrades && raw.upgrades[u.id];
      d.upgrades[u.id] = clamp(Math.floor(Number(v) || 0), 0, 3);
    });
    if (raw.levels && typeof raw.levels === 'object') {
      LEVELS.forEach((lv, i) => {
        const l = raw.levels[lv.id];
        if (l && l.completed) {
          d.levels[lv.id] = {
            completed: true,
            stars: clamp(Math.floor(Number(l.stars) || 1), 1, 3),
            bestTime: Math.max(0.1, Number(l.bestTime) || lv.par * 2),
            plays: Math.max(1, Math.floor(Number(l.plays) || 1))
          };
          if (i + 1 > d.unlocked) d.unlocked = Math.min(LEVELS.length - 1, i + 1);
        }
      });
    }
    return d;
  }

  let save = defaultSave();
  try {
    const stored = window.localStorage.getItem(SAVE_KEY);
    if (stored) save = sanitizeSave(JSON.parse(stored));
  } catch (err) { save = defaultSave(); }

  function saveGame() {
    try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (err) { /* modo privado */ }
  }
  function resetSave() {
    save = defaultSave();
    saveGame();
    refreshStats();
    return save;
  }

  /* ============================================================
     REFERENCIAS DEL CANVAS
     ============================================================ */
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = W; bgCanvas.height = H;
  const bgCtx = bgCanvas.getContext('2d');
  const grimeCanvas = document.createElement('canvas');
  grimeCanvas.width = W; grimeCanvas.height = H;
  const gctx = grimeCanvas.getContext('2d');

  /* ============================================================
     ESTILOS DE SUCIEDAD
     ============================================================ */
  const DIRT_STYLE = {
    dust: {
      colors: ['#8f7657', '#a98a62', '#b89a70', '#cbb086', '#d8c19b'], shape: 'fluff',
      density: 0.8, edge: 0.42, base: 'rgba(150,120,84,0.24)', fluffLight: true
    },
    crumbs: {
      colors: ['#c9822f', '#e3a43a', '#f4c64f', '#ffe08a', '#8e5b2d'], shape: 'crumbs',
      base: 'rgba(130,88,42,0.16)'
    },
    lint: {
      colors: ['#6c7592', '#7b86a6', '#9aa5c2', '#b7c0d8', '#d3d9e8'], shape: 'fluff',
      density: 0.72, edge: 0.42, base: 'rgba(105,115,145,0.22)', fluffLight: true
    },
    grease: {
      colors: ['rgba(66,34,14,0.72)', 'rgba(88,46,19,0.66)', 'rgba(108,58,24,0.62)', 'rgba(128,72,31,0.6)', 'rgba(156,93,39,0.56)', 'rgba(190,122,55,0.48)'],
      shape: 'goo', density: 0.92, edge: 0.6, base: 'rgba(96,52,22,0.34)'
    },
    scum: {
      colors: ['rgba(190,172,100,0.72)', 'rgba(214,196,122,0.7)', 'rgba(240,226,160,0.72)', 'rgba(255,246,205,0.7)', 'rgba(255,255,255,0.6)'],
      shape: 'fluff', density: 0.7, edge: 0.42, base: 'rgba(222,208,145,0.26)'
    },
    slime: {
      colors: ['#3b7f31', '#479638', '#59ab3f', '#6fc347', '#8fd955', '#b4ec68', '#d3f78c'],
      shape: 'goo', density: 0.97, edge: 0.66, gloss: true, base: '#3b7f31'
    },
    mold: {
      colors: ['#10352f', '#16453c', '#1d574c', '#267063', '#348573', '#55ad98', '#84cdbc'],
      shape: 'goo', density: 0.86, edge: 0.5, gloss: true, base: 'rgba(20,64,56,0.6)'
    },
    ink: {
      colors: ['#1c103f', '#281758', '#352070', '#42298c', '#5538a8', '#7350c9', '#9673e4'],
      shape: 'goo', density: 0.97, edge: 0.62, gloss: true, base: '#281758'
    },
    cobweb: {
      colors: ['#8f9991', '#aeb6ae', '#c9cfc7', '#e6e9e2'], shape: 'web'
    },
    boss: {
      colors: ['#24103f', '#32184f', '#43206f', '#562886', '#6f39a8', '#8b52cb', '#ac7be6', '#d6a8ff'],
      shape: 'goo', density: 0.985, edge: 0.74, gloss: true, base: '#32184f'
    }
  };

  /* ============================================================
     ESTADO DE LA PARTIDA
     ============================================================ */
  const G = {
    screenActive: false,
    status: 'idle', // idle | playing | paused | complete
    levelIndex: 0,
    level: null,
    seed: 1,
    allowed: new Uint8Array(SIZE),
    allowedList: [],
    grid: new Uint8Array(SIZE),
    hp: new Float32Array(SIZE),
    cellType: new Array(SIZE),
    bossCell: new Uint8Array(SIZE),
    total: 0,
    cleaned: 0,
    bossTotalHp: 0,
    bossHp: 0,
    bossBarked: false,
    blobs: [],
    items: [],
    itemsCollected: 0,
    itemsTotal: 0,
    particles: [],
    t: 0,
    time: 0,
    stats: { radius: B.BASE_RADIUS, power: B.BASE_POWER, robotDps: 0, robotSpeed: 0, robotLevel: 0, tipMult: 1 },
    pointer: { x: W / 2, y: H * 0.6, down: false, inside: false, downX: 0, downY: 0 },
    activePointer: null,
    suppressScrub: false,
    scrubPos: null,
    scrubSpeed: 0,
    wasScrubbing: false,
    foamTimer: 0,
    hints: { cells: [], until: 0, cooldown: 0 },
    robot: { x: W - 40, y: H - 24, homeX: W - 40, homeY: H - 24, target: -1, retarget: 0, active: false, sparkle: 0 },
    larg: { x: 88, y: 194, face: 1, mood: 'idle', moodUntil: 0 },
    milestones: {},
    hasScrubbed: false,
    tickSoundAt: 0,
    robotTickAt: 0,
    uiDamAcc: 0,
    completeTimeout: null,
    result: null,
    lastTime: 0,
    tickAcc: 0,
    dirtyHash: 1
  };

  function refreshStats() {
    const u = save.upgrades;
    G.stats.radius = B.BASE_RADIUS + u.brush * B.BRUSH_STEP;
    G.stats.power = B.BASE_POWER * (1 + u.soap * B.SOAP_STEP);
    G.stats.robotLevel = u.robot;
    G.stats.robotDps = B.ROBOT_DPS[u.robot];
    G.stats.robotSpeed = B.ROBOT_SPEED[u.robot];
    G.stats.tipMult = B.TIP_MULT[u.tip];
  }
  refreshStats();

  /* ============================================================
     GENERACIÓN DE LA HABITACIÓN
     ============================================================ */
  function cellIsAllowed(lv, x, y) {
    if (x < B.LEFT_X || y < B.TOP_Y || x + CELL > B.RIGHT_X || y + CELL > B.BOTTOM_Y) return false;
    const blocked = lv.blocked;
    for (let i = 0; i < blocked.length; i++) {
      const r = blocked[i];
      if (x + CELL > r[0] && x < r[0] + r[2] && y + CELL > r[1] && y < r[1] + r[3]) return false;
    }
    const L = lv.larguiro;
    if (x + CELL > L.x - 25 && x < L.x + 25 && y + CELL > L.y - 35 && y < L.y + 7) return false;
    return true;
  }

  function weightedPick(types, rng) {
    let total = 0;
    for (let i = 0; i < types.length; i++) total += types[i].weight;
    let r = rng() * total;
    for (let i = 0; i < types.length; i++) {
      r -= types[i].weight;
      if (r <= 0) return types[i].type;
    }
    return types[types.length - 1].type;
  }

  function addBlob(anchor, size, type, rng, isBoss) {
    const cells = [];
    const seen = new Set();
    const queue = [anchor];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let guard = 0;
    while (queue.length > 0 && cells.length < size && guard++ < 1200) {
      const qi = Math.floor(rng() * queue.length);
      const ci = queue.splice(qi, 1)[0];
      if (seen.has(ci) || !G.allowed[ci] || G.grid[ci]) continue;
      seen.add(ci);
      cells.push(ci);
      const gx = ci % GW, gy = Math.floor(ci / GW);
      // orden aleatorio de vecinos
      const order = [0, 1, 2, 3];
      for (let i = 3; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
      }
      for (let k = 0; k < 4; k++) {
        const d = dirs[order[k]];
        const nx = gx + d[0], ny = gy + d[1];
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const ni = idxOf(nx, ny);
        if (G.allowed[ni] && !G.grid[ni] && !seen.has(ni)) queue.push(ni);
      }
    }
    if (cells.length === 0) return 0;
    const baseHp = D.DIRT_TYPES[type].hp;
    let sx = 0, sy = 0;
    const blob = {
      id: G.blobs.length, type, cells, isBoss: !!isBoss,
      cx: 0, cy: 0, seed: (rng() * 0x7fffffff) | 0
    };
    cells.forEach((ci) => {
      G.grid[ci] = 1;
      const hp = isBoss ? baseHp * (0.94 + rng() * 0.12) : baseHp * (0.86 + rng() * 0.28);
      G.hp[ci] = hp;
      G.cellType[ci] = type;
      if (isBoss) G.bossCell[ci] = 1;
      sx += cellX(ci); sy += cellY(ci);
    });
    blob.cx = Math.round(sx / cells.length);
    blob.cy = Math.round(sy / cells.length);
    G.blobs.push(blob);
    return cells.length;
  }

  function generateRoom(lv, lvIndex) {
    const rng = mulberry32((0x1a2b3c + lvIndex * 7919) >>> 0);
    G.seed = (0x51f15e + lvIndex * 104729) >>> 0;
    G.allowed.fill(0); G.grid.fill(0); G.bossCell.fill(0); G.hp.fill(0);
    G.cellType = new Array(SIZE);
    G.allowedList = [];
    G.blobs = [];
    G.items = [];
    G.total = 0; G.cleaned = 0; G.bossTotalHp = 0; G.bossHp = 0;
    G.itemsCollected = 0;

    // celdas permitidas
    for (let gy = 0; gy < GH; gy++) {
      for (let gx = 0; gx < GW; gx++) {
        const x = gx * CELL, y = gy * CELL;
        if (cellIsAllowed(lv, x, y)) {
          const i = idxOf(gx, gy);
          G.allowed[i] = 1;
          G.allowedList.push(i);
        }
      }
    }

    const target = Math.floor(G.allowedList.length * lv.dirtRatio);
    const anchors = [];
    let placed = 0, safety = 0;
    while (placed < target && safety < 900) {
      safety++;
      const anchor = G.allowedList[Math.floor(rng() * G.allowedList.length)];
      if (G.grid[anchor]) continue;
      const ax = cellX(anchor), ay = cellY(anchor);
      let far = true;
      for (let i = 0; i < anchors.length; i++) {
        if (Math.hypot(ax - anchors[i].x, ay - anchors[i].y) < 27) { far = false; break; }
      }
      if (!far && safety < 520) continue;
      const size = lv.blobs[0] + Math.floor(rng() * (lv.blobs[1] - lv.blobs[0] + 1));
      const type = weightedPick(lv.dirt, rng);
      const added = addBlob(anchor, size, type, rng, false);
      if (added > 0) { anchors.push({ x: ax, y: ay }); placed += added; }
    }

    // jefes (El Gran Caos)
    if (lv.boss) {
      const bossAnchors = [];
      const count = lv.bossBlobs || 1;
      for (let b = 0; b < count; b++) {
        let chosen = -1;
        for (let attempt = 0; attempt < 400; attempt++) {
          const a = G.allowedList[Math.floor(rng() * G.allowedList.length)];
          if (G.grid[a]) continue;
          const ax = cellX(a), ay = cellY(a);
          let far = true;
          for (let i = 0; i < anchors.length; i++) {
            if (Math.hypot(ax - anchors[i].x, ay - anchors[i].y) < 30) { far = false; break; }
          }
          for (let i = 0; i < bossAnchors.length; i++) {
            if (Math.hypot(ax - bossAnchors[i].x, ay - bossAnchors[i].y) < 80) { far = false; break; }
          }
          if (!far) continue;
          chosen = a; break;
        }
        if (chosen < 0) chosen = G.allowedList[Math.floor(rng() * G.allowedList.length)];
        if (G.grid[chosen]) continue;
        const size = lv.bossSize[0] + Math.floor(rng() * (lv.bossSize[1] - lv.bossSize[0] + 1));
        const added = addBlob(chosen, size, 'boss', rng, true);
        if (added > 0) bossAnchors.push({ x: cellX(chosen), y: cellY(chosen) });
      }
    }

    // totales y vida de jefes
    for (let i = 0; i < SIZE; i++) {
      if (!G.grid[i]) continue;
      G.total++;
      if (G.bossCell[i]) G.bossTotalHp += G.hp[i];
    }
    G.bossHp = G.bossTotalHp;

    // objetos perdidos
    const items = [];
    const itemRng = mulberry32((0x77aa11 + lvIndex * 3301) >>> 0);
    lv.items.forEach((type) => {
      let best = -1;
      for (let attempt = 0; attempt < 500; attempt++) {
        const a = G.allowedList[Math.floor(itemRng() * G.allowedList.length)];
        if (G.grid[a]) continue;
        const x = cellX(a), y = cellY(a);
        if (y < B.TOP_Y + 10) continue;
        let ok = true;
        for (let j = 0; j < items.length; j++) {
          if (Math.hypot(x - items[j].x, y - items[j].y) < 58) { ok = false; break; }
        }
        if (Math.hypot(x - lv.larguiro.x, y - lv.larguiro.y) < 42) ok = false;
        if (!ok) continue;
        best = a; break;
      }
      if (best < 0) {
        // reserva: cualquier celda permitida libre
        for (let attempt = 0; attempt < 300; attempt++) {
          const a = G.allowedList[Math.floor(itemRng() * G.allowedList.length)];
          if (G.grid[a]) continue;
          let ok = true;
          for (let j = 0; j < items.length; j++) {
            if (Math.hypot(cellX(a) - items[j].x, cellY(a) - items[j].y) < 24) { ok = false; break; }
          }
          if (ok) { best = a; break; }
        }
      }
      if (best < 0) best = G.allowedList[Math.floor(itemRng() * G.allowedList.length)];
      items.push({
        type, x: cellX(best), y: cellY(best), collected: false,
        phase: itemRng() * 6.283
      });
    });
    G.items = items;
    G.itemsTotal = items.length;
    G.dirtyHash = (G.total * 31 + lvIndex * 97) | 0;
  }

  /* ============================================================
     DIBUJO DE LA SUCIEDAD
     ============================================================ */
  function drawDirtCell(g, idx, gx, gy, type, cfg, rng) {
    const x = gx * CELL, y = gy * CELL;
    const same = (dx, dy) => {
      const nx = gx + dx, ny = gy + dy;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) return false;
      const ni = idxOf(nx, ny);
      return G.grid[ni] === 1 && G.cellType[ni] === type;
    };
    const up = same(0, -1), down = same(0, 1), left = same(-1, 0), right = same(1, 0);
    const depth = (up ? 1 : 0) + (down ? 1 : 0) + (left ? 1 : 0) + (right ? 1 : 0);
    const cols = cfg.colors;

    if (cfg.shape === 'crumbs') {
      if (depth >= 1 || rng() < 0.5) r(g, x + 1, y + 1, 6, 6, cfg.base);
      const n = 3 + Math.floor(rng() * 4);
      for (let k = 0; k < n; k++) {
        const cx = 1 + Math.floor(rng() * 6), cy = 1 + Math.floor(rng() * 6);
        const col = cols[Math.floor(rng() * cols.length)];
        const s = rng() < 0.3 ? 2 : 1;
        r(g, x + cx, y + cy, s, s, col);
        if (s === 2) r(g, x + cx, y + cy, 1, 1, '#fff0b8');
      }
      if (rng() < 0.5) r(g, x + 2 + Math.floor(rng() * 4), y + 2 + Math.floor(rng() * 4), 1, 1, '#7d4f28');
      return;
    }

    if (cfg.shape === 'web') {
      for (let py = 0; py < 8; py++) {
        for (let px = 0; px < 8; px++) {
          if (px === 0 && !left && rng() < 0.72) continue;
          if (px === 7 && !right && rng() < 0.72) continue;
          if (py === 0 && !up && rng() < 0.72) continue;
          if (py === 7 && !down && rng() < 0.72) continue;
          if ((px === 0 || px === 7) && (py === 0 || py === 7) && rng() < 0.8) continue;
          const strand = (px === py) || (px + py === 7) || ((py === 0 || py === 4) && (px % 2 === 0)) || ((px === 0 || px === 4) && (py % 2 === 0));
          if (strand && rng() < 0.8) {
            const col = cols[1 + Math.floor(rng() * 3)];
            r(g, x + px, y + py, 1, 1, col);
          } else if (rng() < 0.055) {
            r(g, x + px, y + py, 1, 1, cols[Math.floor(rng() * cols.length)]);
          }
        }
      }
      return;
    }

    // tipos "genéricos": fluff, goo...
    if (cfg.base && depth >= 1) r(g, x + 1, y + 1, 6, 6, cfg.base);
    for (let py = 0; py < 8; py++) {
      for (let px = 0; px < 8; px++) {
        if (px === 0 && !left && rng() > cfg.edge) continue;
        if (px === 7 && !right && rng() > cfg.edge) continue;
        if (py === 0 && !up && rng() > cfg.edge) continue;
        if (py === 7 && !down && rng() > cfg.edge) continue;
        const corner = (px === 0 || px === 7) && (py === 0 || py === 7);
        if (corner && rng() < 0.86) continue;
        if (depth === 0 && rng() < 0.2) continue;
        let dens = cfg.density;
        if (depth <= 1) dens *= 0.84;
        if (rng() > dens) continue;
        let ci = Math.floor(rng() * cols.length);
        if (cfg.gloss) {
          if (px + py < 5 && rng() < 0.46) ci = Math.min(cols.length - 1, cols.length - 2 + (rng() < 0.4 ? 1 : 0));
          else if (px + py > 10 && rng() < 0.35) ci = Math.max(0, ci - 1);
        } else if (cfg.fluffLight && px + py < 4 && rng() < 0.35) {
          ci = Math.min(cols.length - 1, ci + 1);
        } else if (cfg.fluffLight && px + py > 10 && rng() < 0.3) {
          ci = Math.max(0, ci - 1);
        }
        r(g, x + px, y + py, 1, 1, cols[ci]);
      }
    }
  }

  function drawBlobOrnament(g, blob, rng) {
    const type = blob.type;
    const cfg = DIRT_STYLE[type] || DIRT_STYLE.dust;
    const ex = blob.cx, ey = blob.cy;
    const n = blob.cells.length;
    const rad = clamp(Math.sqrt(n) * 4.6, 5, 19);
    if (type === 'crumbs') return;

    if (type === 'boss') {
      // brillos
      r(g, ex - 16, ey - 10, 5, 2, '#c68bff'); r(g, ex - 18, ey - 8, 2, 5, '#9b62e0'); r(g, ex + 11, ey + 8, 4, 2, '#7a41be');
      // ojos
      const L = ex - 12, R = ex + 2, T = ey - 7;
      r(g, L, T, 10, 10, '#1b0f33'); r(g, R, T, 10, 10, '#1b0f33');
      r(g, L + 1, T + 1, 8, 8, '#fff6e2'); r(g, R + 1, T + 1, 8, 8, '#fff6e2');
      r(g, L + 5, T + 3, 3, 5, '#1b0f33'); r(g, R + 5, T + 3, 3, 5, '#1b0f33');
      r(g, L + 5, T + 3, 1, 2, '#ffffff'); r(g, R + 5, T + 3, 1, 2, '#ffffff');
      // cejas enfadadas
      A.line(g, L - 2, T - 4, L + 7, T - 1, '#1b0f33');
      A.line(g, L - 2, T - 3, L + 7, T, '#1b0f33');
      A.line(g, R + 9, T - 4, R, T - 1, '#1b0f33');
      A.line(g, R + 9, T - 3, R, T, '#1b0f33');
      // boquita
      r(g, ex - 4, ey + 6, 9, 2, '#1b0f33');
      r(g, ex - 6, ey + 4, 2, 2, '#1b0f33'); r(g, ex + 5, ey + 4, 2, 2, '#1b0f33');
      r(g, ex - 2, ey + 6, 5, 1, '#d6a8ff');
      // burbujas
      [0, 1, 2, 3].forEach((k) => {
        const a = rng() * Math.PI * 2, rr = rad * (0.55 + rng() * 0.4);
        const bx = Math.round(ex + Math.cos(a) * rr), by = Math.round(ey + Math.sin(a) * rr * 0.7);
        A.ring(g, bx, by, 2 + (k % 2), 2 + (k % 2), 'rgba(226,184,255,0.85)', 1);
        r(g, bx - 1, by - 2, 1, 1, '#ffffff');
      });
      return;
    }

    if (type === 'slime') {
      const count = 2 + Math.floor(n / 5);
      for (let k = 0; k < count; k++) {
        const a = rng() * Math.PI * 2, rr = rad * (0.35 + rng() * 0.5);
        const bx = Math.round(ex + Math.cos(a) * rr), by = Math.round(ey + Math.sin(a) * rr * 0.72);
        const br = 2 + Math.floor(rng() * 3);
        A.ring(g, bx, by, br, br, 'rgba(226,250,178,0.9)', 1);
        r(g, bx - 1, by - br + 1, 2, 1, '#ffffff');
        r(g, bx - br - 1, by + br - 1, br + 1, 1, '#2f6f2a');
      }
      A.line(g, ex - rad * 0.55, ey - rad * 0.35, ex - rad * 0.25, ey - rad * 0.55, 'rgba(226,250,178,0.75)');
      return;
    }

    if (type === 'grease') {
      for (let k = 0; k < 3; k++) {
        const a = rng() * Math.PI * 2, rr = rad * (0.25 + rng() * 0.35);
        const bx = Math.round(ex + Math.cos(a) * rr), by = Math.round(ey + Math.sin(a) * rr * 0.7);
        r(g, bx - 3, by, 6, 1, 'rgba(214,150,76,0.6)'); r(g, bx - 1, by - 2, 3, 1, 'rgba(238,183,104,0.55)');
        r(g, bx + 2, by + 1, 3, 1, 'rgba(55,28,11,0.55)');
      }
      r(g, ex - 4, ey - 3, 5, 2, 'rgba(206,142,72,0.45)'); r(g, ex + 2, ey + 3, 4, 1, 'rgba(56,28,12,0.5)');
      return;
    }

    if (type === 'ink') {
      for (let k = 0; k < 5; k++) {
        const a = rng() * Math.PI * 2, rr = rad * (0.62 + rng() * 0.34);
        const bx = Math.round(ex + Math.cos(a) * rr), by = Math.round(ey + Math.sin(a) * rr * 0.75);
        const rr2 = rng() < 0.4 ? 2 : 1;
        A.ell(g, bx, by, rr2, rr2, '#281758');
        if (rr2 === 2) r(g, bx - 1, by - 1, 1, 1, '#7350c9');
      }
      A.line(g, ex - rad * 0.5, ey - rad * 0.25, ex - rad * 0.15, ey - rad * 0.5, 'rgba(150,115,228,0.7)');
      A.line(g, ex - rad * 0.5, ey - rad * 0.25, ex - rad * 0.45, ey + 1, 'rgba(150,115,228,0.5)');
      return;
    }

    if (type === 'mold') {
      const count = 3 + Math.floor(n / 4);
      for (let k = 0; k < count; k++) {
        const a = rng() * Math.PI * 2, rr = rad * (0.2 + rng() * 0.62);
        const bx = Math.round(ex + Math.cos(a) * rr), by = Math.round(ey + Math.sin(a) * rr * 0.72);
        const rr2 = 1 + Math.floor(rng() * 2);
        A.ell(g, bx, by, rr2 + 1, rr2 + 1, '#133f37');
        A.ell(g, bx, by, rr2, rr2, '#3d9480');
        r(g, bx - 1, by - 1, 1, 1, '#a5e3d2');
      }
      return;
    }

    if (type === 'cobweb') {
      const outer = Math.min(rad * 1.05, 17);
      const pts = [];
      const spokes = 8;
      const rot = (blob.seed % 7) * 0.11;
      for (let i = 0; i < spokes; i++) {
        const a = rot + (i / spokes) * Math.PI * 2;
        const x = ex + Math.cos(a) * outer, y = ey + Math.sin(a) * outer * 0.78;
        A.line(g, ex, ey, x, y, 'rgba(225,230,222,0.72)');
        pts.push([x, y]);
      }
      [0.42, 0.72, 0.96].forEach((tt) => {
        for (let i = 0; i < spokes; i++) {
          const p1 = pts[i], p2 = pts[(i + 1) % spokes];
          A.line(g, ex + (p1[0] - ex) * tt, ey + (p1[1] - ey) * tt, ex + (p2[0] - ex) * tt, ey + (p2[1] - ey) * tt, 'rgba(225,230,222,0.58)');
        }
      });
      return;
    }

    // polvo, pelusilla, restos: rizos y motas claras
    const count = 2 + Math.floor(n / 5);
    for (let k = 0; k < count; k++) {
      const a = rng() * Math.PI * 2, rr = rad * (0.2 + rng() * 0.6);
      const bx = Math.round(ex + Math.cos(a) * rr), by = Math.round(ey + Math.sin(a) * rr * 0.7);
      const light = cfg.colors[cfg.colors.length - 2] || '#ffe8c0';
      r(g, bx - 2, by, 4, 1, light); r(g, bx - 3, by + 1, 2, 1, light); r(g, bx + 2, by - 1, 2, 1, light);
      if (type === 'lint' || type === 'dust') { r(g, bx, by - 2, 1, 1, '#fff6e2'); }
    }
  }

  function renderGrime() {
    gctx.clearRect(0, 0, W, H);
    for (let gy = 0; gy < GH; gy++) {
      for (let gx = 0; gx < GW; gx++) {
        const idx = idxOf(gx, gy);
        if (!G.grid[idx]) continue;
        const type = G.cellType[idx];
        const cfg = DIRT_STYLE[type] || DIRT_STYLE.dust;
        const seed = ((G.seed ^ Math.imul(idx + 1, 2654435761)) >>> 0);
        drawDirtCell(gctx, idx, gx, gy, type, cfg, mulberry32(seed));
      }
    }
    const ornRng = mulberry32((G.seed ^ 0x9e3779b9) >>> 0);
    for (let i = 0; i < G.blobs.length; i++) drawBlobOrnament(gctx, G.blobs[i], ornRng);
  }

  /* ============================================================
     PARTÍCULAS
     ============================================================ */
  function addParticle(p) {
    if (G.particles.length > 480) G.particles.splice(0, G.particles.length - 480);
    G.particles.push(p);
  }
  function burst(x, y, colors, count, speed, opts) {
    opts = opts || {};
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.3 + Math.random() * 0.8);
      addParticle({
        x: x + (Math.random() - 0.5) * 6, y: y + (Math.random() - 0.5) * 6,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + (opts.rise || 0),
        gravity: opts.gravity == null ? 80 : opts.gravity,
        life: 0.35 + Math.random() * (opts.life || 0.45),
        max: 0.8, size: 1 + Math.floor(Math.random() * (opts.size || 2)),
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: Math.random() < (opts.plus || 0.2) ? 'plus' : 'sq',
        drag: opts.drag || 0.98, floorY: opts.floorY
      });
    }
  }
  function spawnConfetti() {
    const cols = ['#ffd166', '#ff7aa8', '#7ee8ff', '#b78cff', '#72c05b', '#f29e4c', '#fff6e2'];
    for (let i = 0; i < 110; i++) {
      addParticle({
        x: Math.random() * W, y: -10 - Math.random() * 60,
        vx: (Math.random() - 0.5) * 46, vy: 20 + Math.random() * 50,
        gravity: 38, life: 2.2 + Math.random() * 1.9, max: 4.1,
        size: Math.random() < 0.35 ? 3 : 2,
        color: cols[Math.floor(Math.random() * cols.length)],
        shape: Math.random() < 0.22 ? 'plus' : 'sq', drag: 0.995, sway: Math.random() * 6.28
      });
    }
  }
  function updateParticles(dt) {
    const arr = G.particles;
    for (let i = arr.length - 1; i >= 0; i--) {
      const p = arr[i];
      p.life -= dt;
      if (p.life <= 0) { arr.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      if (p.sway != null) p.vx += Math.sin(G.t * 3 + p.sway) * 14 * dt;
      if (p.drag) { p.vx *= p.drag; p.vy *= p.drag; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.floorY != null && p.y > p.floorY) { p.y = p.floorY; p.vy *= -0.35; p.vx *= 0.6; }
    }
  }
  function drawParticles(g) {
    for (let i = 0; i < G.particles.length; i++) {
      const p = G.particles[i];
      const a = clamp(p.life / 0.25, 0, 1);
      if (a < 0.5 && (i + Math.floor(G.t * 20)) % 2 === 0) continue;
      if (p.shape === 'plus') {
        A.r(g, p.x, p.y - p.size, 1, p.size * 2 + 1, p.color);
        A.r(g, p.x - p.size, p.y, p.size * 2 + 1, 1, p.color);
      } else {
        A.r(g, p.x, p.y, p.size, p.size, p.color);
      }
    }
  }

  /* ============================================================
     LÓGICA DE LIMPIEZA
     ============================================================ */
  function percent() { return G.total > 0 ? (G.cleaned / G.total) * 100 : 100; }
  function bossPercent() { return G.bossTotalHp > 0 ? clamp((1 - G.bossHp / G.bossTotalHp) * 100, 0, 100) : 100; }

  function progressPayload() {
    return {
      percent: percent(),
      cleaned: G.cleaned, total: G.total,
      itemsCollected: G.itemsCollected, itemsTotal: G.itemsTotal,
      bossActive: G.bossTotalHp > 0,
      bossPct: bossPercent()
    };
  }
  function emitProgress() { emit('progress', progressPayload()); }

  function cleanupParticles(x, y, type, source) {
    const def = D.DIRT_TYPES[type] || D.DIRT_TYPES.dust;
    const cols = [def.kick, '#fff8e8', '#bfeffa', def.kick];
    burst(x, y, cols, source === 'robot' ? 3 : 5, 62, { gravity: 90, life: 0.38, floorY: y + 6 });
  }

  function say(text, mood, duration) {
    if (!text) return;
    if (mood) { G.larg.mood = mood; G.larg.moodUntil = G.t + (duration || 2.4); }
    emit('bark', { text: text, mood: mood || 'idle' });
  }

  function cleanCell(idx, source) {
    if (!G.grid[idx]) return false;
    G.grid[idx] = 0;
    G.cleaned++;
    const px = cellPxX(idx), py = cellPxY(idx);
    gctx.clearRect(px, py, CELL, CELL);
    const x = px + CELL / 2, y = py + CELL / 2;
    cleanupParticles(x, y, G.cellType[idx], source);
    const now = G.t;
    const throttle = source === 'robot' ? 0.16 : 0.085;
    if (now - G.tickSoundAt > throttle) {
      G.tickSoundAt = now;
      SFX.cleanTick();
    }
    emitProgress();
    // hitos
    const p = percent();
    [25, 50, 75, 90].forEach((m) => {
      if (p >= m && !G.milestones[m]) {
        G.milestones[m] = true;
        if (G.status === 'playing') say(G.level.barks[m], 'happy', 2.6);
      }
    });
    if (G.cleaned >= G.total) finishLevel();
    return true;
  }

  function damageCell(idx, dmg, source) {
    if (!G.grid[idx] || G.status !== 'playing') return false;
    G.hp[idx] -= dmg;
    if (G.bossCell[idx]) {
      G.bossHp = Math.max(0, G.bossHp - dmg);
      if (!G.bossBarked && G.level.barks.bossSpot) {
        G.bossBarked = true;
        say(G.level.barks.bossSpot, 'worried', 2.8);
      }
    }
    if (G.hp[idx] <= 0) {
      G.hp[idx] = 0;
      return cleanCell(idx, source);
    }
    return false;
  }

  function applyScrubAt(x, y, dt) {
    if (G.status !== 'playing' || dt <= 0) return 0;
    const R = G.stats.radius;
    const reach = R + 5;
    const x0 = Math.max(0, Math.floor((x - reach) / CELL));
    const x1 = Math.min(GW - 1, Math.floor((x + reach) / CELL));
    const y0 = Math.max(0, Math.floor((y - reach) / CELL));
    const y1 = Math.min(GH - 1, Math.floor((y + reach) / CELL));
    let touched = 0;
    for (let gy = y0; gy <= y1 && G.status === 'playing'; gy++) {
      for (let gx = x0; gx <= x1; gx++) {
        const idx = idxOf(gx, gy);
        if (!G.grid[idx]) continue;
        const cx = gx * CELL + CELL / 2, cy = gy * CELL + CELL / 2;
        const d = Math.hypot(cx - x, cy - y);
        if (d > reach) continue;
        touched++;
        const factor = clamp(1 - 0.62 * (d / reach), 0.38, 1);
        damageCell(idx, G.stats.power * factor * dt, 'player');
        if (G.status !== 'playing') break;
      }
    }
    return touched;
  }

  function pickRobotTarget() {
    let best = -1, bestScore = Infinity;
    const usePointer = G.pointer.inside && G.time > 0.6;
    const rx = G.robot.x, ry = G.robot.y;
    const refX = usePointer ? G.pointer.x : rx;
    const refY = usePointer ? G.pointer.y : ry;
    const wobble = Math.floor(G.time * 2);
    for (let gy = 0; gy < GH; gy++) {
      for (let gx = 0; gx < GW; gx++) {
        const idx = idxOf(gx, gy);
        if (!G.grid[idx]) continue;
        const cx = gx * CELL + CELL / 2, cy = gy * CELL + CELL / 2;
        const score = Math.hypot(cx - refX, cy - refY) + Math.hypot(cx - rx, cy - ry) * 0.22 + G.hp[idx] * 0.6 + (G.bossCell[idx] ? 600 : 0) + ((idx * 7 + wobble * 3) % 7) * 0.9;
        if (score < bestScore) { bestScore = score; best = idx; }
      }
    }
    G.robot.target = best;
  }

  function updateRobot(dt) {
    const st = G.stats;
    const rob = G.robot;
    rob.active = false;
    if (st.robotDps <= 0) { rob.target = -1; return; }
    if (G.status !== 'playing') { return; }

    rob.retarget -= dt;
    if (rob.target < 0 || !G.grid[rob.target]) {
      pickRobotTarget();
      rob.retarget = 0.9 + Math.random() * 0.6;
    } else if (rob.retarget <= 0) {
      pickRobotTarget();
      rob.retarget = 1.1 + Math.random() * 0.7;
    }

    if (rob.target < 0) {
      // volver a casa
      const hx = rob.homeX - rob.x, hy = rob.homeY - rob.y;
      const hd = Math.hypot(hx, hy);
      if (hd > 2) {
        const v = Math.min(hd, st.robotSpeed * 0.7 * dt);
        rob.x += (hx / hd) * v; rob.y += (hy / hd) * v;
      }
      return;
    }

    const tx = cellX(rob.target), ty = cellY(rob.target);
    const dx = tx - rob.x, dy = ty - rob.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4.5) {
      const v = Math.min(dist, st.robotSpeed * dt);
      rob.x += (dx / dist) * v;
      rob.y += (dy / dist) * v;
      if (G.t - G.robotTickAt > 0.52) { G.robotTickAt = G.t; SFX.cleanTick(); }
    } else {
      rob.active = true;
      rob.sparkle -= dt;
      if (rob.sparkle <= 0) {
        rob.sparkle = 0.13;
        const def = D.DIRT_TYPES[G.cellType[rob.target]] || D.DIRT_TYPES.dust;
        addParticle({
          x: tx + (Math.random() - 0.5) * 8, y: ty + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 18, vy: -18 - Math.random() * 22, gravity: -10, drag: 0.97,
          life: 0.3 + Math.random() * 0.25, max: 0.55, size: 1 + (Math.random() < 0.35 ? 1 : 0),
          color: Math.random() < 0.5 ? def.kick : '#bff4ff', shape: Math.random() < 0.25 ? 'plus' : 'sq', floorY: null
        });
      }
      damageCell(rob.target, st.robotDps * 0.95 * dt, 'robot');
      if (!G.grid[rob.target]) { rob.target = -1; rob.retarget = 0; }
    }
  }

  /* ============================================================
     OBJETOS PERDIDOS Y PISTAS
     ============================================================ */
  function itemAt(x, y) {
    for (let i = 0; i < G.items.length; i++) {
      const it = G.items[i];
      if (!it.collected && Math.hypot(x - it.x, y - it.y) <= 15) return it;
    }
    return null;
  }

  function collectItem(it) {
    if (!it || it.collected) return false;
    it.collected = true;
    G.itemsCollected++;
    const info = D.ITEMS[it.type];
    save.coins += info.coin;
    saveGame();
    burst(it.x, it.y - 2, ['#ffd166', '#fff6e2', '#f29e4c', '#9ce078'], 13, 85, { gravity: 40, life: 0.5, plus: 0.35, rise: -30 });
    SFX.pickup();
    emit('coins');
    emit('toast', { type: 'coin', text: info.name.toUpperCase() + ' · +' + info.coin + ' MONEDAS' });
    emitProgress();
    say(G.level.barks.item, 'happy', 2.4);
    return true;
  }

  function triggerHint() {
    if (G.status !== 'playing' || G.hints.cooldown > 0) return false;
    const dirty = [];
    for (let i = 0; i < SIZE; i++) if (G.grid[i]) dirty.push(i);
    if (dirty.length === 0) return false;
    const chosen = [];
    const px = G.pointer.inside ? G.pointer.x : G.larg.x;
    const py = G.pointer.inside ? G.pointer.y : G.larg.y;
    let first = dirty[0], bestD = -1;
    for (let i = 0; i < dirty.length; i++) {
      const d = Math.hypot(cellX(dirty[i]) - px, cellY(dirty[i]) - py);
      if (d > bestD) { bestD = d; first = dirty[i]; }
    }
    chosen.push(first);
    while (chosen.length < 5 && chosen.length < dirty.length) {
      let best = -1, bestMin = -1;
      for (let i = 0; i < dirty.length; i++) {
        const c = dirty[i];
        if (chosen.indexOf(c) !== -1) continue;
        let mind = Infinity;
        for (let j = 0; j < chosen.length; j++) {
          const d = Math.hypot(cellX(c) - cellX(chosen[j]), cellY(c) - cellY(chosen[j]));
          if (d < mind) mind = d;
        }
        if (mind > bestMin) { bestMin = mind; best = c; }
      }
      if (best < 0) break;
      chosen.push(best);
    }
    G.hints.cells = chosen;
    G.hints.until = G.t + 3.2;
    G.hints.cooldown = 6;
    SFX.hint();
    say(G.level.barks.hint, 'happy', 1.9);
    return true;
  }

  /* ============================================================
     DIBUJO DINÁMICO
     ============================================================ */
  function drawItems(g) {
    for (let i = 0; i < G.items.length; i++) {
      const it = G.items[i];
      if (it.collected) continue;
      S.drawItem(g, it.type, it.x, it.y, G.t, it.phase);
      const tw = (G.t * 1.15 + it.phase) % 1.9;
      if (tw < 0.6) {
        const k = tw / 0.6;
        const sx = Math.round(it.x + 8), sy = Math.round(it.y - 11 + k * 3);
        const col = k < 0.5 ? '#fff6d8' : '#ffd166';
        A.r(g, sx, sy - 2, 1, 5, col); A.r(g, sx - 2, sy, 5, 1, col);
        if (k > 0.25 && k < 0.8) { A.r(g, sx + 4, sy + 5, 2, 2, '#fff6d8'); }
      }
    }
  }

  function drawHintMarkers(g) {
    if (G.t >= G.hints.until) return;
    const pulse = Math.floor(G.t * 8) % 2;
    const col = pulse ? '#ffd166' : '#fff6e2';
    const dark = '#071517';
    for (let i = 0; i < G.hints.cells.length; i++) {
      const idx = G.hints.cells[i];
      if (!G.grid[idx]) continue;
      const cx = cellX(idx), cy = cellY(idx);
      const s = 7 + pulse;
      // esquinas
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((c) => {
        const bx = cx + c[0] * s, by = cy + c[1] * s;
        A.r(g, bx - 2, by - 2, 5, 5, dark);
        A.r(g, bx - 1, by - 1, 3, 3, col);
      });
      // flecha
      const ay = cy - 19 - pulse * 2;
      A.r(g, cx - 3, ay - 2, 7, 8, dark); A.r(g, cx - 2, ay - 1, 5, 6, col);
      A.r(g, cx - 1, ay, 3, 2, dark);
      A.r(g, cx - 1, ay + 3, 3, 1, dark);
    }
  }

  function drawCursor(g) {
    if (!G.pointer.inside || G.status !== 'playing') return;
    const p = G.pointer;
    const R = G.stats.radius;
    const x = Math.round(p.x), y = Math.round(p.y);
    const ink = '#071517';
    const col = p.down ? '#ffe9a6' : '#fff8e8';
    // anillo de objeto
    if (!p.down) {
      const it = itemAt(p.x, p.y);
      if (it) {
        A.ring(g, Math.round(it.x), Math.round(it.y), 12, 11, 'rgba(7,21,23,0.8)', 3);
        A.ring(g, Math.round(it.x), Math.round(it.y), 12, 11, '#ffd166', 1);
      }
    }
    // anillo del cepillo
    const steps = Math.max(22, Math.round(R * 1.5));
    for (let pass = 0; pass < 2; pass++) {
      const rr = R + (pass === 0 ? 1.5 : 0);
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const bx = Math.round(x + Math.cos(a) * rr), by = Math.round(y + Math.sin(a) * rr);
        if (pass === 0) A.r(g, bx - 1, by - 1, 3, 3, 'rgba(7,21,23,0.72)');
        else A.r(g, bx, by, 1, 1, col);
      }
    }
    if (p.down) {
      A.ring(g, x, y, Math.max(4, R - 5), Math.max(4, R - 5), 'rgba(255,246,226,0.35)', 1);
    }
    // cruz central
    A.r(g, x - 3, y, 7, 1, ink); A.r(g, x, y - 3, 1, 7, ink);
    A.r(g, x - 2, y, 5, 1, col); A.r(g, x, y - 2, 1, 5, col);
  }

  function updateLarguiro(dt) {
    const L = G.larg;
    if (G.status === 'complete') { L.mood = 'dance'; L.face = 1; return; }
    if (L.mood !== 'idle' && G.t > L.moodUntil) L.mood = 'idle';
    const p = G.pointer;
    if (p.inside && G.level) {
      if (p.x > L.x + 14) L.face = 1;
      else if (p.x < L.x - 14) L.face = -1;
    }
  }

  function draw() {
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(bgCanvas, 0, 0);
    ctx.drawImage(grimeCanvas, 0, 0);
    drawItems(ctx);
    if (G.larg) {
      S.drawLarguiro(ctx, G.larg.x, G.larg.y, {
        t: G.t, face: G.larg.face, scale: 1, mood: G.larg.mood, shadow: true
      });
    }
    if (G.stats.robotLevel > 0 && (G.status === 'playing' || G.status === 'complete')) {
      S.drawRobot(ctx, G.robot.x, G.robot.y, G.t, G.robot.active);
    }
    drawHintMarkers(ctx);
    drawParticles(ctx);
    drawCursor(ctx);
  }

  /* ============================================================
     ACTUALIZACIÓN
     ============================================================ */
  function update(dt) {
    if (!G.screenActive || G.status === 'idle') return;
    if (G.status === 'paused') return;

    G.t += dt;
    if (G.status === 'complete') {
      updateParticles(dt);
      updateLarguiro(dt);
      emitTick(dt);
      return;
    }

    // ---- jugando ----
    G.time += dt;
    const p = G.pointer;
    const st = G.stats;

    if (G.hints.cooldown > 0) G.hints.cooldown = Math.max(0, G.hints.cooldown - dt);

    // fregado con interpolación para que no se escapen los movimientos rápidos
    let scrubbingNow = false;
    let touched = 0;
    if (p.down) {
      const target = { x: clamp(p.x, 4, W - 4), y: clamp(p.y, B.FLOOR_Y + 2, H - 2) };
      const from = G.scrubPos || target;
      const dx = target.x - from.x, dy = target.y - from.y;
      const dist = Math.hypot(dx, dy);
      const stepLen = Math.max(3, st.radius * 0.42);
      const steps = clamp(Math.ceil(dist / stepLen), 1, 14);
      for (let i = 1; i <= steps && G.status === 'playing'; i++) {
        const tt = i / steps;
        touched += applyScrubAt(from.x + dx * tt, from.y + dy * tt, dt / steps);
      }
      if (G.status === 'playing') {
        // aplicar también en el punto inicial si aún no se había hecho
        if (!G.scrubPos) touched += applyScrubAt(target.x, target.y, dt * 0.5);
        G.scrubPos = target;
      }
      const sp = dist / Math.max(dt, 0.001);
      G.scrubSpeed = G.scrubSpeed * 0.7 + sp * 0.3;
      scrubbingNow = true;

      // espuma y brillos
      G.foamTimer -= dt;
      if (G.foamTimer <= 0) {
        G.foamTimer = 0.045;
        const a = Math.random() * Math.PI * 2, rr = Math.random() * st.radius * 0.9;
        addParticle({
          x: target.x + Math.cos(a) * rr, y: target.y + Math.sin(a) * rr * 0.8,
          vx: (Math.random() - 0.5) * 30, vy: -20 - Math.random() * 30, gravity: -6, drag: 0.96,
          life: 0.26 + Math.random() * 0.3, max: 0.56, size: 1 + (Math.random() < 0.28 ? 1 : 0),
          color: Math.random() < 0.55 ? '#fff8e8' : (Math.random() < 0.5 ? '#bfeffa' : '#ffd166'),
          shape: Math.random() < 0.28 ? 'plus' : 'sq', floorY: null
        });
      }
      // si toca suciedad, chispas del color de la mancha
      if (touched > 0 && Math.random() < 0.4) {
        const a = Math.random() * Math.PI * 2, rr = Math.random() * st.radius;
        addParticle({
          x: target.x + Math.cos(a) * rr, y: target.y + Math.sin(a) * rr,
          vx: Math.cos(a) * 35, vy: -25 - Math.random() * 35, gravity: 110, drag: 0.99,
          life: 0.32 + Math.random() * 0.3, max: 0.62, size: 1 + (Math.random() < 0.3 ? 1 : 0),
          color: Math.random() < 0.5 ? '#c9a26b' : '#fff2d8', shape: 'sq', floorY: null
        });
      }
    } else {
      G.scrubSpeed *= 0.8;
      G.foamTimer = 0;
    }

    // sonido del cepillo
    if (scrubbingNow !== G.wasScrubbing) {
      G.wasScrubbing = scrubbingNow;
      if (!scrubbingNow) SFX.setScrub(false);
    }
    if (scrubbingNow) SFX.setScrub(true, clamp(G.scrubSpeed / 430, 0, 1));

    updateRobot(dt);
    updateLarguiro(dt);
    updateParticles(dt);

    // actualización periódica de la UI (barra de jefe, etc.)
    G.uiDamAcc += dt;
    if (G.uiDamAcc > 0.12) {
      G.uiDamAcc = 0;
      if (scrubbingNow || G.robot.active) emitProgress();
    }

    emitTick(dt);
  }

  function emitTick(dt) {
    G.tickAcc += dt;
    if (G.tickAcc >= 0.1) {
      G.tickAcc = 0;
      emit('tick', {
        time: G.time,
        hintCooldown: G.hints.cooldown,
        status: G.status,
        robotActive: G.robot.active
      });
    }
  }

  /* ============================================================
     INICIO / PAUSA / FIN DE NIVEL
     ============================================================ */
  function startLevel(index) {
    const lv = LEVELS[index];
    if (!lv) return;
    clearTimeout(G.completeTimeout);
    refreshStats();

    G.levelIndex = index;
    G.level = lv;
    G.status = 'playing';
    G.time = 0; G.t = 0;
    G.particles = [];
    G.milestones = {};
    G.bossBarked = false;
    G.hasScrubbed = false;
    G.result = null;
    G.activePointer = null;
    G.suppressScrub = false;
    G.scrubPos = null;
    G.scrubSpeed = 0;
    G.wasScrubbing = false;
    G.foamTimer = 0;
    G.uiDamAcc = 0; G.tickAcc = 0;
    G.tickSoundAt = -1; G.robotTickAt = -1;
    G.hints = { cells: [], until: 0, cooldown: 0 };
    G.pointer = { x: W / 2, y: H * 0.62, down: false, inside: false, downX: 0, downY: 0 };
    SFX.setScrub(false);

    G.larg = { x: lv.larguiro.x, y: lv.larguiro.y, face: 1, mood: 'idle', moodUntil: 0 };

    // fondo
    bgCtx.imageSmoothingEnabled = false;
    bgCtx.clearRect(0, 0, W, H);
    A.drawRoom(bgCtx, lv);
    // decoración festiva extra para el nivel final (confeti en el suelo)
    if (lv.id === 'grancaos') {
      const rng = mulberry32(424242);
      const cols = ['#ffd166', '#ff7aa8', '#7ee8ff', '#b78cff', '#72c05b'];
      for (let i = 0; i < 46; i++) {
        const x = 14 + Math.floor(rng() * (W - 28)), y = 76 + Math.floor(rng() * (H - 86));
        bgCtx.fillStyle = cols[i % cols.length];
        bgCtx.fillRect(x, y, rng() < 0.35 ? 3 : 2, 2);
      }
    }

    generateRoom(lv, index);
    renderGrime();

    // robot: empieza junto a Larguiro, en zona despejada
    const homeX = clamp(lv.larguiro.x + 32, 16, W - 16);
    const homeY = clamp(lv.larguiro.y + 26, B.FLOOR_Y + 20, H - 22);
    G.robot = {
      x: homeX, y: homeY, homeX: homeX, homeY: homeY,
      target: -1, retarget: 0, active: false, sparkle: 0
    };

    G.lastTime = performance.now();
    emit('levelStart', { index: index, level: lv, totalLevels: LEVELS.length });
    say(lv.barks.start, 'idle', 99);
    SFX.levelStart();
    draw();
  }

  function pause() {
    if (G.status !== 'playing') return false;
    G.status = 'paused';
    G.pointer.down = false;
    G.activePointer = null;
    G.scrubPos = null;
    G.scrubSpeed = 0;
    G.wasScrubbing = false;
    SFX.setScrub(false);
    return true;
  }

  function resume() {
    if (G.status !== 'paused') return false;
    G.status = 'playing';
    G.lastTime = performance.now();
    SFX.resume();
    return true;
  }

  function stop() {
    clearTimeout(G.completeTimeout);
    G.status = 'idle';
    G.pointer.down = false;
    G.activePointer = null;
    G.suppressScrub = false;
    G.scrubPos = null;
    G.wasScrubbing = false;
    SFX.setScrub(false);
  }

  function finishLevel() {
    if (G.status !== 'playing') return;
    G.status = 'complete';
    G.pointer.down = false;
    G.activePointer = null;
    G.scrubPos = null;
    G.wasScrubbing = false;
    SFX.setScrub(false);
    gctx.clearRect(0, 0, W, H);
    G.larg.mood = 'dance';
    G.larg.moodUntil = G.t + 99;

    const lv = G.level, index = G.levelIndex;
    const stars = G.time <= lv.par ? 3 : (G.time <= lv.par * 1.5 ? 2 : 1);
    const prev = save.levels[lv.id];
    const firstClear = !prev || !prev.completed;
    const starsBonus = stars * B.STAR_BONUS;
    const raw = firstClear
      ? (lv.baseReward + starsBonus + lv.firstBonus)
      : Math.round((lv.baseReward + starsBonus) * 0.5);
    const tipMult = B.TIP_MULT[save.upgrades.tip];
    const coins = Math.round(raw * tipMult);
    const prevBest = prev ? prev.bestTime : null;
    const newRecord = prevBest == null || G.time < prevBest;
    save.coins += coins;
    save.levels[lv.id] = {
      completed: true,
      stars: Math.max(stars, prev ? prev.stars : 0),
      bestTime: prevBest != null ? Math.min(prevBest, G.time) : G.time,
      plays: (prev ? prev.plays : 0) + 1
    };
    const unlockedBefore = save.unlocked;
    if (index + 1 > save.unlocked && index + 1 < LEVELS.length) save.unlocked = index + 1;
    saveGame();

    G.result = {
      index, levelId: lv.id, levelName: lv.name, num: lv.num,
      time: G.time, par: lv.par, stars, coins, firstClear, newRecord,
      itemsCollected: G.itemsCollected, itemsTotal: G.itemsTotal,
      tipMult, base: lv.baseReward, firstBonus: lv.firstBonus,
      unlockedNext: save.unlocked > unlockedBefore ? save.unlocked : -1,
      isFinal: index === LEVELS.length - 1,
      bestTime: save.levels[lv.id].bestTime
    };

    spawnConfetti();
    burst(W / 2, H / 2, ['#ffd166', '#fff6e2', '#b78cff', '#7ee8ff'], 26, 130, { gravity: 20, life: 1.0, plus: 0.45, rise: -60 });
    SFX.complete();
    say(lv.barks.complete, 'dance', 99);
    emitProgress();
    emit('coins');
    emitTick(0.2);

    clearTimeout(G.completeTimeout);
    G.completeTimeout = setTimeout(() => {
      if (G.status === 'complete' && G.result) emit('levelComplete', G.result);
    }, 950);
  }

  /* ============================================================
     ENTRADA (ratón / táctil / lápiz)
     ============================================================ */
  function worldFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clamp(((e.clientX - rect.left) / rect.width) * W, 0, W),
      y: clamp(((e.clientY - rect.top) / rect.height) * H, 0, H)
    };
  }
  function isInsideRect(e) {
    const rect = canvas.getBoundingClientRect();
    return e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (G.status !== 'playing') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (G.activePointer !== null) return;
    e.preventDefault();
    SFX.ensure();
    const p = worldFromEvent(e);
    G.pointer.x = p.x; G.pointer.y = p.y; G.pointer.inside = true;
    // ¿objeto perdido?
    const it = itemAt(p.x, p.y);
    if (it) {
      collectItem(it);
      G.suppressScrub = true;
      return;
    }
    G.activePointer = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* opcional */ }
    G.pointer.down = true;
    G.scrubPos = { x: clamp(p.x, 4, W - 4), y: clamp(p.y, B.FLOOR_Y + 2, H - 2) };
    G.hasScrubbed = true;
    emit('firstScrub');
    // pequeño golpe inmediato para que el toque se note
    applyScrubAt(p.x, p.y, 0.02);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (G.status !== 'playing' && G.status !== 'paused') return;
    const p = worldFromEvent(e);
    if (G.activePointer !== null && e.pointerId !== G.activePointer) return;
    G.pointer.x = p.x; G.pointer.y = p.y;
    G.pointer.inside = G.pointer.down || isInsideRect(e);
  });

  function endPointer(e) {
    if (G.activePointer !== null && e.pointerId !== G.activePointer) return;
    G.pointer.down = false;
    G.activePointer = null;
    G.suppressScrub = false;
    G.scrubPos = null;
    G.scrubSpeed = 0;
    G.wasScrubbing = false;
    SFX.setScrub(false);
    // con el dedo o el lápiz ocultamos el anillo al levantar; con el ratón se queda como indicador
    if (e && e.pointerType && e.pointerType !== 'mouse') G.pointer.inside = false;
    else if (e && e.clientX != null) G.pointer.inside = isInsideRect(e);
    try { if (e && canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch (err) { /* opcional */ }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerenter', (e) => {
    if (G.status !== 'playing') return;
    const p = worldFromEvent(e); G.pointer.x = p.x; G.pointer.y = p.y; G.pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', (e) => {
    if (G.pointer.down) return;
    G.pointer.inside = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('dragstart', (e) => e.preventDefault());

  /* ============================================================
     BUCLE PRINCIPAL
     ============================================================ */
  function loop(now) {
    window.requestAnimationFrame(loop);
    if (!G.screenActive || G.status === 'idle') { G.lastTime = now; return; }
    let dt = (now - G.lastTime) / 1000;
    G.lastTime = now;
    if (!isFinite(dt) || dt <= 0) dt = 0.016;
    dt = Math.min(dt, 0.05);
    update(dt);
    if (G.status !== 'paused') draw();
  }
  window.requestAnimationFrame(loop);

  /* ============================================================
     API PÚBLICA
     ============================================================ */
  window.LarguiroGame = {
    startLevel, pause, resume, stop, triggerHint, refreshStats,
    getSave: () => save,
    saveGame, resetSave,
    setActive(active) {
      G.screenActive = !!active;
      G.lastTime = performance.now();
    },
    getStatus: () => G.status,
    getCurrentIndex: () => G.levelIndex,
    getStats: () => G.stats,
    getTime: () => G.time,
    getResult: () => G.result,
    getHintCooldown: () => G.hints.cooldown,
    // utilidades de depuración / pruebas
    _debug: { state: G, finishLevel, applyScrubAt, cleanAllForTest: () => { for (let i = 0; i < SIZE; i++) if (G.grid[i]) cleanCell(i, 'player'); } }
  };
})();
