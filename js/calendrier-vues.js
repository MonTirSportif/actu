/* MonTirSportif – page Calendrier : filtres, vues (liste, mois, frise, disciplines, carte, tableau officiel) et abonnements.
   Données : js/calendrier-data.js. La liste par mois est déjà écrite dans la page (lisible sans JavaScript).
   Réglages dans l'adresse : ?vue=carte&disc=pistolet&type=cdf&q=…  ;  ?jour-test=AAAA-MM-JJ pour vérifier un autre jour. */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  if (!window.MTS_CAL || !$('cv-barre')) return;
  var M = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var JR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], JOUR = 864e5;
  var P = new URLSearchParams(location.search), z = function (x) { return ('0' + x).slice(-2); }, n = new Date();
  var AUJ = /^\d{4}-\d\d-\d\d$/.test(P.get('jour-test') || '') ? P.get('jour-test') : n.getFullYear() + '-' + z(n.getMonth() + 1) + '-' + z(n.getDate());
  var T = function (s) { return Date.parse(s + 'T00:00:00Z'); }, S = function (t) { return new Date(t).toISOString().slice(0, 10); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’‘']/g, ''); };
  var cap = function (s) { return s[0].toUpperCase() + s.slice(1); };
  var LX = window.MTS_LIEUX, DX = window.MTS_DISC, TX = window.MTS_TYPES;
  function dates(a, b) {
    var x = new Date(T(a)), y = new Date(T(b)), f = function (d) { var j = d.getUTCDate(); return JR[d.getUTCDay()] + ' ' + (j === 1 ? '1er' : j); };
    var fin = f(y) + ' ' + M[y.getUTCMonth()] + ' ' + y.getUTCFullYear();
    if (a === b) return fin;
    var an = x.getUTCFullYear() !== y.getUTCFullYear(), deb = f(x) + (an || x.getUTCMonth() !== y.getUTCMonth() ? ' ' + M[x.getUTCMonth()] : '') + (an ? ' ' + x.getUTCFullYear() : '');
    return T(b) - T(a) === JOUR ? deb + ' et ' + fin : 'du ' + deb + ' au ' + fin;
  }
  var E = window.MTS_CAL.map(function (e) {
    var o = { d: e[0], f: e[1], t: e[2], lieu: e[3], k: e[4], page: e[5].indexOf('#c-') < 0 ? e[5] : '', id: e[6], disc: e[7], fiche: e[8], ville: e[9], rep: e[10], det: e[11], fr: e[12] };
    var ms = '', t = new Date(T(o.d)); t.setUTCDate(1);
    for (; S(t.getTime()) <= o.f; t.setUTCMonth(t.getUTCMonth() + 1)) ms += ' ' + M[t.getUTCMonth()] + ' ' + t.getUTCFullYear();
    o.x = norm([o.t, o.lieu, TX[o.k], o.disc.map(function (c) { return DX[c]; }).join(' '), ms].join(' '));
    o.long = T(o.f) - T(o.d) > 45 * JOUR;
    return o;
  }).filter(function (e) { return e.f >= AUJ; });
  var ID = {}; E.forEach(function (e) { ID[e.id] = e; });

  /* ---------- filtres ---------- */
  var sd = $('cv-disc'), st = $('cv-type'), q = $('q'), vue = 'liste', V = {}, L = E;
  Object.keys(DX).forEach(function (c) {
    if (!E.some(function (e) { return e.disc.indexOf(c) >= 0; })) return;
    sd.add(new Option(DX[c], c)); $('ab-disc').add(new Option(DX[c], c));
  });
  st.add(new Option('En France, tous types', 'fr'));
  Object.keys(TX).forEach(function (k) { if (E.some(function (e) { return e.k === k; })) st.add(new Option(TX[k], k)); });
  function mots() { return norm(q.value.trim()).split(/\s+/).filter(Boolean); }
  function filtre() {
    var w = mots();
    L = E.filter(function (e) {
      return (!sd.value || e.disc.indexOf(sd.value) >= 0) && (!st.value || (st.value === 'fr' ? e.fr : e.k === st.value)) && w.every(function (m) { return e.x.indexOf(m) >= 0; });
    });
  }
  /* le tableau officiel n'a pas les mêmes lignes que les autres vues : même filtre, sur son propre texte */
  function officiel() {
    var w = mots(), nb = 0, m = {
      carabine: /carabine|clubs 10 m|clubs 25|ffsu/, pistolet: /pistolet|clubs 10 m|clubs 25|ffsu/, plateau: /skeet|fosse|plateau/, 'para-tir': /para ?tir/, arbalete: /arbalete/, 'cible-mobile': /cible mobile/,
      'ecoles-de-tir': /ecoles de tir|edt/, tar: /armes reglementaires/, tsv: /vitesse/, 'armes-anciennes': /armes anciennes/, 'bench-rest': /bench/, silhouettes: /silhouettes/ }[sd.value];
    document.querySelectorAll('#cal tbody tr').forEach(function (r) {
      var x = norm(r.textContent), ok = (!sd.value || (m && m.test(norm(r.querySelector('th').textContent)))) && w.every(function (y) { return x.indexOf(y) >= 0; });
      r.classList.toggle('hidden', !ok); if (ok) nb++;
    });
    return nb;
  }
  function maj() {
    filtre();
    var of = vue === 'officiel', nb = of ? officiel() : L.length;
    $('cv-type-l').hidden = of; $('cv-type-l').style.display = of ? 'none' : '';
    $('cv-nb').textContent = nb ? nb + (of ? (nb > 1 ? ' lignes' : ' ligne') : (nb > 1 ? ' compétitions à venir' : ' compétition à venir')) : 'Aucune compétition ne correspond à ces filtres.';
    $('cv-raz').hidden = !(sd.value || q.value || (st.value && !of));
    document.querySelectorAll('.cv-vues button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.vue === vue); });
    document.querySelectorAll('.cv-vue').forEach(function (d) { d.hidden = d.id !== 'v-' + vue; });
    if (V[vue]) V[vue]($('v-' + vue));
    var u = new URLSearchParams(), t = P.get('jour-test'); if (t) u.set('jour-test', t);
    if (vue !== 'liste') u.set('vue', vue); if (sd.value) u.set('disc', sd.value); if (st.value) u.set('type', st.value); if (q.value.trim()) u.set('q', q.value.trim());
    try { history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u : '') + location.hash); } catch (e) {}
  }

  /* ---------- éléments communs ---------- */
  var MODELES = {};
  document.querySelectorAll('#v-liste .cv-ev').forEach(function (li) {
    var e = ID[li.dataset.id]; if (!e) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ag-btn'; b.textContent = '📅'; b.title = 'Ajouter à mon agenda';
    b.setAttribute('aria-label', 'Ajouter à mon agenda : ' + e.t); b.setAttribute('aria-expanded', 'false'); li.appendChild(b); MODELES[e.id] = li;
  });
  function liste(X) {
    var u = document.createElement('ul'); u.className = 'cv-l';
    X.forEach(function (e) { var c = MODELES[e.id]; if (c) { c = c.cloneNode(true); c.removeAttribute('id'); c.hidden = false; c.style.display = ''; u.appendChild(c); } });
    return u;
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('.cv-ev .ag-btn'); if (!b || !window.MTS_AG) return;
    ev.stopPropagation(); window.MTS_AG.menu(b, ag(ID[b.closest('.cv-ev').dataset.id]));
  }, true);
  function ag(e) { return { t: e.t, lieu: e.lieu, a: e.d.replace(/-/g, ''), b: S(T(e.f) + JOUR).replace(/-/g, ''), id: e.id, desc: 'Dates prévisionnelles, à vérifier sur ' + (e.fiche ? 'https://www.fftir.org/competitions/' + e.fiche : 'https://www.fftir.org/les-calendriers/') }; }
  var dlg = document.createElement('dialog'); dlg.className = 'cv-dlg'; dlg.setAttribute('aria-labelledby', 'cv-dt'); document.querySelector('main').appendChild(dlg);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  function detail(e) {
    var x = ag(e);
    dlg.innerHTML = '<h2 id="cv-dt">' + esc(e.t) + '</h2><p><b>' + esc(cap(dates(e.d, e.f))) + '</b>' + (e.lieu ? '<br>' + esc(e.lieu) : '') + '</p><p class="cv-t"><span class="cv-b"><span class="cv-k k-' + e.k + '">' + TX[e.k] + '</span>' +
      (e.rep ? '<span class="cv-new">' + esc(e.rep + (e.det ? ' (' + e.det + ')' : '')) + '</span>' : '') + '<span>' + esc(e.disc.map(function (c) { return DX[c]; }).join(', ')) + '</span></span></p>' +
      (e.page ? '<p><a href="' + esc(e.page) + '">Notre page sur cette compétition</a></p>' : '') + (e.fiche ? '<p><a href="https://www.fftir.org/competitions/' + esc(e.fiche) + '/">Fiche de la FFTir (site externe)</a></p>' : '') +
      '<div class="cv-abb"><a class="dl-btn" target="_blank" rel="noopener" href="' + esc(window.MTS_AG.google(x)) + '">Google Agenda ↗</a><button type="button" class="dl-btn">Fichier .ics</button><button type="button" class="cv-sec">Fermer</button></div>';
    var b = dlg.querySelectorAll('button'); b[0].onclick = function () { window.MTS_AG.fichier(x); }; b[1].onclick = function () { dlg.close(); };
    dlg.showModal();
  }
  document.addEventListener('click', function (ev) { var b = ev.target.closest('[data-det]'); if (b) detail(ID[b.dataset.det]); });
  function legende(X) {
    return '<ul class="cv-leg" aria-label="Couleurs">' + Object.keys(TX).filter(function (k) { return X.some(function (e) { return e.k === k; }); }).map(function (k) { return '<li class="cv-k k-' + k + '">' + TX[k] + '</li>'; }).join('') + '</ul>';
  }

  /* ---------- liste ---------- */
  V.liste = function (d) {
    var ok = {}; L.forEach(function (e) { ok[e.id] = 1; });
    d.querySelectorAll('.cv-ev').forEach(function (li) { li.style.display = ok[li.dataset.id] ? '' : 'none'; });
    d.querySelectorAll('.cv-mois').forEach(function (s) { s.hidden = ![].some.call(s.querySelectorAll('.cv-ev'), function (li) { return !li.style.display; }); s.style.display = s.hidden ? 'none' : ''; });
  };

  /* ---------- mois ---------- */
  var mois = AUJ.slice(0, 7), jour = '';
  function decale(m, k) { var d = new Date(T(m + '-01')); d.setUTCMonth(d.getUTCMonth() + k); return S(d.getTime()).slice(0, 7); }
  V.mois = function (d) {
    var max = E.reduce(function (a, e) { return e.f > a ? e.f : a; }, AUJ).slice(0, 7), min = AUJ.slice(0, 7);
    var X = L.filter(function (e) { return !e.long; }), longs = L.filter(function (e) { return e.long && e.d.slice(0, 7) <= mois && e.f.slice(0, 7) >= mois; });
    var t = T(mois + '-01'), deb = t - ((new Date(t).getUTCDay() + 6) % 7) * JOUR, h = '';
    for (var s = deb; S(s).slice(0, 7) <= mois; s += 7 * JOUR) {
      var j = '', pris = [], bars = '';
      for (var i = 0; i < 7; i++) {
        var x = S(s + i * JOUR), nb = X.filter(function (e) { return e.d <= x && e.f >= x; }).length, we = i > 4;
        var libre = we && x >= AUJ && x.slice(0, 7) === mois && !X.some(function (e) { return e.d <= S(s + 6 * JOUR) && e.f >= S(s + 5 * JOUR); });
        j += '<button type="button" class="cv-jr' + (x.slice(0, 7) !== mois ? ' hors' : '') + (x === AUJ ? ' auj' : '') + '" style="grid-column:' + (i + 1) + '" data-jour="' + x + '" aria-pressed="' + (x === jour) + '" aria-label="' + dates(x, x) + ', ' + (nb ? nb + ' compétition' + (nb > 1 ? 's' : '') : libre ? 'week-end libre' : 'aucune compétition') + '"><b>' + +x.slice(8) + '</b>' + (libre ? '<small>libre</small>' : '') + '</button>';
      }
      X.filter(function (e) { return T(e.d) <= s + 6 * JOUR && T(e.f) >= s; }).forEach(function (e) {
        var a = Math.max(0, (T(e.d) - s) / JOUR), b = Math.min(6, (T(e.f) - s) / JOUR), l = 0;
        while ((pris[l] || []).some(function (p) { return a <= p[1] && b >= p[0]; })) l++;
        (pris[l] = pris[l] || []).push([a, b]);
        bars += '<button type="button" tabindex="-1" class="cv-bar k-' + e.k + '" style="grid-column:' + (a + 1) + '/' + (b + 2) + ';grid-row:' + (l + 2) + '" data-det="' + e.id + '" title="' + esc(e.t) + '">' + esc(e.t) + '</button>';
      });
      h += '<div class="cv-sem">' + j + bars + '</div>';
    }
    d.innerHTML = '<div class="cv-nav"><button type="button" data-pas="-1" aria-label="Mois précédent"' + (mois <= min ? ' disabled' : '') + '>‹</button><h3 aria-live="polite">' + cap(M[+mois.slice(5) - 1]) + ' ' + mois.slice(0, 4) + '</h3><button type="button" data-pas="1" aria-label="Mois suivant"' + (mois >= max ? ' disabled' : '') + '>›</button></div>' +
      '<div class="cv-gr"><div class="cv-sem tete" aria-hidden="true">' + ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'].map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' + h + '</div>' + legende(X) +
      '<p class="note">« Libre » : aucune compétition ce week-end avec les filtres choisis. Pour ne tenir compte que de la France, choisissez « En France, tous types ».' + (longs.length ? ' Hors grille, tout le mois : ' + longs.map(function (e) { return esc(e.t); }).join(', ') + '.' : '') + '</p><div class="cv-sel"></div>';
    var dj = d.querySelector('.cv-sel'), dans = L.filter(function (e) { return jour ? e.d <= jour && e.f >= jour : e.d.slice(0, 7) <= mois && e.f.slice(0, 7) >= mois; });
    dj.innerHTML = '<h3>' + (jour ? cap(dates(jour, jour)) : 'Le détail du mois') + '</h3>' + (dans.length ? '' : '<p class="cv-vide">Aucune compétition.</p>'); dj.appendChild(liste(dans));
    d.querySelectorAll('[data-pas]').forEach(function (b) { b.onclick = function () { mois = decale(mois, +b.dataset.pas); jour = ''; maj(); var c = d.querySelector('[data-pas="' + b.dataset.pas + '"]'); (c.disabled ? d.querySelector('[data-pas]:not(:disabled)') : c).focus(); }; });
    d.querySelectorAll('[data-jour]').forEach(function (b) { b.onclick = function () { jour = jour === b.dataset.jour ? '' : b.dataset.jour; var k = b.dataset.jour; if (k.slice(0, 7) !== mois && k.slice(0, 7) >= min && k.slice(0, 7) <= max) mois = k.slice(0, 7); maj(); var c = d.querySelector('[data-jour="' + k + '"]'); if (c) c.focus({ preventScroll: true }); }; });
  };

  /* ---------- frise ---------- */
  V.frise = function (d) {
    if (!L.length) { d.innerHTML = ''; return; }
    var a = T(AUJ.slice(0, 7) + '-01'), fin = E.reduce(function (x, e) { return e.f > x ? e.f : x; }, AUJ).slice(0, 7), b = T(decale(fin, 1) + '-01'), pc = function (t) { return (Math.max(0, Math.min(1, (t - a) / (b - a))) * 100).toFixed(2); };
    var tr = '', ms = '';
    for (var m = AUJ.slice(0, 7); m <= fin; m = decale(m, 1)) { tr += '<div class="cv-ft" style="left:' + pc(T(m + '-01')) + '%"></div>'; ms += '<span style="left:' + pc(T(m + '-01')) + '%">' + M[+m.slice(5) - 1].replace(/^(janv|sept|oct|nov|déc|juil|févr).*/, '$1.') + (m.slice(5) === '01' || m === AUJ.slice(0, 7) ? ' ' + m.slice(0, 4) : '') + '</span>'; }
    d.innerHTML = '<p>Toute la saison d’un coup d’œil : les barres l’une sous l’autre montrent les compétitions qui se chevauchent. Touchez une ligne pour le détail ; sur téléphone, faites glisser la frise vers la gauche.</p>' + legende(L) + '<div class="cv-fr" tabindex="0" role="group" aria-label="Frise de la saison"><div class="cv-fi">' + tr + '<div class="cv-ft auj" style="left:' + pc(T(AUJ)) + '%"></div><div class="cv-fm" aria-hidden="true">' + ms + '</div>' +
      L.map(function (e) {
        var g = +pc(T(e.d)), f = +pc(T(e.f) + JOUR), dr = g > 62;
        return '<button type="button" class="cv-fl" data-det="' + e.id + '" aria-label="' + esc(e.t + ', ' + dates(e.d, e.f) + ', ' + TX[e.k]) + '"><i class="k-' + e.k + '" style="left:' + g + '%;width:max(8px,' + (f - g).toFixed(2) + '%)"></i><span style="' + (dr ? 'right:calc(' + (100 - g).toFixed(2) + '% + 6px)' : 'left:calc(max(' + f + '%,' + g + '% + 8px) + 6px)') + '">' + esc(e.t) + '</span></button>';
      }).join('') + '</div></div>';
  };

  /* ---------- disciplines ---------- */
  V.disciplines = function (d) {
    var ouv = {}; d.querySelectorAll('details[open]').forEach(function (x) { ouv[x.dataset.c] = 1; }); d.innerHTML = '';
    Object.keys(DX).forEach(function (c) {
      if (sd.value && sd.value !== c) return;
      var X = L.filter(function (e) { return e.disc.indexOf(c) >= 0; }); if (!X.length) return;
      var p = X.filter(function (e) { return e.d >= AUJ; })[0] || X[0], x = document.createElement('details'); x.className = 'cv-di'; x.dataset.c = c;
      x.innerHTML = '<summary><b>' + esc(DX[c]) + '</b><small>' + X.length + ' compétition' + (X.length > 1 ? 's' : '') + ' · prochaine : ' + esc(p.t) + ', ' + dates(p.d, p.f) + '</small></summary><div><p><a href="#abonnement" data-abo="' + c + '">S’abonner à cette discipline</a></p></div>';
      var fait = 0, rempli = function () { if (x.open && !fait) { fait = 1; x.lastChild.appendChild(liste(X)); } };
      x.addEventListener('toggle', rempli); d.appendChild(x); if (ouv[c] || sd.value) { x.open = true; rempli(); }
    });
    d.querySelectorAll('[data-abo]').forEach(function (a) { a.addEventListener('click', function () { $('ab-disc').value = a.dataset.abo; abo(); }); });
  };

  /* ---------- carte ---------- */
  var zone = 'france', ou = null, chargement;
  function fond(cb) {
    if (window.MTS_CARTES) return cb();
    if (chargement) return; chargement = 1;
    var s = document.createElement('script'), v = document.querySelector('script[data-cartes]'); s.src = v ? v.dataset.cartes : 'js/calendrier-cartes.js';
    s.onload = cb; s.onerror = function () { chargement = 0; $('v-carte').innerHTML = '<p class="cv-vide">La carte n’a pas pu être chargée. Vérifiez votre connexion, puis touchez de nouveau « Carte ».</p>'; }; document.head.appendChild(s);
  }
  V.carte = function (d) {
    if (!window.MTS_CARTES) { d.innerHTML = '<p>Chargement de la carte…</p>'; fond(function () { if (vue === 'carte') maj(); }); return; }
    var C = window.MTS_CARTES[zone], par = {};
    var xy = function (v) { var r = Math.PI / 180, x = (LX[v][3] - C.x0) * C.k * r, y = C.y0 - C.k * Math.log(Math.tan(Math.PI / 4 + LX[v][2] * r / 2)); return [x / C.w * 100, y / C.h * 100]; };
    L.forEach(function (e) { if (e.ville && LX[e.ville]) (par[e.ville] = par[e.ville] || []).push(e); });
    var sur = [], hors = [];
    Object.keys(par).sort(function (a, b) { return par[b].length - par[a].length || a.localeCompare(b, 'fr'); }).forEach(function (v) { var p = xy(v); (p[0] > 1 && p[0] < 99 && p[1] > 1 && p[1] < 99 && (zone !== 'france' || LX[v][1] === 'fr') ? sur : hors).push({ v: v, x: p[0], y: p[1], n: par[v].length }); });
    d.innerHTML = '<div class="cv-ong" role="group" aria-label="Zone de la carte">' + [['france', 'France'], ['europe', 'Europe'], ['monde', 'Monde']].map(function (z) { return '<button type="button" data-zone="' + z[0] + '" aria-pressed="' + (z[0] === zone) + '">' + z[1] + '</button>'; }).join('') + '</div>' +
      '<div class="cv-ct"><svg viewBox="0 0 ' + C.w + ' ' + C.h + '" width="' + C.w + '" height="' + C.h + '" aria-hidden="true"><path class="t" d="' + C.terre + '"/><path class="f" d="' + C.france + '"/></svg></div>';
    var ct = d.querySelector('.cv-ct'), W = ct.clientWidth || 340, H = W * C.h / C.w, G = [], pris = [];
    sur.forEach(function (p) { /* points trop proches pour le doigt : regroupés */
      var g = G.filter(function (g) { return Math.hypot((g.x - p.x) * W / 100, (g.y - p.y) * H / 100) < 27; })[0];
      if (g) { g.v.push(p.v); g.n += p.n; } else G.push({ v: [p.v], x: p.x, y: p.y, n: p.n });
    });
    var court = function (v) { return LX[v][0].replace(/ \(.*| *,.*/, ''); };
    G.forEach(function (g) { pris.push([g.x * W / 100 - 15, g.y * H / 100 - 15, 30, 30]); });
    G.forEach(function (g) {
      var nom = g.v.map(court).join(', '), b = document.createElement('button'), sel = ou && g.v.indexOf(ou[0]) >= 0 && ou.length === g.v.length;
      b.type = 'button'; b.className = 'cv-pt'; b.style.left = g.x + '%'; b.style.top = g.y + '%'; b.title = nom; b.setAttribute('aria-pressed', !!sel);
      b.setAttribute('aria-label', nom + ' : ' + g.n + ' compétition' + (g.n > 1 ? 's' : '')); b.innerHTML = '<b>' + g.n + '</b>'; b.onclick = function () { choix(g.v); }; ct.appendChild(b);
      var s = document.createElement('span'); s.className = 'cv-lb'; s.setAttribute('aria-hidden', 'true'); s.textContent = court(g.v[0]) + (g.v.length > 1 ? ' + ' + (g.v.length - 1) : ''); ct.appendChild(s);
      var w = s.offsetWidth, h = s.offsetHeight, X = g.x * W / 100, Y = g.y * H / 100;
      var pl = [[X + 17, Y - h / 2], [X - 17 - w, Y - h / 2], [X - w / 2, Y - 18 - h], [X - w / 2, Y + 18]].filter(function (p) { return p[0] > 2 && p[0] + w < W - 2 && p[1] > 2 && p[1] + h < H - 2 && !pris.some(function (r) { return p[0] < r[0] + r[2] && p[0] + w > r[0] && p[1] < r[1] + r[3] && p[1] + h > r[1]; }); })[0];
      if (pl) { s.style.left = pl[0] + 'px'; s.style.top = pl[1] + 'px'; pris.push([pl[0], pl[1], w, h]); } else s.remove();
    });
    var sans = L.filter(function (e) { return !e.ville; }), x = document.createElement('div');
    x.innerHTML = '<p>Touchez un point ou une ville pour voir ses compétitions.</p><ul class="cv-villes">' + sur.map(function (p) { return '<li><button type="button" data-ville="' + esc(p.v) + '" aria-pressed="' + !!(ou && ou.length === 1 && ou[0] === p.v) + '">' + esc(LX[p.v][0]) + ' · ' + p.n + '</button></li>'; }).join('') + '</ul>' +
      (hors.length && zone !== 'monde' ? '<p class="note">Hors de cette carte : ' + hors.map(function (p) { return esc(LX[p.v][0]); }).join(', ') + '.</p>' : '') + '<div class="cv-sel" tabindex="-1"></div>' + (sans.length ? '<div class="cv-sans"><h3>Sans lieu précis</h3></div>' : '');
    d.appendChild(x); if (sans.length) x.querySelector('.cv-sans').appendChild(liste(sans));
    var montre = ou && [].concat.apply([], ou.map(function (v) { return par[v] || []; })).sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    if (montre && montre.length) { var r = x.querySelector('.cv-sel'); r.innerHTML = '<h3>' + esc(ou.map(function (v) { return LX[v][0]; }).join(', ')) + '</h3>'; r.appendChild(liste(montre)); }
    function choix(v) { ou = v; maj(); var r = d.querySelector('.cv-sel'); r.focus({ preventScroll: true }); r.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    d.querySelectorAll('[data-ville]').forEach(function (b) { b.onclick = function () { choix([b.dataset.ville]); }; });
    d.querySelectorAll('[data-zone]').forEach(function (b) { b.onclick = function () { zone = b.dataset.zone; ou = null; maj(); d.querySelector('[data-zone="' + zone + '"]').focus(); }; });
  };
  var lw = innerWidth, tm; addEventListener('resize', function () { if (innerWidth === lw) return; lw = innerWidth; clearTimeout(tm); tm = setTimeout(function () { if (vue === 'carte') maj(); }, 200); });

  /* ---------- abonnement ---------- */
  function abo() {
    var c = $('ab-disc').value, cdf = c === 'championnats-de-france', inter = $('ab-inter');
    inter.disabled = cdf;
    var u = 'actu.montirsportif.com/agenda/' + c + (cdf || inter.checked ? '' : '-france') + '.ics';
    var nb = E.filter(function (e) { return !e.long && (cdf ? e.k === 'cdf' : (inter.checked || e.fr) && (c === 'toutes' || e.disc.indexOf(c) >= 0)); }).length;
    $('ab-webcal').href = 'webcal://' + u; $('ab-google').href = 'https://calendar.google.com/calendar/render?cid=' + encodeURIComponent('webcal://' + u); $('ab-copier').dataset.u = 'https://' + u;
    $('ab-info').textContent = nb + (nb > 1 ? ' compétitions' : ' compétition') + ' dans cet abonnement aujourd’hui.';
  }
  $('ab-disc').addEventListener('change', abo); $('ab-inter').addEventListener('change', abo);
  $('ab-copier').addEventListener('click', function () {
    var u = this.dataset.u, ko = function () { $('ab-info').textContent = 'Adresse à copier : ' + u; };
    if (!navigator.clipboard) return ko();
    navigator.clipboard.writeText(u).then(function () { $('ab-info').textContent = 'Adresse copiée : ' + u; }, ko);
  });

  /* ---------- démarrage ---------- */
  document.querySelectorAll('.cv-vues button').forEach(function (b) { b.addEventListener('click', function () { vue = b.dataset.vue; ou = null; maj(); }); });
  sd.addEventListener('change', function () { ou = null; if ([].some.call($('ab-disc').options, function (o) { return o.value === sd.value; })) { $('ab-disc').value = sd.value; abo(); } maj(); });
  st.addEventListener('change', function () { ou = null; maj(); }); q.addEventListener('input', function () { ou = null; maj(); });
  $('cv-raz').addEventListener('click', function () { sd.value = st.value = q.value = ''; ou = null; maj(); sd.focus(); });
  if (P.get('disc')) { sd.value = P.get('disc'); if (sd.selectedIndex < 0) sd.value = ''; } if (P.get('type')) { st.value = P.get('type'); if (st.selectedIndex < 0) st.value = ''; } q.value = P.get('q') || '';
  if ($('v-' + P.get('vue'))) vue = P.get('vue');
  $('cv-barre').classList.remove('cv-off'); if (sd.value) $('ab-disc').value = sd.value; abo(); maj();
  if (/^#c-/.test(location.hash) && $(location.hash.slice(1))) $(location.hash.slice(1)).scrollIntoView();
})();
