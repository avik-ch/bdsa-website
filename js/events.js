/* Events and Bangladesh Night.
   Events is one cloth. Its thread is unpicked from a photograph and sewn into a
   drum, a moon and an owl as you scroll. Bangladesh Night does it once more: the
   days left are sewn on a dark stage, and that thread becomes the dancer. */
(function () {
  'use strict';
  var K = window.Kantha, G = K && K.gl, TAU = Math.PI * 2, root = document.documentElement;
  if (!K) return;
  function $(s) { return document.querySelector(s); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function still() { return root.classList.contains('calm'); }
  function near(el, fn, margin) {
    if (!('IntersectionObserver' in window)) { fn(true); return; }
    new IntersectionObserver(function (e) { fn(e[e.length - 1].isIntersecting); }, { rootMargin: margin }).observe(el);
  }
  function fonts(text) { return document.fonts && document.fonts.load ? document.fonts.load('800 100px Anek', text).catch(function () {}) : Promise.resolve(); }
  function face(px) { return '800 ' + px + 'px Anek, "Noto Sans Bengali", sans-serif'; }
  var pen = document.createElement('canvas').getContext('2d');

  /* ---------- drawing ---------- */

  // How a stitch lives once it is sewn. Lanterns add a tenth for each lantern, so that each one swings whole.
  var LIFE = { grass: 3.6, star: 6, stick: 11, lantern: 12, eye: 13, feather: 14 };

  function flower(k, x, y, s, petals, middle, n) {
    for (var i = 0; i < n; i++) k.shape(K.leaf(x, y, i / n * TAU + .3, 24 * s, 13 * s), { c: petals, a: i / n * TAU + .3, len: 7 });
    k.shape(K.ellipse(x, y, 6 * s, 6 * s), { c: middle, ring: [x, y], len: 4, row: 3 });
  }
  // The event's name, as large as its space allows. Its stitches only ever become the next name.
  function name(k, L, lines, ink, halo) {
    pen.font = face(100);
    var wide = Math.max.apply(0, lines.map(function (t) { return pen.measureText(t).width; })), px = Math.min(100 * L.nw / wide, L.nh / (lines.length * .92), L.h * .36);
    lines.forEach(function (t, i) {
      var y = L.ny + (i - (lines.length - 1) / 2) * px * .9 + px * .3, x = L.nx;
      k.letters(t, face(px), x, y, { c: halo, a: Math.PI / 4, len: 8, group: 'sun' }, px * .12);
    });
    lines.forEach(function (t, i) {
      var y = L.ny + (i - (lines.length - 1) / 2) * px * .9 + px * .3;
      k.letters(t, face(px), L.nx, y, { c: ink, a: 0, len: 9, gap: 2, row: 3.2, width: 3, group: 'sun' }, 0);
    });
  }
  function layout(w, h) {
    var tall = w < h * .95, gut = clamp(w * .045, 20, 72);
    var L = tall ? { cx: w * .5, cy: h * .37, s: Math.min(w * .96 / 470, h * .52 / 430), nx: gut, ny: h * .80, nw: w - gut * 2, nh: h * .27 }
      : { cx: w * .70, cy: h * .5, s: Math.min(w * .50 / 470, h * .86 / 430), nx: gut, ny: h * .5, nw: w * .40, nh: h * .6 };
    var py = tall ? h * .27 : h * .25, ph = tall ? Math.min(w * 1.05, h * .43) : Math.min(w * .383, h * .55);
    L.photo = [0, py, w, ph]; L.w = w; L.h = h; L.tall = tall; L.gut = gut;
    return L;
  }
  function cloth(L, u) { return new K.Cloth(L.w, L.h, { unit: u, seed: 9 }); }
  function ground(k, L, c) { k.shape(K.rect(0, 0, L.w, L.h), { bare: 1, c: c, wave: [5, 260, .13], len: 10, gap: 11, row: 11, width: 2.1, vary: .03 }); }

  var SCENES = [
    // The Freshers' Reception photograph, turned into thread
    { bg: '#006a4e', hub: function (L) { return [L.w / 2, L.photo[1] + L.photo[3] * .5]; }, draw: function (L, u, img) {
      var k = cloth(L, u), b = L.photo, top = b[1] + b[3], room = L.h - top, one = !L.tall;
      ground(k, L, '#12805f');
      name(k, { h: L.h, nx: L.nx, ny: top + room * .5, nw: L.w - L.gut * 2, nh: room * (one ? .62 : .80) }, one ? ['Freshers’ Reception'] : ['Freshers’', 'Reception'], ['#ffcc33', '#ffcc33', '#ffe08a'], '#7a0019');
      var out = k.sew();
      out.main = out.main.filter(function (s) { return s[1] < b[1] - 6 || s[1] > top + 6; });
      if (!img || !img.naturalWidth) return out;
      // one stitch for each small patch of the photograph, lying along whatever is there
      var c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), W = c.width = Math.round(b[2]), H = c.height = Math.round(b[3]), z = Math.max(W / img.naturalWidth, H / img.naturalHeight), dw = img.naturalWidth * z, dh = img.naturalHeight * z, d;
      x.filter = 'brightness(1.12) saturate(1.2)'; x.drawImage(img, (W - dw) * .46, (H - dh) * .5, dw, dh);
      try { d = x.getImageData(0, 0, W, H).data; } catch (e) { return out; } // opened as a local file
      out.under.getContext('2d').drawImage(c, b[0], b[1], W, H);
      function lum(px, py) { var i = (clamp(py | 0, 0, H - 1) * W + clamp(px | 0, 0, W - 1)) * 4; return d[i] * .5 + d[i + 1] * .35 + d[i + 2] * .15; }
      var v = clamp(L.w / 2300, .54, .85), per = 10.4 * v, row = 3.9 * v, r = K.rng(6);
      for (var py = 0, m = 0; py < H; py += row, m++) for (var px = (m % 2) * per / 2; px < W; px += per) {
        var i = ((py | 0) * W + (px | 0)) * 4, gx = lum(px + 3, py) - lum(px - 3, py), gy = lum(px, py + 3) - lum(px, py - 3), a = Math.hypot(gx, gy) > 26 ? Math.atan2(gx, -gy) : (r() - .5) * .16;
        out.main.push([b[0] + px, b[1] + py, a, 8.6 * v, d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, 0, 3.1 * v]);
      }
      return out;
    } },

    // Durga Puja: a dhak among kash grass and shiuli flowers
    { bg: '#b3142c', hub: function (L) { return [L.cx, L.cy + 44 * L.s]; }, draw: function (L, u) {
      var k = cloth(L, u), s = L.s, cx = L.cx, cy = L.cy + 44 * s, an = -.16, ca = Math.cos(an), sa = Math.sin(an), i, j;
      ground(k, L, '#cf3048');
      function P(x, y) { return [cx + (x * ca - y * sa) * s, cy + (x * sa + y * ca) * s]; }
      function T(pts) { return pts.map(function (p) { return P(p[0], p[1]); }); }
      [[-92, -.62, 168], [-60, -.42, 205], [-25, -.18, 216], [12, .05, 226], [48, .3, 212], [80, .55, 190], [108, .8, 160]].forEach(function (g) {
        var x0 = cx + g[0] * s, y0 = cy - 60 * s, len = g[2] * s, pts = [];
        for (j = 0; j <= 14; j++) { var q = j / 14; pts.push([x0 + Math.sin(g[1]) * len * q + g[1] * 34 * s * q * q, y0 - Math.cos(g[1]) * len * q]); }
        k.line(pts, { c: '#a9c95f', width: 3, kind: LIFE.grass });
        for (j = 5; j <= 14; j++) for (i = -1; i <= 1; i += 2) { var a = g[1] - Math.PI / 2 + i * .5, l = (36 - Math.abs(j - 8) * 3) * s; k.shape(K.leaf(pts[j][0], pts[j][1], a, l, 9 * s), { c: ['#fffdf5', '#efe9da'], a: a, len: 7, kind: LIFE.grass }); }
      });
      var top = K.curve([[-140, -58], [-70, -86], [0, -94], [70, -86], [140, -58]]), bot = K.curve([[140, 58], [70, 86], [0, 94], [-70, 86], [-140, 58]]);
      k.shape(T(top.concat(bot)), { c: ['#ffc247', '#f7a51c'], a: an + Math.PI / 2, edge: '#5b0614' });
      for (i = -3; i <= 2; i++) { var x = i * 42 + 21, e = Math.abs(x) * .07; k.shape(T([[x - 19, -84 + e], [x + 19, -84 + e], [x, 0]]), { c: '#0c7a5b', a: an, len: 7 }); k.shape(T([[x - 19, 84 - e], [x + 19, 84 - e], [x, 6]]), { c: '#0b6fa3', a: an, len: 7 }); }
      k.line(T([[-140, 0], [140, 0]]), { c: '#7a0019', width: 4 });
      [-140, 140].forEach(function (q) { var p = P(q, 0); k.shape(T(K.ellipse(q, 0, 22, 62)), { c: ['#fff3d6', '#f1dfb8'], ring: [p[0], p[1], 2.6], edge: '#5b0614' }); });
      k.shape(T(K.ellipse(140, 0, 9, 25)), { c: '#3d0b18', a: an + 1.57 });
      [[212, -112, 162, -12], [230, -42, 166, 16]].forEach(function (q) { for (j = -1; j <= 1; j++) k.line(T([[q[0], q[1] + j * 3], [q[2], q[3] + j * 3]]), { c: j ? '#d99a2b' : '#ffe9a8', width: 3.6, kind: LIFE.stick }); });
      [[-190, 88, 1.1], [-146, 122, .85], [-98, 108, .75], [120, 118, 1], [178, 96, .8], [-200, -40, .8], [206, 40, .7], [60, 130, .7]].forEach(function (f) { flower(k, cx + f[0] * s, cy + f[1] * s, f[2] * s * 1.15, ['#ffffff', '#f3efe6'], '#ff8a2a', 6); });
      name(k, L, ['Durga', 'Puja'], ['#fff3d6', '#fff3d6', '#ffffff'], '#7a0019');
      return k.sew();
    } },

    // Eid: the thin moon everyone looks for, and lanterns to light the way
    { bg: '#17275f', hub: function (L) { return [L.cx, L.cy]; }, draw: function (L, u) {
      var k = cloth(L, u), s = L.s * 1.22, cx = L.cx, cy = L.cy, i, a, moon = [], r = K.rng(12);
      ground(k, L, '#2f4a99');
      for (i = 0; i <= 40; i++) { a = .62 + (TAU - 1.24) * i / 40; moon.push([cx + Math.cos(a) * 128 * s, cy + Math.sin(a) * 128 * s]); }
      var x0 = 34, rr = 98, a0 = Math.atan2(Math.sin(.62) * 128, Math.cos(.62) * 128 - x0);
      for (i = 0; i <= 40; i++) { a = TAU - a0 - (TAU - 2 * a0) * i / 40; moon.push([cx + (x0 + Math.cos(a) * rr) * s, cy + Math.sin(a) * rr * s]); }
      k.shape(moon, { c: ['#ffe08a', '#ffcc33', '#ffd257'], ring: [cx, cy], edge: '#fff8ea' });
      for (i = 0; i < (L.tall ? 26 : 46); i++) {
        var x = r() * L.w, y = r() * L.h, z = (5 + r() * 9) * Math.min(1.3, s); if (Math.hypot(x - cx, y - cy) < 150 * s) continue;
        k.line([[x - z, y], [x + z, y]], { c: '#ffe9a8', width: 2.4, len: z * 2 / u, kind: LIFE.star }); k.line([[x, y - z], [x, y + z]], { c: '#ffe9a8', width: 2.4, len: z * 2 / u, kind: LIFE.star });
      }
      (L.tall ? [[.12, .40, 1.0, '#e8303f'], [.90, .30, 1.15, '#ff8a2a'], [.76, .56, .85, '#e8607f'], [.27, .20, .75, '#f7a51c']]
        : [[.455, .36, 1.1, '#e8303f'], [.95, .42, 1.35, '#ff8a2a'], [.885, .70, 1, '#e8607f'], [.53, .78, .85, '#f7a51c'], [.10, .17, .85, '#e8607f'], [.27, .13, .7, '#ff8a2a']]).forEach(function (q, n) {
        var x = L.w * q[0], y = L.h * q[1], z = q[2] * L.s * 1.15, kd = LIFE.lantern + (n + 1) * .1;
        function sh(p, o) { o.kind = kd; o.bare = 1; o.gap = 1.6; o.row = 3.3; k.shape(p, o); }
        k.line([[x, 0], [x, y - 40 * z]], { c: '#ffe08a', width: 2.6, kind: kd });
        sh([[x - 13 * z, y - 24 * z], [x, y - 40 * z], [x + 13 * z, y - 24 * z]], { c: '#ffcc33', a: 0 });
        sh([[x - 13 * z, y - 24 * z], [x + 13 * z, y - 24 * z], [x + 26 * z, y + 4 * z], [x + 13 * z, y + 32 * z], [x - 13 * z, y + 32 * z], [x - 26 * z, y + 4 * z]], { c: [q[3], q[3], '#ffd257'], a: 0, edge: '#ffe08a' });
        sh([[x - 9 * z, y + 32 * z], [x + 9 * z, y + 32 * z], [x, y + 54 * z]], { c: '#ffcc33', a: Math.PI / 2 });
      });
      name(k, L, ['Eid'], ['#ffcc33', '#ffcc33', '#ffe08a'], '#0b6fa3');
      return k.sew();
    } },

    // Pohela Boishakh: red on white, and an owl mask like those in Dhaka's New Year parade
    { bg: '#f7f4ea', light: true, hub: function (L) { return [L.cx, L.cy]; }, draw: function (L, u) {
      var k = cloth(L, u), s = L.s * 1.04, cx = L.cx, cy = L.cy + 6 * L.s, i, m, bh = Math.max(16, 24 * L.s), y;
      ground(k, L, '#e6dfcd');
      function X(x) { return cx + x * s; } function Y(y) { return cy + y * s; }
      // the red border of a new-year sari
      y = L.h - bh * 1.7; k.shape(K.rect(0, y, L.w, L.h - y), { c: ['#c41f33', '#b0162b'], a: 0 });
      for (i = 0; i < L.w + bh; i += bh * 1.1) k.shape([[i, y + 1], [i + bh * .5, y - bh * .8], [i + bh, y + 1]], { c: '#c41f33', a: 0, len: 6 });
      for (i = bh * .55; i < L.w + bh; i += bh * 1.1) k.shape(K.ellipse(i, y + bh * .72, bh * .2, bh * .2), { c: '#fff3d6', ring: [i, y + bh * .72], len: 4 });
      for (i = 0; i < 28; i++) { var a = i / 28 * TAU, up = Math.abs((a + Math.PI * 1.5) % TAU - Math.PI); if (up > .3 && up < 1.15) continue; /* the ears are here */ k.shape(K.leaf(X(Math.cos(a) * 122), Y(Math.sin(a) * 122), a, 66 * s, 27 * s), { c: ['#ffb52e', '#e8303f', '#0c7a5b', '#1493c9'][i % 4], a: a, len: 7, edge: '#4a0614', kind: LIFE.feather, bare: 1, gap: 1.8, row: 3.3 }); }
      [-1, 1].forEach(function (d) { k.shape([[X(d * 30), Y(-108)], [X(d * 116), Y(-162)], [X(d * 112), Y(-48)]], { c: ['#7a0019', '#a62240'], a: d * -.9, edge: '#ffcc33' }); });
      k.shape(K.ellipse(cx, cy, 128 * s, 128 * s), { c: ['#ff8a2a', '#ffb52e', '#ff8a2a', '#f27b2b'], ring: [cx, cy], edge: '#4a0614' });
      for (m = 0; m < 3; m++) for (i = -2 + m * .5; i <= 2 - m * .5; i++) k.shape(K.ellipse(X(i * 27), Y(52 + m * 21), 13 * s, 17 * s, 0, Math.PI), { c: ['#ffcc33', '#e8303f', '#0c7a5b'][m], a: Math.PI / 2, len: 6, edge: '#4a0614' });
      [-1, 1].forEach(function (d) {
        var x = X(d * 54), y = Y(-24);
        [[60, '#fff8ea'], [47, '#e8303f'], [38, '#fff8ea'], [24, '#0c7a5b'], [15, '#2a0a12']].forEach(function (r) { var eye = r[0] < 30; k.shape(K.ellipse(x, y, r[0] * s, r[0] * s), { c: r[1], ring: [x, y], len: 7, edge: r[0] === 60 ? '#4a0614' : null, kind: eye ? LIFE.eye : 0, bare: eye, gap: eye ? 1.2 : 3.4, row: eye ? 3 : 4.3 }); });
        k.shape(K.ellipse(x - 5 * s, y - 6 * s, 4.5 * s, 4.5 * s), { c: '#ffffff', a: 0, len: 5, kind: LIFE.eye, bare: 1 });
      });
      k.shape([[X(-17), Y(2)], [X(17), Y(2)], [X(0), Y(52)]], { c: ['#7a0019', '#a62240'], a: Math.PI / 2, edge: '#ffcc33' });
      flower(k, X(0), Y(-92), 1.05 * s, '#f9a9b8', '#ffcc33', 9);
      name(k, L, ['Pohela', 'Boishakh'], ['#c41f33', '#c41f33', '#e8303f'], '#ffc247');
      return k.sew();
    } }
  ];

  /* ---------- the thread that keeps changing ---------- */

  var VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 q;
  layout(location=1) in vec4 a0; layout(location=2) in vec4 c0;
  layout(location=3) in vec4 a1; layout(location=4) in vec4 c1;
  layout(location=5) in vec4 mv; // seed, order, width0, width1
  uniform vec2 res, hub0, hub1; uniform float p, t, dpr, scale, look; uniform vec3 mouse; uniform vec4 beat;
  out vec2 v; out vec3 col; out float len; out float wid; out float lift; out float ang; out float glint;
  const float PI = 3.14159265;
  vec4 live(vec4 a, float kd, float seed, vec2 hub, out float g) {
    float k = floor(kd + .001), m = kd - k; g = 0.; vec2 o = a.xy;
    if (k == 3.) { float up = clamp((hub.y - o.y)/res.y*2.2, 0., 1.); a.x += sin(t*1.1 + o.x*.006)*16.*up*scale; a.z += sin(t*1.1 + o.x*.006)*.07*up; }
    else if (k == 6.) g = sin(t*(1.2 + seed*2.) + floor(o.x*.05)*3.)*.24;
    else if (k == 11.) a.xy += vec2(-17., 15.)*scale*exp(-beat.z*9.)*beat.w;
    else if (k == 12.) { float w = sin(t*.9 + m*40.)*.045; a.x += o.y*w; a.z -= w; g = .05 + .07*sin(t*1.7 + m*60.); }
    else if (k == 13.) { vec2 d = mix(vec2(sin(t*.7)*300., 60.*sin(t*.43)), mouse.xy - hub, look); a.xy += d/max(1., length(d))*min(12., length(d)*.05)*scale; }
    else if (k == 14.) { float w = sin(t*.5)*.10, c = cos(w), s = sin(w); vec2 d = o - hub; a.xy = hub + vec2(d.x*c - d.y*s, d.x*s + d.y*c); a.z += w; }
    return a;
  }
  void main() {
    float g0, g1, seed = mv.x;
    vec4 A = live(a0, c0.w, seed, hub0, g0), B = live(a1, c1.w, seed, hub1, g1);
    float lp = clamp(p*1.5 - mv.y*.5, 0., 1.), e = lp*lp*lp*(lp*(lp*6. - 15.) + 10.), hop = sin(PI*e);
    vec2 d = B.xy - A.xy, pos = mix(A.xy, B.xy, e);
    hop *= smoothstep(4., 70., length(d));
    pos += vec2(-d.y, d.x)*hop*(.34 + .12*(seed - .5)) + vec2(sin(seed*40.), cos(seed*57.))*hop*20.*scale;
    float da = mod(B.z - A.z + PI*.5, PI) - PI*.5;
    ang = A.z + da*e + hop*(seed - .5)*5.;
    len = mix(A.w, B.w, e); wid = mix(mv.z, mv.w, e);
    col = mix(c0.rgb, c1.rgb, smoothstep(.25, .75, e)); glint = mix(g0, g1, e); lift = hop;
    // a beat travels through the cloth
    vec2 bd = pos - beat.xy; float br = length(bd), b = exp(-pow((br - beat.z*760.*scale)/(58.*scale), 2.))*exp(-beat.z*1.5)*beat.w;
    pos += bd/max(1., br)*b*20.*scale; lift += b*.8; ang += b*(seed - .5)*.9;
    // and so does a hand
    vec2 md = pos - mouse.xy; float f = exp(-dot(md, md)/(95.*95.))*mouse.z;
    pos += normalize(md + .001)*f*12.; lift += f*.7; ang += f*(seed - .5);
    float sc = 1. + lift*.35; len *= sc; wid *= sc;
    if (len < .4) { gl_Position = vec4(2.); return; }
    v = q*vec2(len*.5 + wid + 3. + lift*9., wid*.5 + 3. + lift*9.);
    float c = cos(ang), s = sin(ang); vec2 w = pos + mat2(c, s, -s, c)*v;
    gl_Position = vec4(w.x/res.x*2. - 1., 1. - w.y/res.y*2., 0., 1.);
  }`;

  function attribs(gl, list) {
    list.forEach(function (a) { gl.bindBuffer(gl.ARRAY_BUFFER, a[1]); gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[2], gl.FLOAT, false, a[3], a[4]); gl.vertexAttribDivisor(a[0], a[0] ? 1 : 0); });
  }
  function buffer(gl, data) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }

  function Year(canvas) {
    var g = G.context(canvas), gl = g.gl, P = G.program(gl, VS, G.FS), Q = G.program(gl, G.BV, G.BF), W, H, D, L, N, vaos = [], bufs = [], tex = [], hubs, self = this;
    var bg = gl.createVertexArray(); gl.bindVertexArray(bg); attribs(gl, [[0, g.quad, 2, 0, 0]]);
    this.mouse = [-999, -999, 0]; this.look = 0; this.beat = [0, 0, 9, 0];
    this.build = function (l, pics) {
      L = l; W = l.w; H = l.h; D = G.sharp();
      canvas.width = Math.round(W * D); canvas.height = Math.round(H * D);
      bufs.forEach(function (b) { gl.deleteBuffer(b); }); vaos.forEach(function (v) { gl.deleteVertexArray(v); }); tex.forEach(function (t) { gl.deleteTexture(t); });
      bufs = []; vaos = []; hubs = SCENES.map(function (s) { return s.hub(L); });
      tex = pics.map(function (p) { gl.bindTexture(gl.TEXTURE_2D, null); return G.texture(gl, p.under); });
      var r = K.rng(99), sizes = ['main', 'sun'].map(function (n) {
        pics.forEach(function (p) { p[n].forEach(function (s) { s.o = s[0] / W + r() * .2; }); p[n].sort(function (a, b) { return a.o - b.o; }); });
        return Math.max.apply(0, pics.map(function (p) { return p[n].length; }));
      });
      N = self.count = sizes[0] + sizes[1];
      var seed = new Float32Array(N), at, k; for (at = 0; at < N; at++) seed[at] = r();
      var data = pics.map(function () { return new Float32Array(N * 8); }), wid = pics.map(function () { return new Float32Array(N); });
      pics.forEach(function (p, k) {
        at = 0;
        ['main', 'sun'].forEach(function (n, gi) {
          for (var i = 0, prev = -1, m = sizes[gi], A = p[n]; i < m; i++, at++) {
            var j = Math.floor(i * A.length / m), s = A[j]; if (!s) continue;
            data[k].set([s[0], s[1], s[2], j === prev ? 0 : s[3], s[4], s[5], s[6], s[7]], at * 8); wid[k][at] = s[8]; prev = j; // two threads on one stitch: hide the second
          }
        });
      });
      var B = data.map(function (d) { return buffer(gl, d); }); bufs = B.slice();
      for (k = 0; k + 1 < pics.length; k++) {
        var mv = new Float32Array(N * 4), far = Math.hypot(W, H) * .75;
        for (at = 0; at < N; at++) mv.set([seed[at], Math.min(1, Math.hypot(data[k][at * 8] - hubs[k + 1][0], data[k][at * 8 + 1] - hubs[k + 1][1]) / far + seed[at] * .15), wid[k][at], wid[k + 1][at]], at * 4);
        var b = buffer(gl, mv), va = gl.createVertexArray(); bufs.push(b); vaos.push(va); gl.bindVertexArray(va);
        attribs(gl, [[0, g.quad, 2, 0, 0], [1, B[k], 4, 32, 0], [2, B[k], 4, 32, 16], [3, B[k + 1], 4, 32, 0], [4, B[k + 1], 4, 32, 16], [5, b, 4, 16, 0]]);
      }
    };
    this.draw = function (where, time) {
      var k = Math.min(SCENES.length - 2, Math.floor(where)), p = where - k, h0 = hubs[k], h1 = hubs[k + 1], U;
      gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND);
      gl.useProgram(Q); gl.bindVertexArray(bg); U = Q.u;
      gl.uniform2f(U.res, W, H); gl.uniform1f(U.p, p); gl.uniform2f(U.light, .5, -.8); gl.uniform1f(U.intro, 1); gl.uniform3f(U.bloom, h1[0], h1[1], 1);
      gl.uniform1i(U.u0, 0); gl.uniform1i(U.u1, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[k]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[k + 1]); gl.activeTexture(gl.TEXTURE0);
      gl.uniform3fv(U.g0, K.hex(SCENES[k].bg)); gl.uniform3fv(U.g1, K.hex(SCENES[k + 1].bg)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(P); gl.bindVertexArray(vaos[k]); U = P.u;
      gl.uniform2f(U.res, W, H); gl.uniform1f(U.p, p); gl.uniform1f(U.t, time); gl.uniform1f(U.dpr, D); gl.uniform1f(U.scale, L.s); gl.uniform1f(U.look, self.look);
      gl.uniform2f(U.hub0, h0[0], h0[1]); gl.uniform2f(U.hub1, h1[0], h1[1]); gl.uniform2f(U.light, .5, -.8); gl.uniform3fv(U.mouse, self.mouse); gl.uniform4fv(U.beat, self.beat);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
    };
  }

  // Phones take the graphics memory back when you switch apps, and usually return it.
  function mend(canvas, live, lost, back, never) {
    var wait = 0;
    canvas.addEventListener('webglcontextlost', function (e) { if (!live()) return; e.preventDefault(); canvas.style.visibility = 'hidden'; lost(); wait = setTimeout(function () { wait = 0; never(); }, 2500); });
    canvas.addEventListener('webglcontextrestored', function () { if (!wait) return; clearTimeout(wait); wait = 0; canvas.style.visibility = ''; try { back(); } catch (e) { never(); } });
  }

  /* ---------- Events ---------- */
  var run = $('#events'), cv = $('#year'), head = $('#events-h'), photo = $('.year-photo'), drum = $('.drum');
  var year = null, L = null, pics = null, inView = false, where = 0, last = 0, time = 0, sign = '', job = 0, asked = false, shown = -1, sinceBeat = 9, force = 0, hand = { x: -999, y: -999, on: 0, to: 0, look: 0 };
  try { year = new Year(cv); } catch (e) { year = null; }

  function build() {
    var me = ++job, w = cv.clientWidth, h = cv.clientHeight, made = [];
    if (!w || !h) return;
    var l = layout(w, h), u = clamp(Math.sqrt(w * h / 1250000), .74, 1.6), b = l.photo;
    ['left', 'top', 'width', 'height'].forEach(function (n, i) { photo.style[n] = b[i] + 'px'; });
    var r = [105 * l.s, 1]; drum.style.left = l.cx - 165 * l.s + 'px'; drum.style.top = l.cy + 44 * l.s - r[0] + 'px'; drum.style.width = 330 * l.s + 'px'; drum.style.height = 2 * r[0] + 'px';
    // one picture at a time, so that scrolling never waits for the sewing
    (function next() {
      if (me !== job) return;
      if (made.length < SCENES.length) { made.push(SCENES[made.length].draw(l, u, photo)); setTimeout(next, 16); return; }
      L = l; pics = made; sign = '';
      if (year) { year.build(l, made); pics = [1]; }
      cv.classList.add('ready');
    })();
  }
  function begin() {
    if (asked) return; asked = true; photo.loading = 'eager';
    var ready = photo.decode ? photo.decode().catch(function () {}) : Promise.resolve();
    Promise.all([ready, fonts('Eid')]).then(build);
  }
  function flat(i) { // no WebGL: the same pictures, sewn once and left still
    var D = G.sharp(), c = cv.getContext('2d'); if (!c) return;
    cv.width = L.w * D; cv.height = L.h * D; c.scale(D, D); c.fillStyle = SCENES[i].bg; c.fillRect(0, 0, L.w, L.h); c.drawImage(pics[i].under, 0, 0, L.w, L.h);
    pics[i].main.concat(pics[i].sun).forEach(function (s) { K.thread2d(c, s); });
  }
  function step(now) {
    requestAnimationFrame(step);
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!inView || !L) return;
    if (K.slow && year) { flatten(); return; }
    var r = run.getBoundingClientRect(), go = clamp(-r.top / Math.max(1, r.height - cv.clientHeight), 0, 1), calm = still(), n = SCENES.length - 1;
    var to = Math.min(n, Math.floor(go * (n + .55) + .45));
    // each step of the scroll sets off a whole change of picture, so it always lands on a finished one
    if (calm || !year) where = to; else { var gap = to - where, by = dt * Math.max(.72, Math.abs(gap) * .95); where = Math.abs(gap) <= by ? to : where + Math.sign(gap) * by; time += dt; }
    var now2 = Math.round(where);
    if (now2 !== shown) {
      if (now2 === 1 && shown >= 0 && !calm) hit(.55);
      shown = now2; drum.hidden = shown !== 1; run.classList.toggle('light', !!SCENES[shown].light);
    }
    var o = clamp(1 - where * 7, 0, 1); photo.style.opacity = o; head.style.opacity = clamp(1 - where * 4, 0, 1); photo.style.visibility = o ? '' : 'hidden';
    sinceBeat += dt; hand.on += (hand.to - hand.on) * (1 - Math.exp(-dt * 7)); hand.look += (hand.to - hand.look) * (1 - Math.exp(-dt * 4));
    photo.style.setProperty('--glass', (calm ? 0 : 105 * hand.on).toFixed(1) + 'px');
    var s = [where, L.w, L.h].join(); if ((calm || !year) && s === sign) return; sign = s;
    if (!year) { flat(where); return; }
    year.mouse = [hand.x, hand.y, calm ? 0 : hand.on]; year.look = calm ? 0 : hand.look;
    year.beat[2] = sinceBeat; year.beat[3] = calm ? 0 : force; year.draw(where, time);
  }
  function hit(f, x, y) { sinceBeat = 0; force = f; if (year) { year.beat[0] = x === undefined ? L.cx + 138 * L.s : x; year.beat[1] = y === undefined ? L.cy + 22 * L.s : y; } }

  // a dhak: a low skin and the crack of a cane stick
  var audio = null;
  function sound() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
      var t = audio.currentTime + .01, o = audio.createOscillator(), v = audio.createGain(), n = audio.createBufferSource(), b = audio.createBuffer(1, 2400, audio.sampleRate), d = b.getChannelData(0), q = audio.createBiquadFilter(), z = audio.createGain();
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(74, t + .09); v.gain.setValueAtTime(.5, t); v.gain.exponentialRampToValueAtTime(.001, t + .5);
      n.buffer = b; q.type = 'bandpass'; q.frequency.value = 1900; z.gain.value = .32;
      o.connect(v).connect(audio.destination); n.connect(q).connect(z).connect(audio.destination); o.start(t); o.stop(t + .55); n.start(t);
    } catch (e) {}
  }
  drum.addEventListener('click', function () { hit(1.25); sound(); });
  run.addEventListener('pointermove', function (e) { var r = cv.getBoundingClientRect(); hand.x = e.clientX - r.left; hand.y = e.clientY - r.top; hand.to = 1; var b = photo.getBoundingClientRect(); photo.style.setProperty('--x', e.clientX - b.left + 'px'); photo.style.setProperty('--y', e.clientY - b.top + 'px'); });
  run.addEventListener('pointerleave', function () { hand.to = 0; });
  ['pointerup', 'pointercancel'].forEach(function (n) { run.addEventListener(n, function (e) { if (e.pointerType !== 'mouse') hand.to = 0; }); });
  // no thread to be had: sew each picture once, on a fresh canvas
  function flatten() { year = null; var c = cv.cloneNode(); c.style.visibility = ''; cv.replaceWith(c); cv = c; L = null; if (asked) build(); }
  mend(cv, function () { return year; }, function () { L = null; }, function () { year = new Year(cv); if (asked) build(); }, flatten);
  near(run, function (v) { if (v) begin(); }, '150% 0px'); near(run, function (v) { inView = v; }, '10% 0px');
  requestAnimationFrame(step);

  /* ---------- days until Bangladesh Night ---------- */
  var night = $('#bangladesh-night'), q = night.dataset.date.split('-').map(Number), day = new Date(q[0], q[1] - 1, q[2]), today = new Date();
  var left = Math.round((day - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5), film = $('#film'), dance = $('#dance'), open = $('.night-open'), scroll = $('#night-scroll');
  var count = left > 0 ? [String(left), left === 1 ? 'day' : 'days'] : left === 0 ? ['আজ'] : null;
  $('#night-next').textContent = left > 0 ? day.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) : left === 0 ? 'Bangladesh Night is today.' : 'Next date coming soon.'; if (left < 0) $('#night-where').hidden = true;
  if (left > 0) film.setAttribute('aria-label', left + (left === 1 ? ' day' : ' days') + ' to go, in embroidered numbers'); else film.setAttribute('aria-hidden', 'true');

  /* Every stitch on the stage looks up the film under it: brightness sets its
     length and the slope of the brightness its direction. Some of them spend the
     countdown as part of the number. */
  var VN = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 q; layout(location=1) in vec4 a0; layout(location=2) in vec4 c0; layout(location=3) in vec2 mv; layout(location=4) in vec4 a1;
  uniform vec2 res; uniform vec4 fit0, fit1; uniform float t, sewn, p, turn, dpr, foot; uniform vec2 on; uniform vec3 mouse; uniform sampler2D film0, film1;
  out vec2 v; out vec3 col; out float len; out float wid; out float lift; out float ang; out float glint;
  float swap;
  vec3 look(sampler2D s, vec4 fit, float o, vec2 x) { vec2 u = (x - fit.xy)/fit.zw; return textureLod(s, u, 0.).rgb*o*smoothstep(0., .1, u.x)*step(0., u.y)*step(u.x, 1.)*step(u.y, 1.); }
  vec3 at(vec2 x) { return swap <= 0. ? look(film0, fit0, on.x, x) : swap >= 1. ? look(film1, fit1, on.y, x) : mix(look(film0, fit0, on.x, x), look(film1, fit1, on.y, x), swap); }
  float lum(vec2 x) { return dot(at(x), vec3(.5, .35, .15)); }
  void main() {
    float seed = mv.x, num = c0.w; vec2 pos = a0.xy; swap = smoothstep(0., .35, turn*1.5 - .8*length((pos - res*vec2(.62, .55))/res.x) - seed*.3); vec3 c = at(pos); float l = dot(c, vec3(.5, .35, .15));
    vec2 g = vec2(lum(pos + vec2(6., 0.)) - lum(pos - vec2(6., 0.)), lum(pos + vec2(0., 6.)) - lum(pos - vec2(0., 6.)));
    float along = atan(g.x, -g.y - 1e-5), m = smoothstep(.03, .14, length(g));
    ang = mix(a0.z, a0.z + (mod(along - a0.z + 1.5708, 3.14159) - 1.5708), m);
    float on = smoothstep(.055, .16, l), roof = smoothstep(.16, .36, pos.y/res.y)*(1. - smoothstep(foot*.86, foot, pos.y));
    col = max(pow(c, vec3(.48))*1.5, vec3(.085, .06, .17) + seed*.02); col = mix(vec3(dot(col, vec3(.4))), col, 1.22); col = mix(col, vec3(.15, .11, .34), 1. - smoothstep(.06, .22, l));
    col *= roof; len = a0.w*mix(.8, 1., on)*roof; wid = mv.y*mix(.8, 1.05, on); glint = 0.; lift = 0.;
    // the number comes apart and its thread flies to the dancer
    float from = length((pos - res*vec2(.62, .55))/res.x), k;
    if (num > .5) {
      k = clamp(sewn*1.6 - seed*.6, 0., 1.); k = k*k*k*(k*(k*6. - 15.) + 10.); float hop = sin(k*3.14159);
      vec2 d = pos - a1.xy; pos = mix(a1.xy, pos, k) + vec2(-d.y, d.x)*hop*(.5 + .3*(seed - .5)) + vec2(sin(seed*40.), cos(seed*57.))*hop*50.;
      ang = mix(a1.z, ang, k) + hop*(seed - .5)*6.; len = mix(a1.w, len, k); wid = mix(3., wid, k); col = mix(c0.rgb, col, smoothstep(.55, 1., k)); lift = hop; glint = (1. - k)*.10*sin(t*1.6 + seed*30.);
    } else { k = smoothstep(0., .3, sewn*1.5 - .35 - from*1.1 - seed*.15); len *= k; lift = (1. - k)*.8; }
    float roll = sin(swap*3.14159); lift += roll*.9; ang += roll*(seed - .5)*2.6; pos.y -= roll*9.; // one act turns into the next
    // then the thread lifts away and leaves the film
    float gone = smoothstep(0., .28, p*1.3 - seed*.55 - .18*from);
    vec2 md = pos - mouse.xy; float ml = length(md), f = smoothstep(130., 92., ml)*mouse.z, whole = smoothstep(.95, 1., sewn);
    gone *= 1. - f; // a hand over the film sews it again
    pos += md/max(1., ml)*f*(1. - whole)*16.; lift += f*(1. - whole)*.6;
    lift += sin(gone*3.14159)*1.1; pos += vec2(sin(seed*40.), -abs(cos(seed*57.)))*gone*70.; ang += gone*(seed - .5)*4.; len *= 1. - gone;
    if (len < .5) { gl_Position = vec4(2.); return; }
    v = q*vec2(len*.5 + wid + 3. + lift*9., wid*.5 + 3. + lift*9.);
    float cs = cos(ang), si = sin(ang); vec2 w = pos + mat2(cs, si, -si, cs)*v;
    gl_Position = vec4(w.x/res.x*2. - 1., 1. - w.y/res.y*2., 0., 1.);
  }`;
  function Stage(canvas) {
    var texs = [], sent = [];
    var g = G.context(canvas, true), gl = g.gl, P = G.program(gl, VN, G.FS), va = null, b1, W, H, D, n = 0;
    this.mouse = [-999, -999, 0];
    this.build = function (w, h, digits) {
      W = w; H = h; D = G.sharp(); canvas.width = Math.round(w * D); canvas.height = Math.round(h * D);
      var u = clamp(w / 2300, .5, .85), r = K.rng(6), rows = [], pool = [], per = 10.6 * u, row = 3.9 * u, x, y, m, i;
      for (y = h * .14, m = 0; y < h + row; y += row, m++) for (x = -(m % 2) * per / 2; x < w + per; x += per) {
        if (r() < .55 * Math.exp(-Math.pow((x / w - .6) / .2, 2) - Math.pow((y / h - .6) / .28, 2))) pool.push(rows.length);
        rows.push([x + (r() - .5) * 1.4, y + (r() - .5) * 1.1, (r() - .5) * .16, 8.2 * u * (.85 + r() * .3)]);
      }
      n = rows.length; var d = new Float32Array(n * 14), pick = {};
      for (i = pool.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), z = pool[i]; pool[i] = pool[j]; pool[j] = z; }
      while (pool.length < digits.length && pool.length < n) pool.push(Math.floor(r() * n));
      digits.forEach(function (s, i) { pick[pool[i]] = s; });
      // drawn in two passes of one list: plain stage first, the number's thread on top
      var order = rows.map(function (_, i) { return i; }), a = order.filter(function (i) { return !pick[i]; }), b = order.filter(function (i) { return pick[i]; });
      a.concat(b).forEach(function (i, at) { var s = pick[i]; d.set(rows[i].concat(s ? [s[4], s[5], s[6], 1] : [0, 0, 0, 0], [r(), 3 * u], s ? [s[0], s[1], s[2], s[3]] : [0, 0, 0, 0]), at * 14); });
      if (va) { gl.deleteVertexArray(va); gl.deleteBuffer(b1); }
      b1 = buffer(gl, d); va = gl.createVertexArray(); gl.bindVertexArray(va); attribs(gl, [[0, g.quad, 2, 0, 0], [1, b1, 4, 56, 0], [2, b1, 4, 56, 16], [3, b1, 2, 56, 32], [4, b1, 4, 56, 40]]);
    };
    // one texture for each act: photographs are sent once, the film whenever it has moved on
    function send(i, el) {
      var ok = el.tagName === 'VIDEO' ? el.readyState >= 2 : el.complete && el.naturalWidth, mark = el.currentTime || 0;
      if (ok && sent[i] !== mark) { texs[i] = texs[i] || G.texture(gl); gl.bindTexture(gl.TEXTURE_2D, texs[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el); sent[i] = mark; }
      return texs[i] ? 1 : 0;
    }
    this.draw = function (st, time, foot) {
      var a = st.now, b = st.next < 0 ? a : st.next, on = [send(a, acts[a]), send(b, acts[b])], U = P.u;
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(P); gl.bindVertexArray(va); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texs[b] || null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texs[a] || null);
      gl.uniform1i(U.film0, 0); gl.uniform1i(U.film1, 1); gl.uniform2fv(U.on, on); gl.uniform4fv(U.fit0, boxes[a]); gl.uniform4fv(U.fit1, boxes[b]);
      gl.uniform2f(U.res, W, H); gl.uniform1f(U.sewn, st.sewn); gl.uniform1f(U.p, st.bare); gl.uniform1f(U.turn, st.turn); gl.uniform1f(U.t, time); gl.uniform1f(U.dpr, D); gl.uniform1f(U.foot, foot);
      gl.uniform2f(U.light, .5, -.8); gl.uniform3fv(U.mouse, this.mouse); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    };
  }

  // The number and the word under it, on the right of the stage
  function digits(w, h) {
    if (!count) return [];
    var tall = w < h * .95, k = new K.Cloth(w, h, { unit: clamp(Math.sqrt(w * h / 1250000), .74, 1.5), seed: 5 }), cx = w * (tall ? .5 : .69), room = w * (tall ? .84 : .46);
    pen.font = face(100); var px = Math.min(100 * room / pen.measureText(count[0]).width, h * (tall ? .36 : .56)), small = px * .30, mid = h * (tall ? .33 : .47);
    [[count[0], px, mid + px * .30], [count[1], small, mid + px * .30 + small * 1.05]].forEach(function (r) {
      if (!r[0]) return; pen.font = face(r[1]); var x = cx - pen.measureText(r[0]).width / 2;
      k.letters(r[0], face(r[1]), x, r[2], { c: ['#c41f4f', '#e8307a'], a: Math.PI / 4, len: 8 }, r[1] * .11);
      k.letters(r[0], face(r[1]), x, r[2], { c: ['#ffcc33', '#ffcc33', '#ffe08a'], a: 0, len: 9, gap: 2, row: 3.2, width: 3 }, 0);
    });
    return k.sew().main;
  }

  /* The programme. Scrolling moves from the number to each act in turn: the thread
     closes over one, changes into the next, and lifts away again. */
  var acts = [dance].concat([].slice.call(document.querySelectorAll('.act'))), names = [].slice.call(document.querySelectorAll('.acts button')), boxes = [];
  var thread = null, nightIn = false, FW = 0, FH = 0, st = { sewn: 0, bare: 0, turn: 0, now: 0, next: -1, wait: 0 }, glass = { x: -999, y: -999, on: 0, to: 0 }, seenNight = '', prev = 0, nightTime = 0, letters = false, lost = false, lit = -2;
  try { thread = new Stage(film); } catch (e) { thread = null; }
  // without the thread: the number is sewn once, then gives way to the acts
  function noThread() {
    thread = null; FW = 0; open.classList.remove('sewn'); open.classList.add('plain');
    var c = film.cloneNode(); c.style.visibility = ''; film.replaceWith(c); film = c;
  }
  if (!thread) noThread(); else open.classList.add('sewn');
  function fit(w, h) {
    var tall = w < h * .95, vh = dance.clientHeight, top = dance.offsetTop, vw = dance.videoWidth || 16, vq = dance.videoHeight || 9, z = Math.max(w / vw, vh / vq), pos = getComputedStyle(dance).objectPosition.split(' ').map(parseFloat);
    boxes = acts.map(function (el, i) {
      if (!i) return [(w - vw * z) * pos[0] / 100, top + (vh - vq * z) * pos[1] / 100, vw * z, vq * z];
      // where on the picture to look, where on the stage to put it, and how wide it is
      var q = el.dataset.at.split(' ').map(Number), r = el.getAttribute('height') / el.getAttribute('width'), ww = tall ? Math.min(w * q[3], (top + vh) * .9 / r) : Math.min(w * q[2], h * q[4] / r), x = tall ? w * .5 - ww * q[0] : Math.max(w - ww, w * q[1] - ww * q[0]), b = [x, (tall ? top + vh : h) - ww * r, ww, ww * r];
      ['left', 'top', 'width', 'height'].forEach(function (n, k) { el.style[n] = b[k] + 'px'; }); return b;
    });
    return tall || top + vh < h - 4 ? top + vh : 1e5;
  }
  function plain(act, w, h) {
    if (w !== FW || Math.abs(h - FH) > 130) {
      FW = w; FH = h; fit(w, h); var D = G.sharp(), c = film.getContext('2d'); film.width = w * D; film.height = h * D; c.scale(D, D);
      digits(w, h).forEach(function (s) { K.thread2d(c, s); });
    }
    film.style.opacity = act < 0 ? 1 : 0; acts.forEach(function (el, i) { el.style.opacity = i === act ? 1 : 0; });
  }
  function play() { if (nightIn && !still() && (st.now === 0 || st.next === 0 || !thread)) { if (dance.paused) { var p = dance.play(); if (p) p.catch(function () {}); } } else if (!dance.paused) dance.pause(); }
  var steps = acts.length + .6;
  function nightStep(now) {
    requestAnimationFrame(nightStep);
    var dt = Math.min(.05, (now - prev) / 1000); prev = now;
    if (!nightIn || !letters || lost) return;
    if (K.slow && thread) noThread();
    var w = film.clientWidth, h = film.clientHeight, calm = still(); if (!w || !h) return;
    var r = scroll.getBoundingClientRect(), go = clamp(-r.top / Math.max(1, r.height - h), 0, 1), want = Math.min(acts.length, Math.floor(go * steps + .35)) - 1; // -1 is the number
    if (!count) want = Math.max(0, want);
    if (want !== lit) { lit = want; open.classList.toggle('playing', want >= 0); names.forEach(function (b, i) { b.setAttribute('aria-current', i === want); }); }
    if (!thread) { plain(want, w, h); return; }
    if (w !== FW || Math.abs(h - FH) > 130) { FW = w; FH = h; thread.build(w, h, digits(w, h)); seenNight = ''; }
    var foot = fit(w, h), to = Math.max(0, want);
    if (calm) { st.sewn = want < 0 ? 0 : 1; st.bare = st.sewn; st.now = to; st.next = -1; st.turn = 0; glass.on = 0; }
    else {
      nightTime += dt;
      if (want < 0 && st.next < 0) { if (st.bare > 0) st.bare = Math.max(0, st.bare - dt / .6); else st.sewn = Math.max(0, st.sewn - dt / 1.5); st.wait = .9; }
      else if (st.sewn < 1) { if (!st.sewn) st.now = to; st.sewn = Math.min(1, st.sewn + dt / 1.8); }
      else if (st.next >= 0) { st.turn += dt / .95; if (st.turn >= 1) { st.now = st.next; st.next = -1; st.turn = 0; st.wait = .1; } }
      else if (st.now !== to) { st.bare = Math.max(0, st.bare - dt / .55); var el = acts[to]; if (!st.bare && (el === dance || el.complete && el.naturalWidth)) st.next = to; }
      else if (st.wait > 0) st.wait -= dt;
      else st.bare = Math.min(1, st.bare + dt / 1.1);
      glass.on += (glass.to - glass.on) * (1 - Math.exp(-dt * 9));
    }
    play();
    var s = [st.sewn, st.bare, st.now, w, h, dance.currentTime, dance.readyState].join(); if (calm && s === seenNight) return; seenNight = s;
    thread.mouse = [glass.x, glass.y, glass.on];
    try { thread.draw(st, nightTime, foot); } catch (e) { noThread(); return; } // opened as a local file, browsers keep pictures private
    acts.forEach(function (el, i) { el.style.opacity = i === st.now ? clamp(st.bare * 3, 0, 1) : 0; });
  }
  names.forEach(function (b, i) { b.addEventListener('click', function () { var r = scroll.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (i + 1.15) / steps * (r.height - film.clientHeight), behavior: still() ? 'auto' : 'smooth' }); }); });
  open.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; var r = film.getBoundingClientRect(); glass.x = e.clientX - r.left; glass.y = e.clientY - r.top; glass.to = 1; });
  open.addEventListener('pointerleave', function () { glass.to = 0; });
  mend(film, function () { return thread; }, function () { lost = true; }, function () { thread = new Stage(film); FW = 0; lost = false; }, function () { lost = false; noThread(); });
  near(scroll, function (v) { nightIn = v; if (v) { if (dance.preload === 'none') { dance.preload = 'auto'; dance.load(); acts.slice(1).forEach(function (el) { el.loading = 'eager'; }); } if (!letters) fonts(count ? count.join('') : 'a').then(function () { letters = true; }); } play(); }, '60% 0px');
  document.addEventListener('calmchange', play);
  requestAnimationFrame(nightStep);
})();
