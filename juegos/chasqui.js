/* El Chasqui: minijuego 2D para la web del libro
   "Atahualpa: Memoria historica a traves de recursos didacticos digitales".
   Un solo archivo, sin librerias ni recursos externos. Arte pixel dibujado por
   codigo en canvas y sonido generado con WebAudio.
   API: window.JuegoChasqui.montar(contenedor, opciones) -> { destruir() }
   opciones = { preguntas: [...], alTerminar: function (resultado) {} } */
(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constantes generales
  // ---------------------------------------------------------------------------
  var W = 480, H = 270, SUELO = 232;
  var JX = 96; // posicion horizontal fija del chasqui
  var PAL = {
    crema: '#f4ead8', papel: '#efe2c8', tierra: '#3b2416', terracota: '#c2512a',
    mostaza: '#e8a83a', turquesa: '#17807a', verde: '#4f7a3a', carbon: '#1d1612',
    cielo: '#f6c98b'
  };
  var TAMBOS = ['Quito', 'Caranqui', 'Ingapirca', 'Tumibamba', 'Cajamarca'];
  var LARGO_TRAMO = [3000, 3300, 3500, 3700, 3800];
  var GRAV = 1100, V_SALTO = -335, V_SALTO2 = -295;

  // Preguntas de respaldo si la pagina no pasa ninguna
  var PREGUNTAS_RESPALDO = [
    { pregunta: '\u00bfQu\u00e9 eran los chasquis?', opciones: ['Mensajeros que corr\u00edan por postas', 'Sacerdotes del Sol', 'Guerreros de \u00e9lite', 'Tejedores reales'], correcta: 0, explicacion: 'Los chasquis llevaban mensajes y quipus corriendo por relevos a lo largo del Qhapaq \u00d1an.', capitulo: 1, nivel: 'basico' },
    { pregunta: '\u00bfQu\u00e9 era el Qhapaq \u00d1an?', opciones: ['Un templo', 'La red de caminos inca', 'Un r\u00edo sagrado', 'Una fortaleza'], correcta: 1, explicacion: 'El Qhapaq \u00d1an fue la gran red de caminos que un\u00eda el Tahuantinsuyo.', capitulo: 1, nivel: 'basico' }
  ];

  // ---------------------------------------------------------------------------
  // Utilidades
  // ---------------------------------------------------------------------------
  function lienzo(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    return { c: c, x: x, w: w, h: h };
  }
  function hexRgb(h) {
    h = h.replace('#', '');
    return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
  }
  function mezclar(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function css(c, a) {
    var r = Math.round(c[0]), g = Math.round(c[1]), b = Math.round(c[2]);
    return a === undefined ? 'rgb(' + r + ',' + g + ',' + b + ')' : 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function azar(a, b) { return a + Math.random() * (b - a); }
  function elegir(lista) { return lista[Math.floor(Math.random() * lista.length)]; }
  function barajar(l) {
    l = l.slice();
    for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = l[i]; l[i] = l[j]; l[j] = t; }
    return l;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function limitar(v, a, b) { return v < a ? a : (v > b ? b : v); }

  // Dibujo de pixeles en un lienzo chico
  function Pix(w, h) {
    var l = lienzo(w, h);
    var o = {
      l: l, c: l.c,
      p: function (x, y, col) { l.x.fillStyle = col; l.x.fillRect(Math.round(x), Math.round(y), 1, 1); },
      r: function (x, y, ww, hh, col) { l.x.fillStyle = col; l.x.fillRect(Math.round(x), Math.round(y), ww, hh); },
      linea: function (x0, y0, x1, y1, col, g) {
        x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
        g = g || 1;
        var dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy;
        l.x.fillStyle = col;
        for (;;) {
          l.x.fillRect(x0, y0, g, g);
          if (x0 === x1 && y0 === y1) break;
          var e2 = 2 * e;
          if (e2 >= dy) { e += dy; x0 += sx; }
          if (e2 <= dx) { e += dx; y0 += sy; }
        }
      }
    };
    return o;
  }
  // Contorno oscuro de 1 pixel alrededor de lo pintado (look pixel art)
  function contorno(l, col) {
    var d = l.x.getImageData(0, 0, l.w, l.h), a = d.data, w = l.w, h = l.h;
    var rgb = hexRgb(col || PAL.carbon), marcar = [];
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var i = (y * w + x) * 4;
        if (a[i + 3] > 0) continue;
        var vec = (x > 0 && a[i - 1] > 0) || (x < w - 1 && a[i + 7] > 0) ||
          (y > 0 && a[i - w * 4 + 3] > 0) || (y < h - 1 && a[i + w * 4 + 3] > 0);
        if (vec) marcar.push(i);
      }
    }
    for (var k = 0; k < marcar.length; k++) {
      var j = marcar[k]; a[j] = rgb[0]; a[j + 1] = rgb[1]; a[j + 2] = rgb[2]; a[j + 3] = 255;
    }
    l.x.putImageData(d, 0, 0);
    return l;
  }
  // Sprite desde una matriz de letras
  function deMatriz(filas, colores, sinBorde) {
    var w = filas[0].length + 2, h = filas.length + 2, s = Pix(w, h);
    for (var y = 0; y < filas.length; y++) {
      for (var x = 0; x < filas[y].length; x++) {
        var ch = filas[y].charAt(x);
        if (colores[ch]) s.p(x + 1, y + 1, colores[ch]);
      }
    }
    if (!sinBorde) contorno(s.l);
    return s.c;
  }

  // ---------------------------------------------------------------------------
  // Fuente pixel 5x7
  // ---------------------------------------------------------------------------
  var FUENTE = {
    'A': ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    'B': ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
    'C': ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
    'D': ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
    'E': ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
    'F': ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
    'G': ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
    'H': ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    'I': ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
    'J': ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
    'K': ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
    'L': ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
    'M': ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
    'N': ['#...#', '#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#'],
    '\u00d1': ['.##.#', '#..#.', '#...#', '##..#', '#.#.#', '#..##', '#...#'],
    'O': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    'P': ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
    'Q': ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
    'R': ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
    'S': ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
    'T': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
    'U': ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    'V': ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
    'W': ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.'],
    'X': ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
    'Y': ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
    'Z': ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
    '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
    '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
    '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
    '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
    '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
    '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
    '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
    '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
    '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
    '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
    '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
    '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
    '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
    '\u00a1': ['..#..', '.....', '..#..', '..#..', '..#..', '..#..', '..#..'],
    '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
    '.': ['.....', '.....', '.....', '.....', '.....', '.....', '..#..'],
    ',': ['.....', '.....', '.....', '.....', '.....', '..#..', '.#...'],
    ':': ['.....', '..#..', '.....', '.....', '.....', '..#..', '.....'],
    '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
    ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....']
  };
  var QUITAR_TILDE = { '\u00c1': 'A', '\u00c9': 'E', '\u00cd': 'I', '\u00d3': 'O', '\u00da': 'U', '\u00dc': 'U' };
  function anchoTexto(s, e) { return s.length * 6 * e - e; }
  function pintarTexto(ctx, s, x, y, col, e) {
    ctx.fillStyle = col;
    for (var i = 0; i < s.length; i++) {
      var g = FUENTE[s.charAt(i)] || FUENTE['?'];
      for (var fy = 0; fy < 7; fy++) {
        var fila = g[fy];
        for (var fx = 0; fx < 5; fx++) {
          if (fila.charCodeAt(fx) === 35) ctx.fillRect(x + (i * 6 + fx) * e, y + fy * e, e, e);
        }
      }
    }
  }
  function texto(ctx, s, x, y, col, e, alin, borde) {
    e = e || 1;
    s = String(s).toUpperCase().replace(/[\u00c1\u00c9\u00cd\u00d3\u00da\u00dc]/g, function (c) { return QUITAR_TILDE[c]; });
    var w = anchoTexto(s, e);
    x = Math.round(alin === 'centro' ? x - w / 2 : (alin === 'der' ? x - w : x));
    y = Math.round(y);
    if (borde) {
      pintarTexto(ctx, s, x - e, y, borde, e); pintarTexto(ctx, s, x + e, y, borde, e);
      pintarTexto(ctx, s, x, y - e, borde, e); pintarTexto(ctx, s, x, y + e, borde, e);
      pintarTexto(ctx, s, x + e, y + e, borde, e);
    }
    pintarTexto(ctx, s, x, y, col, e);
    return w;
  }

  // ---------------------------------------------------------------------------
  // Sprites del chasqui (dibujados por codigo, con contorno)
  // ---------------------------------------------------------------------------
  var COL = {
    piel: '#b5713f', pielS: '#8a4f2b', tunica: PAL.terracota, tunicaS: '#963b1c',
    sandalia: '#5a3a22', cuerda1: PAL.turquesa, cuerda2: PAL.mostaza, cuerda3: '#e9d9b8'
  };
  var POSES = {
    c0: { D: [[2, 4], [5, 7]], T: [[-2, 3], [-5, 6]], bD: [[-2, 3], [-4, 1]], bT: [[2, 3], [5, 2]], bob: 0, ola: 0 },
    c1: { D: [[0, 4], [-1, 7]], T: [[2, 2], [-1, 4]], bD: [[-1, 4], [1, 6]], bT: [[0, 4], [2, 6]], bob: -1, ola: 1 },
    c2: { D: [[-2, 3], [-5, 6]], T: [[2, 4], [5, 7]], bD: [[2, 3], [5, 2]], bT: [[-2, 3], [-4, 1]], bob: 0, ola: 2 },
    c3: { D: [[2, 2], [-1, 4]], T: [[0, 4], [-1, 7]], bD: [[0, 4], [2, 6]], bT: [[-1, 4], [1, 6]], bob: -1, ola: 1 },
    salto: { D: [[3, 1], [2, 5]], T: [[-1, 4], [-4, 6]], bD: [[2, -2], [4, -5]], bT: [[-2, 2], [-4, 0]], bob: 0, ola: 2 },
    cae: { D: [[2, 4], [3, 7]], T: [[-1, 4], [-3, 6]], bD: [[3, -1], [5, -3]], bT: [[-3, 0], [-5, -2]], bob: 0, ola: 0 },
    golpe: { D: [[3, 3], [6, 5]], T: [[1, 4], [2, 7]], bD: [[-1, -3], [-2, -6]], bT: [[2, -3], [3, -6]], bob: 0, ola: 1, inclina: -1, ojo: 'x' },
    quieto: { D: [[1, 4], [1, 7]], T: [[-1, 4], [-1, 7]], bD: [[0, 4], [1, 7]], bT: [[-1, 4], [-1, 7]], bob: 0, ola: 0 },
    fiesta: { D: [[1, 4], [1, 7]], T: [[-1, 4], [-1, 7]], bD: [[1, -3], [2, -7]], bT: [[-1, -3], [-2, -7]], bob: -1, ola: 2 }
  };
  function hacerChasqui(pose) {
    var s = Pix(26, 30);
    var b = pose.bob || 0, n = pose.inclina || 0;
    var hipD = [13, 19], hipT = [11, 19], homD = [13 + n, 12 + b], homT = [11 + n, 12 + b];
    function miembro(base, m, col) {
      var r = [base[0] + m[0][0], base[1] + m[0][1]], p = [base[0] + m[1][0], base[1] + m[1][1]];
      s.linea(base[0], base[1], r[0], r[1], col, 2);
      s.linea(r[0], r[1], p[0], p[1], col, 2);
      return p;
    }
    function pierna(base, m, col) {
      var p = miembro(base, m, col);
      s.r(p[0] - 1, p[1] + 1, 4, 1, COL.sandalia); // sandalia (usuta)
    }
    // brazo y pierna de atras
    miembro(homT, pose.bT, COL.pielS);
    pierna(hipT, pose.T, COL.pielS);
    // cuerdas del quipu que cuelgan de la espalda
    var ola = pose.ola || 0;
    var cs = [COL.cuerda1, COL.cuerda2, COL.cuerda3];
    for (var k = 0; k < 3; k++) {
      var cx = 6 + n + k, top = 15 + b;
      for (var yy = 0; yy < 5 + (k % 2); yy++) {
        var desv = (yy > 2) ? ((ola + k) % 3 === 0 ? -1 : 0) : 0;
        s.p(cx + desv - (yy > 3 ? 1 : 0), top + yy, yy === 2 || yy === 4 ? PAL.carbon : cs[k]);
      }
    }
    // tunica (unku) con franja de tocapus
    s.r(9 + n, 11 + b, 7, 9, COL.tunica);
    s.r(9 + n, 11 + b, 1, 9, COL.tunicaS);
    for (var tx = 0; tx < 7; tx++) {
      s.p(9 + n + tx, 15 + b, tx % 2 ? PAL.mostaza : PAL.crema);
      s.p(9 + n + tx, 16 + b, tx % 2 ? PAL.crema : PAL.mostaza);
    }
    s.r(9 + n, 19 + b, 7, 1, COL.tunicaS);
    // atado del quipu en la espalda
    s.r(6 + n, 11 + b, 3, 4, PAL.crema);
    s.r(6 + n, 12 + b, 3, 1, PAL.mostaza);
    s.r(6 + n, 14 + b, 3, 1, PAL.turquesa);
    // cuello y cabeza
    s.r(12 + n, 10 + b, 2, 1, COL.pielS);
    s.r(9 + n, 3 + b, 6, 7, PAL.carbon);     // pelo
    s.r(10 + n, 2 + b, 5, 1, PAL.carbon);
    s.r(12 + n, 5 + b, 4, 5, COL.piel);      // cara
    s.p(16 + n, 7 + b, COL.piel);            // nariz
    s.p(12 + n, 6 + b, COL.pielS);           // oreja
    s.r(9 + n, 4 + b, 7, 1, PAL.turquesa);   // llauto (cinta)
    s.p(15 + n, 4 + b, PAL.mostaza);
    // cinta que flamea atras
    var cy = 4 + b;
    s.p(8 + n, cy, PAL.mostaza);
    s.p(7 + n, cy + (ola === 1 ? 0 : 1), PAL.mostaza);
    s.p(6 + n, cy + (ola === 2 ? 0 : 1), PAL.mostaza);
    s.p(5 + n, cy + (ola === 0 ? 1 : 0), PAL.terracota);
    // ojo y boca
    if (pose.ojo === 'x') { s.p(14 + n, 6 + b, PAL.carbon); s.p(15 + n, 7 + b, PAL.carbon); s.p(15 + n, 5 + b, PAL.carbon); }
    else s.p(14 + n, 6 + b, PAL.carbon);
    s.p(14 + n, 8 + b, COL.pielS);
    // pierna y brazo de adelante
    pierna(hipD, pose.D, COL.piel);
    miembro(homD, pose.bD, COL.piel);
    contorno(s.l);
    return s.c;
  }

  // ---------------------------------------------------------------------------
  // Sprites de objetos
  // ---------------------------------------------------------------------------
  function hacerRoca(w, h, semilla) {
    var s = Pix(w + 2, h + 2), cx = w / 2, cy = h * 0.62, rx = w / 2, ry = h * 0.62;
    var rnd = semilla;
    function r01() { rnd = (rnd * 9301 + 49297) % 233280; return rnd / 233280; }
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
        if (y >= h * 0.62) ny = ny * 0.45;
        var dd = nx * nx + ny * ny + (r01() - 0.5) * 0.12;
        if (dd > 1) continue;
        var luz = -nx * 0.55 - ny * 0.85;
        var col = luz > 0.45 ? '#c2b196' : (luz > -0.15 ? '#958571' : '#665848');
        if (r01() < 0.05) col = '#5a4c3e';
        s.p(x + 1, y + 1, col);
      }
    }
    // musgo arriba
    for (var m = 0; m < w / 3; m++) {
      var mx = Math.floor(cx - rx * 0.4 + r01() * rx * 0.6);
      for (var my = 0; my < h; my++) {
        var d = s.l.x.getImageData(mx + 1, my + 1, 1, 1).data;
        if (d[3] > 0) { s.p(mx + 1, my + 1, '#6e8f45'); break; }
      }
    }
    contorno(s.l);
    return s.c;
  }
  function hacerTronco() {
    var s = Pix(30, 13);
    s.r(2, 2, 24, 9, '#7a4a2a');
    s.r(2, 2, 24, 2, '#9a6438');
    s.r(2, 9, 24, 2, '#5a341c');
    for (var i = 0; i < 6; i++) s.r(4 + i * 4, 5 + (i % 2), 3, 1, '#5a341c');
    // corte del tronco a la derecha (anillos)
    s.r(25, 2, 3, 9, '#d6b07a');
    s.r(26, 1, 2, 11, '#d6b07a');
    s.r(26, 4, 2, 5, '#a8773f');
    s.p(26, 6, '#7a4a2a');
    // rama
    s.r(10, 0, 2, 2, '#7a4a2a'); s.p(12, 0, '#4f7a3a'); s.p(13, 0, '#6e8f45');
    contorno(s.l);
    return s.c;
  }
  function hacerNudo(cuerda) {
    return deMatriz([
      '..c..',
      '..c..',
      '..c..',
      '.mmm.',
      'mmlmm',
      'mmmmm',
      '.mmm.',
      '..c..',
      '.c.c.',
      '.c.c.'
    ], { c: cuerda, m: PAL.mostaza, l: '#fff3d6' });
  }
  function hacerPluma() {
    return deMatriz([
      '....tt.',
      '...ttt.',
      '..tvtt.',
      '..tvt..',
      '.ttvt..',
      '.tvmt..',
      '.tvm...',
      '.mvm...',
      '.mv....',
      '.rr....',
      '.r.....',
      'r......'
    ], { t: PAL.turquesa, v: '#5bb3a6', m: PAL.mostaza, r: PAL.terracota });
  }
  var MAT_CORAZON = ['.##.##.', '#l#####', '#######', '.#####.', '..###..', '...#...'];
  function hacerCorazon(lleno) {
    return deMatriz(MAT_CORAZON, lleno ? { '#': PAL.terracota, l: '#f2a07a' } : { '#': '#5a4436', l: '#5a4436' });
  }
  function hacerLlama(paso, variante) {
    var c = variante === 1 ? '#9a6a42' : PAL.crema, s = variante === 1 ? '#7a4f30' : '#d8c7a6';
    var patas = paso ? ['..c..c..c..c.', '..c..c..c..c.', '..s..s..s..s.'] : ['..c.c...c.c..', '..c.c...c.c..', '..s.s...s.s..'];
    var f = [
      '........t.t..',
      '........c.c..',
      '........cccc.',
      '........ccecc',
      '........cccss',
      '........ccc..',
      '........ccc..',
      '........ccc..',
      '.c.ccmtmtccc.',
      '.ccccmtmtccc.',
      '..ccccccccs..',
      '..sccccccss..'
    ].concat(patas);
    return deMatriz(f, { c: c, s: s, e: PAL.carbon, t: PAL.terracota, m: PAL.mostaza });
  }
  function hacerCondor(f) {
    var a = f ? ['...........', 'kkk.....kkk', '.kkkkkkkkk.', '...kkkk....', '....k......'] :
      ['kk.......kk', '.kk.....kk.', '..kkkkkkk..', '...kkkk....', '....k......'];
    return deMatriz(a, { k: '#2a211b', w: PAL.crema }, true);
  }
  function hacerNube(tam) {
    var w = 30 + tam * 14, h = 12 + tam * 3, s = Pix(w, h);
    var bolas = [[0.25, 0.65, 0.3], [0.45, 0.45, 0.4], [0.68, 0.55, 0.32], [0.85, 0.7, 0.22]];
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var dentro = false, sombra = false;
        for (var i = 0; i < bolas.length; i++) {
          var dx = (x / w - bolas[i][0]) * w, dy = (y / h - bolas[i][1]) * h, r = bolas[i][2] * h * 1.1;
          if (dx * dx + dy * dy * 2.2 < r * r) dentro = true;
        }
        if (y > h * 0.78) dentro = dentro && y < h - 1;
        if (dentro) { sombra = y > h * 0.66; s.p(x, y, sombra ? '#ead8c0' : '#fbf3e6'); }
      }
    }
    return s.c;
  }
  function hacerTambo() {
    var s = Pix(88, 64), x0 = 8, x1 = 80, yTecho = 24;
    // muro de piedra
    s.r(x0, yTecho, x1 - x0, 64 - yTecho, '#b9a385');
    var filas = 0;
    for (var y = yTecho + 2; y < 64; y += 6) {
      var x = x0 + (filas % 2 ? -4 : 0), anchos = [10, 13, 9, 12, 11, 14, 8];
      for (var k = 0; x < x1; k++) {
        var aw = anchos[(k + filas) % anchos.length];
        var xa = Math.max(x, x0), xb = Math.min(x + aw, x1);
        if (xb > xa) {
          s.r(xa, y, xb - xa, 1, '#d6c4a2');
          s.r(xb - 1, y, 1, 6, '#8d7a60');
        }
        x += aw;
      }
      s.r(x0, y + 5, x1 - x0, 1, '#8d7a60');
      filas++;
    }
    // puerta trapezoidal
    function trapecio(cx, yb, ab, at, alto, col, col2) {
      for (var i = 0; i < alto; i++) {
        var t = i / (alto - 1), a = Math.round(ab + (at - ab) * t);
        s.r(cx - Math.floor(a / 2), yb - i, a, 1, i === alto - 1 ? col2 : col);
      }
    }
    trapecio(44, 63, 16, 10, 26, '#2a1b12', '#1d1612');
    s.r(36, 37, 16, 2, '#7a6650'); // dintel
    trapecio(22, 50, 9, 6, 13, '#4a3020', '#3b2416');
    trapecio(66, 50, 9, 6, 13, '#4a3020', '#3b2416');
    // techo de ichu (paja)
    for (var ty = 0; ty < yTecho + 2; ty++) {
      var t2 = ty / (yTecho + 1), izq = Math.round(18 - 18 * t2), der = Math.round(70 + 18 * t2);
      for (var tx = izq; tx < der; tx++) {
        var col = ((tx * 7 + ty * 3) % 5 === 0) ? '#b37a26' : (((tx + ty) % 7 === 0) ? '#f0c060' : '#d99a35');
        s.p(tx, ty + 1, col);
      }
    }
    for (var fx = 0; fx < 88; fx += 2) s.p(fx, yTecho + 2 + (fx % 4 === 0 ? 1 : 0), '#b37a26');
    s.r(16, 1, 56, 1, '#b37a26');
    contorno(s.l);
    return s.c;
  }
  function hacerMedalla(tipo) {
    var col = {
      oro: ['#f6d36b', '#e8a83a', '#a8701c'],
      plata: ['#f1f2f4', '#c3c8cf', '#7f8791'],
      bronce: ['#eaa874', '#c27a44', '#7f4a24'],
      ninguna: ['#d8cbb2', '#a8987c', '#6e624f']
    }[tipo];
    var s = Pix(34, 42);
    // cinta
    for (var y = 0; y < 14; y++) {
      s.r(9 + Math.floor(y / 3), y + 1, 5, 1, PAL.turquesa);
      s.r(20 - Math.floor(y / 3), y + 1, 5, 1, PAL.terracota);
    }
    // disco
    var cx = 17, cy = 26, r = 12;
    for (var yy = -r; yy <= r; yy++) {
      for (var xx = -r; xx <= r; xx++) {
        var d = xx * xx + yy * yy;
        if (d > r * r) continue;
        var c = d > (r - 2) * (r - 2) ? col[2] : ((xx + yy < -4) ? col[0] : col[1]);
        s.p(cx + xx, cy + yy, c);
      }
    }
    // Inti (sol) en el centro
    for (var a = 0; a < 8; a++) {
      var an = a * Math.PI / 4;
      s.p(cx + Math.round(Math.cos(an) * 6), cy + Math.round(Math.sin(an) * 6), col[2]);
      s.p(cx + Math.round(Math.cos(an) * 8), cy + Math.round(Math.sin(an) * 8), col[2]);
      s.p(cx + Math.round(Math.cos(an) * 7), cy + Math.round(Math.sin(an) * 7), col[2]);
    }
    for (var y2 = -4; y2 <= 4; y2++) for (var x2 = -4; x2 <= 4; x2++) if (x2 * x2 + y2 * y2 <= 17) s.p(cx + x2, cy + y2, col[0]);
    s.p(cx - 2, cy - 1, col[2]); s.p(cx + 2, cy - 1, col[2]); s.r(cx - 1, cy + 2, 3, 1, col[2]);
    contorno(s.l);
    return s.c;
  }

  // ---------------------------------------------------------------------------
  // Capas de fondo (se dibujan una vez, se repiten cada 960 px)
  // ---------------------------------------------------------------------------
  var TW = 960;
  function periodo(x, n, fase) { return Math.sin(2 * Math.PI * x * n / TW + (fase || 0)); }
  function hacerVolcanes() {
    var h = 150, s = Pix(TW, h);
    var conos = [[150, 112, 120], [520, 138, 160], [810, 96, 110]];
    for (var x = 0; x < TW; x++) {
      var alt = 34 + 8 * periodo(x, 3, 0.4) + 5 * periodo(x, 9, 1.3) + 2 * periodo(x, 23, 0.2), lado = 0, cono = -1;
      for (var i = 0; i < conos.length; i++) {
        var dx = x - conos[i][0];
        if (dx > TW / 2) dx -= TW; if (dx < -TW / 2) dx += TW;
        var d = Math.abs(dx) / conos[i][2];
        if (d < 1) {
          var a = conos[i][1] * Math.pow(1 - d, 1.25) + (d < 0.08 ? -2 : 0);
          if (a > alt) { alt = a; lado = dx; cono = i; }
        }
      }
      var top = Math.round(h - alt);
      for (var y = top; y < h; y++) {
        var col = lado > 0 ? '#6f6486' : '#84799a';
        if (cono < 0) col = '#7a6f90';
        if (cono >= 0) {
          var nieve = conos[cono][1] * 0.24 + 3 * periodo(x, 37, cono) + 2 * periodo(x, 61);
          if (y - top < nieve && h - y > conos[cono][1] * 0.55) col = lado > 0 ? '#d9d2df' : PAL.crema;
        }
        s.p(x, y, col);
      }
    }
    return s.c;
  }
  function hacerTerrazas() {
    var h = 110, s = Pix(TW, h);
    for (var x = 0; x < TW; x++) {
      var alt = 64 + 18 * periodo(x, 2, 0.5) + 11 * periodo(x, 5, 2) + 5 * periodo(x, 13, 1);
      var terraza = periodo(x, 3, 1.1) > 0.05;
      if (terraza) alt = Math.floor(alt / 6) * 6;
      var top = Math.round(h - alt);
      for (var y = top; y < h; y++) {
        var col = '#5b8442';
        if (terraza) {
          var paso = (y - top) % 6;
          col = paso === 0 ? '#8fb05c' : (paso === 5 ? '#3f6330' : '#6a9449');
          if (((y - top) >> 3) % 3 === 2 && paso > 0 && paso < 5) col = '#9a8a4a'; // terraza en barbecho
        } else {
          col = ((x * 13 + y * 7) % 17 === 0) ? '#4a6f37' : '#5b8442';
          if (y - top < 2) col = '#6f9a50';
        }
        s.p(x, y, col);
      }
    }
    return s.c;
  }
  function hacerColinas() {
    var h = 60, s = Pix(TW, h);
    for (var x = 0; x < TW; x++) {
      var alt = 24 + 7 * periodo(x, 4, 0.3) + 4 * periodo(x, 9, 2.2);
      var top = Math.round(h - alt);
      for (var y = top; y < h; y++) {
        var col = (y - top < 2) ? '#a7a85a' : (((x * 5 + y * 11) % 23 === 0) ? '#7b8a3f' : '#8f9a4c');
        s.p(x, y, col);
      }
      // ichu (paja) en penachos
      if (x % 23 === 0 || x % 37 === 5) {
        s.p(x, top - 1, '#d9a845'); s.p(x - 1, top - 2, '#e8b858'); s.p(x + 1, top - 2, '#e8b858'); s.p(x, top - 3, '#e8b858');
      }
    }
    return s.c;
  }
  function hacerSuelo() {
    var w = 96, h = H - SUELO, s = Pix(w, h);
    // superficie del camino
    s.r(0, 0, w, 3, '#dcc69c');
    s.r(0, 0, w, 1, '#efe0bd');
    // muro de contencion: dos hiladas de piedra
    var anchos = [[12, 14, 10, 16, 12, 14, 18], [9, 15, 13, 11, 16, 12, 20]];
    for (var f = 0; f < 2; f++) {
      var x = 0, y = 3 + f * 5;
      for (var k = 0; k < anchos[f].length; k++) {
        var aw = anchos[f][k];
        s.r(x, y, aw, 5, k % 2 ? '#b49b74' : '#c2a983');
        s.r(x, y, aw, 1, '#d6c19b');
        s.r(x + aw - 1, y, 1, 5, '#7d6646');
        s.r(x, y + 4, aw, 1, '#8d7553');
        x += aw;
      }
    }
    // tierra
    for (var yy = 13; yy < h; yy++) {
      for (var xx = 0; xx < w; xx++) {
        var c = yy < 15 ? '#4a2f1c' : '#5c3b23';
        if ((xx * 31 + yy * 17) % 41 === 0) c = '#7a5236';
        if ((xx * 7 + yy * 29) % 53 === 0) c = '#3b2416';
        if (yy > h - 6) c = '#4a2f1c';
        s.p(xx, yy, c);
      }
    }
    return s.c;
  }

  // ---------------------------------------------------------------------------
  // Sonido (WebAudio, chiptune)
  // ---------------------------------------------------------------------------
  function Sonido() {
    this.ctx = null; this.sonando = false; this.paso = 0; this.prox = 0; this.ruidoBuf = null;
    try { this.mudo = window.localStorage.getItem('ch-mudo') === '1'; } catch (e) { this.mudo = false; }
  }
  Sonido.prototype.iniciar = function () {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { this.ctx = null; return; }
    var c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = this.mudo ? 0 : 0.5; this.master.connect(c.destination);
    this.musica = c.createGain(); this.musica.gain.value = 0.3; this.musica.connect(this.master);
    this.efectos = c.createGain(); this.efectos.gain.value = 0.75; this.efectos.connect(this.master);
    var n = c.sampleRate, b = c.createBuffer(1, n, n), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.ruidoBuf = b;
  };
  Sonido.prototype.alternar = function () {
    this.mudo = !this.mudo;
    try { window.localStorage.setItem('ch-mudo', this.mudo ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
    if (this.master) this.master.gain.setTargetAtTime(this.mudo ? 0 : 0.5, this.ctx.currentTime, 0.02);
    return this.mudo;
  };
  Sonido.prototype.nota = function (f, ini, dur, tipo, vol, destino, fFin) {
    if (!this.ctx) return;
    var c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = tipo || 'square';
    o.frequency.setValueAtTime(f, ini);
    if (fFin) o.frequency.exponentialRampToValueAtTime(fFin, ini + dur);
    g.gain.setValueAtTime(0.0001, ini);
    g.gain.linearRampToValueAtTime(vol, ini + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, ini + dur);
    o.connect(g); g.connect(destino || this.efectos);
    o.start(ini); o.stop(ini + dur + 0.03);
  };
  Sonido.prototype.ruido = function (ini, dur, vol, frec, tipoFiltro, destino) {
    if (!this.ctx || !this.ruidoBuf) return;
    var c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.ruidoBuf;
    f.type = tipoFiltro || 'bandpass'; f.frequency.value = frec || 1000;
    g.gain.setValueAtTime(vol, ini);
    g.gain.exponentialRampToValueAtTime(0.0001, ini + dur);
    s.connect(f); f.connect(g); g.connect(destino || this.efectos);
    s.start(ini, Math.random() * 0.5); s.stop(ini + dur + 0.02);
  };
  Sonido.prototype.efecto = function (nombre) {
    if (!this.ctx || this.mudo) return;
    var t = this.ctx.currentTime + 0.005, self = this;
    var arp = function (notas, paso, tipo, vol) {
      for (var i = 0; i < notas.length; i++) self.nota(notas[i], t + i * paso, paso * 1.6, tipo || 'square', vol || 0.11);
    };
    switch (nombre) {
      case 'salto': this.nota(300, t, 0.14, 'square', 0.1, null, 620); break;
      case 'salto2': this.nota(480, t, 0.14, 'square', 0.09, null, 980); break;
      case 'nudo': this.nota(1318, t, 0.06, 'square', 0.07); this.nota(1975, t + 0.055, 0.09, 'square', 0.07); break;
      case 'pluma': arp([988, 1318, 1568, 1975], 0.05, 'triangle', 0.16); break;
      case 'golpe':
        this.ruido(t, 0.25, 0.35, 700, 'lowpass');
        this.nota(180, t, 0.3, 'sawtooth', 0.12, null, 55); break;
      case 'piedra': this.ruido(t, 0.22, 0.4, 260, 'lowpass'); break;
      case 'rompe': this.ruido(t, 0.18, 0.3, 1600, 'bandpass'); this.nota(220, t, 0.12, 'square', 0.06, null, 110); break;
      case 'tambo': arp([523, 659, 784, 1046], 0.09, 'square', 0.09); break;
      case 'bien': arp([659, 784, 988, 1318], 0.08, 'square', 0.1); this.nota(1318, t + 0.32, 0.35, 'triangle', 0.12); break;
      case 'mal': this.nota(392, t, 0.18, 'square', 0.09); this.nota(330, t + 0.17, 0.18, 'square', 0.09); this.nota(262, t + 0.34, 0.35, 'triangle', 0.12); break;
      case 'turbo': this.nota(220, t, 0.5, 'sawtooth', 0.07, null, 880); break;
      case 'final': arp([523, 659, 784, 1046, 784, 1046, 1318], 0.12, 'square', 0.1); break;
      case 'perder': arp([440, 392, 330, 262, 196], 0.14, 'triangle', 0.14); break;
      case 'clic': this.nota(880, t, 0.05, 'square', 0.05); break;
    }
  };
  // Melodia pentatonica (aire de huayno): semitonos sobre La 440
  var MELODIA = [
    12, null, 12, 15, 17, 15, 12, null, 10, null, 10, 12, 15, 12, 10, 7,
    12, null, 12, 15, 17, 19, 17, 15, 12, 10, 7, 10, 12, null, null, null,
    7, null, 7, 10, 12, 10, 7, 5, 3, null, 3, 5, 7, 5, 3, 0,
    5, null, 5, 7, 10, 12, 10, 7, 5, 3, 0, 3, 0, null, null, null
  ];
  var BAJO = [0, 0, -2, 0, 3, -2, -5, 0];
  Sonido.prototype.empezarMusica = function () {
    if (!this.ctx || this.sonando) return;
    this.sonando = true; this.paso = 0; this.prox = this.ctx.currentTime + 0.08;
  };
  Sonido.prototype.pararMusica = function () { this.sonando = false; };
  Sonido.prototype.programar = function () {
    if (!this.ctx || !this.sonando || this.mudo) return;
    var c = this.ctx, dur = 0.19;
    if (this.prox < c.currentTime - 0.1) this.prox = c.currentTime + 0.05;
    while (this.prox < c.currentTime + 0.18) {
      var p = this.paso % 64, t = this.prox;
      var m = MELODIA[p];
      if (m !== null) this.nota(440 * Math.pow(2, m / 12), t, dur * 0.9, 'square', 0.07, this.musica);
      var raiz = BAJO[Math.floor(p / 8)], paso8 = p % 8;
      if (paso8 % 2 === 0) {
        var bn = raiz + (paso8 === 2 || paso8 === 6 ? 7 : 0);
        this.nota(110 * Math.pow(2, bn / 12), t, dur * 1.6, 'triangle', 0.2, this.musica);
      }
      if (paso8 === 0 || paso8 === 4) this.nota(120, t, 0.12, 'sine', 0.35, this.musica, 45);
      if (paso8 === 3 || paso8 === 7 || paso8 === 5) this.ruido(t, 0.05, 0.12, 6000, 'highpass', this.musica);
      this.prox += dur; this.paso++;
    }
  };
  Sonido.prototype.cerrar = function () {
    this.sonando = false;
    if (this.ctx && this.ctx.close) { try { this.ctx.close(); } catch (e) { /* nada */ } }
    this.ctx = null;
  };

  // ---------------------------------------------------------------------------
  // Estilos (inyectados una sola vez, todo con prefijo ch-)
  // ---------------------------------------------------------------------------
  var CSS = [
    '.ch-raiz{position:relative;width:100%;font-family:"Bricolage Grotesque",system-ui,sans-serif;color:#1d1612;outline:none;-webkit-tap-highlight-color:transparent;container-type:inline-size;line-height:1.35}',
    '.ch-raiz *{box-sizing:border-box}',
    '.ch-raiz:focus-visible .ch-escena{box-shadow:0 0 0 3px #17807a}',
    '.ch-escena{position:relative;width:100%;aspect-ratio:16/9;background:#1d1612;overflow:hidden;border-radius:12px;user-select:none;-webkit-user-select:none}',
    '.ch-lienzo{display:block;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges;touch-action:manipulation;cursor:pointer}',
    '.ch-barra{position:absolute;top:2%;right:1.6%;display:flex;gap:6px;z-index:3}',
    '.ch-barra[hidden]{display:none}',
    '.ch-ico{width:clamp(32px,5.2cqw,44px);height:clamp(32px,5.2cqw,44px);border-radius:8px;border:2px solid #1d1612;background:rgba(244,234,216,.88);display:grid;place-items:center;cursor:pointer;padding:0;color:#1d1612;box-shadow:0 2px 0 #1d1612}',
    '.ch-ico:hover{background:#f6c98b}',
    '.ch-ico svg{width:58%;height:58%;display:block}',
    '.ch-ico:focus-visible,.ch-btn:focus-visible,.ch-op:focus-visible{outline:3px solid #17807a;outline-offset:2px}',
    '.ch-portada{position:absolute;left:0;right:0;bottom:7%;display:flex;justify-content:center;gap:12px;z-index:2;padding:0 12px;flex-wrap:wrap}',
    '.ch-portada[hidden]{display:none}',
    '.ch-btn{font:inherit;font-weight:800;font-size:clamp(15px,2.3cqw,20px);padding:.55em 1.25em;min-height:46px;border-radius:10px;border:3px solid #1d1612;cursor:pointer;box-shadow:0 4px 0 #1d1612;transition:transform .08s,box-shadow .08s;letter-spacing:.01em}',
    '.ch-btn:active{transform:translateY(3px);box-shadow:0 1px 0 #1d1612}',
    '.ch-btn-pri{background:#c2512a;color:#f4ead8}',
    '.ch-btn-pri:hover{background:#d4602f}',
    '.ch-btn-sec{background:#f4ead8;color:#1d1612}',
    '.ch-btn-sec:hover{background:#f6c98b}',
    '.ch-velo{position:absolute;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;background:rgba(29,22,18,.55);padding:12px}',
    '.ch-velo[hidden]{display:none}',
    '.ch-panel{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;padding:clamp(10px,2.5cqw,22px);background:rgba(29,22,18,.5)}',
    '.ch-panel[hidden]{display:none}',
    '.ch-estrecho .ch-panel{position:relative;inset:auto;background:none;padding:12px 0 0;display:block}',
    '.ch-tarjeta{background:#f4ead8;border:3px solid #1d1612;border-radius:14px;box-shadow:6px 6px 0 #1d1612;padding:clamp(14px,2.6cqw,26px);width:100%;max-width:700px;max-height:100%;overflow:auto;outline:none;font-size:clamp(15px,1.9cqw,18px)}',
    '.ch-estrecho .ch-tarjeta{max-height:none;max-width:none;box-shadow:4px 4px 0 #1d1612}',
    '.ch-tarjeta-chica{max-width:360px;text-align:center}',
    '.ch-tarjeta h2{font-size:clamp(22px,3.4cqw,32px);line-height:1.1;margin:0 0 .45em;font-weight:800;letter-spacing:-.01em}',
    '.ch-tarjeta p{margin:0 0 .6em}',
    '.ch-cab{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;margin-bottom:.7em}',
    '.ch-sello{background:#1d1612;color:#f4ead8;font-weight:800;font-size:.78em;padding:.25em .7em;border-radius:999px;letter-spacing:.04em;text-transform:uppercase}',
    '.ch-lugar{font-weight:800;color:#c2512a;font-size:1.05em}',
    '.ch-cap{margin-left:auto;font-size:.8em;font-weight:700;color:#17807a;border:2px solid #17807a;border-radius:999px;padding:.1em .65em}',
    '.ch-preg{font-size:clamp(18px,2.6cqw,25px);font-weight:800;line-height:1.22;margin:0 0 .75em}',
    '.ch-ops{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
    '.ch-estrecho .ch-ops{grid-template-columns:1fr}',
    '.ch-op{font:inherit;font-weight:600;font-size:1em;text-align:left;display:flex;align-items:center;gap:.6em;min-height:54px;padding:.55em .8em;background:#efe2c8;color:#1d1612;border:2px solid #3b2416;border-radius:10px;cursor:pointer;box-shadow:0 3px 0 #3b2416;line-height:1.25}',
    '.ch-op:hover:not(:disabled){background:#f6c98b}',
    '.ch-op:disabled{cursor:default}',
    '.ch-num{flex:none;width:1.75em;height:1.75em;border-radius:50%;background:#e8a83a;border:2px solid #1d1612;display:grid;place-items:center;font-weight:800;font-size:.9em}',
    '.ch-op.ch-ok{background:#17807a;color:#f4ead8;border-color:#1d1612}',
    '.ch-op.ch-ok .ch-num,.ch-op.ch-no .ch-num{background:#f4ead8;color:#1d1612}',
    '.ch-op.ch-no{background:#c2512a;color:#f4ead8;border-color:#1d1612}',
        '.ch-op.ch-apaga{display:none}',
    '.ch-retro{margin-top:12px;padding:.7em .9em;border-radius:10px;background:#efe2c8;border-left:6px solid #17807a}',
    '.ch-retro.ch-retro-mal{border-left-color:#c2512a}',
    '.ch-retro strong{display:block;font-size:1.08em;margin-bottom:.2em}',
    '.ch-retro p{margin:0}',
    '.ch-tarjeta .ch-pista{font-size:.82em;color:#3b2416;opacity:.8;margin:14px 0 0}',
    '.ch-acciones{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;justify-content:flex-end}',
    '.ch-acciones[hidden],.ch-retro[hidden]{display:none}',
    '.ch-lista{margin:0 0 .4em;padding:0;list-style:none;display:grid;gap:.45em}',
    '.ch-lista li{display:flex;gap:.6em;align-items:flex-start}',
    '.ch-lista b{flex:none;min-width:5.2em;background:#1d1612;color:#f4ead8;border-radius:6px;padding:.05em .45em;font-size:.85em;text-align:center;margin-top:.1em}',
    '.ch-final{display:grid;grid-template-columns:auto 1fr;gap:18px;align-items:center}',
    '.ch-estrecho .ch-final{grid-template-columns:1fr;justify-items:center;text-align:center}',
    '.ch-medalla{width:136px;height:168px;image-rendering:pixelated;display:block}',
    '.ch-estrecho .ch-medalla{width:102px;height:126px}',
    '.ch-datos{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:.6em 0}',
    '.ch-dato{background:#efe2c8;border:2px solid #3b2416;border-radius:10px;padding:.4em .5em;text-align:center}',
    '.ch-dato span{display:block;font-size:.75em;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#3b2416}',
    '.ch-dato strong{display:block;font-size:1.5em;font-weight:800;line-height:1.1}',
    '.ch-nota{font-size:.88em;color:#3b2416}',
    '.ch-estrecho .ch-acciones{justify-content:center}'
  ].join('\n');
  function inyectarEstilos() {
    if (document.getElementById('ch-estilos')) return;
    var st = document.createElement('style');
    st.id = 'ch-estilos';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  var ICONOS = {
    pausa: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="4" height="12" fill="currentColor"/><rect x="9" y="2" width="4" height="12" fill="currentColor"/></svg>',
    seguir: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2l10 6-10 6z" fill="currentColor"/></svg>',
    sonido: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h3l4-3v10l-4-3H2z" fill="currentColor"/><path d="M11 5c1.3 1.6 1.3 4.4 0 6M13 3c2.4 2.8 2.4 7.2 0 10" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>',
    mudo: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h3l4-3v10l-4-3H2z" fill="currentColor"/><path d="M11 5.5l4 5M15 5.5l-4 5" stroke="currentColor" stroke-width="1.8"/></svg>'
  };

  // ---------------------------------------------------------------------------
  // Recursos graficos compartidos (se crean al primer montaje)
  // ---------------------------------------------------------------------------
  var R = null;
  function recursos() {
    if (R) return R;
    R = {
      chasqui: {}, rocas: [hacerRoca(16, 13, 7), hacerRoca(19, 15, 31), hacerRoca(14, 12, 77)],
      tronco: hacerTronco(),
      nudos: [hacerNudo(PAL.turquesa), hacerNudo(PAL.terracota), hacerNudo('#4f7a3a')],
      pluma: hacerPluma(), corazon: hacerCorazon(true), corazonVacio: hacerCorazon(false),
      llamas: [[hacerLlama(0, 0), hacerLlama(1, 0)], [hacerLlama(0, 1), hacerLlama(1, 1)]],
      condor: [hacerCondor(0), hacerCondor(1)],
      nubes: [hacerNube(0), hacerNube(1), hacerNube(2)],
      tambo: hacerTambo(),
      volcanes: hacerVolcanes(), terrazas: hacerTerrazas(), colinas: hacerColinas(), suelo: hacerSuelo()
    };
    for (var k in POSES) if (POSES.hasOwnProperty(k)) R.chasqui[k] = hacerChasqui(POSES[k]);
    return R;
  }

  // Cielo: amanecer, manana, tarde, atardecer
  var CIELO = [
    { t: 0.0, a: hexRgb('#3b3f72'), m: hexRgb('#d9826a'), h: hexRgb('#f6c98b'), sol: hexRgb('#f6c98b'), tinte: hexRgb('#e9a07c'), ta: 0.32 },
    { t: 0.3, a: hexRgb('#5f9cc4'), m: hexRgb('#a8cfd6'), h: hexRgb('#f4ead8'), sol: hexRgb('#fff3d6'), tinte: hexRgb('#cfe3e4'), ta: 0.22 },
    { t: 0.7, a: hexRgb('#5791bb'), m: hexRgb('#b9d2cf'), h: hexRgb('#f6c98b'), sol: hexRgb('#ffe7b0'), tinte: hexRgb('#e8d2b0'), ta: 0.2 },
    { t: 1.0, a: hexRgb('#4a2f5e'), m: hexRgb('#c2512a'), h: hexRgb('#e8a83a'), sol: hexRgb('#f6c98b'), tinte: hexRgb('#c86a48'), ta: 0.36 }
  ];
  function colorCielo(t) {
    t = limitar(t, 0, 1);
    for (var i = 0; i < CIELO.length - 1; i++) {
      var a = CIELO[i], b = CIELO[i + 1];
      if (t <= b.t) {
        var k = (t - a.t) / (b.t - a.t);
        return { a: mezclar(a.a, b.a, k), m: mezclar(a.m, b.m, k), h: mezclar(a.h, b.h, k), sol: mezclar(a.sol, b.sol, k), tinte: mezclar(a.tinte, b.tinte, k), ta: a.ta + (b.ta - a.ta) * k };
      }
    }
    return CIELO[CIELO.length - 1];
  }

  // ---------------------------------------------------------------------------
  // Instancia del juego
  // ---------------------------------------------------------------------------
  var ultimaInstancia = null;

  function montar(contenedor, opciones) {
    if (!contenedor) throw new Error('JuegoChasqui: falta el contenedor');
    opciones = opciones || {};
    inyectarEstilos();
    var RS = recursos();
    var son = new Sonido();
    var bancoPreguntas = (opciones.preguntas && opciones.preguntas.length) ? opciones.preguntas : PREGUNTAS_RESPALDO;

    // --- DOM ---
    var raiz = document.createElement('div');
    raiz.className = 'ch-raiz';
    raiz.tabIndex = 0;
    raiz.setAttribute('role', 'application');
    raiz.setAttribute('aria-label', 'Juego El Chasqui. Pulsa Espacio o toca la pantalla para saltar.');
    raiz.innerHTML =
      '<div class="ch-escena">' +
      '<canvas class="ch-lienzo" width="480" height="270"></canvas>' +
      '<div class="ch-barra" hidden>' +
      '<button type="button" class="ch-ico ch-b-pausa" aria-label="Pausa (P)" title="Pausa (P)">' + ICONOS.pausa + '</button>' +
      '<button type="button" class="ch-ico ch-b-sonido" aria-label="Silenciar sonido" title="Sonido (M)"></button>' +
      '</div>' +
      '<div class="ch-portada">' +
      '<button type="button" class="ch-btn ch-btn-pri ch-b-jugar">Jugar</button>' +
      '<button type="button" class="ch-btn ch-btn-sec ch-b-como">C\u00f3mo se juega</button>' +
      '</div>' +
      '<div class="ch-velo" hidden></div>' +
      '</div>' +
      '<div class="ch-panel" hidden></div>';
    contenedor.appendChild(raiz);
    var escena = raiz.querySelector('.ch-escena');
    var canvas = raiz.querySelector('.ch-lienzo');
    var ctxMain = canvas.getContext('2d');
    var barra = raiz.querySelector('.ch-barra');
    var bPausa = raiz.querySelector('.ch-b-pausa');
    var bSonido = raiz.querySelector('.ch-b-sonido');
    var portada = raiz.querySelector('.ch-portada');
    var velo = raiz.querySelector('.ch-velo');
    var panel = raiz.querySelector('.ch-panel');
    var buf = lienzo(W, H), g = buf.x;
    var capaTinte = lienzo(W, 160);

    function pintarBotonSonido() {
      bSonido.innerHTML = son.mudo ? ICONOS.mudo : ICONOS.sonido;
      bSonido.setAttribute('aria-label', son.mudo ? 'Activar sonido' : 'Silenciar sonido');
      bSonido.setAttribute('aria-pressed', son.mudo ? 'true' : 'false');
    }
    pintarBotonSonido();

    // --- Estado ---
    var J;
    function estadoInicial() {
      return {
        pantalla: 'titulo', antesPausa: null, t: 0, reloj: 0,
        tramo: 0, distTramo: 0, distTotal: 0, vel: 70, progreso: 0.06,
        vidas: 3, puntos: 0, nudos: 0, aciertos: 0, respondidas: 0, racha: 0,
        nudosGen: 0, plumasGen: 0, llego: false,
        turbo: 0, turboPend: 0, invuln: 0, sacudida: 0, invencible: false,
        obst: [], grietas: [], items: [], parts: [], textos: [],
        tambo: null, tamboViejo: null, espera: 0, finCaida: 0,
        spawnDist: 400,
        preguntas: [], pregActual: null, respondida: false,
        jug: { y: SUELO, vy: 0, suelo: true, saltos: 0, coyote: 0, buffer: 0, anim: 0, golpe: 0, enHoyo: false },
        off: { lejos: 0, medio: 0, cerca: 0, suelo: 0, nubes: 0 },
        condor: { x: -60, y: 50, tiempo: 6 },
        estrellas: (function () { var e = []; for (var i = 0; i < 40; i++) e.push([Math.random() * W, Math.random() * 110, Math.random()]); return e; })(),
        llamas: [[90, 0], [140, 1], [330, 0], [610, 1], [655, 0], [820, 0]]
      };
    }
    J = estadoInicial();

    // --- Tamano y modo estrecho ---
    var dpr = 1, ancho = 0;
    function ajustar() {
      var r = escena.getBoundingClientRect();
      ancho = r.width;
      dpr = Math.min(window.devicePixelRatio || 1, 3);
      var cw = Math.max(1, Math.round(r.width * dpr)), ch = Math.max(1, Math.round(r.width * 9 / 16 * dpr));
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      ctxMain.imageSmoothingEnabled = false;
      raiz.classList.toggle('ch-estrecho', r.width < 760);
      dibujar();
    }
    var ro = window.ResizeObserver ? new ResizeObserver(ajustar) : null;
    if (ro) ro.observe(escena); else window.addEventListener('resize', ajustar);

    // --- Pantallas HTML ---
    function mostrarPanel(html) {
      panel.innerHTML = html;
      panel.hidden = false;
      var t = panel.querySelector('.ch-tarjeta');
      if (raiz.classList.contains('ch-estrecho') && t && t.scrollIntoView) {
        try { t.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { t.scrollIntoView(false); }
      }
      return t;
    }
    function ocultarPanel() { panel.hidden = true; panel.innerHTML = ''; }
    function enfocar(el) { try { (el || raiz).focus({ preventScroll: true }); } catch (e) { (el || raiz).focus(); } }

    function pantallaTitulo() {
      J = estadoInicial();
      ocultarPanel(); velo.hidden = true; barra.hidden = true; portada.hidden = false;
      son.pararMusica();
    }
    function pantallaInstrucciones() {
      J.pantalla = 'instrucciones';
      portada.hidden = true;
      var t = mostrarPanel(
        '<div class="ch-tarjeta" tabindex="-1" role="dialog" aria-label="C\u00f3mo se juega">' +
        '<h2>C\u00f3mo se juega</h2>' +
        '<p>Eres un chasqui, mensajero del Tahuantinsuyo. Lleva el quipu por el Qhapaq \u00d1an hasta Cajamarca.</p>' +
        '<ul class="ch-lista">' +
        '<li><b>Saltar</b><span>Toca la pantalla, haz clic o pulsa Espacio o la flecha arriba. Pulsa otra vez en el aire para un doble salto.</span></li>' +
        '<li><b>Esquivar</b><span>Rocas, troncos y grietas. Mira la sombra en el camino: avisa que cae una roca.</span></li>' +
        '<li><b>Recoger</b><span>Nudos de quipu (10 puntos) y plumas (50 puntos, muchas piden doble salto).</span></li>' +
        '<li><b>Tambos</b><span>En cada posta responde una pregunta del libro (teclas 1 a 4). Si aciertas ganas una vida o un turbo; si encadenas aciertos, los nudos valen m\u00e1s.</span></li>' +
        '<li><b>Pausa</b><span>Tecla P o el bot\u00f3n de arriba. M apaga el sonido.</span></li>' +
        '</ul>' +
        '<div class="ch-acciones">' +
        '<button type="button" class="ch-btn ch-btn-sec ch-b-volver">Volver</button>' +
        '<button type="button" class="ch-btn ch-btn-pri ch-b-jugar2">\u00a1A correr!</button>' +
        '</div></div>');
      t.querySelector('.ch-b-volver').addEventListener('click', function () { son.efecto('clic'); pantallaTitulo(); enfocar(); });
      t.querySelector('.ch-b-jugar2').addEventListener('click', iniciarPartida);
      enfocar(t.querySelector('.ch-b-jugar2'));
    }

    function iniciarPartida() {
      son.iniciar();
      var estrellas = J.estrellas;
      J = estadoInicial();
      J.estrellas = estrellas;
      // 5 preguntas al azar sin repetir, con opciones barajadas
      var elegidas = barajar(bancoPreguntas).slice(0, 5);
      while (elegidas.length < 5) elegidas.push(bancoPreguntas[elegidas.length % bancoPreguntas.length]);
      J.preguntas = elegidas.map(function (p) {
        var idx = barajar([0, 1, 2, 3].slice(0, p.opciones.length));
        return {
          pregunta: p.pregunta, explicacion: p.explicacion, capitulo: p.capitulo, nivel: p.nivel,
          opciones: idx.map(function (i) { return p.opciones[i]; }),
          correcta: idx.indexOf(p.correcta)
        };
      });
      J.pantalla = 'jugando';
      J.vel = 40; J.progreso = 0;
      ocultarPanel(); velo.hidden = true; portada.hidden = true; barra.hidden = false;
      bPausa.innerHTML = ICONOS.pausa;
      flotar('\u00a1CORRE!', JX + 30, SUELO - 70, PAL.mostaza, 2, 1.2);
      son.efecto('clic');
      son.empezarMusica();
      enfocar();
    }

    function pausar() {
      if (J.pantalla !== 'jugando' && J.pantalla !== 'llegada') return;
      J.antesPausa = J.pantalla;
      J.pantalla = 'pausa';
      son.pararMusica();
      if (son.ctx && son.ctx.state === 'running') son.ctx.suspend();
      bPausa.innerHTML = ICONOS.seguir;
      bPausa.setAttribute('aria-label', 'Seguir (P)');
      velo.innerHTML =
        '<div class="ch-tarjeta ch-tarjeta-chica" role="dialog" aria-label="Pausa">' +
        '<h2>Pausa</h2><p>El quipu espera. Sigue cuando quieras.</p>' +
        '<div class="ch-acciones" style="justify-content:center">' +
        '<button type="button" class="ch-btn ch-btn-sec ch-b-salir">Salir</button>' +
        '<button type="button" class="ch-btn ch-btn-pri ch-b-seguir">Seguir</button>' +
        '</div></div>';
      velo.hidden = false;
      velo.querySelector('.ch-b-seguir').addEventListener('click', reanudar);
      velo.querySelector('.ch-b-salir').addEventListener('click', function () { pantallaTitulo(); enfocar(); });
    }
    function reanudar() {
      if (J.pantalla !== 'pausa') return;
      J.pantalla = J.antesPausa || 'jugando';
      velo.hidden = true; velo.innerHTML = '';
      bPausa.innerHTML = ICONOS.pausa;
      bPausa.setAttribute('aria-label', 'Pausa (P)');
      son.iniciar();
      if (J.pantalla === 'jugando') son.empezarMusica();
      ultimo = 0;
      enfocar();
    }

    function mostrarPregunta() {
      J.pantalla = 'pregunta';
      J.respondida = false;
      var p = J.preguntas[J.tramo];
      J.pregActual = p;
      son.pararMusica();
      var ops = '';
      for (var i = 0; i < p.opciones.length; i++) {
        ops += '<button type="button" class="ch-op" data-i="' + i + '"><span class="ch-num">' + (i + 1) + '</span><span>' + esc(p.opciones[i]) + '</span></button>';
      }
      var t = mostrarPanel(
        '<div class="ch-tarjeta" tabindex="-1" role="dialog" aria-label="Pregunta del tambo ' + (J.tramo + 1) + '">' +
        '<div class="ch-cab"><span class="ch-sello">Tambo ' + (J.tramo + 1) + ' de 5</span>' +
        '<span class="ch-lugar">' + esc(TAMBOS[J.tramo]) + '</span>' +
        (p.capitulo ? '<span class="ch-cap">Cap\u00edtulo ' + esc(p.capitulo) + '</span>' : '') + '</div>' +
        '<p class="ch-preg">' + esc(p.pregunta) + '</p>' +
        '<div class="ch-ops">' + ops + '</div>' +
        '<p class="ch-pista">Elige con un toque o con las teclas 1 a 4.</p>' +
        '<div class="ch-retro" hidden aria-live="polite"></div>' +
        '<div class="ch-acciones" hidden><button type="button" class="ch-btn ch-btn-pri ch-b-cont">' +
        (J.tramo === 4 ? 'Ver resultado' : 'Seguir corriendo') + '</button></div>' +
        '</div>');
      var botones = t.querySelectorAll('.ch-op');
      for (var k = 0; k < botones.length; k++) {
        botones[k].addEventListener('click', function (ev) { responder(parseInt(ev.currentTarget.getAttribute('data-i'), 10)); });
      }
      t.querySelector('.ch-b-cont').addEventListener('click', continuar);
      enfocar(t);
    }
    function responder(i) {
      if (J.pantalla !== 'pregunta' || J.respondida) return;
      var p = J.pregActual, t = panel.querySelector('.ch-tarjeta');
      if (!p || !t || i < 0 || i >= p.opciones.length) return;
      J.respondida = true;
      J.respondidas++;
      var bien = i === p.correcta;
      var botones = t.querySelectorAll('.ch-op');
      for (var k = 0; k < botones.length; k++) {
        botones[k].disabled = true;
        if (k === p.correcta) botones[k].classList.add('ch-ok');
        else if (k === i) botones[k].classList.add('ch-no');
        else botones[k].classList.add('ch-apaga');
      }
      var retro = t.querySelector('.ch-retro'), premio;
      if (bien) {
        J.aciertos++; J.racha++;
        J.puntos += 200;
        if (J.vidas < 3) { J.vidas++; premio = '+200 puntos y una vida extra.'; }
        else { J.turboPend = 6; premio = '+200 puntos y turbo: 6 segundos rompiendo obst\u00e1culos.'; }
        if (J.racha > 1) premio += ' Racha x' + multiplicador().toString().replace('.', ',') + ' en nudos.';
        retro.className = 'ch-retro';
        retro.innerHTML = '<strong>\u00a1Correcto! ' + esc(premio) + '</strong><p>' + esc(p.explicacion) + '</p>';
        son.efecto('bien');
      } else {
        J.racha = 0;
        retro.className = 'ch-retro ch-retro-mal';
        retro.innerHTML = '<strong>Casi. La respuesta era: ' + esc(p.opciones[p.correcta]) + '</strong><p>' + esc(p.explicacion) + '</p>';
        son.efecto('mal');
      }
      retro.hidden = false;
      var pista = t.querySelector('.ch-pista'); if (pista) pista.hidden = true;
      var acc = t.querySelector('.ch-acciones'); acc.hidden = false;
      var bc = acc.querySelector('.ch-b-cont');
      enfocar(bc);
      t.scrollTop = t.scrollHeight;
      if (raiz.classList.contains('ch-estrecho') && bc.scrollIntoView) {
        try { bc.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* nada */ }
      }
    }
    function continuar() {
      if (J.pantalla !== 'pregunta' || !J.respondida) return;
      ocultarPanel();
      if (J.tramo >= 4) { terminar(true); return; }
      J.tramo++;
      J.distTramo = 0;
      J.tamboViejo = J.tambo; J.tambo = null;
      J.spawnDist = 360;
      J.vel = 25;
      if (J.turboPend) { J.turbo = J.turboPend; J.turboPend = 0; son.efecto('turbo'); flotar('\u00a1TURBO!', JX + 20, SUELO - 60, PAL.mostaza, 2, 1.2); }
      J.pantalla = 'jugando';
      son.empezarMusica();
      enfocar();
    }
    function multiplicador() { return Math.min(3, 1 + 0.5 * J.racha); }

    function medalla() {
      var posibles = Math.floor(J.distTotal / 10) + J.nudosGen * 10 + J.plumasGen * 50 + 5 * 200;
      var r = posibles > 0 ? J.puntos / posibles : 0;
      var m = (r >= 0.75 && J.aciertos >= 4) ? 'oro' : ((r >= 0.5 && J.aciertos >= 2) ? 'plata' : 'bronce');
      if (!J.llego) m = r >= 0.58 ? 'bronce' : 'ninguna';
      return m;
    }
    function terminar(llego) {
      J.llego = llego;
      J.pantalla = 'final';
      son.pararMusica();
      son.efecto(llego ? 'final' : 'perder');
      barra.hidden = true;
      var med = medalla();
      var resultado = { puntos: Math.floor(J.puntos), aciertos: J.aciertos, total: J.preguntas.length, nudos: J.nudos, medalla: med, llego: llego };
      var nombreMed = { oro: 'Medalla de oro', plata: 'Medalla de plata', bronce: 'Medalla de bronce', ninguna: 'Sin medalla esta vez' }[med];
      var titulo = llego ? '\u00a1Llegaste a Cajamarca!' : 'El camino se cort\u00f3';
      var nota = llego ? 'Cajamarca fue el lugar donde Atahualpa fue capturado en noviembre de 1532.' :
        'Te quedaste sin vidas antes de Cajamarca. Cada tambo te da una nueva oportunidad.';
      var t = mostrarPanel(
        '<div class="ch-tarjeta" tabindex="-1" role="dialog" aria-label="Resultado">' +
        '<div class="ch-final"><canvas class="ch-medalla" width="34" height="42" aria-hidden="true"></canvas><div>' +
        '<h2>' + titulo + '</h2>' +
        '<p><strong>' + nombreMed + '</strong></p>' +
        '<div class="ch-datos">' +
        '<div class="ch-dato"><span>Puntos</span><strong>' + resultado.puntos + '</strong></div>' +
        '<div class="ch-dato"><span>Aciertos</span><strong>' + resultado.aciertos + '/' + resultado.total + '</strong></div>' +
        '<div class="ch-dato"><span>Nudos</span><strong>' + resultado.nudos + '</strong></div>' +
        '</div>' +
        '<p class="ch-nota">' + nota + '</p>' +
        '<div class="ch-acciones"><button type="button" class="ch-btn ch-btn-pri ch-b-otra">Jugar otra vez</button></div>' +
        '</div></div></div>');
      var mc = t.querySelector('.ch-medalla').getContext('2d');
      mc.imageSmoothingEnabled = false;
      mc.drawImage(hacerMedalla(med), 0, 0);
      t.querySelector('.ch-b-otra').addEventListener('click', iniciarPartida);
      enfocar(t.querySelector('.ch-b-otra'));
      if (typeof opciones.alTerminar === 'function') {
        try { opciones.alTerminar(resultado); } catch (e) { if (window.console) console.error(e); }
      }
    }

    // --- Efectos visuales ---
    function flotar(txt, x, y, col, e, vida) { J.textos.push({ txt: txt, x: x, y: y, col: col, e: e || 1, vida: vida || 0.8, t: 0 }); }
    function particulas(x, y, n, cols, fuerza, grav) {
      for (var i = 0; i < n; i++) {
        J.parts.push({ x: x, y: y, vx: azar(-1, 1) * fuerza, vy: azar(-1.2, 0.2) * fuerza, vida: azar(0.3, 0.7), t: 0, c: elegir(cols), g: grav === undefined ? 400 : grav });
      }
    }

    // --- Entrada ---
    function pulsar() {
      if (J.pantalla !== 'jugando') return;
      var j = J.jug;
      if (j.enHoyo) return;
      if (j.suelo || j.coyote > 0 || j.saltos === 0) {
        j.vy = V_SALTO; j.suelo = false; j.saltos = 1; j.coyote = 0;
        son.efecto('salto');
        particulas(JX, SUELO, 4, ['#e2cfa6', '#cbb38c'], 60, 200);
      } else if (j.saltos === 1) {
        j.vy = V_SALTO2; j.saltos = 2;
        son.efecto('salto2');
        particulas(JX, j.y - 4, 6, [PAL.crema, PAL.mostaza], 70, 100);
      } else {
        j.buffer = 0.13;
      }
    }
    function soltar() {
      var j = J.jug;
      if (J.pantalla === 'jugando' && !j.suelo && j.vy < -150) j.vy *= 0.6;
    }
    function teclaAbajo(e) {
      var k = e.key, enBoton = e.target && e.target.tagName === 'BUTTON';
      if (J.pantalla === 'jugando' && (k === ' ' || k === 'Spacebar' || k === 'ArrowUp' || k === 'w' || k === 'W')) {
        e.preventDefault();
        if (!e.repeat) pulsar();
        return;
      }
      if (k === 'p' || k === 'P' || k === 'Escape') {
        if (J.pantalla === 'jugando' || J.pantalla === 'llegada') { e.preventDefault(); pausar(); return; }
        if (J.pantalla === 'pausa') { e.preventDefault(); reanudar(); return; }
      }
      if (k === 'm' || k === 'M') { son.alternar(); pintarBotonSonido(); return; }
      if (J.pantalla === 'pausa' && (k === ' ' || k === 'Enter') && !enBoton) { e.preventDefault(); reanudar(); return; }
      if (J.pantalla === 'pregunta') {
        if (!J.respondida && k >= '1' && k <= '4') { e.preventDefault(); responder(parseInt(k, 10) - 1); return; }
        if (J.respondida && (k === 'Enter' || k === ' ') && !enBoton) { e.preventDefault(); continuar(); return; }
      }
    }
    function teclaArriba(e) {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') soltar();
    }
    function tocar(e) {
      if (e.button !== undefined && e.button > 0) return;
      if (J.pantalla === 'jugando') {
        enfocar();
        pulsar();
        if (e.pointerType === 'mouse') e.preventDefault();
      }
    }
    raiz.addEventListener('keydown', teclaAbajo);
    raiz.addEventListener('keyup', teclaArriba);
    canvas.addEventListener('pointerdown', tocar);
    canvas.addEventListener('pointerup', soltar);
    canvas.addEventListener('contextmenu', function (e) { if (J.pantalla === 'jugando') e.preventDefault(); });
    raiz.querySelector('.ch-b-jugar').addEventListener('click', iniciarPartida);
    raiz.querySelector('.ch-b-como').addEventListener('click', function () { son.iniciar(); son.efecto('clic'); pantallaInstrucciones(); });
    bPausa.addEventListener('click', function () { if (J.pantalla === 'pausa') reanudar(); else pausar(); });
    bSonido.addEventListener('click', function () { son.iniciar(); son.alternar(); pintarBotonSonido(); if (J.pantalla !== 'pausa') enfocar(); });

    // Pausa automatica si se oculta la pestana o el juego sale de la pantalla
    function alCambiarVisibilidad() { if (document.hidden) pausar(); }
    document.addEventListener('visibilitychange', alCambiarVisibilidad);
    var visible = true;
    var io = window.IntersectionObserver ? new IntersectionObserver(function (ent) {
      for (var i = 0; i < ent.length; i++) {
        visible = ent[i].intersectionRatio > 0;
        if (ent[i].intersectionRatio < 0.35) pausar();
      }
    }, { threshold: [0, 0.35, 1] }) : null;
    if (io) io.observe(escena);

    // --- Logica ---
    function enGrieta(x) {
      for (var i = 0; i < J.grietas.length; i++) {
        var gr = J.grietas[i];
        if (!gr.tapada && x - 3 > gr.x && x + 3 < gr.x + gr.w) return gr;
      }
      return null;
    }
    function golpe() {
      if (J.invuln > 0 || J.invencible) return;
      J.vidas--;
      J.invuln = 1.8; J.sacudida = 0.3;
      var j = J.jug;
      j.golpe = 0.45; j.vy = -190; j.suelo = false; j.saltos = 1;
      son.efecto('golpe');
      particulas(JX, j.y - 12, 10, [PAL.crema, PAL.terracota, PAL.mostaza], 120);
      flotar('-1', JX, j.y - 34, PAL.terracota, 1, 0.8);
      if (J.vidas <= 0) { J.pantalla = 'caida'; J.finCaida = 1.5; son.pararMusica(); }
    }
    function caerEnGrieta() {
      var j = J.jug;
      if (J.invencible) J.vidas++;
      J.vidas--;
      son.efecto('golpe');
      J.sacudida = 0.3;
      if (J.vidas <= 0) { J.pantalla = 'caida'; J.finCaida = 1.2; son.pararMusica(); return; }
      for (var i = 0; i < J.grietas.length; i++) {
        var gr = J.grietas[i];
        if (gr.x < JX + 90 && gr.x + gr.w > JX - 90) gr.tapada = true;
      }
      j.y = SUELO - 70; j.vy = 0; j.suelo = false; j.enHoyo = false; j.saltos = 1;
      J.invuln = 1.8;
      flotar('\u00a1UN PUENTE!', JX + 10, SUELO - 90, PAL.crema, 1, 1.2);
    }
    function agregarNudo(x, y) { J.items.push({ tipo: 'nudo', x: x, y: y, v: Math.floor(Math.random() * 3), f: Math.random() * 6 }); J.nudosGen++; }
    function generarPatron() {
      var t = J.tramo, v = Math.max(J.vel, 100), X = W + 24, prog = J.progreso;
      var tipos = ['roca', 'roca', 'tronco'];
      if (t >= 1) tipos.push('grieta', 'grieta', 'tronco');
      if (t >= 2) tipos.push('cae', 'doble', 'cae');
      if (t >= 3) tipos.push('grietaAncha', 'troncoRoca', 'cae');
      var tipo = elegir(tipos), largo = 20;
      switch (tipo) {
        case 'roca': {
          var v1 = Math.floor(Math.random() * 3), img = RS.rocas[v1];
          J.obst.push({ tipo: 'roca', x: X, w: img.width - 2, h: img.height - 2, img: img });
          largo = img.width; break;
        }
        case 'tronco':
          J.obst.push({ tipo: 'tronco', x: X, w: 28, h: 11, img: RS.tronco }); largo = 30; break;
        case 'grieta': {
          var gw = Math.round(azar(28, 40) + t * 2);
          J.grietas.push({ x: X, w: gw }); largo = gw; break;
        }
        case 'grietaAncha': {
          var gw2 = Math.round(azar(46, 56));
          J.grietas.push({ x: X, w: gw2 }); largo = gw2; break;
        }
        case 'cae': {
          var im = RS.rocas[2];
          J.obst.push({ tipo: 'cae', x: X + 30, w: im.width - 2, h: im.height - 2, img: im, y: -24, vy: 0, activa: false, abajo: false });
          largo = 50; break;
        }
        case 'doble': {
          var sep = Math.round(v * 0.72 + 30);
          J.obst.push({ tipo: 'roca', x: X, w: RS.rocas[2].width - 2, h: RS.rocas[2].height - 2, img: RS.rocas[2] });
          J.obst.push({ tipo: 'roca', x: X + sep, w: RS.rocas[0].width - 2, h: RS.rocas[0].height - 2, img: RS.rocas[0] });
          largo = sep + 18; break;
        }
        case 'troncoRoca': {
          var sep2 = Math.round(v * 0.8 + 40);
          J.obst.push({ tipo: 'tronco', x: X, w: 28, h: 11, img: RS.tronco });
          J.obst.push({ tipo: 'roca', x: X + sep2, w: RS.rocas[1].width - 2, h: RS.rocas[1].height - 2, img: RS.rocas[1] });
          largo = sep2 + 20; break;
        }
      }
      // nudos: arco sobre el obstaculo o fila en el camino
      var r = Math.random();
      if (r < 0.55 && tipo !== 'doble' && tipo !== 'troncoRoca') {
        var cx = X + largo / 2 + (tipo === 'cae' ? 20 : 0);
        for (var i = -2; i <= 2; i++) agregarNudo(cx + i * 13, SUELO - 22 - 34 * (1 - (i * i) / 5));
      } else if (r < 0.85) {
        var x0 = X + largo + v * 0.55;
        for (var k = 0; k < 4; k++) agregarNudo(x0 + k * 14, SUELO - 14);
      }
      if (Math.random() < 0.16) {
        J.items.push({ tipo: 'pluma', x: X + largo + v * 0.35, y: SUELO - 92, f: 0 });
        J.plumasGen++;
      }
      var hueco = v * (1.4 - 0.5 * prog) + Math.random() * v * 0.7;
      J.spawnDist = largo + hueco;
    }

    function actualizarFondo(dx) {
      J.off.lejos += dx * 0.1; J.off.medio += dx * 0.28; J.off.cerca += dx * 0.55; J.off.suelo += dx;
    }
    function actualizarJugador(dt, demo) {
      var j = J.jug;
      j.golpe = Math.max(0, j.golpe - dt);
      if (demo) { j.y = SUELO; j.suelo = true; j.anim += dt * J.vel / 14; return; }
      if (j.suelo && enGrieta(JX)) { j.suelo = false; j.coyote = 0.08; j.vy = 0; }
      if (!j.suelo) {
        j.vy += GRAV * dt;
        j.y += j.vy * dt;
        j.coyote -= dt;
        var gr = enGrieta(JX);
        if (j.y > SUELO + 3 && gr) j.enHoyo = true;
        if (j.enHoyo && (!gr || j.y > SUELO + 46)) { caerEnGrieta(); return; }
        if (!j.enHoyo && j.y >= SUELO && j.vy >= 0 && !gr) {
          j.y = SUELO; j.vy = 0; j.suelo = true; j.saltos = 0;
          particulas(JX - 2, SUELO, 4, ['#e2cfa6', '#cbb38c'], 50, 200);
          if (j.buffer > 0) { j.buffer = 0; pulsar(); }
        }
      }
      j.buffer = Math.max(0, j.buffer - dt);
      j.anim += dt * Math.max(J.vel, 40) / 14;
    }
    function cajaJugador() { return { x: JX - 4, y: J.jug.y - 20, w: 8, h: 19 }; }
    function choca(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

    function actualizarJuego(dt) {
      var largoT = LARGO_TRAMO[J.tramo];
      J.progreso = limitar((J.tramo + Math.min(1, J.distTramo / largoT)) / 5, 0, 1);
      var base = 105 + 70 * J.progreso;
      if (J.turbo > 0) base *= 1.4;
      var objetivo = base;
      if (J.tambo && J.pantalla === 'jugando') {
        var resto = J.tambo.x + J.tambo.puerta - JX;
        if (resto < 150) objetivo = Math.max(22, base * resto / 150);
        if (resto <= 1) {
          J.vel = 0;
          J.pantalla = 'llegada'; J.espera = 0.7;
          son.pararMusica(); son.efecto('tambo');
          J.turbo = 0;
          return;
        }
      }
      if (objetivo < J.vel) J.vel = objetivo;
      else J.vel += (objetivo - J.vel) * Math.min(1, dt * 1.6);
      var dx = J.vel * dt;
      if (J.tambo) { var r2 = J.tambo.x + J.tambo.puerta - JX; if (dx > r2) dx = Math.max(0, r2); }
      J.distTramo += dx; J.distTotal += dx; J.puntos += dx / 10;
      actualizarFondo(dx);

      // mover objetos
      var i;
      for (i = 0; i < J.obst.length; i++) J.obst[i].x -= dx;
      for (i = 0; i < J.grietas.length; i++) J.grietas[i].x -= dx;
      for (i = 0; i < J.items.length; i++) J.items[i].x -= dx;
      if (J.tambo) J.tambo.x -= dx;
      if (J.tamboViejo) { J.tamboViejo.x -= dx; if (J.tamboViejo.x < -120) J.tamboViejo = null; }
      J.obst = J.obst.filter(function (o) { return o.x > -60 && !o.roto; });
      J.grietas = J.grietas.filter(function (gr) { return gr.x + gr.w > -20; });
      J.items = J.items.filter(function (it) { return it.x > -20 && !it.tomado; });

      // aparicion de obstaculos y del tambo
      if (!J.tambo) {
        if (J.distTramo >= largoT - 470) {
          J.tambo = { x: W + 30, puerta: 44, nombre: TAMBOS[J.tramo] };
        } else if (J.distTramo < largoT - 620) {
          J.spawnDist -= dx;
          if (J.spawnDist <= 0) generarPatron();
        }
      }

      actualizarJugador(dt, false);
      if (J.pantalla !== 'jugando') return;

      // rocas que caen
      for (i = 0; i < J.obst.length; i++) {
        var o = J.obst[i];
        if (o.tipo !== 'cae' || o.abajo) continue;
        if (!o.activa && o.x < 400) { o.activa = true; }
        if (o.activa) {
          o.vy += 900 * dt; o.y += o.vy * dt;
          if (o.y >= SUELO) {
            o.y = SUELO; o.abajo = true;
            J.sacudida = Math.max(J.sacudida, 0.12);
            son.efecto('piedra');
            particulas(o.x + o.w / 2, SUELO, 8, ['#958571', '#c2b196', '#e2cfa6'], 90);
          }
        }
      }
      // choques
      var cj = cajaJugador();
      for (i = 0; i < J.obst.length; i++) {
        var ob = J.obst[i], fondo = ob.tipo === 'cae' ? ob.y : SUELO;
        if (ob.tipo === 'cae' && !ob.activa) continue;
        var cb = { x: ob.x + 3, y: fondo - ob.h + 3, w: ob.w - 6, h: ob.h - 3 };
        if (choca(cj, cb)) {
          if (J.turbo > 0) {
            ob.roto = true; J.puntos += 25;
            son.efecto('rompe');
            particulas(ob.x + ob.w / 2, fondo - ob.h / 2, 12, ['#958571', '#c2b196', '#665848', '#7a4a2a'], 150);
            flotar('+25', ob.x + ob.w / 2, fondo - ob.h - 10, PAL.mostaza, 1, 0.7);
          } else if (J.invuln <= 0 && !J.invencible) {
            golpe();
            if (J.pantalla !== 'jugando') return;
          }
        }
      }
      // recoger
      var cy = J.jug.y - 11, mult = multiplicador();
      for (i = 0; i < J.items.length; i++) {
        var it = J.items[i];
        if (Math.abs(it.x - JX) < 10 && Math.abs(it.y - cy) < 15) {
          it.tomado = true;
          if (it.tipo === 'nudo') {
            J.nudos++; var pn = Math.round(10 * mult); J.puntos += pn;
            son.efecto('nudo');
            particulas(it.x, it.y, 5, [PAL.mostaza, '#fff3d6'], 60, 0);
            if (mult > 1) flotar('+' + pn, it.x, it.y - 12, PAL.crema, 1, 0.5);
          } else {
            var pp = Math.round(50 * mult); J.puntos += pp;
            son.efecto('pluma');
            particulas(it.x, it.y, 12, [PAL.turquesa, PAL.mostaza, PAL.crema], 90, 0);
            flotar('+' + pp, it.x, it.y - 14, PAL.mostaza, 1, 0.8);
          }
        }
      }
    }

    function actualizar(dt) {
      J.t += dt;
      var p = J.pantalla;
      // condor de fondo y nubes siempre
      J.off.nubes += dt * 4;
      var cd = J.condor;
      if (p !== 'pausa') {
        if (cd.tiempo > 0) cd.tiempo -= dt;
        else { cd.x -= dt * 22; if (cd.x < -40) { cd.x = W + 30; cd.y = azar(30, 80); cd.tiempo = azar(10, 22); } }
      }
      if (p === 'titulo' || p === 'instrucciones') {
        J.vel = 70;
        actualizarFondo(J.vel * dt);
        actualizarJugador(dt, true);
      } else if (p === 'jugando') {
        J.reloj += dt;
        J.invuln = Math.max(0, J.invuln - dt);
        J.turbo = Math.max(0, J.turbo - dt);
        actualizarJuego(dt);
      } else if (p === 'llegada') {
        J.espera -= dt;
        if (J.espera <= 0) mostrarPregunta();
      } else if (p === 'caida') {
        var j = J.jug;
        j.vy += GRAV * dt; j.y += j.vy * dt;
        J.finCaida -= dt;
        if (J.finCaida <= 0) terminar(false);
      }
      if (p !== 'pausa') {
        J.sacudida = Math.max(0, J.sacudida - dt);
        for (var i = 0; i < J.parts.length; i++) {
          var q = J.parts[i];
          q.t += dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
        }
        J.parts = J.parts.filter(function (q) { return q.t < q.vida; });
        for (var k = 0; k < J.textos.length; k++) { J.textos[k].t += dt; J.textos[k].y -= dt * 22; }
        J.textos = J.textos.filter(function (q) { return q.t < q.vida; });
        for (var m = 0; m < J.items.length; m++) J.items[m].f += dt * 4;
      }
    }

    // --- Dibujo ---
    function capa(img, off, y) {
      var tw = img.width, ox = ((Math.floor(off) % tw) + tw) % tw;
      for (var x = -ox; x < W; x += tw) g.drawImage(img, x, y);
    }
    function capaTenida(img, off, y, col, a) {
      var c = capaTinte.x, hh = img.height;
      c.globalCompositeOperation = 'source-over';
      c.clearRect(0, 0, W, 160);
      var ox = ((Math.floor(off) % TW) + TW) % TW;
      c.drawImage(img, -ox, 0);
      if (TW - ox < W) c.drawImage(img, TW - ox, 0);
      c.globalCompositeOperation = 'source-atop';
      c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, W, hh);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      g.drawImage(capaTinte.c, 0, 0, W, hh, 0, y, W, hh);
    }
    function dibujarCielo(cc) {
      var bandas = 50, alto = 200;
      for (var i = 0; i < bandas; i++) {
        var t = i / (bandas - 1), col = t < 0.55 ? mezclar(cc.a, cc.m, t / 0.55) : mezclar(cc.m, cc.h, (t - 0.55) / 0.45);
        g.fillStyle = css(col);
        g.fillRect(0, Math.floor(i * alto / bandas), W, Math.ceil(alto / bandas) + 1);
      }
      g.fillStyle = css(cc.h); g.fillRect(0, alto, W, H - alto);
      // estrellas al amanecer y al atardecer
      var pr = J.progreso, ae = pr < 0.14 ? (0.14 - pr) / 0.14 : (pr > 0.9 ? (pr - 0.9) / 0.1 * 0.6 : 0);
      if (ae > 0) {
        for (var s = 0; s < J.estrellas.length; s++) {
          var e = J.estrellas[s];
          g.globalAlpha = ae * (0.5 + 0.5 * Math.sin(J.t * 2 + e[2] * 9));
          g.fillStyle = '#fff3d6';
          g.fillRect(Math.floor(e[0]), Math.floor(e[1]), 1, 1);
        }
        g.globalAlpha = 1;
      }
      // sol (Inti)
      var sx = 50 + pr * 380, sy = 150 - Math.sin(pr * Math.PI) * 100 + (pr < 0.05 ? (0.05 - pr) * 300 : 0);
      g.fillStyle = css(cc.sol, 0.35);
      circulo(sx, sy, 15);
      g.fillStyle = css(cc.sol);
      circulo(sx, sy, 10);
      g.fillStyle = css(mezclar(cc.sol, [255, 255, 255], 0.5));
      circulo(sx - 3, sy - 3, 3);
    }
    function circulo(cx, cy, r) {
      cx = Math.round(cx); cy = Math.round(cy);
      for (var y = -r; y <= r; y++) {
        var a = Math.floor(Math.sqrt(r * r - y * y));
        g.fillRect(cx - a, cy + y, a * 2 + 1, 1);
      }
    }
    function dibujarNubes() {
      var pos = [[40, 34, 0], [200, 58, 1], [330, 24, 2], [470, 70, 0], [600, 44, 1]];
      for (var i = 0; i < pos.length; i++) {
        var x = ((pos[i][0] - J.off.nubes - J.off.lejos * 0.6) % 700 + 700) % 700 - 100;
        g.globalAlpha = 0.85;
        g.drawImage(RS.nubes[pos[i][2]], Math.round(x), pos[i][1]);
      }
      g.globalAlpha = 1;
    }
    function dibujarLlamas() {
      var ox = J.off.cerca;
      for (var i = 0; i < J.llamas.length; i++) {
        var l = J.llamas[i];
        var x = ((l[0] - ox) % TW + TW) % TW;
        if (x > W + 20) continue;
        var hx = Math.floor(((l[0]) % TW + TW) % TW);
        var alt = 24 + 7 * periodo(hx, 4, 0.3) + 4 * periodo(hx, 9, 2.2);
        var y = Math.round(SUELO - alt) - 15;
        var fr = Math.floor(J.t * 3 + i) % 2;
        g.drawImage(RS.llamas[l[1]][fr], Math.round(x) - 7, y);
      }
    }
    function dibujarSuelo() {
      capa(RS.suelo, J.off.suelo, SUELO);
      for (var i = 0; i < J.grietas.length; i++) {
        var gr = J.grietas[i], x = Math.round(gr.x), w = gr.w;
        g.fillStyle = PAL.carbon; g.fillRect(x, SUELO, w, H - SUELO);
        g.fillStyle = '#2b1d14';
        for (var y = SUELO; y < H; y += 2) {
          var j1 = ((y * 7) % 5) - 2, j2 = ((y * 11) % 5) - 2;
          g.fillRect(x, y, 2 + Math.max(0, j1), 2);
          g.fillRect(x + w - 2 - Math.max(0, j2), y, 2 + Math.max(0, j2), 2);
        }
        g.fillStyle = '#7d6646';
        g.fillRect(x - 1, SUELO, 1, 13); g.fillRect(x + w, SUELO, 1, 13);
        if (gr.tapada) {
          // puente de tablas
          g.fillStyle = '#8a5a35'; g.fillRect(x - 2, SUELO, w + 4, 4);
          g.fillStyle = '#5a341c';
          for (var px = x; px < x + w; px += 5) g.fillRect(px, SUELO, 1, 4);
          g.fillStyle = PAL.mostaza; g.fillRect(x - 2, SUELO - 6, w + 4, 1);
          g.fillStyle = '#5a341c'; g.fillRect(x - 3, SUELO - 8, 2, 8); g.fillRect(x + w + 1, SUELO - 8, 2, 8);
        }
      }
    }
    function dibujarTambo(tb) {
      if (!tb) return;
      var x = Math.round(tb.x);
      g.drawImage(RS.tambo, x, SUELO - 62);
      // letrero con el nombre
      var nom = tb.nombre.toUpperCase(), tw = anchoTexto(nom, 1), bx = x + 44 - Math.floor(tw / 2) - 5;
      g.fillStyle = '#5a341c'; g.fillRect(x + 43, SUELO - 76, 2, 14);
      g.fillStyle = PAL.carbon; g.fillRect(bx - 1, SUELO - 86, tw + 12, 13);
      g.fillStyle = '#8a5a35'; g.fillRect(bx, SUELO - 85, tw + 10, 11);
      g.fillStyle = '#a8773f'; g.fillRect(bx, SUELO - 85, tw + 10, 1);
      texto(g, nom, bx + 5, SUELO - 83, PAL.crema, 1);
    }
    function dibujarObjetos() {
      var i;
      for (i = 0; i < J.items.length; i++) {
        var it = J.items[i], bob = Math.round(Math.sin(it.f) * 1.5);
        if (it.tipo === 'nudo') {
          var im = RS.nudos[it.v];
          g.drawImage(im, Math.round(it.x - im.width / 2), Math.round(it.y - im.height / 2 + bob));
          if (Math.sin(it.f * 1.7) > 0.93) { g.fillStyle = '#fff3d6'; g.fillRect(Math.round(it.x + 2), Math.round(it.y - 5 + bob), 1, 1); }
        } else {
          g.fillStyle = 'rgba(255,243,214,0.35)';
          circulo(it.x, it.y + bob, 9);
          g.drawImage(RS.pluma, Math.round(it.x - 4), Math.round(it.y - 7 + bob));
        }
      }
      for (i = 0; i < J.obst.length; i++) {
        var o = J.obst[i];
        if (o.tipo === 'cae' && !o.abajo) {
          // sombra de aviso en el camino
          var cerca = limitar(1 - (SUELO - o.y) / 260, 0.2, 1);
          var sw = Math.round(o.w * (0.5 + 0.5 * cerca));
          g.fillStyle = 'rgba(29,22,18,' + (0.25 + 0.35 * cerca) + ')';
          g.fillRect(Math.round(o.x + o.w / 2 - sw / 2), SUELO - 1, sw, 2);
          if (Math.floor(J.t * 6) % 2 === 0 && o.x < W - 10) texto(g, '!', o.x + o.w / 2, SUELO - 14, PAL.terracota, 1, 'centro', PAL.carbon);
          if (o.activa) g.drawImage(o.img, Math.round(o.x), Math.round(o.y - o.h - 1));
        } else {
          var fondo = o.tipo === 'cae' ? o.y : SUELO;
          g.drawImage(o.img, Math.round(o.x), Math.round(fondo - o.h - 1));
        }
      }
    }
    function dibujarJugador() {
      var j = J.jug, p = J.pantalla, pose;
      if (p === 'caida' || j.golpe > 0) pose = 'golpe';
      else if (p === 'titulo' || p === 'instrucciones') pose = 'c' + (Math.floor(j.anim) % 4);
      else if (p === 'llegada' || p === 'pregunta') pose = 'quieto';
      else if (p === 'final') pose = J.llego ? 'fiesta' : 'golpe';
      else if (!j.suelo) pose = j.vy < 60 ? 'salto' : 'cae';
      else pose = 'c' + (Math.floor(j.anim) % 4);
      if (J.pantalla === 'jugando' && J.invuln > 0 && Math.floor(J.t * 14) % 2 === 0) return;
      var img = RS.chasqui[pose];
      if (J.turbo > 0 && p === 'jugando') {
        for (var k = 1; k <= 3; k++) {
          g.globalAlpha = 0.18 * (4 - k);
          g.drawImage(img, JX - 13 - k * 7, Math.round(j.y) - 28);
        }
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(244,234,216,0.7)';
        for (var s = 0; s < 4; s++) g.fillRect(JX - 30 - ((J.t * 300 + s * 37) % 60), Math.round(j.y) - 22 + s * 5, 10, 1);
      }
      g.drawImage(img, JX - 13, Math.round(j.y) - 28);
    }
    function dibujarParticulas() {
      for (var i = 0; i < J.parts.length; i++) {
        var q = J.parts[i];
        g.fillStyle = q.c;
        g.fillRect(Math.round(q.x), Math.round(q.y), 2, 2);
      }
      for (var k = 0; k < J.textos.length; k++) {
        var t = J.textos[k];
        if (t.t > t.vida * 0.7 && Math.floor(t.t * 20) % 2) continue;
        texto(g, t.txt, t.x, t.y, t.col, t.e, 'centro', PAL.carbon);
      }
    }
    function dibujarHUD() {
      // vidas
      for (var i = 0; i < 3; i++) g.drawImage(i < J.vidas ? RS.corazon : RS.corazonVacio, 8 + i * 11, 7);
      // nudos y puntos
      g.drawImage(RS.nudos[0], 8, 21);
      texto(g, String(J.nudos), 18, 23, PAL.crema, 1, null, PAL.carbon);
      var m = multiplicador();
      if (m > 1) texto(g, 'X' + String(m), 18 + anchoTexto(String(J.nudos), 1) + 6, 23, PAL.mostaza, 1, null, PAL.carbon);
      texto(g, 'PTS ' + Math.floor(J.puntos), 8, 36, PAL.crema, 1, null, PAL.carbon);
      if (J.turbo > 0 && Math.floor(J.t * 6) % 2 === 0) texto(g, 'TURBO', 8, 48, PAL.mostaza, 1, null, PAL.carbon);
      // barra de avance del recorrido con los 5 tambos
      var bx = 132, bw = 216, by = 12;
      g.fillStyle = PAL.carbon; g.fillRect(bx - 2, by - 2, bw + 4, 6);
      g.fillStyle = '#8d7553'; g.fillRect(bx, by, bw, 2);
      var avance = Math.round(bw * J.progreso);
      g.fillStyle = PAL.mostaza; g.fillRect(bx, by, avance, 2);
      for (var t = 0; t < 5; t++) {
        var mx = bx + Math.round(bw * (t + 1) / 5), hecho = t < J.tramo || (t === J.tramo && (J.pantalla === 'pregunta' || J.pantalla === 'final'));
        g.fillStyle = PAL.carbon; g.fillRect(mx - 4, by - 6, 9, 9);
        g.fillStyle = hecho ? PAL.turquesa : PAL.crema; g.fillRect(mx - 3, by - 3, 7, 5);
        g.fillStyle = hecho ? PAL.mostaza : PAL.terracota; g.fillRect(mx - 3, by - 5, 7, 2);
      }
      // cabeza del chasqui en la barra
      var cx = bx + avance;
      g.fillStyle = PAL.carbon; g.fillRect(cx - 3, by - 4, 6, 7);
      g.fillStyle = COL.piel; g.fillRect(cx - 2, by - 2, 4, 4);
      g.fillStyle = PAL.turquesa; g.fillRect(cx - 2, by - 3, 4, 1);
      var prox = J.tramo < 5 ? TAMBOS[J.tramo] : TAMBOS[4];
      texto(g, 'TAMBO ' + (J.tramo + 1) + '/5: ' + prox, bx + bw / 2, by + 8, PAL.crema, 1, 'centro', PAL.carbon);
    }
    function dibujarTitulo() {
      g.fillStyle = 'rgba(29,22,18,0.28)';
      g.fillRect(0, 0, W, H);
      var y = 34, e = 4, txt = 'EL CHASQUI';
      var w = anchoTexto(txt, e), x = Math.round(W / 2 - w / 2);
      // sombra profunda y relleno
      for (var d = 5; d >= 1; d--) pintarTexto(g, txt, x + d, y + d, d > 2 ? PAL.carbon : '#7a2e14', e);
      pintarTexto(g, txt, x - 2, y, PAL.carbon, e); pintarTexto(g, txt, x + 2, y, PAL.carbon, e);
      pintarTexto(g, txt, x, y - 2, PAL.carbon, e);
      pintarTexto(g, txt, x, y, PAL.mostaza, e);
      // brillo en la mitad superior
      g.save(); g.beginPath(); g.rect(x, y, w, e * 2); g.clip();
      pintarTexto(g, txt, x, y, '#f6d36b', e);
      g.restore();
      // cuerda de quipu bajo el titulo
      var cy = y + 7 * e + 10;
      g.fillStyle = PAL.carbon; g.fillRect(x - 6, cy - 1, w + 12, 4);
      g.fillStyle = PAL.crema; g.fillRect(x - 5, cy, w + 10, 2);
      var cols = [PAL.turquesa, PAL.terracota, PAL.mostaza, PAL.verde, PAL.crema];
      for (var c = 0; c < 15; c++) {
        var cx = x + 2 + Math.round(c * (w - 4) / 14), largo = 8 + ((c * 7) % 5) * 3, osc = Math.round(Math.sin(J.t * 3 + c) * 1);
        g.fillStyle = PAL.carbon; g.fillRect(cx - 1, cy + 2, 3, largo + 1);
        g.fillStyle = cols[c % cols.length]; g.fillRect(cx, cy + 2, 1, largo);
        g.fillStyle = PAL.carbon; g.fillRect(cx - 1 + osc, cy + 4 + (c % 3) * 2, 3, 2);
      }
      texto(g, 'DE QUITO A CAJAMARCA POR EL QHAPAQ \u00d1AN', W / 2, cy + 28, PAL.crema, 1, 'centro', PAL.carbon);
    }
    function dibujar() {
      var cc = colorCielo(J.progreso);
      g.save();
      if (J.sacudida > 0) g.translate(Math.round(azar(-2, 2)), Math.round(azar(-2, 2)));
      dibujarCielo(cc);
      dibujarNubes();
      capaTenida(RS.volcanes, J.off.lejos, SUELO - 175, css(cc.m), 0.4);
      // condor
      if (J.condor.tiempo <= 0) g.drawImage(RS.condor[Math.floor(J.t * 4) % 2], Math.round(J.condor.x), Math.round(J.condor.y));
      capaTenida(RS.terrazas, J.off.medio, SUELO - 112, css(cc.tinte), cc.ta);
      capa(RS.colinas, J.off.cerca, SUELO - 58);
      dibujarLlamas();
      dibujarSuelo();
      dibujarTambo(J.tamboViejo);
      dibujarTambo(J.tambo);
      dibujarObjetos();
      dibujarJugador();
      dibujarParticulas();
      g.restore();
      var p = J.pantalla;
      if (p === 'titulo' || p === 'instrucciones') dibujarTitulo();
      else {
        dibujarHUD();
        if (p === 'llegada' || p === 'pregunta') {
          texto(g, 'TAMBO DE ' + TAMBOS[J.tramo], W / 2, 62, PAL.mostaza, 2, 'centro', PAL.carbon);
        }
      }
      // copiar al lienzo visible (escalado nitido)
      ctxMain.imageSmoothingEnabled = false;
      ctxMain.drawImage(buf.c, 0, 0, W, H, 0, 0, canvas.width, canvas.height);
    }

    // --- Bucle ---
    var raf = 0, ultimo = 0, vivo = true;
    function cuadro(ts) {
      if (!vivo) return;
      raf = window.requestAnimationFrame(cuadro);
      if (!visible && J.pantalla !== 'jugando') { ultimo = ts; return; }
      var dt = ultimo ? (ts - ultimo) / 1000 : 0;
      ultimo = ts;
      if (dt > 0.05) dt = 0.05;
      if (dt > 0) actualizar(dt);
      son.programar();
      dibujar();
    }
    ajustar();
    pantallaTitulo();
    raf = window.requestAnimationFrame(cuadro);

    function destruir() {
      vivo = false;
      window.cancelAnimationFrame(raf);
      if (ro) ro.disconnect(); else window.removeEventListener('resize', ajustar);
      if (io) io.disconnect();
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
      son.cerrar();
      if (raiz.parentNode) raiz.parentNode.removeChild(raiz);
      if (ultimaInstancia && ultimaInstancia.raiz === raiz) ultimaInstancia = null;
    }

    // Gancho de prueba (para pruebas automaticas)
    ultimaInstancia = {
      raiz: raiz,
      irATambo: function (n) {
        n = limitar(parseInt(n, 10) || 1, 1, 5);
        if (J.pantalla !== 'jugando') {
          if (J.pantalla === 'pausa') reanudar();
          if (J.pantalla !== 'jugando') iniciarPartida();
        }
        J.tramo = n - 1;
        J.distTramo = LARGO_TRAMO[n - 1] - 480;
        J.obst = []; J.grietas = []; J.items = []; J.tambo = null; J.tamboViejo = null;
        J.vel = 105 + 70 * ((n - 1) / 5);
        return true;
      },
      estado: function () {
        return {
          pantalla: J.pantalla, tramo: J.tramo + 1, tambo: TAMBOS[J.tramo], vidas: J.vidas, puntos: Math.floor(J.puntos),
          nudos: J.nudos, aciertos: J.aciertos, respondidas: J.respondidas, velocidad: Math.round(J.vel),
          progreso: Math.round(J.progreso * 1000) / 1000, enSuelo: J.jug.suelo, altura: Math.round(SUELO - J.jug.y),
          obstaculos: J.obst.length + J.grietas.length, turbo: J.turbo > 0, medalla: J.pantalla === 'final' ? medalla() : null,
          preguntaVisible: J.pantalla === 'pregunta',
          proximo: (function () {
            var m = null;
            J.obst.forEach(function (o) { var d = o.x - JX; if (d > -8 && (!m || d < m.dist)) m = { tipo: o.tipo, dist: Math.round(d), ancho: o.w, cayendo: o.tipo === 'cae' && !o.abajo }; });
            J.grietas.forEach(function (gr) { var d = gr.x - JX; if (!gr.tapada && d > -8 && (!m || d < m.dist)) m = { tipo: 'grieta', dist: Math.round(d), ancho: gr.w }; });
            return m;
          })(),
          segundos: Math.round(J.reloj)
        };
      },
      invencible: function (b) { J.invencible = !!b; return J.invencible; },
      saltar: function () { pulsar(); }
    };
    return { destruir: destruir };
  }

  window.JuegoChasqui = {
    montar: montar,
    _prueba: {
      irATambo: function (n) { return ultimaInstancia ? ultimaInstancia.irATambo(n) : false; },
      estado: function () { return ultimaInstancia ? ultimaInstancia.estado() : null; },
      invencible: function (b) { return ultimaInstancia ? ultimaInstancia.invencible(b) : false; },
      saltar: function () { if (ultimaInstancia) ultimaInstancia.saltar(); }
    }
  };
})();
