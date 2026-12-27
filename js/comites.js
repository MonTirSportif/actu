/* MonTirSportif – annuaire des comités départementaux de tir. Tout est lu dans la base : « comites », « clubs », « departements », « ligues ».
   Chaque département qui a un club est affiché, même sans rien de trouvé : le manque se voit. Aucun nom de personne, aucune adresse nominative. */
(function () {
  var SB = window.MTS_SB, app = document.getElementById('annuaire-comites'); if (!SB || !app) return;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function cle(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  app.innerHTML = '<section id="chercher" class="first"><h2>Trouver mon comité</h2><form id="clubs-form" role="search" aria-label="Rechercher un comité départemental">' +
    '<label>Rechercher <input type="search" name="q" placeholder="Département, numéro" autocomplete="off"></label>' +
    '<label>Ligue de tir <select name="ligue"><option value="">Toutes</option></select></label>' +
    '<label>Afficher <select name="quoi"><option value="">Tous les départements</option><option value="oui">Avec un site ou un e-mail</option><option value="non">À compléter</option></select></label></form>' +
    '<p><button type="reset" form="clubs-form" class="cl-b2">Effacer les critères</button></p></section>' +
    '<section id="liste"><h2>Les comités</h2><p id="comites-nb" aria-live="polite"></p><ul id="clubs-liste"><li>Chargement…</li></ul></section>' +
    '<section id="a-savoir"><h2>À savoir</h2><p>Le comité départemental organise les championnats départementaux et aide les clubs. Il dépend de la ligue régionale.</p>' +
    '<p>La FFTir ne publie pas de liste nationale des comités. Celle-ci vient des sites des ligues et des comités<span id="comites-date"></span> ; chaque fiche indique sa source. Quand rien n’a été trouvé, adressez-vous à la ligue.</p>' +
    '<p>Votre comité manque ou a changé ? Écrivez-nous : notre adresse est en bas de la page.</p></section>';
  var F = $('clubs-form'), zone = $('clubs-liste'), L = [], NV = ' <span class="cl-cache">(nouvel onglet)</span>';
  function tout(q, deja) { deja = deja || []; return SB.get(q + '&limit=1000&offset=' + deja.length).then(function (l) { deja = deja.concat(l); return l.length === 1000 ? tout(q, deja) : deja; }); }
  function web(u) { return /^https?:\/\//i.test(u || ''); }
  function ancre(n) { return 'ligue-' + cle(n).replace(/ /g, '-'); }
  function fiche(d) {
    var c = d.c, qui = '<span class="cl-cache"> : ' + esc(d.nom) + '</span>', rien = !c || !(c.site || c.email);
    return '<li class="card cl" id="comite-' + esc(d.code) + '" tabindex="-1"><h3>' + esc(d.nom) + ' (' + esc(d.code) + ')</h3>' +
      '<p>Ligue : ' + d.ligues.map(function (l) { return '<a href="ligues.html#' + ancre(l) + '">' + esc(l) + '</a>'; }).join(', ') + '</p>' +
      (c && c.adresse ? '<p>' + esc(c.adresse) + '</p>' : '') +
      (c && c.email ? '<p>E-mail : <a style="overflow-wrap:anywhere" href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a></p>' : '') +
      (rien ? '<p>Site et e-mail du comité non trouvés : contactez la ligue.</p>' : '') +
      '<p class="cl-acts">' + (c && web(c.site) ? '<a class="cl-b" href="' + esc(c.site) + '" target="_blank" rel="noopener">Site du comité' + qui + NV + '</a> ' : '') +
      '<a href="clubs.html?dep=' + encodeURIComponent(d.code) + '">Voir ' + (d.n > 1 ? 'les ' + d.n + '\u00a0clubs' : 'le club') + qui + '</a>' +
      (c && web(c.source) && c.source !== c.site ? ' <a href="' + esc(c.source) + '" target="_blank" rel="noopener">Source' + qui + NV + '</a>' : '') + '</p></li>';
  }
  function rendre() {
    var mots = cle(F.q.value).split(' ').filter(Boolean), lig = F.ligue.value, quoi = F.quoi.value;
    var l = L.filter(function (d) { var a = !!(d.c && (d.c.site || d.c.email)); return (!lig || d.ligues.indexOf(lig) >= 0) && (!quoi || (quoi === 'oui') === a) && mots.every(function (m) { return d.cle.indexOf(m) >= 0; }); });
    var a = l.filter(function (d) { return d.c && (d.c.site || d.c.email); }).length;
    $('comites-nb').textContent = l.length ? l.length + '\u00a0département' + (l.length > 1 ? 's' : '') + ', dont ' + a + ' avec un site ou un e-mail de comité.' : 'Aucun département ne correspond. Enlevez un critère.';
    zone.innerHTML = l.map(fiche).join('');
  }
  F.addEventListener('submit', function (e) { e.preventDefault(); });
  F.addEventListener('input', rendre);
  F.addEventListener('reset', function () { setTimeout(rendre, 0); });
  Promise.all([SB.get('comites?select=departement,site,email,adresse,source,verifie_le'), tout('clubs?select=departement,ligue&order=numero_fftir'), SB.get('departements?select=code,nom')]).then(function (r) {
    var N = {}, C = {}, D = {}, G = {}; r[2].forEach(function (d) { N[d.code] = d.nom; }); r[0].forEach(function (c) { C[c.departement] = c; });
    r[1].forEach(function (c) { if (!c.departement || !c.ligue) return; var d = D[c.departement] = D[c.departement] || { n: 0, l: {} }; d.n++; d.l[c.ligue] = G[c.ligue] = 1; });
    L = Object.keys(D).sort().map(function (k) { var l = Object.keys(D[k].l).sort(); return { code: k, nom: N[k] || k, n: D[k].n, ligues: l, c: C[k], cle: cle([k, N[k]].concat(l).join(' ')) }; });
    Object.keys(G).sort(function (a, b) { return a.localeCompare(b, 'fr'); }).forEach(function (g) { var o = document.createElement('option'); o.value = o.textContent = g; F.ligue.appendChild(o); });
    var v = r[0].map(function (c) { return c.verifie_le; }).sort()[0]; if (v) $('comites-date').textContent = ', relevés le ' + new Date(v + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    rendre(); var c = location.hash && $(location.hash.slice(1)); if (c && c.classList.contains('cl')) { c.classList.add('vise'); c.scrollIntoView({ block: 'center' }); }
  }).catch(function () { zone.innerHTML = '<li>La liste des comités ne répond pas. Vérifiez le réseau et rechargez la page.</li>'; });
})();
