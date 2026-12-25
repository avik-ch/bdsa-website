/* The embroidered patches in the events quilt. Each one is a small drawing made
   with the same stitches as the opening, sewn in when it scrolls into view. */
(function () {
  'use strict';
  var K = window.Kantha, TAU = Math.PI * 2;
  if (!K) return;

  function ground(k, w, h, c) { k.shape(K.rect(0, 0, w, h), { bare: 1, c: c, wave: [5, 260, .13], len: 10, gap: 11, row: 11, width: 2.1, vary: .03 }); }
  function box(k, x, y, w, h, o) { k.shape(K.rect(x, y, w, h), o); }
  function flower(k, x, y, s, petals, middle, n) {
    for (var i = 0; i < n; i++) k.shape(K.leaf(x, y, i / n * TAU + .3, 24 * s, 13 * s), { c: petals, a: i / n * TAU + .3, len: 7 * Math.min(1, s) });
    k.shape(K.ellipse(x, y, 6 * s, 6 * s), { c: middle, ring: [x, y], len: 4, row: 3 });
  }

  var ART = {
    // A dhak, the drum of Durga Puja, with kash grass and shiuli flowers
    dhak: function (k, w, h) {
      ground(k, w, h, '#cf3048');
      var s = Math.min(w / 480, h / 430), cx = w / 2, cy = h * .62, an = -.16, ca = Math.cos(an), sa = Math.sin(an), i, j;
      function P(x, y) { return [cx + (x * ca - y * sa) * s, cy + (x * sa + y * ca) * s]; }
      function T(pts) { return pts.map(function (p) { return P(p[0], p[1]); }); }
      // kash plumes
      [[-60, -.42], [-25, -.18], [12, .05], [48, .3], [80, .55]].forEach(function (g, n) {
        var x0 = cx + g[0] * s, y0 = cy - 60 * s, L = (185 - Math.abs(n - 2) * 16) * s, pts = [];
        for (j = 0; j <= 12; j++) { var q = j / 12; pts.push([x0 + Math.sin(g[1]) * L * q + g[1] * 34 * s * q * q, y0 - Math.cos(g[1]) * L * q]); }
        k.line(pts, { c: '#8fae4a', width: 3 });
        for (j = 5; j <= 12; j++) for (i = -1; i <= 1; i += 2) { var a = g[1] - Math.PI / 2 + i * .55, l = (34 - Math.abs(j - 7) * 3) * s; k.shape(K.leaf(pts[j][0], pts[j][1], a, l, 9 * s), { c: ['#fffdf5', '#efe9da'], a: a, len: 7 }); }
      });
      // the body: a barrel lying on its side, dressed in cloth
      var top = K.curve([[-140, -58], [-70, -86], [0, -94], [70, -86], [140, -58]]), bot = K.curve([[140, 58], [70, 86], [0, 94], [-70, 86], [-140, 58]]);
      k.shape(T(top.concat(bot)), { c: ['#ffc247', '#f7a51c'], a: an + Math.PI / 2, edge: '#5b0614' });
      for (i = -3; i <= 2; i++) { var x = i * 42 + 21; k.shape(T([[x - 19, -84 + Math.abs(x) * .07], [x + 19, -84 + Math.abs(x) * .07], [x, 0]]), { c: '#0c7a5b', a: an, len: 7 }); k.shape(T([[x - 19, 84 - Math.abs(x) * .07], [x + 19, 84 - Math.abs(x) * .07], [x, 6]]), { c: '#0b6fa3', a: an, len: 7 }); }
      k.line(T([[-140, 0], [140, 0]]), { c: '#7a0019', width: 4 });
      [[-140, 1], [140, 1]].forEach(function (e) { var p = P(e[0], 0); k.shape(T(K.ellipse(e[0], 0, 22, 62)), { c: ['#fff3d6', '#f1dfb8'], ring: [p[0], p[1], 2.6], edge: '#5b0614' }); });
      k.shape(T(K.ellipse(140, 0, 9, 25)), { c: '#3d0b18', a: an + 1.57 });
      // sticks
      [[196, -104, 146, -8], [214, -40, 150, 14]].forEach(function (q) { k.line(T([[q[0], q[1]], [q[2], q[3]]]), { c: '#ffe08a', width: 4.4 }); });
      [[-190, 108, 1.1], [-146, 138, .85], [-98, 122, .75], [120, 136, 1], [172, 112, .8], [-196, -30, .8], [206, 42, .7], [60, 146, .7]].forEach(function (f) { flower(k, cx + f[0] * s, cy + f[1] * s, f[2] * s * 1.15, ['#ffffff', '#f3efe6'], '#ff8a2a', 6); });
    },
    // An owl mask, the kind carried in Dhaka's New Year parade
    owl: function (k, w, h) {
      ground(k, w, h, '#2b86b6');
      var s = Math.min(w / 460, h / 380), cx = w / 2, cy = h * .53, i, m;
      function X(x) { return cx + x * s; } function Y(y) { return cy + y * s; }
      for (i = 0; i < 24; i++) { var a = i / 24 * TAU; k.shape(K.leaf(X(Math.cos(a) * 118), Y(Math.sin(a) * 118), a, 52 * s, 25 * s), { c: ['#ffcc33', '#e8303f', '#7ec46b'][i % 3], a: a, len: 7, edge: '#4a0614' }); }
      [-1, 1].forEach(function (d) { k.shape([[X(d * 30), Y(-108)], [X(d * 116), Y(-158)], [X(d * 112), Y(-48)]], { c: ['#7a0019', '#a62240'], a: d * -.9, edge: '#ffcc33' }); });
      k.shape(K.ellipse(cx, cy, 128 * s, 128 * s), { c: ['#ff8a2a', '#ffb52e', '#ff8a2a', '#f27b2b'], ring: [cx, cy], edge: '#4a0614' });
      // feathers under the beak
      for (m = 0; m < 3; m++) for (i = -2 + m * .5; i <= 2 - m * .5; i++) k.shape(K.ellipse(X(i * 27), Y(52 + m * 21), 13 * s, 17 * s, 0, Math.PI), { c: ['#fff3d6', '#e8303f', '#0c7a5b'][m], a: Math.PI / 2, len: 6, edge: '#4a0614' });
      [-1, 1].forEach(function (d) {
        var x = X(d * 54), y = Y(-24);
        [[60, '#fff8ea'], [47, '#e8303f'], [36, '#fff8ea'], [25, '#0c7a5b'], [15, '#2a0a12']].forEach(function (r) { k.shape(K.ellipse(x, y, r[0] * s, r[0] * s), { c: r[1], ring: [x, y], len: 7, edge: r[0] === 60 ? '#4a0614' : null }); });
        k.shape(K.ellipse(x - 5 * s, y - 6 * s, 4.5 * s, 4.5 * s), { c: '#ffffff', a: 0, len: 5 });
      });
      k.shape([[X(-17), Y(2)], [X(17), Y(2)], [X(0), Y(52)]], { c: ['#7a0019', '#a62240'], a: Math.PI / 2, edge: '#ffcc33' });
      flower(k, X(0), Y(-92), 1.05 * s, '#f9a9b8', '#ffcc33', 9);
    }
  };

  // Eid: a new moon and lanterns
  ART.eid = function (k, w, h) {
    ground(k, w, h, '#2f4a99');
    var s = Math.min(w / 460, h / 380), cx = w / 2, cy = h * .47, i, a, moon = [];
    for (i = 0; i <= 40; i++) { a = .62 + (TAU - 1.24) * i / 40; moon.push([cx + Math.cos(a) * 128 * s, cy + Math.sin(a) * 128 * s]); }
    var x0 = 34, r = 98, a0 = Math.atan2(Math.sin(.62) * 128, Math.cos(.62) * 128 - x0);
    for (i = 0; i <= 40; i++) { a = TAU - a0 - (TAU - 2 * a0) * i / 40; moon.push([cx + (x0 + Math.cos(a) * r) * s, cy + Math.sin(a) * r * s]); }
    k.shape(moon, { c: ['#ffe08a', '#ffcc33', '#ffd257'], ring: [cx, cy], edge: '#fff8ea' });
    [[52, -8, 13], [92, 52, 8], [-20, -158, 9], [-168, 20, 8], [80, 152, 10], [-120, 150, 7], [30, 40, 7]].forEach(function (q) {
      var x = cx + q[0] * s, y = cy + q[1] * s, z = q[2] * s * 1.3;
      k.line([[x - z, y], [x + z, y]], { c: '#ffe9a8', width: 2.6, len: z * 2 }); k.line([[x, y - z], [x, y + z]], { c: '#ffe9a8', width: 2.6, len: z * 2 });
    });
    [[-176, 96, '#e8303f'], [178, 60, '#ff8a2a'], [128, 128, '#e8607f']].forEach(function (q) {
      var x = cx + q[0] * s, y = q[1] * s, z = 1.1 * s;
      k.line([[x, 0], [x, y - 34 * z]], { c: '#ffe08a', width: 2.6 });
      k.shape([[x - 13 * z, y - 24 * z], [x, y - 40 * z], [x + 13 * z, y - 24 * z]], { c: '#ffcc33', a: 0 });
      k.shape([[x - 13 * z, y - 24 * z], [x + 13 * z, y - 24 * z], [x + 24 * z, y + 4 * z], [x + 13 * z, y + 32 * z], [x - 13 * z, y + 32 * z], [x - 24 * z, y + 4 * z]], { c: [q[2], q[2], '#ffd257'], a: 0, edge: '#4a0614' });
      k.shape([[x - 9 * z, y + 32 * z], [x + 9 * z, y + 32 * z], [x, y + 50 * z]], { c: '#ffcc33', a: Math.PI / 2 });
    });
  };
  // Days left until Bangladesh Night
  ART.days = function (k, w, h, cv) {
    ground(k, w, h, '#8c1029');
    var s = Math.min(w / 500, h / 420), t = cv.dataset.text || '', px = 250 * s, cx = w / 2, i, face = function (p) { return '800 ' + p + 'px Anek, sans-serif'; }, m = document.createElement('canvas').getContext('2d');
    m.font = face(px); px = Math.min(px, px * (w * .84) / m.measureText(t).width); m.font = face(px);
    var q = m.measureText(t), x = cx - q.width / 2, y = h / 2 - 62 * s + (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2;
    k.letters(t, face(px), x, y, { c: ['#0b6fa3', '#1493c9'], a: Math.PI / 4, len: 8 }, px * .13);
    k.letters(t, face(px), x, y, { c: ['#ffcc33', '#ffcc33', '#ffe08a'], a: 0, len: 9, gap: 2, row: 3.2, width: 3 }, 0);
    K.lotus(k, cx, h / 2 + 152 * s, 1.55 * s, 0);
    [-1, 1].forEach(function (d) {
      var v = []; for (i = 0; i <= 19; i++) v.push([cx + d * (96 + i * 8) * s, h / 2 + (134 - Math.sin(i * .5) * 13) * s]);
      k.line(v, { c: '#7ec46b', width: 3.2 });
      for (i = 3; i < 19; i += 4) k.shape(K.leaf(v[i][0], v[i][1], (i % 2 ? -1 : 1) + (d < 0 ? Math.PI : 0), 26 * s, 14 * s), { c: i % 2 ? '#f9a9b8' : '#7ec46b', a: 1, len: 6 });
    });
  };
  // A board member's initial, until there is a photo
  ART.initial = function (k, w, h, cv) {
    var c = cv.dataset.ink.split(' '), px = w * .56, m = document.createElement('canvas').getContext('2d'), f = '800 ' + px + 'px Anek, "Noto Sans Bengali", sans-serif', i, n = 14;
    ground(k, w, h, c[0]); m.font = f; var q = m.measureText(cv.dataset.text), x = w / 2 - (q.actualBoundingBoxRight - q.actualBoundingBoxLeft) / 2, y = h * .47 + (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2;
    for (i = 0; i < 28; i++) { var a = i / 28 * TAU; k.shape(K.leaf(w / 2 + Math.cos(a) * w * .385, h * .47 + Math.sin(a) * w * .385, a, w * .085, w * .05), { c: i % 2 ? c[1] : c[2], a: a, len: 6 }); }
    k.letters(cv.dataset.text, f, x, y, { c: c[1], a: Math.PI / 4, len: 7 }, px * .13); k.letters(cv.dataset.text, f, x, y, { c: c[3], a: 0, len: 8, gap: 2, row: 3, width: 3 }, 0);
  };

  // The last picture: both shores at once
  ART.shores = function (k, w, h) {
    ground(k, w, h, '#8c1029');
    var s = Math.max(.42, Math.min(w / 1440, h / 560, 1.4)), tall = w < 700, hy = h * .56, i, sx = w * .5, sr = (tall ? 150 : 176) * s, r = K.rng(4);
    k.shape(K.ellipse(sx, hy + 6 * s, sr, sr, Math.PI, TAU), { c: ['#ffb52e', '#ff9a2e', '#ffc65a'], ring: [sx, hy + 6 * s], len: 9 });
    for (i = 1; i < 4; i++) k.line(K.ellipse(sx, hy, sr + i * 15 * s, sr + i * 15 * s, Math.PI, TAU), { c: i % 2 ? '#e8303f' : '#f27b65', width: 3 });
    k.shape(K.rect(0, hy, w, h - hy), { c: ['#0b6a9c', '#0f7fb5', '#0a5b8a', '#1493c9', '#0b6a9c', '#0a5b8a'], wave: [3, 220, .07], len: 13, gap: 3.6, row: 4.5 });
    for (i = 0; i < 9; i++) k.shape(K.ellipse(sx + (i % 2 ? 1 : -1) * 14 * s, hy + (16 + i * 20) * s, (150 - i * 13) * s, 4.6 * s), { c: ['#ffb52e', '#ff9a2e'], a: 0, len: 11 });
    // Minnesota, on the left
    var L = tall ? .30 : .27, snow = ['#f3f7ff', '#dbe6fb', '#e9f0ff'];
    k.shape(K.curve([[-60, hy - 46 * s], [w * L * .5, hy - 26 * s], [w * L, hy + 18 * s], [w * L * .8, hy + 60 * s], [w * L * .4, hy + 120 * s], [-60, hy + 190 * s]]), { c: snow, a: .08, edge: '#a9bdf0' });
    function pine(x, b, z) {
      k.shape(K.rect(x - 5 * z, b - 16 * z, 10 * z, 20 * z), { c: '#5b2a17', a: Math.PI / 2 });
      for (var j = 0; j < 4; j++) { var ww = (54 - j * 11) * z, y = b - (14 + j * 30) * z; k.shape([[x - ww, y], [x, y - 50 * z], [x + ww, y]], { c: ['#0c7a5b', '#0a5f49'], a: 0, edge: '#06382c', row: 3.4, gap: 2 }); k.line([[x - ww * .9, y - 3 * z], [x - ww * .1, y - 41 * z]], { c: '#f3f7ff', width: 4 }); }
    }
    (tall ? [[.03, -10, 1.3], [.15, 0, 1.0]] : [[.02, -16, 1.35], [.075, -8, 1.0], [.125, -2, 1.5], [.215, 12, .8]]).forEach(function (q) { pine(w * q[0], hy + q[1] * s, q[2] * s * 1.15); });
    (function (x, b, z) {
      k.shape(K.rect(x - 38 * z, b - 56 * z, 76 * z, 56 * z), { c: ['#e8303f', '#c41f33'], a: Math.PI / 2, edge: '#4a0614' });
      k.shape([[x - 48 * z, b - 54 * z], [x - 38 * z, b - 74 * z], [x + 40 * z, b - 74 * z], [x + 48 * z, b - 54 * z]], { c: snow, a: 0, edge: '#a9bdf0' });
      k.shape(K.rect(x - 28 * z, b - 40 * z, 22 * z, 40 * z), { c: '#5b2a17', a: Math.PI / 2 }); k.shape(K.rect(x + 7 * z, b - 40 * z, 19 * z, 17 * z), { c: '#ffc247', a: 0, len: 5, edge: '#f3f7ff' });
    })(w * (tall ? .13 : .085), hy + 82 * s, 1.1 * s);
    // Bangladesh, on the right
    var M = 1 - L;
    k.shape(K.curve([[w + 60, hy - 46 * s], [w - w * L * .5, hy - 26 * s], [w * M, hy + 18 * s], [w - w * L * .8, hy + 60 * s], [w - w * L * .4, hy + 120 * s], [w + 60, hy + 190 * s]]), { c: ['#2f9a4d', '#0c7a5b', '#58a83f'], a: -.08, band: 2, edge: '#0a5f49' });
    (tall ? [[.97, -8, 190, -26], [.80, 14, 130, -20]] : [[.975, -16, 230, -34], [.90, -4, 190, 20], [.79, 12, 150, -26]]).forEach(function (q) { K.palm(k, w * q[0], hy + q[1] * s, q[2] * s, q[3] * s, s * 1.12); });
    K.hut(k, w * (tall ? .885 : .935), hy + 60 * s, 1.15 * s, ['#e8607f', '#f27b95'], ['#d9a441', '#c98a2e']);
    for (i = 0; i < 5; i++) { var x = w * (tall ? .74 : .76) + i * 34 * s, y = hy + (100 + (i * 37) % 60) * s; k.shape(K.ellipse(x, y, 24 * s, 8 * s), { c: ['#2f9a4d', '#58a83f'], a: 0, edge: '#0a5f49' }); }
    K.lotus(k, w * (tall ? .80 : .81), hy + 150 * s, .8 * s, 0);
    for (i = 0; i < 4; i++) k.shape(K.ellipse(w * (tall ? .10 : .13) + i * 46 * s, hy + (150 + (i * 31) % 50) * s, 30 * s, 7 * s), { c: ['#f3f7ff', '#cfdcf7'], a: 0, edge: '#8ea6e0' });
  };
  // The boat again, on its own so that it can move
  ART.boat = function (k, w, h) { var s = w / 520; K.boat(k, { boat: [w / 2, h - 58 * s], S: s / 1.12, tall: false }); };

  function sewPatch(cv, still) {
    var w = cv.clientWidth, h = cv.clientHeight, D = Math.min(window.devicePixelRatio || 1, 2), c = cv.getContext('2d');
    if (!w || !h) return;
    cv.width = w * D; cv.height = h * D; c.scale(D, D);
    var k = new K.Cloth(w, h, { unit: Math.max(.72, Math.min(1.05, w / 560)), seed: 9 });
    ART[cv.dataset.art](k, w, h, cv);
    var s = k.sew(), all = s.main.concat(s.boat || []), at = 0, t0 = performance.now(), from = 0, me = cv._run = (cv._run || 0) + 1;
    all.forEach(function (q) { q.o = q[1] * -1 + Math.sin(q[0] * .03) * 26 + (q[0] / w) * 40; });
    all.sort(function (a, b) { return a.o - b.o; }); // from the bottom hem up
    if (still) { c.drawImage(s.under, 0, 0, w, h); all.forEach(function (q) { K.thread2d(c, q); }); return; }
    // the cloth colour follows the needle in the same wave as the stitches, so nothing shows before it is sewn
    var step = 12, cols = [], x; for (x = 0; x < w; x += step) cols.push(h + 40);
    (function go(now) {
      if (me !== cv._run) return;
      var p = document.documentElement.classList.contains('calm') ? 1 : Math.max(0, Math.min(1, (now - t0) / 1000)), to = Math.floor(all.length * p), o = p < 1 ? all[to].o : 1e9;
      for (var i = 0; i < cols.length; i++) {
        var x = i * step, y = Math.max(-1, Math.min(h, Math.sin(x * .03) * 26 + x / w * 40 - o - 6));
        if (y < cols[i]) { c.drawImage(s.under, x * s.under.width / w, y * s.under.height / h, step * s.under.width / w, (cols[i] - y) * s.under.height / h, x, y, step, cols[i] - y); cols[i] = y; }
      }
      for (; at < to; at++) K.thread2d(c, all[at]);
      if (p < 1) requestAnimationFrame(go);
    })(t0);
  }
  K.sewPatch = sewPatch;
})();
