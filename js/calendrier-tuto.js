/* MonTirSportif – « Mode d'emploi du calendrier » : le tutoriel animé et parlé.
   Lecteur commun : pistol.montirsportif.com/js/tuto-anime.js (voix, boutons, barre de progression). Une scène = une étape ; une phrase = un moment du dessin.
   Dessins de principe : dates et nombres donnés en exemple. */
(function () {
  'use strict';
  var box = document.getElementById('calendrier-tuto'); if (!box || !window.MTS_TUTO) return;
  var AC = '#8a5f00', RG = '#c93f2a', C = 'var(--card,#fff)', TX = 'var(--txt,#1b2430)', MU = 'var(--mut,#5a6676)', LI = 'var(--line,#d3d9e1)', B2 = 'var(--bg2,#f4f6f8)';
  function k(u, a, b) { var x = Math.max(0, Math.min(1, (u - a) / (b - a))); return x * x * (3 - 2 * x); }
  function mi(a, b, x) { return a + (b - a) * x; }
  function R(x, y, w, h, r, f, s, p) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" style="fill:' + f + (s ? ';stroke:' + s + ';stroke-width:' + (p || 1.2) : '') + '"/>'; }
  function T(x, y, s, t, f, g, a) { return '<text x="' + x + '" y="' + y + '" font-size="' + s + '" style="fill:' + (f || TX) + '"' + (g ? ' font-weight="700"' : '') + (a ? ' text-anchor="' + a + '"' : '') + '>' + t + '</text>'; }
  function G(o, x) { return '<g opacity="' + o.toFixed(3) + '">' + x + '</g>'; }
  function M(x, y, c) { return '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')">' + c + '</g>'; }
  /* le doigt va de a vers b entre u0 et u1, puis appuie */
  function doigt(u, u0, a, b, u1) {
    if (u < u0 - .1 || u > u1 + .75) return '';
    var m = k(u, u0, u1), x = mi(a[0], b[0], m), y = mi(a[1], b[1], m), p = Math.max(0, 1 - Math.abs(u - u1 - .06) / .08), o = Math.max(0, Math.min(1, (u - u1 - .05) / .35)), v = Math.min(k(u, u0 - .1, u0 + .05), 1 - k(u, u1 + .5, u1 + .7));
    return (o > 0 && o < 1 ? '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + (9 + 20 * o) + '" fill="none" stroke="' + RG + '" stroke-width="3" opacity="' + (1 - o) + '"/>' : '') + '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (11 - 3 * p) + '" fill="#f3c65a" fill-opacity=".75" stroke="' + RG + '" stroke-width="2.5" opacity="' + v.toFixed(2) + '"/>';
  }
  function fond(x) { return R(1, 1, 338, 298, 14, B2, LI) + x; }
  var IC = ['M4 3h9M4 8h9M4 13h9M.5 3h.1M.5 8h.1M.5 13h.1', 'M1 2.5h12v11H1zM1 6h12M5 6v7.5M9 6v7.5', 'M1 0v15M4 2.5h6M6 7.5h7M3 12h5', 'M7 1a6 6 0 1 0 .01 0M7 4.5a2.5 2.5 0 1 0 .01 0', 'M7 14S12 9.5 12 6A5 5 0 0 0 2 6c0 3.5 5 8 5 8zM7 5v.1', 'M1 2h12v11H1zM1 5.5h12M1 9h12M5 2v11'];
  var NO = ['Liste', 'Mois', 'Frise', 'Disciplines', 'Carte', 'Tableau'];
  function vues(on, y) { return NO.map(function (n, i) { var x = 12 + (i % 3) * 107, yy = y + (i > 2 ? 42 : 0), a = i === on; return R(x, yy, 102, 37, 8, a ? AC : C, a ? AC : LI) + '<path transform="translate(' + (x + 44) + ' ' + (yy + 5) + ') scale(.95)" d="' + IC[i] + '" fill="none" stroke-width="1.6" stroke-linecap="round" style="stroke:' + (a ? '#fff' : TX) + '"/>' + T(x + 51, yy + 31, 10.5, n, a ? '#fff' : TX, a, 'middle'); }).join(''); }
  function champ(x, y, w, l, v, on) { return T(x, y - 5, 10.5, l, MU) + R(x, y, w, 30, 8, C, on ? RG : LI, on ? 2 : 1.2) + T(x + 10, y + 20, 13, v, TX, 1) + '<path d="M' + (x + w - 20) + ' ' + (y + 12) + 'l5 5 5-5" fill="none" stroke-width="1.8" style="stroke:' + TX + '"/>'; }
  var K = { f: ['#b23a26', 'Championnat de France', 134], c: ['#1d5f9e', 'Circuit national', 96], i: ['#44546a', 'International', 82] };
  function ligne(y, j, m, t, l, ty, ag) { var q = K[ty]; return R(12, y, 316, 50, 9, C, LI) + T(37, y + 21, 13.5, j, TX, 1, 'middle') + T(37, y + 36, 10.5, m, MU, 0, 'middle') + T(66, y + 17, 12, t, TX, 1) + T(66, y + 30, 10.5, l, MU) + R(66, y + 34, q[2], 13, 6.5, q[0]) + T(66 + q[2] / 2, y + 44, 9.5, q[1], '#fff', 1, 'middle') + agenda(305, y + 25, ag); }
  function agenda(x, y, on) { return (on ? '<circle cx="' + x + '" cy="' + y + '" r="15" style="fill:' + B2 + ';stroke:' + RG + '" stroke-width="2"/>' : '') + '<g transform="translate(' + (x - 8) + ' ' + (y - 8) + ')">' + R(0, 1.5, 16, 14.5, 2.5, '#fff', '#5a6676') + '<path d="M0 4a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 16 4v2H0z" fill="#c93f2a"/>' + T(8, 14, 7.5, '17', '#1b2430', 1, 'middle') + '</g>'; }
  var LI3 = [['16–17', 'janv.', 'Circuit national ISSF – Creil', 'Creil', 'c'], ['26–31', 'janv.', 'H&amp;N Cup', 'Munich (Allemagne)', 'i'], ['8–13', 'févr.', 'Championnat de France 10/18 m', 'Châlons-en-Champagne', 'f']];
  function lignes(y, ag) { return LI3.map(function (l, i) { return ligne(y + i * 56, l[0], l[1], l[2], l[3], l[4], ag === i); }).join(''); }

  /* ---------- petites vues ---------- */
  function mois(jan, sel, libre) {
    var d0 = jan ? 28 : 30, n0 = jan ? 31 : 30, L = jan ? 31 : 31, o = '';
    ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'].forEach(function (j, i) { o += T(35 + i * 45, 66, 10, j, MU, 0, 'middle'); });
    var dec = jan ? 4 : 1; /* premier jour : vendredi 1er janvier 2027, mardi 1er décembre 2026 */
    for (var i = 0; i < 35; i++) { var x = 35 + (i % 7) * 45, y = 84 + Math.floor(i / 7) * 34, n = i - dec + 1, h = n < 1 || n > L; o += G(h ? .35 : 1, T(x, y, 13, h ? (n < 1 ? n0 + n : n - L) : n, TX, 1, 'middle')); }
    if (jan) { o += [[5, 6, 1, '#1d5f9e'], [1, 6, 2, '#44546a'], [5, 6, 2, '#1d5f9e', 6], [1, 6, 4, '#44546a']].map(function (b) { return R(17 + b[0] * 45, 90 + b[2] * 34 + (b[4] || 0), (b[1] - b[0] + 1) * 45 - 8, 4.5, 2.2, b[3]); }).join('');
      if (sel) o += '<rect x="243" y="137" width="34" height="33" rx="7" fill="none" stroke="' + RG + '" stroke-width="2.5"/>';
      if (libre) [0, 3].forEach(function (r) { o += G(libre, '<rect x="242" y="' + (69 + r * 34) + '" width="82" height="33" rx="8" fill="#2f7320" fill-opacity=".14" stroke="#2f7320" stroke-width="2.2"/>' + R(262, 87 + r * 34, 42, 13, 4, '#2f7320') + T(283, 97 + r * 34, 10.5, 'libre', '#fff', 1, 'middle')); }); }
    return R(8, 10, 324, 246, 12, C, LI) + T(170, 40, 17, jan ? 'Janvier 2027' : 'Décembre 2026', TX, 1, 'middle') + ['‹', '›'].map(function (c, i) { return '<circle cx="' + (i ? 306 : 34) + '" cy="34" r="14" style="fill:' + B2 + ';stroke:' + LI + '"/>' + T(i ? 306 : 34, 39, 17, c, TX, 1, 'middle'); }).join('') + o;
  }
  var FR = [[34, 17, 'Grand Prix 10 m', 'i'], [47, 10, 'Circuit national', 'c'], [76, 17, 'H&amp;N Cup', 'i'], [118, 17, 'France 10/18 m', 'f'], [200, 43, 'Europe 10 m', 'i'], [432, 23, 'Munich', 'i'], [507, 35, 'Jeux européens', 'i'], [612, 24, 'France 25/50 m', 'f']];
  function frise(dx, on) { var m = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août'], o = '';
    m.forEach(function (n, i) { var x = 14 + i * 92 - dx; o += '<path d="M' + x + ' 12V288" style="stroke:' + LI + '"/>' + T(x + 5, 28, 11.5, n, MU, 1); });
    FR.forEach(function (e, i) { var y = 40 + i * 30, x = 14 + e[0] - dx; if (on === i) o += R(4, y - 3, 332, 26, 6, '#f3c65a'); o += R(x, y + 4, e[1], 12, 4, K[e[3]][0]) + T(x + e[1] + 6, y + 15, 12, e[2], on === i ? '#1b2430' : TX, 1); });
    return '<clipPath id="ct-fr"><rect x="4" y="4" width="332" height="292" rx="12"/></clipPath><g clip-path="url(#ct-fr)">' + R(4, 4, 332, 292, 12, C, LI) + o + '</g>'; }
  function fiche(o, t, l, d) { return G(o, R(0, 0, 340, 300, 14, 'rgba(10,14,20,.5)') + M(0, 14 * (1 - o), R(34, 74, 272, 150, 12, C, LI) + T(50, 102, 15, t, TX, 1) + T(50, 124, 12, d, TX, 1) + T(50, 142, 12, l, MU) + R(50, 170, 104, 34, 17, AC) + T(102, 191, 11.5, 'Google Agenda', '#fff', 1, 'middle') + R(162, 170, 86, 34, 17, AC) + T(205, 191, 11.5, 'Fichier .ics', '#fff', 1, 'middle'))); }
  /* France simplifiée : tracé du fond de carte du site */
  var FRA = window.MTS_CARTES ? window.MTS_CARTES.france.france : '', EUR = window.MTS_CARTES ? window.MTS_CARTES.europe : { terre: '', france: '' };
  /* place d'une ville sur un fond (projection de js/calendrier-cartes.js) */
  function ou(z, lon, lat, n, on) { var c = window.MTS_CARTES && window.MTS_CARTES[z ? 'europe' : 'france']; if (!c) return ''; var r = Math.PI / 180, x = (lon - c.x0) * c.k * r, y = c.y0 - c.k * Math.log(Math.tan(Math.PI / 4 + lat * r / 2)), t = z ? [4, 4, .5533] : [62, 32, .385]; return pt((t[0] + x * t[2]).toFixed(1), (t[1] + y * t[2]).toFixed(1), n, on); }
  function pt(x, y, n, on) { return '<circle cx="' + x + '" cy="' + y + '" r="11" fill="' + (on ? AC : RG) + '" stroke="#fff" stroke-width="2"/>' + T(x, y + 4, 11, n, '#fff', 1, 'middle'); }
  function carte(z, on) { var f = z === 0;
    return R(4, 48, 332, 206, 12, '#bfd9ea') + '<clipPath id="ct-ca"><rect x="4" y="48" width="332" height="206" rx="12"/></clipPath><g clip-path="url(#ct-ca)">' + (f ? '<path transform="translate(62 32) scale(.385)" d="' + FRA + '" fill="#f3c65a" stroke="#8a5f00" stroke-width="3"/>' + ou(0, 3.33, 46.57, 2) + ou(0, 5.25, 43.46, 2) + ou(0, 6.08, 49.44, 2) + ou(0, 4.36, 48.96, 1) + ou(0, 2.72, 50.45, 1) + ou(0, 1.735, 46.858, 17, on) :
      '<g transform="translate(4 4) scale(.5533)"><path d="' + EUR.terre + '" fill="#f4efe3" stroke="#a9b4bf"/><path d="' + EUR.france + '" fill="#f3c65a" stroke="#8a5f00" stroke-width="2"/></g>' + ou(1, 2.3, 46.9, 25) + ou(1, 11.6, 48.1, 3) + ou(1, 21.1, 52.2, 1) + ou(1, 12.5, 41.9, 1) + ou(1, 14.7, 57.3, 1) + ou(1, 29, 41, 1)) + '</g>' +
      ['France', 'Europe', 'Monde'].map(function (n, i) { return R(12 + i * 78, 10, 72, 30, 15, i === z ? AC : C, i === z ? AC : LI) + T(48 + i * 78, 30, 12.5, n, i === z ? '#fff' : TX, i === z, 'middle'); }).join(''); }
  function abo(d, c, vert) { return R(10, 12, 320, 172, 12, C, LI) + champ(24, 42, 292, 'Votre discipline', d) + R(24, 86, 20, 20, 5, c ? AC : C, c ? AC : MU, 1.8) + (c ? '<path d="M28 96l5 5 8-9" fill="none" stroke="#fff" stroke-width="2.6"/>' : '') + T(54, 101, 12.5, 'Ajouter les compétitions à l’étranger') + R(24, 120, 178, 34, 17, vert ? '#2f7320' : AC) + T(113, 141, 11.5, 'iPhone, iPad, Mac, Outlook', '#fff', 1, 'middle') + R(208, 120, 108, 34, 17, AC) + T(262, 141, 11.5, 'Google Agenda', '#fff', 1, 'middle') + T(24, 174, 11, 'ou « Copier l’adresse »', MU); }
  function monAgenda(n, chg) { var L = [['9–10', 'Circuit national'], ['12–17', 'Grand Prix 10 m'], ['16–17', 'Circuit national']], o = R(10, 194, 320, 98, 12, C, LI) + T(24, 213, 12.5, 'Mon agenda', TX, 1);
    L.forEach(function (l, i) { var v = Math.max(0, Math.min(1, n - i)); o += G(v, M(60 * (1 - v), 0, R(24, 221 + i * 23, 292, 19, 5, i === 1 && chg ? '#fff1bf' : B2, i === 1 && chg ? '#c79a00' : LI) + T(34, 235 + i * 23, 11.5, (i === 1 && chg > .5 ? '13–18' : l[0]) + ' janv.', i === 1 && chg ? '#4a3700' : TX, 1) + T(110, 235 + i * 23, 11.5, l[1], i === 1 && chg ? '#4a3700' : TX) + (i === 1 && chg > .5 ? T(306, 235 + 23, 11, 'date à jour', '#4a3700', 1, 'end') : ''))); });
    return o; }

  window.MTS_TUTO(box, {
    titre: 'Le tutoriel animé, avec la voix',
    note: 'Dessins de principe : les dates et les nombres sont des exemples. Rien ne parle avant un appui sur « Démarrer ».',
    scenes: [
      ['Ce que montre le calendrier', ['Le calendrier réunit les compétitions de la saison, en France et à l’étranger.', 'Chaque ligne donne la date, le lieu et le type de compétition.', 'Il est vérifié chaque nuit auprès du calendrier de la FFTir.']],
      ['Choisissez une présentation', ['Six boutons changent la présentation : liste, mois, frise, disciplines, carte et tableau officiel.', 'Touchez celle qui vous convient. Vos filtres restent les mêmes.']],
      ['Filtrez les compétitions', ['Choisissez votre discipline, par exemple Pistolet.', 'Choisissez ensuite un type, par exemple « En France, tous types ».', 'Vous pouvez aussi écrire un nom, une ville ou un mois.', 'Pour tout revoir, touchez « Effacer les filtres ».']],
      ['Trouvez un week-end libre', ['Dans la présentation Mois, les flèches changent de mois.', 'Touchez un jour pour voir ses compétitions.', 'Le mot « libre » marque un week-end sans compétition, selon vos filtres.']],
      ['Parcourez la saison', ['Dans la présentation Frise, chaque barre est une compétition.', 'Sur téléphone, faites glisser la frise vers la gauche.', 'Touchez une ligne pour ouvrir le détail.']],
      ['Trouvez le lieu', ['Dans la présentation Carte, le chiffre indique le nombre de compétitions au même endroit.', 'Touchez un point : la liste s’affiche sous la carte.', 'Les boutons Europe et Monde élargissent la carte.']],
      ['Ajoutez une compétition à votre agenda', ['Touchez le petit calendrier, à droite de la compétition.', 'Choisissez Google Agenda, ou le fichier pour iPhone, Apple et Outlook.', 'Attention : une date ajoutée ainsi ne se met pas à jour toute seule.']],
      ['Abonnez-vous à votre discipline', ['Plus bas dans la page, choisissez votre discipline.', 'Cochez la case si vous voulez aussi les compétitions à l’étranger.', 'Touchez le bouton de votre agenda, puis acceptez l’abonnement.', 'Ensuite, les changements de dates arrivent tout seuls, en un jour ou deux.']]
    ],
    dessins: [
      function (u) { var a = k(u, 1, 1.25), z = u >= 1 && u < 2 ? Math.min(2, Math.floor((u - 1) * 3)) : -1, h = [[14, 47], [61, 42], [62, 102]][z];
        return fond(T(20, 40, 18, 'Calendrier sportif FFTir', TX, 1) + LI3.map(function (l, i) { var v = k(u, .1 + i * .2, .4 + i * .2); return G(v, M(0, 20 * (1 - v), ligne(62 + i * 60, l[0], l[1], l[2], l[3], l[4]))); }).join('') +
          (z >= 0 ? G(a, '<rect x="' + (h[0]) + '" y="' + [66, 82, 93][z] + '" width="' + h[1] + '" height="' + [36, 13, 18][z] + '" rx="6" fill="none" stroke="' + RG + '" stroke-width="2.5"/>') : '') +
          (u >= 2 ? G(k(u, 2, 2.3), R(60, 246, 220, 40, 20, '#161b22') + '<path d="M92 257a10 10 0 1 0 8 16a9 9 0 0 1-8-16z" fill="#f3c65a"/>' + T(112, 271, 13, 'Vérifié chaque nuit', '#fff', 1)) : '')); },
      function (u) { var on = u < 1 ? Math.min(5, Math.floor(u * 6)) : u < 1.45 ? 0 : 4;
        return fond(vues(on, 14) + (u < 1.45 ? lignes(110) : R(12, 104, 316, 186, 10, '#bfd9ea') + '<path transform="translate(80 100) scale(.32)" d="' + FRA + '" fill="#f3c65a" stroke="#8a5f00" stroke-width="3"/>' + pt(170, 194, 17) + pt(210, 238, 2) + pt(214, 146, 2)) + doigt(u, 1.05, [290, 250], [170, 76], 1.42)); },
      function (u) { var d = u > .75 && u < 3.6, ty = u > 1.7 && u < 3.6, q = u >= 2 && u < 3.6 ? 'creil'.slice(0, Math.floor(k(u, 2.1, 2.6) * 5.01)) : '', m = u > .3 && u < .75, eff = u > .75 && u < 3.6;
        var n = u >= 3.6 || u < .75 ? '67' : u < 1.7 ? '25' : q.length > 2 ? '1' : '11';
        return fond(champ(12, 26, 154, 'Discipline', d ? 'Pistolet' : 'Toutes', u < 1) + champ(174, 26, 154, 'Type', ty ? 'En France' : 'Tous', u >= 1 && u < 2) + T(12, 75, 10.5, 'Rechercher', MU) + R(12, 80, 316, 30, 8, C, u >= 2 && u < 3 ? RG : LI, u >= 2 && u < 3 ? 2 : 1.2) + T(22, 100, 13, q + (u >= 2 && u < 3 && Math.floor(u * 6) % 2 ? '|' : ''), TX, 1) +
          T(12, 134, 13.5, n + (n === '1' ? ' compétition à venir' : ' compétitions à venir'), TX, 1) + (eff ? R(200, 118, 128, 24, 12, C, AC, 1.6) + T(264, 134, 11, 'Effacer les filtres', AC, 1, 'middle') : '') +
          (n === '1' ? ligne(150, '16–17', 'janv.', 'Circuit national ISSF – Creil', 'Creil', 'c') : n === '11' ? ligne(150, '16–17', 'janv.', 'Circuit national ISSF – Creil', 'Creil', 'c') + ligne(206, '8–13', 'févr.', 'Championnat de France 10/18 m', 'Châlons-en-Champagne', 'f') : lignes(150).replace(/$/, '')) +
          (m ? R(12, 60, 154, 104, 8, C, LI) + ['Carabine', 'Pistolet', 'Plateau', 'Para-tir'].map(function (x, i) { return (i === 1 ? R(13, 86, 152, 25, 0, '#f3c65a') : '') + T(24, 79 + i * 25, 13, x, i === 1 ? '#1b2430' : TX, i === 1); }).join('') : '') +
          doigt(u, .05, [250, 250], [120, 41], .26) + (u > .4 && u < 1 ? doigt(u, .45, [120, 41], [70, 98], .68) : '') + doigt(u, 1.2, [300, 250], [270, 41], 1.65) + doigt(u, 3.15, [280, 270], [264, 130], 3.55)); },
      function (u) { return fond(mois(u > .6, u > 1.4 && u < 2, u >= 2 ? k(u, 2.1, 2.4) : 0) + (u > 1.5 && u < 2 ? G(k(u, 1.5, 1.7), R(24, 236, 292, 52, 10, '#161b22') + T(38, 257, 12.5, 'Samedi 16 janvier 2027', '#f3c65a', 1) + T(38, 276, 12.5, 'Toutes les compétitions de ce jour', '#fff', 1)) : u >= 2 ? T(170, 280, 12, 'Aucune compétition ces week-ends-là', TX, 1, 'middle') : '') + doigt(u, .15, [170, 270], [306, 34], .55) + doigt(u, 1.05, [100, 270], [260, 150], 1.38)); },
      function (u) { var dx = 430 * k(u, 1.15, 1.75), on = u > 2.4 ? 7 : -1; return frise(dx, on) + (u > 1 && u < 1.95 ? '<path d="M' + mi(270, 80, k(u, 1.15, 1.75)) + ' 276h60" stroke="' + RG + '" stroke-width="4" stroke-linecap="round" opacity=".5"/>' + '<circle cx="' + mi(270, 80, k(u, 1.15, 1.75)) + '" cy="276" r="11" fill="#f3c65a" fill-opacity=".75" stroke="' + RG + '" stroke-width="2.5"/>' : '') + doigt(u, 2.05, [80, 200], [250, 261], 2.36) + (u > 2.5 ? fiche(k(u, 2.5, 2.7), 'France 25/50 m', 'Moulins', 'Du 21 au 28 juillet 2027') : ''); },
      function (u) { var z = u > 2.4 ? 1 : 0; return fond(carte(z, u > 1.4 && u < 2) + (u > 1.45 && u < 2.05 ? G(k(u, 1.45, 1.65), R(14, 236, 312, 54, 10, C, LI) + T(28, 258, 13.5, 'CNTS, Châteauroux-Déols', TX, 1) + T(28, 277, 12.5, '17 compétitions', RG, 1)) : T(170, 280, 12, z ? 'La carte de l’Europe' : 'Touchez un point ou le nom d’une ville', MU, 0, 'middle')) + (u < 1 ? '<circle cx="171" cy="140" r="' + (14 + 5 * Math.sin(u * 12)) + '" fill="none" stroke="' + AC + '" stroke-width="2.5"/>' : '') + doigt(u, 1.05, [300, 270], [171, 140], 1.38) + doigt(u, 2.05, [260, 270], [126, 25], 2.36)); },
      function (u) { var o = u > .75 && u < 2; return fond(T(20, 36, 15, 'Janvier 2027', TX, 1) + lignes(52, u > .6 && u < 2 ? 0 : -1) + (o ? M(0, 0, G(k(u, .75, .9), R(120, 98, 206, 92, 11, C, LI) + (u > 1.35 && u < 1.6 ? R(124, 103, 198, 40, 8, '#f3c65a') : '') + T(136, 121, 13, 'Google Agenda', u > 1.35 && u < 1.6 ? '#1b2430' : TX, 1) + T(136, 136, 10.5, 'ouvre l’agenda en ligne', u > 1.35 && u < 1.6 ? '#1b2430' : MU) + T(136, 163, 13, 'Fichier .ics', TX, 1) + T(136, 178, 10.5, 'iPhone, Apple, Outlook…', MU))) : '') +
          (u >= 2 ? G(k(u, 2, 2.25), R(14, 230, 312, 56, 10, '#fff1bf', '#c79a00') + T(28, 253, 12.5, 'Date fixe : elle ne suivra pas un report.', '#4a3700', 1) + T(28, 272, 12.5, 'Pour suivre les changements : l’abonnement.', '#4a3700')) : '') + doigt(u, .15, [170, 270], [305, 77], .58) + doigt(u, 1.05, [300, 250], [180, 122], 1.35)); },
      function (u) { return fond(abo(u > .5 ? 'Pistolet' : 'Toutes les disciplines', u > 1.4, u > 2.4) + monAgenda(u > 2.5 ? Math.min(3, (u - 2.5) * 7) : 0, u >= 3 ? k(u, 3.15, 3.45) : 0) + doigt(u, .1, [250, 260], [200, 57], .45) + doigt(u, 1.05, [250, 260], [34, 96], 1.38) + doigt(u, 2.05, [250, 260], [113, 137], 2.38)); }
    ]
  });
  /* dessin plus haut que le format commun ; la première étape est une introduction, pas une consigne de sécurité */
  box.querySelector('.tua-d').setAttribute('viewBox', '0 0 340 300');
  var b = box.querySelector('.tua-e button'); b.textContent = 'i'; b.setAttribute('aria-label', 'Introduction : ce que montre le calendrier');
})();
