/* MonTirSportif – championnats régionaux et départementaux, opens et matchs amicaux à venir. Tout est lu dans la base : table « competitions_regionales » (lignes publiées). */
(function () {
  var SB = window.MTS_SB, app = document.getElementById('liste-regionaux'); if (!SB || !app) return;
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var DISC = { 'armes-anciennes': 'Armes anciennes', arbalete: 'Arbalète', 'bench-rest': 'Bench rest', carabine: 'Carabine', 'cible-mobile': 'Cible mobile', 'ecoles-de-tir': 'Écoles de tir', pistolet: 'Pistolet', plateau: 'Plateau', 'silhouettes-metalliques': 'Silhouettes métalliques', tar: 'TAR' };
  app.innerHTML = '<section id="chercher" class="first"><h2>Choisir</h2><form id="clubs-form" aria-label="Filtrer les compétitions">' +
    '<label>Ligue <select name="ligue"><option value="">Toutes</option></select></label>' +
    '<label>Échelon <select name="ech"><option value="">Tous</option><option value="regional">Régional</option><option value="departemental">Départemental</option><option value="open">Open et amical</option><option value="challenge">Challenge et coupe</option></select></label>' +
    '<label>Département <select name="dep"><option value="">Tous</option></select></label>' +
    '<label>Discipline <select name="disc"><option value="">Toutes</option></select></label></form>' +
    '<p><button type="reset" form="clubs-form" class="cl-b2">Effacer les critères</button></p></section>' +
    '<section id="dates"><h2>Les dates</h2><p id="rg-nb" aria-live="polite"></p><div id="rg-liste"><p>Chargement…</p></div><p><button type="button" id="rg-plus" class="cl-b2" hidden></button></p></section>' +
    '<section id="a-savoir"><h2>À savoir</h2><p>Ces dates sont prévisionnelles : vérifiez auprès de votre club ou de la ligue avant de vous déplacer. L’inscription aux championnats passe par votre club ; pour un open, ouvrez sa fiche. Pour un challenge ou une coupe, vérifiez les conditions auprès de l’organisateur : certaines finales sont réservées aux qualifiés.</p>' +
    '<p id="rg-src"></p><p>Les championnats, challenges et coupes viennent des calendriers des ligues et des comités, et à défaut de celui de la fédération, qui ne donne pas les villes. Certains départementaux ne sont pas encore annoncés. Une date à corriger ? Écrivez-nous : notre adresse est en bas de la page.</p></section>';
  var F = $('clubs-form'), L = [], DEP = {}, PAS = 60, max = PAS;
  function j(s) { return new Date(s + 'T12:00'); }
  function f(d, o) { return d.toLocaleDateString('fr-FR', o); }
  function dates(c) {
    var a = j(c.date_debut), b = j(c.date_fin), o = { weekday: 'short', day: 'numeric', month: 'long' };
    return c.date_debut === c.date_fin ? f(a, o) : (a.getMonth() === b.getMonth() ? f(a, { weekday: 'short', day: 'numeric' }) : f(a, o)) + ' au ' + f(b, o);
  }
  function ligne(c) {
    var R = c.echelon === 'regional', O = c.echelon === 'open';
    return '<li class="card rg' + (R ? ' rg-r' : '') + '"><p class="rg-d">' + esc(dates(c)) + '</p><div><h4>' + esc(c.titre) + '</h4><p><b class="rg-e">' + (R ? 'Régional' : O ? 'Open et amical' : c.echelon === 'challenge' ? 'Challenge et coupe' : 'Départemental') + '</b> · ' +
      (R ? 'ligue ' + esc(c.ligue) : c.departements.map(function (d) { return esc(DEP[d] || d) + ' (' + esc(d) + ')'; }).join(', ')) + '</p>' +
      '<p>' + esc([c.lieu, c.ville].filter(Boolean).join(', ') || 'Lieu à préciser') + '</p>' + (c.note ? '<p>' + esc(c.note) + '</p>' : '') +
      (c.a_confirmer ? '<p class="rg-c"><b>À confirmer :</b> ' + esc(c.a_confirmer) + '.</p>' : '') +
      (O && /^https:\/\//.test(c.source) ? '<p><a href="' + esc(c.source) + '" target="_blank" rel="noopener">Fiche et inscription sur Statis’tir ↗<span class="cl-cache"> : ' + esc(c.titre) + ' (nouvel onglet)</span></a></p>' : '') +
      (window.MTS_AGENDA ? '<p class="rg-a"><span class="ag-w"><button type="button" class="ag-b" data-ag="' + esc(c.id) + '" aria-expanded="false">Ajouter à mon agenda<span class="cl-cache"> : ' + esc(c.titre) + ', ' + esc(dates(c)) + '</span></button></span></p>' : '') + '</div></li>';
  }
  /* ce qui part dans l'agenda : journées entières, avec le doute éventuel et le lien de la page */
  function evenement(c) {
    var q = c.echelon === 'open' || c.echelon === 'challenge' ? '' : c.echelon === 'regional' ? ' – régional ' + c.ligue : ' – départemental ' + c.departements.map(function (d) { return DEP[d] || d; }).join(', ');
    return { id: 'competition-' + c.id, jour: c.date_debut, fin: c.date_fin, titre: 'Tir : ' + c.titre + q, lieu: [c.lieu, c.ville].filter(Boolean).join(', '),
      texte: ['Date prévisionnelle, à vérifier auprès du club ou de la ligue.', c.a_confirmer && 'À confirmer : ' + c.a_confirmer + '.', c.note, c.echelon === 'open' && /^https:/.test(c.source) && 'Fiche et inscription : ' + c.source, 'https://actu.montirsportif.com/regionaux.html'].filter(Boolean).join('\n') };
  }
  function rendre() {
    var g = F.ligue.value, e = F.ech.value, d = F.dep.value, s = F.disc.value, m = '', h = '';
    var l = L.filter(function (c) { return (!g || c.ligue === g) && (!e || c.echelon === e) && (!d || c.departements.indexOf(d) >= 0) && (!s || c.disciplines.indexOf(s) >= 0); });
    l.slice(0, max).forEach(function (c) { var k = f(j(c.date_debut), { month: 'long', year: 'numeric' }); if (k !== m) { h += (m ? '</ul>' : '') + '<h3>' + k.charAt(0).toUpperCase() + k.slice(1) + '</h3><ul class="rg-l">'; m = k; } h += ligne(c); });
    $('rg-nb').textContent = l.length ? l.length + '\u00a0compétition' + (l.length > 1 ? 's' : '') + ' à venir.' : 'Aucune compétition à venir avec ces critères.';
    $('rg-liste').innerHTML = h + (m ? '</ul>' : '');
    var q = l.length - max, b = $('rg-plus'); b.hidden = q <= 0; b.textContent = 'Afficher la suite (' + q + ')';
  }
  function option(s, v, t) { var o = document.createElement('option'); o.value = v; o.textContent = t; s.appendChild(o); }
  function vals(k) { var o = {}; L.forEach(function (c) { [].concat(c[k]).forEach(function (v) { o[v] = 1; }); }); return Object.keys(o).sort(); }
  F.addEventListener('submit', function (e) { e.preventDefault(); });
  function debut() { max = PAS; rendre(); }
  F.addEventListener('input', debut);
  F.addEventListener('reset', function () { setTimeout(debut, 0); });
  $('rg-liste').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ag]'), c = b && L.filter(function (x) { return String(x.id) === b.dataset.ag; })[0]; if (c) window.MTS_AGENDA.basculer(b, evenement(c));
  });
  $('rg-plus').addEventListener('click', function () {
    var n = max; max += PAS; rendre();
    var x = $('rg-liste').querySelectorAll('.rg')[n]; if (x) { x.tabIndex = -1; x.focus({ preventScroll: true }); }
  });
  var n = new Date(), auj = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2);
  /* la base ne rend que 1000 lignes à la fois */
  function toutes(n, d) { return SB.get('competitions_regionales?select=*&date_fin=gte.' + auj + '&order=date_debut,echelon.desc,titre,id&limit=1000&offset=' + n).then(function (r) { d = d.concat(r); return r.length < 1000 ? d : toutes(n + 1000, d); }); }
  Promise.all([toutes(0, []), SB.get('departements?select=code,nom')]).then(function (r) {
    L = r[0]; r[1].forEach(function (d) { DEP[d.code] = d.nom; });
    vals('ligue').forEach(function (v) { option(F.ligue, v, v); }); vals('departements').forEach(function (v) { option(F.dep, v, (DEP[v] || v) + ' (' + v + ')'); }); vals('disciplines').forEach(function (v) { option(F.disc, v, DISC[v] || v); });
    var S = {}; L.forEach(function (c) { if (c.echelon !== 'open' && /^https?:\/\//.test(c.source)) { var t = S[c.ligue] = S[c.ligue] || []; if (t.indexOf(c.source) < 0) t.push(c.source); } });
    $('rg-src').innerHTML = 'Opens et matchs amicaux : <a href="https://www.statis-tir.fr/organisation-competition/liste" target="_blank" rel="noopener">Statis’tir ↗</a>, avec leur accord.';
    $('rg-src').insertAdjacentHTML('afterend', '<details><summary>Les calendriers des ligues et des comités</summary><ul>' + Object.keys(S).sort(function (a, b) { return a.localeCompare(b, 'fr'); }).map(function (g) {
      return '<li>' + esc(g) + ' : ' + S[g].map(function (u) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + (/Reg_ligues/.test(u) ? 'calendrier de la fédération' : esc(u.split('/')[2].replace(/^www\./, ''))) + ' ↗</a>'; }).join(', ') + '</li>'; }).join('') + '</ul></details>');
    rendre();
  }).catch(function () { $('rg-liste').innerHTML = '<p>La liste ne répond pas. Vérifiez le réseau et rechargez la page.</p>'; });
})();
