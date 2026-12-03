// Mobile menu toggle, footer year, scroll reveal and card glow.
(function () {
  // Lets CSS hide reveal targets only when this script is running
  document.documentElement.classList.add('js');

  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');

  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close' : 'Menu';
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setOpen(!nav.classList.contains('is-open'));
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // Scroll reveal: blocks fade up once as they enter the viewport.
  // Siblings get a small stagger so rows of cards arrive one after another.
  var revealTargets = document.querySelectorAll([
    '.hero .container > div', '.section', '.card', '.skill-group',
    '.timeline > li', '.skill-evidence > li', '.resume',
    '.contact-list > li', '.gallery figure', '.meta-list'
  ].join(','));

  var siblingIndex = new Map();
  revealTargets.forEach(function (el) {
    var i = siblingIndex.get(el.parentNode) || 0;
    siblingIndex.set(el.parentNode, i + 1);
    el.classList.add('reveal');
    if (i) el.style.setProperty('--reveal-delay', Math.min(i * 70, 350) + 'ms');
  });

  if ('IntersectionObserver' in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
        // Once faded in, drop the reveal styles so the element's own transitions (hover etc.) apply
        entry.target.addEventListener('transitionend', function done(e) {
          if (e.target !== entry.target || e.propertyName !== 'opacity') return;
          entry.target.removeEventListener('transitionend', done);
          entry.target.classList.remove('reveal', 'is-visible');
          entry.target.style.removeProperty('--reveal-delay');
        });
      });
    // threshold 0, not a fraction: a block much taller than the screen could never reach 10% visible
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
    revealTargets.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add('is-visible'); });
  }

  // Card glow: a soft light follows the mouse across cards (styled in CSS via --mx / --my).
  document.querySelectorAll('.card, .skill-group, .contact-list a, .meta-list, .resume')
    .forEach(function (el) { el.classList.add('glow'); });

  // With reduced motion the glow stays centred instead of following the mouse
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var glowEvent = null;
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || (reduceMotion && reduceMotion.matches)) return;
    if (!glowEvent) requestAnimationFrame(updateGlow);
    glowEvent = e;
  });

  function updateGlow() {
    var e = glowEvent;
    glowEvent = null;
    var el = e.target.closest && e.target.closest('.glow');
    if (!el) return;
    var r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }
})();
