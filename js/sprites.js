/* ============================================================
   Limpia la Casa de Larguiro — sprites y escena principal
   Larguiro, objetos perdidos, Limpia-bot, iconos y portada.
   ============================================================ */
(function () {
  'use strict';

  function r(g, x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function ell(g, cx, cy, rx, ry, c) {
    g.fillStyle = c;
    for (let y = -Math.round(ry); y <= Math.round(ry); y++) {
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
      if (inner < 0) g.fillRect(Math.round(cx - outer), Math.round(cy + y), outer * 2 + 1, 1);
      else {
        const w = outer - inner;
        if (w > 0) {
          g.fillRect(Math.round(cx - outer), Math.round(cy + y), w, 1);
          g.fillRect(Math.round(cx + inner + 1), Math.round(cy + y), w, 1);
        }
      }
    }
  }
  function line(g, x0, y0, x1, y1, c, thick) {
    thick = thick || 1;
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    g.fillStyle = c;
    for (let guard = 0; guard < 500; guard++) {
      g.fillRect(x0, y0, thick, thick);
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

  /* ============================================================
     LARGUIRO — un lagarto larguirucho, verde y muy expresivo
     ============================================================ */
  function drawBroom(g) {
    // Mango
    line(g, 6, -22, 23, -7, '#3a2418', 4);
    line(g, 7, -22, 24, -7, '#c58f54', 2);
    line(g, 7, -22, 22, -9, '#edbd7c', 1);
    // Atadura
    r(g, 20, -10, 8, 5, '#3a2418');
    r(g, 21, -9, 6, 3, '#e2543d');
    r(g, 22, -8, 2, 1, '#ff8a70');
    // Cerdas
    for (let i = 0; i < 8; i++) {
      r(g, 19 + i, -5 + i, 9 + Math.floor(i * 0.7), 1, '#3a2418');
    }
    for (let i = 0; i < 8; i++) {
      r(g, 20 + i, -5 + i, 7 + Math.floor(i * 0.7), 1, '#e8b84f');
    }
    r(g, 24, -1, 2, 5, '#c9923a');
    r(g, 28, 1, 2, 5, '#c9923a');
    r(g, 32, 3, 2, 4, '#9c6c2c');
    r(g, 21, -4, 2, 3, '#ffe08a');
    r(g, 35, 5, 2, 2, '#e8b84f');
    r(g, 37, 6, 1, 1, '#e8b84f');
  }

  function drawLarguiro(g, x, y, opts) {
    opts = opts || {};
    const t = opts.t || 0;
    const face = opts.face === -1 ? -1 : 1;
    const scale = opts.scale || 1;
    const mood = opts.mood || 'idle';
    const K = '#22362f', G = '#70bf5a', L = '#9ce078', D = '#448c50', B = '#f6e4a6', B2 = '#d6b97a', R = '#e2543d', R2 = '#a9362a', Y = '#ffd166', Y2 = '#b9862e', W = '#fff8e8', E = '#1b2430', O = '#f08a5d';

    g.save();
    g.translate(Math.round(x), Math.round(y));
    if (opts.shadow !== false) {
      ell(g, 0, 1 * scale, 17 * scale, 3.2 * scale, 'rgba(8,16,18,0.26)');
    }
    g.scale(scale * face, scale);
    let hop = 0;
    if (mood === 'dance') hop = Math.abs(Math.sin(t * 8)) * 4;
    else if (mood === 'happy') hop = Math.max(0, Math.sin(t * 5)) * 1.5;
    else hop = Math.sin(t * 2.4) > 0.55 ? 1 : 0;
    g.translate(0, -Math.round(hop));

    const tw = Math.round(Math.sin(t * (mood === 'dance' ? 11 : 4.5) + 0.6) * 1.3);
    const blink = (t % 3.8) > 3.62 && mood !== 'dance' && mood !== 'happy';

    if (opts.broom) drawBroom(g);

    /* cola */
    r(g, -11, -12, 5, 5, K); r(g, -14, -11, 5, 5, K); r(g, -17, -12, 5, 4, K);
    r(g, -20, -15 + tw, 4, 5, K); r(g, -21, -19 + tw, 4, 5, K);
    r(g, -10, -11, 3, 3, G); r(g, -13, -10, 3, 3, G); r(g, -16, -11, 3, 2, G);
    r(g, -19, -14 + tw, 2, 3, G); r(g, -20, -18 + tw, 2, 3, L); r(g, -20, -19 + tw, 2, 1, '#4a9a52');
    /* pinchos del lomo */
    r(g, -7, -18, 2, 2, Y); r(g, -7, -18, 2, 1, Y2);
    r(g, -2, -18, 2, 2, Y); r(g, -2, -18, 2, 1, Y2);
    r(g, 2, -18, 2, 2, Y); r(g, 2, -18, 2, 1, Y2);
    /* cuerpo */
    r(g, -11, -16, 23, 12, K);
    r(g, -10, -15, 21, 10, G);
    r(g, -10, -15, 21, 2, L);
    r(g, -9, -7, 19, 2, B);
    r(g, -10, -5, 21, 1, B2);
    r(g, -5, -12, 4, 3, D); r(g, 2, -11, 3, 2, D); r(g, -8, -11, 2, 2, D);
    r(g, -1, -14, 3, 1, L);
    /* patas */
    r(g, -8, -7, 5, 7, K); r(g, -7, -6, 3, 5, G); r(g, -8, -2, 6, 2, K); r(g, -7, -2, 4, 1, D);
    r(g, 5, -7, 5, 7, K); r(g, 6, -6, 3, 5, G); r(g, 5, -2, 6, 2, K); r(g, 6, -2, 4, 1, D);
    /* cuello */
    r(g, 6, -24, 8, 14, K);
    r(g, 7, -23, 6, 12, G);
    r(g, 7, -23, 2, 9, L);
    r(g, 11, -15, 2, 5, B);
    r(g, 5, -22, 2, 2, Y); r(g, 5, -22, 2, 1, Y2);
    r(g, 5, -18, 2, 2, Y); r(g, 5, -18, 2, 1, Y2);
    /* pañuelo rojo */
    r(g, 5, -15, 10, 5, K);
    r(g, 6, -14, 8, 3, R);
    r(g, 7, -14, 4, 1, '#ff8a70');
    r(g, 11, -12, 6, 6, K);
    r(g, 11, -11, 5, 5, R);
    r(g, 14, -7, 4, 4, K);
    r(g, 14, -7, 3, 3, R2);
    r(g, 12, -10, 2, 2, R);
    if (opts.broom) {
      r(g, 10, -19, 4, 4, K); r(g, 10, -18, 3, 2, G);
    }
    /* pinchos de la cabeza */
    r(g, 7, -32, 2, 3, Y); r(g, 7, -32, 2, 1, Y2);
    r(g, 11, -33, 2, 4, Y); r(g, 11, -33, 2, 1, Y2);
    r(g, 15, -32, 2, 3, Y); r(g, 15, -32, 2, 1, Y2);
    /* cabeza */
    r(g, 5, -30, 14, 9, K);
    r(g, 15, -27, 7, 6, K);
    r(g, 6, -29, 12, 7, G);
    r(g, 16, -26, 5, 4, G);
    r(g, 7, -29, 8, 2, L);
    r(g, 7, -25, 8, 1, D);
    r(g, 19, -25, 1, 1, K);
    r(g, 16, -23, 4, 1, K);
    r(g, 18, -24, 2, 1, G);
    r(g, 10, -24, 2, 1, O);
    /* ojo */
    if (blink || mood === 'happy' || mood === 'dance') {
      r(g, 12, -26, 4, 1, K);
      if (mood === 'happy' || mood === 'dance') { r(g, 11, -27, 1, 1, K); r(g, 16, -27, 1, 1, K); }
    } else {
      r(g, 12, -28, 4, 4, W);
      r(g, 14, -27, 2, 3, E);
      r(g, 13, -28, 1, 1, '#ffffff');
      if (mood === 'worried') {
        r(g, 12, -30, 4, 1, K); r(g, 11, -29, 1, 1, K);
        r(g, 2, -31, 2, 3, '#8fe3ff'); r(g, 1, -33, 2, 2, '#c8f4ff');
      }
    }
    g.restore();
  }

  /* ============================================================
     OBJETOS PERDIDOS
     ============================================================ */
  function drawItem(g, type, x, y, t, phase) {
    const bob = Math.round(Math.sin(t * 3.4 + (phase || 0)) * 1.2);
    g.save();
    g.translate(Math.round(x), Math.round(y));
    ell(g, 0, 6, 6, 2, 'rgba(8,16,18,0.28)');
    g.translate(0, bob);
    const K = '#20232b';
    if (type === 'sock') {
      r(g, -5, -7, 8, 5, K); r(g, -5, -3, 8, 8, K); r(g, -5, 1, 12, 6, K);
      r(g, -4, -6, 6, 4, '#f8f1e0'); r(g, -4, -5, 6, 1, '#4cc9f0'); r(g, -4, -3, 6, 7, '#e2543d');
      r(g, -4, 0, 10, 5, '#e2543d'); r(g, 3, 1, 4, 4, '#f8f1e0'); r(g, -4, 1, 4, 4, '#a9362a');
      r(g, 0, 2, 2, 2, '#ff8a70'); r(g, -3, -2, 1, 5, '#b9362a');
    } else if (type === 'ball') {
      ell(g, 0, 0, 7, 7, K); ell(g, 0, 0, 6, 6, '#c9e04a');
      ell(g, -2, -2, 3, 3, '#e6f57e');
      r(g, -6, -2, 2, 2, '#f6ffb8'); r(g, 0, -6, 2, 3, '#f6ffb8'); r(g, 3, 3, 2, 2, '#9dbb2f');
      r(g, -1, -5, 1, 2, '#f8ffe0'); r(g, -5, 1, 2, 1, '#f8ffe0'); r(g, 2, 4, 2, 1, '#f8ffe0');
      r(g, 1, 1, 1, 3, '#9dbb2f'); r(g, -2, -2, 1, 3, '#9dbb2f');
    } else if (type === 'can') {
      r(g, -6, -7, 12, 14, K); r(g, -5, -5, 10, 11, '#c9d4d8');
      r(g, -5, -5, 10, 3, '#e8eff1'); r(g, 2, -4, 2, 9, '#9aa8ae'); r(g, -4, -3, 2, 7, '#f4f9fa');
      r(g, -5, -1, 10, 5, '#e2543d'); r(g, -5, -1, 10, 1, '#ff8a70'); r(g, -5, 3, 10, 1, '#a9362a');
      ell(g, 0, -6, 5, 2, '#e8eff1'); ell(g, 0, -6, 3, 1, '#8f9ea4'); r(g, 0, -7, 3, 1, '#f4f9fa');
      r(g, -2, 0, 4, 2, '#ffd166'); r(g, -1, 0, 1, 1, '#fff6d8');
    } else if (type === 'bone') {
      r(g, -7, -3, 4, 4, K); r(g, -7, 0, 4, 4, K); r(g, 3, -3, 4, 4, K); r(g, 3, 0, 4, 4, K);
      r(g, -5, -2, 10, 6, K);
      r(g, -6, -2, 3, 3, '#f3ead6'); r(g, -6, 1, 3, 2, '#f3ead6'); r(g, 4, -2, 3, 3, '#f3ead6'); r(g, 4, 1, 3, 2, '#f3ead6');
      r(g, -4, -1, 8, 4, '#f8f1e0'); r(g, -3, 0, 6, 1, '#d9cdb6');
      r(g, -6, -2, 2, 1, '#ffffff'); r(g, -4, -1, 3, 1, '#ffffff');
    } else if (type === 'fish') {
      // cabeza a la izquierda, cola a la derecha
      r(g, -8, -3, 6, 7, K); r(g, -8, -2, 5, 5, '#dbe3e0'); r(g, -6, 0, 2, 2, K); r(g, -8, 2, 2, 1, '#9fb0b4');
      r(g, -3, -1, 7, 2, '#dbe3e0'); r(g, -2, -4, 2, 3, '#dbe3e0'); r(g, 1, -4, 2, 3, '#dbe3e0'); r(g, -2, 2, 2, 3, '#dbe3e0'); r(g, 1, 2, 2, 3, '#dbe3e0');
      r(g, 4, -3, 2, 2, K); r(g, 4, 2, 2, 2, K); r(g, 6, -4, 3, 1, K); r(g, 7, -3, 2, 2, '#dbe3e0'); r(g, 6, 2, 3, 1, K); r(g, 7, 2, 2, 2, '#dbe3e0'); r(g, 8, 0, 2, 2, '#9fb0b4');
      r(g, -7, -2, 3, 1, '#ffffff');
    } else if (type === 'apple') {
      // manzana mordida
      r(g, -5, -5, 10, 11, K); r(g, 3, -4, 4, 7, K); r(g, -6, -3, 12, 8, K);
      r(g, -4, -4, 8, 9, '#e2543d'); r(g, -5, -2, 10, 6, '#e2543d');
      r(g, -4, -4, 3, 2, '#ff8a70'); r(g, -4, -2, 1, 4, '#ff8a70'); r(g, 2, 2, 2, 2, '#a9362a');
      // mordisco
      ell(g, 4, -2, 3, 3, 'rgba(0,0,0,0)');
      r(g, 3, -4, 3, 5, '#f8f1e0'); r(g, 4, -3, 2, 3, '#fff8e8');
      r(g, -1, -7, 2, 3, '#5a3a20'); r(g, 0, -8, 3, 2, '#5cb36b'); r(g, 2, -8, 2, 1, '#8fdc7a');
    }
    g.restore();
  }

  /* ============================================================
     LIMPIA-BOT 3000
     ============================================================ */
  function drawRobot(g, x, y, t, active) {
    const K = '#162f33';
    g.save();
    g.translate(Math.round(x), Math.round(y));
    ell(g, 0, 6, 9, 3, 'rgba(8,16,18,0.28)');
    // cepillos laterales girando
    const spin = Math.floor(t * 12) % 2;
    r(g, -11 + spin, 2, 4, 4, '#ffd166'); r(g, -11 + spin, 2, 4, 1, '#fff3c4');
    r(g, 7 - spin, 2, 4, 4, '#ffd166'); r(g, 7 - spin, 2, 4, 1, '#fff3c4');
    // ruedas
    r(g, -7, 4, 4, 3, K); r(g, 3, 4, 4, 3, K);
    // antena
    r(g, -1, -10, 2, 4, '#1e5f5c');
    r(g, -2, -13, 4, 4, K); r(g, -1, -12, 2, 2, active ? '#ffd166' : '#7fc8c0'); r(g, -1, -12, 1, 1, active ? '#fff3c4' : '#c9f3ee');
    // cuerpo
    ell(g, 0, 0, 9, 7, K); ell(g, 0, -1, 8, 6, '#2f9e9a'); ell(g, 0, -2, 7, 4, '#63d6cc');
    ell(g, -3, -4, 3, 2, '#b8f5ee'); r(g, -7, 1, 14, 3, '#1f7d7a'); r(g, -6, 3, 12, 1, '#1e5f5c');
    // ojos
    r(g, -5, -2, 3, 3, K); r(g, 2, -2, 3, 3, K); r(g, -5, -2, 1, 1, '#ffffff'); r(g, 2, -2, 1, 1, '#ffffff');
    r(g, -3, 0, 2, 1, '#4cc9f0'); r(g, 1, 0, 2, 1, '#4cc9f0');
    // boquita / luz
    r(g, -2, 2, 4, 1, '#d7fff8');
    r(g, -8, -2, 2, 2, '#ffd166'); r(g, 6, -2, 2, 2, '#ffd166');
    g.restore();
  }

  /* ============================================================
     PELUSA CON OJOS (para la portada)
     ============================================================ */
  function drawDustBunny(g, x, y, size, t, phase) {
    const bob = Math.round(Math.sin(t * 2.6 + (phase || 0)) * 1.5);
    const s = size || 1;
    g.save();
    g.translate(Math.round(x), Math.round(y + bob));
    ell(g, 0, 7 * s, 13 * s, 3 * s, 'rgba(8,16,18,0.2)');
    ell(g, -8 * s, 0, 7 * s, 6 * s, '#8b7c6b');
    ell(g, 7 * s, 1, 6 * s, 5 * s, '#7c6d5d');
    ell(g, -2 * s, -4 * s, 6 * s, 5 * s, '#a89984');
    ell(g, 3 * s, -2 * s, 7 * s, 6 * s, '#b9aa95');
    ell(g, 0, 1 * s, 10 * s, 5 * s, '#978876');
    ell(g, -3 * s, -4 * s, 4 * s, 3 * s, '#d0c2ad');
    ell(g, 5 * s, -4 * s, 2 * s, 2 * s, '#d0c2ad');
    r(g, -13 * s, 2 * s, 3 * s, 2 * s, '#8b7c6b'); r(g, 11 * s, 3 * s, 3 * s, 2 * s, '#7c6d5d');
    // ojos
    const blink = Math.sin(t * 0.9 + (phase || 0)) > 0.96;
    if (blink) {
      r(g, -4 * s, 0, 2 * s, 1 * s, '#2a211b'); r(g, 2 * s, 0, 2 * s, 1 * s, '#2a211b');
    } else {
      r(g, -4 * s, -1 * s, 2 * s, 3 * s, '#fff8e8'); r(g, 2 * s, -1 * s, 2 * s, 3 * s, '#fff8e8');
      r(g, -4 * s, 0, 2 * s, 2 * s, '#2a211b'); r(g, 2 * s, 0, 2 * s, 2 * s, '#2a211b');
      r(g, -4 * s, -1 * s, 1 * s, 1 * s, '#ffffff'); r(g, 2 * s, -1 * s, 1 * s, 1 * s, '#ffffff');
    }
    // hilillos
    r(g, -2 * s, 4 * s, 4 * s, 1 * s, '#75675a'); r(g, 4 * s, 2 * s, 3 * s, 1 * s, '#75675a');
    g.restore();
  }

  /* ============================================================
     ICONOS DE MEJORAS (64 x 64)
     ============================================================ */
  function iconBg(g, top, bottom, accent) {
    r(g, 0, 0, 64, 64, '#132a2c');
    for (let y = 0; y < 64; y += 8) {
      r(g, 0, y, 64, 8, y % 16 === 0 ? top : bottom);
    }
    r(g, 0, 0, 64, 4, accent);
    r(g, 0, 60, 64, 4, 'rgba(0,0,0,0.25)');
    [[8, 8], [52, 14], [48, 48], [12, 46]].forEach((p, i) => {
      r(g, p[0], p[1], 2, 2, 'rgba(255,255,255,0.28)');
    });
    r(g, 0, 0, 3, 64, 'rgba(255,255,255,0.12)');
    r(g, 0, 0, 64, 2, 'rgba(255,255,255,0.15)');
    r(g, 0, 0, 2, 64, '#0b1a1c'); r(g, 62, 0, 2, 64, '#0b1a1c'); r(g, 0, 62, 64, 2, '#0b1a1c');
  }

  function drawUpgradeIcon(canvas, id, t) {
    const g = canvas.getContext('2d');
    g.save();
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, 64, 64);
    if (id === 'brush') {
      iconBg(g, '#285b57', '#22504d', '#ffd166');
      // mango
      line(g, 44, 12, 28, 36, '#1d130e', 6);
      line(g, 44, 12, 29, 35, '#c58f54', 3);
      line(g, 43, 13, 31, 32, '#edbd7c', 1);
      // cerdas
      for (let i = 0; i < 12; i++) {
        const xx = 12 + Math.floor(i * 1.6), ww = 24 - Math.floor(i * 0.6);
        r(g, xx, 38 + i, ww + 2, 1, '#1d130e');
      }
      for (let i = 0; i < 11; i++) {
        const xx = 14 + Math.floor(i * 1.6), ww = 21 - Math.floor(i * 0.6);
        r(g, xx, 38 + i, ww, 1, i % 3 === 0 ? '#c9923a' : '#e8b84f');
      }
      r(g, 15, 37, 22, 2, '#1d130e'); r(g, 16, 38, 20, 4, '#e2543d'); r(g, 17, 38, 10, 1, '#ff8a70');
      r(g, 16, 46, 5, 4, '#ffe08a'); r(g, 12, 49, 4, 3, '#e8b84f');
      spark(g, 49, 26, 3, '#ffd166'); spark(g, 16, 20, 2, '#fff3c4'); spark(g, 52, 46, 2, '#9ce078');
    } else if (id === 'soap') {
      iconBg(g, '#245b5e', '#1f5053', '#4cc9f0');
      for (let i = 0; i < 3; i++) {
        r(g, 0, 22 + i * 8, 64, 4, 'rgba(255,255,255,0.05)');
      }
      // pompas
      ring(g, 18, 20, 8, 8, 'rgba(215,250,255,0.95)', 2); r(g, 13, 15, 3, 2, '#ffffff'); r(g, 22, 24, 2, 2, '#9cecff');
      ring(g, 46, 16, 6, 6, 'rgba(215,250,255,0.9)', 2); r(g, 43, 12, 2, 2, '#ffffff');
      ring(g, 51, 34, 4, 4, 'rgba(215,250,255,0.85)', 1); r(g, 49, 32, 1, 1, '#ffffff');
      // jabón
      r(g, 8, 34, 48, 22, '#14343a'); r(g, 10, 36, 44, 18, '#59d4dd'); r(g, 12, 38, 40, 6, '#9beef2'); r(g, 12, 49, 40, 3, '#2f9fb0');
      r(g, 16, 41, 14, 3, '#d7fbff'); r(g, 34, 44, 12, 2, '#bff6fa');
      // rodaja de limón
      ell(g, 39, 45, 6, 6, '#ffe08a'); ell(g, 39, 45, 4, 4, '#ffd166'); r(g, 39, 41, 1, 9, '#fff3c4'); r(g, 35, 45, 9, 1, '#fff3c4');
      spark(g, 12, 14, 2, '#fff3c4');
    } else if (id === 'robot') {
      iconBg(g, '#2b3f66', '#26385c', '#7ee8ff');
      r(g, 8, 52, 48, 4, 'rgba(0,0,0,0.25)');
      const lt = t || 0;
      g.save(); g.translate(32, 38); g.scale(2, 2); drawRobot(g, 0, 0, lt, true); g.restore();
      spark(g, 12, 16, 2, '#ffd166'); spark(g, 52, 22, 3, '#ffd166'); spark(g, 48, 10, 1, '#fff3c4');
    } else if (id === 'tip') {
      iconBg(g, '#4f3d6e', '#44335f', '#ffd166');
      // tarro
      r(g, 18, 22, 28, 32, '#1b1430'); r(g, 20, 24, 24, 28, 'rgba(160,225,235,0.45)');
      r(g, 20, 24, 24, 3, 'rgba(255,255,255,0.4)'); r(g, 20, 24, 4, 28, 'rgba(255,255,255,0.3)'); r(g, 39, 24, 5, 28, 'rgba(255,255,255,0.15)');
      r(g, 15, 18, 34, 6, '#1b1430'); r(g, 17, 19, 30, 4, '#ffd166'); r(g, 19, 20, 10, 1, '#fff3c4');
      // monedas dentro
      [[25, 32], [34, 32], [29, 39], [37, 41], [24, 45]].forEach((c, i) => {
        ell(g, c[0], c[1], 5, 5, '#8a5a16'); ell(g, c[0], c[1] - 1, 4, 4, '#ffd166'); ell(g, c[0] - 1, c[1] - 2, 2, 2, '#fff3c4');
        r(g, c[0] - 1, c[1] - 2, 2, 3, '#e0a93b');
      });
      // moneda fuera
      ell(g, 49, 52, 6, 5, '#8a5a16'); ell(g, 49, 51, 5, 4, '#ffd166'); r(g, 47, 49, 2, 2, '#fff6d8');
      spark(g, 14, 12, 2, '#fff3c4'); spark(g, 52, 30, 2, '#ffd166');
    }
    g.restore();
  }

  /* ============================================================
     ESCENA DE PORTADA
     ============================================================ */
  function drawHero(g, t) {
    g.save();
    g.imageSmoothingEnabled = false;
    const W = 480, H = 270;

    // pared
    r(g, 0, 0, W, 122, '#356f69');
    for (let x = 6; x < W; x += 24) {
      r(g, x, 0, 8, 122, '#306661');
      r(g, x + 16, 0, 2, 122, '#3d7d75');
    }
    for (let x = 24; x < W; x += 24) {
      for (let y = 10; y < 86; y += 16) r(g, x, y, 2, 2, '#458a82');
    }
    // zócalo y molduras
    r(g, 0, 88, W, 24, '#274e4b'); r(g, 0, 88, W, 2, '#4c8d83'); r(g, 0, 98, W, 1, '#1f403d');
    for (let x = 0; x < W; x += 26) r(g, x, 90, 1, 22, '#1f403d');
    r(g, 0, 112, W, 2, '#5a9d93'); r(g, 0, 114, W, 8, '#1c3634'); r(g, 0, 114, W, 1, '#477d77');
    r(g, 0, 0, W, 6, 'rgba(0,0,0,0.18)');

    // ventana grande
    (function windowHero() {
      const x = 184, y = 12, w = 152, h = 74;
      r(g, x - 7, y - 7, w + 14, h + 14, '#1e2d2e');
      r(g, x - 4, y - 4, w + 8, h + 8, '#f0dfbd');
      r(g, x - 4, y - 4, w + 8, 2, '#fff3da');
      const bands = ['#ffd48c', '#ffb372', '#f28c70', '#d3687b', '#96558d', '#6f4a8a'];
      for (let i = 0; i < bands.length; i++) {
        const y0 = y + Math.round((i * h) / bands.length), y1 = y + Math.round(((i + 1) * h) / bands.length);
        r(g, x, y0, w, y1 - y0, bands[i]);
      }
      // sol
      ell(g, x + 96, y + 45, 13, 13, '#fff0b8'); ell(g, x + 96, y + 45, 10, 10, '#ffd166');
      // nubes
      r(g, x + 12, y + 16, 38, 4, 'rgba(255,236,220,0.6)'); r(g, x + 8, y + 20, 50, 6, 'rgba(255,230,215,0.5)'); r(g, x + 16, y + 12, 22, 4, 'rgba(255,236,220,0.55)');
      r(g, x + 98, y + 12, 30, 3, 'rgba(255,236,220,0.42)'); r(g, x + 106, y + 15, 36, 4, 'rgba(255,230,215,0.35)');
      // ciudad
      let bx = x, k = 0;
      while (bx < x + w - 2) {
        const bw = 9 + ((k * 7 + 3) % 11);
        const bh = 8 + ((k * 5 + 2) % 18);
        r(g, bx, y + h - bh, Math.min(bw, x + w - bx), bh, k % 2 ? '#3d2a4a' : '#4a3055');
        if (k % 3 !== 1) r(g, bx + 3, y + h - bh + 4, 2, 2, '#ffd98a');
        if (k % 4 === 0 && bw > 10) r(g, bx + 7, y + h - bh + 8, 2, 2, '#ffd98a');
        bx += bw; k++;
      }
      // montantes
      r(g, x + Math.floor(w / 2) - 1, y, 3, h, '#f0dfbd');
      r(g, x + Math.floor(w / 3) - 1, y, 2, h, '#f0dfbd');
      r(g, x + Math.floor((2 * w) / 3) - 1, y, 2, h, '#f0dfbd');
      r(g, x, y + Math.floor(h / 2) - 1, w, 3, '#f0dfbd');
      r(g, x, y + Math.floor(h * 0.78), w, 2, '#f0dfbd');
      r(g, x, y, 2, h, 'rgba(255,255,255,0.35)');
      r(g, x, y, w, 2, 'rgba(255,255,255,0.3)');
      // alféizar
      r(g, x - 12, y + h + 5, w + 24, 6, '#f6ead1'); r(g, x - 12, y + h + 11, w + 24, 3, '#8a6a4f'); r(g, x - 12, y + h + 14, w + 24, 2, 'rgba(0,0,0,0.2)');
      // cortinas
      for (let i = 0; i < 22; i += 7) {
        r(g, 160 + i, 8, 3, 86, '#a53f2d'); r(g, 163 + i, 8, 3, 86, '#e37b59');
        r(g, 320 + i, 8, 3, 86, '#a53f2d'); r(g, 323 + i, 8, 3, 86, '#e37b59');
      }
      r(g, 158, 8, 24, 86, '#c9573f'); r(g, 320, 8, 24, 86, '#c9573f');
      for (let i = 0; i < 24; i += 8) {
        r(g, 158 + i, 8, 2, 86, '#9f3b2c'); r(g, 161 + i, 8, 2, 86, '#e37b59');
        r(g, 320 + i, 8, 2, 86, '#9f3b2c'); r(g, 323 + i, 8, 2, 86, '#e37b59');
      }
      r(g, 158, 8, 24, 3, '#e37b59'); r(g, 320, 8, 24, 3, '#e37b59');
      r(g, 158, 91, 24, 3, '#9f3b2c'); r(g, 320, 91, 24, 3, '#9f3b2c');
      for (let i = 2; i < 24; i += 5) { r(g, 158 + i, 94, 2, 3, '#9f3b2c'); r(g, 320 + i, 94, 2, 3, '#9f3b2c'); }
      r(g, 150, 6, 202, 4, '#2b201b'); r(g, 150, 6, 202, 1, '#8a6a4f');
      r(g, 148, 5, 8, 6, '#ffd166'); r(g, 346, 5, 8, 6, '#ffd166');
    })();

    // cuadros
    (function art() {
      // izquierda: pez
      r(g, 40, 16, 46, 38, '#1e2d2e'); r(g, 43, 19, 40, 32, '#e0b45c'); r(g, 46, 22, 34, 26, '#f3ead6');
      r(g, 46, 36, 34, 12, '#7fc8d6'); ell(g, 63, 32, 8, 5, '#f29e4c'); r(g, 71, 29, 5, 4, '#f29e4c'); r(g, 72, 30, 2, 2, '#f3ead6'); r(g, 59, 30, 2, 2, '#2a211b'); r(g, 53, 26, 3, 7, '#e2543d');
      r(g, 50, 24, 4, 4, '#ffe08a');
      // derecha: montaña
      r(g, 394, 18, 44, 36, '#1e2d2e'); r(g, 397, 21, 38, 30, '#e0b45c'); r(g, 400, 24, 32, 24, '#a9dcf0');
      r(g, 400, 38, 32, 10, '#5aa06a'); r(g, 406, 34, 11, 10, '#7b8fa8'); r(g, 409, 31, 5, 4, '#f3ead6'); r(g, 421, 37, 9, 7, '#5f7089'); ell(g, 424, 28, 4, 4, '#ffe08a');
      // diploma central pequeño
      r(g, 366, 30, 18, 22, '#1e2d2e'); r(g, 368, 32, 14, 18, '#fff6e2'); r(g, 371, 36, 8, 2, '#b8a988'); r(g, 371, 40, 6, 1, '#b8a988'); r(g, 374, 44, 4, 4, '#e2543d');
    })();

    // luces
    for (let i = 0; i < 16; i++) {
      const lx = 120 + i * 15, ly = 5 + Math.round(Math.sin((i / 15) * Math.PI) * 4);
      const cols = ['#ffd166', '#ff8fb8', '#7ee8ff', '#b78cff', '#a5e08a'];
      r(g, lx, ly, 3, 4, cols[i % cols.length]); r(g, lx, ly, 1, 1, '#ffffff');
    }

    // suelo
    r(g, 0, 122, W, H - 122, '#9c6544');
    for (let row = 0, y = 122; y < H; y += 18, row++) {
      r(g, 0, y, W, 1, '#b57b55'); r(g, 0, y + 17, W, 1, '#784930');
      const off = (row % 2) * 26;
      for (let x = -off; x < W; x += 72) {
        r(g, x, y, 1, 18, '#623a27'); r(g, x + 10, y + 5, 5, 1, '#b57b55'); r(g, x + 30, y + 12, 7, 1, '#7f4f35');
        r(g, x + 48, y + 4, 1, 1, '#e0b189'); r(g, x + 48, y + 13, 1, 1, '#e0b189');
      }
    }
    for (let i = 0; i < 7; i++) r(g, 0, 122 + i, W, 1, 'rgba(8,12,18,' + (0.25 * (1 - i / 7)).toFixed(3) + ')');

    // haces de luz de la ventana
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 12; j++) {
        r(g, 196 + i * 30 + j * 2, 128 + j * 2, 18, 2, 'rgba(255,220,160,' + (0.055 - j * 0.003).toFixed(3) + ')');
      }
    }

    // alfombra
    (function rug() {
      const x = 122, y = 158, w = 278, h = 104;
      r(g, x + 4, y + 5, w, h, 'rgba(0,0,0,0.22)');
      for (let fx = x + 4; fx < x + w - 4; fx += 5) { r(g, fx, y - 4, 2, 4, '#f0d596'); r(g, fx, y + h, 2, 4, '#f0d596'); }
      r(g, x - 2, y, w + 4, h, '#6e3d24'); r(g, x, y - 2, w, h + 4, '#6e3d24');
      r(g, x, y, w, h, '#e1b25a'); r(g, x + 3, y + 3, w - 6, h - 6, '#f6d98e'); r(g, x + 6, y + 6, w - 12, h - 12, '#a8443c');
      r(g, x + 12, y + 12, w - 24, h - 24, 'rgba(0,0,0,0)');
      for (let py = y + 22, ry = 0; py < y + h - 12; py += 18, ry++) {
        for (let px = x + 24 + (ry % 2) * 14; px < x + w - 16; px += 30) {
          for (let d = -4; d <= 4; d++) {
            const ww = 4 - Math.abs(d);
            r(g, px - ww, py + d, ww * 2 + 1, 1, '#e9c27a');
          }
          r(g, px - 2, py - 2, 5, 5, '#8f3530'); r(g, px - 1, py - 1, 3, 3, '#f6d98e');
        }
      }
    })();

    // sofá al fondo a la izquierda
    (function sofa() {
      const x = 22, y = 128, w = 138, h = 42;
      ell(g, x + w / 2, y + h + 2, w / 2 + 6, 7, 'rgba(8,16,18,0.24)');
      r(g, x - 2, y - 2, w + 4, h + 4, '#163632'); r(g, x, y, w, h, '#21544d'); r(g, x, y, w, 16, '#347e75'); r(g, x + 3, y + 2, w - 6, 3, '#5cb3a7');
      r(g, x + 14, y + 6, 52, 10, '#3f8d83'); r(g, x + 15, y + 7, 50, 2, '#58ada1'); r(g, x + 70, y + 6, 54, 10, '#3f8d83'); r(g, x + 71, y + 7, 52, 2, '#58ada1');
      r(g, x + 9, y + 16, 60, 18, '#4c9c91'); r(g, x + 71, y + 16, 58, 18, '#4c9c91'); r(g, x + 9, y + 16, 60, 2, '#6dbdb0'); r(g, x + 71, y + 16, 58, 2, '#6dbdb0');
      r(g, x + 9, y + 31, 60, 3, '#32766d'); r(g, x + 71, y + 31, 58, 3, '#32766d');
      r(g, x, y + 12, 10, 26, '#2f766d'); r(g, x, y + 12, 10, 3, '#5fb0a4'); r(g, x + w - 10, y + 12, 10, 26, '#2f766d'); r(g, x + w - 10, y + 12, 10, 3, '#5fb0a4');
      r(g, x + 2, y + 36, w - 4, 4, '#1e4a44'); r(g, x + 6, y + h, 6, 4, '#122b28'); r(g, x + w - 12, y + h, 6, 4, '#122b28');
      r(g, x + 18, y + 21, 15, 13, '#f29e4c'); r(g, x + 18, y + 21, 15, 2, '#ffc078'); r(g, x + 109, y + 21, 15, 13, '#ffd166'); r(g, x + 109, y + 21, 15, 2, '#fff0b8');
    })();

    // planta derecha
    (function plant() {
      ell(g, 447, 151, 24, 6, 'rgba(8,16,18,0.22)');
      ell(g, 447, 118, 22, 22, '#1f4a38');
      ell(g, 438, 114, 11, 15, '#3f8f55'); ell(g, 457, 116, 11, 14, '#3f8f55'); ell(g, 447, 102, 9, 13, '#6cc06a'); ell(g, 444, 122, 14, 9, '#6cc06a');
      r(g, 446, 122, 3, 14, '#2b6a4c'); r(g, 436, 110, 3, 3, '#a5e08a'); r(g, 452, 96, 3, 3, '#a5e08a');
      r(g, 431, 143, 36, 18, '#3c271f'); r(g, 433, 140, 32, 21, '#c66b45'); r(g, 433, 142, 32, 3, 'rgba(255,255,255,0.22)'); r(g, 436, 145, 4, 12, 'rgba(255,255,255,0.16)'); r(g, 457, 145, 4, 12, 'rgba(0,0,0,0.18)');
    })();

    // cubo de limpieza
    (function bucket() {
      const x = 398, y = 222;
      ell(g, x + 19, y + 38, 26, 5, 'rgba(8,16,18,0.25)');
      // asa
      ring(g, x + 19, y + 6, 22, 20, '#274e4b', 2);
      ring(g, x + 19, y + 6, 22, 20, '#8a6a4f', 1);
      // cubo
      r(g, x - 1, y + 8, 40, 30, '#1e2d2e'); r(g, x + 1, y + 10, 36, 26, '#3bb3b0'); r(g, x + 1, y + 10, 7, 26, '#6ee0d8'); r(g, x + 31, y + 10, 6, 26, '#268a8c');
      r(g, x, y + 8, 38, 5, '#f3ead6'); r(g, x, y + 8, 38, 2, '#ffffff'); r(g, x, y + 13, 38, 2, '#c9b99d');
      r(g, x + 14, y + 21, 12, 10, '#ffd166'); r(g, x + 16, y + 23, 8, 3, '#fff3c4'); r(g, x + 16, y + 27, 8, 2, '#e0a93b');
      // espuma
      ell(g, x + 8, y + 7, 7, 6, '#e8fbff'); ell(g, x + 19, y + 4, 9, 7, '#ffffff'); ell(g, x + 30, y + 7, 8, 6, '#d7f6ff');
      ell(g, x + 14, y + 9, 4, 3, '#b9effa'); ell(g, x + 27, y + 10, 4, 3, '#b9effa');
      // pompas flotando
      ring(g, x + 6, y - 14 + Math.round(Math.sin(t * 2) * 2), 5, 5, 'rgba(225,250,255,0.9)', 1);
      ring(g, x + 36, y - 22 + Math.round(Math.cos(t * 2.3) * 3), 4, 4, 'rgba(225,250,255,0.85)', 1);
      ring(g, x + 24, y - 32 + Math.round(Math.sin(t * 1.7 + 1) * 3), 3, 3, 'rgba(225,250,255,0.8)', 1);
      r(g, x + 4, y - 16 + Math.round(Math.sin(t * 2) * 2), 2, 2, '#ffffff');
    })();

    // Larguiro con su cepillo
    drawLarguiro(g, 330, 231, { t, face: -1, scale: 2, mood: 'happy', broom: true, shadow: true });

    // brillos junto al cepillo
    const sx = 330 - 36 * 2;
    for (let i = 0; i < 5; i++) {
      const ph = (t * 0.7 + i * 0.23) % 1;
      const px = 268 + i * 11 + Math.round(Math.sin(i * 3 + t) * 5);
      const py = 244 - Math.round(ph * 26);
      if (ph < 0.75) { r(g, px, py, 2, 2, i % 2 ? '#fff3c4' : '#9ce078'); }
    }
    spark(g, 252, 184, 3, '#fff3c4'); spark(g, 290, 160, 2, '#ffd166'); spark(g, 380, 200, 2, '#fff8e8');
    if (sx < 0) r(g, 0, 0, 0, 0, '#000');

    // pelusas
    drawDustBunny(g, 96, 236, 1.2, t, 0.4);
    drawDustBunny(g, 182, 250, 0.8, t, 2.1);
    drawDustBunny(g, 428, 190, 0.9, t, 3.4);
    drawDustBunny(g, 376, 250, 0.65, t, 5.2);

    // motas de polvo flotando
    for (let i = 0; i < 10; i++) {
      const px = (i * 53 + 29 + Math.sin(t * 0.4 + i) * 8) % W;
      const py = 140 + ((i * 37 + t * (3 + (i % 3))) % 100);
      r(g, px, py, 1 + (i % 2), 1 + (i % 2), i % 3 === 0 ? '#ffe08a' : 'rgba(255,246,226,0.5)');
    }

    g.restore();
  }

  /* ============================================================
     RETRATO DE LARGUIRO (96 x 96) para la barra lateral
     ============================================================ */
  function drawPortrait(g, t, mood) {
    g.save();
    g.imageSmoothingEnabled = false;
    // fondo
    r(g, 0, 0, 96, 96, '#2f6b65');
    for (let x = 0; x < 96; x += 16) r(g, x, 0, 6, 76, '#2a605b');
    for (let x = 8; x < 96; x += 16) for (let y = 8; y < 72; y += 14) r(g, x, y, 2, 2, '#3f837c');
    // ventana
    r(g, 66, 8, 22, 24, '#1d3334'); r(g, 68, 10, 18, 20, '#ffb372'); r(g, 68, 18, 18, 6, '#f28c70'); r(g, 68, 24, 18, 6, '#96558d');
    r(g, 76, 10, 2, 20, '#f0dfbd'); r(g, 68, 19, 18, 2, '#f0dfbd'); ell(g, 80, 16, 3, 3, '#ffe08a');
    // suelo
    r(g, 0, 76, 96, 20, '#a86b40'); r(g, 0, 76, 96, 2, '#c98b58'); r(g, 0, 84, 96, 1, '#8a5632'); r(g, 0, 92, 96, 1, '#8a5632');
    for (let x = 10; x < 96; x += 30) r(g, x, 78, 1, 18, '#8a5632');
    // sombra
    ell(g, 48, 92, 32, 5, 'rgba(8,16,18,0.28)');
    // Larguiro
    drawLarguiro(g, 48, 91, { t, face: 1, scale: 2, mood: mood || 'idle', shadow: false });
    // marco interior
    r(g, 0, 0, 96, 3, 'rgba(255,255,255,0.14)'); r(g, 0, 0, 3, 96, 'rgba(255,255,255,0.12)');
    g.restore();
  }

  window.LarguiroSprites = {
    drawLarguiro, drawItem, drawRobot, drawDustBunny, drawUpgradeIcon, drawHero, drawPortrait, drawBroom, spark
  };
})();
