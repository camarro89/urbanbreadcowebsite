(function () {
  'use strict';

  /* ── Nav scroll behaviour ── */
  const nav = document.getElementById('ubc-nav');
  if (nav) {
    function onScroll() {
      nav.classList.toggle('is-scrolled', window.scrollY > 40);
      document.documentElement.classList.toggle('ubc-compact', window.scrollY > 120);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ── Mobile hamburger ── */
  const hamburger = document.getElementById('ubc-hamburger');
  const mobileNav = document.getElementById('ubc-mobile-nav');
  if (hamburger && mobileNav) {
    hamburger.addEventListener('click', function () {
      const open = mobileNav.classList.toggle('is-open');
      hamburger.classList.toggle('is-open', open);
      hamburger.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });
    function closeMenu() {
      mobileNav.classList.remove('is-open');
      hamburger.classList.remove('is-open');
      hamburger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }
    // Close on backdrop click
    mobileNav.addEventListener('click', function (e) {
      if (e.target === mobileNav) closeMenu();
    });
    // Close on nav link click
    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });
    // Close with the Escape key and return focus to the menu button
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileNav.classList.contains('is-open')) { closeMenu(); hamburger.focus(); }
    });
  }

  /* ── Active nav link by current page ── */
  const currentPage = window.location.pathname.split('/').pop().replace(/\.html$/, '').replace(/^index$/, '') || '/';
  document.querySelectorAll('.ubc-nav-links a, .ubc-mobile-nav a').forEach(function (link) {
    const href = link.getAttribute('href');
    if (href === currentPage) {
      link.classList.add('active');
    }
  });

  /* ── Smooth anchor scroll (respects fixed nav height) ── */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      const target = document.querySelector(this.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
      const top = target.getBoundingClientRect().top + window.scrollY - navH - 16;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  /* ── Lazy-load images with IntersectionObserver ── */
  if ('IntersectionObserver' in window) {
    const imgObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        const img = entry.target;
        if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
        if (img.dataset.srcset) { img.srcset = img.dataset.srcset; delete img.dataset.srcset; }
        imgObs.unobserve(img);
      });
    }, { rootMargin: '200px' });
    document.querySelectorAll('img[data-src]').forEach(function (img) { imgObs.observe(img); });
  }

  /* ── Animate elements on scroll ── */
  if ('IntersectionObserver' in window) {
    const fadeObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          fadeObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.fade-in').forEach(function (el) { fadeObs.observe(el); });
  }

  /* ── Google Analytics + Meta Pixel (IDs live in js/analytics.js) ── */
  const ga = document.createElement('script');
  ga.src = '/js/analytics.js?v=2'; ga.defer = true;
  document.head.appendChild(ga);

  /* ── Bread Drop email sign-up at the top of every footer (api/bread-drop.php) ── */
  const footer = document.querySelector('.ubc-site-footer');
  if (footer && !footer.querySelector('.ubc-drop')) {
    const drop = document.createElement('section');
    drop.className = 'ubc-drop';
    drop.setAttribute('aria-labelledby', 'ubc-drop-h');
    drop.innerHTML =
      '<div class="ubc-drop-text"><h2 id="ubc-drop-h">Get the Bread Drop</h2>' +
      '<p>One email when something new comes out of the oven: new breads, holiday pre-orders and specials.</p></div>' +
      '<form class="ubc-drop-form" novalidate>' +
      '<label for="ubc-drop-email" class="ubc-drop-label">Email address</label>' +
      '<div class="ubc-drop-row"><input id="ubc-drop-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" required>' +
      '<button type="submit">Sign me up</button></div>' +
      '<label class="ubc-drop-consent"><input type="checkbox" name="consent"> Yes, email me Urban Bread Co Bread Drops: new breads, holiday pre-orders and specials. Unsubscribe anytime.</label>' +
      '<div class="ubc-drop-hp" aria-hidden="true"><label for="ubc-drop-web">Website</label><input id="ubc-drop-web" name="website" tabindex="-1" autocomplete="off"></div>' +
      '<p class="ubc-drop-msg" role="status" aria-live="polite"></p>' +
      '</form>';
    footer.insertBefore(drop, footer.firstChild);
    const form = drop.querySelector('form'), msg = drop.querySelector('.ubc-drop-msg'), btn = form.querySelector('button');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const email = form.email.value.trim();
      msg.classList.remove('is-error');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = 'Please enter a valid email address.'; msg.classList.add('is-error'); form.email.focus(); return; }
      if (!form.consent.checked) { msg.textContent = 'Please tick the box to get Bread Drop emails.'; msg.classList.add('is-error'); form.consent.focus(); return; }
      btn.disabled = true; msg.textContent = 'Signing you up…';
      fetch('/api/bread-drop.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ email: email, consent: true, website: form.website.value }) })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (!r.ok) throw new Error(r.error || 'Something went wrong. Please try again.');
          form.reset(); msg.textContent = r.message;
          try { window.dispatchEvent(new CustomEvent('ubc:signup')); } catch (x) {}
        })
        .catch(function (err) { msg.textContent = err.message || 'Something went wrong. Please try again.'; msg.classList.add('is-error'); })
        .then(function () { btn.disabled = false; });
    });
  }

})();


/* Black Friday 2026 banner: shows on Black Friday only (Fri Nov 27, Mountain time), then removes itself.
   The deal itself is applied by checkout (api/private/lib.php) during the same window. */
(function () {
  var start = new Date('2026-11-27T00:00:00-07:00').getTime();
  var end = new Date('2026-11-27T23:59:59-07:00').getTime();
  var now = Date.now();
  if (now < start || now > end) return;
  function show() {
    if (document.getElementById('ubc-bf-banner')) return;
    var bar = document.createElement('div');
    bar.id = 'ubc-bf-banner';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Black Friday offer');
    bar.style.cssText = 'background:var(--orange,#FF6B35);color:#fff;text-align:center;padding:10px 16px;font-size:15px;line-height:1.4;font-weight:600;position:relative;z-index:1000;';
    bar.innerHTML = 'Black Friday only: buy 3 full loaves, get a mini free. Today until midnight. ' +
      '<a href="/menu#browse-menu" style="color:#fff;text-decoration:underline;white-space:nowrap;">Order now &rarr;</a>';
    document.body.insertBefore(bar, document.body.firstChild);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
})();
