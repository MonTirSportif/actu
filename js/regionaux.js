/* MonTirSportif – championnats régionaux et départementaux, opens et matchs amicaux à venir. Tout est lu dans la base : table « competitions_regionales » (lignes publiées). */
(function () {
  var SB = window.MTS_SB, app = document.getElementById('liste-regionaux'); if (!SB || !app) return;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var DISC = { 'armes-anciennes': 'Armes anciennes', arbalete: 'Arbalète', 'bench-rest': 'Bench rest', carabine: 'Carabine', 'cible-mobile': 'Cible mobile', 'ecoles-de-tir': 'Écoles de tir', pistolet: 'Pistolet', 'silhouettes-metalliques': 'Silhouettes métalliques', tar: 'TAR' };
  app.innerHTML = '<section id="chercher" class="first"><h2>Choisir</h2><form id="clubs-form" aria-label="Filtrer les compétitions">' +
    '<label>Ligue <select name="ligue"><option value="">Toutes</option></select></label>' +
    '<label>Échelon <select name="ech"><option value="">Tous</option><option value="regional">Régional</option><option value="departemental">Départemental</option><option value="open">Open et amical</option></select></label>' +
    '<label>Département <select name="dep"><option value="">Tous</option></select></label>' +
    '<label>Discipline <select name="disc"><option value="">Toutes</option></select></label></form>' +
    '<p><button type="reset" form="clubs-form" class="cl-b2">Effacer les critères</button></p></section>' +
    '<section id="dates"><h2>Les dates</h2><p id="rg-nb" aria-live="polite"></p><div id="rg-liste"><p>Chargement…</p></div></section>' +
    '<section id="a-savoir"><h2>À savoir</h2><p>Ces dates sont prévisionnelles : vérifiez auprès de votre club ou de la ligue avant de vous déplacer. L’inscription aux championnats passe par votre club ; pour un open, ouvrez sa fiche.</p>' +
    '<p id="rg-src"></p><p>Pour l’instant, les championnats viennent des ligues de Provence, de la Côte d’Azur et d’Alsace ; les autres suivront. Les opens viennent de toute la France. Une date à corriger ? Écrivez-nous : notre adresse est en bas de la page.</p></section>';
  var F = $('clubs-form'), L = [], DEP = {};
  function j(s) { return new Date(s + 'T12:00'); }
  function f(d, o) { return d.toLocaleDateString('fr-FR', o); }
  function dates(c) {
    var a = j(c.date_debut), b = j(c.date_fin), o = { weekday: 'short', day: 'numeric', month: 'long' };
    return c.date_debut === c.date_fin ? f(a, o) : (a.getMonth() === b.getMonth() ? f(a, { weekday: 'short', day: 'numeric' }) : f(a, o)) + ' au ' + f(b, o);
  }
  function ligne(c) {
    var R = c.echelon === 'regional', O = c.echelon === 'open';
    return '<li class="card rg' + (R ? ' rg-r' : '') + '"><p class="rg-d">' + esc(dates(c)) + '</p><div><h4>' + esc(c.titre) + '</h4><p><b class="rg-e">' + (R ? 'Régional' : O ? 'Open et amical' : 'Départemental') + '</b> · ' +
      (R ? 'ligue ' + esc(c.ligue) : c.departements.map(function (d) { return esc(DEP[d] || d) + ' (' + esc(d) + ')'; }).join(', ')) + '</p>' +
      '<p>' + esc([c.lieu, c.ville].filter(Boolean).join(', ') || 'Lieu à préciser') + '</p>' + (c.note ? '<p>' + esc(c.note) + '</p>' : '') +
      (c.a_confirmer ? '<p class="rg-c"><b>À confirmer :</b> ' + esc(c.a_confirmer) + '.</p>' : '') +
      (O && /^https:\/\//.test(c.source) ? '<p><a href="' + esc(c.source) + '" target="_blank" rel="noopener">Fiche et inscription sur Statis’tir ↗<span class="cl-cache"> : ' + esc(c.titre) + ' (nouvel onglet)</span></a></p>' : '') + '</div></li>';
  }
  function rendre() {
    var g = F.ligue.value, e = F.ech.value, d = F.dep.value, s = F.disc.value, m = '', h = '';
    var l = L.filter(function (c) { return (!g || c.ligue === g) && (!e || c.echelon === e) && (!d || c.departements.indexOf(d) >= 0) && (!s || c.disciplines.indexOf(s) >= 0); });
    l.forEach(function (c) { var k = f(j(c.date_debut), { month: 'long', year: 'numeric' }); if (k !== m) { h += (m ? '</ul>' : '') + '<h3>' + k.charAt(0).toUpperCase() + k.slice(1) + '</h3><ul class="rg-l">'; m = k; } h += ligne(c); });
    $('rg-nb').textContent = l.length ? l.length + '\u00a0compétition' + (l.length > 1 ? 's' : '') + ' à venir.' : 'Aucune compétition à venir avec ces critères.';
    $('rg-liste').innerHTML = h + (m ? '</ul>' : '');
  }
  function option(s, v, t) { var o = document.createElement('option'); o.value = v; o.textContent = t; s.appendChild(o); }
  function vals(k) { var o = {}; L.forEach(function (c) { [].concat(c[k]).forEach(function (v) { o[v] = 1; }); }); return Object.keys(o).sort(); }
  F.addEventListener('submit', function (e) { e.preventDefault(); });
  F.addEventListener('input', rendre);
  F.addEventListener('reset', function () { setTimeout(rendre, 0); });
  var n = new Date(), auj = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2);
  Promise.all([SB.get('competitions_regionales?select=*&date_fin=gte.' + auj + '&order=date_debut,echelon.desc,titre,id'), SB.get('departements?select=code,nom')]).then(function (r) {
    L = r[0]; r[1].forEach(function (d) { DEP[d.code] = d.nom; });
    vals('ligue').forEach(function (v) { option(F.ligue, v, v); }); vals('departements').forEach(function (v) { option(F.dep, v, (DEP[v] || v) + ' (' + v + ')'); }); vals('disciplines').forEach(function (v) { option(F.disc, v, DISC[v] || v); });
    $('rg-src').innerHTML = 'Source : ' + vals('source').filter(function (u) { return /^https:\/\//.test(u) && !/statis-tir/.test(u); }).map(function (u) { var c = L.filter(function (x) { return x.source === u; })[0]; return '<a href="' + esc(u) + '" target="_blank" rel="noopener">calendrier de la ligue ' + esc(c.ligue) + ' ↗</a>'; }).join(', ') + ' ; opens et matchs amicaux : <a href="https://www.statis-tir.fr/organisation-competition/liste" target="_blank" rel="noopener">Statis’tir ↗</a>, avec leur accord.';
    rendre();
  }).catch(function () { $('rg-liste').innerHTML = '<p>La liste ne répond pas. Vérifiez le réseau et rechargez la page.</p>'; });
})();
