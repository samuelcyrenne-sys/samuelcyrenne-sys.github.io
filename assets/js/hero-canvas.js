// Homepage hero background. Particles swarm in and form large "SC" initials.
// The mouse scatters the letters (they spring back) and pulls loose particles
// into orbit. Pauses when off screen or during the Bug Hunt game; for reduced
// motion the initials are drawn once, still.
(function () {
  var hero = document.querySelector('.hero');
  if (!hero) return;

  var canvas = document.createElement('canvas');
  if (!canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.className = 'hero-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  hero.insertBefore(canvas, hero.firstChild);

  var INITIALS = 'SC';
  var MAX_LETTER_PARTICLES = 420;
  var SCATTER_RADIUS = 90;
  var GRAVITY_RADIUS = 220;
  var LINK_DIST = 90;
  var FORM_TIMEOUT_MS = 3000;

  var narrowQuery = window.matchMedia('(max-width: 760px)');
  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  var rgb = toRgb(getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()) || [124, 192, 170];
  var rgbStr = rgb.join(',');

  var letters = [];   // particles with a target on the initials
  var loose = [];     // free particles that orbit the cursor
  var width = 0, height = 0;
  var mouse = { x: -9999, y: -9999 };
  var frame = 0, lastTime = 0, startTime = 0;
  var onScreen = true, gamePaused = false, formed = false;

  function toRgb(color) {
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color);
    if (!m) return null;
    var hex = m[1];
    if (hex.length === 3) hex = hex.replace(/./g, '$&$&');
    var n = parseInt(hex, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function narrow() { return narrowQuery.matches; }

  function randomParticle() {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.5
    };
  }

  // Render the initials offscreen and sample filled pixels on a grid
  function computeTargets() {
    var off = document.createElement('canvas');
    off.width = width; off.height = height;
    var o = off.getContext('2d');

    var textHeight = narrow() ? height * 0.7 : Math.min(height * 0.8, 340);
    var fontSize = Math.round(textHeight / 0.72);   // cap height is ~0.72em
    o.font = '600 ' + fontSize + 'px "IBM Plex Sans", system-ui, sans-serif';
    o.textBaseline = 'alphabetic';
    var textWidth = o.measureText(INITIALS).width;

    var x;
    if (narrow()) {
      x = (width - textWidth) / 2;
    } else {
      var containerRight = width / 2 + Math.min(1040, width) / 2 - 20;
      x = containerRight - textWidth;
    }
    var y = height / 2 + textHeight / 2;
    o.fillStyle = '#000';
    o.fillText(INITIALS, x, y);

    var step = narrow() ? 5 : 6;
    var data = o.getImageData(0, 0, width, height).data;
    var targets = [];
    for (var py = 0; py < height; py += step) {
      for (var px = 0; px < width; px += step) {
        if (data[(py * width + px) * 4 + 3] > 128) targets.push({ x: px, y: py });
      }
    }
    // Evenly thin out if there are too many, so the shape stays complete
    if (targets.length > MAX_LETTER_PARTICLES) {
      var ratio = targets.length / MAX_LETTER_PARTICLES, thinned = [];
      for (var i = 0; i < MAX_LETTER_PARTICLES; i++) thinned.push(targets[Math.floor(i * ratio)]);
      targets = thinned;
    }
    return targets;
  }

  function resize() {
    var w = hero.clientWidth, h = hero.clientHeight;
    if (!w || !h) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (width && height) {
      letters.concat(loose).forEach(function (p) { p.x *= w / width; p.y *= h / height; });
    }
    width = w; height = h;

    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Pair particles with targets by index; spawn or drop as needed
    var targets = computeTargets();
    while (letters.length < targets.length) letters.push(randomParticle());
    letters.length = targets.length;
    letters.forEach(function (p, i) { p.tx = targets[i].x; p.ty = targets[i].y; });

    var looseCount = narrow() ? 20 : 40;
    while (loose.length < looseCount) loose.push(randomParticle());
    loose.length = looseCount;

    if (motionQuery.matches) {
      letters.forEach(function (p) { p.x = p.tx; p.y = p.ty; p.vx = p.vy = 0; });
      markFormed();
    }
    draw();
  }

  function markFormed() {
    if (formed) return;
    formed = true;
    canvas.dataset.formed = 'true';
  }

  // k = elapsed time in 60fps frames, so motion is the same speed on any screen
  function step(k) {
    var springDamping = Math.pow(0.9, k);
    var driftDamping = Math.pow(0.97, k);
    var totalDist = 0;

    for (var i = 0; i < letters.length; i++) {
      var p = letters[i];
      p.vx += (p.tx - p.x) * 0.012 * k;
      p.vy += (p.ty - p.y) * 0.012 * k;
      var dx = p.x - mouse.x, dy = p.y - mouse.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < SCATTER_RADIUS && d > 0) {
        var push = 1.6 * (1 - d / SCATTER_RADIUS) * k;
        p.vx += (dx / d) * push;
        p.vy += (dy / d) * push;
      }
      p.vx *= springDamping;
      p.vy *= springDamping;
      p.x += p.vx * k;
      p.y += p.vy * k;
      totalDist += Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y);
    }

    for (var j = 0; j < loose.length; j++) {
      var q = loose[j];
      var mx = mouse.x - q.x, my = mouse.y - q.y;
      var md = Math.sqrt(mx * mx + my * my);
      if (md < GRAVITY_RADIUS && md > 8) {
        var pull = 0.06 * (1 - md / GRAVITY_RADIUS) * k;
        q.vx += (mx / md) * pull + (-my / md) * 0.04 * k;   // pull in + sideways = orbit
        q.vy += (my / md) * pull + (mx / md) * 0.04 * k;
      }
      q.vx = q.vx * driftDamping + (Math.random() - 0.5) * 0.03 * k;
      q.vy = q.vy * driftDamping + (Math.random() - 0.5) * 0.03 * k;
      q.x = (q.x + q.vx * k + width) % width;
      q.y = (q.y + q.vy * k + height) % height;
    }

    if (!formed && letters.length &&
        (totalDist / letters.length < 1.5 || performance.now() - startTime > FORM_TIMEOUT_MS)) {
      markFormed();
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 1;

    // Links only involve loose particles; letter-to-letter would be too dense
    for (var i = 0; i < loose.length; i++) {
      var a = loose[i];
      for (var j = i + 1; j < loose.length + letters.length; j++) {
        var b = j < loose.length ? loose[j] : letters[j - loose.length];
        var dx = a.x - b.x, dy = a.y - b.y;
        if (dx > LINK_DIST || dx < -LINK_DIST || dy > LINK_DIST || dy < -LINK_DIST) continue;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < LINK_DIST) {
          ctx.strokeStyle = 'rgba(' + rgbStr + ',' + ((1 - d / LINK_DIST) * 0.16).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    ctx.fillStyle = 'rgba(' + rgbStr + ',' + (narrow() ? 0.35 : 0.75) + ')';
    for (var k = 0; k < letters.length; k++) ctx.fillRect(letters[k].x - 0.9, letters[k].y - 0.9, 1.8, 1.8);
    ctx.fillStyle = 'rgba(' + rgbStr + ',0.5)';
    for (var m = 0; m < loose.length; m++) ctx.fillRect(loose[m].x - 0.8, loose[m].y - 0.8, 1.6, 1.6);

    canvas.classList.add('is-ready');
  }

  function tick(now) {
    var k = lastTime ? Math.min((now - lastTime) / (1000 / 60), 3) : 1;   // cap after a pause
    lastTime = now;
    step(k);
    draw();
    frame = requestAnimationFrame(tick);
  }

  function shouldRun() {
    return onScreen && !gamePaused && document.visibilityState === 'visible' && !motionQuery.matches;
  }

  function update() {
    if (shouldRun()) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
    }
  }

  hero.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var r = hero.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  });
  hero.addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });

  document.addEventListener('bughunt:start', function () { gamePaused = true; update(); });
  document.addEventListener('bughunt:end', function () { gamePaused = false; update(); });
  document.addEventListener('visibilitychange', update);

  function onQueryChange(q, fn) {
    if (q.addEventListener) q.addEventListener('change', fn); else q.addListener(fn);
  }
  onQueryChange(motionQuery, function () { resize(); update(); });
  onQueryChange(narrowQuery, resize);

  function start() {
    startTime = performance.now();
    if ('ResizeObserver' in window) {
      new ResizeObserver(resize).observe(hero);   // also fires once right away
    } else {
      window.addEventListener('resize', resize);
      resize();
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[entries.length - 1].isIntersecting;
        update();
      }).observe(hero);
    }
    update();
  }

  // Wait for the web font so the initials are sampled in the right typeface
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(start, start);
  } else {
    start();
  }
})();
