/* XR Device Explorer, generation 1. Scores only; see the Method tab. */
(function () {
  'use strict';
  var root = document.getElementById('xrx');
  if (!root) return;

  var APPROACH = { vr: 'Virtual reality', video: 'Video passthrough', optical: 'Optical see through' };
  var STATUS = { shipping: 'On sale', preorder: 'Pre order', announced: 'Announced', concept: 'Concept', oem: 'Reference design' };
  var POWER = { standalone: 'Standalone', 'compute unit': 'Compute unit', phone: 'Phone', pc: 'PC', console: 'Console', tethered: 'PC or phone' };
  var CAPS = [['sixdof', '6DoF'], ['slam', 'SLAM'], ['depth', 'Depth'], ['eye', 'Eye tracking'], ['hand', 'Hand tracking'], ['foveated', 'Foveated'], ['gps', 'GPS'], ['rugged', 'Rated']];
  /* Default sector weights: a modelling choice, editable in the Ranking tab. */
  var SECTOR_W = {
    training: { visual: 3, interaction: 2.5, sensing: 2, comfort: 1.5, compute: 1 },
    remote: { sensing: 2.5, comfort: 2, endurance: 2, connectivity: 2, rugged: 1.5 },
    sales: { visual: 3.5, value: 2.5, comfort: 2, interaction: 2 },
    inspection: { sensing: 3, rugged: 2.5, endurance: 2, comfort: 1.5, connectivity: 1 },
    design: { visual: 3.5, compute: 2.5, interaction: 2, sensing: 2 },
    warehouse: { comfort: 3, endurance: 3, rugged: 2, connectivity: 2 },
    ergonomics: { sensing: 3.5, interaction: 3, visual: 2, compute: 1.5 }
  };

  var D, CATS, W = {}, st = { tab: 'map', approach: { vr: 1, video: 1, optical: 1 }, status: 'all', q: '', x: 'value', y: 'visual', pins: [], focus: null, sort: ['overall', -1], preset: 'all' };
  var $ = function (s, el) { return (el || root).querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var tip = $('.xrx__tip');

  fetch(root.getAttribute('data-src')).then(function (r) { return r.json(); }).then(init).catch(function () {
    $('.xrx__panel').innerHTML = '<p>The data could not load. Please refresh the page.</p>';
  });

  function init(data) {
    D = data; CATS = data.categories;
    resetWeights();
    var ev = {}; data.evidence.forEach(function (e) { (ev[e.device] = ev[e.device] || []).push(e); });
    data.devices.forEach(function (d) { d.ev = ev[d.id] || []; });
    root.querySelectorAll('[data-approach]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-approach'); st.approach[k] = st.approach[k] ? 0 : 1;
        b.setAttribute('aria-pressed', st.approach[k] ? 'true' : 'false'); render();
      });
    });
    $('#xrx-status').addEventListener('change', function (e) { st.status = e.target.value; render(); });
    $('#xrx-q').addEventListener('input', function (e) { st.q = e.target.value.toLowerCase(); render(); });
    var tabs = root.querySelectorAll('.xrx__tab');
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { setTab(t.getAttribute('data-tab')); });
      t.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1;
        if (j < 0 && e.key !== 'ArrowLeft') return;
        j = (j + tabs.length) % tabs.length; tabs[j].focus(); setTab(tabs[j].getAttribute('data-tab'));
      });
    });
    var days = Math.ceil((new Date(data.gen2 + 'T00:00:00') - new Date()) / 864e5);
    var c = $('#xrx-days'); if (c) c.textContent = days > 0 ? days + (days === 1 ? ' day' : ' days') : 'now';
    render();
  }

  function resetWeights() { CATS.forEach(function (c) { W[c[0]] = 1; }); }
  function setTab(t) {
    st.tab = t;
    root.querySelectorAll('.xrx__tab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
    });
    render();
  }
  function list() {
    return D.devices.filter(function (d) {
      return st.approach[d.approach] && (st.status === 'all' || (st.status === 'shipping' ? d.status === 'shipping' : d.status !== 'shipping')) &&
        (!st.q || (d.name + ' ' + d.maker).toLowerCase().indexOf(st.q) >= 0);
    });
  }
  /* Weighted mean over the categories a device has data for. */
  function score(d, w) {
    var s = 0, t = 0, all = 0;
    for (var k in w) { if (!w[k]) continue; all += w[k]; var v = d.scores[k]; if (v == null) continue; s += v * w[k]; t += w[k]; }
    return { v: t ? Math.round(s / t) : null, low: !all || t / all < 0.6 };
  }
  function overall(d) { return score(d, W); }
  function val(d, k) { return k === 'overall' ? overall(d).v : d.scores[k]; }
  function catName(k) { if (k === 'overall') return 'Overall score'; for (var i = 0; i < CATS.length; i++) if (CATS[i][0] === k) return CATS[i][1]; return k; }
  function color(d) { return 'var(--a-' + d.approach + ')'; }
  function key(d) { return '<span class="xrx__key xrx__key--' + d.approach + '"' + (d.monocular ? ' style="border-radius:1px;transform:rotate(45deg) scale(.85)"' : '') + '></span>'; }

  function render() {
    var L = list();
    $('.xrx__count').textContent = L.length + ' of ' + D.devices.length + ' devices';
    var p = $('.xrx__panel');
    ({ map: map, rank: rank, sectors: sectors, compare: compare, trends: trends, table: table, tools: tools, method: method })[st.tab](p, L);
    side(L);
  }

  /* ---------- Map ---------- */
  function axisSelect(id, cur) {
    var o = '<option value="overall"' + (cur === 'overall' ? ' selected' : '') + '>Overall score</option>';
    CATS.forEach(function (c) { o += '<option value="' + c[0] + '"' + (c[0] === cur ? ' selected' : '') + '>' + c[1] + '</option>'; });
    return '<select id="' + id + '">' + o + '</select>';
  }
  function map(p, L) {
    var w = 640, h = 400, m = { l: 44, r: 16, t: 14, b: 42 }, iw = w - m.l - m.r, ih = h - m.t - m.b;
    var sx = function (v) { return m.l + v / 100 * iw; }, sy = function (v) { return m.t + ih - v / 100 * ih; };
    var g = '<g class="grid axis">';
    for (var t = 0; t <= 100; t += 25) {
      g += '<line x1="' + sx(t) + '" x2="' + sx(t) + '" y1="' + m.t + '" y2="' + (m.t + ih) + '"/><text x="' + sx(t) + '" y="' + (m.t + ih + 15) + '" text-anchor="middle">' + t + '</text>';
      g += '<line x1="' + m.l + '" x2="' + (m.l + iw) + '" y1="' + sy(t) + '" y2="' + sy(t) + '"/><text x="' + (m.l - 7) + '" y="' + (sy(t) + 4) + '" text-anchor="end">' + t + '</text>';
    }
    g += '</g><text class="axis-title" x="' + (m.l + iw / 2) + '" y="' + (h - 6) + '" text-anchor="middle">' + esc(catName(st.x)) + ' (percentile) →</text>';
    g += '<text class="axis-title" transform="translate(12 ' + (m.t + ih / 2) + ') rotate(-90)" text-anchor="middle">' + esc(catName(st.y)) + ' (percentile) →</text>';
    var pts = [], off = [];
    L.forEach(function (d) { var a = val(d, st.x), b = val(d, st.y); if (a == null || b == null) off.push(d); else pts.push([d, a, b]); });
    pts.sort(function (A, B) { return (overall(B[0]).v || 0) - (overall(A[0]).v || 0); });
    var dots = '', labs = '';
    pts.forEach(function (q) {
      var d = q[0], x = sx(q[1]), y = sy(q[2]), r = 5 + (overall(d).v || 0) / 100 * 6;
      var cls = 'dot' + (d.status !== 'shipping' ? ' is-hollow' : '') + (st.pins.indexOf(d.id) >= 0 ? ' is-pinned' : '');
      var sh = d.monocular ? '<rect class="' + cls + '" data-id="' + d.id + '" x="' + (x - r * .8) + '" y="' + (y - r * .8) + '" width="' + r * 1.6 + '" height="' + r * 1.6 + '" transform="rotate(45 ' + x + ' ' + y + ')" style="fill:' + color(d) + (d.status !== 'shipping' ? ';stroke:' + color(d) : '') + '"/>'
        : '<circle class="' + cls + '" data-id="' + d.id + '" cx="' + x + '" cy="' + y + '" r="' + r + '" style="fill:' + color(d) + (d.status !== 'shipping' ? ';stroke:' + color(d) : '') + '"/>';
      dots += sh;
      if (st.pins.indexOf(d.id) >= 0) labs += '<text class="dlab" x="' + (x + r + 4) + '" y="' + (y + 4) + '">' + esc(d.name) + '</text>';
    });
    p.innerHTML = '<div class="xrx__axes"><label class="xrx__lbl">Across ' + axisSelect('xrx-x', st.x) + '</label><label class="xrx__lbl">Up ' + axisSelect('xrx-y', st.y) + '</label></div>' +
      '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Scatter of ' + esc(catName(st.x)) + ' against ' + esc(catName(st.y)) + ' for ' + pts.length + ' devices. The Table tab has the same data.">' + g + dots + labs + '</svg>' +
      '<div class="xrx__legend"><span><span class="xrx__key xrx__key--vr"></span>Virtual reality</span><span><span class="xrx__key xrx__key--video"></span>Video passthrough</span><span><span class="xrx__key xrx__key--optical"></span>Optical see through</span>' +
      '<span><span class="xrx__sym xrx__sym--dia"></span>One eye display</span><span><span class="xrx__sym"></span>Not yet on sale</span><span>Larger dot, higher overall score</span></div>' +
      '<p class="xrx__hint">Hover or tap a dot for details. Click to pin up to four devices for Compare.' + (off.length ? ' Not plotted for lack of data: ' + off.map(function (d) { return esc(d.name); }).join(', ') + '.' : '') + '</p>';
    $('#xrx-x').addEventListener('change', function (e) { st.x = e.target.value; render(); });
    $('#xrx-y').addEventListener('change', function (e) { st.y = e.target.value; render(); });
    hookMarks(p.querySelectorAll('.dot'));
  }

  function byId(id) { for (var i = 0; i < D.devices.length; i++) if (D.devices[i].id === id) return D.devices[i]; }
  function hookMarks(els) {
    els.forEach(function (el) {
      var d = byId(el.getAttribute('data-id'));
      el.addEventListener('mouseenter', function (e) { showTip(d, e); st.focus = d.id; side(list()); });
      el.addEventListener('mousemove', function (e) { moveTip(e); });
      el.addEventListener('mouseleave', hideTip);
      el.addEventListener('click', function (e) { togglePin(d.id); showTip(d, e); });
    });
  }
  function togglePin(id) {
    var i = st.pins.indexOf(id);
    if (i >= 0) st.pins.splice(i, 1); else { st.pins.push(id); if (st.pins.length > 4) st.pins.shift(); }
    st.focus = id; render();
  }
  function showTip(d, e) {
    var o = overall(d);
    tip.innerHTML = '<b>' + esc(d.name) + '</b><br>' + esc(APPROACH[d.approach]) + (d.monocular ? ', one eye' : '') + ' &middot; ' + esc(STATUS[d.status]) +
      '<br>' + esc(catName(st.x)) + ': ' + fmt(val(d, st.x)) + ' &middot; ' + esc(catName(st.y)) + ': ' + fmt(val(d, st.y)) +
      '<br>Overall: ' + fmt(o.v) + (o.low ? ' (limited data)' : '') + ' &middot; Data: ' + d.completeness + '%';
    tip.classList.add('on'); moveTip(e);
  }
  function moveTip(e) {
    var b = root.getBoundingClientRect(), x = e.clientX - b.left + 14, y = e.clientY - b.top + 14;
    if (x + 270 > b.width) x = e.clientX - b.left - 270;
    tip.style.left = Math.max(4, x) + 'px'; tip.style.top = y + 'px';
  }
  function hideTip() { tip.classList.remove('on'); }
  function fmt(v) { return v == null ? 'no data' : v; }

  /* ---------- Ranking ---------- */
  function bars(L, f) {
    var rows = L.map(function (d) { return [d, f(d)]; }).sort(function (a, b) { return (b[1].v == null ? -1 : b[1].v) - (a[1].v == null ? -1 : a[1].v); });
    return '<ol class="xrx__rank">' + rows.map(function (r, i) {
      var d = r[0], s = r[1];
      return '<li data-id="' + d.id + '" title="' + esc(d.name) + '"><span class="n">' + (s.v == null ? '' : i + 1) + '</span><span class="nm">' + key(d) + esc(d.name) + '</span>' +
        '<span class="xrx__track"><span class="xrx__fill' + (s.low ? ' is-low' : '') + '" style="width:' + (s.v || 0) + '%;background-color:' + color(d) + '"></span></span><span class="v">' + fmt(s.v).toString().replace('no data', '&middot;') + '</span></li>';
    }).join('') + '</ol>';
  }
  function rank(p, L) {
    var sel = '<option value="all">Equal weights</option>' + D.sectors.map(function (s) { return '<option value="' + s.id + '"' + (st.preset === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('');
    p.innerHTML = '<div class="xrx__axes"><label class="xrx__lbl">Start from ' + '<select id="xrx-preset">' + sel.replace('value="all"', 'value="all"' + (st.preset === 'all' ? ' selected' : '')) + '</select></label></div>' +
      bars(L, overall) + '<p class="xrx__hint">Striped bars have scores for less than 60% of the weighted categories, so treat them with care. Move the weights on the right to rank by what matters to you.</p>';
    $('#xrx-preset').addEventListener('change', function (e) {
      st.preset = e.target.value; resetWeights();
      if (st.preset !== 'all') CATS.forEach(function (c) { W[c[0]] = SECTOR_W[st.preset][c[0]] || 0; });
      render();
    });
    p.querySelectorAll('.xrx__rank li').forEach(function (li) { li.addEventListener('click', function () { togglePin(li.getAttribute('data-id')); }); });
  }

  /* ---------- Sectors ---------- */
  function shade(v) {
    if (v == null) return '';
    var pc = Math.round(12 + v * 0.78);
    return 'background:color-mix(in srgb,var(--accent) ' + pc + '%,var(--surface));color:' + (pc > 55 ? 'var(--accent-ink)' : 'var(--text)');
  }
  function sectors(p, L) {
    var h = '<table><thead><tr><th>Device</th>' + D.sectors.map(function (s) { return '<th title="' + esc(s.name) + '">' + esc(s.name.split(/,| and /)[0]) + '</th>'; }).join('') + '</tr></thead><tbody>';
    L.slice().sort(function (a, b) { return (overall(b).v || 0) - (overall(a).v || 0); }).forEach(function (d) {
      h += '<tr><td>' + key(d) + ' ' + esc(d.name) + '</td>';
      D.sectors.forEach(function (s) {
        var f = score(d, SECTOR_W[s.id]), e = d.ev.filter(function (x) { return x.sector === s.id; });
        h += '<td class="c' + (e.length ? ' ev' : '') + (f.v == null ? ' na' : '') + '" data-id="' + d.id + '" data-s="' + s.id + '" style="' + shade(f.low ? null : f.v) + '">' + (f.v == null || f.low ? '&middot;' : f.v) + '</td>';
      });
      h += '</tr>';
    });
    p.innerHTML = '<h3>Fit for each use case</h3>' + h + '</tbody></table>' +
      '<p class="xrx__hint">Darker means a better fit, from the sector weights listed in Method. A dot means too little data. A gold corner marks a published industry case study with that device, or with an earlier model from the same maker; hover to read it.</p>';
    p.querySelectorAll('td.c').forEach(function (td) {
      var d = byId(td.getAttribute('data-id')), sid = td.getAttribute('data-s');
      td.addEventListener('mouseenter', function (e) {
        var s = D.sectors.filter(function (x) { return x.id === sid; })[0], f = score(d, SECTOR_W[sid]);
        var e2 = d.ev.filter(function (x) { return x.sector === sid; });
        tip.innerHTML = '<b>' + esc(d.name) + '</b><br>' + esc(s.name) + ': ' + (f.low ? 'too little data' : f.v) + e2.map(function (x) { return '<br><br>' + esc(x.text); }).join('');
        tip.classList.add('on'); moveTip(e); st.focus = d.id; side(list());
      });
      td.addEventListener('mousemove', moveTip); td.addEventListener('mouseleave', hideTip);
    });
  }

  /* ---------- Compare ---------- */
  function compare(p) {
    var P = st.pins.map(byId);
    if (!P.length) { p.innerHTML = '<h3>Compare</h3><p class="xrx__hint">Pin up to four devices from the Map or Ranking tabs, then come back here.</p>' + quickPins(); hookQuick(p); return; }
    var h = '<table><thead><tr><th>Category</th>' + P.map(function (d) { return '<th style="text-align:left">' + key(d) + ' ' + esc(d.name) + '</th>'; }).join('') + '</tr></thead><tbody>';
    CATS.concat([['overall', 'Overall score']]).forEach(function (c) {
      var vs = P.map(function (d) { return val(d, c[0]); }), best = Math.max.apply(null, vs.filter(function (v) { return v != null; }));
      h += '<tr><td>' + esc(c[1]) + '</td>' + vs.map(function (v, i) {
        return '<td style="text-align:left"><span class="xrx__mini" style="grid-template-columns:1fr 28px;margin:0"><span class="xrx__track"><span class="xrx__fill" style="width:' + (v || 0) + '%;background-color:' + color(P[i]) + '"></span></span><span class="v"' + (v === best && P.length > 1 ? ' style="font-weight:700;color:var(--text)"' : '') + '>' + (v == null ? '&middot;' : v) + '</span></span></td>';
      }).join('') + '</tr>';
    });
    CAPS.forEach(function (c) {
      h += '<tr><td>' + c[1] + '</td>' + P.map(function (d) { return '<td style="text-align:left">' + (d.caps[c[0]] ? '✓ Yes' : '<span style="color:var(--muted)">Not confirmed</span>') + '</td>'; }).join('') + '</tr>';
    });
    h += '<tr><td>Price band (US$)</td>' + P.map(function (d) { return '<td style="text-align:left">' + esc(d.priceTier) + '</td>'; }).join('') + '</tr>';
    p.innerHTML = '<h3>Compare</h3>' + h + '</tbody></table><div class="xrx__btns"><button class="xrx__btn" id="xrx-clear" type="button">Clear pins</button></div>';
    $('#xrx-clear').addEventListener('click', function () { st.pins = []; render(); });
  }
  function quickPins() {
    var sets = [['quest-2', 'quest-pro', 'vive-xr-elite', 'psvr2', 'Headsets for immersion'], ['hololens-2', 'magic-leap-2', 'thinkreality-a3', 'nreal-light', 'See through for the shop floor'], ['google-glass-ee2', 'realwear-navigator-520', 'vuzix-m400', 'vuzix-m4000', 'One eye assisted reality']];
    return '<div class="xrx__btns">' + sets.map(function (s, i) { return '<button class="xrx__btn" type="button" data-set="' + i + '">' + s[4] + '</button>'; }).join('') + '</div>';
  }
  function hookQuick(p) {
    var sets = [['quest-2', 'quest-pro', 'vive-xr-elite', 'psvr2'], ['hololens-2', 'magic-leap-2', 'thinkreality-a3', 'nreal-light'], ['google-glass-ee2', 'realwear-navigator-520', 'vuzix-m400', 'vuzix-m4000']];
    p.querySelectorAll('[data-set]').forEach(function (b) { b.addEventListener('click', function () { st.pins = sets[+b.getAttribute('data-set')].slice(); render(); }); });
  }

  /* ---------- Trends ---------- */
  function median(a) { a = a.filter(function (v) { return v != null; }).sort(function (x, y) { return x - y; }); if (!a.length) return null; var m = a.length >> 1; return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2); }
  function trends(p, L) {
    var A = ['vr', 'video', 'optical'].filter(function (a) { return st.approach[a]; });
    var on = L.filter(function (d) { return d.status === 'shipping'; }).length;
    var light = L.filter(function (d) { return d.scores.comfort != null && d.scores.comfort >= 50; }).length;
    var t = '<div class="xrx__tiles"><div class="xrx__tile"><b>' + L.length + '</b><span>devices in view</span></div><div class="xrx__tile"><b>' + on + '</b><span>on sale in February 2023</span></div>' +
      '<div class="xrx__tile"><b>' + L.filter(function (d) { return d.caps.eye; }).length + '</b><span>with confirmed eye tracking</span></div><div class="xrx__tile"><b>' + L.filter(function (d) { return d.monocular; }).length + '</b><span>with a one eye display</span></div></div>';
    var h = '<h3>Capabilities by approach (share of devices)</h3><table><thead><tr><th>Capability</th>' + A.map(function (a) { return '<th><span class="xrx__key xrx__key--' + a + '" style="display:inline-block;margin-right:5px"></span>' + APPROACH[a] + '</th>'; }).join('') + '</tr></thead><tbody>';
    CAPS.forEach(function (c) {
      h += '<tr><td>' + c[1] + '</td>' + A.map(function (a) {
        var g = L.filter(function (d) { return d.approach === a; }); if (!g.length) return '<td class="na">&middot;</td>';
        var v = Math.round(100 * g.filter(function (d) { return d.caps[c[0]]; }).length / g.length);
        return '<td class="c" style="' + shade(v) + '">' + v + '%</td>';
      }).join('') + '</tr>';
    });
    h += '</tbody></table><h3 style="margin-top:16px">Median score by approach</h3><table><thead><tr><th>Category</th>' + A.map(function (a) { return '<th>' + APPROACH[a] + ' (' + L.filter(function (d) { return d.approach === a; }).length + ')</th>'; }).join('') + '</tr></thead><tbody>';
    CATS.forEach(function (c) {
      h += '<tr><td>' + esc(c[1]) + '</td>' + A.map(function (a) { var v = median(L.filter(function (d) { return d.approach === a; }).map(function (d) { return d.scores[c[0]]; })); return '<td class="c" style="' + shade(v) + '">' + (v == null ? '&middot;' : v) + '</td>'; }).join('') + '</tr>';
    });
    p.innerHTML = t + h + '</tbody></table><p class="xrx__hint">Every figure follows the filters above. ' + light + ' of the ' + L.length + ' devices in view sit in the lighter half for weight. Generation 2 will track how these shares move year by year.</p>';
  }

  /* ---------- Table and export ---------- */
  function rowsFor(L) {
    return L.map(function (d) {
      var r = { Device: d.name, Maker: d.maker, Approach: APPROACH[d.approach] + (d.monocular ? ' (one eye)' : ''), Status: STATUS[d.status], Power: POWER[d.power] || d.power, 'Price band (US$)': d.priceTier, 'Data %': d.completeness };
      CATS.forEach(function (c) { r[c[1]] = d.scores[c[0]]; });
      r['Overall'] = overall(d).v;
      D.sectors.forEach(function (s) { var f = score(d, SECTOR_W[s.id]); r['Fit: ' + s.name] = f.low ? null : f.v; });
      return r;
    });
  }
  function table(p, L) {
    var cols = [['name', 'Device']].concat(CATS, [['overall', 'Overall'], ['completeness', 'Data %']]);
    var get = function (d, k) { return k === 'name' ? d.name : k === 'completeness' ? d.completeness : val(d, k); };
    var s = st.sort, S = L.slice().sort(function (a, b) {
      var x = get(a, s[0]), y = get(b, s[0]); if (x == null) return 1; if (y == null) return -1;
      return (typeof x === 'string' ? x.localeCompare(y) : x - y) * s[1];
    });
    var h = '<table><caption class="xrx__sr">Scores for each device, sortable</caption><thead><tr>' + cols.map(function (c) {
      return '<th data-k="' + c[0] + '"' + (s[0] === c[0] ? ' aria-sort="' + (s[1] > 0 ? 'ascending' : 'descending') + '"' : '') + ' tabindex="0">' + esc(c[1]) + (s[0] === c[0] ? (s[1] > 0 ? ' ▲' : ' ▼') : '') + '</th>';
    }).join('') + '</tr></thead><tbody>' + S.map(function (d) {
      return '<tr><td>' + key(d) + ' ' + esc(d.name) + '</td>' + cols.slice(1).map(function (c) { var v = get(d, c[0]); return '<td' + (v == null ? ' class="na"' : '') + '>' + (v == null ? '&middot;' : v) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table>';
    p.innerHTML = h + '<div class="xrx__btns"><button class="xrx__btn" id="xrx-csv" type="button">Download CSV of this view</button><a class="xrx__btn" href="' + root.getAttribute('data-src') + '" download>Download all scores (JSON)</a><button class="xrx__btn" id="xrx-cite" type="button">Copy citation</button></div>';
    p.querySelectorAll('th[data-k]').forEach(function (th) {
      var go = function () { var k = th.getAttribute('data-k'); st.sort = [k, st.sort[0] === k ? -st.sort[1] : (k === 'name' ? 1 : -1)]; render(); };
      th.addEventListener('click', go); th.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    $('#xrx-csv').addEventListener('click', function () { csv(rowsFor(S)); });
    $('#xrx-cite').addEventListener('click', function (e) {
      var c = 'Sharma, S. (2026). XR Device Explorer, generation 1 (data as of February 2023). sahir.fyi. ' + location.href.split('#')[0];
      (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(function () { e.target.textContent = 'Citation copied'; }, function () { prompt('Copy this citation', c); });
    });
  }
  function csv(rows) {
    if (!rows.length) return;
    var k = Object.keys(rows[0]), q = function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var txt = [k.map(q).join(',')].concat(rows.map(function (r) { return k.map(function (x) { return q(r[x]); }).join(','); })).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + txt], { type: 'text/csv' }));
    a.download = 'xr-explorer-gen1-scores.csv'; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- Tools and method ---------- */
  function tools(p) {
    p.innerHTML = '<h3>Development tools named in the research</h3><ul class="xrx__tools">' + D.tools.map(function (t) {
      return '<li><span><a class="inline" href="' + esc(t.url) + '" target="_blank" rel="noopener">' + esc(t.name) + '</a> <span class="k">' + esc(t.kind) + '</span><br><span class="k">' + esc(t.note) + '</span></span>' +
        '<span class="st ' + t.result + '">' + (t.result === 'ok' ? 'Link live' : 'Not auto checked') + ', ' + esc(t.checked.split('-').reverse().join('.')) + '</span></li>';
    }).join('') + '</ul><p class="xrx__hint">Links were opened automatically on the date shown. Not auto checked means the site blocks automated visits, so it needs a check by hand.</p>';
  }
  function method(p) {
    var sw = D.sectors.map(function (s) {
      var w = SECTOR_W[s.id], t = 0, k; for (k in w) t += w[k];
      return '<li><b>' + esc(s.name) + ':</b> ' + Object.keys(w).map(function (x) { return catName(x).toLowerCase() + ' ' + Math.round(100 * w[x] / t) + '%'; }).join(', ') + '</li>';
    }).join('');
    p.innerHTML = '<div class="xrx__method"><h3>What a score means</h3><p>' + esc(D.note) + ' Visual combines pixels per eye, refresh rate and field of view; fields of view given as width by height are converted to an approximate diagonal. Tracking and sensing combines degrees of freedom, depth sensing, five tracking sensors and camera resolution. Interaction is the share of eye tracking, hand tracking, foveated rendering and haptics that is confirmed. Comfort is weight (lighter is better), endurance is battery life, value is price (lower is better, euro prices treated at par where no US price exists), and ruggedness reflects ingress, safety glasses and hazardous area ratings.</p>' +
      '<h3>Missing data</h3><p>A capability counts only when it is confirmed. A category with no data is left out of a device’s overall score rather than counted as zero, and the Data % column shows how complete each device’s record is. Overall scores built on less than 60% of the weighted categories are striped.</p>' +
      '<h3>Checking</h3><p>Values that looked inconsistent in the original research were checked against each maker’s published specifications in December 2026 and corrected; where a maker never published a value, it is left out.</p>' +
      '<h3>Sector weights</h3><p>These are my own starting points, not findings. Change them in the Ranking tab.</p><ul>' + sw + '</ul>' +
      '<h3>Limits</h3><p>Generation 1 is a snapshot of 29 devices as of February 2023, chosen for enterprise and manufacturing use. Percentiles compare devices with each other, not with an ideal, so a score of 100 means best in this set.</p></div>';
  }

  /* ---------- Side card ---------- */
  function side(L) {
    var s = $('.xrx__side');
    if (st.tab === 'rank') {
      s.innerHTML = '<h3>Weights</h3>' + CATS.map(function (c) {
        return '<div class="xrx__w"><label for="w-' + c[0] + '">' + esc(c[1]) + '</label><input id="w-' + c[0] + '" type="range" min="0" max="4" step="0.5" value="' + W[c[0]] + '"><output>' + W[c[0]] + '</output></div>';
      }).join('') + '<div class="xrx__btns"><button class="xrx__btn" id="xrx-reset" type="button">Reset to equal</button></div><p class="xrx__hint">Zero removes a category from the score.</p>';
      s.querySelectorAll('input[type="range"]').forEach(function (r) {
        r.addEventListener('input', function () { W[r.id.slice(2)] = +r.value; r.nextElementSibling.textContent = r.value; var pn = $('.xrx__panel'); var top = pn.scrollTop; rank(pn, list()); pn.scrollTop = top; });
      });
      $('#xrx-reset').addEventListener('click', function () { st.preset = 'all'; resetWeights(); render(); });
      return;
    }
    var d = byId(st.focus) || L.slice().sort(function (a, b) { return (overall(b).v || 0) - (overall(a).v || 0); })[0];
    if (!d) { s.innerHTML = '<p class="xrx__hint">No devices match these filters.</p>'; return; }
    var o = overall(d);
    s.innerHTML = '<div class="xrx__card"><div class="mk">' + esc(d.maker) + '</div><h4>' + esc(d.name) + '</h4>' +
      '<div class="xrx__tags"><span class="xrx__tag">' + key(d) + ' ' + esc(APPROACH[d.approach]) + (d.monocular ? ', one eye' : '') + '</span><span class="xrx__tag">' + esc(STATUS[d.status]) + '</span><span class="xrx__tag">' + esc(POWER[d.power] || d.power) + '</span><span class="xrx__tag">US$ ' + esc(d.priceTier) + '</span></div>' +
      (d.statusNote ? '<p class="xrx__hint" style="margin:0 0 8px">' + esc(d.statusNote) + '</p>' : '') +
      CATS.map(function (c) { var v = d.scores[c[0]]; return '<div class="xrx__mini"><span>' + esc(c[1]) + '</span><span class="xrx__track"><span class="xrx__fill" style="width:' + (v || 0) + '%;background-color:' + color(d) + '"></span></span><span class="v">' + (v == null ? '&middot;' : v) + '</span></div>'; }).join('') +
      '<div class="xrx__mini" style="margin-top:6px;font-weight:600"><span>Overall</span><span class="xrx__track"><span class="xrx__fill' + (o.low ? ' is-low' : '') + '" style="width:' + (o.v || 0) + '%;background-color:' + color(d) + '"></span></span><span class="v">' + fmt(o.v).toString().replace('no data', '&middot;') + '</span></div>' +
      '<p class="xrx__hint">Data ' + d.completeness + '% complete' + (d.corrected ? ', checked against the maker’s specifications' : '') + '.</p>' +
      '<div class="xrx__caps">' + CAPS.map(function (c) { return '<span class="xrx__cap' + (d.caps[c[0]] ? ' on' : '') + '">' + c[1] + '</span>'; }).join('') + '</div>' +
      d.ev.map(function (e) { return '<p class="xrx__ev">' + esc(e.text) + '</p>'; }).join('') +
      '<div class="xrx__btns"><button class="xrx__btn" id="xrx-pin" type="button">' + (st.pins.indexOf(d.id) >= 0 ? 'Unpin' : 'Pin to compare') + '</button></div></div>';
    $('#xrx-pin').addEventListener('click', function () { togglePin(d.id); });
  }
})();
