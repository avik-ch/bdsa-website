/*
  Kantha: a tiny embroidery engine.

  A picture is described as flat shapes. Each shape is then "sewn": filled with
  rows of running stitches that follow a line, a ring or a wave. The result is a
  list of stitches (position, angle, length, colour) that WebGL draws as thread,
  and that can be unpicked and re-sewn into a different picture.
*/
(function () {
  'use strict';

  var TAU = Math.PI * 2;

  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hex(c) {
    var n = parseInt(c.slice(1), 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }

  /* ---------- geometry helpers: everything becomes a polygon ---------- */

  function ellipse(cx, cy, rx, ry, a0, a1) {
    var p = [], n = 48; a0 = a0 || 0; if (a1 === undefined) a1 = TAU;
    for (var i = 0; i <= n; i++) {
      var a = a0 + (a1 - a0) * i / n;
      p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return p;
  }
  // Smooth curve through points (Catmull-Rom)
  function curve(pts, closed) {
    var out = [], n = pts.length, last = closed ? n : n - 1;
    function at(i) { return closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]; }
    for (var i = 0; i < last; i++) {
      var a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
      for (var k = 0; k < 10; k++) {
        var t = k / 10, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(function (j) {
          return .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
        }));
      }
    }
    if (!closed) out.push(pts[n - 1]);
    return out;
  }
  // A leaf or petal from (x,y), pointing along `a`
  function leaf(x, y, a, len, wid, bend) {
    var L = [], R = [], n = 14; bend = bend || 0;
    for (var i = 0; i <= n; i++) {
      var t = i / n, w = Math.pow(Math.sin(Math.PI * Math.pow(t, .8)), .9) * wid / 2;
      var aa = a + bend * t, px = x + Math.cos(a + bend * t / 2) * len * t, py = y + Math.sin(a + bend * t / 2) * len * t;
      L.push([px - Math.sin(aa) * w, py + Math.cos(aa) * w]);
      R.unshift([px + Math.sin(aa) * w, py - Math.cos(aa) * w]);
    }
    return L.concat(R);
  }
  function rect(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }

  /* ---------- Cloth: collects shapes, then sews them ---------- */

  // Kinds tell the shader how a stitch lives once it is sewn.
  var K = { still: 0, water: 1, boat: 2, sway: 3, snow: 4, bird: 5, star: 6 };

  function Cloth(w, h, opt) {
    opt = opt || {};
    this.w = Math.round(w); this.h = Math.round(h);
    this.u = opt.unit || 1;            // stitch scale
    this.rand = rng(opt.seed || 7);
    this.shapes = []; this.lines = [];
    var c = this.cv = document.createElement('canvas');
    c.width = this.w; c.height = this.h;
    this.cx = c.getContext('2d', { willReadFrequently: true });
    // the applique layer: cut cloth laid under the thread so colours stay full
    var b = this.under = document.createElement('canvas');
    b.width = this.w; b.height = this.h; this.ux = b.getContext('2d');
  }
  Cloth.prototype.shape = function (pts, o) {
    o = o || {};
    var id = this.shapes.length + 1, c = this.cx;
    if (!o.hollow) {
      c.fillStyle = 'rgb(' + (id & 255) + ',' + ((id * 7 + 13) & 255) + ',' + (id >> 8) + ')';
      c.beginPath();
      for (var i = 0; i < pts.length; i++) c[i ? 'lineTo' : 'moveTo'](pts[i][0], pts[i][1]);
      c.closePath(); c.fill();
      if (!o.bare && o.kind !== K.boat && o.kind !== K.sway && !(o.kind > K.sway && o.kind < K.snow)) {
        var b = this.ux, f = hex(Array.isArray(o.c) ? o.c[0] : o.c).map(function (v) { return Math.round(v * 255 * .88); });
        b.fillStyle = 'rgb(' + f.join(',') + ')';
        b.beginPath();
        for (i = 0; i < pts.length; i++) b[i ? 'lineTo' : 'moveTo'](pts[i][0], pts[i][1]);
        b.closePath(); b.fill();
      }
    }
    o.pts = pts; o.id = id;
    this.shapes.push(o);
    if (o.edge) this.line(pts.concat([pts[0]]), { c: o.edge, kind: o.kind, group: o.group, width: o.edgeWidth });
    return this;
  };
  // Lettering as a shape. `stroke` widens the letters into an outline patch.
  Cloth.prototype.letters = function (str, font, x, y, o, stroke) {
    var id = this.shapes.length + 1, c = this.cx, b = this.ux, m, col;
    c.font = b.font = font; m = c.measureText(str);
    c.lineJoin = b.lineJoin = 'round';
    c.fillStyle = c.strokeStyle = 'rgb(' + (id & 255) + ',' + ((id * 7 + 13) & 255) + ',' + (id >> 8) + ')';
    col = hex(Array.isArray(o.c) ? o.c[0] : o.c).map(function (v) { return Math.round(v * 255 * .88); });
    b.fillStyle = b.strokeStyle = 'rgb(' + col.join(',') + ')';
    [c, b].forEach(function (q) {
      if (stroke) { q.lineWidth = stroke; q.strokeText(str, x, y); }
      q.fillText(str, x, y);
    });
    var pad = (stroke || 0) / 2 + 4;
    o.id = id; o.pts = rect(x - m.actualBoundingBoxLeft - pad, y - m.actualBoundingBoxAscent - pad, m.actualBoundingBoxLeft + m.actualBoundingBoxRight + pad * 2, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + pad * 2);
    this.shapes.push(o);
    return this;
  };
  Cloth.prototype.line = function (pts, o) { this.lines.push({ pts: pts, o: o || {}, at: this.shapes.length }); return this; };

  Cloth.prototype.sew = function () {
    var W = this.w, H = this.h, u = this.u, rand = this.rand, self = this;
    var px = this.cx.getImageData(0, 0, W, H).data;
    var out = { main: [], sun: [], boat: [], under: this.under };

    function idAt(x, y) {
      x |= 0; y |= 0;
      if (x < 0 || y < 0 || x >= W || y >= H) return 0;
      var i = (y * W + x) * 4, id = px[i] + (px[i + 2] << 8);
      // antialiased edge pixels carry a blended, invalid id: reject them
      return px[i + 1] === ((id * 7 + 13) & 255) ? id : -1;
    }
    function emit(x, y, a, l, c, o, wd) {
      var j = (rand() - .5) * (o.vary === undefined ? .09 : o.vary);
      out[o.group || 'main'].push([x, y, a, l, c[0] + j, c[1] + j, c[2] + j, o.kind || 0, wd]);
    }

    this.shapes.forEach(function (s) {
      if (s.hollow) return;
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      s.pts.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      var cols = (Array.isArray(s.c) ? s.c : [s.c]).map(hex);
      var len = (s.len || 9) * u, gap = (s.gap || 3.4) * u, row = (s.row || 4.3) * u, wd = (s.width || 2.9) * u;
      var per = len + gap, band = s.band || 1;
      function put(x, y, a, r) {
        if (x < -20 || y < -20 || x > W + 20 || y > H + 20) return;
        if (idAt(x, y) !== s.id) return;
        var dx = Math.cos(a) * len * .42, dy = Math.sin(a) * len * .42, l = len;
        // pull a stitch in when either end would cross into another shape
        var e = idAt(x + dx, y + dy), f = idAt(x - dx, y - dy);
        if ((e !== s.id && e > 0) || (f !== s.id && f > 0) || e < 0 || f < 0) l = len * .6;
        var col = cols[((Math.floor(r / band) % cols.length) + cols.length) % cols.length];
        emit(x + (rand() - .5) * .6, y + (rand() - .5) * .6, a + (rand() - .5) * .07, l * (.9 + rand() * .2), col, s, wd);
      }
      if (s.ring) {
        var cx = s.ring[0], cy = s.ring[1], sq = s.ring[2] || 1;
        var R = 0;
        s.pts.forEach(function (p) { R = Math.max(R, Math.hypot(p[0] - cx, (p[1] - cy) / sq)); });
        for (var r = row * .6, k = 0; r < R; r += row, k++) {
          var n = Math.max(4, Math.floor(TAU * r / per));
          for (var i = 0; i < n; i++) {
            var a = (i + (k % 2) * .5) / n * TAU;
            put(cx + Math.cos(a) * r, cy + Math.sin(a) * r * sq, Math.atan2(Math.cos(a) * sq, -Math.sin(a)), k);
          }
        }
      } else if (s.wave) {
        var A = s.wave[0], q = TAU / s.wave[1], ph = s.wave[2] || 0, B = Math.abs(A);
        for (var y = y0 - B, m = 0; y < y1 + B; y += row, m++) {
          for (var x = x0 + (m % 2) * per / 2; x < x1; x += per) {
            var f = q * x + ph * m;
            put(x, y + Math.sin(f) * A, Math.atan(Math.cos(f) * A * q), m);
          }
        }
      } else {
        var an = s.a || 0, ca = Math.cos(an), sa = Math.sin(an);
        var mx = (x0 + x1) / 2, my = (y0 + y1) / 2, D = Math.hypot(x1 - x0, y1 - y0) / 2 + per;
        for (var v = -Math.ceil(D / row), V = -v; v <= V; v++) {
          for (var g = -D + (((v % 2) + 2) % 2) * per / 2; g < D; g += per) put(mx + ca * g - sa * v * row, my + sa * g + ca * v * row, an, v + 1000);
        }
      }
    });

    this.lines.forEach(function (L) {
      var o = L.o, len = (o.len || 7.5) * u, gap = (o.gap || 2.6) * u, wd = (o.width || 2.8) * u, c = hex(o.c);
      var carry = len / 2, P = L.pts;
      for (var i = 0; i + 1 < P.length; i++) {
        var ax = P[i][0], ay = P[i][1], dx = P[i + 1][0] - ax, dy = P[i + 1][1] - ay, d = Math.hypot(dx, dy);
        if (!d) continue;
        while (carry < d) {
          if (idAt(ax + dx * carry / d, ay + dy * carry / d) <= L.at) emit(ax + dx * carry / d, ay + dy * carry / d, Math.atan2(dy, dx), len, c, o, wd);
          carry += len + gap;
        }
        carry -= d;
      }
    });
    self.cv.width = self.cv.height = 0;
    return out;
  };

  /* ---------- Picture 1: morning on a river in Bangladesh ---------- */

  function layout(w, h) {
    var tall = w < h * .85;
    var S = Math.max(.5, Math.min(w / 1440, h / 820, 1.7));
    if (tall) S = Math.max(.5, Math.min(w / 640, h / 1250));
    if (tall && h < 640) return { w: w, h: h, tall: tall, S: S * .92, hy: h * .775, sun: [w * .78, h * .72, 74 * S], boat: [w * .46, h * .885] }; // small phones: the words need the room
    return {
      w: w, h: h, tall: tall, S: S,
      hy: h * (tall ? .665 : .645),
      sun: tall ? [w * .72, h * .575, 96 * S] : [w * .715, h * .40, 122 * S],
      boat: tall ? [w * .43, h * .79] : [w * .515, h * .79]
    };
  }

  function drawBoat(k, L, flip) { // flip: the bow points right
    var x = L.boat[0], y = L.boat[1], s = L.S * (L.tall ? 1.02 : 1.12), m = flip ? -1 : 1;
    var g = { group: 'boat', kind: K.boat };
    function P(a) { return a.map(function (p) { return [x + p[0] * s * m, y + p[1] * s]; }); }
    function sh(p, o) { o.group = 'boat'; o.kind = K.boat; o.len = o.len || 7; o.gap = 1.1; o.row = 2.75; o.width = 3.1; k.shape(P(p), o); }
    // mast and the patched sail
    sh(rect(-6, -232, 6, 236), { c: '#5b2a17', a: Math.PI / 2 });
    var sail = curve([[4, -226], [70, -214], [112, -160], [118, -92], [104, -46]]).concat(curve([[104, -46], [60, -58], [4, -52]]));
    sh(sail, { c: ['#fff3d6', '#fff3d6', '#fff3d6', '#e8303f', '#e8303f', '#fff3d6', '#fff3d6', '#fff3d6', '#0c7a5b', '#0c7a5b'], a: -.06, edge: '#7a0019' });
    sh(rect(46, -152, 30, 28), { c: '#f7a51c', a: Math.PI / 2, edge: '#7a0019' });
    // hooped canopy
    sh(ellipse(-92, -10, 62, 50, Math.PI, TAU), { c: ['#f7a51c', '#f7a51c', '#d9671b'], ring: [x - 92 * s * m, y - 10 * s, .8], edge: '#7a0019' });
    sh(ellipse(-92, -8, 26, 28, Math.PI, TAU), { c: '#4a1420', a: Math.PI / 2 });
    // the boatman, standing at the stern with an oar
    sh(curve([[128, -14], [126, -46], [134, -70], [150, -70], [156, -46], [154, -14]]), { c: '#0f86bd', a: Math.PI / 2, edge: '#083f63' });
    sh(rect(127, -26, 28, 24), { c: ['#e8303f', '#fff3d6'], a: 0 });
    sh(ellipse(143, -83, 10, 12), { c: '#6a3a22', ring: [x + 143 * s * m, y - 83 * s] });
    sh([[131, -88], [143, -100], [156, -88]], { c: '#fff3d6', a: 0 });
    k.line(P([[126, -62], [172, -34], [226, 52]]), { c: '#5b2a17', group: 'boat', kind: K.boat, width: 3.4 });
    // hull: long, low, with both ends lifted
    var top = curve([[-232, -62], [-186, -20], [-96, 2], [20, 6], [130, -2], [196, -26], [236, -74]]);
    var bot = curve([[236, -74], [206, 2], [128, 38], [10, 48], [-104, 40], [-190, 10], [-232, -62]]);
    sh(top.concat(bot), { c: ['#8d1230', '#8d1230', '#8d1230', '#f7a51c', '#0c7a5b', '#0c7a5b', '#5b1024', '#5b1024'], wave: [-15 * s, 940 * s], row: 4.1, edge: '#3d0b18' });
    k.line(P(top), { c: '#ffd46b', group: 'boat', kind: K.boat, width: 3.6 });
  }

  function drawSun(k, L, colours, edge) {
    var s = L.sun;
    k.shape(ellipse(s[0], s[1], s[2], s[2]), { c: colours, ring: [s[0], s[1]], group: 'sun', len: 9, vary: .05 });
    for (var i = 0; i < 2; i++) k.line(ellipse(s[0], s[1], s[2] + (10 + i * 12) * L.S, s[2] + (10 + i * 12) * L.S), { c: edge, group: 'sun', width: 2.6 });
  }

  function lotus(k, x, y, s, kind, cols, base) {
    cols = cols || ['#f27b95', '#f9a9b8', '#ffd6da'];
    base = base || {};
    function pet(a, len, wd, c, e) {
      k.shape(leaf(x, y, a, len * s, wd * s), { c: c, a: a, kind: kind, edge: e, len: 7, vary: .06 });
    }
    [-.12, Math.PI + .12].forEach(function (a) { pet(a, 58, 22, cols[0], '#a81f4b'); });
    [-.55, Math.PI + .55].forEach(function (a) { pet(a, 64, 26, cols[0], '#a81f4b'); });
    [-1.02, Math.PI + 1.02].forEach(function (a) { pet(a, 68, 28, cols[1], '#a81f4b'); });
    pet(-Math.PI / 2, 74, 32, cols[2], '#a81f4b');
    [-1.32, Math.PI + 1.32].forEach(function (a) { pet(a, 52, 22, cols[2], '#c43c62'); });
  }

  function lilyPad(k, x, y, r, cols, edge) {
    k.shape(ellipse(x, y, r, r * .36), { c: cols, ring: [x, y, .36], kind: K.water, edge: edge, len: 8 });
  }

  function fish(k, x, y, s, dir, c1, c2) {
    var a = dir < 0 ? Math.PI : 0;
    k.shape([[x - dir * 6 * s, y], [x - dir * 34 * s, y - 20 * s], [x - dir * 26 * s, y], [x - dir * 34 * s, y + 20 * s]], { c: c2, a: .4, kind: K.water, edge: '#0a2f4f', len: 6 });
    k.shape(leaf(x - dir * 10 * s, y, a, 100 * s, 42 * s), { c: [c1, c1, c2], a: Math.PI / 2, kind: K.water, edge: '#0a2f4f', len: 6 });
    k.shape(ellipse(x + dir * 72 * s, y - 4 * s, 5 * s, 5 * s), { c: '#0a2f4f', ring: [x + dir * 72 * s, y - 4 * s], kind: K.water, len: 4 });
  }

  function palm(k, x, base, H, lean, s) {
    var tx = x + lean, ty = base - H, w = 7 * s;
    var Lft = curve([[x - w, base], [x - w * .7 + lean * .25, base - H * .45], [tx - w * .5, ty]]);
    var Rgt = curve([[tx + w * .5, ty], [x + w * .7 + lean * .25, base - H * .45], [x + w, base]]);
    k.shape(Lft.concat(Rgt), { c: ['#7a4524', '#9c5e31'], a: Math.atan2(-H, lean), len: 7, row: 3.4 });
    var G = ['#0c7a5b', '#0a5f49', '#2f9a4d'];
    [-2.95, -2.45, -1.95, -1.45, -.95, -.45, .1, 3.0, 3.35].forEach(function (a, i) {
      var b = (Math.cos(a) >= 0 ? 1 : -1) * .95;
      k.shape(leaf(tx, ty, a, (76 + (i * 13 % 20)) * s, 21 * s, b), { c: G[i % 3], a: a + b * .5, kind: K.sway + .5, edge: '#06382c', len: 7, row: 3.3, gap: 1.8 });
    });
    [[-7, 6], [6, 8], [0, 13]].forEach(function (p) { k.shape(ellipse(tx + p[0] * s, ty + p[1] * s, 6 * s, 7 * s), { c: '#d9671b', ring: [tx + p[0] * s, ty + p[1] * s], len: 5 }); });
  }

  function hut(k, x, base, s, wall, roof) {
    k.shape(rect(x - 44 * s, base - 46 * s, 88 * s, 46 * s), { c: wall, a: 0, edge: '#5b1024' });
    k.shape(rect(x - 10 * s, base - 34 * s, 20 * s, 34 * s), { c: '#5b1024', a: Math.PI / 2 });
    k.shape(rect(x + 20 * s, base - 32 * s, 13 * s, 13 * s), { c: '#ffd46b', a: 0, len: 5 });
    k.shape(curve([[x - 64 * s, base - 40 * s], [x - 34 * s, base - 82 * s], [x, base - 98 * s], [x + 34 * s, base - 82 * s], [x + 64 * s, base - 40 * s]]).concat(curve([[x + 64 * s, base - 40 * s], [x, base - 52 * s], [x - 64 * s, base - 40 * s]])), { c: roof, a: Math.PI / 2, edge: '#5b1024' });
  }

  function hills(w, y, amp, n, seed, bottom) {
    var r = rng(seed), p = [];
    for (var i = 0; i <= n; i++) p.push([w * (i / n * 1.1 - .05), y - r() * amp]);
    return curve(p).concat([[w * 1.05, bottom], [-w * .05, bottom]]);
  }

  // the boat on its own cloth, so the world can slide past behind it
  function afloat(w, h, u) { var k = new Cloth(w, h, { unit: u, seed: 17 }); drawBoat(k, layout(w, h), true); return k.sew(); }

  function morning(w, h, u, boat) {
    var L = layout(w, h), k = new Cloth(w, h, { unit: u, seed: 11 }), S = L.S, hy = L.hy, i;
    // sky: tone on tone, so words can sit on it
    k.shape(rect(0, 0, w, h), { bare: 1, c: ['#ffbe42', '#ffbb3a', '#ffb834'], wave: [5, 260, .16], len: 12, gap: 9, row: 9, vary: .02, width: 2.2 });
    drawSun(k, L, ['#e8303f', '#f0444a'], '#f06a2c');
    // far treeline, then fields
    k.shape(hills(w, hy - 14 * S, 34 * S, 13, 5, hy + 6), { c: ['#1f8f6b', '#17805f'], a: 0 });
    k.shape(hills(w, hy - 2 * S, 14 * S, 7, 9, hy + 26 * S), { c: ['#7cb342', '#9ccc3c', '#5a9e3a'], a: 0, band: 2 });
    // village on the left bank
    var bx = L.tall ? w * .02 : w * .05;
    k.shape(curve([[-60, hy - 34 * S], [bx + 150 * S, hy - 30 * S], [bx + 330 * S, hy + 6 * S], [bx + 440 * S, hy + 34 * S]]).concat([[-60, hy + 60 * S]]), { c: ['#2f9a4d', '#0c7a5b', '#58a83f'], a: .1, band: 2, edge: '#0a5f49' });
    if (L.tall) {
      palm(k, bx + 26 * S, hy - 20 * S, 150 * S, 26 * S, S);
      hut(k, bx + 104 * S, hy - 12 * S, S, ['#f27b95', '#e8607f'], ['#c98a2b', '#a96a1e']);
      palm(k, bx + 192 * S, hy - 4 * S, 118 * S, 30 * S, S * .86);
    } else {
      // words sit in this corner of the sky, so the left bank stays low
      hut(k, bx + 40 * S, hy - 14 * S, S * .62, ['#f7a51c', '#ffc247'], ['#9c5e31', '#7a4524']);
      hut(k, bx + 118 * S, hy - 8 * S, S * .7, ['#0f86bd', '#2a9bcf'], ['#c98a2b', '#a96a1e']);
    }
    // right bank
    k.shape(curve([[w * (L.tall ? .8 : .74), hy + 32 * S], [w * (L.tall ? .93 : .86), hy - 12 * S], [w * 1.05, hy - 34 * S]]).concat([[w * 1.05, hy + 54 * S]]), { c: ['#2f9a4d', '#0c7a5b', '#58a83f'], a: -.1, band: 2, edge: '#0a5f49' });
    if (L.tall) palm(k, w * .955, hy - 8 * S, 128 * S, -14 * S, S * .9);
    else {
      palm(k, w * .848, hy - 2 * S, 172 * S, -22 * S, S);
      palm(k, w * .985, hy - 20 * S, 206 * S, -26 * S, S * 1.08);
      hut(k, w * .912, hy + 2 * S, S * 1.12, ['#f27b95', '#e8607f'], ['#c98a2b', '#a96a1e']);
    }
    // river
    k.shape(rect(0, hy + 24 * S, w, h), { c: ['#0f86bd', '#1493c9', '#0f86bd', '#0b73a8', '#0f86bd', '#36a9d6', '#1493c9'], wave: [4, 150, .09], kind: K.water, len: 12, gap: 3.6, row: 4.5 });
    // sun's path on the water
    for (i = 0; i < 6; i++) k.shape(ellipse(L.sun[0] + ((i % 2) - .5) * 26 * S, hy + (44 + i * 21) * S, (100 - i * 12) * S, 5.5 * S), { c: ['#ff8a4a', '#ffc247'], a: 0, kind: K.water, len: 11 });
    if (boat) drawBoat(k, L, true);
    // foreground: water lilies and a hilsa
    var f = L.tall ? .8 : 1;
    lilyPad(k, w * .06, h - 40 * S, 96 * S, ['#2f9a4d', '#0c7a5b'], '#06382c');
    lilyPad(k, w * (L.tall ? .3 : .19), h - 18 * S, 84 * S, ['#58a83f', '#2f9a4d'], '#06382c');
    lotus(k, w * .085, h - 46 * S, 1.25 * S * f, K.water);
    if (!L.tall) lotus(k, w * .205, h - 26 * S, .9 * S, K.water);
    lilyPad(k, w * (L.tall ? .93 : .84), h - 26 * S, 110 * S, ['#2f9a4d', '#0c7a5b'], '#06382c');
    lotus(k, w * (L.tall ? .925 : .83), h - 34 * S, 1.1 * S * f, K.water);
    fish(k, w * (L.tall ? .62 : .36), h - (L.tall ? 62 : 74) * S, .95 * S, 1, '#dfeaf0', '#8fb9cf');
    // birds
    [[.52, .17, 1], [.565, .13, .8], [.60, .2, .7], [.9, .16, .9]].forEach(function (b) {
      if (L.tall && b[0] < .55) return;
      if (!L.tall) b = [b[0] + .09, b[1] + .05, b[2]];
      var x = w * b[0], y = L.tall ? h * (.40 + b[1] * .3) : h * b[1], s = (L.tall ? 34 : 30) * S * b[2];
      if (!L.tall) k.line(curve([[x - s, y - s * .35], [x - s * .45, y - s * .5], [x, y], [x + s * .45, y - s * .5], [x + s, y - s * .35]]), { c: '#7a0019', kind: K.bird, width: 3, len: 5.4, gap: 1.2 });
    });
    return k.sew();
  }

  /* ---------- Picture 2: the same moment, evening on the Mississippi ---------- */

  function evening(w, h, u, boat) {
    var L = layout(w, h), k = new Cloth(w, h, { unit: u, seed: 23 }), S = L.S, hy = L.hy, i, r = rng(3);
    k.shape(rect(0, 0, w, h), { bare: 1, c: ['#1b316d', '#1a2f69', '#1e3675'], wave: [5, 260, .16], len: 12, gap: 9, row: 9, vary: .03, width: 2.2 });
    drawSun(k, L, ['#fdf3d0', '#f7e6b0'], '#8ea6e0');
    // stars
    for (i = 0; i < 46; i++) {
      var sx = r() * w, sy = r() * hy * .72, z = (3 + r() * 5) * S + 2;
      if (Math.hypot(sx - L.sun[0], sy - L.sun[1]) < L.sun[2] * 1.4) continue;
      if (L.tall ? sy < h * .36 : sx < w * .62 && sy < h * .36) continue; // keep the words clear
      k.line([[sx - z, sy], [sx + z, sy]], { c: '#ffe9a8', kind: K.star, len: z * 1.6 / u, width: 2 });
      k.line([[sx, sy - z], [sx, sy + z]], { c: '#ffe9a8', kind: K.star, len: z * 1.6 / u, width: 2 });
    }
    // downtown Minneapolis
    var cx = L.tall ? w * .32 : w * .42, B = hy - 6 * S, q = L.tall ? .82 : .9;
    function tower(x, tw, th, c, o) {
      x = cx + x * S * q; tw *= S * q; th *= S * q;
      var top = B - th;
      if (o === 'dome') k.shape(ellipse(x + tw / 2, top, tw * .42, 22 * S * q, Math.PI, TAU), { c: '#dfe7ff', a: Math.PI / 2, edge: '#fdf3d0' });
      if (o === 'step') k.shape(rect(x + tw * .2, top - 26 * S * q, tw * .6, 28 * S * q), { c: c, a: Math.PI / 2, edge: '#93a8dd' });
      if (o === 'point') k.shape([[x, top + 2], [x + tw / 2, top - 44 * S * q], [x + tw, top + 2]], { c: c, a: Math.PI / 2, edge: '#93a8dd' });
      k.shape(rect(x, top, tw, th), { c: c, a: Math.PI / 2, edge: '#93a8dd' });
      for (var yy = top + 12 * S; yy < B - 60 * S * q; yy += 13 * S) for (var xx = x + 7 * S; xx < x + tw - 6 * S; xx += 10 * S)
        if (r() > .42) k.line([[xx, yy], [xx + 6 * S, yy]], { c: r() > .25 ? '#ffc247' : '#fff3d6', len: 5.5 * S / u, width: 3.2, kind: r() > .8 ? K.star : 0 });
    }
    var N = ['#33509f', '#2c468f'], N2 = ['#425fb2', '#3a56a6'];
    tower(-300, 60, 84, N2); tower(-228, 52, 128, N, 'step'); tower(-166, 66, 104, N2);
    tower(-94, 62, 236, N, 'step');                     // stepped tower
    tower(-20, 56, 168, N2, 'point');
    tower(48, 72, 262, ['#4a69bf', '#3f5db0']);          // tall glass slab
    tower(132, 60, 238, N, 'dome');                      // round-crowned tower
    tower(204, 70, 142, N2, 'step'); tower(286, 56, 104, N); tower(354, 62, 74, N2);
    // the far shore under snow, with pines down to the waterline
    k.shape(hills(w, hy - 4 * S, 18 * S, 11, 5, hy + 34 * S), { c: ['#e9f0ff', '#cfdcf7'], a: 0 });
    var gapL = L.tall ? -1 : w * .25, gapR = L.tall ? w * .56 : w * .60, p1 = rng(12);
    for (var tx = -10; tx < w + 40; tx += (17 + p1() * 17) * S) {
      var thin = tx > gapL && tx < gapR, ph = (thin ? 20 + p1() * 16 : 44 + p1() * 50) * S, tb = hy + (14 + p1() * 9) * S, pw = ph * .34;
      if (thin && p1() < .35) continue;
      k.shape([[tx - pw, tb], [tx, tb - ph], [tx + pw, tb]], { c: p1() > .5 ? ['#0c6b54', '#0a5a47'] : ['#0f7a5f', '#0c6b54'], a: 0, row: 3.6, len: 7, edge: '#06382c' });
      k.line([[tx - pw * .5, tb - ph * .42], [tx, tb - ph * .97]], { c: '#f3f7ff', width: 3 });
    }
    // the lake: long, level ripples, where the river ran in waves
    k.shape(rect(0, hy + 24 * S, w, h), { c: ['#1b4183', '#1f4a92', '#234f97', '#2b5cab', '#1f4a92', '#3f70c0', '#1b4183'], wave: [1.6, 420, .05], kind: K.water, len: 15, gap: 4, row: 4.5 });
    k.line([[0, hy + 27 * S], [w, hy + 27 * S]], { c: '#f3f7ff', width: 3.4, len: 11 });
    // the shore lights and the towers, upside down in still water
    for (i = 0; i < 9; i++) { var lx = cx + (-250 + i * 70) * S * q; for (var ly = 0; ly < 4 + (i * 7) % 4; ly++) k.line([[lx - (9 - ly) * S, hy + (42 + ly * 11) * S], [lx + (9 - ly) * S, hy + (42 + ly * 11) * S]], { c: ly % 2 ? '#ffc247' : '#ffd98a', width: 3, kind: K.water, len: 9 }); }
    // moonlight and city light on the water
    for (i = 0; i < 6; i++) k.shape(ellipse(L.sun[0] + ((i % 2) - .5) * 26 * S, hy + (62 + i * 20) * S, (100 - i * 12) * S, 5 * S), { c: ['#fdf3d0', '#a9bdf0'], a: 0, kind: K.water, len: 11 });
    if (boat) drawBoat(k, L, true);
    // near bank: snow and pines, ice where the lilies were
    k.shape(curve([[-60, h - 96 * S], [w * .1, h - 74 * S], [w * .22, h - 26 * S], [w * .3, h + 30]]).concat([[-60, h + 30]]), { c: ['#f3f7ff', '#dbe6fb', '#e9f0ff'], a: .16, edge: '#a9bdf0' });
    k.shape(curve([[w * .8, h + 30], [w * .87, h - 34 * S], [w * .95, h - 66 * S], [w * 1.05, h - 80 * S]]).concat([[w * 1.05, h + 30]]), { c: ['#f3f7ff', '#dbe6fb', '#e9f0ff'], a: -.16, edge: '#a9bdf0' });
    function pine(x, base, s) {
      k.shape(rect(x - 5 * s, base - 16 * s, 10 * s, 20 * s), { c: '#5b2a17', a: Math.PI / 2 });
      for (var j = 0; j < 4; j++) {
        var ww = (54 - j * 11) * s, yy = base - (14 + j * 30) * s;
        k.shape([[x - ww, yy], [x, yy - 50 * s], [x + ww, yy]], { c: ['#0c7a5b', '#0a5f49'], a: 0, edge: '#06382c', kind: K.sway + .2, row: 3.4, gap: 2 });
        k.line([[x - ww * .9, yy - 3 * s], [x - ww * .1, yy - 41 * s]], { c: '#f3f7ff', width: 4, kind: K.sway + .2 });
      }
    }
    pine(w * .045, h - 58 * S, 1.25 * S); if (!L.tall) pine(w * .125, h - 38 * S, .95 * S); pine(w * .94, h - 48 * S, 1.2 * S);
    // an ice-fishing house pulled up on the bank
    (function (x, b, z) {
      k.shape(rect(x + 20 * z, b - 86 * z, 8 * z, 26 * z), { c: '#33302f', a: Math.PI / 2 });
      k.shape(rect(x - 38 * z, b - 56 * z, 76 * z, 56 * z), { c: ['#c41f33', '#a81a2c'], a: Math.PI / 2, edge: '#4a0614' });
      k.shape([[x - 48 * z, b - 54 * z], [x - 38 * z, b - 74 * z], [x + 40 * z, b - 74 * z], [x + 48 * z, b - 54 * z]], { c: ['#f3f7ff', '#dbe6fb'], a: 0, edge: '#a9bdf0' });
      k.shape(rect(x - 28 * z, b - 40 * z, 22 * z, 40 * z), { c: '#5b2a17', a: Math.PI / 2 });
      k.shape(rect(x + 7 * z, b - 40 * z, 19 * z, 17 * z), { c: '#ffc247', a: 0, len: 5, edge: '#f3f7ff' });
    })(w * (L.tall ? .62 : .85), h - (L.tall ? 34 : 14) * S, (L.tall ? .7 : .95) * S);
    [[.36, 70, 58], [L.tall ? .62 : .64, 34, L.tall ? 84 : 60], [.5, 26, 46]].forEach(function (f) {
      k.shape(ellipse(w * f[0], h - f[1] * S, f[2] * S, 11 * S), { c: ['#f3f7ff', '#cfdcf7'], a: 0, kind: K.water, edge: '#8ea6e0' });
    });
    // snow
    var flakes = Math.round(w * h / 5200);
    for (i = 0; i < flakes; i++) {
      var fx = r() * w, fy = r() * h;
      k.line([[fx, fy], [fx + 3.4, fy]], { c: '#ffffff', kind: K.snow, len: 3 / u, width: 2.6 + r() * 1.6 });
    }
    return k.sew();
  }

  /* ---------- Picture 3: the lotus at the centre of a nakshi kantha ---------- */

  function gathering(w, h, u) {
    var L = layout(w, h), k = new Cloth(w, h, { unit: u, seed: 31 }), i, j;
    var cx = L.tall ? w * .5 : w * .70, cy = L.tall ? h * .325 : h * .515, R = L.tall ? Math.min(w * .46, h * .27) : Math.min(w * .27, h * .425);
    k.shape(rect(0, 0, w, h), { bare: 1, c: ['#86081f', '#8b0c25', '#7d0019'], ring: [cx, cy], len: 10, gap: 8, row: 9, vary: .03, width: 2.2 });
    var gold = '#ffcc33', pink = '#f27b95', rose = '#f9a9b8', pale = '#ffe3e2', green = '#2f9a4d', deep = '#0c7a5b', blue = '#1493c9', red = '#e8303f';
    function P(a, r) { return [cx + Math.cos(a) * r * R, cy + Math.sin(a) * r * R]; }
    function ringOf(n, r0, len, wd, cols, edge, off, kind) {
      for (var i = 0; i < n; i++) {
        var a = (i + (off || 0)) / n * TAU - Math.PI / 2, p = P(a, r0);
        k.shape(leaf(p[0], p[1], a, len * R, wd * R), { c: cols[i % cols.length], a: a, edge: edge, len: 7, kind: kind || 0 });
      }
    }
    // outer wheel
    k.shape(ellipse(cx, cy, R, R), { c: ['#0b6fa3', '#1493c9'], ring: [cx, cy], edge: gold });
    ringOf(32, .87, .12, .1, [gold, red], '#4a0614', 0);
    k.line(ellipse(cx, cy, R * .86, R * .86), { c: '#ffe3e2', width: 3.4 });
    // leaves, then three rounds of petals
    ringOf(16, .50, .34, .15, [green, deep], '#06382c', .5);
    ringOf(16, .30, .50, .19, [pink], '#a81f4b', 0);
    ringOf(12, .20, .42, .19, [rose], '#a81f4b', .5);
    ringOf(8, .10, .34, .19, [pale], '#c43c62', 0);
    k.shape(ellipse(cx, cy, R * .15, R * .15), { c: [gold, '#f7a51c'], ring: [cx, cy], edge: '#7a0019' });
    for (i = 0; i < 8; i++) { var d = P(i / 8 * TAU, .085); k.shape(ellipse(d[0], d[1], R * .017, R * .017), { c: '#7a0019', ring: d, len: 4 }); }
    // running vine round the medallion
    var vine = [];
    for (i = 0; i <= 240; i++) { var a = i / 240 * TAU, rr = 1.075 + Math.sin(a * 16) * .028; vine.push(P(a, rr)); }
    k.line(vine, { c: '#7ec46b', width: 3.2 });
    for (i = 0; i < 32; i++) { var va = (i + .5) / 32 * TAU, vp = P(va, 1.075 + Math.sin(va * 16) * .028); k.shape(leaf(vp[0], vp[1], va + (i % 2 ? .9 : -.9) + (i % 2 ? 0 : Math.PI), R * .085, R * .045), { c: i % 2 ? '#7ec46b' : gold, a: va, len: 6 }); }
    // paisley kalkas
    function kalka(x, y, s, a, flip) {
      function T(px, py) { px *= flip * s; py *= s; return [x + px * Math.cos(a) - py * Math.sin(a), y + px * Math.sin(a) + py * Math.cos(a)]; }
      var pts = curve([[0, 46], [-38, 30], [-48, -8], [-32, -50], [2, -88], [44, -100], [66, -78], [52, -58], [34, -64], [24, -46], [40, -18], [36, 26]], true).map(function (p) { return T(p[0], p[1]); });
      var m = T(-3, 0), z;
      k.shape(pts, { c: [gold, '#f7a51c', red, red, deep, green], ring: m, edge: '#ffe3e2', len: 7 });
      for (z = 0; z < 6; z++) k.shape(leaf(m[0], m[1], z / 6 * TAU, 21 * s, 12 * s), { c: rose, a: z / 6 * TAU, len: 6, edge: '#7a0019' });
      k.shape(ellipse(m[0], m[1], 5 * s, 5 * s), { c: '#7a0019', ring: m, len: 4 });
    }
    var ks = R / 330;
    if (!L.tall) {
      [[1, -.80, -.6], [1, .80, 2.5], [-1, .80, -2.5], [-1, -.80, .6]].forEach(function (q) { kalka(cx + q[0] * R * 1.0, cy + q[1] * R * 1.0, ks * .74, q[2], q[0]); });
    }
    // borders top and bottom, like the paar of a sari
    var bh = Math.max(16, 26 * L.S), edges = L.tall ? [h - bh] : [0, h - bh];
    edges.forEach(function (y) {
      k.shape(rect(0, y, w, bh), { c: [deep, '#0a5f49'], a: 0 });
      for (j = 0; j < w + bh; j += bh * 1.1) {
        k.shape([[j, y + bh - 3], [j + bh * .5, y + 4], [j + bh, y + bh - 3]], { c: (Math.round(j / (bh * 1.1)) % 2) ? gold : '#f27b95', a: 0, len: 6 });
      }
      k.line([[0, y ? y - 6 : bh + 6], [w, y ? y - 6 : bh + 6]], { c: gold, width: 3.2 });
    });
    var done = k.sew(); done.hub = [cx, cy, h]; return done;
  }

  /* ---------- WebGL renderer ---------- */

  var VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 q;
  layout(location=1) in vec4 a0; layout(location=2) in vec4 c0;
  layout(location=3) in vec4 a1; layout(location=4) in vec4 c1;
  layout(location=5) in vec4 mv; // seed, order, width0, width1
  uniform vec2 res; uniform float p, t, intro, alive, dpr; uniform vec3 mouse; uniform vec2 boat, clear; uniform vec3 bloom; uniform vec4 words; uniform float quiet, tilt, slide, hy; uniform vec3 seam;
  out vec2 v; out vec3 col; out float len; out float wid; out float lift; out float ang; out float glint;
  const float PI = 3.14159265;
  vec4 live(vec4 a, float kd, float seed, out float g) {
    float k = floor(kd + .001), m = kd - k; g = 0.;
    vec2 o = a.xy;
    if (k == 1.) {
      float f = o.x*.011 + o.y*.05 + t*1.1;
      a.x += sin(o.y*.06 + t*.5)*5.; a.y += sin(f)*2.6; a.z += cos(f)*.09;
      g = pow(max(0., sin(o.x*.017 - t*.9 + o.y*.09 + seed*1.2)), 14.)*.45;
    } else if (k == 2.) {
      float r = sin(t*.8)*.018 + tilt; vec2 d = a.xy - boat;
      a.xy = boat + mat2(cos(r), sin(r), -sin(r), cos(r))*d + vec2(sin(t*.31)*7., sin(t*1.05)*4.);
      a.z += r;
    } else if (k == 3.) {
      a.x += sin(t*.9 + o.x*.02)*7.*m; a.y += sin(t*1.3 + o.x*.03 + seed)*3.*m; a.z += sin(t*.9 + o.x*.02)*.08*m;
    } else if (k == 4.) {
      float sp = 26. + seed*46.;
      a.y = mod(o.y + t*sp, res.y + 40.) - 20.; a.x = mod(o.x + sin(t*.6 + seed*20.)*22. + t*8., res.x);
      a.z = seed*6. + t*(seed - .5);
    } else if (k == 5.) {
      a.x = mod(o.x + t*9. + 60., res.x + 120.) - 60.; a.y += sin(t*1.2 + o.x*.01)*7.;
    } else if (k == 6.) {
      g = sin(t*(1.2 + seed*2.) + seed*30.)*.22;
    }
    return a;
  }
  // where the two countries meet, it is dusk
  vec3 dusk(vec3 c, vec2 x) {
    float d = (x.x - seam.x)/seam.y, k = exp(-d*d*1.2)*seam.z, up = clamp(x.y/hy, 0., 1.);
    vec3 warm = mix(vec3(.93, .36, .33), vec3(1., .56, .28), up), cool = mix(vec3(.30, .16, .44), vec3(.62, .23, .46), up);
    vec3 s = mix(warm, cool, smoothstep(-.9, .9, d));
    return mix(c, x.y > hy ? s*.62 : s, k);
  }
  void main() {
    float g0, g1, seed = mv.x;
    vec4 A = live(a0, c0.w, seed, g0), B = live(a1, c1.w, seed, g1);
    float lp = clamp((p*1.55 - mv.y*.55) / 1., 0., 1.);
    float e = lp*lp*lp*(lp*(lp*6. - 15.) + 10.);
    float hop = sin(PI*e);
    vec2 pos = mix(A.xy, B.xy, e);
    vec2 d = B.xy - A.xy;
    float far = smoothstep(4., 70., length(d)); hop *= far; // what stays, stays sewn
    pos += vec2(-d.y, d.x)*hop*(.16*(seed - .5)) + vec2(sin(seed*40.), cos(seed*57.))*hop*46.*(1. - bloom.z*.7);
    if (bloom.z > .5) { // the lotus winds in: every thread takes a turn round its centre
      vec2 r = pos - bloom.xy; float tw = (1. - e)*far*1.9*smoothstep(0., .25, e); float ct = cos(tw), st = sin(tw);
      pos = bloom.xy + mat2(ct, st, -st, ct)*r*(1. - hop*.22); 
    }
    float da = mod(B.z - A.z + PI*.5, PI) - PI*.5;
    ang = A.z + da*e + hop*(seed - .5)*5.;
    len = mix(A.w, B.w, e); wid = mix(mv.z, mv.w, e);
    col = mix(c0.rgb, c1.rgb, smoothstep(.3, .7, e)); glint = mix(g0, g1, e);
    pos.x += slide; if (seam.z > 0. && floor(c0.w + .1) != 2.) col = mix(col, dusk(col, pos)*1.06, .9);
    // sewing-in at first load
    float si = clamp((intro*1.5 - mv.y*.5 - seed*.05)*3., 0., 1.); si = si*si*(3. - 2.*si);
    if (floor(c0.w + .1) == 4. && A.y < clear.y && A.x < clear.x) len *= e;
    if (floor(c1.w + .1) == 4. && B.y < clear.y && B.x < clear.x) len *= 1. - e;
    // thread in the air keeps out of the words
    vec2 wd = max(words.xy - pos, pos - words.zw); len *= 1. - quiet*smoothstep(.06, .3, hop)*(1. - smoothstep(-30., 50., max(wd.x, wd.y)));
    len *= si; lift = hop + (1. - si)*.8;
    // the hand passing over the cloth
    vec2 md = pos - mouse.xy; float f = exp(-dot(md, md)/(105.*105.))*mouse.z;
    pos += normalize(md + .001)*f*13.; lift += f*.75; ang += f*(seed - .5)*1.1;
    float sc = 1. + lift*.35; len *= sc; wid *= sc;
    if (len < .4) { gl_Position = vec4(2.); return; }
    vec2 half_ = vec2(len*.5 + wid + 3. + lift*9., wid*.5 + 3. + lift*9.);
    v = q*half_;
    float c = cos(ang), s = sin(ang);
    vec2 w = pos + mat2(c, s, -s, c)*v;
    gl_Position = vec4(w.x/res.x*2. - 1., 1. - w.y/res.y*2., 0., 1.);
  }`;

  var FS = `#version 300 es
  precision highp float;
  in vec2 v; in vec3 col; in float len; in float wid; in float lift; in float ang; in float glint;
  uniform vec2 light; uniform float dpr;
  out vec4 o;
  float cap(vec2 p, float l, float r) { p.x = abs(p.x) - max(l*.5 - r, 0.); p.x = max(p.x, 0.); return length(p) - r; }
  void main() {
    float r = wid*.5, aa = .75/dpr;
    float d = cap(v, len, r);
    float body = 1. - smoothstep(-aa, aa, d);
    // shadow, thrown further when the thread is off the cloth
    vec2 sh = vec2(.7, 1.3) + lift*vec2(4., 8.);
    float c = cos(-ang), s = sin(-ang); sh = mat2(c, s, -s, c)*sh;
    float sd = cap(v - sh, len, r), soft = 1.1 + lift*5.;
    float shade = (1. - smoothstep(-soft, soft, sd))*mix(.34, .16, clamp(lift, 0., 1.));
    // round thread, twisted from fine strands
    float n = clamp(v.y/r, -1., 1.), z = sqrt(max(0., 1. - n*n));
    float ply = .5 + .5*sin(v.x*2.3 + v.y*2.6);
    float ends = smoothstep(0., 1.6, len*.5 - abs(v.x));
    vec2 tan_ = vec2(cos(ang), sin(ang));
    float sheen = pow(max(0., 1. - abs(dot(tan_, light))), 3.)*pow(z, 5.);
    vec3 k = col*(.76 + .34*z)*(.92 + .12*ply)*mix(.72, 1., ends);
    k += sheen*.17 + glint;
    k *= 1. - .10*n*(tan_.x);
    float a = body + shade*(1. - body);
    o = vec4(k*body, a);
  }`;

  var BV = `#version 300 es
  layout(location=0) in vec2 q; out vec2 u; void main() { u = q*.5 + .5; u.y = 1. - u.y; gl_Position = vec4(q, 0., 1.); }`;
  var BF = `#version 300 es
  precision highp float;
  in vec2 u; out vec4 o; uniform vec2 res; uniform float intro; uniform vec3 g0, g1, bloom; uniform float p; uniform vec2 light; uniform sampler2D u0, u1; uniform float slide, off, hy; uniform vec3 seam;
  float h(vec2 p) { p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float puck(vec2 x) { return n(x*vec2(.022, .055)) + .5*n(x*vec2(.05, .11)); }
  // where the two countries meet, it is dusk
  vec3 dusk(vec3 c, vec2 x) {
    float d = (x.x - seam.x)/seam.y, k = exp(-d*d*1.2)*seam.z, up = clamp(x.y/hy, 0., 1.);
    vec3 warm = mix(vec3(.93, .36, .33), vec3(1., .56, .28), up), cool = mix(vec3(.30, .16, .44), vec3(.62, .23, .46), up);
    vec3 s = mix(warm, cool, smoothstep(-.9, .9, d));
    return mix(c, x.y > hy ? s*.62 : s, k);
  }
  void main() {
    vec2 x = u*res;
    float od = bloom.z > .5 ? min(1., length(x - bloom.xy)/length(res)*1.25) : u.x*.62 + .1;
    float lp = clamp(p*1.55 - od*.55 - .22, 0., 1.);
    float m = smoothstep(.12, .5, lp);
    vec4 A = texture(u0, u), B = texture(u1, u);
    vec3 c = mix(mix(g0, A.rgb, A.a*(1. - (bloom.z > .5 ? smoothstep(.02, .3, p) : smoothstep(0., .3, lp)))), mix(g1, B.rgb, B.a*smoothstep(.55, 1., lp)), m);
    if (off > 0.) { // the river slides away to the left and the lake comes in from the right
      vec2 b = vec2(u.x + slide, u.y); bool lake = b.x >= 1.; if (lake) b.x -= 1.;
      vec4 T = lake ? texture(u1, b) : texture(u0, b); c = dusk(mix(lake ? g1 : g0, T.rgb, T.a), x); x.x += (slide - 1.)*res.x;
    }
    if (intro < 1.) c = mix(g0, c, smoothstep(u.x*.6, u.x*.6 + .4, intro));
    // the quilted pucker of layered cotton
    float a = puck(x), dx = puck(x + vec2(2., 0.)) - a, dy = puck(x + vec2(0., 2.)) - a;
    c *= 1. - dot(vec2(dx, dy), light)*.9;
    // plain weave
    float w = sin(x.x*2.1)*sin(x.y*2.1); c *= 1. + w*.028 + (h(floor(x*1.5)) - .5)*.035;
    c *= 1. - .16*pow(length(u - .5)*1.2, 3.);
    o = vec4(c, 1.);
  }`;

  function program(gl, vs, fs) {
    var P = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
      var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(P, o);
    });
    gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P));
    P.u = {};
    for (var i = 0, n = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i < n; i++) { var a = gl.getActiveUniform(P, i); P.u[a.name] = gl.getUniformLocation(P, a.name); }
    return P;
  }

  var GROUND = ['#ffb52e', '#182b63', '#7a0019'].map(hex);

  // Line up the lake and the lotus so that stitch i exists in both.
  function pair(pics, w, u) {
    var r = rng(99), n = pics.length;
    pics.forEach(function (p) {
      p.main.forEach(function (s) { s.o = s[0] / w + r() * .22; });
      p.main.sort(function (a, b) { return a.o - b.o; });
      // the lotus has no sun or boat of its own: lend it its nearest stitches
    });
    ['sun', 'boat'].forEach(function (g) {
      var need = pics[0][g].length;
      if (pics[1][g].length < need) {
        var m = pics[1].main, step = m.length / need, take = [], keep = [], next = 0;
        m.forEach(function (s, i) { if (i >= next && take.length < need) { take.push(s); next += step; } else keep.push(s); });
        pics[1][g] = take; pics[1].main = keep;
      }
    });
    var total = Math.max.apply(0, pics.map(function (p) { return p.main.length; }));
    var groups = [['main', total], ['sun', Math.max.apply(0, pics.map(function (p) { return p.sun.length; }))], ['boat', Math.max.apply(0, pics.map(function (p) { return p.boat.length; }))]];
    var N = groups.reduce(function (a, g) { return a + g[1]; }, 0);
    var data = pics.map(function () { return new Float32Array(N * 8); });
    var ord = pics.map(function () { return new Float32Array(N); }), seed = new Float32Array(N), wid = pics.map(function () { return new Float32Array(N); });
    var at = 0, s2;
    function target(k, g, i, m) { var L = pics[k][g]; return L[Math.floor(i * L.length / m)]; }
    groups.forEach(function (g) {
      for (var i = 0; i < g[1]; i++, at++) {
        seed[at] = r();
        for (var k = 0; k < n; k++) {
          var L = pics[k][g[0]], f = i * L.length / g[1], idx = Math.floor(f), s = L[idx];
          var spare = i > 0 && Math.floor((i - 1) * L.length / g[1]) === idx; // doubled-up stitch: keep it hidden
          data[k].set([s[0], s[1], s[2], spare ? 0 : s[3], s[4], s[5], s[6], s[7]], at * 8);
          wid[k][at] = s[8];
s2 = target(1, g[0], i, g[1]);
          ord[k][at] = Math.min(1, Math.hypot(pics[1].hub[0] - s2[0], pics[1].hub[1] - s2[1]) / Math.hypot(w, pics[1].hub[2]) * 1.25 + seed[at] * .1);
        }
      }
    });
    return { n: N, boat: N - groups[2][1], data: data, ord: ord, seed: seed, wid: wid };
  }

  function unit(w, h) { return Math.max(.8, Math.min(1.7, Math.sqrt(w * h / 1250000))); }

  // pixels per CSS pixel. A machine that cannot keep up draws fewer of them.
  var cap = 2;
  function sharp() { return Math.min(window.devicePixelRatio || 1, cap); }
  function ease() { var d = sharp(); if (d <= .6) return false; cap = d > 1 ? 1 : .6; return true; }

  function Stage(canvas) {
    var gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    var P = program(gl, VS, FS), Q = program(gl, BV, BF);
    var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var F = program(gl, `#version 300 es
  layout(location=0) in vec2 q; uniform vec2 res, boat, size, drift; uniform float turn; out vec2 u;
  void main() { vec2 d = q*size, p = boat + d; u = p/res; float c = cos(turn), s = sin(turn); p = boat + mat2(c, s, -s, c)*d + drift; gl_Position = vec4(p.x/res.x*2. - 1., 1. - p.y/res.y*2., 0., 1.); }`,
      `#version 300 es
  precision highp float; in vec2 u; uniform sampler2D u0; uniform float a; out vec4 o; void main() { o = texture(u0, u)*a; }`);
    var tex = [], bufs = [], vaos = [], seen = 0, N = 0, M = 0, B0 = 0, self = this, W = 0, H = 0, D = 1, L, hub = [0, 0, 0];
    var bgv = gl.createVertexArray(); gl.bindVertexArray(bgv);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.mouse = [-999, -999, 0]; this.light = [.5, -.8];

    this.build = function (w, h) {
      W = w; H = h; L = layout(w, h);
      self.sharpen();
      var u = unit(w, h), pics = [morning(w, h, u), evening(w, h, u), gathering(w, h, u)], boat = afloat(w, h, u), set, r = rng(5);
      tex.forEach(function (t) { gl.deleteTexture(t); });
      tex = pics.concat([boat]).map(function (p, i) {
        var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, i === 3);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.under);
        [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
        p.under.width = p.under.height = 0; return t;
      });
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      pics[1].boat = boat.boat; hub = pics[2].hub; set = pair([pics[1], pics[2]], w, u);
      bufs.forEach(function (b) { gl.deleteBuffer(b); }); vaos.forEach(function (v) { gl.deleteVertexArray(v); });
      N = self.count = set.n; B0 = set.boat;
      var river = pics[0].main.concat(pics[0].sun); M = river.length;
      var rd = new Float32Array(M * 8), rm = new Float32Array(M * 4), m = new Float32Array(N * 4);
      river.forEach(function (s, i) { var q = r(); rd.set(s.slice(0, 8), i * 8); rm.set([q, Math.min(1, s[0] / w * .8 + .1 + q * .12), s[8], s[8]], i * 4); });
      for (var i = 0; i < N; i++) m.set([set.seed[i], set.ord[0][i], set.wid[0][i], set.wid[1][i]], i * 4);
      bufs = [set.data[0], set.data[1], m, rd, rm].map(function (d) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; });
      // the river, the lake (turning into the lotus), and the boat, which is the tail of the same list
      vaos = [[3, 3, 4, 0], [0, 1, 2, 0], [0, 1, 2, B0]].map(function (v) {
        var va = gl.createVertexArray(), at = v[3]; gl.bindVertexArray(va);
        gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        [[1, v[0], 0, 32], [2, v[0], 16, 32], [3, v[1], 0, 32], [4, v[1], 16, 32], [5, v[2], 0, 16]].forEach(function (a) {
          gl.bindBuffer(gl.ARRAY_BUFFER, bufs[a[1]]); gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], 4, gl.FLOAT, false, a[3], a[2] + at * a[3]); gl.vertexAttribDivisor(a[0], 1);
        });
        return va;
      });
    };
    this.sharpen = function () { D = sharp(); canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); };
    // where: 0 = river morning, 1 = Minnesota night, 2 = lotus.
    // 0 to 1: the boat holds still and the world slides past it. 1 to 2: the thread lets go and is sewn again.
    this.draw = function (where, time, intro) {
      var seg = where >= 1 ? 1 : 0, p = Math.min(1, where - seg), pan = seg ? 1 : pass(p), dim = Math.min(1, pan * 25, (1 - pan) * 25), tilt = seg ? 0 : Math.sin(Math.PI * pan) * .035;
      gl.viewport(0, 0, canvas.width, canvas.height);
      function common(U) { gl.uniform2f(U.res, W, H); gl.uniform2f(U.light, self.light[0], self.light[1]); gl.uniform1f(U.intro, intro); gl.uniform1f(U.hy, L.hy + 24 * L.S); gl.uniform3f(U.seam, (1 - pan) * W, Math.max(150, W * .24), seg ? 0 : dim); }
      gl.disable(gl.BLEND);
      gl.useProgram(Q); gl.bindVertexArray(bgv); common(Q.u);
      gl.uniform1f(Q.u.p, seg ? p : 0); gl.uniform1f(Q.u.slide, pan); gl.uniform1f(Q.u.off, seg ? 0 : 1);
      gl.uniform3f(Q.u.bloom, hub[0], hub[1], seg); gl.uniform1i(Q.u.u0, 0); gl.uniform1i(Q.u.u1, 1);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[seg + 1]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[seg]);
      gl.uniform3fv(Q.u.g0, GROUND[seg]); gl.uniform3fv(Q.u.g1, GROUND[seg + 1]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(P); common(P.u);
      gl.uniform1f(P.u.p, seg ? p : 0); gl.uniform1f(P.u.t, time); gl.uniform1f(P.u.dpr, D); gl.uniform1f(P.u.tilt, tilt);
      gl.uniform3f(P.u.mouse, self.mouse[0], self.mouse[1], self.mouse[2]);
      gl.uniform2f(P.u.boat, L.boat[0], L.boat[1]); gl.uniform3f(P.u.bloom, hub[0], hub[1], seg);
      var late = seg === 1 && p > .4; // where the words are: top left, then beside the lotus
      gl.uniform1f(P.u.quiet, seg ? self.quiet || 0 : 0); if (late) gl.uniform4f(P.u.words, 0, L.tall ? H * .52 : H * .2, L.tall ? W : W * .46, L.tall ? H : H * .82); else gl.uniform4f(P.u.words, 0, 0, L.tall ? W : W * .62, H * (L.tall ? .36 : .42));
      gl.uniform2f(P.u.clear, L.tall ? W + 60 : W * .62, H * .37);
      function sew(v, n, slide) { gl.uniform1f(P.u.slide, slide); gl.bindVertexArray(vaos[v]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
      if (pan < 1) sew(0, M, -pan * W);
      if (pan > 0) sew(1, B0, (1 - pan) * W);
      // the boat's own cloth, then its stitches
      var solid = Math.max(0, 1 - p * seg / .25) * Math.max(0, Math.min(1, intro * 3 - 1.6));
      if (solid > 0) {
        gl.useProgram(F); gl.bindVertexArray(bgv); gl.bindTexture(gl.TEXTURE_2D, tex[3]); gl.uniform1i(F.u.u0, 0); gl.uniform1f(F.u.a, solid);
        gl.uniform2f(F.u.res, W, H); gl.uniform2f(F.u.boat, L.boat[0], L.boat[1]); gl.uniform2f(F.u.size, 320 * L.S, 300 * L.S);
        gl.uniform1f(F.u.turn, Math.sin(time * .8) * .018 + tilt); gl.uniform2f(F.u.drift, Math.sin(time * .31) * 7, Math.sin(time * 1.05) * 4);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.useProgram(P);
      }
      sew(2, N - B0, 0);
    };
  }
  // how far the world has slid when the scroll is p of the way
  function pass(p) { return p * p * (3 - 2 * p); }


  /* ---------- Two cities under one sky each (the clock) ---------- */

  // kinds: 0 land, 1 water, 6 star, 7 lit window, 8 sky, 9 sun or moon, 10 its path
  function cities(w, h, u, tall) {
    var k = new Cloth(w, h, { unit: u, seed: 41 }), r = rng(8), info = [];
    [0, 1].forEach(function (side) {
      var bw = tall ? w : w / 2, bh = tall ? h / 2 : h, x0 = tall ? 0 : side * bw, y0 = tall ? side * bh : 0;
      var S = tall ? Math.min(bw / 560, bh / 330) : Math.min(bw / 720, bh / 560), hy = y0 + bh * .80, i;
      function X(f) { return x0 + bw * f; }
      function sh(p, o) { return k.shape(p, o); }
      k.shape(rect(x0, y0, bw, bh), { bare: 1, c: '#ffffff', kind: 8, wave: [4, 240, .16], len: 11, gap: 9, row: 9, vary: .05, width: 2.1 });
      var ax = tall ? X(.66) : X(.5), rx = tall ? bw * .27 : bw * .36, ry = tall ? bh * .56 : bh * .47;
      k.line(ellipse(ax, hy, rx, ry, Math.PI, TAU), { c: '#ffffff', kind: 10, len: 9, gap: 8, width: 2.4 });
      info.push({ c: [ax, hy], r: [rx, ry], orb: (tall ? 25 : 40) * Math.max(.8, S), x0: x0, x1: x0 + bw, y0: y0, y1: y0 + bh, hy: hy });
      for (i = 0; i < (tall ? 12 : 26); i++) {
        var sx = x0 + 8 + r() * (bw - 16), sy = y0 + 8 + r() * bh * .5, z = 3 + r() * 4;
        k.line([[sx - z, sy], [sx + z, sy]], { c: '#ffe9a8', kind: 6, len: z * 1.6 / u, width: 2 });
        k.line([[sx, sy - z], [sx, sy + z]], { c: '#ffe9a8', kind: 6, len: z * 1.6 / u, width: 2 });
      }
      function clip(pts) { return pts.map(function (p) { return [Math.max(x0, Math.min(x0 + bw, p[0])), Math.max(y0, Math.min(y0 + bh, p[1]))]; }); }
      function box(x, b, tw, th, c, e, o) { return sh(clip(rect(x, b - th, tw, th)), { c: c, a: o === undefined ? Math.PI / 2 : o, edge: e }); }
      function windows(x, b, tw, th) {
        for (var yy = b - th + 11 * S; yy < b - 16 * S; yy += 12 * S) for (var xx = x + 7 * S; xx < x + tw - 6 * S; xx += 10 * S)
          if (r() > .4) k.line([[xx, yy], [xx + 6 * S, yy]], { c: '#ffc247', len: 5.5 * S / u, width: 3, kind: 7 });
      }
      if (!side) {
        // Minneapolis: towers, the arch bridge, snow
        var q = S * (tall ? .82 : 1.02), cx = X(tall ? .36 : .40), B = hy;
        [[-262, 58, 70], [-196, 50, 108], [-138, 60, 88], [-70, 58, 196, 's'], [0, 52, 142, 'p'], [62, 68, 220], [140, 56, 198, 'd'], [206, 66, 120, 's'], [282, 54, 84]].forEach(function (t, j) {
          var x = cx + t[0] * q, tw = t[1] * q, th = t[2] * q, c = j % 2 ? ['#6f8fce', '#6482c2'] : ['#86a4dc', '#7896d2'], e = '#e4ecff';
          if (t[3] === 's') box(x + tw * .2, B - th + 2, tw * .6, 24 * q, c, e);
          if (t[3] === 'p') sh(clip([[x, B - th + 2], [x + tw / 2, B - th - 40 * q], [x + tw, B - th + 2]]), { c: c, a: Math.PI / 2, edge: e });
          if (t[3] === 'd') sh(ellipse(x + tw / 2, B - th, tw * .42, 20 * q, Math.PI, TAU), { c: '#f4f7ff', a: Math.PI / 2, edge: e });
          box(x, B, tw, th, c, e); windows(x, B - 18 * S, tw, th - 18 * S);
        });
        var bt = hy - 16 * S, bb = hy + 34 * S, aw = 74 * S, wy = bb - 5 * S;
        sh(rect(x0, wy, bw, y0 + bh - wy), { c: ['#4f86c6', '#5b93d2', '#477bb8'], wave: [3, 130, .09], kind: 1, len: 11, gap: 3.6, row: 4.4 });
        sh(rect(x0, bt, bw, bb - bt), { c: ['#c9905c', '#b57c4b', '#d6a06c'], a: 0, edge: '#6e3f22' });
        for (var a = x0 + aw * .5; a < x0 + bw; a += aw) sh(clip(ellipse(a, bb + 2, aw * .35, 36 * S, Math.PI, TAU)), { c: '#3f6fa8', a: 0, edge: '#6e3f22', kind: 1 });
        sh(rect(x0, bt - 6 * S, bw, 7 * S), { c: '#f7faff', a: 0 });
        sh(clip(curve([[X(-.05), y0 + bh * .93], [X(.16), y0 + bh * .925], [X(.34), y0 + bh * 1.01]]).concat([[X(-.05), y0 + bh * 1.05]])), { c: ['#ffffff', '#e4ecfb'], a: .12, edge: '#b8c9ea' });
        [[.055, 1.0], [.15, .74]].forEach(function (t) {
          var x = X(t[0]) + 8 * S, b = y0 + bh * .955, s = S * t[1] * 1.25;
          sh(rect(x - 4 * s, b - 12 * s, 8 * s, 14 * s), { c: '#5b2a17', a: Math.PI / 2 });
          for (var j = 0; j < 4; j++) { var ww = (46 - j * 9.5) * s, yy = b - (10 + j * 25) * s; sh(clip([[x - ww, yy], [x, yy - 43 * s], [x + ww, yy]]), { c: ['#1a8a68', '#0f7455'], a: 0, edge: '#06382c' }); k.line(clip([[x - ww * .88, yy - 3 * s], [x - ww * .1, yy - 36 * s]]), { c: '#ffffff', width: 3.6 }); }
        });
      } else {
        // Dhaka: packed flats with washing on the lines, a mosque, the parliament, a rickshaw on the bank
        sh(clip(hills(w, hy - 4 * S, 22 * S, 13, 5, hy + 20 * S)), { c: ['#3fa377', '#2f8f66'], a: 0 });
        [[.515, 50, 96], [.585, 46, 150], [.645, 58, 118], [.725, 48, 186], [.79, 60, 132], [.875, 50, 166], [.945, 52, 104]].forEach(function (t, j) {
          var tw = t[1] * S, th = t[2] * S, x = X(t[0]), c = [['#f7a08c', '#ef937e'], ['#f9c78a', '#f2bb78'], ['#8fd0c4', '#7cc2b5'], ['#f6b2c0', '#ee9fb0']][j % 4], yy;
          box(x, hy, tw, th, c, '#fff3d6', 0); windows(x, hy - 8 * S, tw, th - 8 * S);
          for (yy = hy - th + 26 * S; yy < hy - 12 * S; yy += 27 * S) k.line(clip([[x - 5 * S, yy], [x + tw + 5 * S, yy]]), { c: '#7a3a2c', width: 3 }); // balconies
          if (j % 3 === 1) { box(x + tw * .3, hy - th, 15 * S, 14 * S, '#2f4f6f', '#fff3d6', 0); } // a water tank on the roof
          if (j < 6 && j % 2) for (var q = 0; q < 4; q++) box(x + tw + (4 + q * 9) * S, hy - (76 - (q % 2) * 4) * S, 7 * S, 13 * S, ['#e8303f', '#ffcc33', '#1493c9', '#ffffff'][q]);
        });
        // the National Parliament: grey concrete drums cut with circles and triangles
        var px = X(.235), pb = hy + 6 * S, G = ['#c9ccd2', '#bcc0c8'], E = '#6d7480', up = Math.PI / 2;
        box(px - 52 * S, pb, 104 * S, 122 * S, G, E); box(px - 104 * S, pb, 46 * S, 92 * S, G, E); box(px + 58 * S, pb, 46 * S, 92 * S, G, E);
        box(px - 140 * S, pb, 34 * S, 66 * S, G, E); box(px + 106 * S, pb, 34 * S, 66 * S, G, E);
        sh(ellipse(px, pb - 66 * S, 31 * S, 31 * S), { c: '#4b5466', ring: [px, pb - 66 * S], edge: '#f1f3f6' });
        [-81, 81].forEach(function (d) { sh([[px + (d - 14) * S, pb - 26 * S], [px + (d + 14) * S, pb - 26 * S], [px + d * S, pb - 72 * S]], { c: '#4b5466', a: up, edge: '#f1f3f6' }); });
        [-123, 123].forEach(function (d) { sh(ellipse(px + d * S, pb - 36 * S, 9 * S, 13 * S), { c: '#4b5466', a: up }); });
        var mx = X(.445), mb = hy + 4 * S;
        box(mx - 38 * S, mb, 76 * S, 46 * S, ['#fff8ea', '#f3e9d6'], '#0c7a5b', 0);
        sh(curve([[mx - 28 * S, mb - 44 * S], [mx - 32 * S, mb - 66 * S], [mx, mb - 98 * S], [mx + 32 * S, mb - 66 * S], [mx + 28 * S, mb - 44 * S]]), { c: ['#ffffff', '#e8f3f6'], a: up, edge: '#1493c9' });
        sh(ellipse(mx, mb - 66 * S, 6 * S, 6 * S), { c: '#1493c9', a: 0, len: 5 }); 
        [-48, 41].forEach(function (d) { box(mx + d * S, mb, 7 * S, 92 * S, '#fff8ea', '#0c7a5b'); sh(ellipse(mx + (d + 3.5) * S, mb - 94 * S, 6 * S, 8 * S), { c: '#1493c9', a: 0 }); });
        sh(clip(ellipse(mx, mb, 11 * S, 30 * S, Math.PI, TAU)), { c: '#0c7a5b', a: up });
        sh(clip(hills(w, hy + 8 * S, 12 * S, 9, 12, hy + 46 * S)), { c: ['#7cb342', '#9ccc3c', '#5a9e3a'], a: 0, band: 2 });
        sh(rect(x0, hy + 32 * S, bw, y0 + bh - hy - 32 * S), { c: ['#1493c9', '#0f86bd', '#36a9d6', '#0f86bd'], wave: [3, 130, .09], kind: 1, len: 11, gap: 3.6, row: 4.4 });
        palm(k, X(.045), hy + 24 * S, 168 * S, 14 * S, S); 
        // the rickshaw
        var rx0 = X(.62), rb = hy + 27 * S, z = S * 1.12;
        function rp(a) { return a.map(function (p) { return [rx0 + p[0] * z, rb + p[1] * z]; }); }
        [[-22, 0], [58, 0]].forEach(function (c) { var wx = rx0 + c[0] * z, wy = rb - 17 * z; sh(ellipse(wx, wy, 18 * z, 18 * z), { c: '#f7f1e2', ring: [wx, wy], edge: '#2a0a12', edgeWidth: 4 }); sh(ellipse(wx, wy, 4 * z, 4 * z), { c: '#2a0a12', a: 0, len: 5 }); });
        k.line(rp([[-22, -17], [22, -20], [50, -48], [58, -17]]), { c: '#2a0a12', width: 4 }); k.line(rp([[44, -54], [56, -52]]), { c: '#2a0a12', width: 4 }); k.line(rp([[20, -44], [34, -44]]), { c: '#2a0a12', width: 5 }); k.line(rp([[27, -44], [27, -20]]), { c: '#2a0a12', width: 3 });
        sh(rp([[-50, -30], [10, -30], [14, -44], [-50, -48]]), { c: ['#e8303f', '#ffcc33'], a: 0, edge: '#4a0614' });
        sh(rp(curve([[-54, -46], [-56, -76], [-34, -98], [-6, -94], [8, -78]]).concat([[-14, -70], [-24, -46]])), { c: ['#0b6fa3', '#e8607f', '#ffcc33', '#0c7a5b'], a: -.9, band: 2, edge: '#4a0614' });
        // little boats
        [[.42, .60], [.80, .8]].forEach(function (t) {
          var x = X(t[0]), y = y0 + bh * .925, s = S * t[1];
          sh(curve([[x - 80 * s, y - 24 * s], [x - 40 * s, y - 2 * s], [x + 40 * s, y - 2 * s], [x + 80 * s, y - 24 * s]]).concat(curve([[x + 80 * s, y - 24 * s], [x + 44 * s, y + 18 * s], [x - 44 * s, y + 18 * s], [x - 80 * s, y - 24 * s]])), { c: ['#8d1230', '#f7a51c', '#0c7a5b'], a: 0, band: 2, edge: '#3d0b18' });
          sh(ellipse(x, y - 3 * s, 34 * s, 25 * s, Math.PI, TAU), { c: ['#f7a51c', '#d9671b'], ring: [x, y - 3 * s, .8], edge: '#7a0019' });
        });
      }
    });
    if (tall) k.shape(rect(0, h / 2 - 2, w, 4), { c: '#fff8ea', a: 0 }); 
    var pic = k.sew();
    info.forEach(function (o, side) {
      for (var r2 = 2.2 * u, j = 0; r2 < o.orb; r2 += 4 * u, j++) {
        var n = Math.max(4, Math.floor(TAU * r2 / (10.5 * u)));
        for (var i = 0; i < n; i++) { var a = (i + (j % 2) * .5) / n * TAU; pic.sun.push([Math.cos(a) * r2 + side * 1e5, Math.sin(a) * r2, a + Math.PI / 2, 8.6 * u, 1, 1, 1, 9, 2.9 * u]); }
      }
    });
    return { pic: pic, info: info };
  }

  var VS2 = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 q; layout(location=1) in vec4 a0; layout(location=2) in vec4 c0; layout(location=3) in vec2 mv;
  uniform vec2 res; uniform float t; uniform vec4 orb; uniform vec2 night, split; uniform vec3 top[2], bot[2], orbc[2], mouse; uniform sampler2D u0;
  out vec2 v; out vec3 col; out float len; out float wid; out float lift; out float ang; out float glint;
  void main() {
    float k = floor(c0.w + .1), seed = mv.x; vec2 pos = a0.xy; ang = a0.z; len = a0.w; wid = mv.y; col = c0.rgb; lift = 0.; glint = 0.;
    int s = split.x > .5 ? (pos.y > res.y*.5 ? 1 : 0) : (pos.x > res.x*.5 ? 1 : 0);
    if (k == 9.) { s = pos.x > 5e4 ? 1 : 0; pos.x -= float(s)*1e5; pos += s == 1 ? orb.zw : orb.xy; col = orbc[s]; if (pos.y > (s == 1 ? split.y : (split.x > .5 ? split.y - res.y*.5 : split.y)) || textureLod(u0, pos/res, 0.).a > .5) len = 0.; }
    float n = s == 1 ? night.y : night.x;
    float y = split.x > .5 ? (pos.y - float(s)*res.y*.5)/(res.y*.5) : pos.y/res.y;
    vec3 sky = mix(top[s], bot[s], clamp(y*1.15, 0., 1.));
    if (k == 8.) col = sky*1.10 + .02 + (c0.r - 1.)*.5;
    else if (k == 10.) col = mix(sky, vec3(1.), .55);
    else if (k == 6.) { len *= smoothstep(.35, .9, n); glint = sin(t*(1.2 + seed*2.) + seed*30.)*.2; }
    else if (k == 7.) { float on = smoothstep(seed*.6, seed*.6 + .3, n); col = mix(vec3(.93, .96, 1.)*mix(1., .6, n), vec3(1., .80, .32), on); }
    else if (k != 9.) col = mix(col, col*vec3(.40, .47, .78), n);
    if (k == 1.) { pos.y += sin(pos.x*.014 + t*1.1 + pos.y*.05)*2.; ang += cos(pos.x*.014 + t*1.1 + pos.y*.05)*.07; glint = pow(max(0., sin(pos.x*.017 - t*.9 + pos.y*.09 + seed*1.2)), 14.)*.4; }
    if (k == 3.) { pos.x += sin(t*.9 + pos.x*.02)*3.; ang += sin(t*.9 + pos.x*.02)*.05; }
    vec2 md = pos - mouse.xy; float f = exp(-dot(md, md)/(80.*80.))*mouse.z; pos += normalize(md + .001)*f*9.; lift += f*.6; ang += f*(seed - .5);
    if (len < .4) { gl_Position = vec4(2.); return; }
    v = q*vec2(len*.5 + wid + 3. + lift*9., wid*.5 + 3. + lift*9.);
    float c = cos(ang), si = sin(ang); vec2 w = pos + mat2(c, si, -si, c)*v;
    gl_Position = vec4(w.x/res.x*2. - 1., 1. - w.y/res.y*2., 0., 1.);
  }`;
  var BF2 = `#version 300 es
  precision highp float;
  in vec2 u; out vec4 o; uniform vec2 res, night, split; uniform vec4 orb; uniform float orbr; uniform vec3 top[2], bot[2], orbc[2]; uniform sampler2D u0;
  float h(vec2 p) { p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float puck(vec2 x) { return n(x*vec2(.022, .055)) + .5*n(x*vec2(.05, .11)); }
  void main() {
    vec2 x = u*res; int s = split.x > .5 ? (u.y > .5 ? 1 : 0) : (u.x > .5 ? 1 : 0);
    float y = split.x > .5 ? fract(u.y*2.) : u.y, nn = s == 1 ? night.y : night.x;
    vec3 c = mix(top[s], bot[s], clamp(y*1.15, 0., 1.));
    vec2 oc = s == 1 ? orb.zw : orb.xy; float d = length(x - oc);
    c = mix(c, orbc[s], .28*exp(-d*d/(orbr*orbr*7.)));
    c = mix(c, orbc[s]*.92, 1. - smoothstep(orbr - 1., orbr + .5, d));
    vec4 A = texture(u0, u); c = mix(c, mix(A.rgb, A.rgb*vec3(.40, .47, .78), nn), A.a);
    float a = puck(x), dx = puck(x + vec2(2., 0.)) - a, dy = puck(x + vec2(0., 2.)) - a; c *= 1. - dot(vec2(dx, dy), vec2(.5, -.8))*.8;
    c *= 1. + sin(x.x*2.1)*sin(x.y*2.1)*.028 + (h(floor(x*1.5)) - .5)*.03;
    o = vec4(c, 1.);
  }`;

  function instanced(gl, quad, list) {
    var n = list.length, d = new Float32Array(n * 10), r = rng(4);
    list.forEach(function (s, i) { d.set([s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], r(), s[8]], i * 10); });
    var b = gl.createBuffer(), va = gl.createVertexArray(); gl.bindVertexArray(va);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    [[1, 4, 0], [2, 4, 16], [3, 2, 32]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 40, a[2]); gl.vertexAttribDivisor(a[0], 1); });
    return { va: va, n: n, b: b };
  }
  function context(canvas, alpha) {
    var gl = canvas.getContext('webgl2', { antialias: false, alpha: !!alpha, premultipliedAlpha: true });
    if (!gl) throw new Error('no webgl2');
    var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    return { gl: gl, quad: quad };
  }
  function texture(gl, src) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
    return t;
  }

  // state: { sky: [[top, bottom], [top, bottom]] as rgb 0..1, night: [a, b], at: [0..1 along the arc, same], day: [bool, bool] }
  function Cities(canvas) {
    var g = context(canvas), gl = g.gl, P = program(gl, VS2, FS), Q = program(gl, BV, BF2), W, H, tall, scene, mesh, tex;
    var bg = gl.createVertexArray(); gl.bindVertexArray(bg); gl.bindBuffer(gl.ARRAY_BUFFER, g.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.mouse = [-999, -999, 0];
    this.build = function (w, h, t) {
      W = w; H = h; tall = t; var D = this.D = sharp();
      canvas.width = Math.round(w * D); canvas.height = Math.round(h * D);
      scene = cities(w, h, tall ? .8 : unit(w, h) * .95, tall);
      if (tex) { gl.deleteTexture(tex); gl.deleteBuffer(mesh.b); gl.deleteVertexArray(mesh.va); }
      tex = texture(gl, scene.pic.under);
      // sky first, then the sun, then everything that stands in front of it
      var sky = scene.pic.main.filter(function (s) { return s[7] === 8 || s[7] === 10 || s[7] === 6; }), land = scene.pic.main.filter(function (s) { return !(s[7] === 8 || s[7] === 10 || s[7] === 6); });
      mesh = instanced(gl, g.quad, sky.concat(scene.pic.sun, land));
    };
    this.draw = function (st, time) {
      var orb = [], sun = [.91, .19, .25], moon = [.99, .95, .82];
      scene.info.forEach(function (o, i) { var a = Math.PI * (1 - st.at[i]); orb.push(o.c[0] + Math.cos(a) * o.r[0], o.c[1] - Math.sin(a) * o.r[1]); });
      var tb = [].concat(st.sky[0][0], st.sky[1][0]), bb = [].concat(st.sky[0][1], st.sky[1][1]), oc = [].concat(st.day[0] ? sun : moon, st.day[1] ? sun : moon);
      var hy = scene.info[1].hy, D = this.D;
      gl.viewport(0, 0, canvas.width, canvas.height);
      [[Q, bg], [P, mesh.va]].forEach(function (x, i) {
        var U = x[0].u; gl.useProgram(x[0]); gl.bindVertexArray(x[1]);
        gl.uniform2f(U.res, W, H); gl.uniform4fv(U.orb, orb); gl.uniform2f(U.night, st.night[0], st.night[1]); gl.uniform2f(U.split, tall ? 1 : 0, hy + 8);
        gl.uniform3fv(U['top[0]'], tb); gl.uniform3fv(U['bot[0]'], bb); gl.uniform3fv(U['orbc[0]'], oc);
        if (!i) { gl.disable(gl.BLEND); gl.uniform1f(U.orbr, scene.info[0].orb); gl.bindTexture(gl.TEXTURE_2D, tex); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        else {
          gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(U.t, time); gl.uniform1f(U.dpr, D); gl.uniform2f(U.light, .5, -.8);
          gl.uniform3fv(U.mouse, this.mouse); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, mesh.n);
        }
      }, this);
    };
  }

  /* ---------- Moving pictures as thread ----------
     Every stitch looks up the video under it: brightness sets its length, the
     slope of the brightness sets its direction, so cloth seems to follow cloth. */
  var VS3 = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 q; layout(location=1) in vec4 a0; layout(location=2) in vec4 c0; layout(location=3) in vec2 mv;
  uniform vec2 res; uniform vec4 fit; uniform float t, p; uniform vec3 mouse, tone; uniform sampler2D film;
  out vec2 v; out vec3 col; out float len; out float wid; out float lift; out float ang; out float glint;
  vec3 at(vec2 x) { return textureLod(film, (x - fit.xy)/fit.zw, 0.).rgb; }
  float lum(vec2 x) { return dot(at(x), vec3(.5, .35, .15)); }
  void main() {
    float seed = mv.x; vec2 pos = a0.xy; vec3 c = at(pos); float l = dot(c, vec3(.5, .35, .15));
    vec2 g = vec2(lum(pos + vec2(6., 0.)) - lum(pos - vec2(6., 0.)), lum(pos + vec2(0., 6.)) - lum(pos - vec2(0., 6.)));
    float along = atan(g.x, -g.y - 1e-5); // across the slope
    float m = smoothstep(.03, .14, length(g));
    ang = mix(a0.z, a0.z + (mod(along - a0.z + 1.5708, 3.14159) - 1.5708), m);
    float on = smoothstep(.055, .16, l);
    col = max(pow(c, vec3(tone.x))*tone.y, vec3(.085, .06, .17) + seed*.02); col = mix(vec3(dot(col, vec3(.4))), col, 1.22); col = mix(col, vec3(.15, .11, .34), (1. - smoothstep(.06, .22, l))*tone.z);
    len = a0.w*mix(.8, 1., on); wid = mv.y*mix(.8, 1.05, on); glint = 0.;
    // unpicking: the thread lifts away and leaves the film
    float gone = smoothstep(0., .28, p*1.3 - seed*.55 - .18*length((pos - res*vec2(.56, .55))/res.x));
    vec2 md = pos - mouse.xy; float f = smoothstep(150., 60., length(md))*mouse.z; gone = max(gone, f);
    lift = sin(gone*3.14159)*1.1; pos += vec2(sin(seed*40.), -abs(cos(seed*57.)))*gone*70.; ang += gone*(seed - .5)*4.; len *= 1. - gone;
    if (len < .5) { gl_Position = vec4(2.); return; }
    v = q*vec2(len*.5 + wid + 3. + lift*9., wid*.5 + 3. + lift*9.);
    float cs = cos(ang), si = sin(ang); vec2 w = pos + mat2(cs, si, -si, cs)*v;
    gl_Position = vec4(w.x/res.x*2. - 1., 1. - w.y/res.y*2., 0., 1.);
  }`;
  function Film(canvas, source, tone) {
    var g = context(canvas, true), gl = g.gl, P = program(gl, VS3, FS), mesh, W, H, tex = texture(gl), ready = false, sent = null, when = -1, self = this;
    this.source = source; tone = tone || [.48, 1.5, 1];
    this.mouse = [-999, -999, 0];
    this.build = function (w, h) {
      W = w; H = h; var D = this.D = sharp();
      canvas.width = Math.round(w * D); canvas.height = Math.round(h * D);
      var u = Math.max(.5, Math.min(.85, w / 2300)), r = rng(6), L = [], len = 8.2 * u, per = 10.6 * u, row = 3.9 * u;
      for (var y = 0, m = 0; y < h + row; y += row, m++) for (var x = -(m % 2) * per / 2; x < w + per; x += per) L.push([x + (r() - .5) * 1.4, y + (r() - .5) * 1.1, (r() - .5) * .16, len * (.85 + r() * .3), 0, 0, 0, 0, 3.0 * u]);
      if (mesh) { gl.deleteBuffer(mesh.b); gl.deleteVertexArray(mesh.va); }
      mesh = instanced(gl, g.quad, L);
    };
    this.draw = function (p, time, box, hold) {
      var src = self.source, still = !!src && 'naturalWidth' in src;
      if (src && (still ? src.naturalWidth && sent !== src : src.readyState >= 2 && !hold && src.currentTime !== when)) { sent = src; when = still ? -1 : src.currentTime; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); ready = true; }
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (!ready) return false;
      gl.useProgram(P); gl.bindVertexArray(mesh.va); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      var U = P.u; gl.uniform2f(U.res, W, H); gl.uniform4f(U.fit, box[0], box[1], box[2], box[3]); gl.uniform1f(U.p, p); gl.uniform1f(U.t, time); gl.uniform1f(U.dpr, self.D);
      gl.uniform2f(U.light, .5, -.8); gl.uniform3fv(U.mouse, self.mouse); gl.uniform3fv(U.tone, tone); gl.uniform1i(U.film, 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, mesh.n);
      return true;
    };
  }

  /* ---------- 2D thread, used by the name cloth and as a fallback ---------- */

  function thread2d(c, s, k) {
    var x = s[0], y = s[1], l = s[3] * (k === undefined ? 1 : k), w = s[8], dx = Math.cos(s[2]) * Math.max(0, l - w) / 2, dy = Math.sin(s[2]) * Math.max(0, l - w) / 2;
    function rgb(f) { return 'rgb(' + [s[4], s[5], s[6]].map(function (v) { return Math.max(0, Math.min(255, v * 255 * f)) | 0; }).join(',') + ')'; }
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(0,0,0,.26)'; c.lineWidth = w; c.beginPath(); c.moveTo(x - dx + .7, y - dy + 1.3); c.lineTo(x + dx + .7, y + dy + 1.3); c.stroke();
    c.strokeStyle = rgb(.80); c.beginPath(); c.moveTo(x - dx, y - dy); c.lineTo(x + dx, y + dy); c.stroke();
    c.strokeStyle = rgb(1.08); c.lineWidth = w * .5; c.beginPath(); c.moveTo(x - dx - .3, y - dy - .4); c.lineTo(x + dx - .3, y + dy - .4); c.stroke();
  }
  function flat(canvas, which, w, h) {
    var D = Math.min(window.devicePixelRatio || 1, 2), c = canvas.getContext('2d');
    canvas.width = w * D; canvas.height = h * D; c.scale(D, D);
    c.fillStyle = ['#ffb52e', '#182b63', '#7a0019'][which]; c.fillRect(0, 0, w, h);
    var pic = [morning, evening, gathering][which](w, h, unit(w, h), true);
    c.drawImage(pic.under, 0, 0, w, h);
    pic.main.concat(pic.sun, pic.boat).forEach(function (s) { thread2d(c, s); });
  }

  window.Kantha = { ease: ease, pass: pass, gl: { sharp: sharp, program: program, context: context, texture: texture, FS: FS, BV: BV, BF: BF }, Stage: Stage, Cities: Cities, Film: Film, cities: cities, Cloth: Cloth, flat: flat, thread2d: thread2d, rng: rng, hex: hex, leaf: leaf, ellipse: ellipse, curve: curve, rect: rect, lotus: lotus, palm: palm, hut: hut, hills: hills, boat: drawBoat };
})();
