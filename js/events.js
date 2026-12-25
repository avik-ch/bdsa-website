/* Events and Bangladesh Night.
   Events is a row of patches. Bangladesh Night is one stage: the days left, then
   the dancer and each act in turn. A hand over a picture turns it to thread. */
(function () {
  'use strict';
  var K = window.Kantha, G = K && K.gl, root = document.documentElement;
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

  function attribs(gl, list) {
    list.forEach(function (a) { gl.bindBuffer(gl.ARRAY_BUFFER, a[1]); gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[2], gl.FLOAT, false, a[3], a[4]); gl.vertexAttribDivisor(a[0], a[0] ? 1 : 0); });
  }
  function buffer(gl, data) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }

  // Phones take the graphics memory back when you switch apps, and usually return it.
  function mend(canvas, live, lost, back, never) {
    var wait = 0;
    canvas.addEventListener('webglcontextlost', function (e) { if (!live()) return; e.preventDefault(); canvas.style.visibility = 'hidden'; lost(); wait = setTimeout(function () { wait = 0; never(); }, 2500); });
    canvas.addEventListener('webglcontextrestored', function () { if (!wait) return; clearTimeout(wait); wait = 0; canvas.style.visibility = ''; try { back(); } catch (e) { never(); } });
  }

  /* ---------- Events: a row to swipe, or step through with the arrows ---------- */
  var row = $('.row'), cards = [].slice.call(row.children), arrows = [].slice.call(document.querySelectorAll('.arrows button'));
  function spot(c) { return c.offsetLeft - cards[0].offsetLeft; }
  function ends() { arrows[0].disabled = row.scrollLeft < 8; arrows[1].disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 8; }
  arrows.forEach(function (b, side) {
    b.addEventListener('click', function () {
      var x = row.scrollLeft, next = side ? cards.filter(function (c) { return spot(c) > x + 8; })[0] : cards.filter(function (c) { return spot(c) < x - 8; }).pop();
      if (next) row.scrollTo({ left: spot(next), behavior: still() ? 'auto' : 'smooth' });
    });
  });
  // the pitha plate: a name picks out its pitha, and a pitha its name
  var pithas = [].slice.call(document.querySelectorAll('.pitha-list button')), shapes = [].slice.call(document.querySelectorAll('.plate path'));
  function pick(n) { pithas.concat(shapes).forEach(function (el) { var on = el.dataset.p === n; if (el.type) el.setAttribute('aria-pressed', on); else el.classList.toggle('on', on); }); }
  pithas.concat(shapes).forEach(function (el) { el.addEventListener('click', function () { pick(el.dataset.p); }); }); pick('0');
  // a photo from the event: a mouse only has to point (in the CSS); a tap, Enter or Space turns it on and off
  var finger = false; row.addEventListener('pointerdown', function (e) { finger = e.pointerType !== 'mouse'; });
  [].forEach.call(document.querySelectorAll('.peek'), function (b) { b.addEventListener('click', function (e) { if (finger || !e.detail) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); }); });
  // what an event's name means: a mouse points and the keyboard tabs to it (in the CSS); a tap shows it, and a tap anywhere puts it away
  var means = [].slice.call(document.querySelectorAll('.means button'));
  function tell(b) { means.forEach(function (m) { m.setAttribute('aria-expanded', m === b); }); }
  means.forEach(function (b) { b.addEventListener('click', function () { if (finger) tell(b.getAttribute('aria-expanded') === 'true' ? null : b); }); });
  document.addEventListener('pointerdown', function (e) { if (!e.target.closest('.means button')) tell(null); });
  row.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); ends();

  /* ---------- days until Bangladesh Night ---------- */
  var night = $('#bangladesh-night'), q = night.dataset.date.split('-').map(Number), day = new Date(q[0], q[1] - 1, q[2]), today = new Date();
  var left = Math.round((day - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5), film = $('#film'), dance = $('#dance'), open = $('.night-open'), scroll = $('#night-scroll');
  var count = left > 0 ? [String(left), left === 1 ? 'day remaining' : 'days remaining'] : left === 0 ? ['আজ'] : null;
  $('#night-next').textContent = left > 0 ? day.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) : left === 0 ? 'Bangladesh Night is today.' : 'Next date coming soon.'; if (left < 0) $('#night-where').hidden = true;
  if (left > 0) film.setAttribute('aria-label', count.join(' ') + ', in embroidered letters'); else film.setAttribute('aria-hidden', 'true');

  /* Every stitch on the stage looks up the picture under it: brightness sets its
     length and the slope of the brightness its direction. They only show under a
     hand. The number has stitches of its own (c0.w is 1), shown before the acts. */
  var VN = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 q; layout(location=1) in vec4 a0; layout(location=2) in vec4 c0; layout(location=3) in vec2 mv;
  uniform vec2 res; uniform vec4 fit; uniform float t, number, on, dpr, foot; uniform vec3 mouse; uniform sampler2D film;
  out vec2 v; out vec3 col; out float len; out float wid; out float lift; out float ang; out float glint;
  vec3 at(vec2 x) { vec2 u = (x - fit.xy)/fit.zw; return textureLod(film, u, 0.).rgb*on*smoothstep(0., .1, u.x)*step(0., u.y)*step(u.x, 1.)*step(u.y, 1.); }
  float lum(vec2 x) { return dot(at(x), vec3(.5, .35, .15)); }
  void main() {
    if (c0.w != number) { gl_Position = vec4(2.); return; }
    float seed = mv.x; vec2 pos = a0.xy, md = pos - mouse.xy; float ml = length(md), f = smoothstep(130., 92., ml)*mouse.z;
    ang = a0.z; len = a0.w; wid = mv.y; col = c0.rgb; lift = 0.; glint = 0.;
    if (number > .5) { glint = .10*sin(t*1.6 + seed*30.); pos += md/max(1., ml)*f*16.; lift = f*.6; }
    else {
      if (f <= 0.) { gl_Position = vec4(2.); return; }
      vec3 c = at(pos); float l = dot(c, vec3(.5, .35, .15));
      vec2 g = vec2(lum(pos + vec2(6., 0.)) - lum(pos - vec2(6., 0.)), lum(pos + vec2(0., 6.)) - lum(pos - vec2(0., 6.)));
      float along = atan(g.x, -g.y - 1e-5), m = smoothstep(.03, .14, length(g)), full = smoothstep(.055, .16, l), roof = smoothstep(.16, .36, pos.y/res.y)*(1. - smoothstep(foot*.86, foot, pos.y)), gone = 1. - f;
      ang = mix(ang, ang + (mod(along - ang + 1.5708, 3.14159) - 1.5708), m);
      col = max(pow(c, vec3(.48))*1.5, vec3(.085, .06, .17) + seed*.02); col = mix(vec3(dot(col, vec3(.4))), col, 1.22); col = mix(col, vec3(.15, .11, .34), 1. - smoothstep(.06, .22, l))*roof;
      len *= full*roof*f; wid *= mix(.8, 1.05, full);
      lift = sin(gone*3.14159)*1.1; pos += vec2(sin(seed*40.), -abs(cos(seed*57.)))*gone*70.; ang += gone*(seed - .5)*4.;
    }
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
      var u = clamp(w / 2300, .5, .85), r = K.rng(6), all = [], per = 10.6 * u, row = 3.9 * u, x, y, m;
      for (y = h * .14, m = 0; y < h + row; y += row, m++) for (x = -(m % 2) * per / 2; x < w + per; x += per)
        all.push([x + (r() - .5) * 1.4, y + (r() - .5) * 1.1, (r() - .5) * .16, 8.2 * u * (.85 + r() * .3), 0, 0, 0, 0, r(), 3 * u]);
      digits.forEach(function (s) { all.push([s[0], s[1], s[2], s[3], s[4], s[5], s[6], 1, r(), s[8]]); });
      n = all.length; var d = new Float32Array(n * 10); all.forEach(function (a, i) { d.set(a, i * 10); });
      if (va) { gl.deleteVertexArray(va); gl.deleteBuffer(b1); }
      b1 = buffer(gl, d); va = gl.createVertexArray(); gl.bindVertexArray(va); attribs(gl, [[0, g.quad, 2, 0, 0], [1, b1, 4, 40, 0], [2, b1, 4, 40, 16], [3, b1, 2, 40, 32]]);
    };
    // one texture for each act: photographs are sent once, the film whenever it has moved on
    function send(i, el) {
      var ok = el.tagName === 'VIDEO' ? el.readyState >= 2 : el.complete && el.naturalWidth, mark = el.currentTime || 0;
      if (ok && sent[i] !== mark) { texs[i] = texs[i] || G.texture(gl); gl.bindTexture(gl.TEXTURE_2D, texs[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el); sent[i] = mark; }
      return texs[i] ? 1 : 0;
    }
    this.draw = function (act, time, foot) {
      var U = P.u, i = Math.max(0, act), hand = act < 0 || this.mouse[2] > .004, on = act >= 0 && hand ? send(i, acts[i]) : 0;
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (!hand) return;
      gl.useProgram(P); gl.bindVertexArray(va); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texs[i] || null);
      gl.uniform1i(U.film, 0); gl.uniform1f(U.on, on); gl.uniform4fv(U.fit, boxes[i]); gl.uniform1f(U.number, act < 0 ? 1 : 0);
      gl.uniform2f(U.res, W, H); gl.uniform1f(U.t, time); gl.uniform1f(U.dpr, D); gl.uniform1f(U.foot, foot);
      gl.uniform2f(U.light, .5, -.8); gl.uniform3fv(U.mouse, this.mouse); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    };
  }

  // The number, and what it counts in finer thread under it, on the right of the stage
  function digits(w, h) {
    if (!count) return [];
    var tall = w < h * .95, cx = w * (tall ? .5 : .69), room = w * (tall ? .84 : .46), out = [];
    function wide(t) { pen.font = face(100); return pen.measureText(t).width / 100; }
    function sew(t, px, y, unit, edge) {
      var k = new K.Cloth(w, h, { unit: unit, seed: 5 }), x = cx - wide(t) * px / 2;
      if (edge) k.letters(t, face(px), x, y, { c: ['#c41f4f', '#e8307a'], a: Math.PI / 4, len: 8 }, px * .11);
      k.letters(t, face(px), x, y, { c: ['#ffcc33', '#ffcc33', '#ffe08a'], a: 0, len: 9, gap: 2, row: 3.2, width: 3 }, 0);
      k.sew().main.forEach(function (s) { if (edge) s[8] = 3; out.push(s); });
    }
    var px = Math.min(room / wide(count[0]), h * (tall ? .36 : .56)), y = h * (tall ? .33 : .45) + px * .30;
    sew(count[0], px, y, clamp(Math.sqrt(w * h / 1250000), .74, 1.5), true);
    if (count[1]) { var small = Math.min(px * .34, room / wide(count[1])); sew(count[1], small, y + px * .07 + small, small / 78, false); }
    return out;
  }

  /* The programme. Scrolling moves from the number to each act in turn, each a clean
     picture that fades in as the last one fades out. */
  var acts = [dance].concat([].slice.call(document.querySelectorAll('.act'))), names = [].slice.call(document.querySelectorAll('.acts button')), boxes = [];
  var thread = null, nightIn = false, FW = 0, FH = 0, now = -1, show = 1, glass = { x: -999, y: -999, on: 0, to: 0 }, seenNight = '', prev = 0, nightTime = 0, letters = false, lost = false, lit = -2;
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
  function play() { if (nightIn && !still() && (now === 0 || !thread)) { if (dance.paused) { var p = dance.play(); if (p) p.catch(function () {}); } } else if (!dance.paused) dance.pause(); }
  var steps = acts.length + .6;
  function nightStep(ms) {
    requestAnimationFrame(nightStep);
    var dt = Math.min(.05, (ms - prev) / 1000); prev = ms;
    if (!nightIn || !letters || lost) return;
    if (K.slow && thread) noThread();
    var w = film.clientWidth, h = film.clientHeight, calm = still(); if (!w || !h) return;
    var r = scroll.getBoundingClientRect(), go = clamp(-r.top / Math.max(1, r.height - h), 0, 1), want = Math.min(acts.length, Math.floor(go * steps + .35)) - 1; // -1 is the number
    if (!count) want = Math.max(0, want);
    if (want !== lit) { lit = want; open.classList.toggle('playing', want >= 0); names.forEach(function (b, i) { b.setAttribute('aria-current', i === want); }); }
    if (!thread) { plain(want, w, h); return; }
    if (w !== FW || Math.abs(h - FH) > 130) { FW = w; FH = h; thread.build(w, h, digits(w, h)); seenNight = ''; }
    var foot = fit(w, h);
    if (calm) { now = want; show = 1; glass.on = 0; }
    else {
      nightTime += dt;
      if (now !== want) { glass.to = 0; show = Math.max(0, show - dt / .22); if (!show) { now = want; glass.on = 0; } }
      else show = Math.min(1, show + dt / .4);
      glass.on += (glass.to - glass.on) * (1 - Math.exp(-dt * 9)); if (!glass.to && glass.on < .004) glass.on = 0;
    }
    play();
    acts.forEach(function (el, i) { el.style.opacity = i === now ? show : 0; }); film.style.opacity = show;
    var s = [now, w, h].join(); if ((calm || now >= 0 && !glass.on) && s === seenNight) return; seenNight = calm || !glass.on ? s : '';
    thread.mouse = [glass.x, glass.y, glass.on];
    try { thread.draw(now, nightTime, foot); } catch (e) { noThread(); } // opened as a local file, browsers keep pictures private
  }
  names.forEach(function (b, i) { b.addEventListener('click', function () { var r = scroll.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (i + 1.15) / steps * (r.height - film.clientHeight), behavior: still() ? 'auto' : 'smooth' }); }); });
  // a mouse sews wherever it goes; on a touch screen a tap sews that spot for a moment
  var tap = 0, mouse = false;
  function hand(e) { var r = film.getBoundingClientRect(); glass.x = e.clientX - r.left; glass.y = e.clientY - r.top; glass.to = e.target.closest('h2, p, button') ? 0 : 1; }
  open.addEventListener('pointerdown', function (e) { mouse = e.pointerType === 'mouse'; });
  open.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { clearTimeout(tap); hand(e); } });
  open.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') glass.to = 0; });
  open.addEventListener('click', function (e) { if (mouse) return; hand(e); clearTimeout(tap); tap = setTimeout(function () { glass.to = 0; }, 2600); });
  mend(film, function () { return thread; }, function () { lost = true; }, function () { thread = new Stage(film); FW = 0; lost = false; }, function () { lost = false; noThread(); });
  near(scroll, function (v) { nightIn = v; if (v) { if (dance.preload === 'none') { dance.preload = 'auto'; dance.load(); acts.slice(1).forEach(function (el) { el.loading = 'eager'; }); } if (!letters) fonts(count ? count.join('') : 'a').then(function () { letters = true; }); } play(); }, '60% 0px');
  document.addEventListener('calmchange', play);
  requestAnimationFrame(nightStep);
})();
