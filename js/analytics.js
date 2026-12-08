/* Google Analytics 4 + Meta Pixel for urbanbreadco.com.
   Nothing loads until the IDs below are filled in. Paste them, upload this file, done.
   Events: page views, begin_checkout / InitiateCheckout (js/checkout.js), purchase / Purchase
   (atlas.html, once the order is paid), sign_up / Lead (Bread Drop email sign-up).
   Visitors with Global Privacy Control turned on are never sent to the Meta Pixel (Colorado Privacy Act). */
(function () {
  'use strict';
  var GA4_ID = 'G-9WRLRLMK0T';            // Google Analytics: account Moses Jones > property "Urban Bread Co" > stream "Urban Bread Co website"
  var META_PIXEL_ID = '1036308061237669'; // Meta Events Manager: Moses Izear Jones's Business pixel

  if (window.top !== window) return;          // the atlas inside the home page: the home page counts the visit
  if (window.__ubcAnalytics) return;
  window.__ubcAnalytics = true;
  var gpc = navigator.globalPrivacyControl === true;

  function load(src) { var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }

  if (GA4_ID) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA4_ID, gpc ? { allow_google_signals: false, allow_ad_personalization_signals: false } : {});
    load('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA4_ID));
  }
  if (META_PIXEL_ID && !gpc) {
    var f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
    if (!window._fbq) window._fbq = f;
    f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
    load('https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', META_PIXEL_ID);
    window.fbq('track', 'PageView');
  }

  function ga(name, params) { if (GA4_ID && window.gtag) window.gtag('event', name, params || {}); }
  function fb(name, params) { if (window.fbq) window.fbq('track', name, params || {}); }

  window.addEventListener('ubc:checkout', function () { ga('begin_checkout', { currency: 'USD' }); fb('InitiateCheckout'); });
  window.addEventListener('ubc:purchase', function (e) {
    var d = e.detail || {};
    ga('purchase', { transaction_id: d.order, value: d.value, currency: 'USD' });
    fb('Purchase', { value: d.value, currency: 'USD' });
  });
  window.addEventListener('ubc:signup', function () { ga('sign_up', { method: 'bread_drop' }); fb('Lead'); });
})();
