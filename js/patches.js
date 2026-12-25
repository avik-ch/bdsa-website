/* Small embroidered pictures, made with the same stitches as the opening and
   sewn in when they scroll into view. */
(function () {
  'use strict';
  var K = window.Kantha, TAU = Math.PI * 2;
  if (!K) return;

  function ground(k, w, h, c) { k.shape(K.rect(0, 0, w, h), { bare: 1, c: c, wave: [5, 260, .13], len: 10, gap: 11, row: 11, width: 2.1, vary: .03 }); }

  var ART = {};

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
  ART.boat = function (k, w, h) { var s = w / 520; K.boat(k, { boat: [w / 2, h - 58 * s], S: s / 1.12, tall: false }, true); };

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
