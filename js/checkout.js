/* Urban Bread Co — secure checkout.
   The page only says WHICH breads the customer wants. /api/quote.php and /api/checkout.php
   (on our server) set every price, then GoHighLevel takes payment on a fixed invoice. */
(function () {
  'use strict';
  var PID_KEY = 'ubc-passport-id', CONTACT_KEY = 'ubc-contact', ORDER_KEY = 'ubc-last-order';

  function passportId() {
    var id = null;
    try { id = localStorage.getItem(PID_KEY); } catch (e) {}
    if (!/^[a-f0-9]{32}$/.test(id || '')) {
      var b = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(b);
      id = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      try { localStorage.setItem(PID_KEY, id); } catch (e) {}
    }
    return id;
  }
  function savedContact() { try { return JSON.parse(localStorage.getItem(CONTACT_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function money(n) { return '$' + Number(n).toFixed(2); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function post(url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'Something went wrong. Please try again.' }; }); })
      .catch(function () { return { ok: false, error: 'No connection. Please check your internet and try again.' }; });
  }

  var css = '' +
    '.ubcx-back{position:fixed;inset:0;z-index:99999;background:rgba(8,5,0,.78);display:grid;place-items:center;padding:16px;font-family:Outfit,system-ui,sans-serif}' +
    '.ubcx{width:min(480px,100%);max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);overflow:auto;-webkit-overflow-scrolling:touch;background:#150d05;color:#faf7f2;border:1px solid rgba(242,228,196,.18);border-radius:18px;padding:22px;box-shadow:0 24px 80px rgba(0,0,0,.6)}' +
    '.ubcx h2{font-family:Syne,sans-serif;font-weight:800;font-size:1.5rem;margin:0 0 4px}' +
    '.ubcx .sub{margin:0 0 16px;color:rgba(242,228,196,.8);font-size:.95rem}' +
    '.ubcx label{display:block;font-size:.82rem;letter-spacing:.06em;text-transform:uppercase;color:rgba(242,228,196,.85);margin:12px 0 6px}' +
    '.ubcx input{width:100%;box-sizing:border-box;font:inherit;font-size:1rem;color:#faf7f2;background:#0d0900;border:1px solid rgba(242,228,196,.25);border-radius:10px;padding:12px 14px}' +
    '.ubcx input:focus{outline:2px solid #ff6b35;outline-offset:1px;border-color:#ff6b35}' +
    '.ubcx .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}' +
    '.ubcx label.opt{display:flex;gap:10px;align-items:flex-start;text-transform:none;letter-spacing:0;font-size:.9rem;line-height:1.4;margin:16px 0 0;cursor:pointer}' +
    '.ubcx label.opt input{width:20px;height:20px;flex:0 0 20px;margin:1px 0 0;accent-color:#ff6b35;padding:0}' +
    '.ubcx fieldset.addr{border:1px solid rgba(242,228,196,.18);border-radius:12px;padding:4px 12px 12px;margin:14px 0 0}' +
    '.ubcx fieldset.addr legend{font-size:.82rem;letter-spacing:.06em;text-transform:uppercase;color:#ffcfb3;padding:0 6px}' +
    '.ubcx .two{display:grid;grid-template-columns:1fr 110px;gap:10px}' +
    '.ubcx input[type=date]{color-scheme:dark;min-height:48px}' +
    '.ubcx textarea{width:100%;box-sizing:border-box;font:inherit;font-size:1rem;color:#faf7f2;background:#0d0900;border:1px solid rgba(242,228,196,.25);border-radius:10px;padding:12px 14px;min-height:70px;resize:vertical}' +
    '.ubcx .hint{font-size:.82rem;color:rgba(242,228,196,.7);margin:6px 0 0}' +
    '.ubcx .sum{margin:18px 0 0;border-top:1px solid rgba(242,228,196,.15);padding-top:14px;font-size:.95rem}' +
    '.ubcx .row{display:flex;justify-content:space-between;gap:12px;padding:3px 0}' +
    '.ubcx .row span:first-child{color:rgba(242,228,196,.85)}' +
    '.ubcx .row.good span{color:#ffb08f}' +
    '.ubcx .row.total{font-weight:700;font-size:1.15rem;border-top:1px solid rgba(242,228,196,.15);margin-top:8px;padding-top:10px}' +
    '.ubcx .hint{margin:10px 0 0;color:#ffcfb3;font-size:.9rem}' +
    '.ubcx .err{margin:12px 0 0;color:#ffb4a2;font-size:.95rem}' +
    '.ubcx .btns{display:flex;gap:10px;margin-top:18px}' +
    '.ubcx button{font:inherit;font-weight:700;border-radius:999px;padding:14px 18px;cursor:pointer;border:0}' +
    '.ubcx .pay{flex:1;background:#ff6b35;color:#1a0b04}' +
    '.ubcx .pay[disabled]{opacity:.55;cursor:wait}' +
    '.ubcx .cancel{background:transparent;color:#faf7f2;border:1px solid rgba(242,228,196,.3)}' +
    '.ubcx button:focus-visible{outline:2px solid #ffcfb3;outline-offset:2px}' +
    '.ubcx .safe{margin:12px 0 0;font-size:.82rem;color:rgba(242,228,196,.7);text-align:center}';

  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dayToYmd(day) { // "Wed Dec 23" -> "2026-12-23"
    var now = new Date(), d = new Date(String(day).replace(/^[A-Za-z]{3},?\s+/, '') + ' ' + now.getFullYear());
    if (isNaN(d)) return '';
    if (d < new Date(now.getFullYear(), now.getMonth(), now.getDate() - 60)) d.setFullYear(d.getFullYear() + 1);
    return ymd(d);
  }
  function start(opts) {
    if (!opts || !opts.items || !opts.items.length) return;
    if (!document.getElementById('ubcx-style')) { var st = document.createElement('style'); st.id = 'ubcx-style'; st.textContent = css; document.head.appendChild(st); }
    var c = savedContact(), a = c.address || {}, lastFocus = document.activeElement;
    var fixedDay = opts.day ? dayToYmd(opts.day) : '';
    var t0 = new Date(), minDay = ymd(new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + 1)), maxDay = ymd(new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + 90));
    var back = document.createElement('div');
    back.className = 'ubcx-back';
    back.innerHTML = '<div class="ubcx" role="dialog" aria-modal="true" aria-labelledby="ubcx-title">' +
      '<h2 id="ubcx-title">' + esc(opts.title || 'Checkout') + '</h2>' +
      '<p class="sub">' + (opts.delivery ? 'Delivery across the Denver metro.' : 'Pickup in Thornton, CO.') + ' We’ll text you when it’s ready.</p>' +
      '<form novalidate>' +
      '<label for="ubcx-name">Name</label><input id="ubcx-name" name="name" autocomplete="name" required value="' + esc(c.name || '') + '">' +
      '<label for="ubcx-email">Email</label><input id="ubcx-email" name="email" type="email" autocomplete="email" required value="' + esc(c.email || '') + '">' +
      '<label for="ubcx-phone">Mobile phone</label><input id="ubcx-phone" name="phone" type="tel" autocomplete="tel" required value="' + esc(c.phone || '') + '">' +
      (fixedDay ? '<p class="hint">' + (opts.delivery ? 'Delivery' : 'Pickup') + ' day: <b>' + esc(opts.day) + '</b></p>' :
        '<label for="ubcx-want">' + (opts.delivery ? 'Delivery date' : 'Pickup date') + '</label><input id="ubcx-want" name="want" type="date" required min="' + minDay + '" max="' + maxDay + '">' +
        '<p class="hint">Breads are baked to order, so pick tomorrow or later. Need it today? Call (720) 266-8231.</p>') +
      (opts.delivery ? '<fieldset class="addr"><legend>Delivery address (Colorado)</legend>' +
        '<label for="ubcx-street">Street address</label><input id="ubcx-street" name="street" autocomplete="address-line1" required value="' + esc(a.street || '') + '">' +
        '<label for="ubcx-unit">Apt / unit (optional)</label><input id="ubcx-unit" name="unit" autocomplete="address-line2" value="' + esc(a.unit || '') + '">' +
        '<div class="two"><div><label for="ubcx-city">City</label><input id="ubcx-city" name="city" autocomplete="address-level2" required value="' + esc(a.city || '') + '"></div>' +
        '<div><label for="ubcx-zip">ZIP</label><input id="ubcx-zip" name="zip" inputmode="numeric" autocomplete="postal-code" maxlength="5" required value="' + esc(a.zip || '') + '"></div></div>' +
        '</fieldset>' : '') +
      '<label for="ubcx-note">Notes (optional)</label><textarea id="ubcx-note" name="note" maxlength="300" placeholder="Gate code, best time, gift message, allergies…"></textarea>' +
      '<label class="opt"><input type="checkbox" name="breadDrop"> Email me Bread Drops: new breads, holiday pre-orders and specials. Unsubscribe anytime.</label>' +
      '<div class="hp" aria-hidden="true"><label for="ubcx-web">Website</label><input id="ubcx-web" name="website" tabindex="-1" autocomplete="off"></div>' +
      '<div class="sum" aria-live="polite">Calculating your total…</div>' +
      '<p class="err" role="alert" hidden></p>' +
      '<div class="btns"><button type="button" class="cancel">Back</button><button type="submit" class="pay" disabled>Continue to secure payment</button></div>' +
      '<p class="safe">Prices are set by our server. You’ll pay on our secure GoHighLevel payment page.</p>' +
      '</form></div>';
    document.body.appendChild(back);
    var box = back.querySelector('.ubcx'), form = back.querySelector('form'), sum = back.querySelector('.sum'),
        err = back.querySelector('.err'), pay = back.querySelector('.pay');
    var base = { items: opts.items, delivery: !!opts.delivery, code: opts.code || '', bonus: opts.bonus || 0, club: opts.club || null };
    try { window.dispatchEvent(new CustomEvent('ubc:checkout', { detail: { items: opts.items } })); } catch (x) {} // js/analytics.js

    function close() { back.remove(); document.removeEventListener('keydown', onKey); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
    function onKey(e) {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { // keep focus inside the dialog
        var f = box.querySelectorAll('input:not([tabindex="-1"]),button'); var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey);
    back.addEventListener('click', function (e) { if (e.target === back) close(); });
    back.querySelector('.cancel').addEventListener('click', close);

    function showErr(m) { err.textContent = m; err.hidden = !m; }
    function quote() {
      var email = form.email.value.trim();
      return post('/api/quote.php', Object.assign({}, base, { contact: { email: email }, passport: passportId() })).then(function (r) {
        if (!r.ok) { sum.textContent = ''; showErr(r.error); pay.disabled = true; return; }
        var q = r.quote, h = '';
        q.lines.forEach(function (l) { h += '<div class="row"><span>' + esc(l.name) + (l.qty > 1 ? ' × ' + l.qty : '') + '</span><span>' + money(l.total) + '</span></div>'; });
        if (q.discount) h += '<div class="row good"><span>' + esc(q.discountLabel || 'Discount') + '</span><span>−' + money(q.discount) + '</span></div>';
        if (q.reward) h += '<div class="row good"><span>Bread Passport reward: free mini loaf</span><span>−' + money(q.reward) + '</span></div>';
        if (q.delivery) h += '<div class="row"><span>Delivery</span><span>' + money(q.delivery) + '</span></div>';
        if (q.tax) h += '<div class="row"><span>Sales tax (' + q.taxRate + '%)</span><span>' + money(q.tax) + '</span></div>';
        h += '<div class="row total"><span>Total</span><span>' + money(q.total) + '</span></div>';
        if (q.rewardHint) h += '<p class="hint">' + esc(q.rewardHint) + '</p>';
        if (opts.club) h += '<p class="hint">Bread Club: this payment covers your first ' + esc(opts.club.frequency) + ' delivery. We’ll contact you to schedule the next ones.</p>';
        if (opts.note) h += '<p class="hint">' + esc(opts.note) + '</p>';
        sum.innerHTML = h; showErr(''); pay.disabled = false;
      });
    }
    form.email.addEventListener('change', quote);
    quote();
    setTimeout(function () { (form.name.value ? form.email.value ? form.phone : form.email : form.name).focus(); }, 30);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var contact = { name: form.name.value.trim(), email: form.email.value.trim(), phone: form.phone.value.trim() };
      if (contact.name.length < 2) return showErr('Please enter your name.'), form.name.focus();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) return showErr('Please enter a valid email address.'), form.email.focus();
      if (contact.phone.replace(/\D/g, '').length < 10) return showErr('Please enter a 10-digit phone number.'), form.phone.focus();
      var want = fixedDay || (form.want ? form.want.value : '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(want)) return showErr('Please choose a ' + (opts.delivery ? 'delivery' : 'pickup') + ' date.'), form.want && form.want.focus();
      if (!fixedDay && (want < minDay || want > maxDay)) return showErr('Please choose a date from tomorrow up to 3 months out.'), form.want.focus();
      var address = null;
      if (opts.delivery) {
        address = { street: form.street.value.trim(), unit: form.unit.value.trim(), city: form.city.value.trim(), zip: form.zip.value.replace(/\D/g, '') };
        if (address.street.length < 5 || !/\d/.test(address.street)) return showErr('Please enter the street address for delivery (number and street).'), form.street.focus();
        if (address.city.length < 2) return showErr('Please enter the city for delivery.'), form.city.focus();
        if (address.zip.length !== 5) return showErr('Please enter a 5-digit ZIP code.'), form.zip.focus();
      }
      try { localStorage.setItem(CONTACT_KEY, JSON.stringify(address ? Object.assign({}, contact, { address: address }) : Object.assign({}, contact, { address: c.address }))); } catch (x) {}
      // open the payment tab now (inside the click) so pop-up blockers allow it; fill it in when the invoice is ready
      var tab = null;
      try { tab = window.open('', '_blank'); if (tab) tab.document.write('<p style="font:16px system-ui;padding:24px">Preparing your secure payment…</p>'); } catch (x) { tab = null; }
      pay.disabled = true; pay.textContent = 'Preparing secure payment…'; showErr('');
      post('/api/checkout.php', Object.assign({}, base, { contact: contact, address: address, passport: passportId(), website: form.website.value, breadDrop: form.breadDrop.checked, want: want, note: form.note.value.trim().slice(0, 300) })).then(function (r) {
        if (!r.ok) { if (tab) tab.close(); pay.disabled = false; pay.textContent = 'Continue to secure payment'; return showErr(r.error); }
        try { localStorage.setItem(ORDER_KEY, r.order); } catch (x) {}
        if (opts.onCreated) try { opts.onCreated(r); } catch (x) {}
        if (tab) { tab.location.href = r.payUrl; window.location.href = '/?order=' + r.order + '#atlas'; }
        else window.location.href = r.payUrl; // pop-ups blocked: pay in this tab; stamps appear on the next visit
      });
    });
  }

  window.UBCCheckout = { start: start, passportId: passportId };
})();
