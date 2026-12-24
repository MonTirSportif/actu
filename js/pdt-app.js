/* MonTirSportif – Plan de tir : recherche multicritères (tout se passe dans le navigateur, rien n'est envoyé) */
(function () {
  var root = document.getElementById('pdt-app');
  if (!root || !window.PDT_CDF10) return;
  /* nid : ancien numéro d'une série renumérotée par la FFTir, gardé dans l'identifiant pour ne pas perdre les « Mes séries » déjà enregistrées */
  var D = window.PDT_CDF10, ITEMS = D.items.map(function (x, i) { x.id = x.date + '-' + x.debut + '-' + (x.nid || x.n || '') + '-' + i; return x; });
  var COL = { 'Pistolet 10 m': '#e0601f', 'Pistolet vitesse 10 m': '#12938a', 'Pistolet standard 10 m': '#2c6fb7', 'Carabine 10 m': '#3d8f2a',
    'Arbalète field 18 m': '#b0389a', 'Arbalète match 10 m': '#7656d6', 'Cible mobile 10 m': '#8a5f00', 'Cérémonie': '#5a6676' };
  /* pictogrammes FFTir des disciplines (pastille de couleur pour les cérémonies) */
  var PIC = { 'Pistolet 10 m': 'picto-pistolet-fftir.png', 'Pistolet vitesse 10 m': 'picto-pistolet-fftir.png', 'Pistolet standard 10 m': 'picto-pistolet-fftir.png',
    'Carabine 10 m': 'picto-carabine-fftir.png', 'Cible mobile 10 m': 'picto-carabine-fftir.png',
    'Arbalète field 18 m': 'picto-arbalete-fftir.png', 'Arbalète match 10 m': 'picto-arbalete-fftir.png' };
  function pic(d, cls) { return PIC[d] ? '<img class="' + cls + '" src="img/' + PIC[d] + '" alt="" width="20" height="20">' : '<i class="' + cls + ' pdt-dot" style="background:' + (COL[d] || '#5a6676') + '"></i>'; }
  var CAT = { S1: 'Seniors 1', S2: 'Seniors 2', S3: 'Seniors 3', D1: 'Dames 1', D2: 'Dames 2', D3: 'Dames 3', CG: 'Cadets garçons', CF: 'Cadettes',
    JG: 'Juniors garçons', JF: 'Juniors filles', Jeunes: 'Jeunes (match mixte)', S: 'Seniors (match mixte)', D: 'Dames (match mixte)',
    P1: 'Para tir P1', P2: 'Para tir P2', P5: 'Para tir P5', R1: 'Para tir R1', R2: 'Para tir R2', R3: 'Para tir R3', R4: 'Para tir R4', R5: 'Para tir R5',
    'VI-P': 'Déficients visuels VI-P', 'VI-S': 'Déficients visuels VI-S' };
  var CAT_ORDER = ['S1', 'S2', 'S3', 'D1', 'D2', 'D3', 'JG', 'JF', 'CG', 'CF', 'S', 'D', 'Jeunes', 'P1', 'P2', 'P5', 'R1', 'R2', 'R3', 'R4', 'R5', 'VI-P', 'VI-S', 'VA-S', 'VA-D', 'F5', 'F6', 'F7', 'CLF'];
  var DAYS = uniq(ITEMS.map(function (x) { return x.date + '|' + x.jour; }));
  /* « Aujourd'hui » et « Demain » : date du jour à Paris (?jour-test=AAAA-MM-JJ pour vérifier l'affichage) */
  function isoParis(d) { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); } catch (e) { return d.toISOString().slice(0, 10); } }
  var TEST = (location.search.match(/[?&]jour-test=(\d{4}-\d{2}-\d{2})/) || [])[1];
  var TODAY = TEST || isoParis(new Date());
  var TOMO = (function () { var d = new Date(TODAY + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); })();
  function dayOf(iso) { return DAYS.filter(function (v) { return v.split('|')[0] === iso; })[0] || ''; }
  var QUICK = [[dayOf(TODAY), 'Aujourd’hui'], [dayOf(TOMO), 'Demain']].filter(function (q) { return q[0]; });
  var DISC = Object.keys(COL).filter(function (d) { return ITEMS.some(function (x) { return x.disc === d; }); });
  var TYPES = ['Match', 'Finale', 'Entraînement', 'Cérémonie', 'Podium'];
  var EPS = uniq(ITEMS.map(function (x) { return x.ep; }).filter(Boolean));
  var LIEUX = uniq(ITEMS.map(function (x) { return x.lieu; }));
  var CATS = CAT_ORDER.filter(function (c) { return ITEMS.some(function (x) { return x.cat.indexOf(c) >= 0; }); });
  var SLOTS = [['matin', 'Matin', 0, 720], ['apm', 'Après-midi', 720, 1080], ['soir', 'Soir', 1080, 1440]];
  var FK = 'mts-pdt-cdf10-2027';
  var fav = load();
  /* ---------- tireurs qualifiés (listes FFTir, si publiées) ---------- */
  var TR = (window.PDT_TIREURS && window.PDT_TIREURS.items) || [];
  var PERS = [], PK = {};
  TR.forEach(function (t) {
    var k = t.nom + '|' + t.club;
    if (!PK[k]) { PK[k] = { k: k, nom: t.nom, club: t.club, dpt: t.dpt, ins: [] }; PERS.push(PK[k]); }
    var cands = ITEMS.filter(function (x) { return x.n === t.s && x.type === 'Match'; });
    t.item = cands.filter(function (x) { return x.cat.indexOf(t.c) >= 0; })[0] || cands[0] || null;
    PK[k].ins.push(t);
  });
  var TK = 'mts-pdt-cdf10-2027-tireurs';
  var favP = loadP();
  function loadP() { try { return JSON.parse(localStorage.getItem(TK) || '[]').filter(function (k) { return PK[k]; }); } catch (e) { return []; } }
  function saveP() { try { localStorage.setItem(TK, JSON.stringify(favP)); } catch (e) {} marquer(); }
  function persItems(list) { var o = []; list.forEach(function (pp) { pp.ins.forEach(function (t) { if (t.item && o.indexOf(t.item) < 0) o.push(t.item); }); }); return o; }
  function favPers() { return favP.map(function (k) { return PK[k]; }).filter(Boolean); }
  function pActive() { return norm(st.p).length >= 2 || !!st.pc || !!st.pd; }
  function persMatch() {
    if (!pActive()) return [];
    var w = norm(st.p).length >= 2 ? norm(st.p).split(/\s+/).filter(Boolean) : [];
    return PERS.filter(function (pp) {
      if (st.pc && pp.club !== st.pc) return false;
      if (st.pd && pp.dpt !== st.pd) return false;
      var h = norm(pp.nom + ' ' + pp.club); return w.every(function (x) { return h.indexOf(x) >= 0; });
    });
  }
  var CLUBS = uniq(PERS.map(function (pp) { return pp.club; })).sort(function (a, b) { return a.localeCompare(b, 'fr'); });
  var DPTS = uniq(PERS.map(function (pp) { return pp.dpt; })).sort();
  function shortEp(t) { return t.el.replace(' mètres', ' m') + ' ' + t.c; }
  var st = { q: '', p: '', pc: '', pd: '', j: [], d: [], t: [], e: '', c: '', l: '', h: [], f: false };
  var sharedP = null; /* tireurs reçus par un lien */
  var BYI = {}; TR.forEach(function (t) { if (t.item) (BYI[t.item.id] = BYI[t.item.id] || []).push(t); });
  Object.keys(BYI).forEach(function (k) { BYI[k].sort(function (a, b) { return +a.p - +b.p; }); });
  var openL = []; /* séries dont la liste des tireurs est dépliée */
  var shared = null; /* séries reçues par un lien « Partager mes séries » */

  function uniq(a) { var o = []; a.forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); return o; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function mins(h) { var p = h.split('h'); return +p[0] * 60 + +p[1]; }
  var INSTALL = 25; /* minutes d'installation, préparation et essais avant le 1er coup de match */
  function inst(x) { if (x.type !== 'Match') return ''; var m = mins(x.debut) - INSTALL; return ('0' + Math.floor(m / 60)).slice(-2) + 'h' + ('0' + m % 60).slice(-2); }
  function load() { try { return JSON.parse(localStorage.getItem(FK) || '[]'); } catch (e) { return []; } }
  function save() { try { localStorage.setItem(FK, JSON.stringify(fav)); } catch (e) {} marquer(); }
  function catLabel(c) { return CAT[c] ? c + ' – ' + CAT[c] : c; }

  /* ---------- interface ---------- */
  function shareBox(scope, label) {
    return '<span class="share-wrap pdt-fsw" data-scope="' + scope + '"><button type="button" class="share-btn pdt-sbtn" aria-haspopup="true" aria-expanded="false" title="Partager, imprimer ou ajouter à l’agenda">' + SVG.share + label + '</button>' +
      '<div class="share-menu pdt-smenu" role="menu" hidden>' +
      '<button type="button" role="menuitem" data-a="print"><i>' + SVG.print + '</i>Imprimer / PDF</button>' +
      '<div class="pdt-msep">Ajouter à mon agenda</div>' + calItems(false).replace(/data-cal="/g, 'data-a="cal-') +
      '<div class="pdt-msep">Partager</div>' +
      (navigator.share ? '<button type="button" role="menuitem" data-a="device"><i>' + SVG.device + '</i>Partager via l’appareil…</button>' : '') +
      '<button type="button" role="menuitem" data-a="mail"><i>' + SVG.mail + '</i>E-mail</button>' +
      '<button type="button" role="menuitem" data-a="wa"><i><b class="share-badge" style="background:#25d366">W</b></i>WhatsApp</button>' +
      '<button type="button" role="menuitem" data-a="sms"><i>' + SVG.sms + '</i>SMS</button>' +
      '<button type="button" role="menuitem" data-a="copy"><i>' + SVG.copy + '</i>Copier le lien</button>' +
      '<div class="share-ok" hidden>Lien copié ✓</div></div></span>';
  }
  function svg(p) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; }
  var SVG = {
    share: svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/><line x1="15.4" y1="6.5" x2="8.6" y2="10.5"/>'),
    print: svg('<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>'),
    cal: svg('<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>'),
    device: svg('<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>'),
    mail: svg('<rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,6 12,13 2,6"/>'),
    sms: svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'),
    copy: svg('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>')
  };
  function chips(name, list, lab) {
    return '<div class="pdt-chips" role="group" aria-label="' + esc(name) + '">' + list.map(function (v, i) {
      var l = lab ? lab(v, i) : v;
      return '<button type="button" class="pdt-chip" data-k="' + name + '" data-v="' + esc(v) + '" aria-pressed="false">' + l + '</button>';
    }).join('') + '</div>';
  }
  function quickChips() {
    if (!QUICK.length) return '';
    return '<div class="pdt-grp pdt-qgrp"><span class="pdt-lab">Sur place</span><div class="pdt-chips" role="group" aria-label="Raccourcis">' + QUICK.map(function (q) {
      return '<button type="button" class="pdt-chip pdt-quick" data-k="j" data-v="' + esc(q[0]) + '" data-quick="1" aria-pressed="false"><b>' + q[1] + '</b> · ' + esc(q[0].split('|')[1]) + '</button>';
    }).join('') + '</div></div>';
  }
  root.innerHTML =
    '<div class="pdt-filters"><h3 class="pdt-title">Recherche multicritère</h3>' +
    '<div class="pdt-row"><input type="search" id="pdt-q" placeholder="N° de série, catégorie (S1, JF…), finale…" aria-label="Rechercher dans le plan de tir">' +
    '<button type="button" class="pdt-fav-toggle" id="pdt-f" aria-pressed="false">★ Mes séries <span id="pdt-fn"></span></button></div>' +
    '<div class="pdt-row pdt-favbar" id="pdt-favbar" hidden><span>★ <b id="pdt-fn2"></b></span><span class="pdt-sp"></span>' +
    shareBox('fav', 'Partager mes séries') + '<small class="pdt-sync" id="pdt-sync" aria-live="polite"></small></div>' +
    '<div class="pdt-shared" id="pdt-shared" hidden></div>' +
    '<div class="pdt-grp pdt-tgrp"><span class="pdt-lab">Tireurs qualifiés</span>' + (PERS.length ? '' : '<small class="pdt-soon">listes à venir</small>') + '</div>' +
    '<div class="pdt-sel pdt-tsel">' +
    '<label>Nom du tireur<input type="search" id="pdt-p" class="pdt-pin" placeholder="' + (PERS.length ? 'Nom ou prénom' : 'Listes à venir') + '"' + (PERS.length ? '' : ' disabled title="Disponible dès la publication des listes de tireurs qualifiés par la FFTir"') + '></label>' +
    '<label>Club<select id="pdt-pc"' + (PERS.length ? '' : ' disabled title="Disponible dès la publication des listes de tireurs qualifiés par la FFTir"') + '><option value="">Tous</option>' + CLUBS.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
    '<label>Département<select id="pdt-pd"' + (PERS.length ? '' : ' disabled title="Disponible dès la publication des listes de tireurs qualifiés par la FFTir"') + '><option value="">Tous</option>' + DPTS.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
    '</div>' + (PERS.length ? '<div id="pdt-plist" class="pdt-plist" hidden></div>' : '') +
    quickChips() +
    '<div class="pdt-grp"><span class="pdt-lab">Jour</span>' + chips('j', DAYS, function (v) { return esc(v.split('|')[1]); }) + '</div>' +
    '<div class="pdt-grp"><span class="pdt-lab">Discipline</span>' + chips('d', DISC, function (v) { return pic(v, 'pdt-pic') + esc(v); }) + '</div>' +
    (EPS.indexOf("Championnat d'Europe") >= 0 ? '<div class="pdt-grp pdt-eugrp"><span class="pdt-lab">À voir aussi</span><div class="pdt-chips"><button type="button" class="pdt-btn pdt-eu" id="pdt-eu" aria-pressed="false" title="Afficher uniquement les créneaux du Championnat d’Europe d’arbalète field">🇪🇺 Championnat d’Europe d’arbalète</button></div></div>' : '') +
    '<div class="pdt-grp"><span class="pdt-lab">Type</span>' + chips('t', TYPES) + '</div>' +
    '<div class="pdt-grp"><span class="pdt-lab">Moment</span>' + chips('h', SLOTS.map(function (s) { return s[0]; }), function (v, i) { return SLOTS[i][1]; }) + '</div>' +
    '<div class="pdt-sel">' +
    '<label>Catégorie<select id="pdt-c"><option value="">Toutes</option>' + CATS.map(function (c) { return '<option value="' + esc(c) + '">' + esc(catLabel(c)) + '</option>'; }).join('') + '</select></label>' +
    '<label>Épreuve<select id="pdt-e"><option value="">Toutes</option>' + EPS.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
    '<label>Pas de tir<select id="pdt-l"><option value="">Tous</option>' + LIEUX.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
    '</div>' +
    '<div class="pdt-row pdt-acts"><span id="pdt-count" aria-live="polite"></span><span class="pdt-sp"></span>' +
    '<span class="share-wrap pdt-cw"><button type="button" class="pdt-btn" id="pdt-ics" aria-haspopup="true" aria-expanded="false" title="Ajouter les créneaux affichés à votre agenda">📅 Agenda ▾</button>' +
    '<div class="share-menu pdt-cmenu" id="pdt-cmenu" role="menu" hidden>' + calItems(false) + '</div></span>' +
    '<button type="button" class="pdt-btn" id="pdt-link" title="Copier le lien de cette recherche">🔗 Lien de la recherche</button>' +
    '<button type="button" class="pdt-btn" id="pdt-reset">Tout effacer</button></div>' +
    '</div><div id="pdt-res"></div>';

  var $ = function (id) { return document.getElementById(id); };
  root.addEventListener('click', function (e) {
    var b = e.target.closest('.pdt-chip');
    if (b && b.dataset.quick) { st.j = (st.j.length === 1 && st.j[0] === b.dataset.v) ? [] : [b.dataset.v]; render(); return; }
    if (b) { var k = b.dataset.k, v = b.dataset.v, a = st[k], i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); render(); return; }
    var s = e.target.closest('.pdt-star');
    if (s) { var id = s.dataset.id, j = fav.indexOf(id); if (j >= 0) fav.splice(j, 1); else fav.push(id); save(); render(); return; }
    var c = e.target.closest('.pdt-one-ics');
    if (c) { e.stopPropagation(); openPop(c); return; }
  });
  $('pdt-q').addEventListener('input', function () { st.q = this.value; render(); });
  if (PERS.length) {
    $('pdt-p').addEventListener('input', function () { st.p = this.value; render(); });
    $('pdt-pc').addEventListener('change', function () { st.pc = this.value; render(); });
    $('pdt-pd').addEventListener('change', function () { st.pd = this.value; render(); });
  }
  root.addEventListener('click', function (e) {
    var w = e.target.closest('.pdt-wl');
    if (w) { var j = openL.indexOf(w.dataset.id); if (j >= 0) openL.splice(j, 1); else openL.push(w.dataset.id); render(); return; }
    var b = e.target.closest('.pdt-pstar'); if (!b) return;
    var k = b.dataset.k, i = favP.indexOf(k); if (i >= 0) favP.splice(i, 1); else favP.push(k); saveP(); render();
  });
  $('pdt-c').addEventListener('change', function () { st.c = this.value; render(); });
  $('pdt-e').addEventListener('change', function () { st.e = this.value; render(); });
  $('pdt-l').addEventListener('change', function () { st.l = this.value; render(); });
  $('pdt-f').addEventListener('click', function () { st.f = !st.f; render(); });
  if ($('pdt-eu')) $('pdt-eu').addEventListener('click', function () {
    var EU = "Championnat d'Europe", D = 'Arbalète field 18 m';
    if (st.e === EU) { st.e = ''; st.d = st.d.filter(function (v) { return v !== D; }); }
    else { st.e = EU; st.d = [D]; st.f = false; }
    render();
    var r = $('pdt-res'); if (st.e && r && r.scrollIntoView) r.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('pdt-reset').addEventListener('click', function () { st = { q: '', p: '', pc: '', pd: '', j: [], d: [], t: [], e: '', c: '', l: '', h: [], f: false }; shared = null; sharedP = null; render(); });
  function favItems() { var pi = persItems(favPers()); return ITEMS.filter(function (x) { return fav.indexOf(x.id) >= 0 || pi.indexOf(x) >= 0; }); }
  function favLink() {
    var r = ITEMS.filter(function (x) { return fav.indexOf(x.id) >= 0; }).map(function (x) { return ITEMS.indexOf(x); }).join('.');
    var t = favPers().map(function (pp) { return PERS.indexOf(pp); }).join('.');
    return location.origin + location.pathname + '#pdt?' + (r ? 'r=' + r : '') + (r && t ? '&' : '') + (t ? 'tr=' + t : '');
  }
  function fClose(except) { Array.prototype.forEach.call(root.querySelectorAll('.pdt-fsw'), function (w) { if (w === except) return; w.querySelector('.pdt-smenu').hidden = true; w.querySelector('.pdt-sbtn').setAttribute('aria-expanded', 'false'); }); }
  document.addEventListener('click', function (e) {
    var w = e.target.closest('.pdt-fsw');
    if (!w) { fClose(); return; }
    var sb = e.target.closest('.pdt-sbtn');
    if (sb) { fClose(w); var m = w.querySelector('.pdt-smenu'); m.hidden = !m.hidden; sb.setAttribute('aria-expanded', String(!m.hidden)); return; }
    var b = e.target.closest('[data-a]'); if (!b) return;
    var fv = w.dataset.scope === 'fav', list = fv ? favItems() : sharedItems() || [], pers = fv ? favPers() : sharedP || [];
    var a = b.dataset.a, u = fv ? favLink() : location.href, n = list.length, name = fv ? 'Mes séries' : 'Séries partagées';
    var txt = (fv ? 'Mes ' : '') + n + (n > 1 ? ' séries' : ' série') + ' au 49e Championnat de France 10/18 m (Châlons-en-Champagne, 8-13 février 2027)';
    if (a === 'copy') {
      var okd = w.querySelector('.share-ok'), ok = function () { okd.hidden = false; setTimeout(function () { okd.hidden = true; fClose(); }, 1200); };
      if (navigator.clipboard) navigator.clipboard.writeText(u).then(ok, function () { prompt('Copiez ce lien :', u); }); else prompt('Copiez ce lien :', u);
      return;
    }
    fClose();
    if (a === 'print') setTimeout(function () { printList(list, name, pers); }, 50);
    else if (a.indexOf('cal-') === 0) { if (n) calExport(a.slice(4), list, fv ? 'mes-series-cdf-10-18m' : 'series-partagees-cdf-10-18m'); }
    else if (a === 'device') navigator.share({ title: name + ' – CdF 10/18 m', text: txt, url: u }).catch(function () {});
    else if (a === 'mail') location.href = 'mailto:?subject=' + encodeURIComponent(name + ' – CdF 10/18 m') + '&body=' + encodeURIComponent(txt + '\n' + u);
    else if (a === 'wa') window.open('https://wa.me/?text=' + encodeURIComponent(txt + ' ' + u), '_blank', 'noopener');
    else if (a === 'sms') location.href = 'sms:?&body=' + encodeURIComponent(txt + ' ' + u);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fClose(); });

  function sharedItems() { if (!shared && !sharedP) return null; var o = (shared || []).slice(); persItems(sharedP || []).forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); return ITEMS.filter(function (x) { return o.indexOf(x) >= 0; }); }
  /* tireurs à afficher dans une série : suivis, partagés ou trouvés par la recherche */
  function shown() { var o = favPers().slice(); (sharedP || []).concat(persMatch().slice(0, 60)).forEach(function (pp) { if (o.indexOf(pp) < 0) o.push(pp); }); return o; }
  function inSerie(x, list) { var o = []; list.forEach(function (pp) { pp.ins.forEach(function (t) { if (t.item === x) o.push(t); }); }); return o; }
  root.addEventListener('click', function (e) {
    var a = e.target.closest('#pdt-sh-add'); if (a) { (shared || []).forEach(function (x) { if (fav.indexOf(x.id) < 0) fav.push(x.id); }); (sharedP || []).forEach(function (pp) { if (favP.indexOf(pp.k) < 0) favP.push(pp.k); }); save(); saveP(); shared = null; sharedP = null; st.f = true; render(); return; }
    var c = e.target.closest('#pdt-sh-close'); if (c) { shared = null; sharedP = null; render(); return; }
  });
  function printList(list, name, pers) {
    var w = document.createElement('div'); w.id = 'pdt-print';
    var h = '<h1>' + esc(name) + ' – 49<sup>e</sup> Championnat de France 10/18 m</h1><p>Châlons-en-Champagne, Parc des expositions Le Capitole · plan de tir prévisionnel FFTir du ' + esc(D.version) + ' · actu.montirsportif.com</p><table><thead><tr><th>Jour</th><th>Installation</th><th>Match</th><th>N°</th><th>Créneau</th><th>Pas de tir</th></tr></thead><tbody>';
    list.forEach(function (x) { h += '<tr><td>' + esc(dayLong(x.date).replace(' 2027', '')) + '</td><td>' + (inst(x) || '–') + '</td><td>' + x.debut + ' – ' + x.fin + '</td><td>' + esc(x.n || '') + '</td><td><b>' + esc(title(x)) + '</b>' + (x.det ? '<br><small>' + esc(x.det) + '</small>' : '') + inSerie(x, pers || []).map(function (t) { return '<br>' + esc(t.nom) + ' – poste ' + esc(t.p); }).join('') + '</td><td>' + esc(x.lieu) + '</td></tr>'; });
    var MP = window.MTS_PRINT || { head: '', foot: '' };
    w.innerHTML = MP.head + h + '</tbody></table><p><small>Installation = 25 min avant le 1er coup de match (installation, préparation et essais). Plan susceptible de modifications : vérifiez sur le site fédéral.</small></p>' + MP.foot;
    document.body.appendChild(w); document.documentElement.classList.add('pdt-printing');
    function done() { document.documentElement.classList.remove('pdt-printing'); w.remove(); window.removeEventListener('afterprint', done); }
    window.addEventListener('afterprint', done); window.print(); setTimeout(function () { if (document.getElementById('pdt-print')) done(); }, 60000);
  }
  /* ---------- menus agenda ---------- */
  var pop = document.createElement('div'); pop.className = 'share-menu pdt-cpop'; pop.setAttribute('role', 'menu'); pop.hidden = true; pop.innerHTML = calItems(true); document.body.appendChild(pop);
  var popId = null, popBtn = null;
  function closeCal() { pop.hidden = true; popId = null; $('pdt-cmenu').hidden = true; $('pdt-ics').setAttribute('aria-expanded', 'false'); }
  function openPop(btn) {
    if (popBtn === btn && !pop.hidden) { closeCal(); return; }
    closeCal(); popId = btn.dataset.id; popBtn = btn;
    var r = btn.getBoundingClientRect(); pop.hidden = false;
    var w = pop.offsetWidth; pop.style.top = (r.bottom + window.scrollY + 4) + 'px'; pop.style.left = Math.max(8, Math.min(r.right + window.scrollX - w, document.documentElement.clientWidth - w - 8)) + 'px';
  }
  $('pdt-ics').addEventListener('click', function (e) { e.stopPropagation(); var m = $('pdt-cmenu'), o = m.hidden; closeCal(); if (o && filter().length) { m.hidden = false; this.setAttribute('aria-expanded', 'true'); } });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cal]');
    if (b && (b.closest('#pdt-cmenu') || b.closest('.pdt-cpop'))) {
      var one = !!b.closest('.pdt-cpop'), list = one ? ITEMS.filter(function (x) { return x.id === popId; }) : filter(), f = b.dataset.cal;
      var name = one ? 'serie-' + (list[0].n || 'cdf10') : 'plan-de-tir-cdf-10-18m';
      closeCal(); if (list.length) calExport(f, list, name); return;
    }
    if (!e.target.closest('.pdt-cw') && !e.target.closest('.pdt-cpop')) closeCal();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCal(); });
  window.addEventListener('resize', function () { if (!pop.hidden) closeCal(); });
  $('pdt-link').addEventListener('click', function () {
    var u = location.href; var b = this;
    function ok() { b.textContent = '✓ Lien copié'; setTimeout(function () { b.textContent = '🔗 Lien de la recherche'; }, 1800); }
    if (navigator.clipboard) navigator.clipboard.writeText(u).then(ok, function () { prompt('Copiez ce lien :', u); }); else prompt('Copiez ce lien :', u);
  });

  /* ---------- filtre ---------- */
  function filter() {
    var q = norm(st.q).split(/\s+/).filter(Boolean), SH = sharedItems(), FAV = st.f ? favItems() : null;
    var PM = pActive() ? persItems(persMatch()) : null;
    return ITEMS.filter(function (x) {
      if (SH && SH.indexOf(x) < 0) return false;
      if (st.f && FAV.indexOf(x) < 0) return false;
      if (PM && PM.indexOf(x) < 0) return false;
      if (st.j.length && st.j.indexOf(x.date + '|' + x.jour) < 0) return false;
      if (st.d.length && st.d.indexOf(x.disc) < 0) return false;
      if (st.t.length && st.t.indexOf(x.type) < 0) return false;
      if (st.e && x.ep !== st.e) return false;
      if (st.l && x.lieu !== st.l) return false;
      if (st.c && x.cat.indexOf(st.c) < 0) return false;
      if (st.h.length) { var m = mins(x.debut); if (!SLOTS.some(function (s) { return st.h.indexOf(s[0]) >= 0 && m >= s[2] && m < s[3]; })) return false; }
      if (q.length) {
        var hay = norm([x.n, x.lib, x.disc, x.type, x.ep, x.lieu, x.det, x.jour, x.cat.join(' '), x.cat.map(function (c) { return CAT[c] || ''; }).join(' ')].join(' '));
        return q.every(function (w) { return /^\d+$/.test(w) ? (x.n === w || new RegExp('\\b' + w + '\\b').test(hay)) : hay.indexOf(w) >= 0; });
      }
      return true;
    });
  }

  /* ---------- affichage ---------- */
  var openD = {};
  function render() {
    Array.prototype.forEach.call(root.querySelectorAll('.pdt-chip'), function (b) { b.setAttribute('aria-pressed', (b.dataset.quick ? st.j.length === 1 && st.j[0] === b.dataset.v : st[b.dataset.k].indexOf(b.dataset.v) >= 0) ? 'true' : 'false'); });
    if ($('pdt-eu')) $('pdt-eu').setAttribute('aria-pressed', st.e === "Championnat d'Europe" ? 'true' : 'false');
    $('pdt-c').value = st.c; $('pdt-e').value = st.e; $('pdt-l').value = st.l; if ($('pdt-q').value !== st.q) $('pdt-q').value = st.q;
    var nf = favItems().length, np = favP.length;
    $('pdt-f').setAttribute('aria-pressed', st.f ? 'true' : 'false'); $('pdt-fn').textContent = nf ? '(' + nf + ')' : '';
    $('pdt-favbar').hidden = !nf && !np; $('pdt-fn2').textContent = nf + (nf > 1 ? ' séries' : ' série') + (np ? ' · ' + np + (np > 1 ? ' tireurs suivis' : ' tireur suivi') : '') + ' dans Mes séries'; ligneSync();
    if (PERS.length) { if ($('pdt-p').value !== st.p) $('pdt-p').value = st.p; $('pdt-pc').value = st.pc; $('pdt-pd').value = st.pd; renderPers(); }
    $('pdt-shared').hidden = !shared && !sharedP;
    if (shared || sharedP) $('pdt-shared').innerHTML = '<b>Séries partagées avec vous (' + sharedItems().length + ')' + (sharedP ? ' · ' + sharedP.map(function (pp) { return esc(pp.nom); }).join(', ') : '') + '</b><span class="pdt-sp"></span><button type="button" class="pdt-btn" id="pdt-sh-add">★ Les ajouter à mes séries</button>' + shareBox('sh', 'Partager') + '<button type="button" class="pdt-btn" id="pdt-sh-close">Voir tout le plan</button>';
    var r = filter();
    $('pdt-count').textContent = r.length + (r.length > 1 ? ' créneaux' : ' créneau') + (r.length === ITEMS.length ? '' : ' sur ' + ITEMS.length);
    $('pdt-ics').disabled = !r.length;
    var h = '', day = '', SP = shown();
    if (!r.length) h = '<p class="pdt-empty">' + (st.f && !nf ? 'Aucune série dans « Mes séries » : touchez l’étoile ☆ d’un créneau' + (PERS.length ? ' ou d’un tireur' : '') + ' pour l’y ajouter.' : 'Aucun créneau ne correspond. Enlevez un critère ou touchez « Tout effacer ».') + '</p>';
    var allOpen = r.length < ITEMS.length, perDay = {};
    r.forEach(function (x) { perDay[x.date] = (perDay[x.date] || 0) + 1; });
    r.forEach(function (x) {
      if (x.date !== day) { if (day) h += '</ol></details>'; day = x.date; h += '<details class="pdt-dayd" data-d="' + esc(x.date) + '"' + (allOpen || openD[x.date] ? ' open' : '') + '><summary class="pdt-day">' + esc(dayLong(x.date)) + ' <small>(' + perDay[x.date] + (perDay[x.date] > 1 ? ' créneaux' : ' créneau') + ')</small></summary><ol class="pdt-list">'; }
      var on = fav.indexOf(x.id) >= 0, c = COL[x.disc] || '#5a6676', tt = inSerie(x, SP);
      h += '<li class="pdt-it t-' + norm(x.type).replace(/[^a-z]/g, '') + '" style="--c:' + c + '">' +
        '<dl class="pdt-time">' + (inst(x) ? '<div class="pdt-inst" title="Heure d’installation (' + INSTALL + ' min avant le 1er coup de match)"><dt>Inst.</dt><dd>' + inst(x) + '</dd></div>' : '') + '<div class="pdt-deb"><dt>Début</dt><dd>' + x.debut + '</dd></div><div class="pdt-fin"><dt>Fin</dt><dd>' + x.fin + '</dd></div></dl>' +
        '<div class="pdt-body"><div class="pdt-top">' + (x.n ? '<span class="pdt-n" title="N° de série">' + esc(x.n) + '</span>' : '') +
        '<span class="pdt-ty">' + esc(x.type) + '</span><b class="pdt-lib">' + esc(title(x)) + '</b></div>' +
        '<div class="pdt-meta">' + (x.type !== 'Cérémonie' ? pic(x.disc, 'pdt-pic') : '') + '<span class="pdt-disc">' + esc(x.disc) + '</span>' + (x.ep && x.ep !== 'Individuel' ? ' · ' + esc(x.ep) : '') + (x.det ? ' · ' + esc(x.det) : '') + ' · ' + esc(x.lieu) + '</div>' +
        (!PERS.length && x.type === 'Match' ? '<button type="button" class="pdt-wl" disabled title="Disponible dès la publication des listes de tireurs qualifiés par la FFTir">👥 Liste des tireurs à venir</button>' : '') +
        (BYI[x.id] ? '<button type="button" class="pdt-wl" data-id="' + x.id + '" aria-expanded="' + (openL.indexOf(x.id) >= 0) + '">👥 ' + (openL.indexOf(x.id) >= 0 ? 'Masquer' : 'Voir') + ' les ' + BYI[x.id].length + ' tireurs ' + (openL.indexOf(x.id) >= 0 ? '▴' : '▾') + '</button>' : '') +
        (tt.length ? '<ul class="pdt-who">' + tt.map(function (t) { return '<li><b>' + esc(t.nom) + '</b> · poste ' + esc(t.p) + ' <small>' + esc(t.club) + '</small></li>'; }).join('') + '</ul>' : '') +
        '</div><div class="pdt-act"><button type="button" class="pdt-star" data-id="' + x.id + '" aria-pressed="' + on + '" title="' + (on ? 'Retirer de Mes séries' : 'Ajouter à Mes séries') + '">' + (on ? '★' : '☆') + '</button>' +
        '<button type="button" class="pdt-one-ics" data-id="' + x.id + '" aria-haspopup="true" title="Ajouter ce créneau à mon agenda (iPhone, Google, Outlook…)">📅</button></div>' +
        (BYI[x.id] && openL.indexOf(x.id) >= 0 ? '<ol class="pdt-wlist">' + BYI[x.id].map(function (t) {
          var pp = PK[t.nom + '|' + t.club], on = favP.indexOf(pp.k) >= 0;
          return '<li><span class="pdt-wp">' + esc(t.p) + '</span><button type="button" class="pdt-pstar" data-k="' + esc(pp.k) + '" aria-pressed="' + on + '" title="' + (on ? 'Ne plus suivre' : 'Suivre ce tireur dans Mes séries') + '">' + (on ? '★' : '☆') + '</button><span><b>' + esc(t.nom) + '</b> <small>' + esc(t.club) + ' (' + esc(t.dpt) + ')' + (x.cat.length > 1 ? ' · ' + esc(t.c) : '') + '</small></span></li>';
        }).join('') + '</ol>' : '') + '</li>';
    });
    if (day) h += '</ol></details>';
    $('pdt-res').innerHTML = h;
    Array.prototype.forEach.call($('pdt-res').querySelectorAll('.pdt-dayd'), function (d) { d.addEventListener('toggle', function () { if (!allOpen) openD[d.dataset.d] = d.open; }); });
    hash();
  }
  function renderPers() {
    var box = $('pdt-plist'), m = persMatch();
    if (!pActive()) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    if (!m.length) { box.innerHTML = '<p class="pdt-pnone">Aucun tireur qualifié ne correspond.</p>'; return; }
    var MAX = 15;
    box.innerHTML = '<p class="pdt-phead">' + m.length + (m.length > 1 ? ' tireurs trouvés' : ' tireur trouvé') + ' · touchez ☆ pour suivre un tireur dans « Mes séries »</p><ul>' + m.slice(0, MAX).map(function (pp) {
      var on = favP.indexOf(pp.k) >= 0;
      return '<li><button type="button" class="pdt-pstar" data-k="' + esc(pp.k) + '" aria-pressed="' + on + '" title="' + (on ? 'Ne plus suivre' : 'Suivre ce tireur dans Mes séries') + '">' + (on ? '★' : '☆') + '</button>' +
        '<div><b>' + esc(pp.nom) + '</b> <small>' + esc(pp.club) + ' (' + esc(pp.dpt) + ')</small><div class="pdt-pins">' + pp.ins.map(function (t) {
          return '<span>' + pic(t.item ? t.item.disc : '', 'pdt-pic') + esc(shortEp(t)) + ' · série ' + esc(t.s) + (t.item ? ' (' + esc(dayLong(t.item.date).replace(/ février 2027/, '')) + ', ' + (inst(t.item) ? 'inst. ' + inst(t.item) + ', ' : '') + 'début ' + t.item.debut + ')' : '') + ' · poste ' + esc(t.p) + '</span>';
        }).join('') + '</div></div></li>';
    }).join('') + '</ul>' + (m.length > MAX ? '<p class="pdt-phead">… et ' + (m.length - MAX) + ' autres : précisez la recherche.</p>' : '');
  }
  function title(x) {
    if (x.type === 'Cérémonie') return x.lib;
    var d = x.disc.replace(' 10 m', '').replace(' 18 m', '');
    var t = x.type === 'Finale' ? 'Finale ' + d.toLowerCase() : x.type === 'Entraînement' ? 'Entraînement ' + d.toLowerCase() : x.type === 'Podium' ? 'Podium' : d;
    if (x.ep === 'Match mixte par équipe') t += ' – match mixte par équipe';
    if (x.ep === 'Championnat de France des clubs') t += ' – CdF des clubs';
    if (x.ep === "Championnat d'Europe") t += " – Championnat d'Europe";
    return t + (x.cat.length ? ' ' + x.cat.join('/') : '');
  }
  function dayLong(iso) {
    var j = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], d = new Date(iso + 'T12:00:00');
    return j[d.getDay()].replace(/^./, function (c) { return c.toUpperCase(); }) + ' ' + d.getDate() + ' février 2027';
  }

  /* ---------- lien partageable ---------- */
  function hash() {
    var p = [];
    if (st.q) p.push('q=' + encodeURIComponent(st.q));
    if (st.p) p.push('p=' + encodeURIComponent(st.p));
    if (st.pc) p.push('pc=' + encodeURIComponent(st.pc));
    if (st.pd) p.push('pd=' + encodeURIComponent(st.pd));
    ['j', 'd', 't', 'h'].forEach(function (k) { if (st[k].length) p.push(k + '=' + encodeURIComponent(st[k].join('~'))); });
    ['c', 'e', 'l'].forEach(function (k) { if (st[k]) p.push(k + '=' + encodeURIComponent(st[k])); });
    if (st.f) p.push('f=1');
    if (shared) p.push('r=' + shared.map(function (x) { return ITEMS.indexOf(x); }).join('.'));
    if (sharedP) p.push('tr=' + sharedP.map(function (pp) { return PERS.indexOf(pp); }).join('.'));
    var h = p.length ? '#pdt?' + p.join('&') : '';
    if (h !== location.hash && (h || /^#pdt\?/.test(location.hash))) history.replaceState(null, '', location.pathname + location.search + (h || '#plan-de-tir'));
  }
  function fromHash() {
    var m = location.hash.match(/^#pdt\?(.*)$/); if (!m) return false;
    m[1].split('&').forEach(function (kv) {
      var i = kv.indexOf('='), k = kv.slice(0, i), v = decodeURIComponent(kv.slice(i + 1));
      if (k === 'r') { shared = v.split('.').map(function (i) { return ITEMS[+i]; }).filter(Boolean); if (!shared.length) shared = null; }
      else if (k === 'tr') { sharedP = v.split('.').map(function (i) { return PERS[+i]; }).filter(Boolean); if (!sharedP.length) sharedP = null; }
      else if (['j', 'd', 't', 'h'].indexOf(k) >= 0) st[k] = v.split('~'); else if (k === 'f') st.f = true; else if (k in st) st[k] = v;
    });
    return true;
  }

  /* ---------- agendas : .ics, .vcs, .csv, Google, Outlook ---------- */
  function calItems(one) {
    var I = function (f, ico, lab, sub) { return '<button type="button" role="menuitem" data-cal="' + f + '"><i>' + ico + '</i><span>' + lab + (sub ? '<small style="display:block;font-size:.72rem;color:var(--mut);font-weight:400">' + sub + '</small>' : '') + '</span></button>'; };
    return I('ics', '📅', 'Fichier .ics', 'iPhone, Apple, Outlook, Thunderbird…') +
      (one ? I('google', '<b class="share-badge" style="background:#1a73e8">G</b>', 'Google Agenda', 'ouvre l’agenda en ligne') +
        I('outlook', '<b class="share-badge" style="background:#0f6cbd">O</b>', 'Outlook.com', 'compte Microsoft personnel') +
        I('office', '<b class="share-badge" style="background:#d83b01">M</b>', 'Microsoft 365', 'compte professionnel ou école') : '') +
      I('vcs', '🗓', 'Fichier .vcs', 'anciens agendas (vCalendar)') +
      I('csv', '📊', 'Fichier .csv', 'import Google Agenda, Outlook, Excel');
  }
  function ev(x) {
    return { sum: (x.n ? 'Série ' + x.n + ' – ' : '') + title(x),
      loc: 'Parc des expositions Le Capitole, 68 avenue du Président Roosevelt, 51000 Châlons-en-Champagne (' + x.lieu + ')',
      desc: inSerie(x, favPers()).map(function (y) { return y.nom + ' : poste ' + y.p + '. '; }).join('') + (inst(x) ? 'Installation à ' + inst(x) + ' (25 min avant le 1er coup de match à ' + x.debut + '). ' : '') + '49e Championnat de France 10/18 m – plan de tir prévisionnel FFTir du ' + D.version + '. ' + x.disc + (x.det ? ' – ' + x.det : '') + '. Vérifiez les mises à jour sur le site fédéral.',
      s: x.date + 'T' + x.debut.replace('h', ':') + ':00', e: x.date + 'T' + x.fin.replace('h', ':') + ':00' };
  }
  function utc(local) { return new Date(local + '+01:00').toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''); } /* février : heure d'hiver UTC+1 */
  function dl(text, name, type) {
    var blob = new Blob([text], { type: type }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function calExport(f, list, name) {
    if (f === 'ics') return ics(list, name);
    var E = list.map(ev), x = E[0];
    if (f === 'google') return window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(x.sum) + '&dates=' + utc(x.s) + '/' + utc(x.e) + '&ctz=Europe/Paris&details=' + encodeURIComponent(x.desc) + '&location=' + encodeURIComponent(x.loc), '_blank', 'noopener');
    if (f === 'outlook' || f === 'office') return window.open('https://outlook.' + (f === 'office' ? 'office' : 'live') + '.com/calendar/0/action/compose?rru=addevent&subject=' + encodeURIComponent(x.sum) + '&startdt=' + encodeURIComponent(x.s + '+01:00') + '&enddt=' + encodeURIComponent(x.e + '+01:00') + '&body=' + encodeURIComponent(x.desc) + '&location=' + encodeURIComponent(x.loc), '_blank', 'noopener');
    if (f === 'vcs') {
      var V = ['BEGIN:VCALENDAR', 'VERSION:1.0', 'PRODID:-//MonTirSportif//Plan de tir CdF 10-18 m//FR'];
      E.forEach(function (y) { V.push('BEGIN:VEVENT', 'DTSTART:' + utc(y.s), 'DTEND:' + utc(y.e), 'SUMMARY;CHARSET=UTF-8:' + y.sum, 'LOCATION;CHARSET=UTF-8:' + y.loc, 'DESCRIPTION;CHARSET=UTF-8:' + y.desc, 'END:VEVENT'); });
      V.push('END:VCALENDAR'); return dl(V.join('\r\n'), name + '.vcs', 'text/x-vcalendar;charset=utf-8');
    }
    if (f === 'csv') {
      var q = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }, md = function (d) { var p = d.slice(0, 10).split('-'); return p[1] + '/' + p[2] + '/' + p[0]; };
      var C = ['Subject,Start Date,Start Time,End Date,End Time,All Day Event,Description,Location'];
      E.forEach(function (y) { C.push([q(y.sum), md(y.s), y.s.slice(11, 16), md(y.e), y.e.slice(11, 16), 'False', q(y.desc), q(y.loc)].join(',')); });
      return dl('\ufeff' + C.join('\r\n'), name + '.csv', 'text/csv;charset=utf-8');
    }
  }
  function ics(list, name) {
    function dt(date, h) { return date.replace(/-/g, '') + 'T' + h.replace('h', '') + '00'; }
    function t(s) { return String(s).replace(/[,;\\]/g, function (c) { return '\\' + c; }); }
    var now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MonTirSportif//Plan de tir CdF 10-18 m//FR', 'CALSCALE:GREGORIAN',
      'BEGIN:VTIMEZONE', 'TZID:Europe/Paris', 'BEGIN:STANDARD', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'END:STANDARD',
      'BEGIN:DAYLIGHT', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'END:DAYLIGHT', 'END:VTIMEZONE'];
    list.forEach(function (x) {
      L.push('BEGIN:VEVENT', 'UID:' + x.id + '@actu.montirsportif.com', 'DTSTAMP:' + now,
        'DTSTART;TZID=Europe/Paris:' + dt(x.date, x.debut), 'DTEND;TZID=Europe/Paris:' + dt(x.date, x.fin),
        'SUMMARY:' + t(ev(x).sum),
        'LOCATION:' + t('Parc des expositions Le Capitole, 68 avenue du Président Roosevelt, 51000 Châlons-en-Champagne (' + x.lieu + ')'),
        'DESCRIPTION:' + t(inSerie(x, favPers()).map(function (y) { return y.nom + ' : poste ' + y.p + '. '; }).join('') + (inst(x) ? 'Installation à ' + inst(x) + ' (25 min avant le 1er coup de match à ' + x.debut + '). ' : '') + '49e Championnat de France 10/18 m – plan de tir prévisionnel FFTir du ' + D.version + '. ' + x.disc + (x.det ? ' – ' + x.det : '') + '. Vérifiez les mises à jour sur le site fédéral.'),
        'END:VEVENT');
    });
    L.push('END:VCALENDAR');
    dl(L.join('\r\n'), name + '.ics', 'text/calendar;charset=utf-8');
  }

  /* ---------- Mes séries : sur cet appareil et dans le compte MonTirSportif ----------
     Toujours gardées dans ce navigateur (localStorage). Un cadre invisible du guide (donnees-pont.html)
     les enregistre aussi dans le compte MonTirSportif quand on y est connecté (connexion dans Mon espace du guide).
     La version la plus récente gagne ; la première fois, les séries de l'appareil et du compte sont réunies. */
  var MK = FK + '-maj', CLE = 'actu:pdt-cdf10-2027', GUIDE = 'https://guide.montirsportif.com';
  var sync = { etat: '', email: '' }, pont = null, pret = false, nReq = 0, tSync = 0;
  function majLoc() { try { return localStorage.getItem(MK) || ''; } catch (e) { return ''; } }
  function marquer(apres) { var t = Math.max(Date.now(), (Date.parse(apres || majLoc()) || 0) + 1); try { localStorage.setItem(MK, new Date(t).toISOString()); } catch (e) {} pousser(); }
  function pousser() { clearTimeout(tSync); tSync = setTimeout(envoyer, 400); }
  function envoyer() {
    if (!pret || !pont || !pont.contentWindow) return;
    try { pont.contentWindow.postMessage({ mts: 'don', op: 'sync', id: ++nReq, cle: CLE, v: { s: fav, t: favP }, maj: majLoc() }, GUIDE); } catch (e) {}
  }
  function ecrireLoc(s, t, m) {
    fav = s; favP = t.filter(function (k) { return PK[k]; });
    try { localStorage.setItem(FK, JSON.stringify(fav)); localStorage.setItem(TK, JSON.stringify(t)); if (m) localStorage.setItem(MK, m); } catch (e) {}
  }
  function ligneSync() {
    var el = $('pdt-sync'); if (!el) return;
    var h = 'Enregistrées sur cet appareil.';
    if (sync.etat === 'ok') h = '☁ Enregistrées sur cet appareil et dans votre compte MonTirSportif' + (sync.email ? ' (' + esc(sync.email) + ')' : '') + '.';
    else if (sync.etat === 'off' || sync.etat === 'err') h = 'Enregistrées sur cet appareil. L’enregistrement dans votre compte MonTirSportif n’est pas disponible pour le moment.';
    else if (sync.etat === 'local') h = 'Enregistrées sur cet appareil. <a href="' + GUIDE + '/mon-espace.html#me-compte" target="_blank" rel="noopener">Connectez-vous à votre compte MonTirSportif ↗</a> pour les retrouver sur tous vos appareils.';
    if (el.innerHTML !== h) el.innerHTML = h;
  }
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (e.origin !== GUIDE || !pont || e.source !== pont.contentWindow || !d || d.mts !== 'don') return;
    if (d.op === 'pret') { pret = true; envoyer(); return; }
    if (d.op !== 'rep' || d.cle !== CLE) return;
    sync.etat = d.etat || ''; sync.email = d.email || '';
    var v = d.v, m = d.maj || '', loc = majLoc(), change = false;
    if (v && typeof v === 'object' && Array.isArray(v.s) && Array.isArray(v.t || []) && m && m !== loc) {
      var rs = v.s.filter(function (x) { return typeof x === 'string'; }), rt = (v.t || []).filter(function (x) { return typeof x === 'string'; });
      if (!loc) {
        /* première synchronisation de cet appareil : on réunit ses séries et celles du compte */
        var us = rs.slice(), ut = rt.slice();
        fav.forEach(function (x) { if (us.indexOf(x) < 0) us.push(x); });
        favP.forEach(function (x) { if (ut.indexOf(x) < 0) ut.push(x); });
        var plus = us.length > rs.length || ut.length > rt.length;
        ecrireLoc(us, ut, plus ? '' : m); if (plus) marquer(m);
        change = true;
      } else if (m > loc) { ecrireLoc(rs, rt, m); change = true; }
    } else if (!loc && m && (fav.length || favP.length)) {
      /* séries d'avant cette version : on les date pour les envoyer au compte */
      marquer();
    }
    if (change) render(); else ligneSync();
  });
  function ouvrirPont() {
    pont = document.createElement('iframe');
    pont.src = GUIDE + '/donnees-pont.html'; pont.title = 'Mes séries MonTirSportif'; pont.setAttribute('aria-hidden', 'true'); pont.tabIndex = -1;
    pont.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(pont);
  }
  /* autre onglet de ce navigateur, retour sur la page (connexion faite entre-temps…) */
  window.addEventListener('storage', function (e) {
    if (e.key !== FK && e.key !== TK) return;
    fav = load(); favP = loadP(); render();
  });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') envoyer(); });

  /* lien interne vers une recherche (bandeau « Aujourd'hui » en haut de page…) */
  window.addEventListener('hashchange', function () { if (fromHash()) { render(); var s = document.getElementById('plan-de-tir'); if (s) s.scrollIntoView(); } });
  window.PDT_JOUR = function (iso) { return dayOf(iso); };

  var fromLink = fromHash();
  render();
  ouvrirPont();
  if (fromLink) setTimeout(function () { var s = document.getElementById('plan-de-tir'); if (s) s.scrollIntoView(); }, 50);
})();
