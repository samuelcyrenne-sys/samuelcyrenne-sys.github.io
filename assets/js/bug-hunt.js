// Bug Hunt: a hidden 30-second mini-game on the homepage.
// Start: type "debug" anywhere on the page, open index.html#debug, or press the
// footer hint button. Click or tap bugs to squash them. Esc quits.
(function () {
  var SECRET = 'debug';
  var KEY_GAP_MS = 1500;
  var HIT_RADIUS = 22;
  var BUG_COLOR = '#e5866b';
  var LEG_COLOR = '#b5604a';
  var BEST_KEY = 'bughunt-best';

  var running = false;
  var typed = '', lastKeyTime = 0;

  // ---------- Secret word ----------
  document.addEventListener('keydown', function (e) {
    if (running || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (!e.key || e.key.length !== 1) return;

    var now = performance.now();
    if (now - lastKeyTime > KEY_GAP_MS) typed = '';
    lastKeyTime = now;
    typed = (typed + e.key.toLowerCase()).slice(-SECRET.length);
    if (typed === SECRET) { typed = ''; start(); }
  });

  function checkHash() { if (location.hash === '#debug') start(); }
  window.addEventListener('hashchange', checkHash);

  var bugBtn = document.querySelector('.game-bug');
  if (bugBtn) bugBtn.addEventListener('click', start);

  // A quiet hello for developers who open DevTools
  if (window.console && console.log) {
    console.log(
      '%cHi, fellow developer 👋%c\nThanks for looking under the hood. Try typing "debug" on this page.',
      'color:#7cc0aa;font:600 14px/1.6 system-ui,sans-serif',
      'color:inherit;font:13px/1.6 system-ui,sans-serif'
    );
  }

  // ---------- Game ----------
  var overlay, canvas, ctx, scoreEl, timeEl, endEl, previousFocus, previousOverflow;
  var bugs = [], bursts = [], score = 0, width = 0, height = 0;
  var roundMs, elapsed, nextSpawn, frame = 0, lastTime = 0, playing = false;

  function readBest() { try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch (e) { return 0; } }
  function saveBest(n) { try { localStorage.setItem(BEST_KEY, String(n)); } catch (e) { /* storage blocked */ } }

  function buildOverlay() {
    overlay = document.createElement('div');
    overlay.className = 'bughunt';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Bug Hunt mini-game');
    overlay.innerHTML =
      '<canvas class="bughunt-canvas"></canvas>' +
      '<div class="bughunt-hud">' +
        '<span class="bughunt-title">Bug Hunt</span>' +
        '<span>Bugs fixed: <b data-score>0</b></span>' +
        '<span><b data-time>30</b>s left</span>' +
        '<button type="button" class="bughunt-btn bughunt-close">Quit <kbd>Esc</kbd></button>' +
      '</div>' +
      '<p class="bughunt-banner" aria-live="polite">Squash the bugs before they crawl away!</p>' +
      '<div class="bughunt-end" hidden>' +
        '<h2 data-result></h2>' +
        '<p class="bughunt-best" data-best></p>' +
        '<div class="bughunt-actions">' +
          '<button type="button" class="btn btn-primary" data-again>Play again</button>' +
          '<button type="button" class="btn" data-exit>Back to portfolio</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);

    canvas = overlay.querySelector('canvas');
    ctx = canvas.getContext('2d');
    scoreEl = overlay.querySelector('[data-score]');
    timeEl = overlay.querySelector('[data-time]');
    endEl = overlay.querySelector('.bughunt-end');

    overlay.querySelector('.bughunt-close').addEventListener('click', stop);
    overlay.querySelector('[data-exit]').addEventListener('click', stop);
    overlay.querySelector('[data-again]').addEventListener('click', newRound);
    canvas.addEventListener('pointerdown', onPointerDown);
    // On document, not the overlay: clicking a bug moves focus to <body>,
    // and Esc / Tab must still work after that
    document.addEventListener('keydown', onOverlayKey);
    window.addEventListener('resize', resize);
  }

  function resize() {
    if (!overlay) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth; height = window.innerHeight;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function start() {
    if (running) return;
    running = true;
    previousFocus = document.activeElement;
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    buildOverlay();
    resize();
    document.dispatchEvent(new CustomEvent('bughunt:start'));
    window.__bughunt = { bugs: bugs, score: function () { return score; } };
    newRound();
  }

  function newRound() {
    bugs.length = 0;
    bursts.length = 0;
    score = 0;
    elapsed = 0;
    nextSpawn = 0;
    roundMs = window.__bughuntRoundMs || 30000;
    scoreEl.textContent = '0';
    timeEl.textContent = String(Math.ceil(roundMs / 1000));
    endEl.hidden = true;
    overlay.classList.remove('is-over');
    overlay.querySelector('.bughunt-close').focus();
    playing = true;
    lastTime = 0;
    if (!frame) frame = requestAnimationFrame(tick);
  }

  function stop() {
    if (!running) return;
    running = false;
    playing = false;
    cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener('resize', resize);
    document.removeEventListener('keydown', onOverlayKey);
    overlay.remove();
    overlay = null;
    delete window.__bughunt;
    document.body.style.overflow = previousOverflow;
    if (location.hash === '#debug') history.replaceState(null, '', location.pathname + location.search);
    if (previousFocus && previousFocus.focus) previousFocus.focus();
    document.dispatchEvent(new CustomEvent('bughunt:end'));
  }

  function endRound() {
    playing = false;
    var best = Math.max(score, readBest());
    saveBest(best);
    overlay.classList.add('is-over');
    overlay.querySelector('[data-result]').textContent =
      'You fixed ' + score + (score === 1 ? ' bug' : ' bugs') + ' in ' + Math.round(roundMs / 1000) + ' seconds.';
    overlay.querySelector('[data-best]').textContent = 'Best: ' + best;
    endEl.hidden = false;
    overlay.querySelector('[data-again]').focus();
  }

  function onOverlayKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); stop(); return; }
    if (e.key !== 'Tab') return;
    // Keep keyboard focus inside the game while it's open
    var focusable = Array.prototype.filter.call(overlay.querySelectorAll('button'), function (b) {
      return b.offsetParent !== null;
    });
    if (!focusable.length) return;
    var first = focusable[0], last = focusable[focusable.length - 1];
    if (!overlay.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  // ---------- Bugs ----------
  function spawnBug(progress) {
    var edge = Math.floor(Math.random() * 4), x, y;
    if (edge === 0) { x = Math.random() * width; y = -20; }
    else if (edge === 1) { x = width + 20; y = Math.random() * height; }
    else if (edge === 2) { x = Math.random() * width; y = height + 20; }
    else { x = -20; y = Math.random() * height; }
    // Aim roughly at the middle third of the screen so bugs cross it
    var tx = width * (0.33 + Math.random() * 0.34), ty = height * (0.33 + Math.random() * 0.34);
    bugs.push({
      x: x, y: y,
      heading: Math.atan2(ty - y, tx - x),
      speed: 1.2 + 1.8 * progress,
      phase: Math.random() * Math.PI * 2,
      size: 0.9 + Math.random() * 0.4
    });
  }

  function onPointerDown(e) {
    if (!playing) return;
    var r = canvas.getBoundingClientRect();
    var px = e.clientX - r.left, py = e.clientY - r.top;
    var hit = -1, bestD = Infinity;
    for (var i = 0; i < bugs.length; i++) {
      var d = Math.hypot(bugs[i].x - px, bugs[i].y - py);
      if (d < HIT_RADIUS * bugs[i].size && d < bestD) { hit = i; bestD = d; }
    }
    if (hit === -1) return;
    var b = bugs.splice(hit, 1)[0];
    score++;
    scoreEl.textContent = String(score);
    for (var k = 0; k < 10; k++) {
      var a = (k / 10) * Math.PI * 2 + Math.random() * 0.4;
      var s = 1.5 + Math.random() * 2.5;
      bursts.push({ x: b.x, y: b.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1 });
    }
  }

  function step(k, dtMs) {
    if (playing) {
      elapsed += dtMs;
      var progress = Math.min(elapsed / roundMs, 1);
      nextSpawn -= dtMs;
      if (nextSpawn <= 0) {
        spawnBug(progress);
        nextSpawn = 900 - 550 * progress;   // 900ms down to 350ms
      }
      timeEl.textContent = String(Math.max(0, Math.ceil((roundMs - elapsed) / 1000)));
      if (elapsed >= roundMs) endRound();
    }

    for (var i = bugs.length - 1; i >= 0; i--) {
      var b = bugs[i];
      b.phase += 0.25 * k;
      b.heading += Math.sin(b.phase * 0.3) * 0.03 * k;   // wavering crawl
      b.x += Math.cos(b.heading) * b.speed * k;
      b.y += Math.sin(b.heading) * b.speed * k;
      if (b.x < -60 || b.x > width + 60 || b.y < -60 || b.y > height + 60) bugs.splice(i, 1);   // escaped
    }

    for (var j = bursts.length - 1; j >= 0; j--) {
      var p = bursts[j];
      p.x += p.vx * k; p.y += p.vy * k;
      p.vx *= Math.pow(0.92, k); p.vy *= Math.pow(0.92, k);
      p.life -= 0.035 * k;
      if (p.life <= 0) bursts.splice(j, 1);
    }
  }

  function drawBug(b) {
    var s = b.size;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.heading);
    // Legs: three per side, swinging with the crawl
    ctx.strokeStyle = LEG_COLOR;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (var i = -1; i <= 1; i++) {
      var swing = Math.sin(b.phase + i * 1.3) * 3 * s;
      ctx.moveTo(i * 5 * s, 0); ctx.lineTo(i * 5 * s + swing, -11 * s);
      ctx.moveTo(i * 5 * s, 0); ctx.lineTo(i * 5 * s - swing, 11 * s);
    }
    // Antennae
    ctx.moveTo(10 * s, -2 * s); ctx.lineTo(17 * s, -6 * s);
    ctx.moveTo(10 * s, 2 * s); ctx.lineTo(17 * s, 6 * s);
    ctx.stroke();
    // Body and head
    ctx.fillStyle = BUG_COLOR;
    ctx.beginPath(); ctx.ellipse(-1 * s, 0, 10 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10 * s, 0, 4 * s, 0, Math.PI * 2); ctx.fill();
    // Shell seam
    ctx.strokeStyle = 'rgba(0,0,0,.25)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-10 * s, 0); ctx.lineTo(8 * s, 0); ctx.stroke();
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    for (var i = 0; i < bugs.length; i++) drawBug(bugs[i]);
    for (var j = 0; j < bursts.length; j++) {
      var p = bursts[j];
      ctx.fillStyle = 'rgba(124,192,170,' + Math.max(p.life, 0).toFixed(2) + ')';
      ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
  }

  function tick(now) {
    var dtMs = lastTime ? Math.min(now - lastTime, 50) : 16.7;   // cap after a pause
    lastTime = now;
    step(dtMs / (1000 / 60), dtMs);
    draw();
    frame = running ? requestAnimationFrame(tick) : 0;
  }

  checkHash();
})();
