(function () {
'use strict';
var S = window.SITE, D = document, H = D.documentElement, IMG = 'img/';
var $ = function (id) { return D.getElementById(id); };
var $$ = function (sel, root) { return [].slice.call((root || D).querySelectorAll(sel)); };
var calm = matchMedia('(prefers-reduced-motion: reduce)');
function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function layout() { return H.getAttribute('data-layout'); }
function inGroup(g) { return S.projects.filter(function (p) { return p.group === g; }); }
function img(src, w, h, alt, cls, eager) {
  return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + IMG + src + '.webp" width="' + w + '" height="' + h + '" alt="' + alt + '"' + (eager ? '' : ' loading="lazy"') + '>';
}
function announce(msg) { var a = $('announce'); a.textContent = ''; setTimeout(function () { a.textContent = msg; }, 60); }

/* ---------- GitHub release downloads: snapshot first, live refresh, 1 hour cache ---------- */
var DL = {}, dlFresh = false, DL_KEY = 'gh-downloads-v1';
Object.keys(S.downloads).forEach(function (k) { DL[k] = S.downloads[k]; });
function exact(n) { return n.toLocaleString('en-US'); }
function short(n) { return n >= 1e4 ? (Math.round(n / 100) / 10).toLocaleString('en-US') + 'K' : exact(n); }
function stat(attr, n, cls, tail) {
  return '<p class="' + cls + '" ' + attr + '><span class="dl-n" aria-hidden="true">' + short(n) + '</span> <span class="vh">' + exact(n) + '</span> ' + tail + '</p>';
}
function repoStat(p, cls, tail) { return p.repo && DL[p.repo] ? stat('data-repo="' + p.repo + '"', DL[p.repo], cls, tail) : ''; }
function groupRepos(g) { return inGroup(g).map(function (p) { return p.repo; }).filter(function (r) { return r && DL[r]; }); }
function sumOf(repos) { return repos.reduce(function (s, r) { return s + (DL[r] || 0); }, 0); }
function totalRepos() { return Object.keys(DL); }
function note() { return dlFresh ? 'Download counts updated just now from GitHub releases.' : 'Download counts from GitHub releases, as of ' + S.downloadsAsOf + '.'; }
function paintDL() {
  $$('[data-repo]').forEach(function (el) { var n = DL[el.getAttribute('data-repo')]; if (n) put(el, n); });
  $$('[data-dl-sum]').forEach(function (el) { put(el, sumOf(el.getAttribute('data-dl-sum').split(','))); });
  $$('[data-dl-exact]').forEach(function (el) { var n = DL[el.getAttribute('data-dl-exact')]; if (n) el.textContent = exact(n); });
  $$('[data-dl-note]').forEach(function (el) { el.textContent = note(); });
}
function put(el, n) { el.querySelector('.dl-n').textContent = short(n); el.querySelector('.vh').textContent = exact(n); }
function fetchDL() {
  try {
    var c = JSON.parse(localStorage.getItem(DL_KEY) || 'null');
    if (c && Date.now() - c.t < 36e5) { Object.keys(c.d).forEach(function (k) { DL[k] = c.d[k]; }); dlFresh = true; paintDL(); return; }
  } catch (e) {}
  if (!window.fetch || !window.Promise) return;
  var got = {}, ok = 0;
  Promise.all(Object.keys(S.downloads).map(function (r) {
    return fetch('https://api.github.com/repos/BrianJr03/' + r + '/releases?per_page=100').then(function (res) {
      if (!res.ok) throw 0; return res.json();
    }).then(function (list) {
      var n = 0; list.forEach(function (rel) { (rel.assets || []).forEach(function (a) { n += a.download_count || 0; }); });
      if (n > 0) { DL[r] = got[r] = n; ok++; }
    }).catch(function () {});
  })).then(function () {
    if (!ok) return;
    dlFresh = true; paintDL();
    try { localStorage.setItem(DL_KEY, JSON.stringify({ t: Date.now(), d: got })); } catch (e) {}
  });
}

/* ---------- Shared bits ---------- */
function linksHTML(p, style) {
  return p.links.map(function (l, i) {
    if (style === 'index') return '<a class="btn' + (i ? ' ghost' : '') + '" href="' + l[0] + '">' + l[1] + '</a>';
    return '<a class="go" href="' + l[0] + '">' + l[1] + '</a>';
  }).join('');
}
function looksHTML(p) {
  return p.looks ? '<div class="looks">' + p.looks.map(function (l) { var n = l.replace('-', ' '); return img('look-' + l, 520, 453, n.charAt(0).toUpperCase() + n.slice(1) + ' look'); }).join('') + '</div>' : '';
}
function wireCopy() {
  $$('[data-copy]').forEach(function (b) {
    if (!navigator.clipboard) { b.hidden = true; return; }
    b.addEventListener('click', function () {
      var msg = b.parentNode.querySelector('.copy-msg');
      navigator.clipboard.writeText(S.email).then(function () { msg.textContent = 'Copied'; }, function () { msg.textContent = 'Copy failed. Select the address instead.'; });
    });
  });
}

/* =====================================================================
   TRAIL MODE
   ===================================================================== */
var STOPS = [['top', 'S', 'Start']].concat(S.groups.map(function (g, i) { return [g.id, String(i + 1), g.name]; })).concat([['contact', '4', 'Contact']]);
function renderTrail() {
  var side = 0, h = '';
  function next() { side = 1 - side; return side ? 'r' : 'l'; }
  h += '<div class="T" id="trail-root">';
  h += '<svg class="route" id="route" aria-hidden="true" focusable="false"><defs><linearGradient id="beam-g"><stop offset="0" stop-color="var(--dash)" stop-opacity=".9"/><stop offset="1" stop-color="var(--dash)" stop-opacity="0"/></linearGradient></defs>' +
    '<path class="edge" id="r-edge"/><path class="asphalt" id="r-asphalt"/><path class="center" id="r-center"/><path class="ridden" id="r-ridden"/>' +
    '<g id="rider" style="display:none"><g id="rider-body"><path class="beam" d="M38 -3 L80 -18 Q86 0 80 18 L38 3 Z"/>' +
    '<g class="board"><clipPath id="wclip"><rect x="-30" y="-15" width="12" height="7" rx="2.5"/><rect x="18" y="-15" width="12" height="7" rx="2.5"/><rect x="-30" y="8" width="12" height="7" rx="2.5"/><rect x="18" y="8" width="12" height="7" rx="2.5"/></clipPath><ellipse class="glow" cx="0" cy="0" rx="40" ry="12"/>' +
    '<g class="speed"><rect x="-58" y="-11" width="14" height="1.6" rx=".8"/><rect x="-64" y="-.8" width="18" height="1.6" rx=".8"/><rect x="-58" y="9.4" width="14" height="1.6" rx=".8"/></g>' +
    '<g class="truck"><rect x="-25.5" y="-9" width="3" height="18" rx="1"/><rect x="22.5" y="-9" width="3" height="18" rx="1"/></g>' +
    '<g class="wheels"><rect x="-30" y="-15" width="12" height="7" rx="2.5"/><rect x="18" y="-15" width="12" height="7" rx="2.5"/><rect x="-30" y="8" width="12" height="7" rx="2.5"/><rect x="18" y="8" width="12" height="7" rx="2.5"/></g><g clip-path="url(#wclip)"><g class="tread" id="tread"><rect x="-36" y="-16" width="1.4" height="32"/><rect x="-33" y="-16" width="1.4" height="32"/><rect x="-30" y="-16" width="1.4" height="32"/><rect x="-27" y="-16" width="1.4" height="32"/><rect x="-24" y="-16" width="1.4" height="32"/><rect x="-21" y="-16" width="1.4" height="32"/><rect x="-18" y="-16" width="1.4" height="32"/><rect x="-15" y="-16" width="1.4" height="32"/><rect x="-12" y="-16" width="1.4" height="32"/><rect x="-9" y="-16" width="1.4" height="32"/><rect x="-6" y="-16" width="1.4" height="32"/><rect x="-3" y="-16" width="1.4" height="32"/><rect x="0" y="-16" width="1.4" height="32"/><rect x="3" y="-16" width="1.4" height="32"/><rect x="6" y="-16" width="1.4" height="32"/><rect x="9" y="-16" width="1.4" height="32"/><rect x="12" y="-16" width="1.4" height="32"/><rect x="15" y="-16" width="1.4" height="32"/><rect x="18" y="-16" width="1.4" height="32"/><rect x="21" y="-16" width="1.4" height="32"/><rect x="24" y="-16" width="1.4" height="32"/><rect x="27" y="-16" width="1.4" height="32"/><rect x="30" y="-16" width="1.4" height="32"/><rect x="33" y="-16" width="1.4" height="32"/></g></g>' +
    '<rect class="motor" x="-27" y="-9.5" width="6" height="3" rx="1"/><rect class="motor" x="-27" y="6.5" width="6" height="3" rx="1"/>' +
    '<rect class="deck" x="-37" y="-8" width="74" height="16" rx="8"/><rect class="grip" x="-34" y="-5.5" width="68" height="11" rx="5.5"/><rect class="logo" x="-14" y="-1.2" width="28" height="2.4" rx="1.2"/></g></g></g></svg>';
  h += '<div class="wrap">';
  h += '<main id="main">';
  h += '<div class="wp l sign" id="top"><a class="pin" href="#top" tabindex="-1" aria-hidden="true"><b>S</b></a><h1>' + S.h1 + '</h1><p class="muted">' + S.bio + '</p>' +
    '<div class="links"><a class="btn" href="mailto:' + S.email + '">Contact me</a><a class="go" href="#android">Start the ride</a></div></div>';
  S.groups.forEach(function (g, gi) {
    var projects = inGroup(g.id), big = projects.filter(function (p) { return !p.small; }), small = projects.filter(function (p) { return p.small; });
    var repos = groupRepos(g.id);
    h += '<section id="' + g.id + '" aria-labelledby="h-' + g.id + '">';
    h += '<div class="wp ' + next() + ' sign"><a class="pin" href="#' + g.id + '" tabindex="-1" aria-hidden="true"><b>' + (gi + 1) + '</b></a>' +
      '<div class="stoprow"><p class="stopno">Stop ' + (gi + 1) + ' of 4: ' + g.stop + '</p>' +
      (repos.length ? stat('data-dl-sum="' + repos.join(',') + '"', sumOf(repos), 'dl', 'downloads on GitHub at this stop') : '') + '</div>' +
      '<h2 id="h-' + g.id + '" tabindex="-1">' + g.title + '</h2>' + (g.lede ? '<p class="muted">' + g.lede + '</p>' : '') + '</div>';
    big.forEach(function (p) {
      var media = '';
      if (p.dual) media = '<div class="clam">' + img(p.dual[0], 1100, 619, p.dual[1], 't') + '<div class="h"></div>' + img(p.dual[2], 720, p.dual[4], p.dual[3], 'b') + looksHTML(p) + '</div>';
      else if (p.phones) media = '<div class="phones">' + p.phones.map(function (x) { return img(x[0], x[1], x[2], x[3]); }).join('') + '</div>';
      else if (p.tv) media = '<div class="tv">' + img(p.tv[0], p.tv[1], p.tv[2], p.tv[3]) + '</div>';
      h += '<article class="wp ' + next() + ' leg" id="' + p.id + '"><span class="pin" aria-hidden="true"></span><div class="txt"><h3 tabindex="-1">' + p.name + '</h3>' +
        repoStat(p, 'dl', 'downloads on GitHub') + '<p>' + p.body + '</p>' +
        (p.tech.length ? '<p class="tech">' + p.tech.join(', ') + '</p>' : '') + '<div class="links">' + linksHTML(p) + '</div></div>' + media + '</article>';
    });
    if (small.length || g.note) {
      h += '<div class="wp ' + next() + ' leg one-col"><span class="pin" aria-hidden="true"></span>' +
        (small.length ? '<ul class="mods">' + small.map(function (p) { return '<li id="' + p.id + '"><a href="' + p.links[0][0] + '">' + p.name + '</a><span>' + p.one + '</span></li>'; }).join('') + '</ul>' : '') +
        (g.note ? '<p class="note">' + g.note + '</p>' : '') + '</div>';
    }
    h += '</section>';
  });
  h += '</main>';
  h += '<footer id="contact" aria-labelledby="h-contact"><div class="wp ' + next() + '"><a class="pin" href="#contact" tabindex="-1" aria-hidden="true"><b>4</b></a><div class="finish">' +
    '<p class="eyebrow">End of the trail</p><h2 id="h-contact" tabindex="-1">Contact me</h2><p class="muted">Questions or feedback about a project? Send me an email.</p>' +
    '<a class="mail" href="mailto:' + S.email + '">' + S.email + '</a>' +
    '<div class="links"><button type="button" class="btn" data-copy>Copy address</button><span class="copy-msg" role="status"></span></div>' +
    '<a class="go" href="' + S.github + '">See the rest of my projects on GitHub</a><a class="go" href="#top">Back to the trailhead</a>' +
    '<p class="dl-note" data-dl-note>' + note() + '</p></div></div></footer>';
  h += '</div></div>';
  h += '<nav class="remote" aria-label="Trail stops"><ol>' + STOPS.map(function (s) { return '<li><a href="#' + s[0] + '"><i aria-hidden="true">' + s[1] + '</i><span>' + s[2] + '</span></a></li>'; }).join('') + '</ol></nav>';
  return h;
}

var T = { total: 0, table: [], pins: [], pos: -1, target: 0, raf: 0 };
function trailBuild() {
  if (layout() !== 'trail') return;
  var root = $('trail-root'); if (!root) return;
  var box = root.getBoundingClientRect(), pts = [];
  T.pins = $$('.pin', root);
  T.pins.forEach(function (p, i) {
    var r = p.getBoundingClientRect(), wp = p.parentElement.getBoundingClientRect();
    var x = r.left + r.width / 2 - box.left, y = r.top + r.height / 2 - box.top;
    pts.push([x, y]);
    pts.push([x, Math.max(y + 40, wp.bottom - box.top - 10)]);
    var nx = T.pins[i + 1];
    if (nx) {
      // Cross in the gap between blocks, then drop straight into the next pin.
      var n = nx.getBoundingClientRect(), nb = nx.parentElement.getBoundingClientRect(), nxX = n.left + n.width / 2 - box.left;
      var gTop = wp.bottom - box.top, gBot = nb.top - box.top, gap = Math.max(gBot - gTop, 24);
      pts.push([x + (nxX - x) * 0.5, gTop + gap * 0.45]);
      pts.push([x + (nxX - x) * 0.93, Math.min(gBot - 6, n.top - box.top - 20)]);
    }
  });
  var d = 'M' + pts[0][0] + ' ' + pts[0][1];
  for (var i = 0; i < pts.length - 1; i++) {
    var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6) + ' ' + p2[0] + ' ' + p2[1];
  }
  ['r-edge', 'r-asphalt', 'r-center', 'r-ridden'].forEach(function (id) { $(id).setAttribute('d', d); });
  var path = $('r-asphalt');
  T.total = path.getTotalLength();
  $('r-ridden').style.strokeDasharray = T.total;
  T.table = [];
  for (var s = 0; s <= 400; s++) { var L = T.total * s / 400; T.table.push([L, path.getPointAtLength(L).y]); }
  $('rider').style.display = '';
  T.pos = -1; trailTick();
}
function lenAtY(y) {
  var t = T.table;
  for (var i = 1; i < t.length; i++) if (t[i][1] >= y) { var a = t[i - 1], b = t[i], f = (y - a[1]) / ((b[1] - a[1]) || 1); return a[0] + (b[0] - a[0]) * Math.max(0, Math.min(1, f)); }
  return T.total;
}
function trailPlace(L) {
  var path = $('r-asphalt'); if (!path) return;
  var p = path.getPointAtLength(L), q = path.getPointAtLength(Math.min(T.total, L + 2));
  var a = L >= T.total - 2 ? 90 : Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
  $('rider').setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
  $('rider-body').setAttribute('transform', 'rotate(' + a + ') scale(1.25)');
  var spin = ((L * 0.6) % 3 + 3) % 3, v = Math.abs(L - (T.last == null ? L : T.last));
  T.last = L;
  $('tread').setAttribute('transform', 'translate(' + spin.toFixed(2) + ' 0)');
  $('rider').classList.toggle('fast', v > 4);
  $('r-ridden').style.strokeDashoffset = T.total - L;
}
function trailTick() {
  if (layout() !== 'trail' || !T.total || !$('trail-root')) return;
  var box = $('trail-root').getBoundingClientRect(), line = innerHeight * 0.5;
  T.target = lenAtY(line - box.top);
  if (calm.matches) {
    // Reduced motion: park at the last pin passed instead of gliding.
    var parked = 0;
    T.pins.forEach(function (p) { var r = p.getBoundingClientRect(); if (r.top < line) parked = lenAtY(r.top + r.height / 2 - box.top); });
    T.pos = parked; trailPlace(parked);
  } else if (!T.raf) {
    if (T.pos < 0) T.pos = T.target;
    T.raf = requestAnimationFrame(trailStep);
  }
  $('rider').classList.toggle('done', !calm.matches && T.target >= T.total - 1);
}
function trailStep() {
  T.raf = 0; T.pos += (T.target - T.pos) * 0.18;
  if (Math.abs(T.target - T.pos) < 0.5) T.pos = T.target; else T.raf = requestAnimationFrame(trailStep);
  trailPlace(T.pos);
}
function trailMark() {
  if (layout() !== 'trail') return;
  var links = $$('.remote a'); if (!links.length) return;
  var idx = 0;
  links.forEach(function (a, i) { var s = $(a.getAttribute('href').slice(1)); if (s && s.getBoundingClientRect().top < innerHeight * 0.45) idx = i; });
  if (innerHeight + scrollY >= H.scrollHeight - 4) idx = links.length - 1;
  links.forEach(function (a, i) { if (i === idx) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
}

/* =====================================================================
   INDEX
   ===================================================================== */
function initials(name) { var w = name.replace(/^GTA /, ''); return w.slice(0, 2).toUpperCase(); }
function renderIndex() {
  var all = S.projects, n = function (g) { return inGroup(g).length; };
  var h = '<div class="I">';
  h += '<section class="wrap intro" id="top" aria-labelledby="intro-h"><h1 id="intro-h">' + S.h1 + '</h1><p>' + S.bio + ' Filter the list, search it, and open any project for screenshots and links.</p>' +
    '<ul class="facts" aria-label="At a glance"><li><b>' + all.length + '</b> projects</li><li><b>' + n('android') + '</b> for the AYN Thor</li><li><b>' + n('ios') + '</b> iOS apps</li><li><b>' + n('ps5') + '</b> PS5 Mods and tools</li>' +
    '<li data-dl-sum="' + totalRepos().join(',') + '"><b class="dl-n" aria-hidden="true">' + short(sumOf(totalRepos())) + '</b> <span class="vh">' + exact(sumOf(totalRepos())) + '</span> downloads on GitHub</li></ul></section>';
  h += '<div class="tools" role="search" aria-label="Filter projects"><div class="wrap"><div class="trow">' +
    '<div class="chips" role="group" aria-label="Platform"><button class="chip" type="button" data-plat="all" aria-pressed="true">All <small>' + all.length + '</small></button>' +
    S.groups.map(function (g) { return '<button class="chip" type="button" data-plat="' + g.id + '" aria-pressed="false">' + g.name + ' <small>' + n(g.id) + '</small></button>'; }).join('') + '</div>' +
    '<div class="search"><label class="vh" for="q">Search projects</label><input id="q" type="search" placeholder="Search projects" autocomplete="off" enterkeyhint="search"><kbd aria-hidden="true">/</kbd></div></div>' +
    '<div class="trow tech" role="group" aria-label="Built with"><span class="lab" aria-hidden="true">Built with</span>' +
    Object.keys(S.techLabels).map(function (k) { return '<button class="chip" type="button" data-tech="' + k + '" aria-pressed="false">' + S.techLabels[k] + '</button>'; }).join('') + '</div>' +
    '<div class="status"><span id="status" role="status" aria-live="polite"></span><button class="linkbtn" type="button" id="clear" hidden>Clear filters</button></div></div></div>';
  h += '<main id="projects" tabindex="-1"><div class="wrap">';
  S.groups.forEach(function (g) {
    h += '<section class="group" id="' + g.id + '" data-group="' + g.id + '" aria-labelledby="g-' + g.id + '"><div class="ghead"><h2 id="g-' + g.id + '" tabindex="-1">' + g.title + '</h2><span class="count" data-count></span>' +
      (g.lede ? '<p>' + g.lede + '</p>' : '') + (g.note ? '<p class="gnote">' + g.note + '</p>' : '') + '</div><ul class="list">';
    inGroup(g.id).forEach(function (p) {
      var thumb = p.dual ? img(p.dual[0], 1100, 619, '', 'thumb') : p.phones ? img(p.phones[0][0], p.phones[0][1], p.phones[0][2], '', 'thumb tall') : p.tv ? img(p.tv[0], p.tv[1], p.tv[2], '', 'thumb') : '<span class="thumb none" aria-hidden="true">' + initials(p.name) + '</span>';
      var tags = p.tech.length ? '<ul class="tags" aria-label="Built with">' + p.tech.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' : p.status ? '<ul class="tags" aria-label="Status"><li>' + p.status + '</li></ul>' : '';
      var action = p.small
        ? '<a class="toggle" href="' + p.links[0][0] + '">GitHub<span class="vh">: ' + p.name + '</span></a>'
        : '<button class="toggle" type="button" aria-expanded="false" aria-controls="d-' + p.id + '">Details<span class="vh"> for ' + p.name + '</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>';
      h += '<li class="item" id="' + p.id + '" data-plat="' + p.group + '" data-tech="' + p.keys.join(' ') + '"><div class="sum">' + thumb +
        '<div><div class="name"><h3 tabindex="-1">' + p.name + '</h3><span class="plat">' + S.groups.filter(function (g) { return g.id === p.group; })[0].name + '</span></div>' +
        '<p class="one">' + p.one + '</p><div class="meta">' + tags + repoStat(p, 'row-dl', 'downloads on GitHub') + '</div></div>' + action + '</div>';
      if (!p.small) {
        var facts = (p.facts || []).slice();
        if (p.tech.length) facts.push(['Stack', p.tech.join(', ')]);
        var dlRow = p.repo && DL[p.repo] ? '<dt>GitHub release downloads</dt><dd data-dl-exact="' + p.repo + '">' + exact(DL[p.repo]) + '</dd>' : '';
        var media = '';
        if (p.dual) media = '<div><div class="dual">' + img(p.dual[0], 1100, 619, p.dual[1], 't') + img(p.dual[2], 720, p.dual[4], p.dual[3], 'b') + '</div>' + looksHTML(p) + (p.looks ? '<p class="cap">8 of the 17 looks.</p>' : '') +
          (p.extra ? img(p.extra[0], p.extra[1], p.extra[2], p.extra[3], 'extra' + (p.extra[1] > 900 ? ' wide' : '')) : '') + '</div>';
        else if (p.phones) media = '<div class="phones">' + p.phones.map(function (x) { return img(x[0], x[1], x[2], x[3]); }).join('') + '</div>';
        else if (p.tv) media = '<div>' + img(p.tv[0], p.tv[1], p.tv[2], p.tv[3], 'wideshot') + '</div>';
        h += '<div class="detail" id="d-' + p.id + '" hidden><div class="dgrid"><div class="dtext"><p>' + p.body + '</p>' +
          '<dl class="facts2">' + facts.map(function (f) { return '<dt>' + f[0] + '</dt><dd>' + f[1] + '</dd>'; }).join('') + dlRow + '</dl>' +
          '<div class="links">' + linksHTML(p, 'index') + '<a class="permalink" href="#' + p.id + '">Link to this project</a></div></div>' + media + '</div></div>';
      }
      h += '</li>';
    });
    h += '</ul></section>';
  });
  h += '<div class="empty" id="empty" hidden><h2>No projects match</h2><p id="empty-msg">Try a different word or filter.</p><div class="links"><button class="btn" type="button" id="empty-clear">Show all projects</button><a class="btn ghost" href="' + S.github + '">Search on GitHub</a></div></div>';
  h += '</div></main>';
  h += '<footer id="contact"><div class="wrap"><h2 id="h-contact" tabindex="-1">Contact me</h2><p>Questions or feedback about a project? Send me an email.</p>' +
    '<div class="links"><a class="mail" href="mailto:' + S.email + '">' + S.email + '</a><button class="btn ghost" type="button" data-copy>Copy address</button><span class="copy-msg" role="status"></span></div>' +
    '<a class="btn ghost" href="' + S.github + '">See the rest of my projects on GitHub</a><p class="fine" data-dl-note>' + note() + '</p><p class="fine">Tip: press / to search, Esc to clear.</p></div></footer>';
  h += '</div>';
  return h;
}

var IX = { plat: 'all', tech: [], q: '' };
function ixItems() { return $$('.I .item'); }
function ixInit() {
  var items = ixItems();
  items.forEach(function (it) { it._text = it.textContent.toLowerCase().replace(/\s+/g, ' '); it._one = it.querySelector('.one'); it._html = it._one.innerHTML; });
  var p = new URLSearchParams(location.search);
  IX.plat = ['android', 'ios', 'ps5'].indexOf(p.get('platform')) >= 0 ? p.get('platform') : 'all';
  IX.tech = (p.get('tech') || '').split(',').filter(function (t) { return S.techLabels[t]; });
  IX.q = p.get('q') || ''; $('q').value = IX.q;
  $$('[data-plat].chip').forEach(function (b) { b.onclick = function () { IX.plat = b.getAttribute('data-plat'); ixApply(); }; });
  $$('[data-tech].chip').forEach(function (b) { b.onclick = function () { var t = b.getAttribute('data-tech'), i = IX.tech.indexOf(t); if (i >= 0) IX.tech.splice(i, 1); else IX.tech.push(t); ixApply(); }; });
  var deb; $('q').addEventListener('input', function () { clearTimeout(deb); deb = setTimeout(function () { IX.q = $('q').value.trim(); ixApply(); }, 150); });
  $('q').addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('q').value) { e.preventDefault(); ixClear(); } });
  $('clear').onclick = function () { ixClear(); $('q').focus(); };
  $('empty-clear').onclick = function () { ixClear(); $('projects').focus(); };
  $$('button.toggle').forEach(function (btn) {
    btn.onclick = function () {
      var open = btn.getAttribute('aria-expanded') !== 'true', id = btn.closest('.item').id;
      ixOpen(btn, open);
      if (open) history.replaceState(null, '', location.search + '#' + id);
      else if (location.hash === '#' + id) history.replaceState(null, '', location.pathname + location.search);
    };
  });
  ixApply();
}
function ixOpen(btn, open) { btn.setAttribute('aria-expanded', open); $(btn.getAttribute('aria-controls')).hidden = !open; }
function ixClear() { IX.plat = 'all'; IX.tech = []; IX.q = ''; $('q').value = ''; ixApply(); }
function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function ixApply() {
  var items = ixItems(), words = IX.q.toLowerCase().split(/\s+/).filter(Boolean), shown = 0;
  items.forEach(function (it) {
    var tech = it.getAttribute('data-tech').split(' ');
    var ok = (IX.plat === 'all' || it.getAttribute('data-plat') === IX.plat) && IX.tech.every(function (t) { return tech.indexOf(t) >= 0; }) && words.every(function (w) { return it._text.indexOf(w) >= 0; });
    it.hidden = !ok; if (ok) shown++;
    it._one.innerHTML = words.length && ok ? it._html.replace(new RegExp('(' + words.map(escRe).join('|') + ')', 'gi'), '<mark>$1</mark>') : it._html;
  });
  $$('.group').forEach(function (g) { var c = g.querySelectorAll('.item:not([hidden])').length; g.hidden = !c; g.querySelector('[data-count]').textContent = c + (c === 1 ? ' project' : ' projects'); });
  $$('[data-plat].chip').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-plat') === IX.plat); });
  $$('[data-tech].chip').forEach(function (b) { b.setAttribute('aria-pressed', IX.tech.indexOf(b.getAttribute('data-tech')) >= 0); });
  var bits = [];
  if (IX.plat !== 'all') bits.push(S.groups.filter(function (g) { return g.id === IX.plat; })[0].name);
  IX.tech.forEach(function (t) { bits.push(S.techLabels[t]); });
  if (IX.q) bits.push('“' + IX.q + '”');
  $('status').textContent = bits.length ? 'Showing ' + shown + ' of ' + items.length + ' projects: ' + bits.join(', ') : 'Showing all ' + items.length + ' projects';
  $('clear').hidden = !bits.length;
  $('empty').hidden = shown > 0;
  if (!shown) $('empty-msg').textContent = 'Nothing matches ' + bits.join(', ') + '. Try fewer filters, or browse everything.';
  var p = new URLSearchParams();
  if (IX.plat !== 'all') p.set('platform', IX.plat);
  if (IX.tech.length) p.set('tech', IX.tech.join(','));
  if (IX.q) p.set('q', IX.q);
  var s = p.toString();
  history.replaceState(null, '', (s ? '?' + s : location.pathname) + (/^#(trail|index)$/.test(location.hash) ? '' : location.hash));
}
function ixOpenFromHash() {
  var it = location.hash && $(location.hash.slice(1));
  if (!it || !it.classList.contains('item')) return false;
  if (it.hidden) ixClear();
  var btn = it.querySelector('button.toggle');
  if (btn) { ixOpen(btn, true); btn.focus({ preventScroll: true }); }
  it.scrollIntoView({ block: 'start', behavior: 'instant' });
  return true;
}

/* =====================================================================
   Layout switch, theme picker, boot
   ===================================================================== */
function anchorIds() { return ['top'].concat(S.groups.reduce(function (a, g) { return a.concat([g.id], inGroup(g.id).map(function (p) { return p.id; })); }, [])).concat(['contact']); }
function currentAnchor() {
  if (scrollY < 40) return null;
  var line = innerHeight * 0.3, found = null;
  anchorIds().forEach(function (id) { var el = $(id); if (el && !el.hidden && el.getBoundingClientRect().top <= line) found = id; });
  return found;
}
function render() {
  var l = layout();
  $('app').innerHTML = l === 'trail' ? renderTrail() : renderIndex();
  $$('[data-layout-btn]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-layout-btn') === l); });
  wireCopy(); paintDL();
  if (l === 'index') ixInit();
  else { trailBuild(); trailMark(); }
}
function setLayout(l) {
  if (l === layout()) return;
  var anchor = currentAnchor();
  H.setAttribute('data-layout', l); store('bj-layout', l);
  if (/^#(trail|index)$/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + '#' + l);
  render();
  var el = anchor && $(anchor);
  if (el) {
    el.scrollIntoView({ block: 'start', behavior: 'instant' });
    // The header is not sticky, so keep keyboard users where they were reading.
    var head = el.matches('h1,h2,h3') ? el : el.querySelector('h1,h2,h3,a');
    if (head) { if (!head.hasAttribute('tabindex') && !/^A$/.test(head.tagName)) head.setAttribute('tabindex', '-1'); head.focus({ preventScroll: true }); }
  } else scrollTo({ top: 0, behavior: 'instant' });
  if (l === 'trail') trailBuild();
  announce(l === 'trail' ? 'Showing Trail Mode' : 'Showing the Index');
}
function setTheme(t) {
  H.setAttribute('data-theme', t); store('bj-theme', t);
  $$('[data-theme-btn]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-theme-btn') === t); });
}
$$('[data-layout-btn]').forEach(function (b) { b.addEventListener('click', function () { setLayout(b.getAttribute('data-layout-btn')); }); });
$$('[data-theme-btn]').forEach(function (b) { b.addEventListener('click', function () { setTheme(b.getAttribute('data-theme-btn')); }); });
setTheme(H.getAttribute('data-theme'));

addEventListener('hashchange', function () {
  if (location.hash === '#trail' || location.hash === '#index') setLayout(location.hash.slice(1));
  else if (layout() === 'index') ixOpenFromHash();
});
D.addEventListener('keydown', function (e) {
  if (layout() !== 'index' || e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
  if (/INPUT|TEXTAREA|SELECT/.test(D.activeElement.tagName)) return;
  e.preventDefault(); $('q').focus(); $('q').select();
});
addEventListener('scroll', function () { trailTick(); trailMark(); }, { passive: true });
var rt; new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(trailBuild, 120); }).observe($('app'));

// Fonts and late images can move a deep-linked target: re-land until the visitor scrolls on their own.
var moved = false;
['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { addEventListener(ev, function () { moved = true; }, { passive: true, once: true }); });
function land() {
  if (moved || !location.hash || /^#(trail|index)$/.test(location.hash)) return;
  if (layout() === 'index' && ixOpenFromHash()) return;
  var t = null; try { t = D.querySelector(location.hash); } catch (e) {}
  if (t) t.scrollIntoView({ block: 'start', behavior: 'instant' });
}
render(); land();
addEventListener('load', function () { trailBuild(); land(); });
if (D.fonts) D.fonts.ready.then(function () { trailBuild(); land(); });
fetchDL();
})();
