(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var paused = calm.matches;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return t * t * (3 - 2 * t); }
  function seen(el, fn, margin) {
    if (!('IntersectionObserver' in window)) { fn(true); return; }
    new IntersectionObserver(function (e) { fn(e[e.length - 1].isIntersecting); }, { rootMargin: margin || '0px' }).observe(el);
  }

  /* ---------- the journey ---------- */
  var journey = $('#journey'), cloth = $('#cloth'), verses = $$('.verse'), motion = $$('.motion');
  var stage = null, W = 0, H = 0, onscreen = true, t0 = performance.now(), last = t0, time = 0, where = 0, hand = { x: -999, y: -999, on: 0, to: 0 }, flatNow = -1, still = '';

  try { stage = new window.Kantha.Stage(cloth); } catch (e) { stage = null; }

  function size() {
    var w = cloth.clientWidth, h = cloth.clientHeight;
    // phones resize as the address bar slides away: do not re-sew for that
    if (w === W && Math.abs(h - H) < 130) return;
    W = w; H = h; flatNow = -1; still = '';
    if (stage) stage.build(W, H);
  }
  function target() {
    var r = journey.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
    if (p < .5) return clamp((p - .06) / .28, 0, 1);
    return 1 + clamp((p - .60) / .28, 0, 1);
  }
  function showVerses(w) {
    [clamp(2.6 - w * 6.5, 0, 1), clamp((w < 1 ? 3.2 : 2.6) - Math.abs(w - 1) * 6.5, 0, 1), clamp(2.7 - (2 - w) * 6.5, 0, 1)].forEach(function (o, i) {
      if (stage) stage.quiet = i ? Math.max(stage.quiet, o) : o;
      var v = verses[i]; o = ease(o);
      v.style.opacity = o; if ((o > .5) !== v._on) { v._on = o > .5; v.style.pointerEvents = v._on ? 'auto' : 'none'; $$('a', v).forEach(function (a) { a.tabIndex = v._on ? 0 : -1; }); } // no tabbing to a link nobody can see
      var y = (i - w) * 60 * (1 - o); v.style.translate = '0 ' + y.toFixed(1) + 'px';
    });
  }
  function frame(now) {
    requestAnimationFrame(frame);
    var gap = now - last, dt = Math.min(.05, gap / 1000); last = now;
    if (!onscreen) { gaps = []; spell = 0; return; }
    pace(gap);
    var to = target();
    if (paused) to = Math.round(to);
    else time += dt;
    where = paused ? to : where + (to - where) * (1 - Math.exp(-dt * 9));
    if (Math.abs(to - where) < .0005) where = to;
    showVerses(where);
    if (stage) {
      hand.on += (hand.to - hand.on) * (1 - Math.exp(-dt * 7));
      stage.mouse = [hand.x, hand.y, paused ? 0 : hand.on];
      var intro = paused ? 1 : clamp((now - t0) / 1900, 0, 1);
      var sign = where + '|' + W + '|' + H;
      if (paused && sign === still) return;
      still = paused ? sign : '';
      stage.draw(where, time, intro);
    } else if (!gone) {
      var k = Math.round(where);
      if (k !== flatNow) { flatNow = k; window.Kantha.flat(cloth, k, W, H); }
    }
  }
  // Too slow? Draw fewer pixels, and if that is not enough, sew one still picture per scene.
  var gaps = [], spell = 0, slow = false;
  function pace(gap) {
    if (paused || !stage || gap > 2000) { gaps = []; spell = 0; return; }
    gaps.push(gap); spell += gap;
    if (spell < 900 || gaps.length < 5) return;
    var mid = gaps.sort(function (a, b) { return a - b; })[gaps.length >> 1]; gaps = []; spell = 0;
    if (mid < 45) return; // 30 a second is what phones allow when saving power
    if (window.Kantha.ease()) stage.sharpen(); else { slow = true; flatten(); }
  }
  function flatten() { stage = null; var c = cloth.cloneNode(); cloth.replaceWith(c); cloth = c; flatNow = -1; }
  size();
  addEventListener('resize', size);
  seen(journey, function (v) { onscreen = v; });
  // phones take the graphics memory back when you switch apps, and usually return it
  function mend(canvas, lost, back) {
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); canvas.style.visibility = 'hidden'; lost(); });
    canvas.addEventListener('webglcontextrestored', function () { canvas.style.visibility = ''; back(); });
  }
  var gone = 0;
  mend(cloth, function () { if (!stage) return; stage = null; gone = setTimeout(function () { gone = 0; cloth.style.visibility = ''; flatten(); }, 2500); }, function () {
    if (!gone) return;
    clearTimeout(gone); gone = 0; still = '';
    try { stage = new window.Kantha.Stage(cloth); stage.build(W, H); } catch (e) { flatten(); }
  });
  journey.addEventListener('pointermove', function (e) {
    var r = cloth.getBoundingClientRect(); hand.x = e.clientX - r.left; hand.y = e.clientY - r.top; hand.to = 1;
    if (stage) { var a = Math.atan2(hand.y - H / 2, hand.x - W / 2); stage.light = [Math.cos(a) * .9, Math.sin(a) * .9 - .25]; }
  });
  journey.addEventListener('pointerleave', function () { hand.to = 0; });
  journey.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') hand.to = 0; });
  journey.addEventListener('pointercancel', function () { hand.to = 0; });


  /* ---------- the dancer, in thread ---------- */
  var dance = $('#dance'), film = $('#film'), open = $('.night-open'), run2 = $('#night-scroll'), danceIn = false, thread = null, FW = 0, FH = 0, filmStill = '', glass = { x: 0, y: 0, on: 0, to: 0 };
  if (!calm.matches) try { thread = new window.Kantha.Film(film, dance); } catch (e) { thread = null; }
  function noThread() { thread = null; film.hidden = true; open.classList.remove('sewn'); dance.style.clipPath = ''; }
  if (!thread) noThread();
  function filmFrame(now) {
    if (!thread || !danceIn) return;
    var w = film.clientWidth, h = film.clientHeight, vw = dance.videoWidth, vh = dance.videoHeight;
    if (!vw) return;
    if (w !== FW || Math.abs(h - FH) > 90) { FW = w; FH = h; thread.build(w, h); }
    var r = run2.getBoundingClientRect(), p = clamp((-r.top / Math.max(1, r.height - innerHeight) - .1) / .6, 0, 1), k = Math.max(w / vw, h / vh), pos = parseFloat(getComputedStyle(dance).objectPosition) / 100;
    if (paused) p = p < .5 ? 0 : 1; // paused means still, even while scrolling
    glass.on = paused ? 0 : glass.on + (glass.to - glass.on) * .14;
    var sign = [p, w, h, dance.currentTime].join();
    if (paused && sign === filmStill) return;
    thread.mouse = [glass.x, glass.y, glass.on];
    var ok;
    try { ok = thread.draw(p, now / 1000, [(w - vw * k) * pos, h - vh * k, vw * k, vh * k]); filmStill = ok ? sign : ''; } catch (e) { noThread(); return; } // opened as a local file, browsers keep video private
    if (!ok) return;
    open.classList.add('sewn');
    dance.style.setProperty('--film', p < .01 ? 1 : clamp(p * 4, 0, 1));
    dance.style.clipPath = p < .01 ? 'circle(' + (118 * glass.on).toFixed(1) + 'px at ' + glass.x + 'px ' + glass.y + 'px)' : 'none';
  }
  open.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; var r = film.getBoundingClientRect(); glass.x = e.clientX - r.left; glass.y = e.clientY - r.top; glass.to = 1; });
  open.addEventListener('pointerleave', function () { glass.to = 0; });

  function playDance() { if (danceIn && !paused) { var p = dance.play(); if (p) p.catch(function () {}); } else dance.pause(); }
  function setPaused(v) {
    paused = v; still = '';
    motion.forEach(function (b) { b.setAttribute('aria-pressed', v); });
    document.documentElement.classList.toggle('calm', v); playDance();
  }
  motion.forEach(function (b) { b.addEventListener('click', function () { setPaused(!paused); }); });
  if (calm.addEventListener) calm.addEventListener('change', function () { setPaused(calm.matches); });
  seen(run2, function (v) { danceIn = v; playDance(); }, '200px');
  setPaused(paused);
  (function loop(now) { requestAnimationFrame(loop); filmFrame(now || 0); cityFrame(now || 0); })();
  requestAnimationFrame(frame);

  /* ---------- the label steps aside while you read down ---------- */
  var label = $('.label'), lastY = scrollY;
  addEventListener('scroll', function () {
    var y = scrollY, end = journey.offsetTop + journey.offsetHeight - innerHeight;
    if (Math.abs(y - lastY) > 6) { label.classList.toggle('away', y > lastY && y > end && !label.classList.contains('open')); lastY = y; }
  }, { passive: true });

  var menu = $('.menu');
  function openMenu(v) { label.classList.toggle('open', v); menu.setAttribute('aria-expanded', v); menu.textContent = v ? 'Close' : 'Menu'; }
  menu.addEventListener('click', function () { openMenu(!label.classList.contains('open')); });
  $$('.label nav a').forEach(function (a) { a.addEventListener('click', function () { openMenu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && label.classList.contains('open')) { openMenu(false); menu.focus(); } });
  label.addEventListener('focusout', function (e) { if (e.relatedTarget && !label.contains(e.relatedTarget)) openMenu(false); });
  addEventListener('pointerdown', function (e) { if (label.classList.contains('open') && !label.contains(e.target)) openMenu(false); });

  /* ---------- two cities ---------- */
  var cityBox = $('#cities'), city = null, cityIn = false, CW = 0, CH = 0, sky = null, want = null, cityHand = [-999, -999, 0], cityStill = '';
  try { city = new window.Kantha.Cities(cityBox); } catch (e) { city = null; }
  var cityGone = false;
  mend(cityBox, function () { cityGone = true; }, function () { cityGone = false; CW = 0; try { city = new window.Kantha.Cities(cityBox); } catch (e) { cityGone = true; cityBox.style.visibility = 'hidden'; } });
  seen(cityBox, function (v) { cityIn = v; }, '120px');
  cityBox.addEventListener('pointermove', function (e) { var r = cityBox.getBoundingClientRect(); cityHand = [e.clientX - r.left, e.clientY - r.top, 1]; });
  cityBox.addEventListener('pointerleave', function () { cityHand = [-999, -999, 0]; });
  var range = $('#clock-range');
  function minutesIn(zone, d) {
    var p = new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(d), o = {};
    p.forEach(function (x) { o[x.type] = +x.value; });
    return o.hour * 60 + o.minute;
  }
  var now = new Date(), here = minutesIn('America/Chicago', now), gap = (minutesIn('Asia/Dhaka', now) - here + 1440) % 1440;
  var SKY = [[0, '#0d1a45', '#24407f'], [285, '#182b63', '#5a5fae'], [350, '#5b6fc0', '#f7a08c'], [420, '#ffb94a', '#ffd98a'], [600, '#5fc0ea', '#c9ecf6'], [960, '#5fc0ea', '#d8eff2'], [1070, '#f5953a', '#ffcf70'], [1130, '#8d3a7d', '#f27b65'], [1200, '#1c2f70', '#5a4a96'], [1440, '#0d1a45', '#24407f']];
  function cityFrame(now) {
    if (!cityIn || !want || cityGone) return;
    var w = cityBox.clientWidth, h = cityBox.clientHeight, fresh = w !== CW || h !== CH, tall = w <= 860 && h > w * .7 || w < 620;
    if (fresh) { CW = w; CH = h; if (city) city.build(w, h, tall); cityStill = ''; }
    var sign = JSON.stringify([want, cityHand]);
    if ((paused || slow) && sign === cityStill) return;
    cityStill = sign;
    if (city) { city.mouse = cityHand; city.draw(want, paused || slow ? 0 : now / 1000); }
    else flatCities(w, h, tall, fresh);
  }
  var flatScene = null;
  function flatCities(w, h, tall, fresh) { // no WebGL: the same picture, drawn once per change of light
    var K = window.Kantha, c = cityBox.getContext('2d'), key = JSON.stringify(want);
    if (!fresh && key === flatCities.key) return;
    flatCities.key = key;
    if (fresh) {
      cityBox.width = w; cityBox.height = h; var s = K.cities(w, h, tall ? .8 : .95, tall), art = document.createElement('canvas'), a = art.getContext('2d');
      art.width = w; art.height = h; a.drawImage(s.pic.under, 0, 0, w, h);
      s.pic.main.forEach(function (q) { if (q[7] !== 8 && q[7] !== 10 && q[7] !== 6) K.thread2d(a, q); });
      flatScene = { art: art, info: s.info };
    }
    flatScene.info.forEach(function (o, i) {
      var x = tall ? 0 : i * w / 2, y = tall ? i * h / 2 : 0, ww = tall ? w : w / 2, hh = tall ? h / 2 : h, g = c.createLinearGradient(0, y, 0, y + hh), an = Math.PI * (1 - want.at[i]);
      g.addColorStop(0, css(want.sky[i][0])); g.addColorStop(1, css(want.sky[i][1])); c.save(); c.beginPath(); c.rect(x, y, ww, hh); c.clip(); c.fillStyle = g; c.fillRect(x, y, ww, hh);
      c.fillStyle = want.day[i] ? '#e8303f' : '#fdf3d0'; c.beginPath(); c.arc(o.c[0] + Math.cos(an) * o.r[0], o.c[1] - Math.sin(an) * o.r[1], o.orb, 0, 7); c.fill(); c.restore();
    });
    c.drawImage(flatScene.art, 0, 0);
  }
  function css(v) { return 'rgb(' + v.map(function (x) { return Math.round(x * 255); }).join(',') + ')'; }
  function mix(a, b, t) { var x = window.Kantha.hex(a), y = window.Kantha.hex(b); return x.map(function (v, i) { return v + (y[i] - v) * t; }); }
  function skyAt(m) {
    for (var i = 0; m > SKY[i + 1][0]; i++);
    var t = (m - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]), day = m >= 360 && m < 1110;
    return { sky: [mix(SKY[i][1], SKY[i + 1][1], t), mix(SKY[i][2], SKY[i + 1][2], t)], day: day,
      at: day ? (m - 360) / 750 : ((m - 1110 + 1440) % 1440) / 690,
      night: m < 720 ? 1 - ease(clamp((m - 330) / 90, 0, 1)) : ease(clamp((m - 1030) / 110, 0, 1)) };
  }
  function clockText(m) { var h = Math.floor(m / 60); return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + ' ' + (h < 12 ? 'AM' : 'PM'); }
  function paintSky(el, m) {
    for (var i = 0; m > SKY[i + 1][0]; i++);
    var t = (m - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]);
    el.style.setProperty('--s0', mixHex(SKY[i][1], SKY[i + 1][1], t)); el.style.setProperty('--s1', mixHex(SKY[i][2], SKY[i + 1][2], t));
    var day = m >= 360 && m < 1110, f = day ? (m - 360) / 750 : ((m - 1110 + 1440) % 1440) / 690, a = Math.PI * (1 - f);
    $('.orb', el).setAttribute('transform', 'translate(' + (300 + Math.cos(a) * 260) + ' ' + (330 - Math.sin(a) * 260) + ')');
    el.style.setProperty('--orb', day ? '#e8303f' : '#fdf3d0');
    el.classList.toggle('day', m >= 390 && m < 1085);
  }
  function setClock() {
    var m = +range.value, d = (m + gap) % 1440, a = m >= 360 && m < 1380, b = d >= 390 && d < 1410, s = skyAt(m), t = skyAt(d);
    $('#t-msp').textContent = clockText(m); $('#t-dac').textContent = clockText(d);
    want = { sky: [s.sky, t.sky], night: [s.night, t.night], at: [s.at, t.at], day: [s.day, t.day] };
    var say = a && b ? 'Good time to call. Both cities are awake.'
      : a && d >= 300 && d < 390 ? 'It’s early in Dhaka, but somebody is probably making tea.'
      : a ? 'Dhaka is asleep. Your mother would still pick up.'
      : b ? 'It’s fine over there. You’re the one who should be asleep.' : 'Everyone should be asleep.';
    $('#clock-say').textContent = say;
    range.setAttribute('aria-valuetext', clockText(m) + ' in Minneapolis, ' + clockText(d) + ' in Dhaka. ' + say);
  }
  range.value = here;
  range.addEventListener('input', setClock);
  range.addEventListener('keydown', function (e) { // arrow keys move a quarter of an hour, not a minute
    var by = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15 }[e.key];
    if (!by) return;
    e.preventDefault(); range.value = clamp((by > 0 ? Math.floor(+range.value / 15) : Math.ceil(+range.value / 15)) * 15 + by, 0, 1439); setClock();
  });
  $('#clock-now').addEventListener('click', function () { range.value = minutesIn('America/Chicago', new Date()); setClock(); });
  setClock();

  /* ---------- days until Bangladesh Night ---------- */
  var card = $('#next'), q = card.dataset.date.split('-').map(Number), night = new Date(q[0], q[1] - 1, q[2]), left = Math.round((night - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5), sure = card.dataset.confirmed === 'yes';
  var when = night.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  if (left > 0) {
    $('#count').dataset.text = left; $('#count').setAttribute('aria-label', left + ' days, in embroidered numbers');
    $('#count-h').textContent = left === 1 ? 'day until Bangladesh Night' : 'days until Bangladesh Night';
    $('#count-say').textContent = (sure ? '' : 'Likely ') + when + '.';
    $('#night-next').textContent = 'Next: ' + (sure ? '' : 'likely ') + night.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) + '.';
  } else if (left === 0) {
    $('#count').dataset.text = 'আজ'; $('#count-h').textContent = 'Bangladesh Night is today'; $('#count-say').textContent = 'Come hungry.';
  } else { $('#count').dataset.text = '?'; $('#count-h').textContent = 'Bangladesh Night'; $('#count-say').textContent = 'Next date coming soon.'; }

  /* ---------- the boat comes back at the very end ---------- */
  var shores = $('.shores'), ferry = $('#ferry');
  function sail() {
    if (paused) { ferry.style.translate = ''; return; }
    var r = shores.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) return;
    var p = clamp((innerHeight - r.top) / Math.max(1, r.height), 0, 1);
    ferry.style.translate = ((ease(p) - 1) * 62).toFixed(2) + '% 0';
  }
  addEventListener('scroll', sail, { passive: true }); sail();

  /* ---------- the embroidered patches ---------- */
  $$('canvas[data-art]').forEach(function (c) {
    var wide = 0, sewn = false;
    function sew(still) { wide = c.clientWidth; if (window.Kantha.sewPatch) window.Kantha.sewPatch(c, still || paused); }
    seen(c, function (v) { if (!v || sewn) return; sewn = true;
      if (c.dataset.text && document.fonts && document.fonts.load) document.fonts.load('800 100px Anek', c.dataset.text).then(function () { sew(); }, function () { sew(); }); else sew(); }, '110px 0px');
    addEventListener('resize', function () { if (sewn && Math.abs(c.clientWidth - wide) > 4) { clearTimeout(c._t); c._t = setTimeout(sew, 250, true); } });
  });

  /* ---------- photographs that are sewn first, then become photographs ---------- */
  function Reveal(canvas) {
    var film = null, run = 0;
    this.play = function (img, swap) {
      var me = ++run, go = function () {
        if (me !== run) return;
        try { film = film || new window.Kantha.Film(canvas, img, [.8, 1.12, 0]); } catch (e) { swap(); return; }
        var w = canvas.clientWidth, h = canvas.clientHeight, k = Math[getComputedStyle(img).objectFit === 'contain' ? 'min' : 'max'](w / img.naturalWidth, h / img.naturalHeight), pos = getComputedStyle(img).objectPosition.split(' ').map(parseFloat), box = [(w - img.naturalWidth * k) * pos[0] / 100, (h - img.naturalHeight * k) * pos[1] / 100, img.naturalWidth * k, img.naturalHeight * k], start = performance.now();
        film.source = img; film.build(w, h); canvas.style.visibility = 'visible'; swap();
        (function step(now) {
          if (me !== run) return;
          var t = (now - start) / 1000, p = paused ? 1 : ease(clamp((t - .45) / 1.2, 0, 1));
          try { film.draw(p, 0, box); } catch (e) { canvas.style.visibility = 'hidden'; return; }
          if (p < 1) requestAnimationFrame(step); else canvas.style.visibility = 'hidden';
        })(start);
      };
      if (paused) { canvas.style.visibility = 'hidden'; swap(); return; }
      if (img.complete && img.naturalWidth) go(); else { img.loading = 'eager'; img.addEventListener('load', go, { once: true }); img.addEventListener('error', function () { if (me === run) swap(); }, { once: true }); }
    };
  }
  var joinPhoto = $('.join-photo img'), joinShow = new Reveal($('#join-film')), joined = false;
  seen(joinPhoto, function (v) { if (v && !joined) { joined = true; joinShow.play(joinPhoto, function () {}); } }, '-25% 0px');

  /* ---------- choose one of several ---------- */
  function choose(buttons, fn) {
    buttons.forEach(function (b) {
      b.addEventListener('click', function () { buttons.forEach(function (o) { o.setAttribute('aria-pressed', o === b); }); fn(+(b.dataset.p || b.dataset.a || b.dataset.cloth || 0)); });
    });
  }
  var pb = $$('.pitha-list button'), pp = $$('#plate-svg path');
  function pick(i) { pp.forEach(function (p) { p.classList.toggle('on', +p.dataset.p === i); }); }
  choose(pb, pick); pick(0);
  pp.forEach(function (p) { p.addEventListener('click', function () { pb[+p.dataset.p].click(); }); });

  var shots = $$('#spot img');
  var act = 0, spotShow = new Reveal($('#spot-film'));
  choose($$('.acts button'), function (i) {
    if (act === i) return;
    act = i;
    spotShow.play(shots[i], function () {
      shots.forEach(function (s, j) { s.classList.toggle('on', j === i); if (j === i) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true'); });
    });
  });

  /* ---------- your name ---------- */
  var en = $('#name-en'), bn = $('#name-bn'), cv = $('#name-cloth'), needle = $('#needle');
  var CLOTHS = [
    { bg: '#182b63', dots: '#2b4488', halo: ['#e8303f', '#f0444a'], ink: ['#ffcc33', '#ffcc33', '#ffe08a'], a: '#f27b95', b: '#7ec46b' },
    { bg: '#8d0a24', dots: '#a62240', halo: ['#0b6fa3', '#1493c9'], ink: ['#fff3d6', '#fff3d6', '#ffd9a0'], a: '#ffcc33', b: '#7ec46b' },
    { bg: '#006a4e', dots: '#1c8264', halo: ['#c41f33', '#e8303f'], ink: ['#ffd257', '#ffd257', '#fff0b8'], a: '#f9a9b8', b: '#b5dd62' },
    { bg: '#f7f8f4', dots: '#dcdfd6', halo: ['#ffc247', '#f7a51c'], ink: ['#8d0a24', '#8d0a24', '#c41f33'], a: '#e8607f', b: '#0c7a5b' }
  ], which = 0, touched = false, note = $('#name-note'), save = $('#name-save'), run = 0, sewing = null;

  function sewName(fast) {
    var K = window.Kantha, w = cv.width, h = cv.height, c = cv.getContext('2d'), th = CLOTHS[which], text = bn.value.trim() || (touched ? '' : 'গোল্ডি');
    var k = new K.Cloth(w, h, { unit: 1.55, seed: 5 }), px = 330, ctx = document.createElement('canvas').getContext('2d'), TAU = Math.PI * 2, i;
    function face(s) { return '800 ' + s + 'px Anek, "Noto Sans Bengali", sans-serif'; }
    // long names go on two lines rather than shrinking to a thread
    ctx.font = face(px);
    var parts = text.split(' '), lines = [text];
    if (parts.length > 1 && ctx.measureText(text).width > w * 1.15) {
      var cut = 1, best = 1e9;
      for (i = 1; i < parts.length; i++) { var worst = Math.max(ctx.measureText(parts.slice(0, i).join(' ')).width, ctx.measureText(parts.slice(i).join(' ')).width); if (worst < best) { best = worst; cut = i; } }
      lines = [parts.slice(0, cut).join(' '), parts.slice(cut).join(' ')];
    }
    if (lines.length > 1) px = 225;
    ctx.font = face(px);
    var wide = Math.max.apply(0, lines.map(function (l) { return ctx.measureText(l).width; }));
    px = Math.min(px, px * (w - 260) / Math.max(1, wide)); ctx.font = face(px);
    var rows = lines.map(function (l, j) {
      var m = ctx.measureText(l), mid = h * (lines.length > 1 ? (j ? .575 : .30) : .45);
      return [l, w / 2 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, mid + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2];
    });
    k.shape(K.rect(0, 0, w, h), { bare: 1, c: th.dots, wave: [6, 300, .12], len: 10, gap: 12, row: 13, width: 2.2, vary: .02 });
    // border: a running row of petals with a vine
    var step = 75, n1 = w / step, n2 = h / step;
    function bud(px_, py, a, j) { k.shape(K.leaf(px_, py, a, 44, 25), { c: j % 2 ? th.a : th.b, a: a, len: 6, edge: j % 2 ? th.b : th.a }); }
    for (i = 0; i < n1; i++) { bud(i * step + 16, 36, 0, i); bud(i * step + 16, h - 36, 0, i + 1); }
    for (i = 1; i < n2 - 1; i++) { bud(36, i * step + 16, Math.PI / 2, i); bud(w - 36, i * step + 16, Math.PI / 2, i + 1); }
    k.line(K.rect(68, 68, w - 136, h - 136).concat([[68, 68]]), { c: th.ink[0], width: 3 });
    k.line(K.rect(80, 80, w - 160, h - 160).concat([[80, 80]]), { c: th.a, width: 3 });
    K.lotus(k, w / 2, h - 106, 1.5, 0);
    [-1, 1].forEach(function (s) {
      var v = []; for (var q = 0; q <= 30; q++) v.push([w / 2 + s * (120 + q * 9.4), h - 140 + Math.sin(q * .52) * 16]);
      k.line(v, { c: th.b, width: 3.2 });
      for (q = 4; q < 30; q += 5) k.shape(K.leaf(v[q][0], v[q][1], (q % 2 ? -1 : 1) * 1 + (s < 0 ? Math.PI : 0), 34, 18), { c: q % 2 ? th.a : th.b, a: 1, len: 6 });
    });
    rows.forEach(function (r) { k.letters(r[0], face(px), r[1], r[2], { c: th.halo, a: Math.PI / 4, len: 8 }, px * .13); });
    rows.forEach(function (r) { k.letters(r[0], face(px), r[1], r[2], { c: th.ink, a: 0, len: 8.5, gap: 2, row: 3, width: 3 }, 0); });
    var s = k.sew(), under = s.under, all = s.main, me = ++run;
    all.forEach(function (q) { q.o = q[0] + Math.sin(q[1] * .02) * 40; }); all.sort(function (a, b) { return a.o - b.o; });
    function ground(to) { c.save(); c.beginPath(); c.rect(0, 0, to, h); c.clip(); c.fillStyle = th.bg; c.fillRect(0, 0, w, h); c.drawImage(under, 0, 0); c.restore(); }
    c.fillStyle = th.bg; c.fillRect(0, 0, w, h);
    if (fast || paused) { ground(w); all.forEach(function (q) { K.thread2d(c, q); }); needle.style.opacity = 0; return; }
    // plain chalk-dark cloth first, then the thread arrives left to right
    var at = 0, start = performance.now(), dur = 2600, from = 0;
    needle.style.opacity = 1;
    (function go(nw) {
      if (me !== run) return;
      var p = paused ? 1 : clamp((nw - start) / dur, 0, 1), to = Math.floor(all.length * p), edge = to < all.length ? all[to].o : w + 60, q;
      c.save(); c.beginPath(); c.rect(from, 0, Math.max(0, edge + 60 - from), h); c.clip(); c.fillStyle = th.bg; c.fillRect(0, 0, w, h); c.drawImage(under, 0, 0); c.restore();
      from = edge + 60;
      for (; at < to; at++) K.thread2d(c, all[at]);
      q = all[Math.min(all.length - 1, to)];
      var r = cv.clientWidth / w; needle.style.transform = 'translate(' + q[0] * r + 'px,' + q[1] * r + 'px) rotate(' + (-35 + Math.sin(nw * .02) * 12) + 'deg)';
      if (p < 1) requestAnimationFrame(go); else { needle.style.opacity = 0; needle.style.transform = ''; }
    })(start);
  }
  function later() { clearTimeout(sewing); sewing = setTimeout(sewName, 420); }
  en.addEventListener('input', function () {
    touched = true;
    bn.value = window.toBangla(en.value); later();
    var odd = en.value.match(/[^\u0000-\u024f\u0300-\u036f\u0980-\u09ff\u1e00-\u1eff\u2010-\u201f]+/g);
    note.textContent = odd && bn.value.trim() ? 'We left out ' + odd.join(' ') + ', because we can only sound out English letters. Add it in the “In Bangla” box if you know the spelling.' : en.value.trim() && !bn.value.trim() ? 'We can only sound out names typed in English letters. If you know the Bangla, type it in the “In Bangla” box.' : '';
    save.disabled = !bn.value.trim();
  });
  bn.addEventListener('input', function () { touched = true; save.disabled = !bn.value.trim(); later(); });
  choose($$('.swatches button'), function (i) { which = i; sewName(); });
  save.addEventListener('click', function () {
    clearTimeout(sewing); run++; sewName(true);
    cv.toBlob(function (b) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-name-in-bangla.png'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
      note.textContent = 'Saved as my-name-in-bangla.png.';
    });
  });
  var begun = false;
  seen(cv, function (v) {
    if (!v || begun) return; begun = true;
    var go = function () { sewName(); };
    if (document.fonts && document.fonts.load) document.fonts.load('800 100px Anek', 'গোল্ডি').then(go, go); else go();
  }, '-80px');
})();
