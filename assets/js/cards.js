// Projects page card effects: 3D tilt toward the mouse with a light sheen,
// and a preview that plays through each project's screenshots on hover.
(function () {
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;

  var cards = document.querySelectorAll('a.card');
  var TILT_DEG = 6;

  // ---------- Tilt + sheen ----------
  cards.forEach(function (card) {
    card.classList.add('tilt');
    var pending = null;

    card.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      if (!pending) requestAnimationFrame(apply);
      pending = e;
    });

    card.addEventListener('pointerleave', function () {
      pending = null;
      card.style.transform = '';
    });

    function apply() {
      var e = pending;
      pending = null;
      if (!e) return;
      var r = card.getBoundingClientRect();
      var dx = (e.clientX - r.left) / r.width - 0.5;    // -0.5 .. 0.5
      var dy = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = 'perspective(900px) rotateX(' + (-dy * TILT_DEG).toFixed(2) +
        'deg) rotateY(' + (dx * TILT_DEG).toFixed(2) + 'deg) translateY(-3px)';
      card.style.setProperty('--sx', ((dx + 0.5) * 100).toFixed(1) + '%');
    }
  });

  // ---------- Hover preview ----------
  // Plays through the screenshots listed in data-preview with a slow pan.
  // A card can use a clip instead with data-preview-video="path.mp4".
  var FRAME_MS = 1400;

  cards.forEach(function (card) {
    var media = card.querySelector('.card-media');
    if (!media || !(media.dataset.preview || media.dataset.previewVideo)) return;

    var frames = null, dots = null, video = null, timer = 0, index = 0;

    function build() {
      if (media.dataset.previewVideo) {
        video = document.createElement('video');
        video.className = 'preview-frame preview-video is-active';
        video.src = media.dataset.previewVideo;
        video.muted = true; video.loop = true; video.playsInline = true;
        video.setAttribute('aria-hidden', 'true');
        media.appendChild(video);
        frames = [video];
        return;
      }
      frames = media.dataset.preview.split(',').map(function (src) {
        var img = document.createElement('img');
        img.className = 'preview-frame';
        img.src = src.trim();
        img.alt = '';
        img.loading = 'lazy';
        media.appendChild(img);
        return img;
      });
      if (frames.length > 1) {
        dots = document.createElement('span');
        dots.className = 'preview-dots';
        dots.setAttribute('aria-hidden', 'true');
        frames.forEach(function () { dots.appendChild(document.createElement('i')); });
        media.appendChild(dots);
      }
    }

    function show(i) {
      index = i;
      media.dataset.frame = String(i);
      frames.forEach(function (f, n) { f.classList.toggle('is-active', n === i); });
      if (dots) Array.prototype.forEach.call(dots.children, function (d, n) { d.classList.toggle('is-active', n === i); });
    }

    function start() {
      if (!frames) build();
      media.classList.add('is-previewing');
      if (video) { video.play().catch(function () {}); return; }
      show(0);
      clearInterval(timer);
      if (frames.length > 1) {
        timer = setInterval(function () { show((index + 1) % frames.length); }, FRAME_MS);
      }
    }

    function stop() {
      clearInterval(timer);
      timer = 0;
      media.classList.remove('is-previewing');
      if (video) { video.pause(); return; }
      if (frames) show(0);
    }

    card.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') start(); });
    card.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') stop(); });
    card.addEventListener('focus', start);
    card.addEventListener('blur', stop);
  });
})();
