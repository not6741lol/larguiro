/* ============================================================
   Limpia la Casa de Larguiro — interfaz, pantallas y tienda
   ============================================================ */
(function () {
  'use strict';

  const D = window.LarguiroData;
  const B = D.BASE;
  const LEVELS = D.LEVELS;
  const A = window.LarguiroArt;
  const S = window.LarguiroSprites;
  const SFX = window.LarguiroSound;
  const Game = window.LarguiroGame;

  const $ = (id) => document.getElementById(id);

  const appEl = $('app');
  const heroCtx = $('hero-canvas').getContext('2d');
  const portraitCtx = $('portrait-canvas').getContext('2d');

  const modalShop = $('modal-shop');
  const modalPause = $('modal-pause');
  const modalComplete = $('modal-complete');
  const modalHelp = $('modal-help');

  const App = {
    screen: 'title',
    titleT: 0,
    portraitT: 0,
    portraitMood: 'idle',
    portraitMoodUntil: 0,
    lastHeroAt: 0,
    lastPortraitAt: 0,
    lastResult: null,
    shopBought: null,
    progress: {},
    pc: { fill: -1, cleanDone: null, itemsDone: null, boss: -1 },
    lastTimeText: '',
    lastHintText: '',
    lastHintDisabled: null
  };
  window.LarguiroApp = App;

  /* ============================================================
     UTILIDADES DE INTERFAZ
     ============================================================ */
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function setText(el, txt) {
    if (el && el.textContent !== txt) el.textContent = txt;
  }

  const STAR_ROWS = [
    [[5, 1]], [[4, 3]], [[4, 3]], [[0, 11]], [[1, 9]], [[2, 7]],
    [[3, 5]], [[2, 7]], [[2, 2], [7, 2]], [[1, 2], [8, 2]], [[1, 1], [9, 1]]
  ];
  function starSVG(filled, size) {
    let rects = '';
    for (let y = 0; y < STAR_ROWS.length; y++) {
      for (let k = 0; k < STAR_ROWS[y].length; k++) {
        const run = STAR_ROWS[y][k];
        rects += '<rect class="star-fill" x="' + run[0] + '" y="' + y + '" width="' + run[1] + '" height="1.05"/>';
      }
    }
    return '<svg class="star-svg' + (filled ? ' is-on' : '') + '" viewBox="0 0 11 11" width="' + (size || 19) + '" height="' + (size || 19) + '" aria-hidden="true">' + rects + '</svg>';
  }
  function starsHTML(stars, size) {
    let h = '';
    for (let i = 0; i < 3; i++) h += starSVG(i < stars, size || 19);
    return h;
  }

  const LOCK_SVG = '<svg viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="M5 2h6v2h2v3h-2V4H5v3H3V4h2zM3 7h10v8H3z"/><rect x="7" y="9" width="2" height="4" fill="#071517"/></svg>';

  function sfxClick() { SFX.ensure(); SFX.click(); }

  /* ---------- modales ---------- */
  function openModal(el) {
    if (el.hidden) {
      el._prevFocus = document.activeElement;
      el.hidden = false;
    }
  }
  function closeModal(el) {
    if (el.hidden) return;
    el.hidden = true;
    const p = el._prevFocus;
    if (p && p.focus && document.contains(p)) {
      try { p.focus({ preventScroll: true }); } catch (err) { /* nada */ }
    }
  }
  function closeAllModals() {
    [modalShop, modalPause, modalComplete, modalHelp].forEach((m) => { m.hidden = true; });
  }

  /* ---------- toasts ---------- */
  function toast(text, type) {
    const stack = $('toast-stack');
    const el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    el.textContent = text;
    stack.appendChild(el);
    while (stack.children.length > 4) stack.removeChild(stack.firstChild);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 2600);
  }

  /* ---------- sonido ---------- */
  function updateSoundButtons() {
    const muted = !!Game.getSave().muted;
    document.querySelectorAll('.sound-btn').forEach((b) => {
      b.classList.toggle('is-muted', muted);
      b.setAttribute('aria-pressed', muted ? 'true' : 'false');
      b.setAttribute('aria-label', muted ? 'Activar sonido' : 'Silenciar sonido');
      b.title = muted ? 'Activar sonido' : 'Silenciar sonido';
    });
  }
  function toggleSound() {
    const save = Game.getSave();
    save.muted = !save.muted;
    Game.saveGame();
    SFX.ensure();
    if (save.muted) { SFX.setMuted(true); }
    else { SFX.setMuted(false); SFX.click(); }
    updateSoundButtons();
  }

  /* ---------- monedas ---------- */
  function updateCoinDisplays() {
    const c = String(Game.getSave().coins);
    setText($('map-coins'), c);
    setText($('hud-coins'), c);
    setText($('shop-coins'), c);
  }

  /* ============================================================
     PORTADA
     ============================================================ */
  function nextLevelIndex() {
    const save = Game.getSave();
    for (let i = 0; i <= save.unlocked && i < LEVELS.length; i++) {
      if (!(save.levels[LEVELS[i].id] && save.levels[LEVELS[i].id].completed)) return i;
    }
    return -1;
  }

  function updateTitle() {
    const save = Game.getSave();
    const next = nextLevelIndex();
    const completed = LEVELS.filter((lv) => save.levels[lv.id] && save.levels[lv.id].completed).length;
    const stars = LEVELS.reduce((acc, lv) => acc + ((save.levels[lv.id] && save.levels[lv.id].stars) || 0), 0);
    const label = next < 0 ? 'VER MAPA' : (completed > 0 ? 'CONTINUAR' : 'JUGAR');
    setText($('btn-play-label'), label);
    $('title-progress').innerHTML =
      '<span class="tp-item"><span class="tp-dot"></span>' + completed + '/' + LEVELS.length + ' HABITACIONES</span>' +
      '<span class="tp-item"><span class="tp-dot gold"></span>' + stars + '/' + (LEVELS.length * 3) + ' ESTRELLAS</span>' +
      '<span class="tp-item"><span class="tp-dot gold"></span>' + save.coins + ' MONEDAS</span>';
  }

  /* ============================================================
     PANTALLAS
     ============================================================ */
  function showScreen(name) {
    document.querySelectorAll('.screen').forEach((s) => {
      s.classList.toggle('is-active', s.id === 'screen-' + name);
    });
    appEl.dataset.screen = name;
    App.screen = name;
    if (name === 'game') {
      Game.setActive(true);
    } else {
      Game.setActive(false);
      if (name === 'title') {
        updateTitle();
        S.drawHero(heroCtx, App.titleT);
      } else if (name === 'map') {
        renderMap();
        updateCoinDisplays();
      }
    }
    try { window.scrollTo(0, 0); } catch (err) { /* nada */ }
  }

  function startLevel(index) {
    closeAllModals();
    showScreen('game');
    SFX.ensure();
    Game.startLevel(index);
  }

  /* ============================================================
     MAPA
     ============================================================ */
  function renderMap() {
    const save = Game.getSave();
    const grid = $('level-grid');
    let html = '';
    LEVELS.forEach((lv, i) => {
      const rec = save.levels[lv.id];
      const done = !!(rec && rec.completed);
      const locked = i > save.unlocked;
      const brandNew = !locked && !done && i === save.unlocked && i > 0;
      const status = locked ? 'BLOQUEADA' : (done ? 'LIMPIA' : (brandNew ? '¡NUEVA!' : 'ABIERTA'));
      const cls = 'level-card' + (locked ? ' is-locked' : '') + (done ? ' is-done' : '') + (brandNew ? ' is-new' : '');
      const stars = done ? rec.stars : 0;
      const best = done ? rec.bestTime : null;
      const aria = lv.name + ': ' + (locked ? 'bloqueada' : (done ? 'limpieza completada, ' + stars + ' estrellas' : 'abierta'));
      html +=
        '<button class="' + cls + '" type="button" data-level="' + i + '" ' + (locked ? 'aria-disabled="true"' : '') + ' aria-label="' + aria + '">' +
          '<span class="level-thumb">' +
            '<canvas width="240" height="135" aria-hidden="true"></canvas>' +
            '<span class="level-num">' + String(lv.num).padStart(2, '0') + '</span>' +
            '<span class="level-status">' + status + '</span>' +
            '<span class="level-lock" aria-hidden="true">' + LOCK_SVG + '<span>BLOQUEADA</span></span>' +
          '</span>' +
          '<span class="level-body">' +
            '<span class="level-name">' + lv.name.toUpperCase() + '</span>' +
            '<span class="level-desc">' + (locked ? 'Termina la habitación anterior para descubrir qué desastre se esconde aquí.' : lv.desc) + '</span>' +
            '<span class="level-meta">' +
              '<span class="level-stars">' + starsHTML(stars, 19) + '</span>' +
              '<span class="level-best">' + (done ? 'MEJOR ' + fmtTime(best) : 'META ' + fmtTime(lv.par)) + '</span>' +
            '</span>' +
            '<span class="level-reward"><span class="coin-icon coin-icon-small" aria-hidden="true"></span> <b>+' + lv.baseReward + '</b> base · <b>+' + lv.firstBonus + '</b> 1ª vez</span>' +
          '</span>' +
          '<span class="level-cta">' + (locked ? 'BLOQUEADA' : (done ? 'REPETIR ▶' : '¡A LIMPIAR! ▶')) + '</span>' +
        '</button>';
    });
    grid.innerHTML = html;
    grid.querySelectorAll('.level-card').forEach((card) => {
      const i = Number(card.dataset.level);
      const c = card.querySelector('canvas');
      A.drawPreview(c, LEVELS[i], card.classList.contains('is-locked'));
    });

    const completed = LEVELS.filter((lv) => {
      const rec = save.levels[lv.id];
      return rec && rec.completed;
    }).length;
    setText($('map-progress-text'), completed + ' / ' + LEVELS.length);
    $('map-progress-fill').style.width = (completed / LEVELS.length * 100) + '%';
    let sub;
    if (completed === 0) sub = 'Cada habitación guarda un desastre distinto. ¿Por cuál empezamos?';
    else if (completed < LEVELS.length) sub = 'Larguiro confía en ti. ¡Quedan ' + (LEVELS.length - completed) + ' habitaciones por relucir!';
    else sub = '¡La casa de Larguiro vuelve a brillar! Puedes repetir tus habitaciones favoritas.';
    setText($('map-subtitle'), sub);
  }

  /* ============================================================
     TIENDA
     ============================================================ */
  function renderShop() {
    const save = Game.getSave();
    setText($('shop-coins'), String(save.coins));
    let html = '';
    D.UPGRADES.forEach((u) => {
      const lvl = save.upgrades[u.id];
      const maxed = lvl >= 3;
      const cost = maxed ? 0 : u.costs[lvl];
      const afford = !maxed && save.coins >= cost;
      const nowTxt = lvl === 0 ? 'Sin mejora' : u.effect(lvl);
      const nextTxt = maxed ? '' : '→ ' + u.effect(lvl + 1);
      const btnCls = 'btn btn-buy' + (maxed ? ' is-maxed' : (afford ? '' : ' is-locked'));
      const label = maxed ? '¡AL MÁXIMO!' : (afford ? '<span class="coin-icon coin-icon-small" aria-hidden="true"></span> MEJORAR · ' + cost : 'FALTAN ' + (cost - save.coins) + ' MONEDAS');
      let pips = '';
      for (let i = 0; i < 3; i++) pips += '<span class="pip' + (i < lvl ? ' on' : '') + '"></span>';
      const fl = lvl + 1 < 3 ? ' Nv.' + (lvl + 2) : ' Nv.3';
      html +=
        '<article class="upgrade-card' + (maxed ? ' is-maxed' : '') + (App.shopBought === u.id ? ' just-bought' : '') + '" data-upgrade="' + u.id + '">' +
          '<div class="upgrade-top">' +
            '<canvas class="upgrade-icon" width="64" height="64" aria-hidden="true"></canvas>' +
            '<div class="upgrade-heading">' +
              '<h3>' + u.name.toUpperCase() + '</h3>' +
              '<p class="upgrade-tagline">' + u.tagline + '</p>' +
              '<div class="pips" aria-label="Nivel ' + lvl + ' de 3">' + pips + '</div>' +
            '</div>' +
          '</div>' +
          '<p class="upgrade-desc">' + u.desc + '</p>' +
          '<div class="upgrade-effect"><span>Ahora:</span><strong>' + nowTxt + '</strong><span class="upgrade-next">' + (maxed ? 'Nivel máximo' : '→ ' + u.effect(lvl + 1)) + '</span></div>' +
          '<button class="' + btnCls + '" type="button" data-buy="' + u.id + '"' + (maxed ? ' disabled' : '') + (!afford && !maxed ? ' aria-disabled="true"' : '') + '>' + label + '</button>' +
        '</article>';
    });
    const grid = $('shop-grid');
    grid.innerHTML = html;
    D.UPGRADES.forEach((u) => {
      const c = grid.querySelector('.upgrade-card[data-upgrade="' + u.id + '"] canvas');
      if (c) S.drawUpgradeIcon(c, u.id, 0);
    });
    App.shopBought = null;
  }

  function openShop() {
    SFX.ensure();
    openModal(modalShop);
    App.shopBought = null;
    renderShop();
    SFX.click();
    setTimeout(() => {
      const target = modalShop.querySelector('.btn-buy:not([disabled])') || $('btn-shop-close');
      if (target) { try { target.focus({ preventScroll: true }); } catch (err) { /* nada */ } }
    }, 40);
  }
  function closeShop() {
    closeModal(modalShop);
    SFX.back();
    if (App.screen === 'title') updateTitle();
  }

  function buyUpgrade(id) {
    const up = D.getUpgrade(id);
    if (!up) return;
    const save = Game.getSave();
    const lvl = save.upgrades[id];
    if (lvl >= 3) return;
    const cost = up.costs[lvl];
    if (save.coins < cost) {
      SFX.deny();
      toast('TE FALTAN ' + (cost - save.coins) + ' MONEDAS', 'bad');
      return;
    }
    save.coins -= cost;
    save.upgrades[id] += 1;
    Game.saveGame();
    Game.refreshStats();
    SFX.buy();
    App.shopBought = id;
    renderShop();
    updateCoinDisplays();
    toast('¡' + up.name.toUpperCase() + ' MEJORADO!', 'good');
    const nb = $('shop-grid').querySelector('[data-buy="' + id + '"]');
    const focusEl = nb && !nb.disabled ? nb : $('btn-shop-close');
    if (focusEl) { try { focusEl.focus({ preventScroll: true }); } catch (err) { /* nada */ } }
  }

  /* ============================================================
     AYUDA Y PAUSA
     ============================================================ */
  function openHelp() {
    SFX.ensure();
    openModal(modalHelp);
    SFX.click();
    setTimeout(() => { try { $('btn-help-ok').focus({ preventScroll: true }); } catch (err) { /* nada */ } }, 40);
  }
  function closeHelp() {
    closeModal(modalHelp);
    SFX.back();
  }

  function pauseGame() {
    if (App.screen !== 'game') return;
    if (Game.pause()) {
      openModal(modalPause);
      SFX.pause();
      setTimeout(() => { try { $('btn-resume').focus({ preventScroll: true }); } catch (err) { /* nada */ } }, 30);
    }
  }
  function resumeGame() {
    if (modalPause.hidden) return;
    closeModal(modalPause);
    Game.resume();
  }
  function quitToMap() {
    closeModal(modalPause);
    closeAllModals();
    Game.stop();
    SFX.back();
    showScreen('map');
  }

  /* ============================================================
     CALLBACKS DEL JUEGO
     ============================================================ */
  function setBubble(text, mood) {
    const bubble = $('talk-bubble');
    bubble.textContent = text;
    bubble.classList.remove('pop');
    void bubble.offsetWidth;
    bubble.classList.add('pop');
    if (mood && mood !== 'idle') {
      App.portraitMood = mood;
      App.portraitMoodUntil = performance.now() + 3200;
    } else {
      App.portraitMood = 'idle';
      App.portraitMoodUntil = 0;
    }
  }

  function applyProgress(info) {
    const pct = info.percent >= 99.999 ? 100 : Math.floor(info.percent);
    setText($('hud-percent'), pct + '%');
    setText($('obj-clean-sub'), pct + '% de 100%');
    if (App.pc.fill !== pct) {
      App.pc.fill = pct;
      $('hud-progress-fill').style.width = pct + '%';
    }
    const cleanDone = pct >= 100;
    if (App.pc.cleanDone !== cleanDone) {
      App.pc.cleanDone = cleanDone;
      const c = $('obj-clean-check');
      c.classList.toggle('done', cleanDone);
      c.textContent = cleanDone ? '✓' : '…';
    }
    setText($('obj-items-sub'), info.itemsCollected + ' / ' + info.itemsTotal);
    const itemsDone = info.itemsCollected >= info.itemsTotal;
    if (App.pc.itemsDone !== itemsDone) {
      App.pc.itemsDone = itemsDone;
      const c = $('obj-items-check');
      c.classList.toggle('done', itemsDone);
      c.textContent = itemsDone ? '✓' : '…';
    }
    const bossBox = $('boss-box');
    if (info.bossActive) {
      bossBox.hidden = false;
      const bp = Math.floor(info.bossPct + 0.001);
      setText($('boss-percent'), bp + '%');
      if (App.pc.boss !== bp) {
        App.pc.boss = bp;
        $('boss-fill').style.width = bp + '%';
      }
    } else {
      bossBox.hidden = true;
    }
  }

  App.onLevelStart = function (info) {
    const lv = info.level;
    const save = Game.getSave();
    const st = Game.getStats();
    SFX.setMuted(!!save.muted);
    updateSoundButtons();

    setText($('hud-level-num'), String(lv.num).padStart(2, '0'));
    setText($('hud-level-name'), lv.name.toUpperCase());
    setText($('hud-level-sub'), 'Habitación ' + lv.num + ' de ' + info.totalLevels);
    setText($('hud-par'), fmtTime(lv.par));
    setText($('hud-time'), '0:00');
    setText($('hud-coins'), String(save.coins));
    App.lastTimeText = '0:00';

    App.pc = { fill: -1, cleanDone: null, itemsDone: null, boss: -1 };
    applyProgress({ percent: 0, itemsCollected: 0, itemsTotal: lv.items.length, bossActive: !!lv.boss, bossPct: 0 });
    $('hud-progress-fill').style.width = '0%';
    $('boss-fill').style.width = '0%';
    $('stage-hint').classList.remove('is-hidden');

    setText($('stage-caption-tool'), 'CEPILLO · Radio ' + st.radius + ' px · Potencia x' + (st.power / B.BASE_POWER).toFixed(2));

    const kit = [
      ['Cepillo', 'Nv.' + save.upgrades.brush, '#72c05b', false],
      ['Jabón', 'Nv.' + save.upgrades.soap, '#6fd6e8', false],
      ['Robot', save.upgrades.robot > 0 ? 'Nv.' + save.upgrades.robot : '—', '#ffd166', save.upgrades.robot === 0],
      ['Propinas', 'x' + B.TIP_MULT[save.upgrades.tip].toFixed(1), '#f29e4c', false]
    ];
    $('kit-grid').innerHTML = kit.map((k) =>
      '<span class="kit-item' + (k[3] ? ' is-zero' : '') + '"><span class="kit-dot" style="--dot:' + k[2] + '"></span>' + k[0] + ' <b>' + k[1] + '</b></span>'
    ).join('');

    App.lastHintText = '';
    App.lastHintDisabled = null;
    $('btn-hint').disabled = false;
    setText($('btn-hint-label'), 'PISTA (H)');

    setBubble(lv.barks.start, 'idle');
    updateCoinDisplays();
  };

  App.onBark = function (info) {
    setBubble(info.text, info.mood);
  };

  App.onProgress = function (info) {
    applyProgress(info);
  };

  App.onCoins = function () {
    updateCoinDisplays();
    if (App.screen === 'title') updateTitle();
  };

  App.onTick = function (info) {
    const timeTxt = fmtTime(info.time);
    if (timeTxt !== App.lastTimeText) {
      App.lastTimeText = timeTxt;
      setText($('hud-time'), timeTxt);
    }
    const cd = info.hintCooldown || 0;
    const disabled = info.status !== 'playing' || cd > 0;
    const label = info.status === 'playing' && cd > 0 ? 'PISTA EN ' + Math.ceil(cd) + 's' : 'PISTA (H)';
    if (disabled !== App.lastHintDisabled) {
      App.lastHintDisabled = disabled;
      $('btn-hint').disabled = disabled;
    }
    if (label !== App.lastHintText) {
      App.lastHintText = label;
      setText($('btn-hint-label'), label);
    }
  };

  App.onToast = function (info) {
    toast(info.text, info.type);
  };

  App.onFirstScrub = function () {
    $('stage-hint').classList.add('is-hidden');
  };

  const HEADLINES = {
    salon: '¡EL SALÓN RELUCE!',
    cocina: '¡LA COCINA RELUCE!',
    bano: '¡EL BAÑO RELUCE!',
    dormitorio: '¡EL DORMITORIO RELUCE!',
    estudio: '¡EL ESTUDIO RELUCE!',
    desvan: '¡EL DESVÁN RELUCE!',
    grancaos: '¡EL GRAN CAOS SE ACABÓ!'
  };

  App.onLevelComplete = function (result) {
    const lv = LEVELS[result.index] || {};
    App.lastResult = result;
    App.pc = { fill: -1, cleanDone: null, itemsDone: null, boss: -1 };
    applyProgress({ percent: 100, itemsCollected: result.itemsCollected, itemsTotal: result.itemsTotal, bossActive: false, bossPct: 100 });

    setText($('complete-eyebrow'), result.isFinal ? '¡HAS LIMPIADO TODA LA CASA!' : 'HABITACIÓN ' + result.num + ' DE ' + LEVELS.length + ' · LIMPIA');
    setText($('complete-title'), result.isFinal ? '¡CASA IMPECABLE!' : (HEADLINES[lv.id] || '¡HABITACIÓN LIMPIA!'));
    $('complete-stars').innerHTML = starsHTML(result.stars, 46);
    setText($('complete-quote'), '— Larguiro: «' + lv.barks.complete + '»');
    setText($('result-time'), fmtTime(result.time));
    setText($('result-items'), result.itemsCollected + ' / ' + result.itemsTotal);
    setText($('result-stars'), result.stars + ' / 3');
    setText($('result-coins'), String(result.coins));

    const notes = [];
    if (result.isFinal) notes.push('¡Las ' + LEVELS.length + ' habitaciones relucen! Larguiro te nombra Leyenda del Jabón.');
    else if (result.firstClear) notes.push('Primera limpieza: +' + result.firstBonus + ' de bonus.');
    else notes.push('Repetición: 50% de monedas.');
    if (result.tipMult > 1) notes.push('Propinas x' + result.tipMult.toFixed(1) + ' incluidas.');
    if (!result.firstClear && result.newRecord) notes.push('¡Nuevo récord de tiempo!');
    if (result.stars < 3) notes.push('Para las 3 estrellas: termina en ' + fmtTime(result.par) + '.');
    setText($('result-note'), notes.join(' '));

    const nextBtn = $('btn-next');
    if (result.isFinal) {
      nextBtn.innerHTML = 'VOLVER AL MAPA';
      nextBtn.dataset.next = 'map';
    } else {
      nextBtn.innerHTML = 'SIGUIENTE HABITACIÓN <span aria-hidden="true">▶</span>';
      nextBtn.dataset.next = 'level';
    }

    openModal(modalComplete);
    setTimeout(() => { try { nextBtn.focus({ preventScroll: true }); } catch (err) { /* nada */ } }, 40);
    if (result.unlockedNext >= 0) {
      const unlockedLv = LEVELS[result.unlockedNext];
      setTimeout(() => {
        if (App.lastResult === result) toast('¡' + unlockedLv.name.toUpperCase() + ' DESBLOQUEADA!', 'good');
      }, 350);
    }
  };

  /* ============================================================
     EVENTOS
     ============================================================ */
  function bindEvents() {
    // portada
    $('btn-play').addEventListener('click', () => {
      SFX.ensure(); SFX.click();
      const next = nextLevelIndex();
      if (next >= 0) startLevel(next);
      else showScreen('map');
    });
    $('btn-title-map').addEventListener('click', () => { sfxClick(); showScreen('map'); });
    $('btn-title-shop').addEventListener('click', openShop);
    $('btn-title-help').addEventListener('click', openHelp);

    // mapa
    $('btn-map-home').addEventListener('click', () => { sfxClick(); showScreen('title'); });
    $('btn-map-shop').addEventListener('click', openShop);
    $('btn-map-help').addEventListener('click', openHelp);
    $('level-grid').addEventListener('click', (e) => {
      const card = e.target.closest('.level-card');
      if (!card) return;
      if (card.classList.contains('is-locked')) {
        SFX.ensure(); SFX.deny();
        toast('TERMINA LA HABITACIÓN ANTERIOR', 'bad');
        return;
      }
      const i = Number(card.dataset.level);
      SFX.ensure(); SFX.click();
      startLevel(i);
    });

    // juego
    $('btn-pause').addEventListener('click', pauseGame);
    $('btn-hint').addEventListener('click', () => {
      if (Game.getStatus() !== 'playing') return;
      SFX.ensure();
      const ok = Game.triggerHint();
      if (!ok && Game.getHintCooldown() > 0) SFX.deny();
    });
    $('btn-resume').addEventListener('click', resumeGame);
    $('btn-restart').addEventListener('click', () => {
      closeModal(modalPause);
      SFX.click();
      Game.startLevel(Game.getCurrentIndex());
    });
    $('btn-quit').addEventListener('click', quitToMap);

    // tienda
    $('btn-shop-close').addEventListener('click', closeShop);
    $('shop-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-buy]');
      if (!btn) return;
      SFX.ensure();
      buyUpgrade(btn.dataset.buy);
    });

    // ayuda
    $('btn-help-ok').addEventListener('click', closeHelp);
    $('btn-help-close').addEventListener('click', closeHelp);
    $('btn-reset').addEventListener('click', () => {
      const ok = window.confirm('¿Borrar todo el progreso de Larguiro? Se perderán monedas, mejoras y estrellas.');
      if (!ok) return;
      Game.resetSave();
      SFX.setMuted(false);
      updateSoundButtons();
      closeHelp();
      if (App.screen === 'title') updateTitle();
      if (App.screen === 'map') { renderMap(); updateCoinDisplays(); }
      toast('PARTIDA BORRADA. ¡A EMPEZAR DE NUEVO!', 'info');
    });

    // completado
    $('btn-next').addEventListener('click', () => {
      const r = App.lastResult;
      if (!r) return;
      SFX.click();
      closeModal(modalComplete);
      if (r.isFinal || $('btn-next').dataset.next === 'map') showScreen('map');
      else startLevel(Math.min(r.index + 1, LEVELS.length - 1));
    });
    $('btn-complete-retry').addEventListener('click', () => {
      const r = App.lastResult;
      if (!r) return;
      closeModal(modalComplete);
      SFX.click();
      startLevel(r.index);
    });
    $('btn-complete-map').addEventListener('click', () => {
      closeModal(modalComplete);
      SFX.click();
      showScreen('map');
    });
    $('btn-complete-shop').addEventListener('click', openShop);

    // sonido
    document.querySelectorAll('.sound-btn').forEach((b) => b.addEventListener('click', toggleSound));

    // fondo de modales
    modalShop.addEventListener('click', (e) => { if (e.target === modalShop) closeShop(); });
    modalHelp.addEventListener('click', (e) => { if (e.target === modalHelp) closeHelp(); });
    modalPause.addEventListener('click', (e) => { if (e.target === modalPause) resumeGame(); });
    modalComplete.addEventListener('click', (e) => { /* no se cierra al pulsar fuera */ });

    // teclado
    document.addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key;
      if (key === 'Escape') {
        if (!modalShop.hidden) { closeShop(); e.preventDefault(); return; }
        if (!modalHelp.hidden) { closeHelp(); e.preventDefault(); return; }
        if (!modalPause.hidden) { resumeGame(); e.preventDefault(); return; }
        if (!modalComplete.hidden) return;
        if (App.screen === 'game') { pauseGame(); e.preventDefault(); }
        return;
      }
      if (key === 'p' || key === 'P') {
        if (!modalShop.hidden || !modalHelp.hidden || !modalComplete.hidden) return;
        if (!modalPause.hidden) resumeGame();
        else if (App.screen === 'game') pauseGame();
        return;
      }
      if (key === 'h' || key === 'H') {
        if (App.screen === 'game' && modalPause.hidden && modalComplete.hidden && modalShop.hidden && modalHelp.hidden) {
          if (Game.getStatus() === 'playing') {
            SFX.ensure();
            const ok = Game.triggerHint();
            if (!ok && Game.getHintCooldown() > 0) SFX.deny();
          }
        }
      }
    });

    // pausa automática si se cambia de pestaña
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && App.screen === 'game' && Game.getStatus() === 'playing' &&
          modalShop.hidden && modalHelp.hidden && modalComplete.hidden) {
        pauseGame();
      }
    });
  }

  /* ============================================================
     BUCLE DE INTERFAZ (portada y retrato)
     ============================================================ */
  function uiLoop(now) {
    window.requestAnimationFrame(uiLoop);
    if (App.screen === 'title') {
      if (now - App.lastHeroAt >= 32) {
        App.lastHeroAt = now;
        App.titleT += 0.032;
        S.drawHero(heroCtx, App.titleT);
      }
    }
    if (App.screen === 'game') {
      if (now - App.lastPortraitAt >= 55) {
        App.lastPortraitAt = now;
        App.portraitT += 0.055;
        let mood = 'idle';
        if (now < App.portraitMoodUntil) mood = App.portraitMood;
        if (Game.getStatus() === 'complete') mood = 'dance';
        S.drawPortrait(portraitCtx, App.portraitT, mood);
      }
    }
  }

  /* ============================================================
     INICIALIZACIÓN
     ============================================================ */
  function init() {
    SFX.setMuted(!!Game.getSave().muted);
    updateSoundButtons();
    updateTitle();
    updateCoinDisplays();
    bindEvents();
    S.drawHero(heroCtx, 0.8);
    S.drawPortrait(portraitCtx, 0, 'idle');
    window.requestAnimationFrame(uiLoop);
  }

  init();
})();
