/* ============================================
   KRAUSE IMMOBILIEN – SUBPAGE JS
   ============================================ */

/* ============================================
   FORMULAR-VERSAND (DSGVO)
   Kein Dienst Dritter: Die Angaben werden im E-Mail-Programm des Nutzers
   als Entwurf vorbereitet – übermittelt wird erst durch dessen Sendeklick.
   Endpunkte sind in FORM_ENDPOINTS pro Formular konfiguriert
   (POST, JSON mit benannten Feldern an Netlify Functions).
   ============================================ */
/* Zeitpunkt, zu dem die Seite geladen wurde – der Server lehnt Anfragen ab,
   die weniger als 8 Sekunden danach kommen (Spam-Schutz gegen Bots) */
const SEITE_GELADEN = Date.now();

const FORM_NAMEN = {
  contactForm: 'Kontakt',
  valuationForm: 'Bewertung',
  bewertungForm: 'Bewertung',
  exposeForm: 'Exposé',
  rgModalForm: 'Ratgeber',
  suchprofilForm: 'Suchprofil'
};

const FORM_ENDPOINTS = {
  contactForm: '/.netlify/functions/kontakt-anfrage',
  valuationForm: '/.netlify/functions/verkauf-anfrage',
  bewertungForm: '/.netlify/functions/verkauf-anfrage',
  exposeForm: '/.netlify/functions/expose-anfrage',
  suchprofilForm: '/.netlify/functions/kontakt-anfrage',
  rgModalForm: '/.netlify/functions/kontakt-anfrage'
};

const FORM_EMAIL = 'info@krauseimmo.com';

function formLabelFor(form, el) {
  if (el.id) {
    const label = form.querySelector('label[for="' + el.id + '"]');
    if (label) return label.textContent.replace(/\s*\*+\s*$/, '').trim();
  }
  if (el.name) return el.name;
  const holder = el.closest('.field');
  const groupLabel = holder && holder.querySelector('label');
  const suffix = el.placeholder ? el.placeholder.replace(/\s*\*+\s*$/, '').trim() : '';
  if (groupLabel) {
    const group = groupLabel.textContent.replace(/\s*\*+\s*$/, '').trim();
    return suffix ? group + ' (' + suffix + ')' : group;
  }
  return suffix || el.id || '';
}

function formDataRows(form) {
  const rows = [];
  Array.prototype.forEach.call(form.elements, (el) => {
    const type = (el.type || '').toLowerCase();
    if (el.disabled || type === 'submit' || type === 'button' || type === 'reset' || type === 'file') return;
    if (type === 'checkbox') {
      if (el.checked) rows.push([formLabelFor(form, el) || 'Zustimmung', 'ja']);
      return;
    }
    if (type === 'radio') {
      if (el.checked && el.value) rows.push([formLabelFor(form, el), el.value]);
      return;
    }
    const value = (el.value || '').trim();
    if (value) rows.push([formLabelFor(form, el), value]);
  });
  Array.prototype.forEach.call(form.querySelectorAll('[data-value].selected'), (el) => {
    let label = 'Auswahl';
    if (el.classList.contains('object-option')) {
      label = 'Objekttyp';
    } else {
      const holder = el.closest('.field');
      const groupLabel = holder && holder.querySelector('label');
      if (groupLabel) label = groupLabel.textContent.replace(/\s*\*+\s*$/, '').trim();
    }
    rows.push([label, el.getAttribute('data-value')]);
  });
  return rows;
}

function collectFormFields(form) {
  var data = {};
  var fd = new FormData(form);
  fd.forEach(function(val, key) { if (key !== 'dsgvo' && key !== 'website') data[key] = val; });
  form.querySelectorAll('[data-value].selected').forEach(function(el) {
    var key = el.closest('[data-step="1"]') ? 'immobilienart' : el.closest('[data-step="4"]') ? 'zustand' : 'auswahl';
    data[key] = el.getAttribute('data-value');
  });
  return data;
}

function buildPayload(formId, fields) {
  if (formId === 'contactForm') {
    return {
      name: ((fields.vorname || '') + ' ' + (fields.nachname || '')).trim(),
      phone: fields.telefon || '',
      email: fields.email || '',
      subject: fields.interesse || 'Kontaktanfrage',
      message: fields.nachricht || '',
      website: '',
      formzeit: SEITE_GELADEN.toString()
    };
  }
  if (formId === 'valuationForm' || formId === 'bewertungForm') {
    var adresse = [fields.strasse, fields.plz, fields.ort].filter(Boolean).join(', ');
    return {
      vorname: fields.vorname || fields.name || '',
      nachname: fields.nachname || '',
      email: fields.email || '',
      telefon: fields.telefon || '',
      immobilienart: fields.immobilienart || '',
      adresse: adresse || fields.adresse || '',
      nachricht: [fields.zustand, fields.notizen, fields.nachricht, fields.wohnflaeche ? 'Wohnfl.: ' + fields.wohnflaeche + ' m²' : '', fields.zimmer ? 'Zimmer: ' + fields.zimmer : '', fields.baujahr ? 'Baujahr: ' + fields.baujahr : '', fields.lage ? 'Lage: ' + fields.lage : ''].filter(Boolean).join(' | '),
      website: '',
      formzeit: SEITE_GELADEN.toString()
    };
  }
  if (formId === 'exposeForm') {
    var params = new URLSearchParams(window.location.search);
    return {
      vorname: fields.vorname || '',
      nachname: fields.nachname || '',
      email: fields.email || '',
      telefon: fields.telefon || '',
      nachricht: fields.nachricht || '',
      objnr: params.get('objnr') || fields.objnr || '',
      website: '',
      formzeit: SEITE_GELADEN.toString()
    };
  }
  if (formId === 'suchprofilForm' || formId === 'rgModalForm') {
    var v = function(id) { var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; };
    if (formId === 'rgModalForm') {
      return {
        name: 'Ratgeber-Anfrage',
        phone: '',
        email: v('rgEmail'),
        subject: 'Ratgeber-Anfrage',
        message: 'Ratgeber angefordert auf ' + window.location.pathname,
        website: '',
        formzeit: SEITE_GELADEN.toString()
      };
    }
    var teile = [
      ['Anrede', v('spAnrede')], ['Vermarktungsart', v('spVermarktung')], ['Objekt-Art', v('spObjektart')],
      ['Stadt', v('spStadt')], ['Region', v('spRegion')],
      ['Preis', [v('spPreisVon'), v('spPreisBis')].filter(Boolean).join(' – ')],
      ['Zimmer', [v('spZimmerVon'), v('spZimmerBis')].filter(Boolean).join(' – ')],
      ['Wünsche', v('spAnmerkungen')]
    ].filter(function(t) { return t[1]; }).map(function(t) { return t[0] + ': ' + t[1]; });
    return {
      name: [v('spVorname'), v('spNachname')].filter(Boolean).join(' '),
      phone: v('spTelefon'),
      email: v('spEmail'),
      subject: 'Suchprofil',
      message: teile.join(' | '),
      website: '',
      formzeit: SEITE_GELADEN.toString()
    };
  }
  fields.website = '';
  fields.formzeit = SEITE_GELADEN.toString();
  return fields;
}

function sendForm(form) {
  var endpoint = FORM_ENDPOINTS[form.id];
  if (endpoint) {
    var fields = collectFormFields(form);
    var payload = buildPayload(form.id, fields);
    var hp2 = form.querySelector('[name="url2"]');
    if (hp2 && hp2.value) payload.url2 = hp2.value;
    // Offline-Conversions: Anzeigen-Kennung, Seite und Einwilligung (Cookie-Banner) mitschicken
    var ap = window.krauseAdParams || {};
    ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_campaign', 'utm_term'].forEach(function(k) { if (ap[k]) payload[k] = ap[k]; });
    payload.seite = window.location.pathname + ' · ' + (FORM_NAMEN[form.id] || form.id);
    payload.ads_consent = !!(window.krauseMarketingConsent && window.krauseMarketingConsent());
    return fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function(res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      // Erweiterte Conversions: nur mit Einwilligung, wartet höchstens 1,5 s
      return new Promise(function(fertig) {
        if (!window.krauseLeadEvent) return fertig(true);
        window.krauseLeadEvent(payload.email, payload.telefon || payload.phone, function() { fertig(true); });
      });
    }).catch(function() { return false; });
  }
  var rows = formDataRows(form);
  var body = rows.map(function(row) { return row[0] + ': ' + row[1]; }).join('\r\n');
  var subject = 'Anfrage über die Website';
  window.location.href = 'mailto:' + FORM_EMAIL +
    '?subject=' + encodeURIComponent(subject) +
    '&body=' + encodeURIComponent(body);
  return Promise.resolve(true);
}

function formSuccess(title, text) {
  return '<div class="valuation-success">' +
    '<i class="fas fa-paper-plane"></i>' +
    '<h3>' + title + '</h3>' +
    '<p>' + text + '</p>' +
    '</div>';
}

const FORM_SUCCESS_TEXT = 'Vielen Dank! Ihre Anfrage wurde erfolgreich gesendet. Wir melden uns innerhalb von 24 Stunden bei Ihnen. Bei dringenden Anliegen erreichen Sie uns unter <a href="tel:+491608006113">0160 / 800 6113</a>.';
const FORM_ERROR_TEXT = 'Beim Senden ist leider ein Fehler aufgetreten. Bitte schreiben Sie uns direkt an <a href="mailto:info@krauseimmo.com">info@krauseimmo.com</a> oder rufen Sie <a href="tel:+491608006113">0160 / 800 6113</a> an.';

document.addEventListener('DOMContentLoaded', () => {
  document.documentElement.classList.add('is-loaded');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof gsap !== 'undefined';
  const hasScrollTrigger = typeof ScrollTrigger !== 'undefined';
  const hasLenis = typeof Lenis !== 'undefined';

  /* ---------- SCROLL ENTDSPERREN (kein Preloader auf Unterseiten) ---------- */
  document.body.classList.remove('no-scroll');

  /* ---------- NAVIGATION SCROLL ---------- */
  const nav = document.getElementById('nav');
  const topbar = document.querySelector('.topbar');
  function checkNavScroll() {
    if (window.scrollY > 60) {
      nav.classList.add('scrolled');
    } else {
      nav.classList.remove('scrolled');
    }
    if (topbar) {
      const span = Math.max(300, window.innerHeight * 0.45);
      const solid = Math.min(1, Math.max(0, window.scrollY / span));
      topbar.style.setProperty('--tb-solid', solid.toFixed(3));
    }
  }
  window.addEventListener('scroll', checkNavScroll, { passive: true });
  checkNavScroll();

  /* ---------- BURGER MENU ---------- */
  const burger = document.getElementById('navBurger');
  const mobileNav = document.getElementById('navMobile');
  if (burger && mobileNav) {
    burger.addEventListener('click', () => {
      const isOpen = burger.classList.toggle('open');
      mobileNav.classList.toggle('open');
      document.body.classList.toggle('no-scroll', isOpen);
    });

    mobileNav.querySelectorAll('a[data-close-nav], a').forEach(link => {
      link.addEventListener('click', () => {
        burger.classList.remove('open');
        mobileNav.classList.remove('open');
        document.body.classList.remove('no-scroll');
      });
    });
  }

  /* ---------- LENIS SMOOTH SCROLL ---------- */
  let lenis = null;
  if (hasLenis && !prefersReducedMotion) {
    lenis = new Lenis({ duration: 1.2, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
  }

  /* ---------- SMOOTH ANCHOR ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const target = document.querySelector(link.getAttribute('href'));
      if (target) {
        e.preventDefault();
        if (lenis) {
          lenis.scrollTo(target, { offset: -80 });
        } else {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }
    });
  });

  /* ---------- REVEAL ANIMATIONEN ---------- */
  if (hasGsap && hasScrollTrigger && !prefersReducedMotion) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.utils.toArray('.reveal-up').forEach(el => {
      gsap.from(el, {
        scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none none' },
        opacity: 0, y: 40, duration: 0.8, ease: 'power3.out'
      });
    });
  }

  /* ---------- STATS COUNTER ---------- */
  document.querySelectorAll('.stat-number').forEach(el => {
    const targetAttr = el.getAttribute('data-target');
    if (!targetAttr) return;
    const target = parseInt(targetAttr);
    const suffix = el.getAttribute('data-suffix') || '';
    if (hasGsap && hasScrollTrigger && !prefersReducedMotion) {
      const obj = { val: 0 };
      gsap.to(obj, {
        val: target,
        duration: 2,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.stats-bar', start: 'top 85%', toggleActions: 'play none none none' },
        onUpdate: () => { el.textContent = Math.floor(obj.val) + suffix; },
        onComplete: () => { el.textContent = target + suffix; }
      });
    } else {
      el.textContent = target + suffix;
    }
  });

  /* ---------- FOOTER JAHR ---------- */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- RATGEBER DOWNLOAD MODAL ---------- */
  const rgOverlay = document.getElementById('rgModalOverlay');
  const rgTitle = document.getElementById('rgModalTitle');
  const rgForm = document.getElementById('rgModalForm');
  const rgClose = document.getElementById('rgModalClose');
  const rgSuccess = document.getElementById('rgModalSuccess');

  if (rgOverlay) {
    function openRatgeber(title) {
      rgTitle.textContent = title;
      rgForm.style.display = '';
      rgSuccess.style.display = 'none';
      rgForm.reset();
      rgOverlay.classList.add('open');
      document.body.classList.add('no-scroll');
      const emailInput = document.getElementById('rgEmail');
      if (emailInput) setTimeout(() => emailInput.focus(), 50);
    }

    function closeRatgeber() {
      rgOverlay.classList.remove('open');
      document.body.classList.remove('no-scroll');
    }

    /* -- BOTTIMMO-WIDGET (wiederhergestellt, Stand der Alt-Fassung) --
       Das Skript wird erst beim ersten Klick geladen: kein Request an einen
       Drittanbieter, bevor jemand wirklich einen Ratgeber anfordert.
       Schlaegt der Ladevorgang fehl, faellt das bestehende E-Mail-Modal an. */
    let btmPromise = null;
    function ensureBottimmo() {
      if (window.customElements && customElements.get('btm-widget')) return Promise.resolve();
      if (btmPromise) return btmPromise;
      btmPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://components.bottimmo.com/components/6926bbda3281069eaaca1c9d/btm-widget/de-DE';
        s.async = true;
        s.onload = () => {
          if (!window.customElements) { reject(new Error('Custom Elements fehlen')); return; }
          Promise.race([
            customElements.whenDefined('btm-widget'),
            new Promise((_, rej) => setTimeout(() => rej(new Error('Timeout')), 6000))
          ]).then(resolve, reject);
        };
        s.onerror = () => reject(new Error('Widget-Skript nicht erreichbar'));
        document.head.appendChild(s);
      });
      return btmPromise;
    }
    function openBottimmo(widget, slug, listType, fallbackTitle) {
      ensureBottimmo().then(() => {
        let overlay = document.getElementById('btm-overlay');
        let modal = document.getElementById('btm-modal');
        if (!overlay) {
          overlay = document.createElement('div');
          overlay.id = 'btm-overlay';
          overlay.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9998;align-items:center;justify-content:center;padding:1rem;';
          modal = document.createElement('div');
          modal.id = 'btm-modal';
          modal.style.cssText = 'background:#fff;border-radius:12px;padding:2rem;max-width:480px;width:100%;position:relative;z-index:9999;max-height:90vh;overflow:auto;';
          const closeBtn = document.createElement('button');
          closeBtn.type = 'button';
          closeBtn.innerHTML = '&times;';
          closeBtn.setAttribute('aria-label', 'Schliessen');
          closeBtn.style.cssText = 'position:absolute;top:.5rem;right:.9rem;background:none;border:none;font-size:1.8rem;cursor:pointer;color:#666;line-height:1;';
          const schliessen = () => {
            overlay.style.display = 'none';
            const w = modal.querySelector('btm-widget');
            if (w) w.remove();
          };
          closeBtn.addEventListener('click', schliessen);
          overlay.addEventListener('click', (e) => { if (e.target === overlay) schliessen(); });
          document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && overlay.style.display === 'flex') schliessen();
          });
          modal.appendChild(closeBtn);
          overlay.appendChild(modal);
          document.body.appendChild(overlay);
        }
        const w = document.createElement('btm-widget');
        w.setAttribute('widget', widget);
        if (slug) w.setAttribute('slug', slug);
        if (listType) w.setAttribute('list-type', listType);
        modal.appendChild(w);
        overlay.style.display = 'flex';
      }).catch(() => {
        openRatgeber(fallbackTitle || 'Ratgeber');
      });
    }

    document.querySelectorAll('.ratgeber-card').forEach(card => {
      card.addEventListener('click', () => {
        const title = card.getAttribute('data-ratgeber') || 'Ratgeber';
        const widget = card.getAttribute('data-btm-widget');
        if (widget) {
          openBottimmo(widget, card.getAttribute('data-btm-slug'), card.getAttribute('data-btm-listtype'), title);
        } else {
          openRatgeber(title);
        }
      });
    });

    if (rgClose) rgClose.addEventListener('click', closeRatgeber);
    rgOverlay.addEventListener('click', (e) => {
      if (e.target === rgOverlay) closeRatgeber();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && rgOverlay.classList.contains('open')) closeRatgeber();
    });

    if (rgForm) {
      rgForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('rgEmail');
        if (!email.checkValidity()) {
          rgForm.reportValidity();
          return;
        }
        sendForm(rgForm).then(() => {
          rgForm.style.display = 'none';
          rgSuccess.style.display = 'block';
        });
      });
    }
  }

  /* ---------- KONTAKTFORMULAR ---------- */
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }
      const submitBtn = contactForm.querySelector('.contact-submit');
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Wird vorbereitet …';
      sendForm(contactForm).then((ok) => {
        if (ok) {
          window.location.href = 'danke.html';
        } else {
          contactForm.innerHTML = formSuccess('Fehler beim Senden', FORM_ERROR_TEXT);
        }
      });
    });
  }

  /* ---------- BEWERTUNGS- UND SUCHPROFIL-FORMULARE ---------- */
  ['bewertungForm', 'suchprofilForm'].forEach((id) => {
    const form = document.getElementById(id);
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      const btn = form.querySelector('button[type="submit"]');
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Wird vorbereitet …';
      }
      sendForm(form).then((ok) => {
        if (ok) {
          var page = id === 'suchprofilForm' ? 'danke-suchprofil.html' : 'danke-bewertung.html';
          window.location.href = page;
        } else {
          form.innerHTML = formSuccess('Fehler beim Senden', FORM_ERROR_TEXT);
        }
      });
    });
  });

  /* ---------- TELEFON-KLICK TRACKING (GTM) ---------- */
  document.querySelectorAll('a[href^="tel:"]').forEach(function (link) {
    link.addEventListener('click', function () {
      if (window.dataLayer) {
        window.dataLayer.push({ event: 'phone_click', phone_number: link.href.replace('tel:', '') });
      }
    });
  });
});
/* ============================================
   IMMOBILIEN AUS ONOFFICE LADEN (immobilien.html)
   Quelle: Netlify Function get-properties
   ============================================ */
function escHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

async function loadOnOfficeProperties() {
  try {
    var resp = await fetch('/.netlify/functions/get-properties');
    if (resp.ok) {
      var data = await resp.json();
      var items = Array.isArray(data) ? data : (data.items || []);
      return items.sort(function(a, b) { return b.id - a.id; });
    }
  } catch (e) {}
  return [];
}

document.addEventListener('DOMContentLoaded', async function() {
  var grid = document.getElementById('propGrid');
  if (!grid) return;
  var empty = document.getElementById('propEmpty');
  var countEl = document.getElementById('propCount');

  var props = await loadOnOfficeProperties();
  grid.innerHTML = '';
  if (props.length === 0) {
    if (empty) empty.style.display = 'block';
    if (countEl) countEl.textContent = '';
    return;
  }
  if (empty) empty.style.display = 'none';
  if (countEl) countEl.textContent = props.length + ' Immobilie' + (props.length !== 1 ? 'n' : '');

  props.forEach(function(p) {
    var statusClass = p.status === 'Verfügbar' ? 'available' : p.status === 'Reserviert' ? 'reserved' : 'sold';
    var img = p.image || 'Bild-Haus.webp';
    var priceText = p.price ? p.price + ' €' : 'Preis auf Anfrage';
    var sizeText = p.size ? 'ca. ' + p.size + ' m²' : '';
    var secretBadge = p.secret_sale ? '<span class="property-status secret">Secret Sale</span>' : '';
    var card = document.createElement('article');
    card.className = 'property-card';
    card.innerHTML =
      '<a href="expose.html?objnr=' + encodeURIComponent(p.objnr) + '">' +
        '<span class="property-status ' + statusClass + '">' + escHtml(p.status) + '</span>' +
        secretBadge +
        '<img src="' + escHtml(img) + '" alt="' + escHtml(p.title) + '" loading="lazy">' +
        '<div class="property-card-overlay">' +
          '<h3>' + escHtml(p.title) + '</h3>' +
          '<div class="property-card-meta">' +
            '<span><i class="fas fa-tag"></i> ' + escHtml(priceText) + '</span>' +
            (sizeText ? '<span><i class="fas fa-expand"></i> ' + escHtml(sizeText) + '</span>' : '') +
            (p.rooms ? '<span><i class="fas fa-door-open"></i> ' + escHtml(p.rooms) + ' Zi.</span>' : '') +
          '</div>' +
        '</div>' +
      '</a>';
    grid.appendChild(card);
  });
});

/* ============================================
   FAQ-AKKORDEON
   Antworten sind standardmaessig eingeklappt, damit die
   FAQ-Bloecke wenig Platz einnehmen. Schalten: Klick auf
   Frage oder Nummer, Enter/Leertaste bei Tastaturfokus.
   Ohne JS bleibt data-collapse gesetzt? Nein: das Attribut wird
   hier gesetzt - fehlt es (JS deaktiviert), bleiben alle offen.
   ============================================ */
(function () {
  var lists = document.querySelectorAll('.faq-list');
  if (!lists.length) return;
  var zaehler = 0;
  Array.prototype.forEach.call(lists, function (list) {
    list.setAttribute('data-collapse', '');
    Array.prototype.forEach.call(list.querySelectorAll('.faq-item'), function (item) {
      var frage = item.querySelector('.faq-q');
      var antwort = item.querySelector('.faq-a');
      if (!frage) return;
      if (antwort) {
        zaehler += 1;
        if (!antwort.id) antwort.id = 'faq-antwort-' + zaehler;
        frage.setAttribute('aria-controls', antwort.id);
      }
      frage.setAttribute('role', 'button');
      frage.setAttribute('tabindex', '0');
      frage.setAttribute('aria-expanded', 'false');
      function umschalten() {
        var offen = item.classList.toggle('is-open');
        frage.setAttribute('aria-expanded', offen ? 'true' : 'false');
      }
      frage.addEventListener('click', umschalten);
      frage.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          umschalten();
        }
      });
      var num = item.querySelector('.faq-num');
      if (num) num.addEventListener('click', umschalten);
    });
  });
})();
