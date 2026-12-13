/* Ras le Cut CDF 10/18 m – Besançon 2026 : présentation et recherche multicritère (données js/rlc-besancon-2026.js). */
(function () {
  'use strict';
  var R = window.MTS_RLC, box = document.getElementById('rlc-app');
  if (!R || !box) return;
  var FAM = [['pistolet', 'Pistolet'], ['carabine', 'Carabine'], ['arbalete', 'Arbalète'], ['mobile', 'Cible mobile'], ['para', 'Para-tir']];
  var CAT = [['CG', 'Cadets garçons'], ['CF', 'Cadettes'], ['JG', 'Juniors garçons'], ['JF', 'Juniors filles'], ['S1', 'Seniors 1'], ['D1', 'Dames 1'], ['S2', 'Seniors 2'], ['D2', 'Dames 2'], ['S3', 'Seniors 3'], ['D3', 'Dames 3'], ['VAS', 'VA Seniors'], ['VAD', 'VA Dames']];
  var CATN = {}; CAT.forEach(function (c) { CATN[c[0]] = c[1]; });
  var L = []; /* une ligne par Ras le Cut */
  R.epreuves.forEach(function (e, ie) { e.rows.forEach(function (r) { L.push({ e: e, ie: ie, r: r, dec: r.rlc % 1 !== 0 || /Carabine|R1|R3|R4|R5|R10|R11/.test(e.d) }); }); });
  var S = { q: '', fam: {}, cat: {}, tri: 'epreuve', score: '' };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nb(v, dec) { return (dec ? Number(v).toFixed(1) : String(v)).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  var T = R.totaux;
  function chips(id, list, sel) { return '<div class="rlc-chips" id="' + id + '">' + list.map(function (x) { return '<button type="button" class="rlc-chip" data-v="' + x[0] + '" aria-pressed="' + !!sel[x[0]] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>'; }
  /* les plus sélectifs (au moins 100 tireurs aux régionaux) */
  var top = L.filter(function (x) { return x.r.nt >= 100; }).sort(function (a, b) { return a.r.pct - b.r.pct; }).slice(0, 3);
  box.innerHTML =
    '<div class="rlc-band">' + [[T.tireursReg, 'tireurs aux régionaux'], [T.tireursCdf, 'tireurs au CDF'], [T.tirsReg, 'tirs aux régionaux'], [T.tirsCdf, 'tirs au CDF'], [T.clubsReg, 'clubs aux régionaux'], [T.clubsCdf, 'clubs au CDF'], [T.rlc, 'Ras le Cut']].map(function (x) { return '<div><b>' + nb(x[0]) + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>' +
    '<p class="rlc-top"><b>Les plus sélectifs :</b> ' + top.map(function (x) { return esc(x.e.d) + ' ' + esc(CATN[x.r.c] || x.r.n) + ' (' + nb(x.r.pct, 1) + ' % qualifiés sur ' + nb(x.r.nt) + ' tireurs, Ras le Cut ' + nb(x.r.rlc, x.dec) + ')'; }).join(' · ') + '.</p>' +
    '<div class="rlc-f">' +
      '<div class="rlc-row"><input id="rlc-q" type="search" placeholder="Rechercher : pistolet, S2, dames, SH1…" aria-label="Rechercher une épreuve ou une catégorie" autocomplete="off">' +
      '<label class="rlc-sc">Mon score <input id="rlc-score" type="number" inputmode="decimal" step="0.1" min="0" placeholder="ex. 545"></label></div><p class="rlc-aide">Entrez votre score aux régionaux : chaque épreuve dont l’échelle de points correspond indique si vous auriez été qualifié.</p>' +
      '<div class="rlc-grp"><span class="rlc-lab">Discipline</span>' + chips('rlc-fam', FAM, S.fam) + '</div>' +
      '<div class="rlc-grp"><span class="rlc-lab">Catégorie</span>' + chips('rlc-cat', CAT, S.cat) + '</div>' +
      '<div class="rlc-row rlc-acts"><span id="rlc-n"></span><span class="rlc-sp"></span><label class="rlc-tri">Trier <select id="rlc-tri"><option value="epreuve">par épreuve</option><option value="rlc">Ras le Cut, du plus haut</option><option value="pct">les plus sélectifs d’abord</option><option value="nt">le plus de tireurs</option></select></label><button type="button" class="rlc-chip" id="rlc-raz">Tout effacer</button></div>' +
    '</div><div id="rlc-res"></div>' +
    '<details class="rlc-lex"><summary>Comment lire ces chiffres ?</summary><ul>' +
      '<li><b>Ras le Cut</b> : le score du dernier tireur retenu après les régionaux, en application du quota. En dessous, on n’était pas qualifié d’office.</li>' +
      '<li><b>Quota</b> : le nombre de places au CDF fixé par la FFTir ; <b>quota suite régionaux</b> : les places réellement attribuées après les régionaux.</li>' +
      '<li><b>% qualifiés</b> : la part des tireurs des régionaux qui ont été retenus. Plus il est bas, plus la sélection était dure.</li>' +
      '<li><b>Dernier repêché</b> : après les désistements, la place et le score du dernier tireur finalement qualifié à la clôture des inscriptions.</li>' +
      '<li><b>Au CDF</b> : le nombre de tireurs présents et les scores maxi et mini réalisés au championnat.</li>' +
      '<li>Les points maxi et mini des régionaux sont ceux de toute la France, toutes ligues confondues.</li></ul>' +
      '<p>Document à caractère informatif, du ' + new Date(R.date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) + ' : les résultats officiels sont sur <a href="https://www.fftir.org/" target="_blank" rel="noopener">fftir.org</a>. © Daniel Guillot et Pascal Pietrantoni, logiciel Générateur de RasLeCut.</p></details>';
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
  rendre();
})();
