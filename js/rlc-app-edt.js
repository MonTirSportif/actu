/* Ras le Cut CDF écoles de tir – Béziers 2026 : présentation et recherche multicritère (données js/rlc-beziers-edt-2026.js). Adapté de js/rlc-app.js. */
(function () {
  'use strict';
  var R = window.MTS_RLC, box = document.getElementById('rlc-app');
  if (!R || !box) return;
  var FAM = [['pistolet', 'Pistolet'], ['carabine', 'Carabine'], ['arbalete', 'Arbalète'], ['mobile', 'Cible mobile'], ['para', 'Para-tir']];
  var CAT = [['PG', 'Poussins garçons'], ['PF', 'Poussins filles'], ['BG', 'Benjamins garçons'], ['BF', 'Benjamins filles'], ['MG', 'Minimes garçons'], ['MF', 'Minimes filles']];
  var CATN = {}; CAT.forEach(function (c) { CATN[c[0]] = c[1]; });
  var L = []; /* une ligne par Ras le Cut */
  R.epreuves.forEach(function (e, ie) { e.rows.forEach(function (r) { L.push({ e: e, ie: ie, r: r, dec: !!e.dec }); }); });
  var S = { q: '', fam: {}, cat: {}, tri: 'epreuve', score: '' };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nb(v, dec) { return (dec ? Number(v).toFixed(1) : String(v)).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  var T = R.totaux;
  function chips(id, list, sel) { return '<div class="rlc-chips" id="' + id + '">' + list.map(function (x) { return '<button type="button" class="rlc-chip" data-v="' + x[0] + '" aria-pressed="' + !!sel[x[0]] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>'; }
  /* les plus sélectifs (au moins 100 tireurs aux régionaux) */
  var top = L.filter(function (x) { return x.r.nt >= 100; }).sort(function (a, b) { return a.r.pct - b.r.pct; }).slice(0, 3);
  var ZC = document.getElementById('rlc-chiffres');
  function pc(a, b) { return Math.round(100 * b / a) + ' %'; }
  var chiffres = ZC ? '<div class="rlc-flow"><div class="rlc-fh"><span>.</span><span>Régionaux</span><i>→</i><span>CDF</span><span>retenus</span></div>' +
      [['Tireurs', T.tireursReg, T.tireursCdf], ['Tirs', T.tirsReg, T.tirsCdf], ['Clubs', T.clubsReg, T.clubsCdf]].map(function (x) {
        return '<div class="rlc-fl"><span class="rlc-fl-l">' + x[0] + '</span><b>' + nb(x[1]) + '</b><span class="rlc-fl-a" aria-hidden="true">→</span><b class="cdf">' + nb(x[2]) + '</b><span class="rlc-fl-p">' + pc(x[1], x[2]) + '</span></div>'; }).join('') + '</div>' +
      '<div class="rlc-big"><b>' + nb(T.rlc) + '</b><span>Ras le Cut, épreuve par épreuve et catégorie par catégorie : le score du dernier tireur qualifié d’office après les régionaux.</span></div>' +
      '<h3 class="rlc-h3">Les plus sélectifs</h3><ol class="rlc-sel">' + top.map(function (x, i) { return '<li data-n="' + (i + 1) + '"><b>' + esc(x.e.d) + ' ' + esc(CATN[x.r.c] || x.r.n) + '</b><span>' + nb(x.r.pct, 1) + ' % qualifiés sur ' + nb(x.r.nt) + ' tireurs</span><em>Ras le Cut ' + nb(x.r.rlc, x.dec) + '</em></li>'; }).join('') + '</ol>'
    : '';
  if (ZC) ZC.innerHTML = chiffres;
  box.innerHTML =
    (ZC ? '' : '<div class="rlc-band">' + [[T.tireursReg, 'tireurs aux régionaux'], [T.tireursCdf, 'tireurs au CDF'], [T.tirsReg, 'tirs aux régionaux'], [T.tirsCdf, 'tirs au CDF'], [T.clubsReg, 'clubs aux régionaux'], [T.clubsCdf, 'clubs au CDF'], [T.rlc, 'Ras le Cut']].map(function (x) { return '<div><b>' + nb(x[0]) + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>' +
    '<p class="rlc-top"><b>Les plus sélectifs :</b> ' + top.map(function (x) { return esc(x.e.d) + ' ' + esc(CATN[x.r.c] || x.r.n) + ' (' + nb(x.r.pct, 1) + ' % qualifiés sur ' + nb(x.r.nt) + ' tireurs, Ras le Cut ' + nb(x.r.rlc, x.dec) + ')'; }).join(' · ') + '.</p>') +
    '<details class="rlc-mde"><summary>Mode d’emploi</summary><ol>' +
      '<li><b>Choisissez votre discipline et votre catégorie</b> avec les boutons (plusieurs choix possibles), ou tapez un mot dans la recherche : « pistolet », « minimes », « filles », « 3×20 »…</li>' +
      '<li><b>Entrez votre score des régionaux</b> dans « Mon score ». Chaque fiche affiche alors : <span class="rlc-v ok" style="display:inline">✓ qualifié d’office</span> si vous atteignez le Ras le Cut, <span class="rlc-v rep" style="display:inline">≈ repêché</span> si vous êtes au-dessus du dernier repêché, ou <span class="rlc-v ko" style="display:inline">✗</span> avec les points qui manquaient. Les scores au dixième (carabine 10 m) se tapent avec une virgule ou un point.</li>' +
      '<li><b>Lisez la fiche</b> : le Ras le Cut en grand, la barre du pourcentage de qualifiés, l’écart des scores aux régionaux, le dernier repêché et les scores réalisés au CDF.</li>' +
      '<li><b>Changez le tri</b> pour comparer : les Ras le Cut les plus hauts, les catégories les plus sélectives ou celles qui avaient le plus de tireurs.</li>' +
      '<li><b>« Tout effacer »</b> remet la liste complète ; sans filtre, les épreuves sont repliées : touchez-en une pour l’ouvrir.</li></ol>' +
      '<p>Ce sont les chiffres de <b>Béziers 2026</b> : ils donnent un ordre de grandeur pour le CNTS 2027, pas une garantie. Le Ras le Cut change chaque année avec le nombre d’inscrits, le quota et le niveau.</p></details>' +
    '<div class="rlc-f">' +
      '<div class="rlc-row"><input id="rlc-q" type="search" placeholder="Rechercher : pistolet, minimes, filles, 3×20…" aria-label="Rechercher une épreuve ou une catégorie" autocomplete="off">' +
      '<label class="rlc-sc">Mon score <input id="rlc-score" type="number" inputmode="decimal" step="0.1" min="0" placeholder="ex. 290"></label></div><p class="rlc-aide">Entrez votre score aux régionaux, puis choisissez votre discipline et votre catégorie : les épreuves n’ont pas la même échelle de points (40 coups, 3×20, vitesse, arbalète…).</p>' +
      '<div class="rlc-grp"><span class="rlc-lab">Discipline</span>' + chips('rlc-fam', FAM, S.fam) + '</div>' +
      '<div class="rlc-grp"><span class="rlc-lab">Catégorie</span>' + chips('rlc-cat', CAT, S.cat) + '</div>' +
      '<div class="rlc-row rlc-acts"><span id="rlc-n"></span><span class="rlc-sp"></span><label class="rlc-tri">Trier <select id="rlc-tri"><option value="epreuve">par épreuve</option><option value="rlc">Ras le Cut, du plus haut</option><option value="pct">les plus sélectifs d’abord</option><option value="nt">le plus de tireurs</option></select></label><button type="button" class="rlc-chip" id="rlc-raz">Tout effacer</button></div>' +
    '</div><div id="rlc-res"></div>' +
    (ZC ? '' : '<div id="rlc-stats" class="rlc-stats"></div>') +
    '';
  var LEXH = '<details class="rlc-lex"><summary>Comment lire ces chiffres ?</summary><ul>' +
      '<li><b>Ras le Cut</b> : le score du dernier tireur retenu après les régionaux, en application du quota. En dessous, on n’était pas qualifié d’office.</li>' +
      '<li><b>Quota</b> : le nombre de places au CDF fixé par la FFTir ; <b>quota suite régionaux</b> : les places réellement attribuées après les régionaux.</li>' +
      '<li><b>% qualifiés</b> : la part des tireurs des régionaux qui ont été retenus. Plus il est bas, plus la sélection était dure.</li>' +
      '<li><b>Dernier repêché</b> : après les désistements, la place et le score du dernier tireur finalement qualifié à la clôture des inscriptions.</li>' +
      '<li><b>Au CDF</b> : le nombre de tireurs présents et les scores maxi et mini réalisés au championnat.</li>' +
      '<li>Les points maxi et mini des régionaux sont ceux de toute la France, toutes ligues confondues.</li></ul>' +
      '<p>Document à caractère informatif, du ' + new Date(R.date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) + ' : les résultats officiels sont sur <a href="https://www.fftir.org/" target="_blank" rel="noopener">fftir.org</a>. © Daniel Guillot et Pascal Pietrantoni, logiciel Générateur de RasLeCut.</p></details>';
  if (ZC && document.getElementById('rlc-lexique')) document.getElementById('rlc-lexique').innerHTML = LEXH; else box.insertAdjacentHTML('beforeend', LEXH);
  var $ = function (i) { return document.getElementById(i); };

  function verdict(x, s) {
    if (s === '' || isNaN(s)) return '';
    var r = x.r;
    if (s > Math.max(r.mx, r.mxc) * 1.02) return '';  /* score d’une autre échelle (vitesse, standard, 40 coups…) : pas de verdict */
    if (s >= r.rlc) return '<span class="rlc-v ok">✓ qualifié d’office' + (s > r.rlc ? ' (+' + nb(s - r.rlc, x.dec) + ')' : '') + '</span>';
    if (s >= r.sr) return '<span class="rlc-v rep">≈ repêché (au-dessus du dernier repêché, ' + nb(r.sr, x.dec) + ')</span>';
    return '<span class="rlc-v ko">✗ il manquait ' + nb(r.sr - s, x.dec) + ' pt' + (r.sr - s > 1 ? 's' : '') + ' pour être repêché</span>';
  }
  function carte(x, avecEp) {
    var r = x.r, d = x.dec, s = parseFloat(String(S.score).replace(',', '.'));
    var tous = r.pct >= 100;
    return '<li class="rlc-it' + (s >= r.rlc ? ' is-ok' : '') + '"><div class="rlc-h"><div><b>' + esc(CATN[r.c] || r.n) + '</b> <small>' + r.c + '</small>' + (avecEp ? '<div class="rlc-ep">' + esc(x.e.d) + '</div>' : '') + '</div>' +
      '<div class="rlc-cut"><small>Ras le Cut</small><b>' + nb(r.rlc, d) + '</b></div></div>' +
      '<div class="rlc-bar" title="' + nb(r.pct, 1) + ' % qualifiés"><i style="width:' + Math.min(100, r.pct) + '%"></i></div>' +
      '<p class="rlc-l1"><b>' + nb(r.pct, 1) + ' %</b> qualifiés : ' + nb(r.qr) + ' places pour ' + nb(r.nt) + ' tireurs' + (r.qr !== r.q ? ' (quota ' + nb(r.q) + ')' : '') + (tous ? ' — tout le monde est passé' : '') + '</p>' +
      '<dl class="rlc-dl"><div><dt>Régionaux</dt><dd>' + nb(r.mn, d) + ' à ' + nb(r.mx, d) + '</dd></div><div><dt>Dernier repêché</dt><dd>' + nb(r.sr, d) + ' <small>(' + r.pl + 'e, ' + r.nr + ' repêché' + (r.nr > 1 ? 's' : '') + ')</small></dd></div><div><dt>Au CDF</dt><dd>' + nb(r.mnc, d) + ' à ' + nb(r.mxc, d) + ' <small>(' + r.ncdf + ' présents)</small></dd></div></dl>' +
      verdict(x, s) + '</li>';
  }
  function rendre() {
    var mots = norm(S.q).split(/\s+/).filter(Boolean), fams = Object.keys(S.fam).filter(function (k) { return S.fam[k]; }), cats = Object.keys(S.cat).filter(function (k) { return S.cat[k]; });
    var res = L.filter(function (x) {
      if (fams.length && fams.indexOf(x.e.f) < 0) return false;
      if (cats.length && cats.indexOf(x.r.c) < 0) return false;
      if (mots.length) { var h = norm(x.e.d + ' ' + x.r.c + ' ' + (CATN[x.r.c] || '') + ' ' + x.r.n + ' ' + FAM.filter(function (f) { return f[0] === x.e.f; })[0][1]); if (!mots.every(function (m) { return h.indexOf(m) >= 0; })) return false; }
      return true;
    });
    $('rlc-n').textContent = res.length + ' Ras le Cut sur ' + L.length;
    var h = '';
    if (!res.length) h = '<p class="rlc-vide">Aucune épreuve ne correspond : effacez un filtre.</p>';
    else if (S.tri === 'epreuve') {
      var ouvert = !!(mots.length || fams.length || cats.length || S.score !== ''), g = {}; res.forEach(function (x) { (g[x.ie] = g[x.ie] || []).push(x); });
      Object.keys(g).forEach(function (ie) { var e = R.epreuves[ie];
        h += '<details class="rlc-ep-b"' + (ouvert ? ' open' : '') + '><summary><b>' + esc(e.d) + '</b> <span class="rlc-nb">' + g[ie].length + '</span><small>' + nb(e.tot[0]) + ' tireurs aux régionaux · ' + nb(e.tot[1], 1) + ' % qualifiés · ' + e.tot[2] + ' repêchés</small></summary><ul class="rlc-list">' + g[ie].map(function (x) { return carte(x, false); }).join('') + '</ul></details>'; });
    } else {
      var k = { rlc: function (a, b) { return b.r.rlc - a.r.rlc; }, pct: function (a, b) { return a.r.pct - b.r.pct || b.r.nt - a.r.nt; }, nt: function (a, b) { return b.r.nt - a.r.nt; } }[S.tri];
      h = '<ul class="rlc-list">' + res.slice().sort(k).map(function (x) { return carte(x, true); }).join('') + '</ul>';
    }
    $('rlc-res').innerHTML = h;
    Array.prototype.forEach.call(box.querySelectorAll('#rlc-fam .rlc-chip'), function (b) { b.setAttribute('aria-pressed', !!S.fam[b.dataset.v]); });
    Array.prototype.forEach.call(box.querySelectorAll('#rlc-cat .rlc-chip'), function (b) { b.setAttribute('aria-pressed', !!S.cat[b.dataset.v]); });
  }
  $('rlc-q').addEventListener('input', function () { S.q = this.value; rendre(); });
  $('rlc-score').addEventListener('input', function () { S.score = this.value; rendre(); });
  $('rlc-tri').addEventListener('change', function () { S.tri = this.value; rendre(); });
  $('rlc-fam').addEventListener('click', function (e) { var b = e.target.closest('.rlc-chip'); if (b) { S.fam[b.dataset.v] = !S.fam[b.dataset.v]; rendre(); } });
  $('rlc-cat').addEventListener('click', function (e) { var b = e.target.closest('.rlc-chip'); if (b) { S.cat[b.dataset.v] = !S.cat[b.dataset.v]; rendre(); } });
  $('rlc-raz').addEventListener('click', function () { S = { q: '', fam: {}, cat: {}, tri: 'epreuve', score: '' }; $('rlc-q').value = ''; $('rlc-score').value = ''; $('rlc-tri').value = 'epreuve'; rendre(); });
  /* ---------- Commentaires et statistiques ---------- */
  function barres(titre, items, max, unite, dec) {
    var h = 28 * items.length + 8, w = 380, g = '';
    items.forEach(function (x, i) {
      var y = 4 + i * 28, lw = Math.max(2, (w - 240) * x[1] / max);
      g += '<text x="0" y="' + (y + 17) + '" font-size="15" fill="currentColor">' + esc(x[0]) + '</text><rect x="172" y="' + (y + 5) + '" width="' + lw + '" height="16" rx="3" fill="' + (x[2] || 'var(--acc)') + '"/><text x="' + (171 + lw) + '" y="' + (y + 15) + '" font-size="13" font-weight="700" fill="currentColor">' + nb(x[1], dec) + unite + '</text>';
    });
    return '<figure class="rlc-fig"><figcaption>' + esc(titre) + '</figcaption><svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(titre) + '">' + g + '</svg></figure>';
  }
  function stats() {
    var V = R.epreuves.filter(function (e) { return e.f !== 'para'; });
    var pa = R.epreuves.filter(function (e) { return e.f === 'para'; });
    var paT = pa.reduce(function (a, e) { return a + e.tot[0]; }, 0), paQ = pa.reduce(function (a, e) { return a + e.rows.reduce(function (b, r) { return b + Math.min(r.qr, r.nt); }, 0); }, 0);
    var rep = R.epreuves.reduce(function (a, e) { return a + e.tot[2]; }, 0);
    var places = L.reduce(function (a, x) { return a + Math.min(x.r.qr, x.r.nt); }, 0), pres = L.reduce(function (a, x) { return a + x.r.ncdf; }, 0);
    var depasse = L.filter(function (x) { return x.r.mxc > x.r.mx; }).length, sousCut = L.filter(function (x) { return x.r.mnc < x.r.rlc; }).length;
    function ep(n) { return R.epreuves.filter(function (e) { return e.d === n; })[0]; }
    function ecart(e) { var g = e.rows.map(function (r) { return r.rlc - r.sr; }); return g.reduce(function (a, b) { return a + b; }, 0) / g.length; }
    var p10 = ep('Pistolet 10 m'), c10 = ep('Carabine 10 m'), p37 = ep('Pistolet 3/7');
    function row(e, c) { return e.rows.filter(function (r) { return r.c === c; })[0]; }
    var h = document.getElementById('rlc-chiffres') ? '' : '<h4 class="rlc-st-t">Commentaires et statistiques</h4>';
    h += barres('Part de tireurs qualifiés, par épreuve (régionaux → CDF)', V.map(function (e) { return [e.d.replace('Cible mobile 10 m', 'Cible mobile'), e.tot[1]]; }).concat([['Para-tir (3 épreuves)', Math.round(1000 * paQ / paT) / 10, '#3d8f2a']]).sort(function (a, b) { return a[1] - b[1]; }), 100, ' %', true);
    h += '<div class="rlc-com">';
    h += '<p><b>La carabine 10 m est de loin la plus sélective.</b> Seulement ' + nb(c10.tot[1], 1) + ' % des ' + nb(c10.tot[0]) + ' tireurs des régionaux sont allés au CDF. Chez les poussins garçons, ' + nb(row(c10, 'PG').nt) + ' tireurs pour ' + row(c10, 'PG').qr + ' places : à peine plus d’un sur quatre (' + nb(row(c10, 'PG').pct, 1) + ' %). Même chose chez les benjamins et les minimes garçons, autour de 31 %.</p>';
    h += '<p><b>Filles et garçons : deux logiques différentes.</b> À la carabine 10 m, les filles ont autant de places que les garçons mais sont moins nombreuses : elles se qualifient plus facilement (' + nb(row(c10, 'PF').pct, 1) + ' % chez les poussines contre ' + nb(row(c10, 'PG').pct, 1) + ' % chez les poussins). Au pistolet 10 m, c’est l’inverse : les filles n’ont que la moitié des places des garçons, et leur Ras le Cut est <b>plus haut</b> dans toutes les catégories (' + row(p10, 'PF').rlc + ' contre ' + row(p10, 'PG').rlc + ' en poussins, ' + row(p10, 'BF').rlc + ' contre ' + row(p10, 'BG').rlc + ' en benjamins, ' + row(p10, 'MF').rlc + ' contre ' + row(p10, 'MG').rlc + ' en minimes).</p>';
    h += '<p><b>Le repêchage va loin chez les jeunes.</b> ' + nb(rep) + ' tireurs ont été repêchés après les désistements. Au pistolet 10 m, le dernier repêché avait en moyenne ' + nb(Math.round(ecart(p10) * 10) / 10, 1) + ' points de moins que le Ras le Cut (' + nb(Math.round(ecart(c10) * 10) / 10, 1) + ' à la carabine 10 m). Au pistolet 3/7 minimes garçons, le Ras le Cut était à ' + row(p37, 'MG').rlc + ', mais le dernier repêché, ' + row(p37, 'MG').pl + 'e, avait ' + row(p37, 'MG').sr + '. Moralité : même sous le cut, restez joignable, une place peut se libérer.</p>';
    h += '<p><b>Le CDF n’est pas une répétition des régionaux.</b> Dans ' + sousCut + ' catégories sur ' + L.length + ', le dernier du CDF a tiré <b>moins que le Ras le Cut</b> : le stress du championnat joue aussi chez les jeunes. À l’inverse, dans ' + depasse + ' catégories, le meilleur score du CDF a dépassé le meilleur des régionaux.</p>';
    h += '<p><b>Dans les petites épreuves, presque tout le monde passe.</b> Arbalète field et para-tir ont qualifié 100 % des tireurs, la cible mobile ' + nb(ep('Cible mobile 10 m').tot[1], 1) + ' % et le pistolet vitesse ' + nb(ep('Pistolet vitesse').tot[1], 1) + ' %. Tirer les régionaux suffit souvent pour y aller : une bonne raison de proposer ces épreuves aux minimes.</p>';
    h += '<p><b>Les places ont bien servi :</b> ' + nb(pres) + ' tireurs présents au CDF pour ' + nb(places) + ' places à pourvoir après les régionaux (' + Math.round(100 * pres / places) + ' %). Dans les petites épreuves, le quota dépassait le nombre de tireurs : on compte alors une place par tireur.</p>';
    h += '</div>';
    h += barres('Pistolet 10 m : le Ras le Cut par catégorie', p10.rows.map(function (r) { return [CATN[r.c], r.rlc]; }), 400, '', false);
    h += barres('Carabine 10 m : le Ras le Cut par catégorie', c10.rows.map(function (r) { return [CATN[r.c], r.rlc, '#12938a']; }), 436, '', true);
    h += '<p class="rlc-aide">Pistolet et carabine 10 m : 40 coups dans toutes les catégories, les Ras le Cut se comparent d’une catégorie à l’autre.</p>';
    $('rlc-stats').innerHTML = h;
  }
  stats();
  rendre();
})();
