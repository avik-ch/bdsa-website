/* Events and Bangladesh Night.
   Events is a row of patches. Bangladesh Night is one stage: the days left are
   sewn on it, and that thread becomes the dancer and then each act in turn. */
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
  row.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); ends();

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
