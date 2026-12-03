// Homepage hero background: a quiet field of particles that drift and move
// aside around the mouse. Pauses when off screen; still for reduced motion.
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

  var LINK_DIST = 110;
  var REPEL_RADIUS = 120;
  var narrowQuery = window.matchMedia('(max-width: 760px)');
  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  var rgb = toRgb(getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()) || [124, 192, 170];
  var dotColor = 'rgba(' + rgb.join(',') + ',0.55)';
  var lineRgb = 'rgba(' + rgb.join(',') + ',';

  var particles = [];
  var width = 0, height = 0;
  var mouse = { x: -9999, y: -9999 };
  var frame = 0;
  var onScreen = true;

  function toRgb(color) {
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color);
    if (!m) return null;
    var hex = m[1];
    if (hex.length === 3) hex = hex.replace(/./g, '$&$&');
    var n = parseInt(hex, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function targetCount() { return narrowQuery.matches ? 26 : 55; }

  function makeParticle() {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.5
    };
  }

  function resize() {
    var w = hero.clientWidth, h = hero.clientHeight;
    if (!w || !h) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Keep particles in the same relative spot when the hero changes size
    if (width && height) {
      particles.forEach(function (p) { p.x *= w / width; p.y *= h / height; });
    }
    width = w; height = h;

    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var count = targetCount();
    while (particles.length < count) particles.push(makeParticle());
    particles.length = count;

    draw();
  }

  // k = elapsed time in 60fps frames, so motion is the same speed on any screen
  function step(k) {
    var damping = Math.pow(0.97, k);
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var dx = p.x - mouse.x, dy = p.y - mouse.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < REPEL_RADIUS && d > 0) {
        var force = 0.25 * (1 - d / REPEL_RADIUS) * k;
        p.vx += (dx / d) * force;
        p.vy += (dy / d) * force;
      }
      p.vx = p.vx * damping + (Math.random() - 0.5) * 0.03 * k;
      p.vy = p.vy * damping + (Math.random() - 0.5) * 0.03 * k;
      p.x = (p.x + p.vx * k + width) % width;
      p.y = (p.y + p.vy * k + height) % height;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 1;
    for (var i = 0; i < particles.length; i++) {
      for (var j = i + 1; j < particles.length; j++) {
        var a = particles[i], b = particles[j];
        var dx = a.x - b.x, dy = a.y - b.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < LINK_DIST) {
          ctx.strokeStyle = lineRgb + ((1 - d / LINK_DIST) * 0.18).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    ctx.fillStyle = dotColor;
    for (var k = 0; k < particles.length; k++) {
      ctx.fillRect(particles[k].x - 0.8, particles[k].y - 0.8, 1.6, 1.6);
    }
    canvas.classList.add('is-ready');
  }

  var lastTime = 0;
  function tick(now) {
    // Cap the step after a pause so particles don't jump
    var k = lastTime ? Math.min((now - lastTime) / (1000 / 60), 3) : 1;
    lastTime = now;
    step(k);
    draw();
    frame = requestAnimationFrame(tick);
  }

  function shouldRun() {
    return onScreen && document.visibilityState === 'visible' && !motionQuery.matches;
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

  if ('ResizeObserver' in window) {
    new ResizeObserver(resize).observe(hero);
  } else {
    window.addEventListener('resize', resize);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      onScreen = entries[entries.length - 1].isIntersecting;
      update();
    }).observe(hero);
  }

  document.addEventListener('visibilitychange', update);
  function onQueryChange(q, fn) {
    if (q.addEventListener) q.addEventListener('change', fn); else q.addListener(fn);
  }
  onQueryChange(motionQuery, update);
  onQueryChange(narrowQuery, resize);

  resize();
  update();
})();
