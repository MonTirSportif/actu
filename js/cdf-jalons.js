/* MonTirSportif – 49e CdF 10/18 m : bandeau des échéances (J-xx, séries du jour) et bloc Résultats selon la date.
   Tout se calcule dans le navigateur, à l'heure de Paris. ?jour-test=AAAA-MM-JJ permet de vérifier un autre jour. */
(function () {
  var PDTP = document.getElementById('pdt-app') ? '' : '49e-cdf-plan-de-tir.html';
  /* Résultats par discipline : coller l'adresse de la page FFTir dès sa publication (laisser vide sinon). */
  var RESULTATS = [
    ['Carabine 10 m', ''],
    ['Pistolet 10 m', ''],
    ['Pistolet vitesse et standard 10 m', ''],
    ['Cible mobile 10 m', ''],
    ['Para tir 10 m', ''],
    ['Arbalète match 10 m', ''],
    ['Arbalète field 18 m', ''],
    ['Championnat de France des clubs', '']
  ];
  var PAGE_OFFICIELLE = 'https://www.fftir.org/competitions/49e-cdf-10-18-m';
  var DEBUT = '2027-02-08', FIN = '2027-02-13', REGIONAUX = '2027-01-10', PALMARES = '2027-01-11', CONTROLE = '2027-02-07';

  function isoParis(d) { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); } catch (e) { return d.toISOString().slice(0, 10); } }
  var TEST = (location.search.match(/[?&]jour-test=(\d{4}-\d{2}-\d{2})/) || [])[1];
  var T = TEST || isoParis(new Date());
  function jours(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); }
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  function long(iso) { var d = new Date(iso + 'T12:00:00Z'); return JOURS[d.getUTCDay()] + ' ' + (d.getUTCDate() === 1 ? '1er' : d.getUTCDate()) + ' ' + MOIS[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }
  function dans(n) { return n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : 'dans ' + n + ' jours'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- bandeau ---------- */
  var el = document.getElementById('cdf-jalon');
  if (el) {
    var j = jours(T, DEBUT), big = '', txt = '', lien = '';
    if (T <= REGIONAUX) {
      big = 'J-' + j;
      txt = '<b>Prochaine échéance : les championnats régionaux</b>, à tirer au plus tard le ' + long(REGIONAUX) + ' (' + dans(jours(T, REGIONAUX)) + ').';
      lien = '<a href="#epreuves">Les dates limites →</a>';
    } else if (T === PALMARES) {
      big = 'J-' + j;
      txt = '<b>Les ligues envoient aujourd’hui les palmarès ou les fiches à la FFTir</b>, dernier délai pour les qualifications.';
      lien = '<a href="#epreuves">Les disciplines →</a>';
    } else if (T < CONTROLE) {
      big = 'J-' + j;
      txt = '<b>Le championnat commence le ' + long(DEBUT) + '.</b> Contrôle des équipements dès le ' + long(CONTROLE) + ', de 17 h à 18 h 30.';
      lien = '<a href="' + PDTP + '#plan-de-tir">Préparer mes séries →</a>';
    } else if (T === CONTROLE) {
      big = 'Demain';
      txt = '<b>Le championnat commence demain.</b> Contrôle des équipements aujourd’hui de 17 h à 18 h 30 ; cérémonie d’ouverture demain à 19 h 30.';
      lien = '<a href="' + PDTP + '#plan-de-tir">Les séries de demain →</a>';
    } else if (T <= FIN) {
      var n = jours(DEBUT, T) + 1, D = window.PDT_CDF10 ? window.PDT_CDF10.items : [];
      var it = D.filter(function (x) { return x.date === T; });
      var fin = it.filter(function (x) { return x.type === 'Finale'; }).length;
      big = 'Jour ' + n + '/6';
      txt = '<b>Aujourd’hui, ' + long(T) + '</b> : ' + it.length + ' créneau' + (it.length > 1 ? 'x' : '') +
        (fin ? ' dont ' + fin + ' finale' + (fin > 1 ? 's' : '') : '') + '.' +
        (T === FIN ? ' Cérémonie de clôture vers 18 h 40.' : '');
      var v = window.PDT_JOUR ? window.PDT_JOUR(T) : '';
      lien = v ? '<a href="' + PDTP + '#pdt?j=' + encodeURIComponent(v) + '">Le programme du jour →</a>' : '<a href="' + PDTP + '#plan-de-tir">Le plan de tir →</a>';
    } else {
      big = 'Terminé';
      txt = '<b>Le 49<sup>e</sup> Championnat de France 10/18 m est terminé.</b> Retrouvez les résultats complets.';
      lien = '<a href="#resultats">Les résultats →</a>';
    }
    el.innerHTML = '<span class="cdf-j-big">' + big + '</span><span class="cdf-j-txt">' + txt + '</span><span class="cdf-j-lien">' + lien + '</span>';
    el.hidden = false;
  }

  /* ---------- bloc Résultats ---------- */
  var r = document.getElementById('cdf-res');
  if (r) {
    var pub = RESULTATS.filter(function (x) { return x[1]; }), h;
    if (T < DEBUT && !pub.length) return;
    if (T < DEBUT) h = '<p>Les premiers résultats sont en ligne.</p>';
    else if (T <= FIN) h = '<p>Le championnat est en cours : la FFTir publie les résultats au fil des séries et des finales.</p>';
    else h = '<p>Le championnat est terminé : les résultats complets sont publiés par la FFTir.</p>';
    if (pub.length) h += '<ul class="cdf-res-l">' + pub.map(function (x) { return '<li><a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + esc(x[0]) + ' ↗</a></li>'; }).join('') + '</ul>';
    h += '<p><a href="' + PAGE_OFFICIELLE + '" target="_blank" rel="noopener">La page officielle du championnat ↗</a></p>';
    r.innerHTML = h;
  }
})();
