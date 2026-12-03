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
})();
