/* ============================================================
   Limpia la Casa de Larguiro — datos del juego
   Niveles, tipos de suciedad, objetos perdidos y mejoras.
   ============================================================ */
(function () {
  'use strict';

  const BASE = {
    W: 480,
    H: 270,
    CELL: 8,
    GW: 60,
    GH: 34,
    FLOOR_Y: 64,
    TOP_Y: 72,
    BOTTOM_Y: 256,
    LEFT_X: 12,
    RIGHT_X: 468,
    BASE_POWER: 48,
    SOAP_STEP: 0.28,
    BRUSH_STEP: 3,
    BASE_RADIUS: 14,
    ROBOT_DPS: [0, 3.0, 5.5, 8.5],
    ROBOT_SPEED: [0, 52, 62, 74],
    TIP_MULT: [1, 1.2, 1.4, 1.6],
    STAR_BONUS: 15,
    ITEM_COINS: 2
  };

  /* Tipos de suciedad: vida base (unidades de trabajo), colores y estilo */
  const DIRT_TYPES = {
    dust:   { name: 'Pelusa',      hp: 6,   kick: '#d8bd92', style: 'fluff' },
    crumbs: { name: 'Migas',       hp: 5,   kick: '#ffd166', style: 'crumbs' },
    lint:   { name: 'Pelusilla',   hp: 7,   kick: '#b8c2dc', style: 'fluff' },
    grease: { name: 'Grasa',       hp: 16,  kick: '#e0a45a', style: 'goo' },
    scum:   { name: 'Restos',      hp: 9,   kick: '#f4e6a8', style: 'fluff' },
    slime:  { name: 'Baba',        hp: 15,  kick: '#9be564', style: 'goo' },
    mold:   { name: 'Moho',        hp: 14,  kick: '#4fb39b', style: 'goo' },
    cobweb: { name: 'Telaraña',    hp: 11,  kick: '#e2e6df', style: 'web' },
    ink:    { name: 'Tinta',       hp: 18,  kick: '#a78bfa', style: 'goo' },
    boss:   { name: 'Mancha Jefe', hp: 110, kick: '#d68cff', style: 'boss' }
  };

  const ITEMS = {
    sock:  { name: 'Calcetín perdido',  coin: BASE.ITEM_COINS },
    ball:  { name: 'Pelota de tenis',   coin: BASE.ITEM_COINS },
    can:   { name: 'Lata vacía',        coin: BASE.ITEM_COINS },
    bone:  { name: 'Hueso de juguete',  coin: BASE.ITEM_COINS },
    fish:  { name: 'Espina de pescado', coin: BASE.ITEM_COINS },
    apple: { name: 'Manzana mordida',   coin: BASE.ITEM_COINS }
  };

  /* Mejoras: 3 niveles cada una */
  const UPGRADES = [
    {
      id: 'brush',
      name: 'Cepillo XL',
      icon: 'brush',
      tagline: 'Cerdas más largas',
      desc: 'Tu cepillo barre una zona más grande. Menos pasadas, más limpio.',
      effect: (lvl) => lvl === 0 ? 'Radio normal' : `Radio +${lvl * BASE.BRUSH_STEP} px`,
      costs: [30, 75, 140]
    },
    {
      id: 'soap',
      name: 'Jabón de limón',
      icon: 'soap',
      tagline: 'Más potencia por pasada',
      desc: 'Disuelve la grasa y las manchas difíciles mucho más rápido.',
      effect: (lvl) => `Potencia x${(1 + lvl * BASE.SOAP_STEP).toFixed(2)}`,
      costs: [35, 85, 150]
    },
    {
      id: 'robot',
      name: 'Limpia-bot 3000',
      icon: 'robot',
      tagline: 'Un ayudante incansable',
      desc: 'Un pequeño robot patrulla la habitación y friega solo las manchas que quedan.',
      effect: (lvl) => lvl === 0 ? 'Sin robot' : `Friega ${BASE.ROBOT_DPS[lvl]} por segundo`,
      costs: [55, 120, 200]
    },
    {
      id: 'tip',
      name: 'Tarro de propinas',
      icon: 'tip',
      tagline: 'Larguiro invita',
      desc: 'Los vecinos quedan tan impresionados que dejan más monedas al terminar.',
      effect: (lvl) => `Monedas x${BASE.TIP_MULT[lvl].toFixed(1)}`,
      costs: [40, 95, 160]
    }
  ];

  /* Niveles. Las coordenadas de los muebles coinciden con js/art.js */
  const LEVELS = [
    {
      id: 'salon',
      num: 1,
      name: 'El Salón',
      art: 'salon',
      theme: '#3f7f78',
      desc: 'Pelusas bajo el sofá y migas por todas partes.',
      par: 30,
      baseReward: 25,
      firstBonus: 15,
      dirtRatio: 0.20,
      blobs: [14, 22],
      boss: false,
      dirt: [
        { type: 'dust', weight: 0.55 },
        { type: 'crumbs', weight: 0.45 }
      ],
      items: ['sock', 'ball', 'can'],
      larguiro: { x: 88, y: 194 },
      blocked: [
        [138, 64, 170, 54],   // sofá
        [330, 62, 116, 50],   // mueble de la tele
        [186, 142, 100, 46],  // mesita
        [24, 202, 68, 54],    // butaca
        [420, 212, 48, 52]    // planta
      ],
      barks: {
        start: '¡Mi sofá desapareció bajo la pelusa! ¿Me ayudas?',
        25: '¡Ay, ya se ve la alfombra!',
        50: '¡La mitad del salón! Sigue, sigue.',
        75: '¡Casi! Mira también debajo de la mesa.',
        90: '¡Quedan unas pelusas rebeldes!',
        complete: '¡Mi salón favorito ha vuelto a brillar!',
        item: '¡Anda! ¿Dónde estaba eso?',
        hint: '¡Chispas! Ahí queda suciedad.'
      }
    },
    {
      id: 'cocina',
      num: 2,
      name: 'La Cocina',
      art: 'cocina',
      theme: '#c77b58',
      desc: 'Grasa en la encimera y migas hasta en la nevera.',
      par: 36,
      baseReward: 35,
      firstBonus: 20,
      dirtRatio: 0.22,
      blobs: [14, 24],
      boss: false,
      dirt: [
        { type: 'grease', weight: 0.45 },
        { type: 'crumbs', weight: 0.35 },
        { type: 'scum', weight: 0.20 }
      ],
      items: ['can', 'apple', 'fish'],
      larguiro: { x: 92, y: 190 },
      blocked: [
        [12, 62, 344, 46],    // encimera
        [386, 62, 68, 78],    // nevera
        [160, 156, 184, 98],  // mesa y sillas
        [412, 200, 44, 46]    // cubo de basura
      ],
      barks: {
        start: 'Aquí hubo un experimento con grasilla... ¡qué asco!',
        25: '¡Ya se ve el damero del suelo!',
        50: 'Media cocina reluce. ¡Me está entrando hambre!',
        75: '¡No te olvides de las esquinas de la nevera!',
        90: '¡Los últimos restos se resisten!',
        complete: '¡Podría cocinar aquí sin miedo!',
        item: '¡Eso lo perdí en la cena de la semana pasada!',
        hint: '¡Chispas! Ahí queda suciedad.'
      }
    },
    {
      id: 'bano',
      num: 3,
      name: 'El Baño',
      art: 'bano',
      theme: '#4f9d9a',
      desc: 'Moho, babas y alguna que otra pompa de jabón.',
      par: 42,
      baseReward: 45,
      firstBonus: 25,
      dirtRatio: 0.24,
      blobs: [12, 22],
      boss: false,
      dirt: [
        { type: 'slime', weight: 0.45 },
        { type: 'mold', weight: 0.35 },
        { type: 'scum', weight: 0.20 }
      ],
      items: ['sock', 'can', 'ball'],
      larguiro: { x: 250, y: 184 },
      blocked: [
        [18, 60, 164, 68],    // bañera
        [330, 62, 112, 50],   // lavabo
        [400, 146, 50, 58],   // inodoro
        [24, 160, 48, 52],    // cesto de ropa
        [434, 212, 36, 42]    // planta
      ],
      barks: {
        start: '¡No preguntes qué es esa sustancia verde!',
        25: '¡Adiós, babas!',
        50: '¡La mitad del baño ya reluce!',
        75: '¡Esa esquina pide más jabón!',
        90: '¡Un último achuchón al moho!',
        complete: '¡Huele a limpio! Bueno, casi.',
        item: '¡Mi peine! Digo... ¡mi calcetín!',
        hint: '¡Chispas! Ahí queda suciedad.'
      }
    },
    {
      id: 'dormitorio',
      num: 4,
      name: 'El Dormitorio',
      art: 'dormitorio',
      theme: '#6d6aa8',
      desc: 'Polvo, pelusas y calcetines desaparecidos.',
      par: 40,
      baseReward: 55,
      firstBonus: 25,
      dirtRatio: 0.25,
      blobs: [12, 22],
      boss: false,
      dirt: [
        { type: 'dust', weight: 0.45 },
        { type: 'lint', weight: 0.35 },
        { type: 'crumbs', weight: 0.20 }
      ],
      items: ['sock', 'bone', 'ball'],
      larguiro: { x: 150, y: 190 },
      blocked: [
        [204, 62, 148, 96],   // cama
        [350, 66, 48, 44],    // mesilla
        [16, 62, 86, 96],     // armario
        [24, 202, 100, 52],   // cómoda
        [392, 202, 66, 52]    // butaca
      ],
      barks: {
        start: '¡Aquí hay más calcetines que aire!',
        25: '¡Primer rincón rescatado!',
        50: '¡Ya parece una habitación y no un nido!',
        75: '¡Quita el polvo de debajo de la cama!',
        90: '¡Casi puedo dormir la siesta!',
        complete: '¡Por fin puedo tirarme en la cama!',
        item: '¡Mi calcetín de la suerte!',
        hint: '¡Chispas! Ahí queda suciedad.'
      }
    },
    {
      id: 'estudio',
      num: 5,
      name: 'El Estudio',
      art: 'estudio',
      theme: '#5a4269',
      desc: 'Tinta, café y papeles por todo el suelo.',
      par: 48,
      baseReward: 65,
      firstBonus: 30,
      dirtRatio: 0.26,
      blobs: [12, 20],
      boss: false,
      dirt: [
        { type: 'ink', weight: 0.50 },
        { type: 'grease', weight: 0.25 },
        { type: 'dust', weight: 0.25 }
      ],
      items: ['can', 'apple', 'fish'],
      larguiro: { x: 160, y: 196 },
      blocked: [
        [12, 60, 132, 54],    // estantería
        [204, 64, 164, 56],   // escritorio
        [262, 118, 46, 42],   // silla
        [22, 198, 56, 56],    // archivador
        [418, 210, 42, 46]    // planta
      ],
      barks: {
        start: '¡Mi tinta se ha vuelto loca!',
        25: '¡Ya se ve el papel!',
        50: '¡El escritorio está a la vista!',
        75: '¡Cuidado con los charcos de tinta!',
        90: '¡Los últimos borrones!',
        complete: '¡Mi obra maestra está a salvo!',
        item: '¡Mi merienda! Bueno, lo que queda de ella.',
        hint: '¡Chispas! Ahí queda suciedad.'
      }
    },
    {
      id: 'desvan',
      num: 6,
      name: 'El Desván',
      art: 'desvan',
      theme: '#7a5a3e',
      desc: 'Telarañas centenarias y polvo del bueno.',
      par: 54,
      baseReward: 75,
      firstBonus: 35,
      dirtRatio: 0.27,
      blobs: [10, 18],
      boss: false,
      dirt: [
        { type: 'cobweb', weight: 0.45 },
        { type: 'dust', weight: 0.30 },
        { type: 'mold', weight: 0.25 }
      ],
      items: ['bone', 'fish', 'sock'],
      larguiro: { x: 168, y: 226 },
      blocked: [
        [16, 64, 102, 58],    // cajas apiladas
        [28, 200, 88, 52],    // baúl
        [346, 62, 104, 92],   // armario tapado
        [392, 200, 64, 54]    // mecedora
      ],
      barks: {
        start: 'Aquí arriba vive el polvo desde hace siglos.',
        25: '¡Ya se ven las cajas!',
        50: '¡Medio desván sin telarañas!',
        75: '¡Esa telaraña gigante no se va sola!',
        90: '¡Quedan los rincones más viejos!',
        complete: '¡Ni el polvo se acordaba de este sitio!',
        item: '¡Un tesoro! Bueno, un hueso de juguete.',
        hint: '¡Chispas! Ahí queda suciedad.'
      }
    },
    {
      id: 'grancaos',
      num: 7,
      name: 'El Gran Caos',
      art: 'grancaos',
      theme: '#7b3f8f',
      desc: 'La fiesta de Larguiro acabó... ¡y hay una mancha jefe!',
      par: 62,
      baseReward: 100,
      firstBonus: 50,
      dirtRatio: 0.25,
      blobs: [12, 20],
      boss: true,
      bossBlobs: 2,
      bossSize: [10, 13],
      dirt: [
        { type: 'dust', weight: 0.18 },
        { type: 'crumbs', weight: 0.15 },
        { type: 'grease', weight: 0.18 },
        { type: 'slime', weight: 0.15 },
        { type: 'ink', weight: 0.14 },
        { type: 'cobweb', weight: 0.20 }
      ],
      items: ['ball', 'apple', 'bone'],
      larguiro: { x: 88, y: 194 },
      blocked: [
        [138, 64, 170, 54],   // sofá
        [330, 62, 116, 50],   // mueble de la tele
        [186, 142, 100, 46],  // mesita
        [24, 202, 68, 54],    // butaca
        [420, 212, 48, 52]    // planta
      ],
      barks: {
        start: '¡La fiesta fue épica... y el desastre también!',
        25: '¡La mancha jefe sigue ahí! No aflojes.',
        50: '¡Media casa de vuelta!',
        75: '¡Esa mancha morada es muy dura!',
        90: '¡Un último esfuerzo, campeón!',
        complete: '¡MI CASA ESTÁ IMPECABLE! ¡GRACIAS, GRACIAS!',
        item: '¡Oh! ¿Dónde estaba eso?',
        hint: '¡Chispas! Ahí queda suciedad.',
        bossSpot: '¡Esa mancha tiene ojos! Mírala fijamente...'
      }
    }
  ];

  function getUpgrade(id) {
    return UPGRADES.find((u) => u.id === id);
  }

  window.LarguiroData = { BASE, DIRT_TYPES, ITEMS, UPGRADES, LEVELS, getUpgrade };
})();
