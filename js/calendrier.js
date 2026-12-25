/* MonTirSportif – calendrier : bouton « Ajouter à mon agenda » par compétition (page Calendrier)
   et « Prochaines compétitions » (accueil, données de js/calendrier-data.js).
   ?jour-test=AAAA-MM-JJ permet de vérifier un autre jour sur l'accueil. */
(function () {
  var PAGE = 'https://actu.montirsportif.com/calendrier-fftir-2026-2027.html';
  var M = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- accueil ---------- */
  var box = document.getElementById('prochaines-liste');
  if (box && window.MTS_CAL) {
    var n = new Date(), z = function (x) { return ('0' + x).slice(-2); };
    var auj = (location.search.match(/[?&]jour-test=(\d{4}-\d{2}-\d{2})/) || [])[1] || n.getFullYear() + '-' + z(n.getMonth() + 1) + '-' + z(n.getDate());
    var j = function (d) { return d === 1 ? '1er' : d; };
    var dates = function (a, b) {
      var x = a.split('-').map(Number), y = b.split('-').map(Number), fin = j(y[2]) + ' ' + M[y[1] - 1] + ' ' + y[0];
      return a === b ? fin : j(x[2]) + (x[1] === y[1] ? '' : ' ' + M[x[1] - 1]) + (x[0] === y[0] ? '' : ' ' + x[0]) + ' au ' + fin;
    };
    var L = window.MTS_CAL.filter(function (e) { return e[0] >= auj; }).slice(0, 3);
    if (L.length) {
      box.innerHTML = L.map(function (e) {
        var d = Math.round((Date.parse(e[0]) - Date.parse(auj)) / 864e5);
        return '<a href="' + esc(e[5]) + '"><b>' + esc(e[2]) + '</b><small>' + dates(e[0], e[1]) + (e[3] ? ' · ' + esc(e[3]) : '') + ' · ' + (d === 0 ? 'aujourd’hui' : d === 1 ? 'demain' : 'dans ' + d + ' jours') + '</small></a>';
      }).join('');
      document.getElementById('prochaines').hidden = false;
    }
  }

  /* ---------- agenda ---------- */
  var rows = document.querySelectorAll('#cal tr[data-d]');
  if (!rows.length && !document.getElementById('cv-barre')) return;
  function info(r) {
    var t = r.querySelector('th').textContent.trim(), lieu = '';
    if (r.closest('#cal')) {
      lieu = r.querySelector('td').firstChild.textContent.split(',')[0].trim();
      if (/^à venir/i.test(lieu)) lieu = '';
      if (lieu === 'CNTS') lieu = 'CNTS, Châteauroux-Déols';
      if (!/^Championnat/.test(t)) t = 'Championnat de France – ' + t;
    }
    var f = new Date(r.dataset.fin + 'T12:00:00Z'); f.setUTCDate(f.getUTCDate() + 1); /* fin exclue, journées entières */
    return { t: t, lieu: lieu, a: r.dataset.d.replace(/-/g, ''), b: f.toISOString().slice(0, 10).replace(/-/g, ''), desc: 'Dates prévisionnelles, à vérifier sur https://www.fftir.org/les-calendriers/ – ' + PAGE };
  }
  function ics(x) {
    var e = function (s) { return s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1'); };
    var fold = function (l) { /* lignes de 75 octets au plus */
      var o = '', c = 0; Array.from(l).forEach(function (h) { var k = new Blob([h]).size; if (c + k > 74) { o += '\r\n '; c = 1; } o += h; c += k; }); return o;
    };
    var s = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MonTirSportif//Calendrier//FR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      'UID:' + (x.id || x.a + '-' + x.t.normalize('NFD').replace(/[^A-Za-z0-9]+/g, '-').toLowerCase()) + '@actu.montirsportif.com',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART;VALUE=DATE:' + x.a, 'DTEND;VALUE=DATE:' + x.b,
      'SUMMARY:' + e(x.t)].concat(x.lieu ? ['LOCATION:' + e(x.lieu)] : [], ['DESCRIPTION:' + e(x.desc), 'TRANSP:TRANSPARENT', 'END:VEVENT', 'END:VCALENDAR', '']);
    return s.map(fold).join('\r\n');
  }
  var pop = document.createElement('div'), btn = null;
  pop.className = 'ag-pop'; pop.hidden = true; pop.setAttribute('role', 'group'); pop.setAttribute('aria-label', 'Ajouter à mon agenda');
  pop.innerHTML = '<a target="_blank" rel="noopener"><b>Google Agenda</b><small>ouvre l’agenda en ligne</small></a><button type="button"><b>Fichier .ics</b><small>iPhone, Apple, Outlook…</small></button>';
  document.body.appendChild(pop);
  function close(back) { if (!btn) return; btn.setAttribute('aria-expanded', 'false'); pop.hidden = true; if (back) btn.focus(); btn = null; }
  function google(x) { return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(x.t) + '&dates=' + x.a + '/' + x.b + '&details=' + encodeURIComponent(x.desc) + '&location=' + encodeURIComponent(x.lieu); }
  function fichier(x) {
    var u = URL.createObjectURL(new Blob([ics(x)], { type: 'text/calendar;charset=utf-8' })), a = document.createElement('a');
    a.href = u; a.download = 'montirsportif-' + x.a + '.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
  }
  function open(b, x) {
    close(); btn = b; b.setAttribute('aria-expanded', 'true'); pop.hidden = false;
    pop.firstChild.href = google(x);
    pop.lastChild.onclick = function () { fichier(x); close(true); };
    var c = b.getBoundingClientRect(), w = document.documentElement.clientWidth;
    pop.style.left = Math.max(8, Math.min(c.left, w - pop.offsetWidth - 8)) + scrollX + 'px';
    pop.style.top = c.bottom + 4 + scrollY + 'px';
    pop.firstChild.focus({ preventScroll: true });
  }
  window.MTS_AG = { menu: function (b, x) { if (btn === b) close(); else open(b, x); }, google: google, fichier: fichier }; /* pour js/calendrier-vues.js */
  rows.forEach(function (r) {
    var b = document.createElement('button'), x = info(r);
    b.type = 'button'; b.className = 'ag-btn'; b.textContent = '📅'; b.title = 'Ajouter à mon agenda';
    b.setAttribute('aria-label', 'Ajouter à mon agenda : ' + x.t); b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', function (e) { e.stopPropagation(); if (btn === b) close(); else open(b, x); });
    r.querySelector('td').appendChild(b);
  });
  document.addEventListener('click', function (e) { if (!pop.contains(e.target)) close(); });
  pop.firstChild.addEventListener('click', function () { setTimeout(close, 0); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(true); });
})();
