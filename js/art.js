/* ============================================================
   Limpia la Casa de Larguiro — arte pixelado de las habitaciones
   Todo se dibuja con rectángulos de píxeles (sin imágenes externas).
   ============================================================ */
(function () {
  'use strict';

  const W = 480, H = 270, FLOOR_Y = 64;

  /* ---------- utilidades de dibujo ---------- */
  function r(g, x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function fr(g, x, y, w, h, c, t) {
    t = t || 1;
    r(g, x, y, w, t, c); r(g, x, y + h - t, w, t, c);
    r(g, x, y, t, h, c); r(g, x + w - t, y, t, h, c);
  }
  function ell(g, cx, cy, rx, ry, c) {
    g.fillStyle = c;
    for (let y = -ry; y <= ry; y++) {
      const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.0001))));
      g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1);
    }
  }
  function ring(g, cx, cy, rx, ry, c, th) {
    th = th || 1;
    g.fillStyle = c;
    const iry = Math.max(1, ry - th);
    for (let y = -ry; y <= ry; y++) {
      const outer = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.0001))));
      const inner = Math.abs(y) <= iry
        ? Math.round((rx - th) * Math.sqrt(Math.max(0, 1 - (y * y) / (iry * iry + 0.0001))))
        : -1;
      if (inner < 0) {
        g.fillRect(Math.round(cx - outer), Math.round(cy + y), outer * 2 + 1, 1);
      } else {
        const w = outer - inner;
        if (w > 0) {
          g.fillRect(Math.round(cx - outer), Math.round(cy + y), w, 1);
          g.fillRect(Math.round(cx + inner + 1), Math.round(cy + y), w, 1);
        }
      }
    }
  }
  function line(g, x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    g.fillStyle = c;
    for (let guard = 0; guard < 400; guard++) {
      g.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function spark(g, cx, cy, size, c) {
    r(g, cx, cy - size, 1, size * 2 + 1, c);
    r(g, cx - size, cy, size * 2 + 1, 1, c);
    r(g, cx - 1, cy - 1, 3, 3, c);
  }
  function shadow(g, cx, cy, rx, ry) {
    ell(g, cx, cy, rx, ry, 'rgba(8,16,18,0.24)');
  }
  function cloud(g, x, y, w, c) {
    r(g, x + 4, y, w - 10, 2, c);
    r(g, x + 1, y + 2, w - 2, 3, c);
    r(g, x, y + 4, w, 2, c);
  }
  function webCorner(g, cx, cy, size, flip, c) {
    const pts = [];
    const n = 5;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * (Math.PI / 2);
      const x = cx + flip * Math.cos(a) * size;
      const y = cy + Math.sin(a) * size;
      line(g, cx, cy, x, y, c);
      pts.push([x, y]);
    }
    [0.38, 0.66, 0.92].forEach((t) => {
      for (let i = 0; i < n; i++) {
        line(g, cx + (pts[i][0] - cx) * t, cy + (pts[i][1] - cy) * t,
          cx + (pts[i + 1][0] - cx) * t, cy + (pts[i + 1][1] - cy) * t, c);
      }
    });
  }

  /* ---------- suelos ---------- */
  function floorTopShade(g) {
    for (let i = 0; i < 8; i++) {
      r(g, 0, FLOOR_Y + i, W, 1, 'rgba(8,12,18,' + (0.22 * (1 - i / 8)).toFixed(3) + ')');
    }
  }
  function woodFloor(g, pal) {
    r(g, 0, FLOOR_Y, W, H - FLOOR_Y, pal.base);
    let row = 0;
    for (let y = FLOOR_Y; y < H; y += 16, row++) {
      r(g, 0, y, W, 1, pal.hi);
      r(g, 0, y + 15, W, 1, pal.seam);
      const off = (row % 2) * 24;
      for (let x = -off; x < W; x += 64) {
        r(g, x, y, 1, 16, pal.dark);
        r(g, x + 8, y + 4, 4, 1, pal.hi);
        r(g, x + 24, y + 10, 6, 1, pal.seam);
        r(g, x + 46, y + 5, 3, 1, pal.grain || pal.seam);
        r(g, x + 40, y + 3, 1, 1, pal.nail || pal.dark);
        r(g, x + 40, y + 11, 1, 1, pal.nail || pal.dark);
      }
    }
    floorTopShade(g);
  }
  function tileFloor(g, o) {
    const sx = o.size || 24, sy = o.sizeY || sx;
    let row = 0;
    for (let y = FLOOR_Y; y < H; y += sy, row++) {
      const off = (o.offsetRows && row % 2) ? Math.floor(sx / 2) : 0;
      let col = 0;
      for (let x = -off; x < W; x += sx, col++) {
        let c;
        if (o.pick) c = o.pick(col, row, x, y);
        else c = ((col + row) % 2 === 0) ? o.a : o.b;
        r(g, x, y, sx, sy, c);
        const hsh = (col * 37 + row * 91 + x * 3 + 1000) & 15;
        if (o.hi && hsh % 4 === 0) r(g, x + 3 + (hsh % 4), y + 4 + (hsh % 5), 2, 1, o.hi);
        if (o.scuff && hsh % 5 === 0) r(g, x + sx - 9, y + sy - 6, 4, 1, o.scuff);
        if (o.glint) r(g, x + 2, y + 2, sx - 4, 1, o.glint);
        r(g, x, y, sx, 1, o.grout);
        r(g, x, y, 1, sy, o.grout);
        if (o.ygrout !== false) r(g, x, y + sy - 1, sx, 1, o.grout);
      }
    }
    floorTopShade(g);
  }

  /* ---------- alfombras ---------- */
  function rug(g, x, y, w, h, pal, pattern) {
    r(g, x + 3, y + 4, w, h, 'rgba(0,0,0,0.22)');
    const frc = pal.fringe || pal.borderHi;
    for (let fx = x + 3; fx < x + w - 3; fx += 4) {
      r(g, fx, y - 3, 2, 3, frc);
      r(g, fx, y + h, 2, 3, frc);
    }
    const bd = pal.borderDark || pal.border;
    r(g, x - 2, y, w + 4, h, bd);
    r(g, x, y - 2, w, h + 4, bd);
    r(g, x, y, w, h, pal.border);
    r(g, x + 3, y + 3, w - 6, h - 6, pal.borderHi || pal.accent);
    r(g, x + 5, y + 5, w - 10, h - 10, pal.base);
    const ix = x + 9, iy = y + 9, iw = w - 18, ih = h - 18;
    if (pattern === 'diamond') {
      fr(g, ix, iy, iw, ih, pal.accent2 || pal.borderHi, 1);
      let ry = 0;
      for (let py = iy + 9; py < iy + ih - 3; py += 16, ry++) {
        for (let px = ix + 12 + (ry % 2) * 12; px < ix + iw - 6; px += 24) {
          for (let d = -3; d <= 3; d++) {
            const ww = 3 - Math.abs(d);
            r(g, px - ww, py + d, ww * 2 + 1, 1, pal.accent);
          }
          r(g, px - 1, py - 1, 3, 3, pal.accent2 || pal.borderHi);
        }
      }
    } else if (pattern === 'stripes') {
      for (let py = iy; py < iy + ih; py += 12) {
        r(g, ix, py, iw, 5, pal.accent);
        r(g, ix, py + 2, iw, 1, pal.accent2 || pal.accent);
      }
    } else if (pattern === 'zigzag') {
      for (let px = ix + 2; px < ix + iw - 6; px += 20) {
        let k = 0;
        for (let py = iy + 2; py < iy + ih - 5; py += 6, k++) {
          const sh = (k % 2 === 0) ? 0 : 4;
          r(g, px + sh, py, 4, 6, pal.accent);
          r(g, px + sh, py, 4, 1, pal.accent2 || pal.accent);
        }
      }
    } else if (pattern === 'plain') {
      fr(g, ix + 5, iy + 5, iw - 10, ih - 10, pal.accent, 2);
      r(g, ix + iw / 2 - 2, iy + ih / 2 - 2, 5, 5, pal.accent);
    }
  }

  /* ---------- paredes y ventanas ---------- */
  function wallBase(g, o) {
    r(g, 0, 0, W, 64, o.base);
    if (o.style === 'stripes') {
      for (let x = 6; x < W; x += 24) {
        r(g, x, 0, 8, 64, o.stripe);
        r(g, x + 16, 0, 2, 64, o.stripe2 || o.stripe);
      }
      if (o.dot) {
        for (let x = 24; x < W; x += 24) {
          for (let y = 8; y < 44; y += 16) {
            r(g, x, y, 2, 2, o.dot);
            r(g, x - 1, y + 1, 4, 0, o.dot);
          }
        }
      }
    } else if (o.style === 'dots') {
      for (let x = 8; x < W; x += 16) {
        for (let y = 8; y < 44; y += 16) {
          r(g, x + ((y / 16) % 2) * 8, y, 2, 2, o.stripe);
        }
      }
    } else if (o.style === 'panels') {
      for (let x = 0; x < W; x += 24) {
        r(g, x, 0, 1, 44, o.stripe);
        r(g, x + 2, 0, 1, 44, o.stripe2 || o.stripe);
      }
    }
    if (o.wain) {
      r(g, 0, 44, W, 16, o.wain);
      r(g, 0, 44, W, 1, o.wainHi);
      r(g, 0, 46, W, 1, o.wainDark);
      for (let x = 0; x < W; x += 22) r(g, x, 47, 1, 12, o.wainDark);
      r(g, 0, 55, W, 1, o.wainDark);
    }
    r(g, 0, 0, W, 5, 'rgba(0,0,0,0.16)');
    r(g, 0, 60, W, 4, o.baseboard || '#223432');
    r(g, 0, 60, W, 1, o.baseboardHi || '#3d5b58');
  }

  function windowBox(g, x, y, w, h, o, bands) {
    const frc = o.frame || '#f1e2c2';
    const frd = o.frameDark || '#77593f';
    r(g, x - 5, y - 5, w + 10, h + 10, o.frameOut || '#2a2723');
    r(g, x - 3, y - 3, w + 6, h + 6, frc);
    r(g, x - 3, y - 3, w + 6, 1, 'rgba(255,255,255,0.35)');
    r(g, x - 3, y + h + 2, w + 6, 1, frd);
    const n = bands.length;
    for (let i = 0; i < n; i++) {
      const y0 = y + Math.round((i * h) / n);
      const y1 = y + Math.round(((i + 1) * h) / n);
      r(g, x, y0, w, y1 - y0, bands[i]);
    }
    if (o.stars) {
      const st = o.stars;
      st.forEach((s) => {
        const sx = x + Math.round(s[0] * w), sy = y + Math.round(s[1] * h);
        r(g, sx, sy, 1, 1, s[2] || '#fff3c4');
        if (s[3]) { r(g, sx - 1, sy, 3, 1, s[2] || '#fff3c4'); r(g, sx, sy - 1, 1, 3, s[2] || '#fff3c4'); }
      });
    }
    if (o.moon) {
      const mx = x + Math.round(o.moon[0] * w), my = y + Math.round(o.moon[1] * h), mr = o.moon[2];
      ell(g, mx, my, mr, mr, '#fff0b8');
      ell(g, mx - Math.round(mr * 0.55), my - Math.round(mr * 0.2), Math.max(1, mr - 2), Math.max(1, mr - 1), bands[0]);
    }
    if (o.sun) {
      const sx = x + Math.round(o.sun[0] * w), sy = y + Math.round(o.sun[1] * h), sr = o.sun[2];
      ell(g, sx, sy, sr, sr, '#fff3c4');
      ell(g, sx, sy, Math.max(1, sr - 2), Math.max(1, sr - 2), '#ffd166');
    }
    if (o.clouds) {
      o.clouds.forEach((c) => cloud(g, x + c[0], y + c[1], c[2], c[3] || 'rgba(255,255,255,0.72)'));
    }
    if (o.fireworks) {
      [[0.28, 0.32, '#ffd166'], [0.7, 0.28, '#ff7aa8'], [0.5, 0.58, '#7ee8ff']].forEach((f) => {
        const fx = x + Math.round(f[0] * w), fy = y + Math.round(f[1] * h);
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2;
          line(g, fx + Math.cos(ang) * 2, fy + Math.sin(ang) * 2, fx + Math.cos(ang) * 6, fy + Math.sin(ang) * 6, f[2]);
        }
        r(g, fx, fy, 1, 1, '#ffffff');
      });
    }
    if (o.rain) {
      for (let i = 0; i < 14; i++) {
        const rx = x + ((i * 17 + 5) % w), ry = y + ((i * 11 + 3) % (h - 5));
        line(g, rx, ry, rx - 1, ry + 3, 'rgba(190,225,255,0.55)');
      }
    }
    if (o.skyline) {
      const col = o.skyline[0], lit = o.skyline[1];
      let bx = x, k = 0;
      while (bx < x + w - 2) {
        const bw = 6 + ((k * 7 + 3) % 8);
        const bh = 5 + ((k * 5 + 2) % Math.max(6, Math.floor(h * 0.42)));
        r(g, bx, y + h - bh, Math.min(bw, x + w - bx), bh, col);
        if ((k * 3) % 2 === 0) r(g, bx + 2, y + h - bh + 2, 1, 1, lit);
        if ((k * 5) % 3 === 0 && bw > 6) r(g, bx + 4, y + h - bh + 4, 1, 1, lit);
        bx += bw;
        k++;
      }
    }
    if (o.frost) {
      for (let i = 0; i < 4; i++) line(g, x + 6 + i * 12, y + h - 4, x + 16 + i * 12, y + 4, 'rgba(255,255,255,0.28)');
    }
    const mx = x + Math.floor(w / 2) - 1, my = y + Math.floor(h / 2) - 1;
    r(g, mx, y, 2, h, frc);
    r(g, x, my, w, 2, frc);
    r(g, mx, y, 1, h, 'rgba(255,255,255,0.3)');
    r(g, x, y, 1, h, 'rgba(255,255,255,0.28)');
    r(g, x, y, w, 1, 'rgba(255,255,255,0.28)');
    if (o.arch) {
      // arco superior para ventanas redondas
      r(g, x - 3, y - 3, w + 6, 4, frc);
      r(g, x - 5, y - 6, w + 10, 3, o.frameOut || '#2a2723');
    }
    r(g, x - 7, y + h + 4, w + 14, 4, frc);
    r(g, x - 7, y + h + 8, w + 14, 2, frd);
    r(g, x - 7, y + h + 8, w + 14, 1, 'rgba(0,0,0,0.25)');
  }

  function curtain(g, x, y, w, h, base, dark, light) {
    r(g, x, y, w, h, base);
    for (let i = 0; i < w; i += 8) {
      r(g, x + i, y, 2, h, dark);
      r(g, x + i + 3, y, 2, h, light);
    }
    r(g, x, y, w, 2, light);
    r(g, x, y + h - 3, w, 3, dark);
    for (let i = 1; i < w; i += 4) r(g, x + i, y + h, 2, 3, dark);
  }

  /* ---------- plantas y detalles ---------- */
  function plant(g, x, y, big, potColor, leafA, leafB) {
    // (x,y) = esquina superior izquierda del tiesto; big = tamaño 0/1
    potColor = potColor || '#c66b45';
    leafA = leafA || '#3f8f55';
    leafB = leafB || '#6cc06a';
    const s = big ? 1.35 : 1;
    const potW = Math.round(22 * s), potH = Math.round(18 * s), cx = x + Math.round(potW / 2);
    shadow(g, cx, y + potH + 1, Math.round(potW / 2 + 3), 3);
    // hojas
    ell(g, cx, y - Math.round(12 * s), Math.round(15 * s), Math.round(14 * s), '#1f4a38');
    ell(g, cx - Math.round(6 * s), y - Math.round(15 * s), Math.round(8 * s), Math.round(10 * s), leafA);
    ell(g, cx + Math.round(7 * s), y - Math.round(11 * s), Math.round(7 * s), Math.round(9 * s), leafA);
    ell(g, cx + Math.round(1 * s), y - Math.round(20 * s), Math.round(6 * s), Math.round(8 * s), leafB);
    ell(g, cx - Math.round(2 * s), y - Math.round(9 * s), Math.round(9 * s), Math.round(6 * s), leafB);
    r(g, cx, y - Math.round(8 * s), Math.round(2 * s), Math.round(8 * s), '#2b6a4c');
    r(g, cx - Math.round(9 * s), y - Math.round(14 * s), 2, 2, '#a5e08a');
    r(g, cx + Math.round(4 * s), y - Math.round(23 * s), 2, 2, '#a5e08a');
    // tiesto
    r(g, x - 2, y - 2, potW + 4, 5, '#3c271f');
    r(g, x, y + 3, potW, potH - 3, '#3c271f');
    r(g, x + 2, y, potW - 4, potH - 2, potColor);
    r(g, x + 2, y + 2, potW - 4, 2, 'rgba(255,255,255,0.22)');
    r(g, x + 3, y + 4, 3, potH - 8, 'rgba(255,255,255,0.16)');
    r(g, x + potW - 6, y + 4, 3, potH - 8, 'rgba(0,0,0,0.18)');
  }

  function bookRow(g, x, y, w, h, colors, seed) {
    let bx = x;
    let k = seed || 0;
    while (bx < x + w - 2) {
      const bw = 3 + ((k * 7 + 1) % 4);
      const bh = h - ((k * 3) % Math.max(2, Math.floor(h * 0.22)));
      if (bx + bw > x + w) break;
      const c = colors[k % colors.length];
      r(g, bx, y + (h - bh), bw, bh, c);
      r(g, bx, y + (h - bh), bw, 1, 'rgba(255,255,255,0.28)');
      r(g, bx + bw - 1, y + (h - bh), 1, bh, 'rgba(0,0,0,0.25)');
      if (k % 3 === 0) r(g, bx + 1, y + (h - bh) + 4, bw - 2, 1, 'rgba(255,255,255,0.5)');
      bx += bw + 1;
      k++;
    }
  }

  /* ============================================================
     NIVEL 1 y 7 — EL SALÓN (normal y fiesta)
     ============================================================ */
  function salonArt(g, party) {
    if (!party) {
      wallBase(g, {
        base: '#3f7f78', style: 'stripes', stripe: '#3a756f', stripe2: '#478981', dot: '#4d938a',
        wain: '#2c5653', wainHi: '#4d938b', wainDark: '#254846', baseboard: '#1e3837', baseboardHi: '#3a615d'
      });
    } else {
      wallBase(g, {
        base: '#4b3b7c', style: 'dots', stripe: '#5e4b96',
        wain: '#32265c', wainHi: '#6a55a8', wainDark: '#2a2050', baseboard: '#1d1638', baseboardHi: '#4b3a80'
      });
      // estrellitas de fiesta en la pared
      [[40, 18], [76, 40], [118, 14], [160, 34], [398, 20], [438, 40], [462, 12], [364, 8]].forEach((p, i) => {
        spark(g, p[0], p[1], i % 2 ? 2 : 3, i % 2 ? '#ffd166' : '#ff9ec4');
      });
    }

    // Ventana o bola de disco
    if (!party) {
      r(g, 158, 6, 166, 3, '#2b201b');
      windowBox(g, 188, 12, 104, 40, {
        frame: '#f0dfbd', frameDark: '#6b4a37', sun: [0.73, 0.36, 6],
        clouds: [[8, 8, 28, 'rgba(255,240,220,0.6)'], [56, 18, 36, 'rgba(255,230,215,0.45)']],
        skyline: ['#3d2a4a', '#ffd98a']
      }, ['#ffd48c', '#ffb372', '#f28c70', '#d3687b']);
      curtain(g, 168, 10, 22, 48, '#c9573f', '#9f3b2c', '#e37b59');
      curtain(g, 291, 10, 22, 48, '#c9573f', '#9f3b2c', '#e37b59');
      r(g, 163, 7, 11, 6, '#ffd166'); r(g, 307, 7, 11, 6, '#ffd166');
      r(g, 164, 8, 9, 2, '#fff0b8'); r(g, 308, 8, 9, 2, '#fff0b8');
      // cuadro
      r(g, 52, 12, 46, 36, '#2b201b'); r(g, 55, 15, 40, 30, '#d7a94b');
      r(g, 58, 18, 34, 24, '#7fc8d6'); r(g, 58, 32, 34, 10, '#5aa06a');
      r(g, 64, 27, 10, 9, '#f7e4b0'); r(g, 78, 24, 14, 12, '#8a6a9c'); r(g, 84, 18, 5, 5, '#ffe28a');
      fr(g, 52, 12, 46, 36, '#3b2a1e', 1);
      // estantería
      r(g, 370, 14, 60, 5, '#2b201b'); r(g, 372, 15, 56, 2, '#a8734b');
      r(g, 374, 19, 3, 4, '#2b201b'); r(g, 421, 19, 3, 4, '#2b201b');
      bookRow(g, 376, 5, 20, 9, ['#e2543d', '#4cc9f0', '#ffd166', '#72c05b'], 2);
      r(g, 400, 3, 9, 11, '#e8d8b5'); r(g, 402, 1, 5, 2, '#8a6a4a'); r(g, 401, 7, 7, 2, '#c9573f');
      ell(g, 420, 9, 5, 5, '#3f8f55'); r(g, 418, 11, 5, 4, '#c66b45'); r(g, 419, 6, 2, 2, '#8fdc7a');
    } else {
      // Bola de disco
      r(g, 238, 0, 3, 12, '#d9d2f0');
      ell(g, 240, 24, 17, 17, '#1b1538');
      ell(g, 240, 24, 15, 15, '#9aa3c7');
      ell(g, 236, 20, 9, 9, '#d7dcf2');
      ell(g, 247, 30, 7, 7, '#6d76a3');
      [[231, 15, 4, 3], [243, 18, 5, 4], [234, 27, 4, 4], [245, 29, 4, 3], [238, 22, 3, 3]].forEach((t, i) => {
        r(g, t[0], t[1], t[2], t[3], i % 2 ? '#ffffff' : '#ffd166');
      });
      // destellos de luces de colores
      [[196, 16, '#ff7aa8'], [210, 48, '#ffd166'], [270, 14, '#7ee8ff'], [286, 44, '#b78cff'], [214, 34, '#7ee8ff'], [274, 28, '#ffd166']].forEach((d) => {
        r(g, d[0], d[1], 3, 3, d[2]); r(g, d[0] + 1, d[1] - 2, 1, 7, d[2]); r(g, d[0] - 2, d[1] + 1, 7, 1, d[2]);
      });
      // banderines
      const bcols = ['#ffd166', '#ff7aa8', '#7ee8ff', '#b78cff', '#72c05b'];
      for (let i = 0; i < 9; i++) {
        const bx = 36 + i * 13;
        const c = bcols[i % bcols.length];
        for (let d = 0; d < 6; d++) r(g, bx + d, 14 + d, 11 - d * 2, 1, c);
      }
      for (let i = 0; i < 9; i++) {
        const bx = 364 + i * 13;
        const c = bcols[(i + 2) % bcols.length];
        for (let d = 0; d < 6; d++) r(g, bx + d, 14 + d, 11 - d * 2, 1, c);
      }
      r(g, 0, 13, 128, 1, '#d9d2f0'); r(g, 0, 14, 128, 1, '#2b2050');
      r(g, 352, 13, 128, 1, '#d9d2f0'); r(g, 352, 14, 128, 1, '#2b2050');
      // guirnalda de luces
      const lcols = ['#ffd166', '#ff7aa8', '#7ee8ff', '#b78cff'];
      for (let i = 0; i < 12; i++) {
        const lx = 18 + i * 11, ly = 42 + Math.round(Math.sin((i / 11) * Math.PI) * 6);
        r(g, lx, ly, 3, 3, lcols[i % 4]); r(g, lx + 1, ly - 1, 1, 1, '#ffffff');
      }
      for (let i = 0; i < 12; i++) {
        const lx = 350 + i * 11, ly = 42 + Math.round(Math.sin((i / 11) * Math.PI) * 6);
        r(g, lx, ly, 3, 3, lcols[(i + 1) % 4]); r(g, lx + 1, ly - 1, 1, 1, '#ffffff');
      }
      // globos
      [[22, 18, '#ff7aa8'], [34, 8, '#ffd166'], [14, 36, '#7ee8ff']].forEach((b, i) => {
        ell(g, b[0], b[1], 6, 8, '#1d1638'); ell(g, b[0], b[1], 5, 7, b[2]);
        r(g, b[0] - 3, b[1] - 4, 2, 3, 'rgba(255,255,255,0.6)');
        r(g, b[0], b[1] + 8, 2, 2, b[2]);
        line(g, b[0] + 1, b[1] + 10, 28 + i * 2, 52, 'rgba(235,230,255,0.55)');
      });
      [[452, 20, '#b78cff'], [466, 32, '#72c05b']].forEach((b, i) => {
        ell(g, b[0], b[1], 6, 8, '#1d1638'); ell(g, b[0], b[1], 5, 7, b[2]);
        r(g, b[0] - 3, b[1] - 4, 2, 3, 'rgba(255,255,255,0.6)');
        line(g, b[0], b[1] + 9, 460, 54, 'rgba(235,230,255,0.55)');
      });
    }

    // suelo
    woodFloor(g, party ? {
      base: '#8a5b40', hi: '#a87555', seam: '#633e2c', dark: '#4c2e21', grain: '#69432f', nail: '#d4a77b'
    } : {
      base: '#b9784a', hi: '#cb8a58', seam: '#945a36', dark: '#7a472b', grain: '#a2643d', nail: '#e3b37e'
    });

    // alfombra
    rug(g, 126, 122, 226, 112, party ? {
      base: '#5b2f7d', border: '#e0a93b', borderDark: '#7a4b16', borderHi: '#ffe08a', accent: '#d95d9a', accent2: '#7ee8ff', fringe: '#ffe08a'
    } : {
      base: '#a8443c', border: '#e1b25a', borderDark: '#6e3d24', borderHi: '#f6d98e', accent: '#e9c27a', accent2: '#8f3530', fringe: '#f0d596'
    }, 'diamond');

    // sofá
    (function sofa() {
      const x = 144, y = 68, w = 156, h = 46;
      shadow(g, x + w / 2, y + h + 1, w / 2 + 4, 6);
      r(g, x - 2, y - 2, w + 4, h + 4, '#163632');
      r(g, x, y, w, h, '#21544d');
      r(g, x, y, w, 18, '#347e75');
      r(g, x + 3, y + 2, w - 6, 3, party ? '#5fb8ab' : '#5cb3a7');
      r(g, x + 3, y + 5, w - 6, 1, '#2b6e65');
      // cojines del respaldo
      r(g, x + 16, y + 7, 60, 11, '#3f8d83'); r(g, x + 17, y + 8, 58, 2, '#58ada1');
      r(g, x + 80, y + 7, 60, 11, '#3f8d83'); r(g, x + 81, y + 8, 58, 2, '#58ada1');
      // asientos
      r(g, x + 10, y + 18, 67, 20, '#4c9c91'); r(g, x + 79, y + 18, 67, 20, '#4c9c91');
      r(g, x + 10, y + 18, 67, 2, '#6dbdb0'); r(g, x + 79, y + 18, 67, 2, '#6dbdb0');
      r(g, x + 10, y + 35, 67, 3, '#32766d'); r(g, x + 79, y + 35, 67, 3, '#32766d');
      r(g, x + 43, y + 25, 2, 2, '#2a655d'); r(g, x + 111, y + 25, 2, 2, '#2a655d');
      // reposabrazos
      r(g, x, y + 14, 12, 28, '#2f766d'); r(g, x, y + 14, 12, 3, '#5fb0a4');
      r(g, x + w - 12, y + 14, 12, 28, '#2f766d'); r(g, x + w - 12, y + 14, 12, 3, '#5fb0a4');
      r(g, x + 2, y + 17, 2, 22, '#3f8d83'); r(g, x + w - 4, y + 17, 2, 22, '#3f8d83');
      // base y patas
      r(g, x + 2, y + 40, w - 4, 4, '#1e4a44');
      r(g, x + 6, y + h, 6, 4, '#122b28'); r(g, x + w - 12, y + h, 6, 4, '#122b28');
      // cojines decorativos
      r(g, x + 20, y + 23, 16, 14, '#f29e4c'); r(g, x + 20, y + 23, 16, 2, '#ffc078'); fr(g, x + 20, y + 23, 16, 14, '#8f5320', 1);
      r(g, x + 119, y + 23, 16, 14, '#ffd166'); r(g, x + 119, y + 23, 16, 2, '#fff0b8'); fr(g, x + 119, y + 23, 16, 14, '#9a6a1e', 1);
      r(g, x + 27, y + 29, 3, 3, '#ffd166'); r(g, x + 125, y + 29, 3, 3, '#f29e4c');
    })();

    // tele + mueble
    (function tele() {
      shadow(g, 388, 108, 54, 5);
      r(g, 336, 66, 104, 42, '#2b1b14');
      r(g, 338, 68, 100, 38, '#6b4630');
      r(g, 338, 68, 100, 3, '#9a6a48');
      r(g, 344, 76, 42, 24, '#583725'); fr(g, 344, 76, 42, 24, '#8d5f40', 1);
      r(g, 392, 76, 40, 24, '#583725'); fr(g, 392, 76, 40, 24, '#8d5f40', 1);
      r(g, 362, 87, 5, 2, '#ffd166'); r(g, 410, 87, 5, 2, '#ffd166');
      r(g, 342, 106, 6, 4, '#1c110d'); r(g, 430, 106, 6, 4, '#1c110d');
      // televisión
      r(g, 350, 40, 82, 32, '#201b26');
      r(g, 352, 42, 78, 26, '#151b2c');
      r(g, 354, 44, 74, 22, '#233457');
      for (let i = 0; i < 4; i++) r(g, 358 + i * 12, 62 - i * 3, 8, 2, 'rgba(126,232,255,0.3)');
      r(g, 380, 72, 22, 3, '#201b26'); r(g, 374, 75, 34, 2, '#201b26');
      // planta pequeña sobre el mueble
      ell(g, 426, 58, 6, 5, '#2f6a4c'); ell(g, 424, 55, 4, 4, '#5cb36b'); r(g, 420, 61, 12, 8, '#c66b45'); r(g, 422, 61, 8, 2, '#e08d63');
    })();

    // mesita de café
    (function mesa() {
      shadow(g, 236, 182, 48, 7);
      r(g, 196, 174, 6, 12, '#3d2618'); r(g, 268, 174, 6, 12, '#3d2618');
      r(g, 200, 168, 72, 8, '#6b4228');
      r(g, 190, 144, 92, 4, '#2b1a10');
      r(g, 192, 146, 88, 26, '#a86b3f');
      r(g, 192, 146, 88, 3, '#c98b58'); r(g, 192, 146, 3, 26, '#c98b58');
      r(g, 192, 168, 88, 4, '#7a4a2a');
      r(g, 196, 152, 22, 14, '#f3ead6'); r(g, 198, 154, 18, 4, '#e2543d'); r(g, 198, 160, 12, 1, '#6b5b4b'); r(g, 198, 163, 14, 1, '#6b5b4b');
      r(g, 248, 152, 9, 8, '#f7f1e3'); r(g, 250, 154, 5, 3, '#6b3f26'); r(g, 251, 160, 3, 2, '#f7f1e3');
      r(g, 287, 155, 4, 4, '#ffd166'); r(g, 288, 159, 2, 4, '#72c05b');
      r(g, 264, 154, 14, 4, '#3a3f47'); r(g, 267, 155, 2, 2, '#ff7a6b'); r(g, 272, 155, 3, 2, '#7ee8ff');
    })();

    // butaca
    (function butaca() {
      const x = 30, y = 208, w = 56, h = 44;
      shadow(g, x + w / 2, y + h + 1, w / 2 + 3, 5);
      r(g, x - 2, y - 2, w + 4, h + 4, '#3e2714');
      r(g, x, y, w, h, '#8c5a1f');
      r(g, x, y, w, 15, '#d79a3b'); r(g, x + 2, y + 2, w - 4, 2, '#f4cb72');
      r(g, x + 10, y + 17, 36, 18, '#e0a746'); r(g, x + 10, y + 17, 36, 2, '#f6cf7c'); r(g, x + 10, y + 32, 36, 3, '#ad7324');
      r(g, x, y + 12, 10, 28, '#b87a2b'); r(g, x, y + 12, 10, 3, '#eab959');
      r(g, x + w - 10, y + 12, 10, 28, '#b87a2b'); r(g, x + w - 10, y + 12, 10, 3, '#eab959');
      r(g, x + 23, y + 24, 3, 3, '#9a641e');
      r(g, x + 2, y + 39, w - 4, 3, '#744913');
      r(g, x + 4, y + h, 5, 4, '#2c1a0d'); r(g, x + w - 9, y + h, 5, 4, '#2c1a0d');
    })();

    // planta grande
    plant(g, 434, 228, true, '#c66b45', '#3f8f55', '#6cc06a');
    // maceta sombra extra
    shadow(g, 450, 257, 16, 3);
  }

  /* ============================================================
     NIVEL 2 — LA COCINA
     ============================================================ */
  function cocinaArt(g) {
    // pared de azulejos
    r(g, 0, 0, W, 64, '#eacb80');
    for (let y = 0; y < 60; y += 15) {
      for (let x = 0; x < W; x += 20) {
        const alt = ((x / 20 + y / 15) % 2 === 0);
        r(g, x + 1, y + 1, 19, 14, alt ? '#f0d48d' : '#e8c676');
        r(g, x + 2, y + 2, 17, 1, 'rgba(255,255,255,0.25)');
        r(g, x, y + 15, 20, 1, '#c9a35f'); r(g, x, y, 1, 15, '#c9a35f');
      }
    }
    // cenefa
    r(g, 0, 44, W, 10, '#d68a5e');
    for (let x = 0; x < W; x += 16) {
      r(g, x, 44, 8, 8, '#e8b06e'); r(g, x + 8, 44, 8, 8, '#b85f43');
      r(g, x + 3, 47, 2, 2, '#fff0b8');
    }
    r(g, 0, 54, W, 2, '#8f4a34');
    r(g, 0, 56, W, 4, '#e3c27a'); r(g, 0, 58, W, 1, '#c9a35f');
    // junta inferior y zócalo
    r(g, 0, 60, W, 4, '#5d4531'); r(g, 0, 60, W, 1, '#8f6d4d');
    r(g, 0, 0, W, 4, 'rgba(0,0,0,0.12)');

    // ventana
    windowBox(g, 38, 12, 92, 36, {
      frame: '#fff8e8', frameDark: '#a58c66', sun: [0.76, 0.3, 5],
      clouds: [[10, 7, 26, 'rgba(255,255,255,0.85)'], [50, 17, 34, 'rgba(255,255,255,0.7)']],
      stars: []
    }, ['#8fd6f2', '#a9e2f5', '#c9eff6', '#e8f8e8']);
    // colinas verdes dentro de la ventana
    for (let i = 0; i < 30; i++) r(g, 40 + i, 44 - Math.round(Math.sin(i / 9) * 3 + 3), 1, 9, '#6fbf6a');
    r(g, 40, 44, 88, 3, '#5aa85a');
    curtain(g, 24, 8, 14, 46, '#d9573f', '#a83a2c', '#f07a5c');
    curtain(g, 130, 8, 14, 46, '#d9573f', '#a83a2c', '#f07a5c');
    r(g, 20, 6, 128, 3, '#3c2a20');

    // estante y sartenes
    r(g, 288, 12, 66, 5, '#2f2118'); r(g, 290, 13, 62, 2, '#a8734b');
    r(g, 293, 17, 3, 4, '#2f2118'); r(g, 346, 17, 3, 4, '#2f2118');
    r(g, 294, 3, 8, 9, '#d9e6e3'); r(g, 296, 1, 4, 2, '#b85f43'); r(g, 295, 7, 6, 2, '#f0c36a');
    r(g, 306, 4, 8, 8, '#e8c676'); r(g, 308, 2, 4, 2, '#8f6d4d'); r(g, 307, 8, 6, 1, '#b85f43');
    ell(g, 328, 8, 5, 5, '#3f8f55'); r(g, 325, 10, 6, 4, '#c66b45'); r(g, 328, 4, 2, 2, '#8fdc7a');
    r(g, 340, 3, 7, 9, '#7ee8ff'); r(g, 342, 1, 3, 2, '#4c9c91'); r(g, 341, 7, 5, 2, '#fff0b8');

    // barra de sartenes
    r(g, 158, 10, 122, 4, '#3a2a20'); r(g, 160, 11, 118, 1, '#a8734b');
    [[178, 7], [212, 9], [248, 6], [278, 8]].forEach((p, i) => {
      const cx = p[0], cy = 24 + (i % 2) * 3, rr = p[1];
      r(g, cx - 1, 12, 2, 8, '#3a2a20');
      ell(g, cx, cy, rr + 1, rr + 1, '#252b33');
      ell(g, cx, cy, rr - 1, rr - 1, '#4a525d');
      ell(g, cx - 1, cy - 1, rr - 3, rr - 3, '#69727e');
      r(g, cx - 2, cy - 2, 3, 2, '#9aa4b0');
      r(g, cx, cy, 2, 1, '#252b33');
    });
    // reloj
    ell(g, 376, 24, 11, 11, '#3a2a20'); ell(g, 376, 24, 9, 9, '#fff6e2'); ell(g, 376, 24, 7, 7, '#f3e6cc');
    r(g, 376, 19, 2, 6, '#3a2a20'); r(g, 378, 24, 5, 2, '#3a2a20'); r(g, 375, 23, 4, 4, '#d9573f');

    // suelo damero
    tileFloor(g, {
      size: 24, a: '#f0deb6', b: '#d0875f', grout: '#a98a66',
      hi: 'rgba(255,255,255,0.26)', scuff: 'rgba(90,50,30,0.16)', glint: 'rgba(255,255,255,0.2)'
    });

    // alfombrilla
    rug(g, 126, 116, 76, 28, {
      base: '#e3a33c', border: '#7a4b1e', borderDark: '#4f2f12', borderHi: '#ffe08a', accent: '#fff0c2', accent2: '#c9723a', fringe: '#fff0c2'
    }, 'stripes');

    // encimera + fregadero + fogones
    (function counter() {
      shadow(g, 186, 110, 174, 5);
      // cuerpo
      r(g, 14, 64, 344, 44, '#2f2018');
      r(g, 16, 70, 340, 34, '#3d7d70');
      r(g, 16, 72, 340, 2, '#5ba396');
      // encimera
      r(g, 14, 64, 344, 8, '#e5b56c'); r(g, 14, 64, 344, 2, '#ffd995'); r(g, 14, 71, 344, 2, '#9c6a3e');
      // puertas
      function door(dx, dw) {
        r(g, dx, 77, dw, 24, '#357065'); fr(g, dx, 77, dw, 24, '#25534b', 1);
        r(g, dx + 2, 79, dw - 4, 1, '#5a9d90');
        const kx = dx + Math.floor(dw / 2) - 1;
        r(g, kx, 87, 3, 3, '#ffd166'); r(g, kx, 87, 1, 1, '#fff0b8');
      }
      door(18, 40); door(112, 42); door(158, 44); door(258, 46); door(308, 46);
      // cajones bajo la encimera
      r(g, 16, 73, 340, 3, '#2b5d54');
      // fregadero (delantal blanco)
      r(g, 60, 73, 52, 30, '#2c3838');
      r(g, 62, 75, 48, 26, '#eef2ec');
      r(g, 62, 75, 48, 3, '#ffffff'); r(g, 62, 98, 48, 3, '#b9c4bf');
      r(g, 67, 81, 38, 12, '#aab8b5'); r(g, 69, 83, 34, 8, '#7f9391'); r(g, 69, 83, 34, 2, '#5d7271');
      // grifo
      r(g, 84, 56, 4, 18, '#8f9ea3'); r(g, 84, 56, 2, 18, '#d9e4e6');
      r(g, 78, 54, 14, 4, '#aebcc0'); r(g, 78, 54, 14, 2, '#e8f0f1'); r(g, 76, 58, 4, 3, '#8f9ea3'); r(g, 90, 58, 4, 3, '#8f9ea3');
      r(g, 99, 62, 4, 7, '#d9e4e6'); r(g, 99, 62, 4, 2, '#8f9ea3'); r(g, 103, 69, 8, 3, '#8f9ea3');
      // fogones
      r(g, 204, 62, 56, 10, '#262b31'); r(g, 204, 62, 56, 2, '#4a525d');
      ell(g, 218, 67, 6, 3, '#111418'); ell(g, 218, 67, 4, 2, '#5a636e'); ell(g, 218, 67, 2, 1, '#ff7a4a');
      ell(g, 244, 67, 6, 3, '#111418'); ell(g, 244, 67, 4, 2, '#5a636e');
      // horno
      r(g, 206, 76, 52, 30, '#30353b'); fr(g, 206, 76, 52, 30, '#1b1f24', 1);
      r(g, 212, 81, 40, 17, '#181c21'); r(g, 214, 83, 36, 13, '#2a3138');
      r(g, 216, 85, 22, 2, 'rgba(255,180,110,0.35)'); r(g, 216, 89, 28, 1, 'rgba(126,232,255,0.25)');
      r(g, 210, 78, 44, 2, '#aeb8c0'); r(g, 210, 78, 44, 1, '#e4ecef');
      [214, 224, 234, 244].forEach((kx) => { r(g, kx, 100, 4, 3, '#aeb8c0'); r(g, kx, 100, 4, 1, '#e4ecef'); });
      // tabla y fruta
      r(g, 132, 62, 38, 6, '#b77b47'); r(g, 132, 62, 38, 2, '#d99a63');
      r(g, 136, 58, 20, 4, '#d7d2c0'); r(g, 140, 55, 5, 3, '#8a5a3a'); r(g, 149, 56, 4, 3, '#a86b3f');
      // bol de fruta
      r(g, 298, 59, 32, 4, '#3d7d70'); ell(g, 314, 61, 16, 5, '#2a5a52'); ell(g, 314, 59, 14, 4, '#4c9c91');
      ell(g, 306, 56, 4, 4, '#e2543d'); ell(g, 303, 55, 1, 1, '#ff9a8a');
      ell(g, 314, 54, 4, 4, '#f29e4c'); ell(g, 311, 53, 1, 1, '#ffd08a');
      ell(g, 322, 56, 4, 4, '#8ecf5a'); ell(g, 319, 55, 1, 1, '#d7f5a8');
      r(g, 313, 48, 2, 3, '#5a3a20'); r(g, 315, 48, 3, 2, '#3f8f55');
      // tetera
      r(g, 330, 57, 10, 7, '#d9573f'); r(g, 332, 54, 6, 3, '#e86b51'); r(g, 334, 52, 2, 2, '#ffd166'); r(g, 340, 57, 4, 2, '#d9573f'); r(g, 328, 59, 2, 3, '#b83d2d');
      r(g, 320, 60, 8, 3, '#f3ead6'); r(g, 322, 60, 4, 1, '#d7c9b0');
    })();

    // nevera
    (function nevera() {
      shadow(g, 416, 138, 30, 5);
      r(g, 386, 64, 58, 72, '#252d30');
      r(g, 388, 66, 54, 68, '#b9c6c8');
      r(g, 388, 66, 8, 68, '#dbe5e6');
      r(g, 438, 66, 4, 68, '#95a4a7');
      r(g, 388, 88, 54, 2, '#7f9093'); r(g, 388, 89, 54, 1, '#e4ecec');
      r(g, 393, 76, 4, 10, '#5f6f73'); r(g, 393, 96, 4, 24, '#5f6f73');
      r(g, 394, 77, 1, 8, '#dbe5e6'); r(g, 394, 97, 1, 22, '#dbe5e6');
      // imanes y notas
      r(g, 412, 74, 12, 14, '#fff6d8'); r(g, 414, 77, 8, 1, '#a08e72'); r(g, 414, 80, 6, 1, '#a08e72');
      r(g, 424, 73, 3, 3, '#e2543d'); r(g, 418, 96, 14, 12, '#ffe08a'); r(g, 421, 99, 8, 1, '#a08e72'); r(g, 421, 102, 5, 1, '#a08e72');
      r(g, 432, 98, 3, 3, '#4cc9f0'); r(g, 410, 114, 7, 7, '#f29e4c'); r(g, 413, 116, 2, 2, '#fff0b8');
      r(g, 424, 116, 9, 6, '#72c05b'); r(g, 427, 118, 3, 2, '#d7f5a8');
      // planta sobre la nevera
      ell(g, 416, 60, 7, 5, '#2f6a4c'); ell(g, 414, 57, 4, 4, '#5cb36b'); ell(g, 421, 58, 4, 3, '#3f8f55');
      r(g, 409, 62, 14, 5, '#c66b45'); r(g, 411, 62, 10, 2, '#e08d63');
    })();

    // mesa, sillas y comida
    (function table() {
      // sillas laterales
      function chair(cx, cy, flip) {
        shadow(g, cx, cy + 16, 14, 4);
        r(g, cx - 12, cy - 16, 24, 34, '#3a2417');
        r(g, cx - 10, cy - 14, 20, 30, flip ? '#3f7d70' : '#a8553f');
        r(g, cx - 10, cy - 14, 20, 4, flip ? '#5ba396' : '#cf7258');
        r(g, cx - 8, cy - 6, 16, 18, flip ? '#4c9486' : '#bd654d');
        fr(g, cx - 8, cy - 6, 16, 18, flip ? '#2a5a52' : '#7d3d2c', 1);
        r(g, cx - 11, cy + 14, 5, 5, '#3a2417'); r(g, cx + 6, cy + 14, 5, 5, '#3a2417');
      }
      chair(174, 184, false);
      chair(326, 184, true);
      // silla inferior (respaldo visible)
      shadow(g, 250, 242, 17, 4);
      r(g, 232, 220, 36, 30, '#3a2417'); r(g, 234, 222, 32, 26, '#a8553f');
      r(g, 234, 222, 32, 4, '#cf7258'); r(g, 238, 230, 24, 14, '#bd654d'); fr(g, 238, 230, 24, 14, '#7d3d2c', 1);
      r(g, 234, 247, 6, 5, '#3a2417'); r(g, 260, 247, 6, 5, '#3a2417');

      shadow(g, 253, 222, 58, 7);
      // patas
      r(g, 202, 207, 7, 14, '#3a2417'); r(g, 291, 207, 7, 14, '#3a2417');
      r(g, 207, 206, 92, 12, '#6b4228');
      // tablero
      r(g, 192, 156, 116, 4, '#3a2417');
      r(g, 194, 158, 112, 48, '#b9784a');
      r(g, 194, 158, 112, 4, '#d99a63'); r(g, 194, 158, 4, 48, '#d99a63');
      r(g, 194, 202, 112, 4, '#8a5632');
      // camino de mesa
      r(g, 234, 158, 32, 48, '#f3ead6'); r(g, 236, 160, 28, 44, '#d9573f');
      for (let yy = 162; yy < 202; yy += 8) for (let xx = 240; xx < 262; xx += 8) r(g, xx + ((yy / 8) % 2) * 4, yy, 3, 3, '#f3ead6');
      // platos
      function plate(cx, cy) {
        ell(g, cx, cy, 13, 8, 'rgba(40,25,15,0.25)');
        ell(g, cx, cy - 1, 12, 7, '#3a2417'); ell(g, cx, cy - 2, 11, 6, '#f7f1e3'); ell(g, cx, cy - 2, 7, 3, '#e7dcc5');
        r(g, cx - 3, cy - 3, 5, 2, '#f29e4c'); r(g, cx + 1, cy - 4, 3, 2, '#72c05b');
      }
      plate(222, 178); plate(280, 178); plate(250, 196);
      // vasos
      r(g, 206, 166, 6, 9, '#a9e2f5'); r(g, 207, 168, 4, 5, '#e8f8ff'); r(g, 290, 166, 6, 9, '#a9e2f5'); r(g, 291, 168, 4, 5, '#e8f8ff');
      // taza
      r(g, 252, 170, 7, 6, '#fff6e2'); r(g, 259, 172, 3, 3, '#fff6e2'); r(g, 253, 170, 5, 2, '#6b3f26');
      // panera
      ell(g, 250, 170, 8, 4, '#a86b3f'); ell(g, 250, 168, 7, 3, '#d99a63'); r(g, 247, 166, 6, 3, '#f0c27a');
    })();

    // cubo de basura
    (function bin() {
      shadow(g, 433, 244, 19, 4);
      r(g, 414, 207, 38, 6, '#2c363a'); r(g, 416, 213, 34, 34, '#2c363a');
      r(g, 418, 214, 30, 31, '#7d8d95'); r(g, 418, 214, 7, 31, '#a5b4bb'); r(g, 442, 214, 6, 31, '#5f6f77');
      r(g, 419, 222, 28, 2, '#5f6f77'); r(g, 422, 232, 6, 6, '#e2543d'); r(g, 423, 233, 4, 2, '#ff9a8a');
      r(g, 416, 204, 34, 4, '#9eafb5'); r(g, 416, 204, 34, 1, '#cfdde1'); r(g, 421, 201, 8, 3, '#2c363a');
      r(g, 430, 245, 8, 3, '#454f54');
    })();

    // (las plantas de la cocina ya lucen en el estante y sobre la nevera)
  }

  /* ============================================================
     NIVEL 3 — EL BAÑO
     ============================================================ */
  function banoArt(g) {
    // pared de azulejos aqua
    r(g, 0, 0, W, 64, '#7fc5bd');
    for (let y = 0; y < 44; y += 11) {
      for (let x = 0; x < W; x += 16) {
        const alt = ((x / 16 + y / 11) % 2 === 0);
        r(g, x + 1, y + 1, 15, 10, alt ? '#93d5cd' : '#88cbc4');
        r(g, x + 2, y + 2, 13, 1, 'rgba(255,255,255,0.32)');
      }
    }
    // franja decorativa
    r(g, 0, 42, W, 8, '#3b8a88');
    for (let x = 2; x < W; x += 12) {
      r(g, x, 44, 5, 4, '#8fe0d6'); r(g, x + 1, 45, 3, 2, '#2f7775');
    }
    r(g, 0, 50, W, 1, '#2a6c6c');
    r(g, 0, 51, W, 9, '#5fa8a4');
    for (let x = 0; x < W; x += 20) r(g, x, 52, 1, 8, '#4a8f8c');
    r(g, 0, 0, W, 4, 'rgba(0,0,0,0.12)');
    r(g, 0, 60, W, 4, '#285859'); r(g, 0, 60, W, 1, '#43807f');

    // ventanuco esmerilado
    windowBox(g, 52, 10, 48, 28, {
      frame: '#eef7f4', frameDark: '#7ba3a0', frost: true,
      clouds: [[6, 6, 22, 'rgba(255,255,255,0.5)']]
    }, ['#c9eef2', '#b1e2ec', '#9bd6e6', '#8ac8de']);
    r(g, 22, 6, 108, 3, '#3a5658');

    // espejo
    r(g, 346, 6, 76, 46, '#254846');
    r(g, 349, 9, 70, 40, '#e0b45c'); r(g, 352, 12, 64, 34, '#bfeee9');
    for (let i = 0; i < 6; i++) {
      const yy = 12 + i * 6;
      r(g, 352, yy, 64, 6, i % 2 ? '#c9f3ee' : '#b1e6e1');
    }
    line(g, 360, 44, 384, 14, 'rgba(255,255,255,0.55)'); line(g, 366, 44, 390, 14, 'rgba(255,255,255,0.4)');
    line(g, 396, 44, 410, 26, 'rgba(255,255,255,0.45)');
    r(g, 350, 11, 68, 2, 'rgba(255,255,255,0.35)');
    // toallero y toallas
    r(g, 436, 12, 26, 4, '#3a5658'); r(g, 438, 16, 2, 26, '#cdd8d6'); r(g, 458, 16, 2, 26, '#cdd8d6');
    r(g, 438, 18, 22, 30, '#e2543d'); r(g, 438, 18, 22, 3, '#ff8a70'); r(g, 438, 40, 22, 3, '#f3ead6'); r(g, 448, 26, 2, 18, '#b83d2d');

    // estante con toallas y velas
    r(g, 166, 10, 74, 5, '#2a5555'); r(g, 168, 11, 70, 2, '#8a6a4a');
    r(g, 170, 15, 3, 4, '#2a5555'); r(g, 233, 15, 3, 4, '#2a5555');
    ell(g, 184, 6, 6, 5, '#f7f1e3'); ell(g, 194, 6, 6, 5, '#a9e2f5'); ell(g, 204, 6, 6, 5, '#f7f1e3');
    r(g, 218, 2, 8, 8, '#c66b45'); r(g, 220, 0, 4, 2, '#3f8f55');
    r(g, 228, 2, 5, 8, '#fff6e2'); r(g, 229, 0, 3, 2, '#ffd166');

    // suelo
    tileFloor(g, {
      size: 20, a: '#a8dcd6', b: '#e8f3e7', grout: '#6aa5a1',
      hi: 'rgba(255,255,255,0.3)', scuff: 'rgba(40,90,90,0.12)', glint: 'rgba(255,255,255,0.22)'
    });

    // alfombrilla
    rug(g, 62, 196, 94, 36, {
      base: '#3f8f8c', border: '#f3ead6', borderDark: '#1f4f50', borderHi: '#9fe3da', accent: '#f3ead6', accent2: '#7ed0c8', fringe: '#f3ead6'
    }, 'stripes');

    // bañera
    (function bath() {
      shadow(g, 100, 127, 80, 7);
      // borde exterior redondeado
      r(g, 28, 66, 142, 58, '#224a4c');
      r(g, 24, 72, 150, 46, '#224a4c');
      r(g, 30, 68, 138, 54, '#f1f5ee');
      r(g, 26, 74, 146, 42, '#f1f5ee');
      r(g, 30, 68, 138, 5, '#ffffff');
      r(g, 26, 74, 5, 42, '#ffffff');
      r(g, 26, 111, 146, 5, '#c3d3cd');
      r(g, 30, 116, 138, 6, '#a9bcb7');
      // agua
      r(g, 38, 76, 122, 8, '#24595c');
      r(g, 42, 80, 114, 28, '#24595c');
      r(g, 40, 78, 118, 7, '#69c6cf');
      r(g, 44, 82, 110, 25, '#55b4c3');
      r(g, 48, 86, 102, 18, '#4aa7ba');
      for (let i = 0; i < 6; i++) {
        r(g, 52 + i * 16, 84 + (i % 2) * 6, 12, 2, 'rgba(180,240,245,0.55)');
        r(g, 58 + i * 15, 94 + ((i + 1) % 2) * 4, 9, 1, 'rgba(190,245,250,0.35)');
      }
      // pompas de jabón
      [[64, 92, 4], [84, 86, 3], [104, 96, 4], [120, 88, 3], [136, 94, 5], [146, 85, 2]].forEach((b, i) => {
        ring(g, b[0], b[1], b[2], b[2], 'rgba(235,252,255,0.9)', 1);
        r(g, b[0] - 1, b[1] - b[2] + 1, 1, 1, '#ffffff');
        if (i % 2 === 0) r(g, b[0] - b[2] + 1, b[1] + 1, 1, 1, 'rgba(255,255,255,0.7)');
      });
      // patito
      ell(g, 142, 86, 6, 5, '#3a2c1a'); ell(g, 141, 85, 5, 4, '#ffd166');
      ell(g, 146, 81, 4, 4, '#3a2c1a'); ell(g, 145, 80, 3, 3, '#ffe08a');
      r(g, 148, 81, 3, 2, '#f28c3a'); r(g, 146, 79, 1, 1, '#2a1f14'); r(g, 148, 83, 2, 1, '#f28c3a');
      r(g, 138, 85, 2, 2, '#f0b84a');
      // grifo dorado
      r(g, 154, 58, 5, 18, '#b9862e'); r(g, 154, 58, 2, 18, '#ffe08a');
      r(g, 146, 56, 14, 5, '#b9862e'); r(g, 146, 56, 14, 2, '#ffe08a'); r(g, 144, 61, 5, 4, '#b9862e'); r(g, 144, 61, 3, 2, '#ffe08a');
      r(g, 160, 66, 5, 6, '#ffe08a'); r(g, 160, 66, 2, 6, '#fff3c4');
      // patas
      r(g, 32, 122, 8, 5, '#1b3a3c'); r(g, 158, 122, 8, 5, '#1b3a3c');
    })();

    // lavabo
    (function sink() {
      shadow(g, 386, 122, 58, 5);
      r(g, 330, 66, 112, 50, '#254846');
      r(g, 334, 70, 104, 42, '#3b8480');
      r(g, 334, 70, 104, 3, '#63aca7');
      r(g, 342, 78, 36, 28, '#327570'); fr(g, 342, 78, 36, 28, '#234f4d', 1);
      r(g, 390, 78, 40, 28, '#327570'); fr(g, 390, 78, 40, 28, '#234f4d', 1);
      r(g, 358, 90, 4, 3, '#ffd166'); r(g, 408, 90, 4, 3, '#ffd166');
      // encimera
      r(g, 326, 62, 116, 7, '#224a4c'); r(g, 328, 63, 112, 5, '#f1f5ee'); r(g, 328, 63, 112, 1, '#ffffff');
      // lavabo
      ell(g, 386, 72, 28, 13, '#1e4446'); ell(g, 386, 70, 26, 11, '#f7faf5'); ell(g, 386, 71, 21, 8, '#c3d5d1'); ell(g, 386, 73, 17, 6, '#9db6b2');
      r(g, 382, 74, 8, 3, '#7f9a97'); r(g, 385, 84, 2, 2, '#5f7b78');
      // grifo
      r(g, 414, 52, 5, 16, '#9fb0b4'); r(g, 414, 52, 2, 16, '#eef5f5');
      r(g, 404, 50, 15, 4, '#bccacc'); r(g, 404, 50, 15, 2, '#f2f7f7'); r(g, 402, 54, 5, 4, '#9fb0b4'); r(g, 416, 54, 5, 4, '#9fb0b4');
      // jabonera
      r(g, 340, 56, 18, 8, '#f29e4c'); r(g, 342, 52, 14, 6, '#ffd166'); r(g, 344, 53, 6, 2, '#fff0b8'); r(g, 338, 61, 22, 2, '#c97a2e');
      // vaso con cepillos
      r(g, 326, 52, 8, 11, '#a9e2f5'); r(g, 327, 53, 6, 9, '#d6f3fb'); r(g, 326, 48, 2, 5, '#72c05b'); r(g, 330, 46, 2, 7, '#e2543d'); r(g, 331, 46, 2, 2, '#f3ead6');
      r(g, 326, 120, 6, 4, '#1b3a3c'); r(g, 438, 120, 6, 4, '#1b3a3c');
    })();

    // inodoro
    (function toilet() {
      shadow(g, 424, 198, 25, 5);
      r(g, 404, 148, 40, 22, '#224a4c'); r(g, 406, 150, 36, 18, '#eef4ee'); r(g, 406, 150, 36, 3, '#ffffff'); r(g, 406, 165, 36, 3, '#c3d3cd');
      r(g, 420, 152, 8, 3, '#9fb4af'); r(g, 423, 152, 2, 3, '#e2543d');
      r(g, 400, 168, 48, 12, '#224a4c'); r(g, 398, 174, 52, 18, '#224a4c'); r(g, 402, 180, 44, 14, '#224a4c');
      // tapa y asiento
      ell(g, 424, 174, 24, 10, '#224a4c'); ell(g, 424, 172, 22, 8, '#f1f5ee'); ell(g, 424, 173, 16, 5, '#a9dcd8'); ell(g, 424, 175, 12, 4, '#7cc5c2');
      r(g, 402, 182, 44, 12, '#f1f5ee'); r(g, 402, 182, 44, 3, '#ffffff'); r(g, 402, 191, 44, 4, '#c3d3cd');
      r(g, 408, 195, 12, 5, '#dbe7e2'); r(g, 428, 195, 12, 5, '#dbe7e2');
      r(g, 420, 186, 8, 3, '#b3c6c1');
    })();

    // cesto de ropa
    (function basket() {
      shadow(g, 46, 206, 24, 5);
      // ropa asomando
      ell(g, 40, 162, 10, 6, '#f7f1e3'); ell(g, 52, 161, 9, 6, '#7ec8e8'); ell(g, 45, 158, 8, 6, '#ffd166');
      r(g, 30, 163, 34, 10, '#b98656');
      r(g, 26, 168, 40, 38, '#3a2417'); r(g, 28, 170, 36, 34, '#c9955f');
      for (let yy = 174; yy < 202; yy += 7) r(g, 28, yy, 36, 2, '#a37345');
      for (let xx = 32; xx < 64; xx += 8) r(g, xx, 170, 2, 34, '#a37345');
      r(g, 28, 170, 36, 3, '#e3b47c'); r(g, 26, 164, 40, 5, '#d9a86d'); r(g, 26, 164, 40, 2, '#f0c991');
      r(g, 28, 204, 6, 4, '#3a2417'); r(g, 58, 204, 6, 4, '#3a2417'); r(g, 38, 166, 14, 3, '#f3ead6');
    })();

    // planta
    plant(g, 440, 232, false, '#d7a94b', '#3f8f55', '#6cc06a');
  }

  /* ============================================================
     NIVEL 4 — EL DORMITORIO
     ============================================================ */
  function dormitorioArt(g) {
    wallBase(g, {
      base: '#6763a6', style: 'stripes', stripe: '#615d9e', stripe2: '#6f6bb0', dot: '#a7a2e0',
      wain: '#494681', wainHi: '#7773b8', wainDark: '#3c396f', baseboard: '#282650', baseboardHi: '#504c8c'
    });
    // ventana nocturna
    r(g, 18, 7, 124, 3, '#241f44');
    windowBox(g, 38, 12, 72, 38, {
      frame: '#f0e6d2', frameDark: '#6a5a8a',
      moon: [0.7, 0.32, 6],
      stars: [[0.12, 0.2, '#fff3c4'], [0.28, 0.5, '#fff3c4', 1], [0.46, 0.16, '#c9d8ff'], [0.85, 0.62, '#fff3c4', 1], [0.56, 0.7, '#ffe08a'], [0.92, 0.2, '#c9d8ff']]
    }, ['#131a3f', '#1b2552', '#28326a', '#3a3d7c']);
    curtain(g, 24, 10, 16, 46, '#c95a8a', '#9a3d68', '#e583ac');
    curtain(g, 108, 10, 16, 46, '#c95a8a', '#9a3d68', '#e583ac');
    // guirnalda de luces
    const lc = ['#ffd166', '#ff8fb8', '#7ee8ff', '#b78cff', '#a5e08a'];
    for (let i = 0; i <= 14; i++) {
      const lx = 146 + i * 16;
      const ly = 9 + Math.round(Math.sin((i / 14) * Math.PI) * 7);
      if (i < 14) {
        const nx = 146 + (i + 1) * 16, ny = 9 + Math.round(Math.sin(((i + 1) / 14) * Math.PI) * 7);
        line(g, lx, ly, nx, ny, '#2a2452');
      }
      r(g, lx - 2, ly + 1, 4, 4, lc[i % lc.length]);
      r(g, lx - 1, ly + 1, 2, 2, '#ffffff');
      r(g, lx - 1, ly, 2, 1, '#2a2452');
    }
    // póster
    r(g, 384, 12, 38, 44, '#241f44'); r(g, 387, 15, 32, 38, '#f3ead6');
    ell(g, 403, 30, 9, 9, '#3f3a78'); r(g, 407, 23, 8, 8, '#f3ead6');
    r(g, 394, 42, 18, 3, '#e2543d'); r(g, 397, 46, 12, 2, '#f29e4c');
    r(g, 394, 20, 3, 3, '#ffd166'); r(g, 412, 40, 2, 2, '#ffd166');

    // suelo
    woodFloor(g, {
      base: '#966552', hi: '#ac7a66', seam: '#71473c', dark: '#5a372f', grain: '#805545', nail: '#d9b089'
    });

    // alfombra ovalada
    (function ovalRug() {
      ell(g, 259, 206, 86, 46, 'rgba(0,0,0,0.22)');
      ell(g, 257, 203, 86, 46, '#3a2a5a');
      ell(g, 257, 203, 82, 42, '#e6c27a');
      ell(g, 257, 203, 77, 38, '#6f57a8');
      ell(g, 257, 203, 70, 33, '#7c64b6');
      [[-48, -6], [-24, -18], [0, -8], [24, -18], [48, -6], [-36, 14], [-12, 10], [12, 10], [36, 14], [0, 24]].forEach((p) => {
        r(g, 257 + p[0] - 2, 203 + p[1] - 2, 5, 5, '#ecd08c'); r(g, 257 + p[0], 203 + p[1], 2, 2, '#e58aa9');
      });
      ell(g, 257, 203, 30, 14, '#6b53a2');
      ell(g, 257, 203, 30, 14, 'rgba(0,0,0,0)');
    })();

    // cama
    (function bed() {
      shadow(g, 278, 158, 76, 7);
      // cabecero
      r(g, 204, 60, 148, 22, '#241f44');
      r(g, 208, 62, 140, 12, '#8f5f48'); r(g, 208, 64, 140, 2, '#b67f60'); r(g, 208, 70, 140, 1, '#6f4634');
      r(g, 202, 58, 12, 30, '#241f44'); r(g, 204, 60, 8, 26, '#7a4f3c'); r(g, 204, 60, 8, 2, '#aa775a');
      r(g, 342, 58, 12, 30, '#241f44'); r(g, 344, 60, 8, 26, '#7a4f3c'); r(g, 344, 60, 8, 2, '#aa775a');
      // somier y sábana
      r(g, 206, 80, 142, 74, '#241f44');
      r(g, 208, 82, 138, 70, '#f1eadb');
      r(g, 208, 82, 138, 12, '#faf5e9');
      r(g, 208, 140, 138, 8, '#d9cfba');
      r(g, 208, 148, 138, 4, '#8a5f47');
      r(g, 212, 152, 8, 5, '#241f44'); r(g, 334, 152, 8, 5, '#241f44');
      // almohadas
      r(g, 216, 84, 52, 20, '#241f44'); r(g, 218, 86, 48, 16, '#fbf7ec'); r(g, 218, 86, 48, 2, '#ffffff'); r(g, 218, 100, 48, 2, '#d9cfba');
      r(g, 286, 84, 52, 20, '#241f44'); r(g, 288, 86, 48, 16, '#fbf7ec'); r(g, 288, 86, 48, 2, '#ffffff'); r(g, 288, 100, 48, 2, '#d9cfba');
      r(g, 240, 94, 6, 2, '#d9cfba'); r(g, 312, 94, 6, 2, '#d9cfba');
      // manta patchwork
      r(g, 208, 104, 138, 42, '#241f44');
      r(g, 210, 106, 134, 40, '#6f57a8');
      r(g, 210, 106, 134, 4, '#8a72c4');
      for (let i = 0; i < 4; i++) {
        const px = 210 + i * 34;
        r(g, px, 112, 34, 15, i % 2 === 0 ? '#7b62b5' : '#e07fa3');
        r(g, px, 127, 34, 15, i % 2 === 0 ? '#e6c27a' : '#6b52a3');
        r(g, px + 4, 115, 7, 7, i % 2 === 0 ? '#9a84d0' : '#f3a0bd');
        r(g, px + 18, 130, 7, 7, i % 2 === 0 ? '#f3d899' : '#8871c0');
        r(g, px, 112, 1, 30, '#4a377a'); r(g, px, 126, 34, 1, '#4a377a');
      }
      r(g, 208, 142, 138, 5, '#4a377a'); r(g, 208, 146, 138, 2, '#3a2a62');
      r(g, 250, 108, 8, 2, '#b7a4e0'); r(g, 304, 108, 8, 2, '#b7a4e0');
    })();

    // mesilla + lámpara
    (function nightstand() {
      shadow(g, 374, 112, 26, 5);
      r(g, 350, 70, 48, 42, '#241f44'); r(g, 352, 72, 44, 38, '#8f5f48');
      r(g, 352, 72, 44, 4, '#b67f60'); r(g, 355, 80, 38, 10, '#7a4f3c'); r(g, 355, 93, 38, 13, '#7a4f3c');
      r(g, 371, 84, 6, 2, '#ffd166'); r(g, 371, 98, 6, 2, '#ffd166');
      r(g, 355, 110, 6, 4, '#1d1938'); r(g, 387, 110, 6, 4, '#1d1938');
      // lámpara
      r(g, 368, 66, 12, 4, '#3f3167'); r(g, 372, 56, 4, 12, '#e6c27a');
      r(g, 364, 48, 20, 10, '#241f44'); r(g, 366, 50, 16, 6, '#ffd166'); r(g, 368, 50, 5, 2, '#fff3c4');
      r(g, 372, 56, 4, 2, '#fff3c4');
    })();

    // armario
    (function wardrobe() {
      shadow(g, 61, 154, 40, 6);
      r(g, 22, 64, 82, 92, '#241c3c');
      r(g, 24, 66, 78, 86, '#4f3a60');
      r(g, 24, 66, 78, 5, '#7d5c92'); r(g, 24, 71, 78, 2, '#3b2a4a');
      r(g, 27, 78, 34, 66, '#5d4670'); fr(g, 27, 78, 34, 66, '#3b2a4a', 2); fr(g, 30, 82, 28, 58, '#735886', 1);
      r(g, 65, 78, 34, 66, '#5d4670'); fr(g, 65, 78, 34, 66, '#3b2a4a', 2); fr(g, 68, 82, 28, 58, '#735886', 1);
      r(g, 58, 106, 4, 8, '#ffd166'); r(g, 64, 106, 4, 8, '#ffd166'); r(g, 59, 107, 1, 4, '#fff3c4'); r(g, 65, 107, 1, 4, '#fff3c4');
      r(g, 26, 148, 74, 4, '#3b2a4a');
      r(g, 26, 152, 8, 5, '#1d1938'); r(g, 92, 152, 8, 5, '#1d1938');
      // sombrero sobre el armario
      ell(g, 62, 61, 20, 4, '#241c3c'); ell(g, 62, 59, 18, 3, '#e6c27a'); r(g, 51, 50, 22, 10, '#e6c27a'); r(g, 51, 56, 22, 4, '#c95a8a'); r(g, 54, 48, 16, 3, '#f3d899');
    })();

    // cómoda
    (function dresser() {
      shadow(g, 76, 252, 47, 5);
      r(g, 24, 204, 100, 46, '#241c3c'); r(g, 26, 206, 96, 42, '#7a5360');
      r(g, 26, 206, 96, 5, '#a2717e'); r(g, 30, 215, 88, 13, '#684652'); fr(g, 30, 215, 88, 13, '#4a303b', 1);
      r(g, 30, 231, 88, 13, '#684652'); fr(g, 30, 231, 88, 13, '#4a303b', 1);
      r(g, 70, 220, 8, 3, '#ffd166'); r(g, 70, 236, 8, 3, '#ffd166');
      r(g, 28, 248, 7, 5, '#1d1938'); r(g, 113, 248, 7, 5, '#1d1938');
      // detalle floral
      r(g, 44, 196, 10, 8, '#c95a8a'); r(g, 46, 194, 6, 10, '#e583ac'); r(g, 47, 197, 4, 4, '#ffd166');
      r(g, 96, 196, 8, 8, '#e6c27a'); r(g, 98, 194, 4, 10, '#fff3c4');
    })();

    // butaca
    (function armchair() {
      const x = 398, y = 208, w = 54, h = 42;
      shadow(g, x + w / 2, y + h + 1, w / 2 + 3, 5);
      r(g, x - 2, y - 2, w + 4, h + 4, '#3a1f3d');
      r(g, x, y, w, h, '#9a4373');
      r(g, x, y, w, 15, '#d16a9c'); r(g, x + 2, y + 2, w - 4, 2, '#f094bd');
      r(g, x + 9, y + 17, 36, 17, '#dc7dac'); r(g, x + 9, y + 17, 36, 2, '#f3a5c8'); r(g, x + 9, y + 31, 36, 3, '#ad4f80');
      r(g, x, y + 12, 9, 27, '#b3568a'); r(g, x, y + 12, 9, 3, '#e58fb8');
      r(g, x + w - 9, y + 12, 9, 27, '#b3568a'); r(g, x + w - 9, y + 12, 9, 3, '#e58fb8');
      r(g, x + 24, y + 24, 3, 3, '#8f3e6b');
      r(g, x + 2, y + 37, w - 4, 3, '#7c3059');
      r(g, x + 4, y + h, 5, 4, '#31182f'); r(g, x + w - 9, y + h, 5, 4, '#31182f');
    })();

    // zapatillas decorativas junto a la cama
    r(g, 360, 148, 12, 6, '#e8d8b5'); r(g, 362, 146, 8, 4, '#f7f1e3'); r(g, 374, 150, 12, 6, '#e8d8b5'); r(g, 376, 148, 8, 4, '#f7f1e3');
  }

  /* ============================================================
     NIVEL 5 — EL ESTUDIO
     ============================================================ */
  function estudioArt(g) {
    wallBase(g, {
      base: '#4c3c5e', style: 'panels', stripe: '#3d304e', stripe2: '#57466c',
      wain: '#3a2d4a', wainHi: '#6a5685', wainDark: '#2e233c', baseboard: '#211930', baseboardHi: '#463658'
    });
    // ventana lluviosa
    r(g, 366, 7, 110, 3, '#1a1428');
    windowBox(g, 390, 12, 68, 36, {
      frame: '#d9d2c4', frameDark: '#5a5068', rain: true,
      stars: [[0.15, 0.2, '#9fb6ff'], [0.35, 0.35, '#c9d8ff'], [0.8, 0.15, '#9fb6ff'], [0.6, 0.25, '#fff3c4', 1]]
    }, ['#101b38', '#17294f', '#223a66', '#2f4b7c']);
    curtain(g, 372, 10, 14, 46, '#2f6f66', '#1d4b45', '#4a948a');
    curtain(g, 464, 10, 12, 46, '#2f6f66', '#1d4b45', '#4a948a');
    // corcho
    r(g, 46, 10, 86, 42, '#241a14'); r(g, 49, 13, 80, 36, '#c0915c'); fr(g, 49, 13, 80, 36, '#a37445', 1);
    r(g, 58, 18, 18, 14, '#fff6d8'); r(g, 60, 21, 12, 1, '#8f7f66'); r(g, 60, 24, 9, 1, '#8f7f66');
    r(g, 82, 22, 16, 16, '#ffe08a'); r(g, 84, 25, 10, 1, '#8f7f66'); r(g, 84, 28, 7, 1, '#8f7f66');
    r(g, 104, 17, 16, 20, '#bfe8e2'); r(g, 106, 20, 10, 1, '#4a7b78'); r(g, 106, 23, 8, 1, '#4a7b78'); r(g, 106, 26, 10, 1, '#4a7b78');
    r(g, 100, 38, 18, 8, '#f3ead6'); r(g, 62, 36, 14, 10, '#ffc2d4');
    r(g, 67, 17, 3, 3, '#e2543d'); r(g, 90, 21, 3, 3, '#4cc9f0'); r(g, 112, 16, 3, 3, '#ffd166');
    line(g, 68, 19, 90, 22, '#e2543d'); line(g, 90, 22, 112, 18, '#e2543d');
    // reloj y diploma
    ell(g, 168, 28, 12, 12, '#241a14'); ell(g, 168, 28, 10, 10, '#e0b45c'); ell(g, 168, 28, 8, 8, '#fff6e2');
    r(g, 168, 22, 2, 7, '#3a2a20'); r(g, 170, 28, 5, 2, '#3a2a20'); r(g, 167, 27, 3, 3, '#e2543d');
    r(g, 190, 16, 34, 28, '#241a14'); r(g, 192, 18, 30, 24, '#e9dcc0'); r(g, 196, 22, 22, 10, '#b8a988');
    r(g, 196, 35, 16, 2, '#8f7f66'); r(g, 215, 35, 5, 5, '#e2543d');

    // suelo
    woodFloor(g, {
      base: '#6b493b', hi: '#85614f', seam: '#4b3127', dark: '#3b251e', grain: '#593c30', nail: '#b58c6a'
    });

    // alfombra verde
    rug(g, 152, 150, 172, 84, {
      base: '#2e6c63', border: '#1d4641', borderDark: '#122e2b', borderHi: '#e0b45c', accent: '#3f8d7f', accent2: '#e0b45c', fringe: '#d9c48f'
    }, 'diamond');

    // estantería
    (function shelf() {
      shadow(g, 79, 114, 63, 4);
      r(g, 16, 64, 126, 48, '#2a1b15');
      r(g, 18, 66, 122, 44, '#5a3b2c');
      r(g, 18, 66, 122, 3, '#7d543c');
      r(g, 20, 86, 118, 3, '#2a1b15'); r(g, 20, 87, 118, 1, '#8d6044');
      r(g, 20, 105, 118, 3, '#2a1b15');
      bookRow(g, 22, 70, 114, 15, ['#e2543d', '#4cc9f0', '#ffd166', '#72c05b', '#b78cff', '#f29e4c'], 1);
      bookRow(g, 22, 91, 72, 13, ['#3f8f8f', '#e58aa9', '#f3ead6', '#d7a94b', '#7b62b5', '#e2543d'], 4);
      // hueco con cajas y planta
      r(g, 100, 96, 14, 8, '#c66b45'); r(g, 102, 94, 10, 2, '#3f8f55'); r(g, 103, 92, 8, 2, '#6cc06a');
      r(g, 118, 94, 16, 10, '#e8d8b5'); r(g, 120, 96, 12, 2, '#d9573f'); r(g, 120, 100, 8, 1, '#8f7f66');
      r(g, 18, 108, 122, 3, '#3b281d');
      r(g, 20, 112, 6, 4, '#1c120d'); r(g, 132, 112, 6, 4, '#1c120d');
      // libro apoyado
      r(g, 86, 74, 4, 11, '#f3ead6'); r(g, 87, 76, 2, 1, '#8f7f66'); r(g, 87, 79, 2, 1, '#8f7f66'); r(g, 87, 82, 2, 1, '#8f7f66');
    })();

    // escritorio
    (function desk() {
      shadow(g, 284, 118, 84, 6);
      // patas y cajonera
      r(g, 210, 100, 8, 50, '#2a1b15'); r(g, 212, 100, 4, 50, '#5e4030');
      r(g, 336, 88, 16, 34, '#5a3b2c'); r(g, 336, 88, 16, 3, '#7d543c');
      r(g, 338, 96, 12, 9, '#4a3024'); fr(g, 338, 96, 12, 9, '#2a1b15', 1); r(g, 342, 100, 4, 2, '#ffd166');
      r(g, 338, 108, 12, 9, '#4a3024'); fr(g, 338, 108, 12, 9, '#2a1b15', 1); r(g, 342, 112, 4, 2, '#ffd166');
      r(g, 208, 104, 144, 6, '#3b261c');
      // tablero
      r(g, 204, 68, 164, 4, '#24170f');
      r(g, 208, 70, 156, 34, '#7d5844');
      r(g, 208, 70, 156, 4, '#a37a5e'); r(g, 208, 70, 4, 34, '#96705a');
      r(g, 208, 100, 156, 4, '#5a3c2d');
      r(g, 222, 92, 56, 1, '#6b4a3a'); r(g, 306, 84, 34, 1, '#6b4a3a');
      // monitor
      r(g, 258, 42, 62, 38, '#1b1522'); r(g, 260, 44, 58, 32, '#2b3550');
      r(g, 262, 46, 54, 28, '#1d2f55');
      // código en pantalla
      const codeCols = ['#7ee8ff', '#ffd166', '#ff8fb8', '#a5e08a', '#b78cff'];
      for (let i = 0; i < 7; i++) {
        const lx = 266 + (i % 3) * 4 + (i === 2 || i === 5 ? 6 : 0);
        r(g, lx, 49 + i * 3, 12 + ((i * 7) % 16), 2, codeCols[i % codeCols.length]);
      }
      r(g, 262, 46, 54, 2, 'rgba(255,255,255,0.15)');
      r(g, 284, 80, 10, 7, '#1b1522'); r(g, 274, 87, 30, 4, '#1b1522'); r(g, 276, 87, 26, 2, '#3a3348');
      // teclado y ratón
      r(g, 248, 94, 56, 9, '#1b1522'); r(g, 250, 95, 52, 6, '#d9d2c4'); r(g, 252, 97, 48, 1, '#9f978a'); r(g, 252, 99, 36, 1, '#b9b1a2');
      r(g, 312, 94, 9, 8, '#1b1522'); r(g, 313, 95, 7, 5, '#d9d2c4'); r(g, 316, 95, 1, 2, '#9f978a');
      // taza
      r(g, 224, 90, 8, 8, '#e2543d'); r(g, 226, 90, 4, 2, '#5a3524'); r(g, 232, 92, 3, 4, '#e2543d'); r(g, 225, 92, 2, 4, '#ff8a70');
      r(g, 227, 86, 1, 2, 'rgba(255,255,255,0.45)'); r(g, 229, 85, 1, 2, 'rgba(255,255,255,0.35)');
      // pila de libros
      r(g, 214, 100, 22, 4, '#3f8f8f'); r(g, 216, 96, 20, 4, '#e0b45c'); r(g, 214, 92, 24, 4, '#b78cff'); r(g, 214, 100, 22, 1, '#2b6a66'); r(g, 216, 96, 20, 1, '#b88a3a'); r(g, 214, 92, 24, 1, '#8f6cc4');
      // flexo
      r(g, 326, 86, 18, 5, '#1b1522'); r(g, 328, 87, 14, 3, '#e0b45c');
      r(g, 334, 60, 4, 27, '#b9862e'); r(g, 334, 60, 2, 27, '#ffe08a');
      r(g, 320, 52, 24, 11, '#1b1522'); r(g, 322, 54, 20, 7, '#f29e4c'); r(g, 326, 54, 6, 2, '#ffd08a'); r(g, 326, 63, 12, 2, '#ffe08a');
      // papelera
      r(g, 234, 112, 16, 14, '#241a14'); r(g, 236, 110, 12, 16, '#4f5d73'); r(g, 236, 112, 12, 2, '#71829c'); r(g, 238, 107, 4, 4, '#f3ead6'); r(g, 243, 108, 4, 3, '#f3ead6');
      for (let i = 0; i < 3; i++) r(g, 238 + i * 4, 117, 1, 7, '#3c4859');
    })();

    // silla giratoria
    (function chair() {
      shadow(g, 283, 158, 22, 5);
      r(g, 280, 154, 6, 8, '#1b1522'); r(g, 270, 158, 26, 3, '#1b1522'); r(g, 266, 160, 5, 3, '#3a3348'); r(g, 295, 160, 5, 3, '#3a3348'); r(g, 280, 160, 5, 3, '#3a3348');
      r(g, 262, 118, 44, 30, '#1b1522');
      r(g, 265, 121, 38, 18, '#2f6f66'); r(g, 267, 123, 34, 3, '#4c9a90'); r(g, 267, 129, 34, 1, '#255850'); r(g, 267, 133, 34, 1, '#255850');
      r(g, 268, 139, 32, 10, '#3a8a80'); r(g, 268, 139, 32, 2, '#5fb0a4'); r(g, 268, 147, 32, 2, '#255850');
      r(g, 258, 134, 8, 12, '#255850'); r(g, 302, 134, 8, 12, '#255850'); r(g, 258, 134, 8, 2, '#4c9a90'); r(g, 302, 134, 8, 2, '#4c9a90');
    })();

    // archivador
    (function file() {
      shadow(g, 49, 253, 28, 5);
      r(g, 22, 200, 54, 52, '#161a26'); r(g, 24, 202, 50, 48, '#4f5d73');
      r(g, 24, 202, 50, 4, '#7d8fa8'); r(g, 24, 206, 50, 1, '#334052');
      for (let i = 0; i < 3; i++) {
        const yy = 210 + i * 13;
        r(g, 28, yy, 42, 10, '#44526a'); fr(g, 28, yy, 42, 10, '#2c3749', 1);
        r(g, 44, yy + 4, 10, 2, '#cfd8e4'); r(g, 45, yy + 4, 8, 1, '#f3f6fa');
      }
      r(g, 56, 198, 16, 5, '#f3ead6'); r(g, 58, 196, 12, 3, '#ffe08a');
      r(g, 25, 250, 6, 4, '#0e1119'); r(g, 67, 250, 6, 4, '#0e1119');
    })();

    // planta grande
    plant(g, 424, 222, true, '#e0b45c', '#2f7d5a', '#5cb36b');
  }

  /* ============================================================
     NIVEL 6 — EL DESVÁN
     ============================================================ */
  function desvanArt(g) {
    // pared de madera
    r(g, 0, 0, W, 64, '#5b4335');
    for (let x = 0; x < W; x += 16) {
      r(g, x, 0, 1, 60, '#3d2b22'); r(g, x + 2, 0, 1, 60, '#6a5040');
      r(g, x + 8, 8 + (x % 5) * 4, 1, 5, '#4a3429');
    }
    // sombra del tejado inclinado
    for (let y = 0; y < 46; y++) {
      const w = Math.max(0, 150 - y * 3);
      r(g, 0, y, w, 1, '#2b1f1a');
      r(g, W - w, y, w, 1, '#2b1f1a');
      if (w > 4) { r(g, w - 2, y, 2, 1, '#4a3529'); r(g, W - w, y, 2, 1, '#4a3529'); }
    }
    // ventana redonda
    r(g, 0, 0, 0, 0, '#000');
    ring(g, 240, 30, 23, 21, '#241813', 5);
    ring(g, 240, 30, 20, 18, '#8a6a4a', 2);
    ell(g, 240, 30, 17, 15, '#131a3f');
    r(g, 225, 26, 30, 8, '#1b2552'); r(g, 226, 34, 28, 6, '#28326a'); r(g, 228, 40, 24, 3, '#3a3d7c');
    ell(g, 248, 25, 5, 5, '#fff0b8'); ell(g, 246, 24, 4, 4, '#131a3f');
    [[231, 21], [237, 35], [253, 35], [229, 31]].forEach((p) => { r(g, p[0], p[1], 1, 1, '#fff3c4'); r(g, p[0] - 1, p[1], 3, 1, 'rgba(255,243,196,0.7)'); r(g, p[0], p[1] - 1, 1, 3, 'rgba(255,243,196,0.7)'); });
    r(g, 239, 14, 2, 32, '#8a6a4a'); r(g, 222, 29, 36, 2, '#8a6a4a');
    r(g, 239, 14, 1, 32, '#b08a62'); r(g, 222, 29, 36, 1, '#b08a62');
    // telarañas decorativas en las esquinas
    webCorner(g, 0, 0, 38, 1, 'rgba(230,230,220,0.45)');
    webCorner(g, W - 1, 0, 38, -1, 'rgba(230,230,220,0.45)');
    webCorner(g, 0, 60, 28, 1, 'rgba(230,230,220,0.3)');
    webCorner(g, W - 1, 60, 28, -1, 'rgba(230,230,220,0.3)');
    // bombillas colgantes
    [[132, 14, 92], [350, 12, 90]].forEach((p) => {
      r(g, p[0], 0, 2, 14, '#1e1512'); r(g, p[0] - 2, 14, 6, 4, '#3a2a20'); ell(g, p[0] + 1, 22, 4, 5, '#ffe08a'); ell(g, p[0] + 1, 21, 2, 3, '#fff6d8');
      r(g, p[0] - 6, 24, 14, 2, 'rgba(255,224,138,0.25)');
    });
    r(g, 0, 60, W, 4, '#2a1d17'); r(g, 0, 60, W, 1, '#5c4433');
    r(g, 0, 0, W, 4, 'rgba(0,0,0,0.2)');

    // suelo viejo
    woodFloor(g, {
      base: '#876047', hi: '#9f765a', seam: '#5c3e2f', dark: '#4a3024', grain: '#6e4c38', nail: '#c9a37b'
    });
    // algunas grietas y tablas oscuras
    r(g, 60, 120, 20, 2, 'rgba(50,30,20,0.25)'); r(g, 390, 172, 26, 2, 'rgba(50,30,20,0.25)'); r(g, 300, 100, 16, 2, 'rgba(50,30,20,0.22)');
    line(g, 336, 190, 348, 196, 'rgba(40,25,18,0.35)'); line(g, 140, 160, 150, 168, 'rgba(40,25,18,0.3)');

    // alfombra desgastada
    rug(g, 178, 146, 128, 78, {
      base: '#3c6272', border: '#2a3a52', borderDark: '#182236', borderHi: '#c9a36a', accent: '#5a8b98', accent2: '#c9a36a', fringe: '#b99f72'
    }, 'diamond');

    // cajas apiladas
    (function boxes() {
      shadow(g, 62, 121, 50, 6);
      // caja grande
      r(g, 22, 76, 74, 46, '#35241a'); r(g, 24, 78, 70, 42, '#b58a5a');
      r(g, 24, 78, 70, 5, '#d4ab79'); r(g, 24, 114, 70, 6, '#946c43'); r(g, 52, 78, 12, 42, '#e2c58f'); r(g, 52, 78, 12, 1, '#f6e3b8');
      r(g, 24, 96, 70, 1, '#8f6841'); r(g, 34, 90, 18, 12, '#f3ead6'); r(g, 36, 93, 12, 1, '#9f8e74'); r(g, 36, 96, 8, 1, '#9f8e74');
      r(g, 78, 104, 8, 8, '#c9573f'); r(g, 80, 106, 4, 4, '#f3ead6');
      // caja pequeña encima
      r(g, 38, 58, 46, 26, '#35241a'); r(g, 40, 60, 42, 22, '#c79b66');
      r(g, 40, 60, 42, 4, '#e3bd8a'); r(g, 58, 60, 8, 22, '#eed3a2');
      r(g, 36, 54, 20, 4, '#35241a'); r(g, 38, 55, 16, 2, '#e3bd8a'); r(g, 66, 54, 20, 4, '#35241a'); r(g, 68, 55, 16, 2, '#e3bd8a');
      // símbolo frágil
      r(g, 46, 70, 2, 2, '#e2543d'); r(g, 50, 68, 2, 2, '#e2543d'); r(g, 54, 70, 2, 2, '#e2543d'); r(g, 46, 73, 10, 2, '#e2543d');
    })();

    // baúl
    (function trunk() {
      shadow(g, 72, 252, 45, 5);
      r(g, 28, 204, 92, 46, '#2a1a12'); r(g, 30, 208, 88, 40, '#7a4a2f');
      r(g, 30, 208, 88, 5, '#9c6542'); r(g, 30, 226, 88, 2, '#3d2418');
      r(g, 30, 230, 88, 18, '#6b4029');
      // correas metálicas
      [42, 100].forEach((bx) => { r(g, bx, 204, 8, 46, '#3d2a1c'); r(g, bx + 1, 208, 6, 40, '#c9a24a'); r(g, bx + 2, 208, 2, 40, '#f0d488'); r(g, bx + 2, 213, 2, 2, '#8a6a24'); r(g, bx + 2, 240, 2, 2, '#8a6a24'); });
      // esquinas y cierre
      r(g, 30, 204, 10, 5, '#c9a24a'); r(g, 110, 204, 8, 5, '#c9a24a'); r(g, 30, 244, 10, 4, '#8a6a24'); r(g, 110, 244, 8, 4, '#8a6a24');
      r(g, 68, 224, 14, 16, '#3d2a1c'); r(g, 70, 226, 10, 12, '#e0b45c'); r(g, 74, 231, 2, 4, '#3d2a1c'); r(g, 72, 230, 6, 2, '#3d2a1c');
      r(g, 58, 202, 34, 5, '#2a1a12'); r(g, 60, 203, 30, 2, '#9c6542');
    })();

    // armario tapado con una sábana
    (function covered() {
      shadow(g, 400, 153, 54, 6);
      r(g, 346, 62, 106, 92, '#2a1c15');
      r(g, 350, 66, 98, 84, '#d6cfbd');
      // pliegues
      r(g, 350, 66, 98, 5, '#efeadb');
      r(g, 362, 72, 5, 74, '#b3aa97'); r(g, 384, 72, 4, 70, '#bfb6a2'); r(g, 406, 72, 5, 76, '#a89f8c'); r(g, 426, 70, 4, 78, '#b3aa97');
      r(g, 354, 74, 3, 68, '#efeadb'); r(g, 392, 74, 2, 66, '#e6e0d0'); r(g, 416, 72, 2, 74, '#e6e0d0'); r(g, 438, 72, 3, 72, '#efeadb');
      // dobladillo ondulado
      for (let x = 350; x < 448; x += 8) {
        const hh = 4 + (((x / 8) | 0) % 3) * 3;
        r(g, x, 148, 8, hh, '#c4bca9'); r(g, x, 148, 8, 1, '#e6e0d0');
      }
      // manchas de polvo y telaraña
      r(g, 366, 100, 12, 8, 'rgba(120,110,95,0.35)'); r(g, 412, 118, 16, 10, 'rgba(120,110,95,0.3)');
      webCorner(g, 448, 62, 26, -1, 'rgba(250,250,240,0.6)'); webCorner(g, 346, 62, 22, 1, 'rgba(250,250,240,0.5)');
      // cuerda
      r(g, 350, 106, 98, 4, '#a3743f'); r(g, 350, 106, 98, 1, '#d4a86a'); r(g, 350, 109, 98, 1, '#6e4a26');
      ell(g, 404, 108, 6, 5, '#8f642f'); ell(g, 404, 107, 4, 3, '#d4a86a');
    })();

    // mecedora
    (function rocker() {
      shadow(g, 424, 250, 27, 5);
      // balancines
      r(g, 398, 246, 48, 3, '#2a1a12'); r(g, 396, 248, 10, 3, '#2a1a12'); r(g, 438, 248, 10, 3, '#2a1a12');
      // respaldo
      r(g, 424, 202, 8, 46, '#2a1a12'); r(g, 426, 204, 4, 42, '#7a4a2f'); r(g, 426, 204, 1, 42, '#a36a48');
      r(g, 434, 208, 4, 32, '#2a1a12'); r(g, 435, 210, 2, 28, '#5c3826');
      // asiento y brazos
      r(g, 400, 222, 36, 8, '#2a1a12'); r(g, 402, 223, 32, 5, '#8f5a3b'); r(g, 402, 223, 32, 2, '#b57a52');
      r(g, 398, 216, 6, 14, '#2a1a12'); r(g, 400, 218, 2, 10, '#7a4a2f');
      r(g, 404, 234, 5, 14, '#2a1a12'); r(g, 406, 234, 2, 12, '#6b4029'); r(g, 426, 234, 5, 14, '#2a1a12'); r(g, 428, 234, 2, 12, '#6b4029');
      r(g, 402, 242, 34, 3, '#5c3826');
    })();

    // pequeño reloj de pie junto a la caja
    r(g, 124, 142, 14, 36, '#2a1a12'); r(g, 126, 144, 10, 32, '#6b4029'); r(g, 126, 144, 3, 32, '#8f5a3b');
    ell(g, 131, 150, 5, 5, '#f3ead6'); r(g, 131, 147, 1, 4, '#3a2a20'); r(g, 132, 150, 3, 1, '#3a2a20'); r(g, 125, 158, 12, 2, '#c9a24a');
  }

  /* ============================================================
     Selector de habitaciones y utilidades públicas
     ============================================================ */
  const ROOMS = {
    salon: (g) => salonArt(g, false),
    grancaos: (g) => salonArt(g, true),
    cocina: cocinaArt,
    bano: banoArt,
    dormitorio: dormitorioArt,
    estudio: estudioArt,
    desvan: desvanArt
  };

  function drawRoom(g, level) {
    g.save();
    g.imageSmoothingEnabled = false;
    const fn = ROOMS[level.art] || ROOMS.salon;
    fn(g);
    g.restore();
  }

  function drawPreview(canvas, level, dim) {
    const g = canvas.getContext('2d');
    const cw = canvas.width, ch = canvas.height;
    g.save();
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, cw, ch);
    g.scale(cw / W, ch / H);
    drawRoom(g, level);
    // Larguiro en miniatura
    const S = window.LarguiroSprites;
    if (S && S.drawLarguiro) {
      S.drawLarguiro(g, level.larguiro.x, level.larguiro.y, { t: 1.2, face: 1, mood: dim ? 'idle' : 'happy', scale: 0.5, shadow: true });
    }
    g.restore();
  }

  window.LarguiroArt = {
    W, H, FLOOR_Y, r, fr, ell, ring, line, spark, shadow, cloud,
    webCorner, woodFloor, tileFloor, rug, wallBase, windowBox, curtain, plant, bookRow,
    drawRoom, drawPreview
  };
})();
