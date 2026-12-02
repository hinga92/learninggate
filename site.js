(function () {
  'use strict';
  var C = window.LG_SITE || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Links that come from config.js
  $$('[data-href]').forEach(function (a) {
    var u = C[a.getAttribute('data-href')];
    if (u) { a.href = u; a.target = '_blank'; a.rel = 'noopener'; }
  });
  var ecb = $('#ecBtn'), ecs = $('#ecSoon');
  if (ecb && !C.ecampusUrl) { ecb.style.display = 'none'; } else if (ecs) { ecs.hidden = true; }
  var yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  // Donate button
  var db = $('#donateBtn'), dn = $('#donateNote');
  if (db) {
    if (C.donateUrl) { db.href = C.donateUrl; db.target = '_blank'; db.rel = 'noopener'; }
    else { db.textContent = 'Donations open soon'; db.setAttribute('aria-disabled', 'true'); db.removeAttribute('href'); }
  }
  if (dn) dn.textContent = C.donateNote || '';
  var ow = $('#otherWays');
  if (ow && C.otherWays && C.otherWays.length) {
    var ul = $('ul', ow);
    C.otherWays.forEach(function (w) {
      var li = document.createElement('li'), b = document.createElement('b'); b.textContent = w.label + ': ';
      li.appendChild(b);
      var v = document.createElement(w.url ? 'a' : 'span'); v.textContent = w.value;
      if (w.url) { v.href = w.url; v.target = '_blank'; v.rel = 'noopener'; v.className = 'textlink'; }
      li.appendChild(v); ul.appendChild(li);
    });
    ow.hidden = false;
  }

  // Mobile menu
  var mb = $('#menuBtn'), nl = $('#navLinks');
  if (mb && nl) {
    mb.addEventListener('click', function () { var o = nl.classList.toggle('open'); mb.setAttribute('aria-expanded', o); });
    $$('a', nl).forEach(function (a) { a.addEventListener('click', function () { nl.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); }); });
  }
  var nav = $('.nav');
  var onScroll = function () { nav.classList.toggle('scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, {passive: true}); onScroll();

  // Screenshot tabs
  var img = $('#shotImg'), cap = $('#shotCap'), tabs = $$('.tabs [role="tab"]');
  tabs.forEach(function (t) {
    var pre = new Image(); pre.src = 'img/' + t.getAttribute('data-shot') + '.webp';
    t.addEventListener('click', function () {
      tabs.forEach(function (x) { x.setAttribute('aria-selected', x === t ? 'true' : 'false'); });
      img.style.opacity = '0';
      setTimeout(function () {
        img.src = 'img/' + t.getAttribute('data-shot') + '.webp';
        img.alt = 'Learning Gate: ' + t.textContent + ' screen';
        cap.textContent = t.getAttribute('data-cap');
        img.style.opacity = '1';
      }, 150);
    });
  });

  // "Ask for the Android app" fills the request form
  $$('[data-preset="android"]').forEach(function (a) {
    a.addEventListener('click', function () {
      var f = $('#requestForm'); if (!f) return;
      if (!f.devices.value) f.devices.value = 'Android tablets';
      if (!f.message.value) f.message.value = 'I would like to try the Android tablet app.';
    });
  });

  // Forms
  var LABELS = {name: 'Name', email: 'Email', organization: 'Organization', orgsite: 'Website', type: 'Type', country: 'Country',
    children: 'Children', devices: 'Devices', grades: 'Grades', message: 'Message'};
  $$('form.form').forEach(function (f) {
    var msg = $('.formmsg', f), btn = $('button[type="submit"]', f);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      msg.className = 'formmsg'; msg.textContent = '';
      if (f.website && f.website.value) { msg.className = 'formmsg ok'; msg.textContent = 'Thank you!'; f.reset(); return; }  // bot
      var bad = null;
      $$('input,select,textarea', f).forEach(function (el) {
        if (el.name === 'website') return;
        var ok = el.checkValidity() && !(el.required && !String(el.value).trim());
        el.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (!ok && !bad) bad = el;
      });
      if (bad) { msg.className = 'formmsg err'; msg.textContent = 'Please check the highlighted field.'; bad.focus(); return; }

      var data = {site: 'learninggate.app', kind: f.getAttribute('data-kind'), page: location.href.split('#')[0], sent: new Date().toISOString()};
      $$('input,select,textarea', f).forEach(function (el) { if (el.name && el.name !== 'website') data[el.name] = String(el.value).trim().slice(0, 2000); });

      if (C.formEndpoint) {
        btn.disabled = true; btn.textContent = 'Sending…';
        fetch(C.formEndpoint, {method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(data)})
          .then(function () { msg.className = 'formmsg ok'; msg.textContent = 'Thank you! We got your message and will reply by email soon.'; f.reset(); })
          .catch(function () { msg.className = 'formmsg err'; msg.textContent = 'Sorry, that didn\'t send. Please check your connection and try again.'; })
          .then(function () { btn.disabled = false; btn.textContent = f.id === 'partnerForm' ? 'Send' : 'Send request'; });
      } else if (C.contactEmail) {
        var body = Object.keys(LABELS).filter(function (k) { return data[k]; }).map(function (k) { return LABELS[k] + ': ' + data[k]; }).join('\n');
        location.href = 'mailto:' + encodeURIComponent(C.contactEmail) + '?subject=' + encodeURIComponent('Learning Gate: ' + data.kind) + '&body=' + encodeURIComponent(body);
        msg.className = 'formmsg ok'; msg.textContent = 'Your email app should open with your message ready. Press Send there.';
      } else {
        msg.className = 'formmsg err'; msg.textContent = 'This form isn\'t connected yet. Please try again soon.';
      }
    });
  });
})();
