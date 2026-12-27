/* MonTirSportif – annuaire des ligues régionales de tir. Tout est lu dans la base : tables « ligues », « clubs » et « departements ».
   Aucun nom de personne ; une adresse e-mail nominative n'est pas reprise (lien vers la fiche FFTir). */
(function () {
  var SB = window.MTS_SB, app = document.getElementById('annuaire-ligues'); if (!SB || !app) return;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function cle(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  app.innerHTML = '<section id="chercher" class="first"><h2>Trouver ma ligue</h2><form id="clubs-form" role="search" aria-label="Rechercher une ligue">' +
    '<label>Rechercher <input type="search" name="q" placeholder="Ligue, ville, département" autocomplete="off"></label>' +
    '<label>Mon département <select name="dep"><option value="">Tous</option></select></label></form>' +
    '<p><button type="reset" form="clubs-form" class="cl-b2">Effacer les critères</button></p></section>' +
    '<section id="liste"><h2>Les ligues</h2><p id="ligues-nb" aria-live="polite"></p><ul id="clubs-liste"><li>Chargement…</li></ul></section>' +
    '<section id="a-savoir"><h2>À savoir</h2><p>La ligue organise les championnats régionaux et accompagne les clubs de son territoire. Pour essayer le tir ou prendre une licence, adressez-vous plutôt à un club.</p>' +
    '<p>Source : <a href="https://www.fftir.org/ligue/" target="_blank" rel="noopener">pages des ligues de la Fédération française de tir ↗</a><span id="ligues-date"></span>. Vérification chaque mois. Le comité directeur de chaque ligue est sur sa fiche FFTir.</p>' +
    '<p>Une erreur ? Écrivez-nous : notre adresse est en bas de la page.</p></section>';
  var F = $('clubs-form'), zone = $('clubs-liste'), L = [], DEP = {}, NV = ' <span class="cl-cache">(nouvel onglet)</span>';
  function tout(q, deja) { deja = deja || []; return SB.get(q + '&limit=1000&offset=' + deja.length).then(function (l) { deja = deja.concat(l); return l.length === 1000 ? tout(q, deja) : deja; }); }
  function id(l) { return 'ligue-' + cle(l.nom).replace(/ /g, '-'); }
  function fiche(l) {
    var qui = '<span class="cl-cache"> : ligue ' + esc(l.nom) + '</span>', ou = [l.adresse, [l.code_postal, l.ville].filter(Boolean).join(' ')].filter(Boolean).join(', ');
    return '<li class="card cl" id="' + id(l) + '" tabindex="-1"><h3>' + esc(l.nom) + '</h3>' +
      (l.deps.length ? '<ul class="cl-p" aria-label="Départements">' + l.deps.map(function (d) { return '<li>' + esc(DEP[d] || d) + ' (' + esc(d) + ')</li>'; }).join('') + '</ul>' : '') +
      '<p>' + esc(ou) + '</p>' +
      '<p>' + (l.telephone ? 'Téléphone : <a href="tel:' + esc(l.telephone.replace(/[^\d+]/g, '')) + '">' + esc(l.telephone.replace(/ /g, '\u00a0')) + '</a>' : 'Téléphone non indiqué par la FFTir.') + '</p>' +
      (l.email ? '<p>E-mail : <a style="overflow-wrap:anywhere" href="mailto:' + esc(l.email) + '">' + esc(l.email) + '</a></p>' : '<p>E-mail : voir la fiche FFTir.</p>') +
      '<p class="cl-acts">' + (/^https?:\/\//i.test(l.site || '') ? '<a class="cl-b" href="' + esc(l.site) + '" target="_blank" rel="noopener">Site de la ligue' + qui + NV + '</a> ' : '') +
      (l.n ? '<a href="clubs.html?ligue=' + encodeURIComponent(l.nom) + '">Voir les ' + l.n + '\u00a0clubs' + qui + '</a> ' : '') +
      '<a href="https://www.fftir.org/ligue/' + esc(l.fiche_fftir) + '/" target="_blank" rel="noopener">Fiche FFTir' + qui + NV + '</a></p></li>';
  }
  function rendre() {
    var mots = cle(F.q.value).split(' ').filter(Boolean), d = F.dep.value;
    var l = L.filter(function (x) { return (!d || x.deps.indexOf(d) >= 0) && mots.every(function (m) { return x.cle.indexOf(m) >= 0; }); });
    $('ligues-nb').textContent = l.length ? l.length + '\u00a0ligue' + (l.length > 1 ? 's' : '') + (d && l.length > 1 ? ' : les clubs de ce département dépendent de l’une ou de l’autre.' : '.') : 'Aucune ligue ne correspond. Enlevez un critère.';
    zone.innerHTML = l.map(fiche).join('');
  }
  F.addEventListener('submit', function (e) { e.preventDefault(); });
  F.addEventListener('input', rendre);
  F.addEventListener('reset', function () { setTimeout(rendre, 0); });
  Promise.all([SB.get('ligues?select=nom,fiche_fftir,adresse,code_postal,ville,telephone,email,site,verifie_le'), tout('clubs?select=departement,ligue&order=numero_fftir'), SB.get('departements?select=code,nom')]).then(function (r) {
    L = r[0]; r[2].forEach(function (d) { DEP[d.code] = d.nom; });
    var P = {}, T = {}; r[1].forEach(function (c) { var p = P[c.ligue] = P[c.ligue] || { n: 0, d: {} }; p.n++; if (c.departement) p.d[c.departement] = T[c.departement] = 1; });
    L.forEach(function (l) { var p = P[l.nom] || { n: 0, d: {} }; l.n = p.n; l.deps = Object.keys(p.d).sort(); l.cle = cle([l.nom, l.ville, l.code_postal].concat(l.deps, l.deps.map(function (d) { return DEP[d]; })).join(' ')); });
    L.sort(function (a, b) { return a.nom.localeCompare(b.nom, 'fr'); });
    Object.keys(T).sort().forEach(function (d) { var o = document.createElement('option'); o.value = d; o.textContent = (DEP[d] || d) + ' (' + d + ')'; F.dep.appendChild(o); });
    var v = L.map(function (l) { return l.verifie_le; }).sort()[0]; if (v) $('ligues-date').textContent = ', relevées le ' + new Date(v + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    rendre(); var c = location.hash && $(location.hash.slice(1)); if (c && c.classList.contains('cl')) { c.classList.add('vise'); c.scrollIntoView({ block: 'center' }); }
  }).catch(function () { zone.innerHTML = '<li>La liste des ligues ne répond pas. Vérifiez le réseau et rechargez la page.</li>'; });
})();
